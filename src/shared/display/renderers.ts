import { createBitmap, cropBitmap, DISPLAY_HEIGHT, DISPLAY_WIDTH, getBitmapWidth, mergeBitmap } from "./bitmap.js";
import { renderTextBitmap } from "./font.js";
import { getIconBitmap, weatherIconId } from "./icons.js";
import { renderMarqueeBitmap } from "./marquee.js";
import { DEFAULT_SCROLL_SPEED } from "../defaults.js";
import type {
  AppInstance,
  CalendarState,
  Frame,
  HttpMetricState,
  Marquee,
  PixelFluxSettings,
  PreviewApp,
  WebhookMetricState,
  WeatherState
} from "../types.js";

interface MessageRenderOptions {
  forceScroll?: boolean;
  startFromRight?: boolean;
}

interface FixedIconMessageOptions {
  alwaysScroll?: boolean;
}

const ICON_MESSAGE_OFFSET_X = 10;
const ICON_GAP_X = 2;
const MARQUEE_GAP_PX = 8;
const LEGACY_WIDTH_OFFSET_X = Math.max(0, Math.floor((DISPLAY_WIDTH - 32) / 2));

function getActiveRowBounds(bitmap: number[][]) {
  let firstRow = -1;
  let lastRow = -1;

  for (let rowIndex = 0; rowIndex < bitmap.length; rowIndex += 1) {
    if (bitmap[rowIndex]?.some((value) => value > 0)) {
      if (firstRow === -1) {
        firstRow = rowIndex;
      }
      lastRow = rowIndex;
    }
  }

  if (firstRow === -1 || lastRow === -1) {
    return null;
  }

  return {
    firstRow,
    lastRow
  };
}

function getCenteredOffsetY(bitmap: number[][], containerHeight = DISPLAY_HEIGHT) {
  const bounds = getActiveRowBounds(bitmap);
  if (!bounds) {
    return 0;
  }

  const contentHeight = bounds.lastRow - bounds.firstRow + 1;
  const targetTop = Math.max(0, Math.floor((containerHeight - contentHeight) / 2));

  return targetTop - bounds.firstRow;
}

function getCenteredOffsetX(bitmap: number[][], containerWidth = DISPLAY_WIDTH) {
  return Math.max(0, Math.floor((containerWidth - getBitmapWidth(bitmap)) / 2));
}

function getIconSlotOffsetX(iconBitmap: number[][], slotWidth = ICON_MESSAGE_OFFSET_X) {
  return Math.max(0, Math.floor((slotWidth - getBitmapWidth(iconBitmap)) / 2));
}

function createFrame(
  bitmap: number[][],
  durationMs: number,
  text?: string,
  iconId?: string,
  marquee?: Marquee
): Frame {
  return {
    id: crypto.randomUUID(),
    durationMs,
    transition: "slide",
    bitmap,
    marquee,
    text,
    iconId
  };
}

function getScrollSpeed(settings: PixelFluxSettings) {
  return settings.display.scrollSpeed ?? DEFAULT_SCROLL_SPEED;
}

function buildLoopingStrip(content: number[][], gapWidth = MARQUEE_GAP_PX) {
  const contentWidth = getBitmapWidth(content);
  const cycleWidth = Math.max(1, contentWidth + gapWidth);
  let strip = createBitmap(cycleWidth + contentWidth, DISPLAY_HEIGHT);

  strip = mergeBitmap(strip, content, 0, 0);
  strip = mergeBitmap(strip, content, cycleWidth, 0);

  return {
    strip,
    cycleWidth
  };
}

function createMarqueeFrame(
  marquee: Marquee,
  durationMs: number,
  text?: string,
  iconId?: string
): Frame {
  return createFrame(
    renderMarqueeBitmap(marquee, 0),
    durationMs,
    text,
    iconId,
    marquee
  );
}

