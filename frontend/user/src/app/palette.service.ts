import { Injectable, signal } from "@angular/core";

/**
 * Open state of the command-palette search, shared by the header button,
 * the Ctrl+K and "/" shortcuts and the palette itself.
 */
@Injectable({ providedIn: "root" })
export class PaletteService {
  /**
   * Whether the palette is open.
   */
  readonly open = signal(false);
}
