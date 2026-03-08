import { createDefaultSettings } from "../src/shared/defaults";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../src/shared/display/bitmap";
import {
  buildPreviewApps,
  renderAppFrames,
  renderIconPreviewFrames
} from "../src/shared/display/renderers";
import type { AppInstance } from "../src/shared/types";

function createApp(overrides: Partial<AppInstance>): AppInstance {
  return {
    id: crypto.randomUUID(),
    kind: "clock",
    name: "Clock",
    enabled: true,
    order: 0,
    durationMs: 4000,
    config: {
      face: "classic"
    },
    state: null,
    runtime: {
      status: "healthy",
      hiddenFromRotation: false
    },
    ...overrides
  };
}

function findActiveRows(bitmap: number[][]) {
  const activeRows = bitmap
    .map((row, rowIndex) => (row.some((value) => value > 0) ? rowIndex : -1))
    .filter((rowIndex) => rowIndex >= 0);

  return {
    first: activeRows[0] ?? -1,
    last: activeRows[activeRows.length - 1] ?? -1
  };
}

describe("renderers", () => {
  it("renders a 38x9 clock frame", () => {
    const settings = createDefaultSettings();
    const app = createApp({});

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));

    expect(frames).toHaveLength(1);
    expect(frames[0].bitmap).toHaveLength(DISPLAY_HEIGHT);
    expect(frames[0].bitmap[0]).toHaveLength(DISPLAY_WIDTH);
  });

  it("centers the classic clock vertically on the 9-row grid", () => {
    const settings = createDefaultSettings();
    const app = createApp({});

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));
    const activeRows = findActiveRows(frames[0].bitmap);

    expect(activeRows.first).toBe(1);
    expect(activeRows.last).toBe(7);
    expect(frames[0].bitmap[0].every((value) => value === 0)).toBe(true);
    expect(frames[0].bitmap[DISPLAY_HEIGHT - 1].every((value) => value === 0)).toBe(true);
  });

  it("filters hidden apps from preview output", () => {
    const settings = createDefaultSettings();
    const visible = createApp({ name: "Visible", order: 0 });
    const hidden = createApp({
      id: crypto.randomUUID(),
      name: "Hidden",
      order: 1,
      runtime: {
        status: "stale",
        hiddenFromRotation: true
      }
    });

    const previewApps = buildPreviewApps([visible, hidden], settings);

    expect(previewApps).toHaveLength(1);
    expect(previewApps[0].name).toBe("Visible");
  });

  it("creates marquee metadata for long scrolling metrics", () => {
    const settings = createDefaultSettings();
    const app = createApp({
      kind: "http_metric",
      name: "Metric",
      config: {
        title: "Requests",
        jsonPath: "value",
        url: "https://example.com",
        headersJson: "",
        token: "",
        tokenHeader: "Authorization",
        refreshIntervalMs: 60000,
        ttlMs: 120000
      },
      state: {
        kind: "http_metric",
        label: "Requests",
        value: "1234567890",
        fetchedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));

    expect(frames.length).toBeGreaterThan(1);
    expect(frames.some((frame) => frame.text === "Requests")).toBe(true);
    expect(frames.some((frame) => frame.marquee)).toBe(true);
  });

  it("uses colored pixels for weather icons while keeping text pixels active", () => {
    const settings = createDefaultSettings();
    const app = createApp({
      kind: "weather",
      name: "Weather",
      state: {
        kind: "weather",
        temperature: 25,
        units: "celsius",
        weatherCode: 0,
        isDay: true,
        fetchedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));
    const values = frames[0].bitmap.flat();

    expect(values.some((value) => value === 1)).toBe(true);
    expect(values.some((value) => value > 1)).toBe(true);
  });

  it("renders webhook frames with the returned icon and data payload", () => {
    const settings = createDefaultSettings();
    const app = createApp({
      kind: "webhook_metric",
      name: "n8n",
      config: {
        url: "https://example.com/hook",
        action: "stats",
        headersJson: "",
        bodyJson: "",
        token: "",
        tokenHeader: "Authorization",
        refreshIntervalMs: 60000,
        ttlMs: 120000
      },
      state: {
        kind: "webhook_metric",
        icon: "check",
        data: "42",
        updatedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));
    const values = frames[0].bitmap.flat();

    expect(frames[0].text).toBe("42");
    expect(frames[0].iconId).toBe("check");
    expect(values.some((value) => value === 1)).toBe(true);
    expect(values.some((value) => value === 3)).toBe(true);
  });

  it("renders calendar with a fixed icon and visible text from the first frame", () => {
    const settings = createDefaultSettings();
    settings.display.locale = "en-GB";
    settings.display.timezone = "UTC";
    settings.display.use24Hour = true;

    const app = createApp({
      kind: "calendar",
      name: "Calendar",
      durationMs: 7000,
      state: {
        kind: "calendar",
        sourceLabel: "Private ICS",
        title: "Standup",
        startAt: "2026-03-08T15:30:00.000Z",
        isAllDay: false,
        fetchedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));
    const firstFrame = frames[0].bitmap;
    const iconColumns = firstFrame.flatMap((row) => row.slice(0, 8));
    const textColumns = firstFrame.flatMap((row) => row.slice(10));

    expect(frames).toHaveLength(1);
    expect(frames[0].text).toBe("Standup 08/03 15:30");
    expect(frames[0].marquee).toBeDefined();
    expect(iconColumns.some((value) => value > 0)).toBe(true);
    expect(textColumns.some((value) => value > 0)).toBe(true);
  });

  it("always scrolls calendar messages even when they initially fit", () => {
    const settings = createDefaultSettings();
    settings.display.locale = "en-GB";
    settings.display.timezone = "UTC";
    settings.display.use24Hour = true;

    const app = createApp({
      kind: "calendar",
      name: "Calendar",
      durationMs: 7000,
      state: {
        kind: "calendar",
        sourceLabel: "Private ICS",
        title: "Demo",
        startAt: "2026-03-08T15:30:00.000Z",
        isAllDay: false,
        fetchedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));

    expect(frames).toHaveLength(1);
    expect(frames[0].marquee).toBeDefined();
  });

  it("creates icon preview frames using the icon label", () => {
    const frames = renderIconPreviewFrames("sun");
    const activeRows = findActiveRows(frames[0].bitmap);

    expect(frames).toHaveLength(1);
    expect(frames[0].iconId).toBe("sun");
    expect(frames[0].text).toBeUndefined();
    expect(activeRows.first).toBe(1);
    expect(activeRows.last).toBe(6);
    expect(frames[0].bitmap[0].every((value) => value === 0)).toBe(true);
    expect(frames[0].bitmap[DISPLAY_HEIGHT - 1].every((value) => value === 0)).toBe(true);
  });

  it("centers static icon-and-text compositions horizontally", () => {
    const settings = createDefaultSettings();
    const app = createApp({
      kind: "weather",
      name: "Weather",
      state: {
        kind: "weather",
        temperature: 5,
        units: "celsius",
        weatherCode: 0,
        isDay: true,
        fetchedAt: new Date().toISOString()
      }
    });

    const frames = renderAppFrames(app, settings, new Date("2026-03-08T14:24:00Z"));
    const leftMostLitColumn = frames[0].bitmap.reduce((min, row) => {
      const rowIndex = row.findIndex((value) => value > 0);
      if (rowIndex === -1) {
        return min;
      }
      return Math.min(min, rowIndex);
    }, DISPLAY_WIDTH);

    expect(leftMostLitColumn).toBeGreaterThan(0);
  });
});
