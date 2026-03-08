import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createDefaultApps, createDefaultSettings } from "../shared/defaults.js";
import type {
  AppInstance,
  PixelFluxSettings,
  TileBackupApp,
  TileBackupPayload,
  TileImportResponse
} from "../shared/types.js";
import { getAppDefinition } from "./app-definitions.js";
import { parseAppConfig, settingsSchema } from "./schemas.js";
import { computeRuntime } from "./services/runtime.js";

interface AppRow {
  id: string;
  kind: AppInstance["kind"];
  name: string;
  enabled: number;
  sort_order: number;
  duration_ms: number;
  config_json: string;
  state_json: string;
  runtime_json: string;
}

export class PixelFluxStore {
  private readonly db: DatabaseSync;

  constructor(filePath = join(process.cwd(), "pixelflux.db")) {
    if (!existsSync(dirname(filePath))) {
      mkdirSync(dirname(filePath), { recursive: true });
    }

    this.db = new DatabaseSync(filePath);
    this.migrate();
    this.seed();
  }

  getSettings(): PixelFluxSettings {
    const statement = this.db.prepare(
      "SELECT payload FROM settings WHERE id = 1"
    );
    const row = statement.get() as { payload: string } | undefined;
    const payload = row ? JSON.parse(row.payload) : createDefaultSettings();
    return settingsSchema.parse(payload);
  }

  updateSettings(payload: PixelFluxSettings): PixelFluxSettings {
    const parsed = settingsSchema.parse(payload);
    const statement = this.db.prepare(
      "INSERT OR REPLACE INTO settings (id, payload) VALUES (1, :payload)"
    );
    statement.run({
      payload: JSON.stringify(parsed)
    });
    return parsed;
  }

  listApps(): AppInstance[] {
    const statement = this.db.prepare(
      "SELECT id, kind, name, enabled, sort_order, duration_ms, config_json, state_json, runtime_json FROM apps ORDER BY sort_order ASC"
    );
    const rows = statement.all() as unknown as AppRow[];
    return rows.map((row) => this.deserializeApp(row));
  }

  getApp(id: string): AppInstance | undefined {
    const statement = this.db.prepare(
      "SELECT id, kind, name, enabled, sort_order, duration_ms, config_json, state_json, runtime_json FROM apps WHERE id = :id"
    );
    const row = statement.get({ id }) as AppRow | undefined;
    return row ? this.deserializeApp(row) : undefined;
  }

  createApp(kind: AppInstance["kind"]): AppInstance {
    const definition = getAppDefinition(kind);
    const appCount = this.listApps().length;
    const template = createDefaultApps().find(
      (app: AppInstance) => app.kind === kind
    );
    const config = definition.defaultConfig;

    const app: AppInstance = {
      id: crypto.randomUUID(),
      order: this.listApps().length,
      kind,
      name: template?.name ?? definition.name,
      enabled: true,
      durationMs: template?.durationMs ?? definition.defaultDurationMs,
      config: parseAppConfig(kind, config),
      state: null,
      runtime: computeRuntime({
        id: crypto.randomUUID(),
        kind,
        name: template?.name ?? definition.name,
        enabled: true,
        order: appCount,
        durationMs: template?.durationMs ?? definition.defaultDurationMs,
        config,
        state: null,
        runtime: {
          status: "idle",
          hiddenFromRotation: kind !== "clock"
        }
      })
    };

    this.saveApp(app);
    return app;
  }

  saveApp(app: AppInstance): AppInstance {
    const parsedConfig = parseAppConfig(app.kind, app.config);
    const next: AppInstance = {
      ...app,
      config: parsedConfig,
      runtime: computeRuntime({
        ...app,
        config: parsedConfig
      })
    };

    const statement = this.db.prepare(
      `INSERT OR REPLACE INTO apps
      (id, kind, name, enabled, sort_order, duration_ms, config_json, state_json, runtime_json)
      VALUES (:id, :kind, :name, :enabled, :sort_order, :duration_ms, :config_json, :state_json, :runtime_json)`
    );

    statement.run({
      id: next.id,
      kind: next.kind,
      name: next.name,
      enabled: next.enabled ? 1 : 0,
      sort_order: next.order,
      duration_ms: next.durationMs,
      config_json: JSON.stringify(next.config),
      state_json: JSON.stringify(next.state),
      runtime_json: JSON.stringify(next.runtime)
    });

    return next;
  }

  saveAppState(id: string, state: AppInstance["state"], runtime: AppInstance["runtime"]): AppInstance {
    const current = this.getApp(id);
    if (!current) {
      throw new Error(`App ${id} not found.`);
    }

    return this.saveApp({
      ...current,
      state,
      runtime
    });
  }

