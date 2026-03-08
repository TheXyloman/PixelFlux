import type { Bitmap, Marquee } from "../types.js";
import { createBitmap, cropBitmap, DISPLAY_HEIGHT, DISPLAY_WIDTH, mergeBitmap } from "./bitmap.js";

export function renderMarqueeBitmap(marquee: Marquee, elapsedMs: number): Bitmap {
  const cycleWidth = Math.max(1, marquee.cycleWidth);
  const offsetX = Math.floor((elapsedMs / 1000) * marquee.pixelsPerSecond) % cycleWidth;

  let composed = createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT);
  if (marquee.fixedBitmap) {
    composed = mergeBitmap(
      composed,
      marquee.fixedBitmap,
      marquee.fixedOffsetX ?? 0,
      marquee.fixedOffsetY ?? 0
    );
  }

  const viewport = cropBitmap(
    marquee.strip,
    marquee.viewportWidth,
    marquee.viewportHeight,
    offsetX,
    0
  );

  return mergeBitmap(composed, viewport, marquee.targetX, marquee.targetY);
}
