/**
 * Narrows a raw `<select>` value to one of the allowed options, or "" (the
 * "any" choice) when it is not one of them. Keeps template handlers typed
 * without casts.
 */
export function pickOption<T extends string>(
  options: readonly T[],
  value: string,
): T | "" {
  return options.find((option) => option === value) ?? "";
}
