/**
 * Bytes inspected at the start of an HTML document to find a
 * `<meta charset>` declaration when the Content-Type header names none.
 */
const CHARSET_SNIFF_BYTES = 2_048;

/**
 * Charset fallback when neither the header nor the document declares one.
 */
const DEFAULT_CHARSET = "utf-8";

/**
 * Charsets the crawler decodes as declared. Anything else is decoded as
 * UTF-8; the list exists because TextDecoder throws on unknown labels.
 * GBK/GB2312/GB18030 and Big5 cover Chinese university sites.
 */
const SUPPORTED_CHARSETS: readonly string[] = [
  "big5",
  "gb18030",
  "gb2312",
  "gbk",
  "iso-8859-1",
  "utf-8",
  "utf8",
  "windows-1252",
];

/**
 * `charset=` parameter of a Content-Type header.
 */
const HEADER_CHARSET = /charset=["']?([\w-]+)/i;

/**
 * `<meta charset="…">` or `<meta http-equiv … content="…charset=…">`.
 */
const META_CHARSET = /<meta[^>]+charset=["']?([\w-]+)/i;

/**
 * Encoding used to sniff the meta tag: every byte maps to one character.
 */
const SNIFF_ENCODING = "latin1";

/**
 * Response header that may name the body's charset.
 */
const CONTENT_TYPE_HEADER = "content-type";

/**
 * Outcome of readLimitedBody: the decoded text, or why it was refused.
 */
export type LimitedBodyResult =
  { ok: false; reason: string } | { ok: true; text: string };

/**
 * Reads a fetch Response body as text, refusing it once it exceeds
 * `maxBytes` (the stream is cancelled, so an oversized page is never fully
 * downloaded). Decodes with the charset from the Content-Type header, else
 * from a `<meta charset>` near the top, else UTF-8.
 *
 * Read errors (connection reset mid-body) propagate to the caller.
 */
export async function readLimitedBody(
  response: Response,
  maxBytes: number,
): Promise<LimitedBodyResult> {
  const chunks = await collectChunks(response, maxBytes);
  if (chunks === null) {
    return { ok: false, reason: `body larger than ${maxBytes} bytes` };
  }
  const bytes = Buffer.concat(chunks);
  const charset = detectCharset(
    response.headers.get(CONTENT_TYPE_HEADER),
    bytes,
  );
  return { ok: true, text: new TextDecoder(charset).decode(bytes) };
}

/**
 * Collects the body's chunks, or returns null and cancels the stream as soon
 * as the running total passes `maxBytes`.
 */
async function collectChunks(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array[] | null> {
  const reader = response.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (reader !== undefined) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return chunks;
}

/**
 * Picks the charset to decode with, restricted to SUPPORTED_CHARSETS.
 */
function detectCharset(contentType: string | null, bytes: Buffer): string {
  const sniffed = bytes
    .subarray(0, CHARSET_SNIFF_BYTES)
    .toString(SNIFF_ENCODING);
  const declared =
    HEADER_CHARSET.exec(contentType ?? "")?.[1] ??
    META_CHARSET.exec(sniffed)?.[1];
  const normalized = declared?.toLowerCase() ?? DEFAULT_CHARSET;
  return SUPPORTED_CHARSETS.includes(normalized) ? normalized : DEFAULT_CHARSET;
}
