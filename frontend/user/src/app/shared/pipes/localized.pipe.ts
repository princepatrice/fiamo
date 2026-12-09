import { Pipe, PipeTransform } from "@angular/core";
import type { LocalizedText } from "@shared/shared-interfaces";
import type { SiteLanguage } from "../../app-interfaces";
import { pickText } from "../helpers/text/pick-text";

/**
 * Picks a LocalizedText in a language: `{{ text | loc: lang() }}`.
 */
@Pipe({ name: "loc" })
export class LocalizedPipe implements PipeTransform {
  /**
   * Delegates to pickText (French fallback).
   */
  transform(text: LocalizedText | undefined, language: SiteLanguage): string {
    return pickText(text, language);
  }
}
