export const PIXEL_TONES = {
  off: 0,
  white: 1,
  blue: 2,
  green: 3,
  yellow: 4,
  orange: 5,
  red: 6,
  lightBlue: 7
} as const;

export type PixelTone = (typeof PIXEL_TONES)[keyof typeof PIXEL_TONES];

export const DEFAULT_PATTERN_MAP: Record<string, PixelTone> = {
  ".": PIXEL_TONES.off,
  "#": PIXEL_TONES.white
};
