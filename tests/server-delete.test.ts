import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "../src/server/app";
import { createDefaultSettings } from "../src/shared/defaults";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length) {
    const directory = tempDirs.pop();
    if (directory) {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

describe("server delete route", () => {
  it("deletes an app even if its stored row becomes unreadable", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "pixelflux-delete-"));
    tempDirs.push(rootDir);
    const dbPath = join(rootDir, "pixelflux.db");
    const db = new DatabaseSync(dbPath);

    db.exec(`
      CREATE TABLE settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        payload TEXT NOT NULL
      );

      CREATE TABLE apps (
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

    db.prepare("INSERT INTO settings (id, payload) VALUES (1, :payload)").run({
      payload: JSON.stringify(createDefaultSettings())
    });
    db.prepare(
      `INSERT INTO apps
      (id, kind, name, enabled, sort_order, duration_ms, config_json, state_json, runtime_json)
      VALUES (:id, :kind, :name, :enabled, :sort_order, :duration_ms, :config_json, :state_json, :runtime_json)`
    ).run({
      id: "broken-app",
      kind: "webhook_metric",
      name: "Webhook Metric",
      enabled: 1,
      sort_order: 0,
      duration_ms: 6000,
      config_json: JSON.stringify({
        url: "",
        action: "status",
        title: "Webhook",
        valuePath: "value",
        titlePath: "label",
        headersJson: "",
        bodyJson: "",
        token: "",
        tokenHeader: "Authorization",
        refreshIntervalMs: 300000,
        ttlMs: 86400000
      }),
      state_json: "null",
      runtime_json: JSON.stringify({
        status: "idle",
        hiddenFromRotation: true,
        message: "Configure this source before refreshing."
      })
    });
    db.close();

    const app = await createServer({ rootDir });

    try {
      const dirtyDb = new DatabaseSync(dbPath);
      dirtyDb.prepare("UPDATE apps SET runtime_json = :runtime_json WHERE id = :id").run({
        id: "broken-app",
        runtime_json: "{not-json"
      });
      dirtyDb.close();

      const response = await app.inject({
        method: "DELETE",
        url: "/api/apps/broken-app"
      });

      expect(response.statusCode).toBe(204);

      const remaining = await app.inject({
        method: "GET",
        url: "/api/apps"
      });
      const payload = remaining.json() as { apps: Array<{ id: string }> };
      expect(payload.apps.some((tile) => tile.id === "broken-app")).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("preserves Fastify's 400 for an empty JSON delete body", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "pixelflux-delete-"));
    tempDirs.push(rootDir);
    const app = await createServer({ rootDir });

    try {
      const response = await app.inject({
        method: "DELETE",
        url: "/api/apps/anything",
        headers: {
          "content-type": "application/json"
        }
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        message: "Body cannot be empty when content-type is set to 'application/json'"
      });
    } finally {
      await app.close();
    }
  });
});
