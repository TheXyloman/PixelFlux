import type { AppInstance, PixelFluxSettings } from "./types.js";

export const DEFAULT_SCROLL_SPEED = 12.6;
export const DEFAULT_OFF_PIXEL_VISIBILITY = 0.62;

export function createDefaultSettings(): PixelFluxSettings {
  return {
    display: {
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      locale: "en-GB",
      use24Hour: false,
      pixelSize: 16,
      brightness: 0.95,
      scrollSpeed: DEFAULT_SCROLL_SPEED,
      offPixelVisibility: DEFAULT_OFF_PIXEL_VISIBILITY
    },
    weather: {
      locationName: "London",
      latitude: 51.5072,
      longitude: -0.1276,
      units: "celsius"
    },
    previewPollMs: 15000
  };
}

export function createDefaultApps(): AppInstance[] {
  return [
    {
      id: crypto.randomUUID(),
      kind: "clock",
      name: "Main Clock",
      enabled: true,
      order: 0,
      durationMs: 7000,
      config: {
        face: "classic"
      },
      state: null,
      runtime: {
        status: "healthy",
        hiddenFromRotation: false
      }
    },
    {
      id: crypto.randomUUID(),
      kind: "weather",
      name: "Weather",
      enabled: true,
      order: 1,
      durationMs: 5000,
      config: {},
      state: null,
      runtime: {
        status: "idle",
        hiddenFromRotation: false
      }
    }
  ];
}
