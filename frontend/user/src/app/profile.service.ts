import { Injectable, inject, signal } from "@angular/core";
import type { StudentProfile } from "./app-interfaces";
import { BrowserStorageService } from "./browser-storage.service";
import { STORAGE_KEYS } from "./constants";
import { normalizeProfile } from "./helpers/normalize-profile";
import { logDebug } from "./shared/helpers/logging/logger";

/**
 * Delay before the welcome wizard opens on a first visit, so the page is
 * seen first.
 */
const WIZARD_AUTO_OPEN_DELAY_MS = 900;

/**
 * Holds the no-login student profile (saved in localStorage, never sent
 * anywhere) and the open state of the profile wizard. The wizard opens by
 * itself on the first visit only.
 */
@Injectable({ providedIn: "root" })
export class ProfileService {
  /**
   * SSR-safe localStorage.
   */
  private readonly storage = inject(BrowserStorageService);

  /**
   * The saved profile, or null when the student has not answered.
   */
  readonly profile = signal<StudentProfile | null>(
    normalizeProfile(this.storage.readJson(STORAGE_KEYS.profile)),
  );

  /**
   * Whether the profile wizard is open.
   */
  readonly wizardOpen = signal(false);

  /**
   * Saves a completed profile and remembers the wizard was seen.
   */
  save(profile: StudentProfile): void {
    logDebug("ProfileService.save", "profile saved", { profile });
    this.profile.set(profile);
    this.storage.writeJson(STORAGE_KEYS.profile, profile);
    this.markSeen();
  }

  /**
   * Deletes the profile from the device.
   */
  clear(): void {
    logDebug("ProfileService.clear", "profile cleared");
    this.profile.set(null);
    this.storage.remove(STORAGE_KEYS.profile);
  }

  /**
   * Opens the wizard (header button, "Commencer", "Modifier").
   */
  openWizard(): void {
    this.wizardOpen.set(true);
  }

  /**
   * Closes the wizard and remembers it was seen, so it never reopens alone.
   */
  closeWizard(): void {
    this.wizardOpen.set(false);
    this.markSeen();
  }

  /**
   * Opens the wizard after a short delay on a first visit without profile.
   * Called once from the browser after the first render.
   */
  openOnFirstVisit(): void {
    const seen = this.storage.readJson(STORAGE_KEYS.wizardSeen);
    if (seen || this.profile()) {
      return;
    }
    setTimeout(() => this.wizardOpen.set(true), WIZARD_AUTO_OPEN_DELAY_MS);
  }

  /**
   * Records that the wizard was shown.
   */
  private markSeen(): void {
    this.storage.writeJson(STORAGE_KEYS.wizardSeen, true);
  }
}