  deleteApp(id: string): boolean {
    this.db.exec("BEGIN");

    try {
      const statement = this.db.prepare("DELETE FROM apps WHERE id = :id");
      const result = statement.run({ id }) as { changes?: number };
      if (!result.changes) {
        this.db.exec("ROLLBACK");
        return false;
      }

      const rows = this.db.prepare("SELECT id FROM apps ORDER BY sort_order ASC").all() as Array<{
        id: string;
      }>;
      const reorderStatement = this.db.prepare(
        "UPDATE apps SET sort_order = :sort_order WHERE id = :id"
      );

      rows.forEach((row, index) => {
        reorderStatement.run({
          id: row.id,
          sort_order: index
        });
      });

      this.db.exec("COMMIT");
      return true;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  exportTileBackup(now = new Date()): TileBackupPayload {
    const apps = this.listApps();
    const notes: string[] = [];

    if (
      apps.some(
        (app) =>
          app.kind === "calendar" &&
          this.isCalendarUploadConfig(app.config) &&
          this.getCalendarUploadFileName(app.config)
      )
    ) {
      notes.push("Uploaded ICS files are not included. Re-upload them after import.");
    }

    return {
      version: 1,
      exportedAt: now.toISOString(),
      apps: apps.map((app) => this.serializeBackupApp(app)),
      notes
    };
  }

  importTileBackup(backupApps: TileBackupApp[]): TileImportResponse {
    const existingCount = this.listApps().length;
    const sortedApps = [...backupApps].sort((left, right) => left.order - right.order);
    const importedApps = sortedApps.map((app, index) => {
      const next = this.createImportedApp(app, existingCount + index);
      return this.saveApp(next);
    });
    const warnings = sortedApps.some(
      (app) => app.kind === "calendar" && this.isCalendarUploadConfig(app.config)
    )
      ? ["Uploaded ICS files are not included. Re-upload them after import."]
      : [];

    return {
      importedCount: importedApps.length,
      apps: importedApps,
      warnings
    };
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        payload TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS apps (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        enabled INTEGER NOT NULL,
        sort_order INTEGER NOT NULL,
        duration_ms INTEGER NOT NULL,
        config_json TEXT NOT NULL,
        state_json TEXT NOT NULL,
        runtime_json TEXT NOT NULL
      );
    `);
  }

  private seed(): void {
    const settingsRow = this.db.prepare("SELECT id FROM settings WHERE id = 1").get();
    if (!settingsRow) {
      this.updateSettings(createDefaultSettings());
    }

    const appCountRow = this.db.prepare("SELECT COUNT(*) AS count FROM apps").get() as
      | { count: number }
      | undefined;
    if (!appCountRow || appCountRow.count === 0) {
      for (const app of createDefaultApps()) {
        this.saveApp(app);
      }
    }
  }

  private deserializeApp(row: AppRow): AppInstance {
    const app: AppInstance = {
      id: row.id,
      kind: row.kind,
      name: row.name,
      enabled: Boolean(row.enabled),
      order: row.sort_order,
      durationMs: row.duration_ms,
      config: JSON.parse(row.config_json),
      state: JSON.parse(row.state_json),
      runtime: JSON.parse(row.runtime_json)
    };

    return {
      ...app,
      runtime: computeRuntime(app)
    };
  }

  private serializeBackupApp(app: AppInstance): TileBackupApp {
    if (app.kind === "calendar" && this.isCalendarUploadConfig(app.config)) {
      return {
        kind: app.kind,
        name: app.name,
        enabled: app.enabled,
        order: app.order,
        durationMs: app.durationMs,
        config: {
          ...app.config,
          uploadedFilePath: ""
        }
      };
    }

    return {
      kind: app.kind,
      name: app.name,
      enabled: app.enabled,
      order: app.order,
      durationMs: app.durationMs,
      config: app.config
    };
  }

  private createImportedApp(app: TileBackupApp, order: number): AppInstance {
    const parsedConfig = parseAppConfig(app.kind, this.normalizeImportedConfig(app));
    const uploadRequiresAttention =
      app.kind === "calendar" &&
      this.isCalendarUploadConfig(parsedConfig) &&
      !this.getCalendarUploadFilePath(parsedConfig);

    return {
      id: crypto.randomUUID(),
      kind: app.kind,
      name: app.name,
      enabled: app.enabled,
      order,
      durationMs: app.durationMs,
      config: parsedConfig,
      state: null,
      runtime:
        app.kind === "clock"
          ? {
              status: "healthy",
              hiddenFromRotation: false
            }
          : {
              status: "idle",
              hiddenFromRotation: true,
              message: uploadRequiresAttention
                ? "Re-upload the ICS file to finish configuring this calendar tile."
                : undefined
            }
    };
  }

  private normalizeImportedConfig(app: TileBackupApp): Record<string, unknown> {
    if (app.kind === "calendar" && this.isCalendarUploadConfig(app.config)) {
      return {
        ...app.config,
        uploadedFilePath: ""
      };
    }

    return app.config;
  }

  private isCalendarUploadConfig(config: Record<string, unknown>): boolean {
    return String(config.sourceMode ?? "") === "upload";
  }

  private getCalendarUploadFileName(config: Record<string, unknown>): string {
    return String(config.uploadedFileName ?? "");
  }

  private getCalendarUploadFilePath(config: Record<string, unknown>): string {
    return String(config.uploadedFilePath ?? "");
  }
}
