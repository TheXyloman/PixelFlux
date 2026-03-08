import type { Bitmap } from "../types.js";
import { bitmapFromPattern, createBitmap, mergeBitmap, trimBitmap } from "./bitmap.js";

type GlyphMap = Record<string, Bitmap>;

const GLYPHS: GlyphMap = {
  " ": bitmapFromPattern([
    "...",
    "...",
    "...",
    "...",
    "...",
    "...",
    "..."
  ]),
  "0": bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    ".##."
  ]),
  "1": bitmapFromPattern([
    "##..",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    "###."
  ]),
  "2": bitmapFromPattern([
    ".##.",
    "#..#",
    "...#",
    "..#.",
    ".#..",
    "#...",
    "####"
  ]),
  "3": bitmapFromPattern([
    "###.",
    "...#",
    "...#",
    ".##.",
    "...#",
    "...#",
    "###."
  ]),
  "4": bitmapFromPattern([
    "...#",
    "..##",
    ".#.#",
    "#..#",
    "####",
    "...#",
    "...#"
  ]),
  "5": bitmapFromPattern([
    "####",
    "#...",
    "#...",
    "###.",
    "...#",
    "...#",
    "###."
  ]),
  "6": bitmapFromPattern([
    ".##.",
    "#...",
    "#...",
    "###.",
    "#..#",
    "#..#",
    ".##."
  ]),
  "7": bitmapFromPattern([
    "####",
    "...#",
    "..#.",
    ".#..",
    ".#..",
    ".#..",
    ".#.."
  ]),
  "8": bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    ".##.",
    "#..#",
    "#..#",
    ".##."
  ]),
  "9": bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    ".###",
    "...#",
    "...#",
    ".##."
  ]),
  ":": bitmapFromPattern([
    "..",
    "##",
    "##",
    "..",
    "##",
    "##",
    ".."
  ]),
  ".": bitmapFromPattern([
    "..",
    "..",
    "..",
    "..",
    "..",
    "##",
    "##"
  ]),
  ",": bitmapFromPattern([
    "..",
    "..",
    "..",
    "..",
    "##",
    "##",
    "#."
  ]),
  "-": bitmapFromPattern([
    "....",
    "....",
    "....",
    "####",
    "....",
    "....",
    "...."
  ]),
  "/": bitmapFromPattern([
    "...#",
    "...#",
    "..#.",
    ".#..",
    "#...",
    "#...",
    "...."
  ]),
  "+": bitmapFromPattern([
    "....",
    ".#..",
    ".#..",
    "####",
    ".#..",
    ".#..",
    "...."
  ]),
  "%": bitmapFromPattern([
    "##..#",
    "##.#.",
    "...#.",
    "..#..",
    ".#...",
    ".#.##",
    "#..##"
  ]),
  "@": bitmapFromPattern([
    ".###.",
    "#...#",
    "#.###",
    "#.#.#",
    "#.###",
    "#....",
    ".###."
  ]),
  "'": bitmapFromPattern([
    "#.",
    "#.",
    "..",
    "..",
    "..",
    "..",
    ".."
  ]),
  A: bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    "####",
    "#..#",
    "#..#",
    "#..#"
  ]),
  B: bitmapFromPattern([
    "###.",
    "#..#",
    "#..#",
    "###.",
    "#..#",
    "#..#",
    "###."
  ]),
  C: bitmapFromPattern([
    ".###",
    "#...",
    "#...",
    "#...",
    "#...",
    "#...",
    ".###"
  ]),
  D: bitmapFromPattern([
    "###.",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "###."
  ]),
  E: bitmapFromPattern([
    "####",
    "#...",
    "#...",
    "###.",
    "#...",
    "#...",
    "####"
  ]),
  F: bitmapFromPattern([
    "####",
    "#...",
    "#...",
    "###.",
    "#...",
    "#...",
    "#..."
  ]),
  G: bitmapFromPattern([
    ".###",
    "#...",
    "#...",
    "#.##",
    "#..#",
    "#..#",
    ".###"
  ]),
  H: bitmapFromPattern([
    "#..#",
    "#..#",
    "#..#",
    "####",
    "#..#",
    "#..#",
    "#..#"
  ]),
  I: bitmapFromPattern([
    "###.",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    "###."
  ]),
  J: bitmapFromPattern([
    "..##",
    "...#",
    "...#",
    "...#",
    "#..#",
    "#..#",
    ".##."
  ]),
  K: bitmapFromPattern([
    "#..#",
    "#.#.",
    "##..",
    "#...",
    "##..",
    "#.#.",
    "#..#"
  ]),
  L: bitmapFromPattern([
    "#...",
    "#...",
    "#...",
    "#...",
    "#...",
    "#...",
    "####"
  ]),
  M: bitmapFromPattern([
    "#...#",
    "##.##",
    "#.#.#",
    "#.#.#",
    "#...#",
    "#...#",
    "#...#"
  ]),
  N: bitmapFromPattern([
    "#..#",
    "##.#",
    "#.##",
    "#..#",
    "#..#",
    "#..#",
    "#..#"
  ]),
  O: bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    ".##."
  ]),
  P: bitmapFromPattern([
    "###.",
    "#..#",
    "#..#",
    "###.",
    "#...",
    "#...",
    "#..."
  ]),
  Q: bitmapFromPattern([
    ".##.",
    "#..#",
    "#..#",
    "#..#",
    "#.##",
    "#.#.",
    ".###"
  ]),
  R: bitmapFromPattern([
    "###.",
    "#..#",
    "#..#",
    "###.",
    "##..",
    "#.#.",
    "#..#"
  ]),
  S: bitmapFromPattern([
    ".###",
    "#...",
    "#...",
    ".##.",
    "...#",
    "...#",
    "###."
  ]),
  T: bitmapFromPattern([
    "####",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    ".#..",
    ".#.."
  ]),
  U: bitmapFromPattern([
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    "#..#",
    ".##."
  ]),
  V: bitmapFromPattern([
    "#...#",
    "#...#",
    "#...#",
    ".#.#.",
    ".#.#.",
    "..#..",
    "..#.."
  ]),
  W: bitmapFromPattern([
    "#...#",
    "#...#",
    "#...#",
    "#.#.#",
    "#.#.#",
    "##.##",
    "#...#"
  ]),
  X: bitmapFromPattern([
    "#..#",
    "#..#",
    ".##.",
    ".##.",
    ".##.",
    "#..#",
    "#..#"
  ]),
  Y: bitmapFromPattern([
    "#..#",
    "#..#",
    ".##.",
    ".#..",
    ".#..",
    ".#..",
    ".#.."
  ]),
  Z: bitmapFromPattern([
    "####",
    "...#",
    "..#.",
    ".#..",
    "#...",
    "#...",
    "####"
  ])
};

export function renderTextBitmap(text: string, spacing = 1): Bitmap {
  const glyphs = [...text.toUpperCase()].map((char) => GLYPHS[char] ?? GLYPHS[" "]);
  const width =
    glyphs.reduce((sum, glyph) => sum + glyph[0].length, 0) +
    Math.max(0, glyphs.length - 1) * spacing;
  let cursorX = 0;
  let result = createBitmap(width, 7);

  for (const glyph of glyphs) {
    result = mergeBitmap(result, glyph, cursorX, 0);
    cursorX += glyph[0].length + spacing;
  }

  return trimBitmap(result);
}

export function centerBitmap(bitmap: Bitmap, width: number, height: number): Bitmap {
  const result = createBitmap(width, height);
  const x = Math.max(0, Math.floor((width - (bitmap[0]?.length ?? 0)) / 2));
  const y = Math.max(0, Math.floor((height - bitmap.length) / 2));
  return mergeBitmap(result, bitmap, x, y);
}
