/**
 * Applies extracted facts on top of a stored document. A fact replaces the
 * stored value, except arrays, which are merged: items are unioned and an
 * incoming item replaces a stored one with the same identity (same `kind`
 * for language requirements, same value otherwise). So levels found on the
 * home page survive the admissions page, and a newer IELTS band replaces an
 * older one. Undefined facts are ignored.
 */
export function mergeFacts<T extends object>(base: T, facts: Partial<T>): T {
  const merged: T = { ...base };
  for (const key of Object.keys(facts) as (keyof T)[]) {
    const incoming = facts[key];
    if (incoming === undefined) continue;
    merged[key] = mergeValue(base[key], incoming as T[keyof T]);
  }
  return merged;
}

/**
 * Merges one field: arrays by identity, anything else replaced.
 */
function mergeValue<V>(current: V, incoming: V): V {
  if (!Array.isArray(current) || !Array.isArray(incoming)) return incoming;
  const byIdentity = new Map<string, unknown>();
  for (const item of [...current, ...incoming]) {
    byIdentity.set(identityOf(item), item);
  }
  return [...byIdentity.values()] as V;
}

/**
 * Identity of an array item: its `kind` when it has one (language
 * requirements), else its JSON form.
 */
function identityOf(item: unknown): string {
  if (typeof item === "object" && item !== null && "kind" in item) {
    return String(item.kind);
  }
  return JSON.stringify(item);
}
