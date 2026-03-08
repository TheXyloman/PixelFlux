import { z } from "zod";
import type { AppKind } from "../shared/types.js";
import {
  DEFAULT_OFF_PIXEL_VISIBILITY,
  DEFAULT_SCROLL_SPEED
} from "../shared/defaults.js";

export const settingsSchema = z.object({
  display: z.object({
    timezone: z.string().min(1),
    locale: z.string().min(2),
    use24Hour: z.boolean(),
    pixelSize: z.number().int().min(8).max(40),
    brightness: z.number().min(0.2).max(1),
    scrollSpeed: z.number().min(4).max(30).optional(),
    offPixelVisibility: z.number().min(0.1).max(1).optional()
  }).transform((value) => ({
    ...value,
    scrollSpeed: value.scrollSpeed ?? DEFAULT_SCROLL_SPEED,
    offPixelVisibility: value.offPixelVisibility ?? DEFAULT_OFF_PIXEL_VISIBILITY
  })),
  weather: z.object({
    locationName: z.string().min(1),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    units: z.enum(["celsius", "fahrenheit"])
  }),
  previewPollMs: z.number().int().min(5000).max(60000)
});

const runtimeSchema = z.object({
  status: z.enum(["healthy", "idle", "error", "stale"]),
  hiddenFromRotation: z.boolean(),
  message: z.string().optional(),
  lastSuccessAt: z.string().optional(),
  lastErrorAt: z.string().optional(),
  lastUpdatedAt: z.string().optional(),
  staleAt: z.string().optional()
});

const appBaseSchema = z.object({
  id: z.string().min(1),
  kind: z.enum([
    "clock",
    "weather",
    "calendar",
    "http_metric",
    "webhook_metric"
  ] satisfies [AppKind, ...AppKind[]]),
  name: z.string().min(1),
  enabled: z.boolean(),
  order: z.number().int().min(0),
  durationMs: z.number().int().min(1000).max(60000),
  state: z.record(z.string(), z.unknown()).nullable(),
  runtime: runtimeSchema
});

const clockConfigSchema = z.object({
  face: z.enum(["classic", "split", "minimal"])
});

const weatherConfigSchema = z.object({});

const calendarConfigSchema = z.object({
  sourceMode: z.enum(["url", "upload"]).optional(),
  icsUrl: z.string().optional(),
  uploadedFilePath: z.string().optional(),
  uploadedFileName: z.string().optional(),
  ttlMs: z.number().int().min(60000).max(7 * 24 * 60 * 60 * 1000).optional()
}).transform((value) => ({
  sourceMode:
    value.sourceMode ??
    (value.uploadedFilePath && !value.icsUrl ? "upload" : "url"),
  icsUrl: value.icsUrl ?? "",
  uploadedFilePath: value.uploadedFilePath ?? "",
  uploadedFileName: value.uploadedFileName ?? "",
  ttlMs: value.ttlMs ?? 60 * 60 * 1000
}));

const httpMetricConfigSchema = z.object({
  url: z.string().optional(),
  title: z.string().min(1).optional(),
  label: z.string().optional(),
  jsonPath: z.string().optional(),
  headersJson: z.string().optional(),
  token: z.string().optional(),
  tokenHeader: z.string().min(1).optional(),
  refreshIntervalMs: z.number().int().min(30000).max(24 * 60 * 60 * 1000).optional(),
  ttlMs: z.number().int().min(60000).max(7 * 24 * 60 * 60 * 1000).optional()
}).transform((value) => ({
  url: value.url ?? "",
  title: value.title ?? value.label ?? "Metric",
  jsonPath: value.jsonPath ?? "",
  headersJson: value.headersJson ?? "",
  token: value.token ?? "",
  tokenHeader: value.tokenHeader ?? "Authorization",
  refreshIntervalMs: value.refreshIntervalMs ?? 5 * 60 * 1000,
  ttlMs: value.ttlMs ?? 20 * 60 * 1000
}));

const webhookMetricConfigSchema = z.object({
  url: z.string().optional(),
  action: z.string().optional(),
  headersJson: z.string().optional(),
  bodyJson: z.string().optional(),
  token: z.string().optional(),
  tokenHeader: z.string().min(1).optional(),
  refreshIntervalMs: z.number().int().min(30000).max(24 * 60 * 60 * 1000).optional(),
  ttlMs: z.number().int().min(60000).max(30 * 24 * 60 * 60 * 1000).optional(),
}).transform((value) => ({
  url: value.url ?? "",
  action: value.action ?? "status",
  headersJson: value.headersJson ?? "",
  bodyJson: value.bodyJson ?? "",
  token: value.token ?? "",
  tokenHeader: value.tokenHeader ?? "Authorization",
  refreshIntervalMs: value.refreshIntervalMs ?? 5 * 60 * 1000,
  ttlMs: value.ttlMs ?? 24 * 60 * 60 * 1000
}));

export const appSchema = appBaseSchema.extend({
  config: z.record(z.string(), z.unknown())
});

export const tileBackupAppSchema = z.object({
  kind: appBaseSchema.shape.kind,
  name: z.string().min(1),
  enabled: z.boolean(),
  order: z.number().int().min(0),
  durationMs: z.number().int().min(1000).max(60000),
  config: z.record(z.string(), z.unknown())
});

export const tileBackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().min(1),
  apps: z.array(tileBackupAppSchema),
  notes: z.array(z.string()).optional()
});

export const createAppSchema = z.object({
  kind: appBaseSchema.shape.kind
});

export const httpMetricTestSchema = z.object({
  config: httpMetricConfigSchema.optional()
});

export const webhookMetricTestSchema = z.object({
  config: webhookMetricConfigSchema.optional()
});

export const calendarUploadSchema = z.object({
  fileName: z.string().min(1),
  content: z.string().min(1)
});

export function parseAppConfig(kind: AppKind, value: unknown): Record<string, unknown> {
  switch (kind) {
    case "clock":
      return clockConfigSchema.parse(value);
    case "weather":
      return weatherConfigSchema.parse(value);
    case "calendar":
      return calendarConfigSchema.parse(value);
    case "http_metric":
      return httpMetricConfigSchema.parse(value);
    case "webhook_metric":
      return webhookMetricConfigSchema.parse(value);
    default:
      return z.record(z.string(), z.unknown()).parse(value);
  }
}
