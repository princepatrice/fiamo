import { normalizeText } from "./normalize-text";

/**
 * Whitespace runs separating the words of a query.
 */
const WHITESPACE = /\s+/;

/**
 * Splits a raw query into normalized words, dropping empty ones.
 */
export function toQueryWords(query: string): string[] {
  return normalizeText(query).split(WHITESPACE).filter(Boolean);
}

/**
 * True when every query word occurs in the precomputed normalized text.
 * No words means no constraint, so everything matches.
 */
export function matchesAllWords(hay: string, words: string[]): boolean {
  return words.every((word) => hay.includes(word));
}
