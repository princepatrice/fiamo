import type { LocalizedText } from "@shared/shared-interfaces";
import type { SiteLanguage } from "../../../app-interfaces";

/**
 * Returns the text in the requested language, falling back to French (the
 * contract's required language) when the English version is missing.
 * An absent text yields an empty string so templates can bind it directly.
 */
export function pickText(
  text: LocalizedText | undefined,
  language: SiteLanguage,
): string {
  if (!text) {
    return "";
  }
  return language === "en" ? (text.en ?? text.fr) : text.fr;
}
