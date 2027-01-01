export type FontSizePref = "normal" | "grand" | "tres-grand";
export type FontFamilyPref = "poppins" | "classique" | "ronde" | "dyslexie";
export type FontWeightPref = "normal" | "gras";
export type ContrastPref = "normal" | "fort";
export type ButtonSizePref = "normal" | "grand";
export type SpacingPref = "normal" | "aere";

export interface AppearancePrefs {
  fontSize: FontSizePref;
  fontFamily: FontFamilyPref;
  fontWeight: FontWeightPref;
  contrast: ContrastPref;
  buttonSize: ButtonSizePref;
  spacing: SpacingPref;
}

export interface AppearanceChanges extends Partial<AppearancePrefs> {
  reset?: boolean;
}

export const DEFAULT_APPEARANCE_PREFS: AppearancePrefs = {
  fontSize: "normal",
  fontFamily: "poppins",
  fontWeight: "normal",
  contrast: "normal",
  buttonSize: "normal",
  spacing: "normal",
};

const STORAGE_KEY = "npb_appearance_prefs_v1";

export function loadAppearancePrefs(): AppearancePrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE_PREFS };
    const parsed = JSON.parse(raw);
    return {
      fontSize: ["normal", "grand", "tres-grand"].includes(parsed?.fontSize)
        ? parsed.fontSize
        : "normal",
      fontFamily: ["poppins", "classique", "ronde", "dyslexie"].includes(parsed?.fontFamily)
        ? parsed.fontFamily
        : "poppins",
      fontWeight: ["normal", "gras"].includes(parsed?.fontWeight) ? parsed.fontWeight : "normal",
      contrast: ["normal", "fort"].includes(parsed?.contrast) ? parsed.contrast : "normal",
      buttonSize: ["normal", "grand"].includes(parsed?.buttonSize) ? parsed.buttonSize : "normal",
      spacing: ["normal", "aere"].includes(parsed?.spacing) ? parsed.spacing : "normal",
    };
  } catch {
    return { ...DEFAULT_APPEARANCE_PREFS };
  }
}

export function saveAppearancePrefs(prefs: AppearancePrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function applyAppearanceChanges(
  current: AppearancePrefs,
  changes: AppearanceChanges | null | undefined
): AppearancePrefs {
  if (!changes) return current;
  if (changes.reset) return { ...DEFAULT_APPEARANCE_PREFS };
  return {
    fontSize: changes.fontSize ?? current.fontSize,
    fontFamily: changes.fontFamily ?? current.fontFamily,
    fontWeight: changes.fontWeight ?? current.fontWeight,
    contrast: changes.contrast ?? current.contrast,
    buttonSize: changes.buttonSize ?? current.buttonSize,
    spacing: changes.spacing ?? current.spacing,
  };
}

export function hasCustomAppearancePrefs(prefs: AppearancePrefs): boolean {
  return (
    prefs.fontSize !== DEFAULT_APPEARANCE_PREFS.fontSize ||
    prefs.fontFamily !== DEFAULT_APPEARANCE_PREFS.fontFamily ||
    prefs.fontWeight !== DEFAULT_APPEARANCE_PREFS.fontWeight ||
    prefs.contrast !== DEFAULT_APPEARANCE_PREFS.contrast ||
    prefs.buttonSize !== DEFAULT_APPEARANCE_PREFS.buttonSize ||
    prefs.spacing !== DEFAULT_APPEARANCE_PREFS.spacing
  );
}

const LABELS = {
  fontSize: {
    normal: "Texte : normal",
    grand: "Texte : grand",
    "tres-grand": "Texte : très grand",
  },
  fontFamily: {
    poppins: "Écriture : d'origine",
    classique: "Écriture : classique",
    ronde: "Écriture : ronde",
    dyslexie: "Écriture : ultra-lisible",
  },
  fontWeight: {
    normal: "Épaisseur : normale",
    gras: "Texte : en gras",
  },
  contrast: {
    normal: "Contraste : normal",
    fort: "Contraste : renforcé",
  },
  buttonSize: {
    normal: "Boutons : normaux",
    grand: "Boutons : grands",
  },
  spacing: {
    normal: "Espacement : normal",
    aere: "Affichage : plus aéré",
  },
} as const;

export function describeChanges(changes: AppearanceChanges | null | undefined): string[] {
  if (!changes) return [];
  if (changes.reset) return ["Affichage remis par défaut"];
  const items: string[] = [];
  if (changes.fontSize) items.push(LABELS.fontSize[changes.fontSize]);
  if (changes.fontFamily) items.push(LABELS.fontFamily[changes.fontFamily]);
  if (changes.fontWeight) items.push(LABELS.fontWeight[changes.fontWeight]);
  if (changes.contrast) items.push(LABELS.contrast[changes.contrast]);
  if (changes.buttonSize) items.push(LABELS.buttonSize[changes.buttonSize]);
  if (changes.spacing) items.push(LABELS.spacing[changes.spacing]);
  return items;
}
