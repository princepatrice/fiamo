import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { MarkdownSpan } from "../../../app-interfaces";

/**
 * Renders a run of guide text, bold parts in `<strong>`, as plain text
 * nodes (no HTML injection).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-markdown-spans",
  template: `@for (span of spans(); track $index) {
    @if (span.bold) {
      <strong>{{ span.text }}</strong>
    } @else {
      <span>{{ span.text }}</span>
    }
  }`,
})
export class MarkdownSpansComponent {
  /**
   * The runs to render.
   */
  readonly spans = input.required<MarkdownSpan[]>();
}
