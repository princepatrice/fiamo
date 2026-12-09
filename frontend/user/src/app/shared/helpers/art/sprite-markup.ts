/**
 * Paper colour of every landmark cut-out.
 */
const PAPER = "#fffaf0";

/**
 * Darker paper used for details (roofs, windows, ledges).
 */
const PAPER_SHADE = "#e6d8bb";

/**
 * Pagoda tiers of the China landmark, bottom first: [base y, width].
 */
const PAGODA_TIERS: readonly (readonly [number, number])[] = [
  [100, 62],
  [82, 52],
  [65, 42],
  [49, 32],
];

/**
 * Towers of the USA skyline: [x, width, height].
 */
const SKYLINE_TOWERS: readonly (readonly [number, number, number])[] = [
  [6, 18, 52],
  [25, 15, 74],
  [41, 19, 90],
  [61, 15, 66],
  [77, 17, 46],
];

/**
 * Column positions of the Brandenburg Gate (Germany landmark).
 */
const GATE_COLUMNS = [14, 27, 40, 52, 65, 78];

/**
 * Checklist rows of the "Prépare" illustration: y positions.
 */
const CHECKLIST_ROWS = [28, 44, 60];

/**
 * A translucent shadow path giving the paper-cut its depth.
 */
function shadow(d: string): string {
  return `<path d="${d}" fill="#000" opacity=".13"/>`;
}

/**
 * One pagoda tier: a wall block with its shadow and an upturned roof.
 */
function pagodaTier(base: number, width: number): string {
  const y = base - 15;
  const wall = width - 12;
  const left = 50 - width / 2;
  const right = 50 + width / 2;
  const roof = `M${left - 5} ${y}Q${left + 2} ${y - 1} ${left + 6} ${y - 8}H${right - 6}Q${right - 2} ${y - 1} ${right + 5} ${y}Z`;
  return (
    `<rect x="${50 - wall / 2}" y="${y}" width="${wall}" height="15" fill="${PAPER}"/>` +
    shadow(`M50 ${y}h${wall / 2}v15H50z`) +
    `<path d="${roof}" fill="${PAPER_SHADE}"/>`
  );
}

/**
 * One skyline tower with its shadow and window bands.
 */
function skylineTower(x: number, width: number, height: number): string {
  let markup =
    `<rect x="${x}" y="${100 - height}" width="${width}" height="${height}" fill="${PAPER}"/>` +
    shadow(
      `M${x + width * 0.6} ${100 - height}h${width * 0.4}v${height}h-${width * 0.4}z`,
    );
  for (let y = 104 - height; y < 94; y += 7) {
    markup += `<rect x="${x + 3}" y="${y}" width="${width - 6}" height="2" fill="${PAPER_SHADE}"/>`;
  }
  return markup;
}

/**
 * One sphere of the Atomium (Belgium landmark).
 */
function sphere(x: number, y: number): string {
  return `<circle cx="${x}" cy="${y}" r="9" fill="${PAPER_SHADE}"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="7.4" fill="${PAPER}"/>`;
}

/**
 * One fir tree of the Canada landmark at position x and scale s.
 */
function pine(x: number, s: number): string {
  return `<path d="M${x} ${100 - 36 * s}l${9 * s} ${14 * s}h-${4 * s}l${8 * s} ${12 * s}h-${5 * s}l${7 * s} ${10 * s}H${x - 24 * s + 2 * s}l${7 * s}-${10 * s}h-${5 * s}l${8 * s}-${12 * s}h-${4 * s}z" fill="${PAPER}"/>`;
}

/**
 * One column of the Brandenburg Gate with its shadow.
 */
function gateColumn(x: number): string {
  return (
    `<rect x="${x}" y="39" width="8" height="58" fill="${PAPER}"/>` +
    shadow(`M${x + 5} 39h3v58h-3z`)
  );
}

/**
 * One row of the checklist illustration: a box, ticked for the first two.
 */
