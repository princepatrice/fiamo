import { PUBLICATION_STATUS } from "../../../../constants";

/**
 * True when writing `after` over `before` changes what the public catalogue
 * shows: the listing enters or leaves `published`, or it stays published
 * and its summary (the catalogue's view of it) changed. Drafts never
 * affect the catalogue.
 */
export function changesCatalogue<T extends { status: string }>(input: {
  after: T;
  before: T | null;
  summarize: (listing: T) => unknown;
}): boolean {
  const { after, before, summarize } = input;
  const wasPublished = before?.status === PUBLICATION_STATUS.published;
  const isPublished = after.status === PUBLICATION_STATUS.published;
  if (wasPublished !== isPublished) return true;
  if (!isPublished || before === null) return false;
  return JSON.stringify(summarize(before)) !== JSON.stringify(summarize(after));
}
