import type { Bitmap } from "../types.js";
import { DEFAULT_PATTERN_MAP } from "./palette.js";

export const DISPLAY_WIDTH = 38;
export const DISPLAY_HEIGHT = 9;

export function createBitmap(
  width = DISPLAY_WIDTH,
  height = DISPLAY_HEIGHT,
  fill = 0
): Bitmap {
  return Array.from({ length: height }, () => Array(width).fill(fill));
}

export function cloneBitmap(bitmap: Bitmap): Bitmap {
  return bitmap.map((row: number[]) => [...row]);
}

export function getBitmapWidth(bitmap: Bitmap): number {
  return bitmap[0]?.length ?? 0;
}

export function getBitmapHeight(bitmap: Bitmap): number {
  return bitmap.length;
}

export function setPixel(
  bitmap: Bitmap,
  x: number,
  y: number,
  value = 1
): void {
  if (y < 0 || y >= bitmap.length) {
    return;
  }

  if (x < 0 || x >= bitmap[y].length) {
    return;
  }

  bitmap[y][x] = value;
}

export function mergeBitmap(
  base: Bitmap,
  overlay: Bitmap,
  offsetX = 0,
  offsetY = 0
): Bitmap {
  const next = cloneBitmap(base);

  for (let y = 0; y < overlay.length; y += 1) {
    for (let x = 0; x < overlay[y].length; x += 1) {
      if (overlay[y][x]) {
        setPixel(next, x + offsetX, y + offsetY, overlay[y][x]);
      }
    }
  }

  return next;
}

export function cropBitmap(
  bitmap: Bitmap,
  width = DISPLAY_WIDTH,
  height = DISPLAY_HEIGHT,
  offsetX = 0,
  offsetY = 0
): Bitmap {
  const result = createBitmap(width, height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceX = x + offsetX;
      const sourceY = y + offsetY;
      if (bitmap[sourceY]?.[sourceX]) {
        result[y][x] = bitmap[sourceY][sourceX];
      }
    }
  }

  return result;
}

export function bitmapFromPattern(
  pattern: string[],
  patternMap: Record<string, number> = DEFAULT_PATTERN_MAP
): Bitmap {
  return pattern.map((row) =>
    [...row].map((cell) => patternMap[cell] ?? DEFAULT_PATTERN_MAP["."])
  );
}

export function trimBitmap(bitmap: Bitmap): Bitmap {
  const lastColumn = bitmap.reduce((max: number, row: number[]) => {
    const rowLast = row.findLastIndex((value) => value > 0);
    return rowLast > max ? rowLast : max;
  }, -1);

  if (lastColumn === -1) {
    return createBitmap(1, bitmap.length);
  }

  return bitmap.map((row: number[]) => row.slice(0, lastColumn + 1));
}
