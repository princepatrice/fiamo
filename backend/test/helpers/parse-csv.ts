/**
 * Field separator of a CSV file.
 */
const COMMA = ",";

/**
 * Quote character that wraps a field holding commas, quotes or line breaks.
 */
const QUOTE = '"';

/**
 * Line break ending a record.
 */
const NEWLINE = "\n";

/**
 * Carriage return of a Windows line break, dropped outside quoted fields.
 */
const CARRIAGE_RETURN = "\r";

/**
 * The parser's running state while it walks the text.
 */
interface CsvState {
  cell: string;
  quoted: boolean;
  row: string[];
  rows: string[][];
}

/**
 * Parses CSV text (RFC 4180: quoted fields, doubled quotes inside them,
 * LF or CRLF line breaks) into rows of raw string fields. The header row
 * is returned like any other row. Used by manual-run scripts that read
 * public data files, such as the IPEDS directory (seed-us-universities).
 */
export function parseCsv(text: string): string[][] {
  const state: CsvState = { cell: "", quoted: false, row: [], rows: [] };
  for (let index = 0; index < text.length; index += 1) {
    index = readChar(state, text, index);
  }
  if (state.cell !== "" || state.row.length > 0) endRow(state);
  return state.rows;
}

/**
 * Reads the character at `index`; returns the index of the last character
 * it consumed.
 */
function readChar(state: CsvState, text: string, index: number): number {
  const char = text[index];
  if (state.quoted) return readQuotedChar(state, text, index);
  if (char === QUOTE) state.quoted = true;
  else if (char === COMMA) endCell(state);
  else if (char === NEWLINE) endRow(state);
  else if (char !== CARRIAGE_RETURN) state.cell += char;
  return index;
}

/**
 * Reads a character inside a quoted field: a doubled quote is one literal
 * quote, a single quote closes the field.
 */
function readQuotedChar(state: CsvState, text: string, index: number): number {
  const char = text[index];
  if (char !== QUOTE) {
    state.cell += char;
    return index;
  }
  if (text[index + 1] === QUOTE) {
    state.cell += QUOTE;
    return index + 1;
  }
  state.quoted = false;
  return index;
}

/**
 * Closes the current field.
 */
function endCell(state: CsvState): void {
  state.row.push(state.cell);
  state.cell = "";
}

/**
 * Closes the current field and record.
 */
function endRow(state: CsvState): void {
  endCell(state);
  state.rows.push(state.row);
  state.row = [];
}
