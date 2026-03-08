import type {
  AppDefinition,
  AppInstance,
  CalendarUploadResponse,
  IconCatalogItem,
  PixelFluxSettings,
  PreviewPayload,
  TileBackupPayload,
  TileImportResponse,
  WeatherLocationResult
} from "../shared/types";

interface AppsResponse {
  apps: AppInstance[];
  definitions: AppDefinition[];
}

interface IconCatalogResponse {
  icons: IconCatalogItem[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && init.body !== null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: string }
      | null;
    throw new Error(payload?.message ?? `Request failed with ${response.status}.`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function fetchSettings(): Promise<PixelFluxSettings> {
  return request("/api/settings");
}

export function updateSettings(settings: PixelFluxSettings): Promise<PixelFluxSettings> {
  return request("/api/settings", {
    method: "PUT",
    body: JSON.stringify(settings)
  });
}

export function fetchApps(): Promise<AppsResponse> {
  return request("/api/apps");
}

export function fetchTileBackup(): Promise<TileBackupPayload> {
  return request("/api/apps/backup");
}

export function importTileBackup(backup: TileBackupPayload): Promise<TileImportResponse> {
  return request("/api/apps/import", {
    method: "POST",
    body: JSON.stringify(backup)
  });
}

export async function fetchIcons(): Promise<IconCatalogItem[]> {
  const response = await request<IconCatalogResponse>("/api/icons");
  return response.icons;
}

export function createApp(kind: AppInstance["kind"]): Promise<AppInstance> {
  return request("/api/apps", {
    method: "POST",
    body: JSON.stringify({ kind })
  });
}

export function saveApp(app: AppInstance): Promise<AppInstance> {
  return request("/api/apps", {
    method: "PUT",
    body: JSON.stringify(app)
  });
}

export function deleteApp(id: string): Promise<void> {
  return request(`/api/apps/${id}`, {
    method: "DELETE"
  });
}

export function fetchPreview(): Promise<PreviewPayload> {
  return request("/api/display/preview");
}

export function searchWeatherLocations(query: string): Promise<WeatherLocationResult[]> {
  return request(`/api/weather/locations?q=${encodeURIComponent(query)}`);
}

export async function uploadCalendarFile(file: File): Promise<CalendarUploadResponse> {
  return request("/api/calendar/uploads", {
    method: "POST",
    body: JSON.stringify({
      fileName: file.name,
      content: await file.text()
    })
  });
}

export function testHttpIntegration(id: string, config?: AppInstance["config"]) {
  return request<{ label: string; value: string; fetchedAt: string }>(
    `/api/integrations/http/${id}/test`,
    {
      method: "POST",
      body: JSON.stringify({ config })
    }
  );
}

export function testWebhookIntegration(id: string, config?: AppInstance["config"]) {
  return request<{ icon: string; data: string; updatedAt: string }>(
    `/api/integrations/webhook/${id}/test`,
    {
      method: "POST",
      body: JSON.stringify({ config })
    }
  );
}
