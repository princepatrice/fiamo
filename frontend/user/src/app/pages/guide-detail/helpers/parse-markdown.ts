import type { MarkdownBlock, MarkdownSpan } from "../../../app-interfaces";

/**
 * Line patterns of the Markdown subset guides use: `##`/`###` headings,
 * `-`/`*` bullets and `1.` numbered items. Anything else is paragraph text;
 * `**bold**` is the only inline style.
 */
const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const NUMBERED = /^\d+[.)]\s+(.+)$/;
const BOLD_MARK = "**";
const LINE_BREAK = /\r?\n/;

/**
 * Parses a guide's Markdown into blocks the template renders as elements,
 * so no HTML from the content is ever injected. Consecutive list items of
 * the same kind form one list; consecutive text lines form one paragraph.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let previous = "";
  for (const raw of source.split(LINE_BREAK)) {
    const line = raw.trim();
    if (line) {
      appendLine(blocks, line, previous);
    }
    previous = line;
  }
  return blocks;
}

/**
 * Adds one non-empty line: merged into the last list or paragraph when it
 * continues it, otherwise as a new block.
 */
function appendLine(
  blocks: MarkdownBlock[],
  line: string,
  previous: string,
): void {
  const block = lineBlock(line);
  const last = blocks.at(-1);
  const merged =
    mergeList(last, block) || (previous !== "" && mergeParagraph(last, block));
  if (!merged) {
    blocks.push(block);
  }
}

/**
 * Appends a list item to the previous list of the same kind; false when
 * the line does not continue a list.
 */
function mergeList(
  last: MarkdownBlock | undefined,
  block: MarkdownBlock,
): boolean {
  if (last?.kind !== "list" || block.kind !== "list") {
    return false;
  }
  if (last.ordered !== block.ordered) {
    return false;
  }
  last.items.push(...block.items);
  return true;
}

/**
 * Appends a text line to the paragraph right above it; false when the
 * line is not plain text following a paragraph.
 */
function mergeParagraph(
  last: MarkdownBlock | undefined,
  block: MarkdownBlock,
): boolean {
  if (last?.kind !== "paragraph" || block.kind !== "paragraph") {
    return false;
  }
  last.spans.push({ bold: false, text: " " }, ...block.spans);
  return true;
}

/**
 * The block a single line stands for on its own.
 */
function lineBlock(line: string): MarkdownBlock {
  const heading = HEADING.exec(line);
  if (heading) {
    const level = heading[1].length === 2 ? 2 : 3;
    return { kind: "heading", level, text: heading[2] };
  }
  const bullet = BULLET.exec(line);
  const numbered = NUMBERED.exec(line);
  const item = bullet?.[1] ?? numbered?.[1];
  if (item !== undefined) {
    return { items: [parseSpans(item)], kind: "list", ordered: !bullet };
  }
  return { kind: "paragraph", spans: parseSpans(line) };
}

/**
 * Splits text on `**` markers into plain and bold runs.
 */
function parseSpans(text: string): MarkdownSpan[] {
  return text
    .split(BOLD_MARK)
    .map((part, index) => ({ bold: index % 2 === 1, text: part }))
    .filter((span) => span.text.length > 0);
}
