import { Pipe, PipeTransform } from "@angular/core";
import type { SiteLanguage } from "../../app-interfaces";
import { formatFcfa } from "../helpers/money/format-fcfa";

/**
 * Formats an FCFA amount for templates: `{{ amount | fcfa: lang() }}`.
 * The language is an argument so the pure pipe re-runs on a switch.
 */
@Pipe({ name: "fcfa" })
export class FcfaPipe implements PipeTransform {
  /**
   * Delegates to formatFcfa.
   */
  transform(amount: number, language: SiteLanguage): string {
    return formatFcfa(amount, language);
  }
}
