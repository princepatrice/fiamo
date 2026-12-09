import { createHash } from "node:crypto";

/**
 * Hash algorithm used for content hashes and hash-based document IDs.
 */
const HASH_ALGORITHM = "sha256";

/**
 * Encoding of the returned digest: lowercase hex, safe as a Firestore
 * document ID.
 */
const DIGEST_ENCODING = "hex";

/**
 * Returns the SHA-256 hex digest of `text`. Deterministic, so the same input
 * always yields the same ID: used for crawl task IDs (kind + URL) and for the
 * content hash that lets the crawler skip unchanged pages.
 */
export function hashText(text: string): string {
  return createHash(HASH_ALGORITHM).update(text).digest(DIGEST_ENCODING);
}
