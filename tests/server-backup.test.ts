import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "../src/server/app";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length) {
    const directory = tempDirs.pop();
    if (directory) {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

describe("server tile backup routes", () => {
  it("exports tile setup without runtime/state data and strips uploaded ICS file paths", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "pixelflux-backup-"));
    tempDirs.push(rootDir);
    const app = await createServer({ rootDir });

    try {
      const created = await app.inject({
        method: "POST",
        url: "/api/apps",
        payload: {
          kind: "calendar"
        }
      });
      const calendar = created.json() as {
        id: string;
        kind: "calendar";
        name: string;
        enabled: boolean;
        order: number;
        durationMs: number;
        config: Record<string, unknown>;
        state: null;
        runtime: Record<string, unknown>;
      };

      await app.inject({
        method: "PUT",
        url: "/api/apps",
        payload: {
          ...calendar,
          name: "Private Upload Calendar",
          config: {
            sourceMode: "upload",
            icsUrl: "",
            uploadedFilePath: "/tmp/private.ics",
            uploadedFileName: "private.ics",
            ttlMs: 3600000
          }
        }
      });

      const response = await app.inject({
        method: "GET",
        url: "/api/apps/backup"
      });

      expect(response.statusCode).toBe(200);
      const payload = response.json() as {
        version: number;
        apps: Array<Record<string, unknown>>;
        notes?: string[];
      };
      const calendarBackup = payload.apps.find(
        (backup) => backup.name === "Private Upload Calendar"
      ) as Record<string, unknown> | undefined;

      expect(payload.version).toBe(1);
      expect(calendarBackup).toBeDefined();
      expect(Object.keys(calendarBackup ?? {}).sort()).toEqual([
        "config",
        "durationMs",
        "enabled",
        "kind",
        "name",
        "order"
      ]);
      expect((calendarBackup?.config as Record<string, unknown>).uploadedFilePath).toBe("");
      expect(payload.notes).toContain(
        "Uploaded ICS files are not included. Re-upload them after import."
      );
    } finally {
      await app.close();
    }
  });

  it("imports backup tiles as fresh apps with new ids and no saved state", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "pixelflux-backup-"));
    tempDirs.push(rootDir);
    const app = await createServer({ rootDir });

    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/apps/import",
        payload: {
          version: 1,
          exportedAt: "2026-03-08T23:00:00.000Z",
          apps: [
            {
              kind: "webhook_metric",
              name: "Imported Hook",
              enabled: true,
              order: 0,
              durationMs: 6000,
              config: {
                url: "https://example.com/hook",
                action: "status",
                headersJson: "",
                bodyJson: "",
                token: "",
                tokenHeader: "Authorization",
                refreshIntervalMs: 300000,
                ttlMs: 86400000
              }
            },
            {
              kind: "calendar",
              name: "Imported Upload Calendar",
              enabled: true,
              order: 1,
              durationMs: 7000,
              config: {
                sourceMode: "upload",
                icsUrl: "",
                uploadedFilePath: "/tmp/private.ics",
                uploadedFileName: "private.ics",
                ttlMs: 3600000
              }
            }
          ]
        }
      });

      expect(response.statusCode).toBe(200);
      const payload = response.json() as {
        importedCount: number;
        warnings: string[];
      };
      expect(payload.importedCount).toBe(2);
      expect(payload.warnings).toContain(
        "Uploaded ICS files are not included. Re-upload them after import."
      );

      const appsResponse = await app.inject({
        method: "GET",
        url: "/api/apps"
      });
      const appsPayload = appsResponse.json() as {
        apps: Array<{
          id: string;
          name: string;
          kind: string;
          state: unknown;
          config: Record<string, unknown>;
          runtime: Record<string, unknown>;
        }>;
      };

      const webhookTile = appsPayload.apps.find((tile) => tile.name === "Imported Hook");
      const calendarTile = appsPayload.apps.find(
        (tile) => tile.name === "Imported Upload Calendar"
      );

      expect(webhookTile).toBeDefined();
      expect(webhookTile?.state).toBeNull();
      expect(webhookTile?.id).toBeTruthy();
      expect(webhookTile?.runtime.status).toBe("idle");

      expect(calendarTile).toBeDefined();
      expect(calendarTile?.state).toBeNull();
      expect(calendarTile?.config.uploadedFilePath).toBe("");
      expect(calendarTile?.runtime.message).toBe(
        "Re-upload the ICS file to finish configuring this calendar tile."
      );
    } finally {
      await app.close();
    }
  });
});
