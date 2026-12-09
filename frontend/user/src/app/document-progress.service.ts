import { Injectable, inject } from "@angular/core";
import { BrowserStorageService } from "./browser-storage.service";
import { STORAGE_KEYS } from "./constants";

/**
 * Remembers, on this device only, which required documents of a
 * scholarship the student has ticked as ready. Stored as the list of
 * ticked document indexes under STORAGE_KEYS.documentsPrefix + id.
 */
@Injectable({ providedIn: "root" })
export class DocumentProgressService {
  /**
   * Device storage.
   */
  private readonly storage = inject(BrowserStorageService);

  /**
   * The ticked indexes of a scholarship's documents; empty on the server,
   * when nothing is stored, or when the stored value is malformed.
   */
  read(scholarshipId: string): number[] {
    const stored = this.storage.readJson(this.key(scholarshipId));
    if (!Array.isArray(stored)) {
      return [];
    }
    return stored.filter(
      (value): value is number => Number.isInteger(value) && value >= 0,
    );
  }

  /**
   * Stores the ticked indexes of a scholarship's documents.
   */
  write(scholarshipId: string, ticked: number[]): void {
    this.storage.writeJson(this.key(scholarshipId), ticked);
  }

  /**
   * Storage key of a scholarship's checklist.
   */
  private key(scholarshipId: string): string {
    return `${STORAGE_KEYS.documentsPrefix}${scholarshipId}`;
  }
}
