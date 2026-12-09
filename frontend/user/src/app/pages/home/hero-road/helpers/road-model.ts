import type { LocalizedText } from "@shared/shared-interfaces";
import type {
  EllipseModel,
  PaintedPath,
  RoadModel,
  RoadStop,
  SiteLanguage,
} from "../../../../app-interfaces";
import { cloudEllipses, round } from "../../../../shared/helpers/art/clouds";
import { pickText } from "../../../../shared/helpers/text/pick-text";

/**
 * Every stop of the road from Lomé, in travel order (order carries
 * meaning): country code of the landmark and city name.
 */
const ALL_STOPS: readonly (readonly [string, LocalizedText])[] = [
  ["TG", { en: "Lomé", fr: "Lomé" }],
  ["MA", { en: "Rabat", fr: "Rabat" }],
  ["FR", { en: "Paris", fr: "Paris" }],
  ["BE", { en: "Brussels", fr: "Bruxelles" }],
  ["CA", { en: "Montréal", fr: "Montréal" }],
  ["DE", { en: "Berlin", fr: "Berlin" }],
  ["GB", { en: "London", fr: "Londres" }],
];

/**
 * Stops kept on narrow screens (indexes into ALL_STOPS) so labels never
 * overlap: three under PHONE_MAX_WIDTH, five under TABLET_MAX_WIDTH.
 */
const PHONE_STOPS = [0, 2, 4];
const TABLET_STOPS = [0, 1, 2, 4, 5];
const PHONE_MAX_WIDTH = 520;
const TABLET_MAX_WIDTH = 900;

/**
 * Landmark size on phones, and the cap on larger screens, in pixels.
 */
const PHONE_STOP_SIZE = 50;
const MAX_STOP_SIZE = 66;

/**
 * Smallest horizontal margin before the first and after the last stop.
 */
const MIN_STOP_PAD = 40;

/**
 * Hills behind the road, back to front (order carries meaning): height
 * ratio, amplitude, frequency and colour.
 */
const HILLS: readonly (readonly [number, number, number, string])[] = [
  [0.46, 12, 1.3, "#13926a"],
  [0.64, 14, 2.1, "#0a6a4d"],
  [0.84, 10, 1.7, "#064a36"],
];

/**
 * Birds near the sun, as width and height ratios.
 */
const BIRDS: readonly (readonly [number, number])[] = [
  [0.7, 0.14],
  [0.74, 0.1],
  [0.77, 0.17],
];

/**
 * Horizontal step of the hill outlines, in pixels.
 */
const HILL_STEP = 20;

/**
 * Largest sun radius, in pixels.
 */
const MAX_SUN_RADIUS = 42;

/**
 * Computes the hero picture for a measured size: hills, sun, birds,
 * clouds, and the winding road through landmark stops. Ported from the
 * approved prototype; geometry ratios are art direction, not settings.
 */
export function buildRoad(
  width: number,
  height: number,
  language: SiteLanguage,
): RoadModel {
  const stops = placeStops(width, height, language);
  return {
    ...sunOf(width, height),
    birds: birdPaths(width, height),
    clouds: heroClouds(width, height),
    height,
    hills: hillPaths(width, height),
    path: roadPath(width, height, stops),
    stops,
    width,
  };
}

/**
 * Places the visible stops evenly along a gentle wave.
 */
function placeStops(
  width: number,
  height: number,
  language: SiteLanguage,
): RoadStop[] {
  const indexes = visibleStopIndexes(width);
  const pad = Math.max(MIN_STOP_PAD, width * 0.06);
  const size = stopSize(width, height);
  return indexes.map((stopIndex, i) => ({
    code: ALL_STOPS[stopIndex][0],
    first: i === 0,
    label: pickText(ALL_STOPS[stopIndex][1], language),
    size,
    x: round(pad + ((width - 2 * pad) * i) / (indexes.length - 1)),
    y: round(height * 0.58 + Math.sin(i * 1.9 + 0.4) * height * 0.1),
  }));
}

/**
 * Indexes of the stops that fit the width.
 */
function visibleStopIndexes(width: number): readonly number[] {
  if (width < PHONE_MAX_WIDTH) {
    return PHONE_STOPS;
  }
  return width < TABLET_MAX_WIDTH ? TABLET_STOPS : ALL_STOPS.map((_, i) => i);
}

/**
 * Landmark size for the measured box.
 */
function stopSize(width: number, height: number): number {
  return round(
    width < PHONE_MAX_WIDTH
      ? PHONE_STOP_SIZE
      : Math.min(MAX_STOP_SIZE, height * 0.22),
  );
}

/**
 * Position and radius of the sun, top right.
 */
function sunOf(
  width: number,
  height: number,
): Pick<RoadModel, "sunR" | "sunX" | "sunY"> {
  return {
    sunR: round(Math.min(MAX_SUN_RADIUS, height * 0.14)),
    sunX: round(width * 0.86),
    sunY: round(height * 0.2),
  };
}

/**
 * Three small "m"-shaped birds near the sun.
 */
function birdPaths(width: number, height: number): string[] {
  return BIRDS.map(
    ([x, y]) => `M${round(width * x - 6)},${round(height * y)}q3-4 6 0q3-4 6 0`,
  );
}

/**
 * Two paper clouds across the sky.
 */
function heroClouds(width: number, height: number): EllipseModel[] {
  return [
    ...cloudEllipses(width * 0.12, height * 0.14, 1.1),
    ...cloudEllipses(width * 0.45, height * 0.1, 0.8),
  ];
}

/**
 * The hill outlines with their colours, back to front.
 */
function hillPaths(width: number, height: number): PaintedPath[] {
  return HILLS.map(([ratio, amp, freq, fill]) => ({
    d: hillPath(width, height, { amp, freq, y: height * ratio }),
    fill,
  }));
}

/**
 * The road: in from the bottom left, smooth curves through every stop,
 * then up and off the right edge.
 */
function roadPath(width: number, height: number, stops: RoadStop[]): string {
  const [first] = stops;
  const start = round(height * 0.92);
  let path = `M-20,${start}Q${round(first.x / 2)},${start} ${first.x},${first.y}`;
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    const mid = round((from.x + to.x) / 2);
    path += `C${mid},${from.y} ${mid},${to.y} ${to.x},${to.y}`;
  }
  const exitY = round(height * 0.3);
  return `${path}S${width + 10},${round(height * 0.34)} ${width + 40},${exitY}`;
}

/**
 * One rolling hill outline filled to the bottom edge.
 */
function hillPath(
  width: number,
  height: number,
  wave: { amp: number; freq: number; y: number },
): string {
  let path = `M0,${height}L0,${round(wave.y)}`;
  for (let x = 0; x <= width + HILL_STEP; x += HILL_STEP) {
    const angle = (x / width) * wave.freq * 2 * Math.PI;
    path += `L${x},${round(wave.y + Math.sin(angle) * wave.amp)}`;
  }
  return `${path}L${width},${height}Z`;
}
