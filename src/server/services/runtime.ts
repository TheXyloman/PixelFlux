import { getAppDefinition } from "../app-definitions.js";
import type { AppInstance, AppRuntimeStatus } from "../../shared/types.js";

export function resolveRefreshIntervalMs(app: AppInstance): number | undefined {
  const definition = getAppDefinition(app.kind);
  if (app.kind === "http_metric" || app.kind === "webhook_metric") {
    return Number(app.config.refreshIntervalMs ?? definition.refreshPolicy.defaultIntervalMs);
  }

  return definition.refreshPolicy.defaultIntervalMs;
}

export function resolveStaleAfterMs(app: AppInstance): number | undefined {
  const definition = getAppDefinition(app.kind);
  if (app.kind === "calendar" || app.kind === "http_metric" || app.kind === "webhook_metric") {
    return Number(app.config.ttlMs ?? definition.refreshPolicy.staleAfterMs);
  }

  return definition.refreshPolicy.staleAfterMs;
}

export function markSuccess(
  current: AppRuntimeStatus,
  successAt: string,
  staleAfterMs?: number
): AppRuntimeStatus {
  const staleAt = staleAfterMs
    ? new Date(Date.parse(successAt) + staleAfterMs).toISOString()
    : undefined;

  return {
    status: "healthy",
    hiddenFromRotation: false,
    message: undefined,
    lastSuccessAt: successAt,
    lastUpdatedAt: successAt,
    lastErrorAt: current.lastErrorAt,
    staleAt
  };
}

export function markError(
  current: AppRuntimeStatus,
  errorAt: string,
  message: string
): AppRuntimeStatus {
  return {
    ...current,
    status: current.lastSuccessAt ? "error" : "error",
    hiddenFromRotation: current.lastSuccessAt ? false : true,
    message,
    lastErrorAt: errorAt,
    lastUpdatedAt: errorAt
  };
}

export function computeRuntime(app: AppInstance, now = new Date()): AppRuntimeStatus {
  if (app.kind === "clock") {
    return {
      status: "healthy",
      hiddenFromRotation: false,
      lastUpdatedAt: now.toISOString()
    };
  }

  const runtime = { ...app.runtime };
  const staleAtMs = runtime.staleAt ? Date.parse(runtime.staleAt) : undefined;

  if (staleAtMs && Number.isFinite(staleAtMs) && staleAtMs < now.getTime()) {
    return {
      ...runtime,
      status: "stale",
      hiddenFromRotation: true
    };
  }

  if (runtime.lastErrorAt && runtime.lastSuccessAt) {
    if (Date.parse(runtime.lastErrorAt) > Date.parse(runtime.lastSuccessAt)) {
      return {
        ...runtime,
        status: "error",
        hiddenFromRotation: false
      };
    }
  }

  if (runtime.lastSuccessAt) {
    return {
      ...runtime,
      status: "healthy",
      hiddenFromRotation: false
    };
  }

  return {
    ...runtime,
    status: runtime.status ?? "idle",
    hiddenFromRotation: true,
    message: runtime.message
  };
}
