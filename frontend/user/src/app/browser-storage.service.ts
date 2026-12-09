import { isPlatformBrowser } from "@angular/common";
import { Injectable, PLATFORM_ID, inject } from "@angular/core";
import { logError } from "./shared/helpers/logging/logger";

/**
 * SSR-safe access to localStorage. On the server, and whenever the browser
 * refuses storage (private mode, quota), reads return null and writes
 * return false instead of throwing, so pages always render.
 */
@Injectable({ providedIn: "root" })
export class BrowserStorageService {
  /**
   * True only in the browser, where localStorage exists.
   */
  readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Reads and parses a stored JSON value. Returns null when absent, on the
   * server, or when the stored text cannot be parsed (logged). The value is
   * not validated: callers check its shape.
   */
  readJson(key: string): unknown {
    if (!this.isBrowser) {
      return null;
    }
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as unknown);
    } catch (error) {
      logError(
        "BrowserStorageService.readJson",
        "could not read stored value",
        {
          error: String(error),
          key,
        },
      );
      return null;
    }
  }

  /**
   * Serializes and stores a value. Returns false on the server or when the
   * browser refuses (quota exceeded), after logging why.
   */
  writeJson(key: string, value: unknown): boolean {
    if (!this.isBrowser) {
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      logError("BrowserStorageService.writeJson", "could not store value", {
        error: String(error),
        key,
      });
      return false;
    }
  }

  /**
   * Removes a stored value. Returns false on the server or on failure.
   */
  remove(key: string): boolean {
    if (!this.isBrowser) {
      return false;
    }
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      logError("BrowserStorageService.remove", "could not remove value", {
        error: String(error),
        key,
      });
      return false;
    }
  }
}