function renderStaticTextFrame(text: string, durationMs: number, iconId?: string): Frame {
  const textBitmap = renderTextBitmap(text);
  let composed = createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT);

  if (iconId) {
    const iconBitmap = getIconBitmap(iconId);
    const startX = getCenteredOffsetX(
      createBitmap(getBitmapWidth(iconBitmap) + ICON_GAP_X + getBitmapWidth(textBitmap), 1)
    );
    composed = mergeBitmap(
      composed,
      iconBitmap,
      startX,
      getCenteredOffsetY(iconBitmap)
    );
    composed = mergeBitmap(
      composed,
      textBitmap,
      startX + getBitmapWidth(iconBitmap) + ICON_GAP_X,
      getCenteredOffsetY(textBitmap)
    );
  } else {
    composed = mergeBitmap(
      composed,
      textBitmap,
      getCenteredOffsetX(textBitmap),
      getCenteredOffsetY(textBitmap)
    );
  }

  return createFrame(cropBitmap(composed), durationMs, text, iconId);
}

function renderLoopingTextFrames(
  text: string,
  durationMs: number,
  pixelsPerSecond: number
): Frame[] {
  const textBitmap = renderTextBitmap(text);
  let content = createBitmap(getBitmapWidth(textBitmap), DISPLAY_HEIGHT);
  content = mergeBitmap(content, textBitmap, 0, getCenteredOffsetY(textBitmap));

  const { strip, cycleWidth } = buildLoopingStrip(content);

  return [
    createMarqueeFrame(
      {
        strip,
        cycleWidth,
        viewportWidth: DISPLAY_WIDTH,
        viewportHeight: DISPLAY_HEIGHT,
        targetX: 0,
        targetY: 0,
        pixelsPerSecond
      },
      durationMs,
      text
    )
  ];
}

function renderLoopingFixedIconFrames(
  text: string,
  durationMs: number,
  iconId: string,
  pixelsPerSecond: number
): Frame[] {
  const textBitmap = renderTextBitmap(text);
  const iconBitmap = getIconBitmap(iconId);
  const textViewportWidth = DISPLAY_WIDTH - ICON_MESSAGE_OFFSET_X;
  let content = createBitmap(getBitmapWidth(textBitmap), DISPLAY_HEIGHT);
  content = mergeBitmap(content, textBitmap, 0, getCenteredOffsetY(textBitmap));

  const { strip, cycleWidth } = buildLoopingStrip(content);

  return [
    createMarqueeFrame(
      {
        strip,
        cycleWidth,
        viewportWidth: textViewportWidth,
        viewportHeight: DISPLAY_HEIGHT,
        targetX: ICON_MESSAGE_OFFSET_X,
        targetY: 0,
        pixelsPerSecond,
        fixedBitmap: iconBitmap,
        fixedOffsetX: getIconSlotOffsetX(iconBitmap),
        fixedOffsetY: getCenteredOffsetY(iconBitmap)
      },
      durationMs,
      text,
      iconId
    )
  ];
}

function renderMessage(
  text: string,
  durationMs: number,
  iconId?: string,
  options: MessageRenderOptions = {},
  pixelsPerSecond = DEFAULT_SCROLL_SPEED
): Frame[] {
  const textWidth = getBitmapWidth(renderTextBitmap(text));
  const contentWidth = textWidth + (iconId ? 10 : 0);
  if (!options.forceScroll && contentWidth <= DISPLAY_WIDTH) {
    return [renderStaticTextFrame(text, durationMs, iconId)];
  }

  if (iconId) {
    return renderLoopingFixedIconFrames(text, durationMs, iconId, pixelsPerSecond);
  }

  return renderLoopingTextFrames(text, durationMs, pixelsPerSecond);
}

function renderFixedIconMessage(
  text: string,
  durationMs: number,
  iconId: string,
  options: FixedIconMessageOptions = {},
  pixelsPerSecond = DEFAULT_SCROLL_SPEED
): Frame[] {
  const textBitmap = renderTextBitmap(text);
  const textViewportWidth = DISPLAY_WIDTH - ICON_MESSAGE_OFFSET_X;

  if (!options.alwaysScroll && getBitmapWidth(textBitmap) <= textViewportWidth) {
    return [renderStaticTextFrame(text, durationMs, iconId)];
  }

  return renderLoopingFixedIconFrames(text, durationMs, iconId, pixelsPerSecond);
}

