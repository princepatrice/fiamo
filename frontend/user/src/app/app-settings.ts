/**
 * Number of cards shown at first on a list, and added by each "Voir plus".
 * Keeps the DOM small when the catalogue holds thousands of listings.
 */
export const PAGE_SIZE = 24;

/**
 * Delay before a typed search query is applied, in milliseconds.
 */
export const SEARCH_DEBOUNCE_MS = 200;

/**
 * Window of the "Clôture dans 30 jours" filter, in days.
 */
export const CLOSING_SOON_DAYS = 30;

/**
 * Lowest match score (out of 100) for a listing to be recommended in
 * "Pour toi" and on the wizard results screen.
 */
export const RECOMMENDATION_MIN_SCORE = 60;

/**
 * Bounds and default of the wizard's age stepper.
 */
export const AGE_MIN = 14;

/**
 * Upper bound of the wizard's age stepper.
 */
export const AGE_MAX = 60;

/**
 * Age pre-filled in a new profile.
 */
export const DEFAULT_AGE = 20;
