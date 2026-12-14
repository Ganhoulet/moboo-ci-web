/**
 * Apparence du back-office, choisie par chaque membre de l'équipe (Mon profil › Apparence).
 * Sans réglage, rien ne change : aucune règle n'est ajoutée. Le thème sombre redéfinit les
 * couleurs claires des écrans existants, seulement à l'intérieur de « .bo » et à l'écran
 * (jamais à l'impression, ni sur le site public).
 */
export interface AdminPrefs { theme: string; menu: string; text: string }
export const DEFAULT_PREFS: AdminPrefs = { theme: "light", menu: "nuit", text: "normal" };

export const THEMES = [["light", "Clair"], ["dark", "Sombre"], ["auto", "Automatique"]] as const;
export const MENUS = [
  ["nuit", "Nuit", "#1f2327"], ["bleu", "Bleu", "#14275a"], ["vert", "Vert", "#0f3d33"],
  ["violet", "Violet", "#2e1f4f"], ["orange", "Orange", "#5a2508"],
] as const;
export const TEXTS = [["normal", "Normale"], ["grand", "Grande"]] as const;

export const menuColor = (menu?: string) => MENUS.find(([k]) => k === menu)?.[2] ?? MENUS[0][2];

const BG: Record<string, string> = {
  "white": "#1e293b", "white/95": "#1e293b", "white/90": "#1e293b", "white/80": "#1e293b",
  "slate-50": "#172033", "slate-50/60": "#172033", "slate-100": "#0f172a", "slate-200": "#334155", "slate-300": "#475569", "ink": "#334155",
};
const TINTS: Record<string, [string, string]> = {
  // teinte : [fond translucide, texte clair]
  brand: ["96 140 250", "#a9c4fe"], accent: ["249 115 22", "#fdba74"], emerald: ["16 185 129", "#6ee7b7"], green: ["34 197 94", "#86efac"],
  amber: ["245 158 11", "#fcd34d"], yellow: ["234 179 8", "#fde047"], red: ["239 68 68", "#fca5a5"], rose: ["244 63 94", "#fda4af"],
  sky: ["14 165 233", "#7dd3fc"], blue: ["59 130 246", "#93c5fd"], violet: ["139 92 246", "#c4b5fd"], indigo: ["99 102 241", "#a5b4fc"], orange: ["249 115 22", "#fdba74"],
};
const TEXT: Record<string, string> = {
  ink: "#f1f5f9", muted: "#a3b1c6", "slate-900": "#f1f5f9", "slate-800": "#e2e8f0", "slate-700": "#cbd5e1", "slate-600": "#b6c2d4", "slate-500": "#a3b1c6", "slate-400": "#8593a8",
};
const LINE: Record<string, string> = { "slate-100": "#2b3a50", "slate-200": "#334155", "slate-300": "#475569", "white": "#1e293b" };

const esc = (c: string) => c.replace(/\//g, "\\/");
/** Même règle pour la classe simple et son survol (« hover:… »). */
const rule = (cls: string, decl: string) => `.bo .${esc(cls)},.bo .hover\\:${esc(cls)}:hover{${decl}}`;

function darkRules(): string {
  const out: string[] = [
    ".bo{color-scheme:dark;background-color:#0f172a;color:#f1f5f9}",
    ".bo .input,.bo .btn-ghost{background-color:#172033;border-color:#475569;color:#f1f5f9}",
    ".bo iframe{color-scheme:light}", // bouton Google, aperçus : pas de cadre blanc
    ".bo .chip{background-color:#334155;color:#cbd5e1}",
    ".bo .btn-ghost:hover{background-color:#334155}",
    ".bo .rich-text h2,.bo .rich-text h3{color:#f1f5f9}.bo .rich-text p,.bo .rich-text ul{color:#cbd5e1}.bo .rich-text a{color:#a9c4fe}",
  ];
  for (const [k, v] of Object.entries(BG)) out.push(rule(`bg-${k}`, `background-color:${v}`));
  for (const [k, v] of Object.entries(TEXT)) out.push(rule(`text-${k}`, `color:${v}`));
  for (const [k, v] of Object.entries(LINE)) {
    out.push(rule(`border-${k}`, `border-color:${v}`), `.bo .divide-${k}>:not([hidden])~:not([hidden]){border-color:${v}}`, rule(`ring-${k}`, `--tw-ring-color:${v}`));
  }
  for (const [t, [rgb, light]] of Object.entries(TINTS)) {
    out.push(rule(`bg-${t}-50`, `background-color:rgb(${rgb}/.14)`), rule(`bg-${t}-50/40`, `background-color:rgb(${rgb}/.1)`), rule(`bg-${t}-100`, `background-color:rgb(${rgb}/.24)`));
    for (const n of [600, 700, 800, 900]) out.push(rule(`text-${t}-${n}`, `color:${light}`));
    for (const n of [100, 200, 300]) out.push(rule(`border-${t}-${n}`, `border-color:rgb(${rgb}/.4)`), rule(`ring-${t}-${n}`, `--tw-ring-color:rgb(${rgb}/.4)`));
  }
  return out.join("");
}

export function boCss(p?: Partial<AdminPrefs> | null): string {
  const out: string[] = [];
  if (p?.theme === "dark") out.push(`@media screen{${darkRules()}}`);
  if (p?.theme === "auto") out.push(`@media screen and (prefers-color-scheme:dark){${darkRules()}}`);
  if (p?.text === "grand") out.push("@media screen{html:root{font-size:18px}}@media screen and (max-width:767px){html:root{font-size:17px}}");
  return out.join("");
}
