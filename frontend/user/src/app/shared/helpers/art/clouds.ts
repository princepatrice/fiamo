import type { EllipseModel } from "../../../app-interfaces";

/**
 * The three puffs of a paper cloud, as offsets and radii for scale 1:
 * [dx, dy, rx, ry].
 */
const PUFFS: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 22, 7],
  [-8, -5, 11, 8],
  [7, -7, 13, 10],
];

/**
 * Ellipses of one cloud centred on (x, y) at the given scale.
 */
export function cloudEllipses(
  x: number,
  y: number,
  scale: number,
): EllipseModel[] {
  return PUFFS.map(([dx, dy, rx, ry]) => ({
    cx: round(x + dx * scale),
    cy: round(y + dy * scale),
    rx: round(rx * scale),
    ry: round(ry * scale),
  }));
}

/**
 * Rounds to one decimal to keep the SVG markup short.
 */
export function round(value: number): number {
  return Math.round(value * 10) / 10;
}
