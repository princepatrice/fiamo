import { firebaseStorage } from "./firebase-app";
import { logError, logInfo, logWarn } from "./logger";

/**
 * Content type stored with JSON files so Storage and browsers treat them as
 * JSON.
 */
const JSON_CONTENT_TYPE = "application/json";

/**
 * Encoding used to turn downloaded bytes back into text.
 */
const TEXT_ENCODING = "utf8";

/**
 * Reads and parses a JSON file from the project's default Cloud Storage
 * bucket. Returns null when the file does not exist. The parsed value is cast
 * to `T` without runtime validation: callers trust writeJsonFile's output.
 *
 * @throws Error naming the path when the bucket is not configured, the
 *   download fails, or the content is not valid JSON.
 */
export async function readJsonFile<T>(path: string): Promise<T | null> {
  logInfo(readJsonFile.name, "reading file", { path });
  try {
    const file = firebaseStorage.bucket().file(path);
    const [exists] = await file.exists();
    if (!exists) {
      logWarn(readJsonFile.name, "file not found", { path });
      return null;
    }
    const [contents] = await file.download();
    logInfo(readJsonFile.name, "file read", { bytes: contents.length, path });
    return JSON.parse(contents.toString(TEXT_ENCODING)) as T;
  } catch (error) {
    throw toLoggedError(readJsonFile.name, path, error);
  }
}

/**
 * Serializes `data` as JSON and writes it to `path` in the default bucket,
 * replacing any previous file in one non-resumable upload.
 *
 * @throws Error naming the path when the bucket is not configured or the
 *   upload fails.
 */
export async function writeJsonFile(
  path: string,
  data: unknown,
): Promise<void> {
  const contents = JSON.stringify(data);
  logInfo(writeJsonFile.name, "writing file", {
    bytes: contents.length,
    path,
  });
  try {
    await firebaseStorage
      .bucket()
      .file(path)
      .save(contents, { contentType: JSON_CONTENT_TYPE, resumable: false });
    logInfo(writeJsonFile.name, "file written", { path });
  } catch (error) {
    throw toLoggedError(writeJsonFile.name, path, error);
  }
}

/**
 * Logs a failed Storage operation with its path and returns an Error for the
 * caller to throw, keeping the original error as `cause`.
 */
function toLoggedError(
  functionName: string,
  path: string,
  error: unknown,
): Error {
  logError(functionName, "Storage operation failed", { error, path });
  return new Error(`[${functionName}] Storage operation failed: ${path}`, {
    cause: error,
  });
}
