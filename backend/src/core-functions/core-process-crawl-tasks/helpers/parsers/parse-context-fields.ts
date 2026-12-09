import type { ParseContext } from "./parse-page";

/**
 * The task university's country code, from the first context document that
 * has it (Country, University, candidate), or null for source pages.
 */
export function contextCountryCode(context: ParseContext): string | null {
  return (
    context.country?.code ??
    context.university?.countryCode ??
    context.candidate?.countryCode ??
    null
  );
}

/**
 * The task university's name, from its University or candidate, or "" when
 * neither is loaded.
 */
export function contextUniversityName(context: ParseContext): string {
  return context.university?.name ?? context.candidate?.name ?? "";
}