function checklistRow(y: number, index: number): string {
  const ticked = index < 2;
  const tick = ticked
    ? `<path d="M43 ${y}l2.5 2.5 4-5" stroke="#fff" stroke-width="2" fill="none"/>`
    : "";
  return `<rect x="41" y="${y - 5}" width="10" height="10" rx="2" fill="${ticked ? "#006a4e" : "#fff"}" stroke="#006a4e" stroke-width="2"/>${tick}<rect x="55" y="${y - 2}" width="18" height="4" rx="2" fill="#cfc4ab"/>`;
}

/**
 * Landmark symbols, one per country scene, in a 100×100 box.
 */
const LANDMARKS = [
  `<symbol id="lm-FR" viewBox="0 0 100 100"><path d="M49 2h2l1 16h-4z" fill="${PAPER}"/><path d="M47 18h6l3 26 4 14 12 42H60c-2-12-6-18-10-18s-8 6-10 18H28l12-42 4-14z" fill="${PAPER}"/>${shadow("M50 18h3l3 26 4 14 12 42H60c-2-12-6-18-10-18z")}<rect x="41" y="43" width="18" height="4" rx="1" fill="${PAPER_SHADE}"/><rect x="35" y="58" width="30" height="4" rx="1" fill="${PAPER_SHADE}"/></symbol>`,
  `<symbol id="lm-DE" viewBox="0 0 100 100"><path d="M43 20l2-10h10l2 10z" fill="${PAPER}"/><rect x="8" y="20" width="84" height="13" fill="${PAPER}"/><rect x="11" y="33" width="78" height="6" fill="${PAPER_SHADE}"/>${GATE_COLUMNS.map(gateColumn).join("")}<rect x="6" y="96" width="88" height="4" fill="${PAPER_SHADE}"/></symbol>`,
  `<symbol id="lm-BE" viewBox="0 0 100 100"><path d="M50 14V86M22 32 78 68M78 32 22 68M22 32H78M22 68H78M22 68 16 100M78 68 84 100M50 86V100" stroke="${PAPER_SHADE}" stroke-width="4"/>${sphere(50, 14)}${sphere(22, 32)}${sphere(78, 32)}${sphere(50, 50)}${sphere(22, 68)}${sphere(78, 68)}${sphere(50, 86)}</symbol>`,
  `<symbol id="lm-US" viewBox="0 0 100 100">${SKYLINE_TOWERS.map(([x, w, h]) => skylineTower(x, w, h)).join("")}<path d="M50 10V2" stroke="${PAPER}" stroke-width="2"/></symbol>`,
  `<symbol id="lm-GB" viewBox="0 0 100 100"><path d="M6 100V72l20-10 20 10v28z" fill="${PAPER}"/>${shadow("M26 62l20 10v28H26z")}<path d="M50 28h18v72H50z" fill="${PAPER}"/>${shadow("M60 28h8v72h-8z")}<path d="M48 28l11-20 11 20z" fill="${PAPER_SHADE}"/><path d="M59 8V1" stroke="${PAPER}" stroke-width="2"/><circle cx="59" cy="39" r="6" fill="${PAPER_SHADE}"/><path d="M59 35v4l3 2" stroke="#7d6f55" stroke-width="1.4" fill="none"/>${[52, 60, 68, 76, 84].map((y) => `<rect x="53" y="${y}" width="12" height="2" fill="${PAPER_SHADE}"/>`).join("")}</symbol>`,
  `<symbol id="lm-MA" viewBox="0 0 100 100"><path d="M10 100V44h54v56H50V72c0-9-6-15-13-15s-13 6-13 15v28z" fill="${PAPER}"/>${shadow("M37 57c7 0 13 6 13 15v28h14V44H37z")}<rect x="10" y="48" width="54" height="4" fill="${PAPER_SHADE}"/><rect x="70" y="16" width="18" height="84" fill="${PAPER}"/>${shadow("M80 16h8v84h-8z")}<rect x="74" y="6" width="10" height="10" fill="${PAPER}"/><circle cx="79" cy="5" r="3" fill="${PAPER_SHADE}"/><rect x="75" y="30" width="8" height="10" rx="4" fill="${PAPER_SHADE}"/></symbol>`,
  `<symbol id="lm-CN" viewBox="0 0 100 100">${PAGODA_TIERS.map(([b, w]) => pagodaTier(b, w)).join("")}<path d="M50 24V8" stroke="${PAPER}" stroke-width="2.5"/><circle cx="50" cy="8" r="3" fill="${PAPER_SHADE}"/></symbol>`,
  `<symbol id="lm-CA" viewBox="0 0 100 100"><path d="M0 100 28 44l14 22 18-34 40 68z" fill="${PAPER_SHADE}"/><path d="M28 44l6 12-6-4-6 4zM60 32l7 13-7-4-7 4z" fill="${PAPER}"/>${pine(84, 1)}${pine(70, 0.75)}${pine(18, 0.8)}</symbol>`,
  `<symbol id="lm-TG" viewBox="0 0 100 100"><path d="M52 100c2-30-2-52-10-68" stroke="${PAPER}" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="${PAPER}"><path d="M42 32c-14-10-30-8-38 2 12-4 26-4 38-2z"/><path d="M42 32c4-16 18-26 34-24-14 4-26 12-34 24z"/><path d="M42 32c14-6 32-2 40 10-12-6-28-8-40-10z"/><path d="M42 32c-12 2-24 12-26 26 6-12 16-20 26-26z"/><path d="M42 32c-4-12-14-20-28-22 10 6 20 12 28 22z"/></g><circle cx="44" cy="35" r="3.5" fill="${PAPER_SHADE}"/><path d="M20 100c6-8 14-12 22-12s20 4 30 12z" fill="${PAPER_SHADE}"/></symbol>`,
];

