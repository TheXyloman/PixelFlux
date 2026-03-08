import type { IconCatalogItem, Bitmap } from "../types.js";
import { bitmapFromPattern, DISPLAY_HEIGHT } from "./bitmap.js";
import { PIXEL_TONES } from "./palette.js";

const COLOR_MAP = {
  ".": PIXEL_TONES.off,
  W: PIXEL_TONES.white,
  B: PIXEL_TONES.blue,
  L: PIXEL_TONES.lightBlue,
  G: PIXEL_TONES.green,
  Y: PIXEL_TONES.yellow,
  O: PIXEL_TONES.orange,
  R: PIXEL_TONES.red
} as const;

function createIcon(
  id: string,
  label: string,
  pattern: string[]
): IconCatalogItem & { bitmap: Bitmap } {
  const trimmedPattern = trimPatternVertical(pattern);
  return {
    id,
    label,
    bitmap: bitmapFromPattern(centerPatternVertical(trimmedPattern, DISPLAY_HEIGHT), COLOR_MAP)
  };
}

function trimPatternVertical(pattern: string[]): string[] {
  const firstRow = pattern.findIndex((row) => [...row].some((cell) => cell !== "."));
  const lastRow =
    pattern.length -
    1 -
    [...pattern].reverse().findIndex((row) => [...row].some((cell) => cell !== "."));

  if (firstRow === -1 || lastRow === -1) {
    return pattern;
  }

  return pattern.slice(firstRow, lastRow + 1);
}

function centerPatternVertical(pattern: string[], targetHeight: number): string[] {
  if (pattern.length >= targetHeight) {
    return pattern.slice(0, targetHeight);
  }

  const width = pattern[0]?.length ?? 0;
  const padRow = ".".repeat(width);
  const remaining = targetHeight - pattern.length;
  const topPad = Math.floor(remaining / 2);
  const bottomPad = remaining - topPad;

  return [
    ...Array.from({ length: topPad }, () => padRow),
    ...pattern,
    ...Array.from({ length: bottomPad }, () => padRow)
  ];
}

