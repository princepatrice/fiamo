import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { COUNTRY_ART } from "../../helpers/art/country-art";

/**
 * A small flag drawn in CSS (emoji flags do not render on Windows phones),
 * falling back to the country's emoji when no CSS flag exists.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-country-flag",
  template: `@if (background(); as bg) {
      <span class="flag" [style.background]="bg" aria-hidden="true"></span>
    } @else {
      <span aria-hidden="true">{{ emoji() }} </span>
    }`,
})
export class CountryFlagComponent {
  /**
   * ISO country code.
   */
  readonly code = input.required<string>();

  /**
   * Emoji used when the country has no CSS flag.
   */
  readonly emoji = input("");

  /**
   * CSS background of the flag, or null.
   */
  protected readonly background = computed(
    () => COUNTRY_ART[this.code()]?.flag ?? null,
  );
}
