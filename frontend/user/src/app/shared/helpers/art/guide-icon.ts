import type { GuideCategory } from "@shared/shared-interfaces";

/**
 * Sprite symbol drawn for each guide category.
 */
const GUIDE_ICONS: Record<GuideCategory, string> = {
  application: "#g-letter",
  documents: "#g-pass",
  language_tests: "#g-lang",
  visa: "#g-visa",
};

/**
 * The sprite reference (`#g-…`) of a guide category's icon, used by the
 * home guide list and the guides pages.
 */
export function guideIcon(category: GuideCategory): string {
  return GUIDE_ICONS[category];
}
