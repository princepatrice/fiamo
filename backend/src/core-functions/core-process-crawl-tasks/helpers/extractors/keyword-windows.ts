/**
 * Returns, for every match of `keywords` in `text`, the `length` characters
 * that start at the match. Extractors use it to read only the text right
 * after a cue ("deadline", "tuition", "application fee"), which keeps a
 * date or amount elsewhere on the page from being taken for the wrong
 * thing. `keywords` must carry the global flag. Empty when nothing matches.
 */
export function keywordWindows(
  text: string,
  keywords: RegExp,
  length: number,
): string[] {
  return [...text.matchAll(keywords)].map((match) =>
    text.slice(match.index, match.index + length),
  );
}
