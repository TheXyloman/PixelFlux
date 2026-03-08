import { useEffect, useMemo, useRef, useState } from "react";
import { renderMarqueeBitmap } from "../../shared/display/marquee";
import {
  findNextTileStartIndex,
  flattenPreviewApps
} from "../../shared/display/scheduler";
import { createBitmap, DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../../shared/display/bitmap";
import type { PreviewPayload } from "../../shared/types";
import { PixelDisplay } from "./pixel-display";

interface DisplayPlayerProps {
  preview: PreviewPayload | null;
  pixelSize?: number;
  showMeta?: boolean;
  scaleMode?: "fixed" | "adaptive";
  showLabel?: boolean;
  advanceOnTap?: boolean;
  autoSwitchTiles?: boolean;
}

export function DisplayPlayer({
  preview,
  pixelSize,
  showMeta = true,
  scaleMode = "fixed",
  showLabel = true,
  advanceOnTap = false,
  autoSwitchTiles = true
}: DisplayPlayerProps) {
  const [activePreview, setActivePreview] = useState<PreviewPayload | null>(preview);
  const scheduledFrames = useMemo(
    () => (activePreview ? flattenPreviewApps(activePreview.apps) : []),
    [activePreview]
  );
  const [index, setIndex] = useState(0);
  const [marqueeElapsedMs, setMarqueeElapsedMs] = useState(0);
  const lastTapAdvanceAt = useRef(0);
  const pendingPreviewRef = useRef<PreviewPayload | null>(null);
  const current = scheduledFrames[index] ?? scheduledFrames[0];
  const displayBitmap = useMemo(() => {
    if (!current?.frame.marquee) {
      return current?.frame.bitmap ?? createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    }

    return renderMarqueeBitmap(current.frame.marquee, marqueeElapsedMs);
  }, [current, marqueeElapsedMs]);

  useEffect(() => {
    if (!preview) {
      return;
    }

    setActivePreview((currentPreview) => {
      if (!currentPreview) {
        pendingPreviewRef.current = null;
        return preview;
      }

      if (
        currentPreview === preview ||
        currentPreview.generatedAt === preview.generatedAt
      ) {
        return currentPreview;
      }

      pendingPreviewRef.current = preview;
      return currentPreview;
    });
  }, [preview]);

  useEffect(() => {
    if (index >= scheduledFrames.length) {
      setIndex(0);
    }
  }, [index, scheduledFrames.length]);

  useEffect(() => {
    setMarqueeElapsedMs(0);
  }, [current?.frame.id]);

  useEffect(() => {
    if (!current?.frame.marquee) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setMarqueeElapsedMs((elapsedMs) => elapsedMs + 33);
    }, 33);

    return () => window.clearInterval(interval);
  }, [current?.frame.id, current?.frame.marquee]);

  useEffect(() => {
    if (!current) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      let nextIndex = (index + 1) % scheduledFrames.length;
      const nextFrame = scheduledFrames[nextIndex] ?? scheduledFrames[0];
      const reachedTileBoundary =
        nextIndex === 0 || nextFrame?.appId !== current.appId;
      const pendingPreview = pendingPreviewRef.current;

      if (!autoSwitchTiles && reachedTileBoundary) {
        const currentTileStartIndex = scheduledFrames.findIndex(
          (frameItem) => frameItem.appId === current.appId
        );
        nextIndex = currentTileStartIndex >= 0 ? currentTileStartIndex : 0;
      }

      if (pendingPreview && reachedTileBoundary) {
        pendingPreviewRef.current = null;
        setActivePreview(pendingPreview);
        setIndex(() => {
          if (!autoSwitchTiles) {
            const nextFrames = flattenPreviewApps(pendingPreview.apps);
            const currentTileIndex = nextFrames.findIndex(
              (frameItem) => frameItem.appId === current.appId
            );
            return currentTileIndex >= 0 ? currentTileIndex : 0;
          }

          return 0;
        });
        return;
      }

      setIndex(nextIndex);
    }, current.frame.durationMs);

    return () => window.clearTimeout(timeout);
  }, [autoSwitchTiles, current, index, scheduledFrames]);

  function advanceTile() {
    if (!scheduledFrames.length) {
      return;
    }

    setIndex((currentIndex) => findNextTileStartIndex(scheduledFrames, currentIndex));
  }

  function advanceTileFromGesture(source: "pointer" | "click") {
    const now = performance.now();
    if (source === "click" && now - lastTapAdvanceAt.current < 300) {
      return;
    }

    lastTapAdvanceAt.current = now;
    advanceTile();
  }

  if (!activePreview || !scheduledFrames.length) {
    return (
      <div className="display-empty">
        <PixelDisplay
          bitmap={createBitmap(DISPLAY_WIDTH, DISPLAY_HEIGHT)}
          pixelSize={pixelSize ?? 16}
          brightness={0.6}
          offPixelVisibility={0.62}
          label="No active apps"
          scaleMode={scaleMode}
          showLabel={showLabel}
        />
      </div>
    );
  }

  const size = pixelSize ?? activePreview.settings.display.pixelSize;

  return (
    <div
      className={
        `${scaleMode === "adaptive" ? "display-player display-player-adaptive" : "display-player display-player-fixed"}${advanceOnTap ? " display-player-tappable" : ""}`
      }
      onPointerDown={
        advanceOnTap
          ? (event) => {
              if (!event.isPrimary || event.pointerType === "mouse") {
                return;
              }

              advanceTileFromGesture("pointer");
            }
          : undefined
      }
      onClick={advanceOnTap ? () => advanceTileFromGesture("click") : undefined}
      onKeyDown={
        advanceOnTap
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                advanceTile();
              }
            }
          : undefined
      }
      role={advanceOnTap ? "button" : undefined}
      tabIndex={advanceOnTap ? 0 : undefined}
      aria-label={advanceOnTap ? "Advance to next tile" : undefined}
    >
      <PixelDisplay
        bitmap={displayBitmap}
        pixelSize={size}
        brightness={activePreview.settings.display.brightness}
        offPixelVisibility={activePreview.settings.display.offPixelVisibility}
        label={current.appName}
        scaleMode={scaleMode}
        showLabel={showLabel}
      />
      {showMeta ? (
        <div className="display-meta">
          <span>{current.appName}</span>
          <span>{current.kind.replace(/_/g, " ")}</span>
          <span>{new Date(activePreview.generatedAt).toLocaleTimeString()}</span>
        </div>
      ) : null}
    </div>
  );
}
