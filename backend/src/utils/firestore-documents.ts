import type {
  DocumentSnapshot,
  Query,
  Transaction,
} from "firebase-admin/firestore";
import type {
  FirestoreQueryFilter,
  FirestoreQueryOptions,
} from "../../../shared/shared-interfaces";
import type { CollectionName } from "../constants";
import { firestoreDb } from "./firebase-app";
import { logArrayInChunks, logError, logInfo } from "./logger";

/**
 * Most writes Firestore accepts in one batch commit.
 */
const MAX_BATCH_WRITES = 500;

/**
 * Input of claimDocuments. `claim` returns the new version of each matched
 * document (it must keep the same `id`); every returned document is written
 * back in the same transaction that read it.
 */
interface ClaimDocumentsOptions<T extends { id: string }> {
  claim: (document: T) => T;
  collection: CollectionName;
  filters: readonly FirestoreQueryFilter[];
  options: FirestoreQueryOptions;
}

/**
 * Reads one document from a top-level collection. Returns null when the
 * document does not exist. The data is cast to `T` without runtime
 * validation: callers trust the shape written by setDocument.
 *
 * @throws Error naming the collection and document ID when the read fails.
 */
export async function getDocument<T>(
  collection: CollectionName,
  documentId: string,
): Promise<T | null> {
  const context = { collection, documentId };
  logInfo(getDocument.name, "reading document", context);
  try {
    const reference = firestoreDb.collection(collection).doc(documentId);
    const snapshot = await reference.get();
    const exists = snapshot.exists;
    logInfo(getDocument.name, "document read", { ...context, exists });
    return exists ? (snapshot.data() as T) : null;
  } catch (error) {
    throw toLoggedError(getDocument.name, context, error);
  }
}

/**
 * Writes one document to a top-level collection, using `document.id` as the
 * Firestore document ID so every document stores its own ID (§15).
 *
 * Trap: this is a full overwrite, not a merge. Fields missing from
 * `document` are deleted from the stored document.
 *
 * @throws Error naming the collection and document ID when the write fails.
 */
export async function setDocument<T extends { id: string }>(
  collection: CollectionName,
  document: T,
): Promise<void> {
  const context = { collection, documentId: document.id };
  logInfo(setDocument.name, "writing document", { collection, document });
  try {
    await firestoreDb.collection(collection).doc(document.id).set(document);
    logInfo(setDocument.name, "document written", context);
  } catch (error) {
    throw toLoggedError(setDocument.name, context, error);
  }
}

/**
 * Queries a top-level collection with `where` filters (combined with AND),
 * optional ordering and an optional limit. The data is cast to `T` without
 * runtime validation. Combining filters and ordering on different fields may
 * need a composite index in firestore.indexes.json; Firestore's error message
 * then contains a link that creates it.
 *
 * @throws Error naming the collection and filters when the query fails.
 */
export async function queryDocuments<T>(
  collection: CollectionName,
  filters: readonly FirestoreQueryFilter[],
  options: FirestoreQueryOptions = {},
): Promise<T[]> {
  const context = { collection, filters, options };
  logInfo(queryDocuments.name, "querying collection", context);
  try {
    const snapshot = await buildQuery(collection, filters, options).get();
    const documentIds = snapshot.docs.map((doc) => doc.id);
    logArrayInChunks(queryDocuments.name, "matched documents", documentIds);
    return snapshot.docs.map((doc) => doc.data() as T);
  } catch (error) {
    throw toLoggedError(queryDocuments.name, context, error);
  }
}

/**
 * Reads many documents of one top-level collection in a single round-trip.
 * Returns a map from document ID to data; missing documents are absent from
 * the map. Duplicate IDs are read once.
 *
 * @throws Error naming the collection and IDs when the read fails.
 */
export async function getDocuments<T>(
  collection: CollectionName,
  documentIds: readonly string[],
): Promise<Map<string, T>> {
  const uniqueIds = [...new Set(documentIds)];
  const context = { collection, documentIds: uniqueIds };
  logInfo(getDocuments.name, "reading documents", context);
  if (uniqueIds.length === 0) return new Map();
  try {
    const found = await readExistingSnapshots(collection, uniqueIds);
    logInfo(getDocuments.name, "documents read", {
      collection,
      found: found.length,
    });
    return new Map(found.map((doc) => [doc.id, doc.data() as T]));
  } catch (error) {
    throw toLoggedError(getDocuments.name, context, error);
  }
}

/**
 * Writes many documents to one top-level collection, each under its own
 * `id`, in batches of MAX_BATCH_WRITES. Full overwrites, like setDocument.
 *
 * Trap: batches commit one after another, so a failure part-way leaves the
 * earlier batches written. Callers must be safe to re-run (every caller
 * writes deterministic IDs, so a re-run converges).
 *
 * @throws Error naming the collection and the failed batch's IDs.
 */
