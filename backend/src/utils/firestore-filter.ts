import type {
  FirestoreFilterOperator,
  FirestoreQueryFilter,
} from "../../../shared/shared-interfaces";

/**
 * Builds one `where` clause for the generic Firestore query helpers with a
 * field name checked against the document type `T`, so a renamed field is a
 * compile error instead of a silently empty query.
 */
export function fieldFilter<T>(
  field: Extract<keyof T, string>,
  operator: FirestoreFilterOperator,
  value: unknown,
): FirestoreQueryFilter {
  return { field, operator, value };
}
