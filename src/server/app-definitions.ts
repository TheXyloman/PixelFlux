import type { AppDefinition, AppKind } from "../shared/types.js";

const APP_DEFINITIONS: Record<AppKind, AppDefinition> = {
  clock: {
    id: "clock",
    kind: "clock",
    name: "Clock",
    description: "Time display with compact pixel clockfaces.",
    defaultDurationMs: 7000,
    refreshPolicy: {
      kind: "manual"
    },
    defaultConfig: {
      face: "classic"
    },
    configSchema: [
      {
        key: "face",
        label: "Clockface",
        type: "select",
        required: true,
        options: [
          { label: "Classic", value: "classic" },
          { label: "Split + seconds", value: "split" },
          { label: "Minimal", value: "minimal" }
        ]
      }
    ]
  },
  weather: {
    id: "weather",
    kind: "weather",
    name: "Weather",
    description: "Current conditions using the global location settings.",
    defaultDurationMs: 5000,
    refreshPolicy: {
      kind: "interval",
      defaultIntervalMs: 10 * 60 * 1000,
      staleAfterMs: 30 * 60 * 1000
    },
    defaultConfig: {},
    configSchema: []
  },
  calendar: {
    id: "calendar",
    kind: "calendar",
    name: "Calendar",
    description: "Next upcoming event from an ICS/iCal URL or uploaded file.",
    defaultDurationMs: 7000,
    refreshPolicy: {
      kind: "interval",
      defaultIntervalMs: 15 * 60 * 1000,
      staleAfterMs: 60 * 60 * 1000
    },
    defaultConfig: {
      sourceMode: "url",
      icsUrl: "",
      uploadedFilePath: "",
      uploadedFileName: "",
      ttlMs: 60 * 60 * 1000
    },
    configSchema: [
      {
        key: "sourceMode",
        label: "Calendar source",
        type: "select",
        required: true,
        options: [
          { label: "ICS URL", value: "url" },
          { label: "Uploaded ICS file", value: "upload" }
        ]
      },
      {
        key: "icsUrl",
        label: "ICS feed URL",
        type: "text",
        placeholder: "https://calendar.google.com/calendar/ical/..."
      },
      {
        key: "ttlMs",
        label: "Stale after (ms)",
        type: "number",
        min: 60000,
        step: 60000,
        help: "Hide the tile when the source has not refreshed within this window."
      }
    ]
  },
  http_metric: {
    id: "http_metric",
    kind: "http_metric",
    name: "HTTP Metric",
    description: "Fetch JSON and extract a value from a dot-path.",
    defaultDurationMs: 6000,
    refreshPolicy: {
      kind: "interval",
      defaultIntervalMs: 5 * 60 * 1000,
      staleAfterMs: 20 * 60 * 1000
    },
    defaultConfig: {
      url: "",
      title: "Metric",
      jsonPath: "",
      headersJson: "",
      token: "",
      tokenHeader: "Authorization",
      refreshIntervalMs: 5 * 60 * 1000,
      ttlMs: 20 * 60 * 1000
    },
    configSchema: [
      {
        key: "url",
        label: "JSON endpoint",
        type: "text",
        required: true,
        placeholder: "https://example.com/stats"
      },
      {
        key: "title",
        label: "Title",
        type: "text",
        required: true
      },
      {
        key: "jsonPath",
        label: "Dot-path",
        type: "text",
        required: true,
        placeholder: "data.total"
      },
      {
        key: "headersJson",
        label: "Headers JSON",
        type: "textarea",
        placeholder: "{\"X-API-Key\": \"abc\"}"
      },
      {
        key: "token",
        label: "Token",
        type: "password"
      },
      {
        key: "tokenHeader",
        label: "Token header",
        type: "text",
        placeholder: "Authorization"
      },
      {
        key: "refreshIntervalMs",
        label: "Refresh interval (ms)",
        type: "number",
        min: 30000,
        step: 30000
      },
      {
        key: "ttlMs",
        label: "Stale after (ms)",
        type: "number",
        min: 60000,
        step: 60000
      }
    ]
  },
  webhook_metric: {
    id: "webhook_metric",
    kind: "webhook_metric",
    name: "n8n Webhook",
    description: "POST to n8n, read back { icon, data }, and render it as a tile.",
    defaultDurationMs: 6000,
    refreshPolicy: {
      kind: "interval",
      defaultIntervalMs: 5 * 60 * 1000,
      staleAfterMs: 24 * 60 * 60 * 1000
    },
    defaultConfig: {
      url: "",
      action: "status",
      headersJson: "",
      bodyJson: "",
      token: "",
      tokenHeader: "Authorization",
      refreshIntervalMs: 5 * 60 * 1000,
      ttlMs: 24 * 60 * 60 * 1000,
    },
    configSchema: [
      {
        key: "url",
        label: "Webhook URL",
        type: "text",
        required: true,
        placeholder: "https://example.com/webhook"
      },
      {
        key: "action",
        label: "Action header",
        type: "text",
        required: true,
        placeholder: "status"
      },
      {
        key: "headersJson",
        label: "Headers JSON",
        type: "textarea",
        placeholder: "{\"X-App\": \"PixelFlux\"}"
      },
      {
        key: "bodyJson",
        label: "POST body JSON",
        type: "textarea",
        placeholder: "{\"request\": true}"
      },
      {
        key: "token",
        label: "Token",
        type: "password"
      },
      {
        key: "tokenHeader",
        label: "Token header",
        type: "text",
        placeholder: "Authorization"
      },
      {
        key: "refreshIntervalMs",
        label: "Refresh interval (ms)",
        type: "number",
        min: 30000,
        step: 30000
      },
      {
        key: "ttlMs",
        label: "Stale after (ms)",
        type: "number",
        min: 60000,
        step: 60000
      }
    ]
  }
};

export function listAppDefinitions(): AppDefinition[] {
  return Object.values(APP_DEFINITIONS);
}

export function getAppDefinition(kind: AppKind): AppDefinition {
  return APP_DEFINITIONS[kind];
}
