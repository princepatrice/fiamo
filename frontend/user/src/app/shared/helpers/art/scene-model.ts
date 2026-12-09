import type { EllipseModel, SceneModel } from "../../../app-interfaces";
import { cloudEllipses, round } from "./clouds";
import { COUNTRY_ART, FALLBACK_ART_CODE } from "./country-art";

/**
 * Width of every scene's viewBox; heights vary per use.
 */
const SCENE_WIDTH = 320;

/**
 * Multiplier and modulus of the Park-Miller generator that places the sun
 * and clouds, so a country's scene is identical on server and browser.
 */
const RANDOM_MULTIPLIER = 16807;
const RANDOM_MODULUS = 2147483647;

/**
 * Computes the paper-cut scene of a country at a given height: sky
 * gradient, sun, two clouds, back hill, landmark and front hill. Countries
 * without a landmark fall back to Togo's palm.
 */
export function buildScene(code: string, height: number): SceneModel {
  const known = code in COUNTRY_ART ? code : FALLBACK_ART_CODE;
  const random = seededRandom(known.charCodeAt(0) * 97 + known.charCodeAt(1));
  const sunX = round(62 + random() * 40);
  return {
    ...hills(height),
    ...landmark(height),
    clouds: sceneClouds(random, height),
    gradientId: `sky-${known}-${height}`,
    height,
    landmarkHref: `#lm-${known}`,
    sky: COUNTRY_ART[known].sky,
    sunR: round(height * 0.13),
    sunX,
    sunY: round(height * 0.34),
  };
}

/**
 * Two clouds placed by the country's random sequence (called after the
 * sun, so the order of calls matters).
 */
function sceneClouds(random: () => number, height: number): EllipseModel[] {
  const cloudA = cloudEllipses(215 + random() * 50, height * 0.2, height / 150);
  const cloudB = cloudEllipses(28 + random() * 30, height * 0.5, height / 220);
  return [...cloudA, ...cloudB];
}

/**
 * Size and position of the landmark, centred and standing on the hills.
 */
function landmark(
  height: number,
): Pick<SceneModel, "landmarkSize" | "landmarkX" | "landmarkY"> {
  const landmarkSize = round(height * 0.66);
  return {
    landmarkSize,
    landmarkX: round(SCENE_WIDTH / 2 - landmarkSize / 2),
    landmarkY: round(height * 0.84 - landmarkSize),
  };
}

/**
 * The two rolling hill paths, behind and in front of the landmark.
 */
function hills(h: number): Pick<SceneModel, "backHill" | "frontHill"> {
  const y = (ratio: number): number => round(h * ratio);
  return {
    backHill: `M0 ${y(0.74)}Q80 ${y(0.58)} 160 ${y(0.7)}T320 ${y(0.64)}V${h}H0Z`,
    frontHill: `M0 ${y(0.88)}Q100 ${y(0.76)} 200 ${y(0.86)}T320 ${y(0.82)}V${h}H0Z`,
  };
}

/**
 * Deterministic pseudo-random generator in [0, 1) seeded per country.
 */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * RANDOM_MULTIPLIER) % RANDOM_MODULUS;
    return state / RANDOM_MODULUS;
  };
}
