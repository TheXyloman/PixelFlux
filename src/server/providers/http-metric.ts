import type { HttpMetricState } from "../../shared/types.js";

export interface HttpMetricConfig {
  url: string;
  title: string;
  jsonPath: string;
  headersJson: string;
  token: string;
  tokenHeader: string;
  refreshIntervalMs: number;
  ttlMs: number;
}

export function extractValueByPath(input: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((value, segment) => {
    if (value && typeof value === "object" && segment in value) {
      return Reflect.get(value, segment);
    }

    return undefined;
  }, input);
}

export function parseHeadersJson(headersJson: string): Record<string, string> {
  if (!headersJson.trim()) {
    return {};
  }

  const parsed = JSON.parse(headersJson);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Headers JSON must be an object.");
  }

  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [key, String(value)])
  );
}

function normalizeTokenHeader(tokenHeader: string, token: string): string {
  if (tokenHeader.toLowerCase() === "authorization" && !token.startsWith("Bearer ")) {
    return `Bearer ${token}`;
  }

  return token;
}

export async function fetchHttpMetricState(
  config: HttpMetricConfig
): Promise<HttpMetricState> {
  const headers = parseHeadersJson(config.headersJson);
  if (config.token.trim()) {
    headers[config.tokenHeader] = normalizeTokenHeader(
      config.tokenHeader,
      config.token.trim()
    );
  }

  const response = await fetch(config.url, {
    headers
  });

  if (!response.ok) {
    throw new Error(`HTTP metric request failed with ${response.status}.`);
  }

  const payload = (await response.json()) as unknown;
  const value = extractValueByPath(payload, config.jsonPath);

  if (value === undefined || value === null) {
    throw new Error(`JSON path "${config.jsonPath}" did not resolve.`);
  }

  return {
    kind: "http_metric",
    label: config.title,
    value: String(value),
    fetchedAt: new Date().toISOString()
  };
}
