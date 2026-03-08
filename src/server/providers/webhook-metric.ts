import type { WebhookMetricState } from "../../shared/types.js";
import {
  parseHeadersJson
} from "./http-metric.js";
import { isIconId } from "../../shared/display/icons.js";

export interface WebhookMetricConfig {
  url: string;
  action: string;
  headersJson: string;
  bodyJson: string;
  token: string;
  tokenHeader: string;
  refreshIntervalMs: number;
  ttlMs: number;
}

function normalizeTokenHeader(tokenHeader: string, token: string): string {
  if (tokenHeader.toLowerCase() === "authorization" && !token.startsWith("Bearer ")) {
    return `Bearer ${token}`;
  }

  return token;
}

function parseOptionalBody(bodyJson: string): string | undefined {
  if (!bodyJson.trim()) {
    return undefined;
  }

  const parsed = JSON.parse(bodyJson);
  return JSON.stringify(parsed);
}

function serializeWebhookData(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return JSON.stringify(value);
}

export async function fetchWebhookMetricState(
  config: WebhookMetricConfig
): Promise<WebhookMetricState> {
  const headers = parseHeadersJson(config.headersJson);
  headers.action = config.action;

  if (config.token.trim()) {
    headers[config.tokenHeader] = normalizeTokenHeader(
      config.tokenHeader,
      config.token.trim()
    );
  }

  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json"
    },
    body: parseOptionalBody(config.bodyJson)
  });

  if (!response.ok) {
    throw new Error(`Webhook source request failed with ${response.status}.`);
  }

  const payload = (await response.json().catch(() => null)) as
    | {
        icon?: unknown;
        data?: unknown;
      }
    | null;

  if (!payload || payload.data === undefined || payload.data === null) {
    throw new Error("Webhook source must return JSON with a data field.");
  }

  const iconId = typeof payload.icon === "string" && isIconId(payload.icon)
    ? payload.icon
    : "webhook";

  return {
    kind: "webhook_metric",
    icon: iconId,
    data: serializeWebhookData(payload.data),
    updatedAt: new Date().toISOString()
  };
}