function formatClockTime(date: Date, settings: PixelFluxSettings): string {
  const formatter = new Intl.DateTimeFormat(settings.display.locale, {
    timeZone: settings.display.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: !settings.display.use24Hour
  });

  return formatter.format(date).replace(/\s/g, "");
}

function formatClockSeconds(date: Date, settings: PixelFluxSettings): string {
  return new Intl.DateTimeFormat(settings.display.locale, {
    timeZone: settings.display.timezone,
    second: "2-digit"
  }).format(date);
}

function renderClockFrames(
  app: AppInstance,
  settings: PixelFluxSettings,
  now: Date
): Frame[] {
  const face = String(app.config.face ?? "classic");
  const timeLabel = formatClockTime(now, settings);
  const timeBitmap = renderTextBitmap(timeLabel);
  const base = mergeBitmap(
    createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT),
    timeBitmap,
    getCenteredOffsetX(timeBitmap),
    getCenteredOffsetY(timeBitmap)
  );
  let composed = base;

  if (face === "split") {
    const seconds = formatClockSeconds(now, settings);
    const secondsBitmap = renderTextBitmap(seconds);
    const result = createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    composed = mergeBitmap(
      result,
      renderTextBitmap(timeLabel.slice(0, 2)),
      LEGACY_WIDTH_OFFSET_X + 2,
      getCenteredOffsetY(renderTextBitmap(timeLabel.slice(0, 2)))
    );
    composed = mergeBitmap(
      composed,
      renderTextBitmap(timeLabel.slice(3)),
      LEGACY_WIDTH_OFFSET_X + 16,
      getCenteredOffsetY(renderTextBitmap(timeLabel.slice(3)))
    );
    composed = mergeBitmap(
      composed,
      secondsBitmap,
      LEGACY_WIDTH_OFFSET_X + 24,
      getCenteredOffsetY(secondsBitmap)
    );
  }

  if (face === "minimal") {
    const result = createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    const dots = renderTextBitmap(":");
    composed = mergeBitmap(
      result,
      renderTextBitmap(timeLabel.slice(0, 2)),
      LEGACY_WIDTH_OFFSET_X + 3,
      getCenteredOffsetY(renderTextBitmap(timeLabel.slice(0, 2)))
    );
    composed = mergeBitmap(
      composed,
      dots,
      LEGACY_WIDTH_OFFSET_X + 14,
      getCenteredOffsetY(dots)
    );
    composed = mergeBitmap(
      composed,
      renderTextBitmap(timeLabel.slice(3)),
      LEGACY_WIDTH_OFFSET_X + 18,
      getCenteredOffsetY(renderTextBitmap(timeLabel.slice(3)))
    );
  }

  return [createFrame(composed, app.durationMs, timeLabel)];
}

function formatTemperature(state: WeatherState): string {
  const suffix = state.units === "fahrenheit" ? "F" : "C";
  return `${Math.round(state.temperature)}${suffix}`;
}

function renderWeatherFrames(
  app: AppInstance,
  state: WeatherState | null,
  settings: PixelFluxSettings
): Frame[] {
  if (!state) {
    return renderMessage("NO WEATHER", app.durationMs, "cloud", {}, getScrollSpeed(settings));
  }

  return renderMessage(
    formatTemperature(state),
    app.durationMs,
    weatherIconId(state.weatherCode, state.isDay),
    {},
    getScrollSpeed(settings)
  );
}

