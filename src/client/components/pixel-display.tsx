import type { CSSProperties } from "react";
import type { Bitmap } from "../../shared/types";
import { PIXEL_TONES } from "../../shared/display/palette";

interface PixelDisplayProps {
  bitmap: Bitmap;
  pixelSize: number;
  brightness: number;
  offPixelVisibility?: number;
  label?: string;
  scaleMode?: "fixed" | "adaptive";
  showLabel?: boolean;
}

export function PixelDisplay({
  bitmap,
  pixelSize,
  brightness,
  offPixelVisibility = 0.62,
  label,
  scaleMode = "fixed",
  showLabel = true
}: PixelDisplayProps) {
  const pixelColumns = bitmap[0]?.length ?? 0;
  const pixelRows = bitmap.length;

  function getPixelStyle(value: number): CSSProperties | undefined {
    switch (value) {
      case PIXEL_TONES.white:
        return {
          "--pixel-color": "#f5f7fb",
          "--pixel-glow": "rgba(255, 255, 255, 0.62)"
        } as CSSProperties;
      case PIXEL_TONES.blue:
        return {
          "--pixel-color": "#2f6bff",
          "--pixel-glow": "rgba(53, 111, 255, 0.62)"
        } as CSSProperties;
      case PIXEL_TONES.green:
        return {
          "--pixel-color": "#35ff4c",
          "--pixel-glow": "rgba(53, 255, 76, 0.6)"
        } as CSSProperties;
      case PIXEL_TONES.yellow:
        return {
          "--pixel-color": "#ffd84a",
          "--pixel-glow": "rgba(255, 216, 74, 0.6)"
        } as CSSProperties;
      case PIXEL_TONES.orange:
        return {
          "--pixel-color": "#ffb347",
          "--pixel-glow": "rgba(255, 179, 71, 0.58)"
        } as CSSProperties;
      case PIXEL_TONES.red:
        return {
          "--pixel-color": "#ff5a54",
          "--pixel-glow": "rgba(255, 90, 84, 0.58)"
        } as CSSProperties;
      case PIXEL_TONES.lightBlue:
        return {
          "--pixel-color": "#8fd2ff",
          "--pixel-glow": "rgba(143, 210, 255, 0.56)"
        } as CSSProperties;
      default:
        return undefined;
    }
  }

  return (
    <div
      className={
        scaleMode === "adaptive"
          ? "pixel-screen pixel-screen-adaptive"
          : "pixel-screen pixel-screen-compact"
      }
      style={
        {
          "--pixel-size": `${pixelSize}px`,
          "--pixel-brightness": brightness,
          "--pixel-off-visibility": offPixelVisibility,
          "--pixel-columns": pixelColumns,
          "--pixel-rows": pixelRows
        } as CSSProperties
      }
    >
      {label && showLabel ? <div className="pixel-label">{label}</div> : null}
      <div className="pixel-grid" role="img" aria-label={label ?? "Pixel matrix display"}>
        {bitmap.flatMap((row, rowIndex) =>
          row.map((value, columnIndex) => (
            <span
              key={`${rowIndex}-${columnIndex}`}
              className={value ? "pixel active" : "pixel"}
              style={getPixelStyle(value)}
            />
          ))
        )}
      </div>
    </div>
  );
}