/**
 * Guide icons (64×64) and the paper plane.
 */
const ICONS = [
  `<symbol id="plane" viewBox="0 0 40 24"><path d="M1 12 39 2 14 15z" fill="#fff"/><path d="M14 15 39 2 18 22z" fill="#e6e0d0"/><path d="M14 15l2 7 3-5z" fill="#c9c1ad"/></symbol>`,
  `<symbol id="g-pass" viewBox="0 0 64 64"><rect x="14" y="6" width="36" height="52" rx="5" fill="#0a5e45"/>${shadow("M32 6h13a5 5 0 0 1 5 5v42a5 5 0 0 1-5 5H32z")}<circle cx="32" cy="26" r="9" fill="none" stroke="#ffce00" stroke-width="2.5"/><path d="M23 26h18M32 17c-4 5-4 13 0 18M32 17c4 5 4 13 0 18" stroke="#ffce00" stroke-width="2" fill="none"/><rect x="22" y="42" width="20" height="3" rx="1.5" fill="#ffce00"/></symbol>`,
  `<symbol id="g-dip" viewBox="0 0 64 64"><rect x="12" y="6" width="38" height="50" rx="4" fill="#fffaf0" stroke="#c9bfa8" stroke-width="2"/><path d="M19 17h24M19 24h24M19 31h16" stroke="#b9ad93" stroke-width="2.5" stroke-linecap="round"/><path d="M36 44l-4 16 7-4 7 4-4-16" fill="#a50d28"/><circle cx="40" cy="43" r="9" fill="#d21034"/><circle cx="40" cy="43" r="5" fill="none" stroke="#ffce00" stroke-width="1.6"/></symbol>`,
  `<symbol id="g-lang" viewBox="0 0 64 64"><path d="M7 8h28a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H19l-8 7v-7H7a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="#ffce00"/><text x="21" y="26" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="13" fill="#1d1600">Aa</text><path d="M28 26h29a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5h-3v8l-8-8H28a5 5 0 0 1-5-5V31a5 5 0 0 1 5-5z" fill="#006a4e"/><text x="42" y="43" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="13" fill="#fff">Hi</text></symbol>`,
  `<symbol id="g-letter" viewBox="0 0 64 64"><rect x="6" y="22" width="52" height="34" rx="4" fill="#e0a800"/><rect x="13" y="6" width="38" height="34" rx="2" fill="#fffaf0" stroke="#c9bfa8" stroke-width="1.5"/><path d="M19 14h26M19 20h26M19 26h16" stroke="#b9ad93" stroke-width="2.2" stroke-linecap="round"/><path d="M6 26l26 17 26-17v26a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#ffce00"/></symbol>`,
  `<symbol id="g-visa" viewBox="0 0 64 64"><circle cx="32" cy="32" r="25" fill="#fdecef"/><circle cx="32" cy="32" r="25" fill="none" stroke="#d21034" stroke-width="3"/><circle cx="32" cy="32" r="19" fill="none" stroke="#d21034" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M19 33l26-11-7 19-5-6-7 4 2-7z" fill="#d21034"/><text x="32" y="51" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="7" fill="#d21034">VISA</text></symbol>`,
  `<symbol id="g-web" viewBox="0 0 64 64"><rect x="10" y="12" width="44" height="31" rx="3" fill="#12201a"/><rect x="13" y="15" width="38" height="25" fill="#e3f4ec"/><path d="M24 28l5 5 11-11" stroke="#006a4e" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 45h58l-5 7H8z" fill="#9aa7a0"/></symbol>`,
];

