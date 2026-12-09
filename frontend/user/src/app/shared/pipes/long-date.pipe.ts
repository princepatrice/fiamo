import { Pipe, PipeTransform } from "@angular/core";
import type { SiteLanguage } from "../../app-interfaces";
import { formatLongDate } from "../helpers/dates/format-date";

/**
 * Formats a date or timestamp as a long date: `{{ iso | longDate: lang() }}`.
 */
@Pipe({ name: "longDate" })
export class LongDatePipe implements PipeTransform {
  /**
   * Delegates to formatLongDate.
   */
  transform(iso: string, language: SiteLanguage): string {
    return formatLongDate(iso, language);
  }
}