export async function setDocuments<T extends { id: string }>(
  collection: CollectionName,
  documents: readonly T[],
): Promise<void> {
  const ids = documents.map((document) => document.id);
  logArrayInChunks(
    setDocuments.name,
    `writing documents to ${collection}`,
    ids,
  );
  for (let start = 0; start < documents.length; start += MAX_BATCH_WRITES) {
    const chunk = documents.slice(start, start + MAX_BATCH_WRITES);
    await commitBatch(collection, chunk);
  }
  logInfo(setDocuments.name, "documents written", {
    collection,
    count: ids.length,
  });
}

/**
 * Counts the documents matching `where` filters (combined with AND) with a
 * server-side aggregation, without downloading them.
 *
 * @throws Error naming the collection and filters when the count fails.
 */
export async function countDocuments(
  collection: CollectionName,
  filters: readonly FirestoreQueryFilter[],
): Promise<number> {
  const context = { collection, filters };
  logInfo(countDocuments.name, "counting documents", context);
  try {
    const snapshot = await buildQuery(collection, filters, {}).count().get();
    const count = snapshot.data().count;
    logInfo(countDocuments.name, "documents counted", { ...context, count });
    return count;
  } catch (error) {
    throw toLoggedError(countDocuments.name, context, error);
  }
}

/**
 * Queries documents and rewrites each with `claim` inside one transaction,
 * so two concurrent callers can never claim the same document: if another
 * writer changes a matched document first, Firestore retries the transaction
 * against fresh data. Returns the documents as written.
 *
 * @throws Error naming the collection and filters when the transaction fails.
 */
export async function claimDocuments<T extends { id: string }>(
  input: ClaimDocumentsOptions<T>,
): Promise<T[]> {
  const { collection, filters, options } = input;
  const context = { collection, filters, options };
  logInfo(claimDocuments.name, "claiming documents", context);
  try {
    const claimed = await firestoreDb.runTransaction((transaction) =>
      claimInTransaction(transaction, input),
    );
    const claimedIds = claimed.map((doc) => doc.id);
    logArrayInChunks(claimDocuments.name, "claimed documents", claimedIds);
    return claimed;
  } catch (error) {
    throw toLoggedError(claimDocuments.name, context, error);
  }
}

/**
 * Reads the given document IDs in one round-trip and keeps the snapshots of
 * documents that exist.
 */
async function readExistingSnapshots(
  collection: CollectionName,
  documentIds: readonly string[],
): Promise<DocumentSnapshot[]> {
  const references = documentIds.map((id) =>
    firestoreDb.collection(collection).doc(id),
  );
  const snapshots = await firestoreDb.getAll(...references);
  return snapshots.filter((snapshot) => snapshot.exists);
}

/**
 * Transaction body of claimDocuments: reads the query, applies `claim` to
 * each document and stages the writes. Firestore may run it several times.
 */
async function claimInTransaction<T extends { id: string }>(
  transaction: Transaction,
  input: ClaimDocumentsOptions<T>,
): Promise<T[]> {
  const query = buildQuery(input.collection, input.filters, input.options);
  const snapshot = await transaction.get(query);
  const updated = snapshot.docs.map((doc) => input.claim(doc.data() as T));
  for (const document of updated) {
    const reference = firestoreDb.collection(input.collection).doc(document.id);
    transaction.set(reference, document);
  }
  return updated;
}

/**
 * Commits one batch of at most MAX_BATCH_WRITES full-overwrite writes.
 *
 * @throws Error naming the collection and the batch's IDs on failure.
 */
async function commitBatch<T extends { id: string }>(
  collection: CollectionName,
  documents: readonly T[],
): Promise<void> {
  const context = { collection, documentIds: documents.map((doc) => doc.id) };
  try {
    const batch = firestoreDb.batch();
    for (const document of documents) {
      batch.set(firestoreDb.collection(collection).doc(document.id), document);
    }
    await batch.commit();
  } catch (error) {
    throw toLoggedError(commitBatch.name, context, error);
  }
}

/**
 * Applies filters, ordering and limit to a collection reference, in that
 * order, which is the order Firestore requires.
 */
function buildQuery(
  collection: CollectionName,
  filters: readonly FirestoreQueryFilter[],
  options: FirestoreQueryOptions,
): Query {
  let query: Query = firestoreDb.collection(collection);
  for (const filter of filters) {
    query = query.where(filter.field, filter.operator, filter.value);
  }
  if (options.orderBy) {
    query = query.orderBy(options.orderBy.field, options.orderBy.direction);
  }
  if (options.limit !== undefined) {
    query = query.limit(options.limit);
  }
  return query;
}

/**
 * Logs a failed Firestore operation with its full input and returns an Error
 * for the caller to throw. The message repeats the input so the error stays
 * diagnosable after it propagates; the original error is kept as `cause`.
 */
function toLoggedError(
  functionName: string,
  context: Record<string, unknown>,
  error: unknown,
): Error {
  logError(functionName, "Firestore operation failed", { ...context, error });
  const message = `[${functionName}] Firestore operation failed: ${JSON.stringify(context)}`;
  return new Error(message, { cause: error });
}
