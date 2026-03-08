import type { Frame, PreviewApp } from "../types.js";

export interface ScheduledFrame {
  appId: string;
  appName: string;
  kind: string;
  frame: Frame;
}

export function flattenPreviewApps(apps: PreviewApp[]): ScheduledFrame[] {
  return apps.flatMap((app) =>
    app.frames.map((frame) => ({
      appId: app.appId,
      appName: app.name,
      kind: app.kind,
      frame
    }))
  );
}

export function findNextTileStartIndex(
  frames: ScheduledFrame[],
  currentIndex: number
): number {
  if (!frames.length) {
    return 0;
  }

  const current = frames[currentIndex] ?? frames[0];
  const nextDifferentIndex = frames.findIndex(
    (frame, index) => index > currentIndex && frame.appId !== current.appId
  );

  if (nextDifferentIndex !== -1) {
    return nextDifferentIndex;
  }

  const wrappedIndex = frames.findIndex((frame) => frame.appId !== current.appId);
  return wrappedIndex !== -1 ? wrappedIndex : 0;
}