const ICONS = [
  createIcon("sun", "Sun", [
    "..YY....",
    ".YYYY...",
    "YYWWYY..",
    "YYWWYY..",
    ".YYYY...",
    "..YY....",
    "........",
    "........"
  ]),
  createIcon("moon", "Moon", [
    "..BB....",
    ".BWWB...",
    "BW......",
    "BW......",
    ".BWWB...",
    "..BB....",
    "........",
    "........"
  ]),
  createIcon("partly_day", "Partly Cloudy Day", [
    "..YY....",
    ".YYYY...",
    "YYWYYWW.",
    ".WWWWWWW",
    "WWWWWWWW",
    ".WWWWWW.",
    "........",
    "........"
  ]),
  createIcon("partly_night", "Partly Cloudy Night", [
    "..BB....",
    ".BWWB...",
    "BW.WWWW.",
    ".WWWWWWW",
    "WWWWWWWW",
    ".WWWWWW.",
    "........",
    "........"
  ]),
  createIcon("cloud", "Cloud", [
    "........",
    "...WW...",
    ".WWWWWW.",
    "WWWWWWWW",
    "WWWWWWWW",
    ".WWWWWW.",
    "........",
    "........"
  ]),
  createIcon("rain", "Rain", [
    "...WW...",
    ".WWWWWW.",
    "WWWWWWWW",
    "WWWWWWWW",
    ".WWWWWW.",
    "..B..B..",
    ".B..B...",
    "B..B...."
  ]),
  createIcon("storm", "Storm", [
    "...WW...",
    ".WWWWWW.",
    "WWWWWWWW",
    ".WWWWWW.",
    "...WW...",
    "..YY....",
    ".YY.....",
    "..Y....."
  ]),
  createIcon("snow", "Snow", [
    "...WW...",
    ".WWWWWW.",
    "WWWWWWWW",
    ".WWWWWW.",
    "..B..B..",
    ".B.WW.B.",
    "..B..B..",
    "........"
  ]),
  createIcon("fog", "Fog", [
    "........",
    ".WWWWWW.",
    "........",
    ".BBBBBB.",
    "........",
    ".WWWWWW.",
    "........",
    "........"
  ]),
  createIcon("calendar", "Calendar", [
    ".BBBBBB.",
    ".BWWWWB.",
    ".BWWWWB.",
    ".BWWWWB.",
    ".BWBBWB.",
    ".BWWWWB.",
    ".BBBBBB.",
    "........"
  ]),
  createIcon("calendar_day", "Calendar Day", [
    ".BBBBBB.",
    ".BWWWWB.",
    ".BWYYWB.",
    ".BWYYWB.",
    ".BWYYWB.",
    ".BWWWWB.",
    ".BBBBBB.",
    "........"
  ]),
  createIcon("calendar_check", "Calendar Check", [
    ".BBBBBB.",
    ".BWWWWB.",
    ".BWWWGB.",
    ".BWWGGB.",
    ".BWGGBB.",
    ".BGGWWB.",
    ".BBBBBB.",
    "........"
  ]),
  createIcon("metric", "Metric", [
    ".....G..",
    "....GG..",
    "...GGG..",
    "..GGGG..",
    ".GGGGG..",
    "GGGGGG..",
    "........",
    "........"
  ]),
  createIcon("webhook", "Webhook", [
    "GG....GG",
    ".GG..GG.",
    "..BBBB..",
    "...BB...",
    "..BBBB..",
    ".GG..GG.",
    "GG....GG",
    "........"
  ]),
  createIcon("check", "Check", [
    "........",
    "......G.",
    ".....GG.",
    "G...GG..",
    ".G.GG...",
    "..GG....",
    "...G....",
    "........"
  ]),
  createIcon("alert", "Alert", [
    "...YY...",
    "..YYYY..",
    "..YYYY..",
    "...YY...",
    "...YY...",
    "........",
    "...YY...",
    "........"
  ]),
  createIcon("info", "Info", [
    "...LL...",
    "...LL...",
    "........",
    "...WW...",
    "...WW...",
    "...WW...",
    "..WWWW..",
    "........"
  ]),
  createIcon("bell", "Bell", [
    "...YY...",
    "..YYYY..",
    "..YYYY..",
    "..YYYY..",
    "..YYYY..",
    ".YYYYYY.",
    "...WW...",
    "........"
  ]),
  createIcon("message", "Message", [
    "........",
    ".BBBBBB.",
    ".BWWWWB.",
    ".BWBBWB.",
    ".BWWWWB.",
    ".BBBBBB.",
    "...BB...",
    "........"
  ]),
  createIcon("heart", "Heart", [
    ".RR..RR.",
    "RRRRRRRR",
    "RRRRRRRR",
    ".RRRRRR.",
    "..RRRR..",
    "...RR...",
    "........",
    "........"
  ]),
  createIcon("star", "Star", [
    "...YY...",
    "Y..YY..Y",
    ".YYYYYY.",
    "..YYYY..",
    ".YYYYYY.",
    "Y..YY..Y",
    "...YY...",
    "........"
  ]),
  createIcon("fire", "Fire", [
    "...O....",
    "..OOY...",
    "..OYY...",
    ".OYYYY..",
    ".OYYYR..",
    "..ORR...",
    "...R....",
    "........"
  ]),
  createIcon("chart_up", "Chart Up", [
    ".......G",
    "......GG",
    ".....G.G",
    "....G..G",
    "...G...G",
    "..G....G",
    ".GGGGGGG",
    "........"
  ]),
  createIcon("chart_down", "Chart Down", [
    "G.......",
    "GG......",
    "G.G.....",
    "G..G....",
    "G...G...",
    "G....G..",
    "GGGGGGG.",
    "........"
  ]),
  createIcon("flag", "Flag", [
    "..W.....",
    "..WGGGG.",
    "..WGGGG.",
    "..WGG...",
    "..WGG...",
    "..W.....",
    "..W.....",
    "........"
  ]),
  createIcon("instagram", "Instagram", [
    ".ORRRO..",
    "OROOORO.",
    "ROWWWWR.",
    "ROWWWWR.",
    "ROWWWWR.",
    "ROWWYWR.",
    "OROOORO.",
    ".ORRRO.."
  ]),
  createIcon("discord", "Discord", [
    "..BBBB..",
    ".BBBBBB.",
    "BB....BB",
    "BB.WW.BB",
    "BB....BB",
    ".BWWWWB.",
    "..BBBB..",
    "........"
  ]),
  createIcon("screen", "Computer Screen", [
    "........",
    ".WWWWWW.",
    ".WBBBBW.",
    ".WBBBBW.",
    ".WBBBBW.",
    ".WWWWWW.",
    "...WW...",
    "..WWWW.."
  ]),
  createIcon("at", "At Symbol", [
    "..WWW...",
    ".W...W..",
    "W.WWW.W.",
    "W.W.WWW.",
    "W.WWW...",
    "W.....W.",
    ".WWWWW..",
    "........"
  ]),
  createIcon("train", "Train", [
    "..RRRR..",
    ".R....R.",
    "R......R",
    "BBBBBBBB",
    "BBBBBBBB",
    "R......R",
    ".R....R.",
    "..RRRR.."
  ])
] as const;

const ICON_MAP: Record<string, Bitmap> = Object.fromEntries(
  ICONS.map((icon) => [icon.id, icon.bitmap])
);

export const ICON_CATALOG: IconCatalogItem[] = ICONS.map(({ id, label }) => ({
  id,
  label
}));

export function listIconCatalog(): IconCatalogItem[] {
  return [...ICON_CATALOG];
}

export function isIconId(id: string): boolean {
  return id in ICON_MAP;
}

export function getIconBitmap(id: string): Bitmap {
  return ICON_MAP[id] ?? ICON_MAP.metric;
}

export function weatherIconId(weatherCode: number, isDay: boolean): string {
  if ([0].includes(weatherCode)) {
    return isDay ? "sun" : "moon";
  }

  if ([1, 2].includes(weatherCode)) {
    return isDay ? "partly_day" : "partly_night";
  }

  if ([3].includes(weatherCode)) {
    return "cloud";
  }

  if ([45, 48].includes(weatherCode)) {
    return "fog";
  }

  if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)
  ) {
    return "rain";
  }

  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) {
    return "snow";
  }

  if ([95, 96, 99].includes(weatherCode)) {
    return "storm";
  }

  return "cloud";
}
