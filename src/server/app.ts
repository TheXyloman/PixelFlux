import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import type { ZodError } from "zod";
import { listAppDefinitions } from "./app-definitions.js";
import { PixelFluxStore } from "./db.js";
import {
  parseAppConfig,
  appSchema,
  calendarUploadSchema,
  createAppSchema,
  httpMetricTestSchema,
  tileBackupSchema,
  webhookMetricTestSchema,
  settingsSchema
} from "./schemas.js";
import { RefreshService } from "./services/refresh-service.js";
import { searchLocations } from "./providers/weather.js";
import { listIconCatalog } from "../shared/display/icons.js";

interface CreateServerOptions {
  rootDir?: string;
}

function sanitizeCalendarFileName(fileName: string): string {
  const baseName = basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "-");
  if (!baseName) {
    return "calendar.ics";
  }

  return extname(baseName).toLowerCase() === ".ics" ? baseName : `${baseName}.ics`;
}

export async function createServer(options: CreateServerOptions = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const clientDist = join(rootDir, "dist/client");
  const store = new PixelFluxStore(join(rootDir, "pixelflux.db"));
  const refreshService = new RefreshService(store);

  const app = Fastify({
    logger: false
  });

  app.setErrorHandler((error, request, reply) => {
    const zodError = error as ZodError;
    if ("issues" in zodError) {
      reply.status(400).send({
        message: "Validation error",
        issues: zodError.issues
      });
      return;
    }

    request.log.error(error);
    const statusCode =
      typeof (error as { statusCode?: number }).statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : 500;
    reply.status(statusCode).send({
      message: error instanceof Error ? error.message : "Unexpected server error."
    });
  });

  app.get("/api/settings", async () => store.getSettings());

  app.put("/api/settings", async (request) => {
    const payload = settingsSchema.parse(request.body);
    const settings = store.updateSettings(payload);
    await refreshService.refreshDueApps(true);
    return settings;
  });

  app.get("/api/apps", async () => ({
    apps: store.listApps(),
    definitions: listAppDefinitions()
  }));

  app.get("/api/apps/backup", async () => store.exportTileBackup());

  app.post("/api/apps/import", async (request) => {
    const payload = tileBackupSchema.parse(request.body);
    return store.importTileBackup(payload.apps);
  });

  app.get("/api/icons", async () => ({
    icons: listIconCatalog()
  }));

  app.post("/api/apps", async (request, reply) => {
    const payload = createAppSchema.parse(request.body);
    const created = store.createApp(payload.kind);
    await refreshService.refreshApp(created.id);
    reply.status(201);
    return created;
  });

  app.put("/api/apps", async (request) => {
    const payload = appSchema.parse(request.body);
    const current = store.getApp(payload.id);
    if (!current) {
      throw new Error("App not found.");
    }

    const next = store.saveApp({
      ...current,
      name: payload.name,
      enabled: payload.enabled,
      order: payload.order,
      durationMs: payload.durationMs,
      config: parseAppConfig(payload.kind, payload.config)
    });
    await refreshService.refreshApp(next.id);
    return next;
  });

  app.delete("/api/apps/:id", async (request, reply) => {
    const params = request.params as { id: string };
    const deleted = store.deleteApp(params.id);
    if (!deleted) {
      reply.status(404);
      return {
        message: "App not found."
      };
    }

    return reply.code(204).send();
  });

  app.post("/api/integrations/http/:id/test", async (request) => {
    const params = request.params as { id: string };
    const payload = httpMetricTestSchema.parse(request.body ?? {});
    try {
      return await refreshService.testHttpMetric(params.id, payload.config as never);
    } catch (error) {
      const nextError =
        error instanceof Error ? error : new Error("HTTP source test failed.");
      throw Object.assign(
        nextError,
        { statusCode: (error as { statusCode?: number })?.statusCode ?? 400 }
      );
    }
  });

  app.post("/api/integrations/webhook/:id/test", async (request) => {
    const params = request.params as { id: string };
    const payload = webhookMetricTestSchema.parse(request.body ?? {});
    try {
      return await refreshService.testWebhookMetric(params.id, payload.config as never);
    } catch (error) {
      const nextError =
        error instanceof Error ? error : new Error("Webhook source test failed.");
      throw Object.assign(
        nextError,
        { statusCode: (error as { statusCode?: number })?.statusCode ?? 400 }
      );
    }
  });

  app.post("/api/calendar/uploads", async (request, reply) => {
    const payload = calendarUploadSchema.parse(request.body);
    const uploadsDir = join(rootDir, "storage", "calendar-uploads");
    mkdirSync(uploadsDir, { recursive: true });

    const safeName = sanitizeCalendarFileName(payload.fileName);
    const filePath = join(uploadsDir, `${crypto.randomUUID()}-${safeName}`);
    writeFileSync(filePath, payload.content, "utf8");

    reply.status(201);
    return {
      fileName: safeName,
      filePath
    };
  });

  app.get("/api/display/preview", async () => refreshService.getPreviewPayload());

  app.get("/api/weather/locations", async (request) => {
    const query = request.query as { q?: string };
    return searchLocations(query.q ?? "");
  });

  app.get("/api/health", async () => ({
    ok: true,
    now: new Date().toISOString()
  }));

  if (existsSync(clientDist)) {
    await app.register(fastifyStatic, {
      root: clientDist
    });

    app.get("/", async (_, reply) => reply.sendFile("index.html"));
    app.get("/display", async (_, reply) => reply.sendFile("index.html"));
    app.get("/settings", async (_, reply) => reply.sendFile("index.html"));
  }

  app.addHook("onClose", async () => {
    refreshService.stop();
  });

  await refreshService.prime();
  refreshService.start();

  return app;
}
