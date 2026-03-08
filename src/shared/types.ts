export type AppKind =
  | "clock"
  | "weather"
  | "calendar"
  | "http_metric"
  | "webhook_metric";

export type Transition = "hold" | "fade" | "slide";

export type Bitmap = number[][];

export interface Marquee {
  strip: Bitmap;
  cycleWidth: number;
  viewportWidth: number;
  viewportHeight: number;
  targetX: number;
  targetY: number;
  pixelsPerSecond: number;
  fixedBitmap?: Bitmap;
  fixedOffsetX?: number;
  fixedOffsetY?: number;
}

export interface Frame {
  id: string;
  durationMs: number;
  transition: Transition;
  bitmap: Bitmap;
  marquee?: Marquee;
  text?: string;
  iconId?: string;
}

export interface DisplaySettings {
  timezone: string;
  locale: string;
  use24Hour: boolean;
  pixelSize: number;
  brightness: number;
  scrollSpeed: number;
  offPixelVisibility: number;
}

export interface WeatherSettings {
  locationName: string;
  latitude: number;
  longitude: number;
  units: "celsius" | "fahrenheit";
}

export interface PixelFluxSettings {
  display: DisplaySettings;
  weather: WeatherSettings;
  previewPollMs: number;
}

export interface WeatherState {
  kind: "weather";
  temperature: number;
  units: "celsius" | "fahrenheit";
  weatherCode: number;
  isDay: boolean;
  fetchedAt: string;
}

export interface CalendarState {
  kind: "calendar";
  sourceLabel: string;
  title: string | null;
  startAt: string | null;
  isAllDay: boolean;
  fetchedAt: string;
}

export interface HttpMetricState {
  kind: "http_metric";
  label: string;
  value: string;
  fetchedAt: string;
}

export interface WebhookMetricState {
  kind: "webhook_metric";
  icon: string;
  data: string;
  updatedAt: string;
}

export type AppState =
  | WeatherState
  | CalendarState
  | HttpMetricState
  | WebhookMetricState;

export interface AppRuntimeStatus {
  status: "healthy" | "idle" | "error" | "stale";
  hiddenFromRotation: boolean;
  message?: string;
  lastSuccessAt?: string;
  lastErrorAt?: string;
  lastUpdatedAt?: string;
  staleAt?: string;
}

export interface AppInstance {
  id: string;
  kind: AppKind;
  name: string;
  enabled: boolean;
  order: number;
  durationMs: number;
  config: Record<string, unknown>;
  state: AppState | null;
  runtime: AppRuntimeStatus;
}

export type ConfigFieldType =
  | "text"
  | "number"
  | "boolean"
  | "select"
  | "password"
  | "textarea";

export interface AppConfigFieldOption {
  label: string;
  value: string;
}

export interface AppConfigField {
  key: string;
  label: string;
  type: ConfigFieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: AppConfigFieldOption[];
}

export interface RefreshPolicy {
  kind: "manual" | "interval" | "event";
  defaultIntervalMs?: number;
  staleAfterMs?: number;
}

export interface AppDefinition {
  id: AppKind;
  kind: AppKind;
  name: string;
  description: string;
  configSchema: AppConfigField[];
  defaultConfig: Record<string, unknown>;
  defaultDurationMs: number;
  refreshPolicy: RefreshPolicy;
}

export interface PreviewApp {
  appId: string;
  name: string;
  kind: AppKind;
  durationMs: number;
  status: AppRuntimeStatus;
  frames: Frame[];
}

export interface PreviewPayload {
  generatedAt: string;
  settings: PixelFluxSettings;
  apps: PreviewApp[];
}

export interface WeatherLocationResult {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface CalendarUploadResponse {
  fileName: string;
  filePath: string;
}

export interface IconCatalogItem {
  id: string;
  label: string;
}

export interface TileBackupApp {
  kind: AppKind;
  name: string;
  enabled: boolean;
  order: number;
  durationMs: number;
  config: Record<string, unknown>;
}

export interface TileBackupPayload {
  version: 1;
  exportedAt: string;
  apps: TileBackupApp[];
  notes?: string[];
}

export interface TileImportResponse {
  importedCount: number;
  apps: AppInstance[];
  warnings: string[];
}