function formatCalendarMessage(
  state: CalendarState | null,
  settings: PixelFluxSettings
): string {
  if (!state || !state.title || !state.startAt) {
    return "NO UPCOMING EVENTS";
  }

  const start = new Date(state.startAt);
  const dateLabel = new Intl.DateTimeFormat(settings.display.locale, {
    timeZone: settings.display.timezone,
    day: "2-digit",
    month: "2-digit"
  })
    .format(start)
    .replace(/\s/g, "");

  if (state.isAllDay) {
    return `${state.title} ${dateLabel}`;
  }

  const timeLabel = new Intl.DateTimeFormat(settings.display.locale, {
    timeZone: settings.display.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: !settings.display.use24Hour
  })
    .format(start)
    .replace(/\s/g, "");
  return `${state.title} ${dateLabel} ${timeLabel}`;
}

function renderCalendarFrames(
  app: AppInstance,
  state: CalendarState | null,
  settings: PixelFluxSettings
): Frame[] {
  return renderFixedIconMessage(
    formatCalendarMessage(state, settings),
    app.durationMs,
    "calendar",
    {
      alwaysScroll: true
    },
    getScrollSpeed(settings)
  );
}

function renderMetricFrames(
  app: AppInstance,
  state: HttpMetricState | null,
  iconId: string,
  settings: PixelFluxSettings
): Frame[] {
  if (!state) {
    return renderMessage("NO DATA", app.durationMs, iconId, {}, getScrollSpeed(settings));
  }

  const title = state.label.trim();
  const value = state.value.trim();
  if (!title) {
    return renderMessage(value, app.durationMs, iconId, {}, getScrollSpeed(settings));
  }

  const titleDuration = Math.max(1800, Math.floor(app.durationMs * 0.4));
  const valueDuration = Math.max(1400, app.durationMs - titleDuration);

  return [
    ...renderMessage(title, titleDuration, iconId, {}, getScrollSpeed(settings)),
    ...renderMessage(value, valueDuration, iconId, {}, getScrollSpeed(settings))
  ];
}

function renderWebhookFrames(
  app: AppInstance,
  state: WebhookMetricState | null,
  settings: PixelFluxSettings
): Frame[] {
  if (!state) {
    return renderMessage("NO DATA", app.durationMs, "webhook", {}, getScrollSpeed(settings));
  }

  const data = state.data.trim();
  return renderMessage(
    data || "NO DATA",
    app.durationMs,
    state.icon || "webhook",
    {},
    getScrollSpeed(settings)
  );
}

export function renderAppFrames(
  app: AppInstance,
  settings: PixelFluxSettings,
  now = new Date()
): Frame[] {
  switch (app.kind) {
    case "clock":
      return renderClockFrames(app, settings, now);
    case "weather":
      return renderWeatherFrames(app, app.state as WeatherState | null, settings);
    case "calendar":
      return renderCalendarFrames(app, app.state as CalendarState | null, settings);
    case "http_metric":
      return renderMetricFrames(app, app.state as HttpMetricState | null, "metric", settings);
    case "webhook_metric":
      return renderWebhookFrames(app, app.state as WebhookMetricState | null, settings);
    default:
      return [renderStaticTextFrame("UNKNOWN", app.durationMs)];
  }
}

export function buildPreviewApps(
  apps: AppInstance[],
  settings: PixelFluxSettings,
  now = new Date()
): PreviewApp[] {
  return [...apps]
    .filter((app) => app.enabled)
    .sort((left, right) => left.order - right.order)
    .filter((app) => !app.runtime.hiddenFromRotation)
    .map((app) => ({
      appId: app.id,
      name: app.name,
      kind: app.kind,
      durationMs: app.durationMs,
      status: app.runtime,
      frames: renderAppFrames(app, settings, now)
    }));
}

export function renderIconPreviewFrames(
  iconId: string,
  durationMs = 5000
): Frame[] {
  const iconBitmap = getIconBitmap(iconId);
  const composed = mergeBitmap(
    createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT),
    iconBitmap,
    getCenteredOffsetX(iconBitmap),
    getCenteredOffsetY(iconBitmap)
  );

  return [createFrame(composed, durationMs, undefined, iconId)];
}
