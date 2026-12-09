import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from "@angular/core";
import type { Country } from "@shared/shared-interfaces";
import { I18nService } from "../../../i18n.service";
import { FcfaPipe } from "../../pipes/fcfa.pipe";
import { LocalizedPipe } from "../../pipes/localized.pipe";

/**
 * A country's rules for foreign students: mandatory procedure, proof of
 * funds, visa, language tests and cost of living with its yearly
 * estimate. Shown on university pages and on the country page.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  imports: [FcfaPipe, LocalizedPipe],
  selector: "app-country-rules",
  template: `@let c = country();
    @let t = i18n.t();
    @let lang = i18n.language();
    <dl class="facts">
      <div>
        <dt class="k">{{ t.mandatoryProcedure }}</dt>
        <dd>{{ c.mandatoryProcedure | loc: lang }}</dd>
      </div>
      <div>
        <dt class="k">{{ t.proofOfFunds }}</dt>
        <dd>{{ c.proofOfFunds | loc: lang }}</dd>
      </div>
      <div>
        <dt class="k">{{ t.visa }}</dt>
        <dd>{{ c.guide.visa | loc: lang }}</dd>
      </div>
      <div>
        <dt class="k">{{ t.languageTests }}</dt>
        <dd>{{ c.guide.languageTests | loc: lang }}</dd>
      </div>
      <div>
        <dt class="k">{{ t.costOfLiving }}</dt>
        <dd>
          <b
            >≈ {{ c.estimatedLivingCostXofPerYear | fcfa: lang }}
            {{ t.perYear }}</b
          >
          <span class="block">{{ c.guide.costOfLiving | loc: lang }}</span>
        </dd>
      </div>
    </dl>`,
})
export class CountryRulesComponent {
  /**
   * The country described.
   */
  readonly country = input.required<Country>();

  /**
   * Language and strings.
   */
  protected readonly i18n = inject(I18nService);
}
