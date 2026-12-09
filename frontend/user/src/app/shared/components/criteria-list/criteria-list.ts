import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import type { Criterion } from "../../../app-interfaces";
import { I18nService } from "../../../i18n.service";
import { describeCriterion } from "../../helpers/eligibility/describe-criterion";

/**
 * Symbol and colour class per criterion status.
 */
const STATUS_VIEW = {
  miss: { symbol: "!", tone: "chk" },
  no: { symbol: "✕", tone: "no" },
  ok: { symbol: "✓", tone: "ok" },
} as const;

/**
 * The full eligibility checklist of a detail page: one row per criterion
 * with its status, name and the listing's requirement.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-criteria-list",
  template: `<ul class="crit">
    @for (row of rows(); track row.label) {
      <li>
        <i [class]="row.tone" aria-hidden="true">{{ row.symbol }}</i>
        <span>{{ row.label }}</span>
        <small>{{ row.value }}</small>
      </li>
    }
  </ul>`,
})
export class CriteriaListComponent {
  /**
   * The criteria to list.
   */
  readonly criteria = input.required<Criterion[]>();

  /**
   * Interface strings and language.
   */
  private readonly i18n = inject(I18nService);

  /**
   * Display rows.
   */
  protected readonly rows = computed(() =>
    this.criteria().map((criterion) => ({
      ...describeCriterion(criterion, this.i18n.t(), this.i18n.language()),
      ...STATUS_VIEW[criterion.status],
    })),
  );
}
