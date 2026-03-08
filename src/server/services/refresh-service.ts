import { buildPreviewApps } from "../../shared/display/renderers.js";
import type { AppInstance, PreviewPayload } from "../../shared/types.js";
import { fetchCalendarState } from "../providers/calendar.js";
import {
  fetchHttpMetricState,
  extractValueByPath,
  type HttpMetricConfig
} from "../providers/http-metric.js";
import {
  fetchWebhookMetricState,
  type WebhookMetricConfig
} from "../providers/webhook-metric.js";
import { fetchWeatherState } from "../providers/weather.js";
import { PixelFluxStore } from "../db.js";
import { markError, markSuccess, resolveRefreshIntervalMs, resolveStaleAfterMs } from "./runtime.js";

interface CalendarConfig {
  sourceMode: "url" | "upload";
  icsUrl: string;
  uploadedFilePath: string;
  uploadedFileName: string;
}

export class RefreshService {
  private intervalId?: NodeJS.Timeout;

  private running = false;

  constructor(private readonly store: PixelFluxStore) {}

  async prime(): Promise<void> {
    await this.refreshDueApps(true);
  }

  start(): void {
    this.intervalId = setInterval(() => {
      void this.refreshDueApps();
    }, 30000);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  getPreviewPayload(): PreviewPayload {
    const settings = this.store.getSettings();
    const apps = this.store.listApps();

    return {
      generatedAt: new Date().toISOString(),
      settings,
      apps: buildPreviewApps(apps, settings)
    };
  }

  async refreshDueApps(force = false): Promise<void> {
    if (this.running) {
      return;
    }

    this.running = true;
    try {
      const apps = this.store.listApps();
      for (const app of apps) {
        if (force || this.shouldRefresh(app)) {
          await this.refreshApp(app.id);
        }
      }
    } finally {
      this.running = false;
    }
  }

  async refreshApp(appId: string): Promise<AppInstance | undefined> {
    const app = this.store.getApp(appId);
    if (!app) {
      return undefined;
    }

    if (app.kind === "clock") {
      return app;
    }

    if (!this.isAppConfiguredForRefresh(app)) {
      return this.store.saveAppState(app.id, app.state, {
        ...app.runtime,
        status: "idle",
        hiddenFromRotation: true,
        message: "Configure this source before refreshing.",
        lastUpdatedAt: new Date().toISOString()
      });
    }

    try {
      const nextState =
        app.kind === "weather"
          ? await fetchWeatherState(this.store.getSettings())
          : app.kind === "calendar"
            ? await fetchCalendarState(app.config as unknown as CalendarConfig)
            : app.kind === "http_metric"
              ? await fetchHttpMetricState(app.config as unknown as HttpMetricConfig)
              : await fetchWebhookMetricState(app.config as unknown as WebhookMetricConfig);
      const successAt =
        "fetchedAt" in nextState ? nextState.fetchedAt : new Date().toISOString();

      return this.store.saveAppState(
        app.id,
        nextState,
        markSuccess(app.runtime, successAt, resolveStaleAfterMs(app))
      );
    } catch (error) {
      return this.store.saveAppState(
        app.id,
        app.state,
        markError(
          app.runtime,
          new Date().toISOString(),
          error instanceof Error ? error.message : "Unknown refresh error."
        )
      );
    }
  }

  async testHttpMetric(appId: string, config?: HttpMetricConfig) {
    const app = this.store.getApp(appId);
    if (!app || app.kind !== "http_metric") {
      throw new Error("HTTP metric app not found.");
    }

    return fetchHttpMetricState(
      config ?? (app.config as unknown as HttpMetricConfig)
    );
  }

  async testWebhookMetric(appId: string, config?: WebhookMetricConfig) {
    const app = this.store.getApp(appId);
    if (!app || app.kind !== "webhook_metric") {
      throw new Error("Webhook app not found.");
    }

    return fetchWebhookMetricState(
      config ?? (app.config as unknown as WebhookMetricConfig)
    );
  }

  private shouldRefresh(app: AppInstance): boolean {
    if (!app.enabled) {
      return false;
    }

    if (!this.isAppConfiguredForRefresh(app)) {
      return false;
    }

    const intervalMs = resolveRefreshIntervalMs(app);
    if (!intervalMs) {
      return false;
    }

    const lastUpdatedAt = app.runtime.lastUpdatedAt
      ? Date.parse(app.runtime.lastUpdatedAt)
      : undefined;
    if (!lastUpdatedAt || Number.isNaN(lastUpdatedAt)) {
      return true;
    }

    return Date.now() - lastUpdatedAt >= intervalMs;
  }

  private isAppConfiguredForRefresh(app: AppInstance): boolean {
    if (app.kind === "clock" || app.kind === "weather") {
      return true;
    }

    if (app.kind === "calendar") {
      if (String(app.config.sourceMode ?? "url") === "upload") {
        return Boolean(String(app.config.uploadedFilePath ?? "").trim());
      }

      return Boolean(String(app.config.icsUrl ?? "").trim());
    }

    if (app.kind === "http_metric") {
      return Boolean(
        String(app.config.url ?? "").trim() &&
          String(app.config.jsonPath ?? "").trim() &&
          String(app.config.title ?? "").trim()
      );
    }

    if (app.kind === "webhook_metric") {
      return Boolean(
        String(app.config.url ?? "").trim() &&
          String(app.config.action ?? "").trim()
      );
    }

    return false;
  }
}