/**
 * The three "how it works" illustrations (140×90): find, prepare, go.
 */
const STORY = [
  `<symbol id="s-find" viewBox="0 0 140 90"><ellipse cx="70" cy="84" rx="56" ry="5" fill="#000" opacity=".08"/><rect x="20" y="20" width="62" height="44" rx="8" fill="#e3f4ec" transform="rotate(-8 51 42)"/><rect x="34" y="16" width="62" height="50" rx="8" fill="#fff" stroke="#cfe0d6" stroke-width="2"/><rect x="34" y="16" width="62" height="20" rx="8" fill="#7cc4f2"/><path d="M34 30h62v6H34z" fill="#7cc4f2"/><use href="#lm-FR" x="58" y="12" width="20" height="24"/><rect x="41" y="44" width="34" height="4" rx="2" fill="#cfe0d6"/><rect x="41" y="53" width="22" height="6" rx="3" fill="#ffce00"/><circle cx="98" cy="50" r="17" fill="#fff" fill-opacity=".6" stroke="#006a4e" stroke-width="6"/><path d="M110 62l14 14" stroke="#006a4e" stroke-width="8" stroke-linecap="round"/></symbol>`,
  `<symbol id="s-prep" viewBox="0 0 140 90"><ellipse cx="70" cy="84" rx="56" ry="5" fill="#000" opacity=".08"/><rect x="30" y="10" width="54" height="72" rx="6" fill="#c98f4a"/><rect x="35" y="16" width="44" height="62" rx="3" fill="#fffaf0"/><rect x="46" y="6" width="22" height="10" rx="3" fill="#53625a"/>${CHECKLIST_ROWS.map(checklistRow).join("")}<use href="#g-pass" x="82" y="30" width="42" height="50"/></symbol>`,
  `<symbol id="s-go" viewBox="0 0 140 90"><ellipse cx="70" cy="84" rx="56" ry="5" fill="#000" opacity=".08"/><path d="M12 78C40 74 46 40 76 46s34-26 48-30" stroke="#ffce00" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/><circle cx="14" cy="77" r="6" fill="#d21034"/><g transform="translate(96 4) rotate(-14)"><path d="M1 22 44 4 16 26z" fill="#006a4e"/><path d="M16 26 44 4 22 38z" fill="#0a8a65"/><path d="M16 26l3 12 5-8z" fill="#054a36"/></g></symbol>`,
];

/**
 * The whole SVG sprite, injected once by SvgSpriteComponent so every scene
 * and icon reuses its symbols through `<use href="#…">`. Static, trusted
 * markup: it contains no user or API data.
 */
export const SPRITE_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${[...LANDMARKS, ...ICONS, ...STORY].join("")}</defs></svg>`;
