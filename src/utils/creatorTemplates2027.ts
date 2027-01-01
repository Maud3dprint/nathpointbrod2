import { STUDIO_PALETTES, StudioPaletteKey } from "./studioCanvas";
import {
  BuiltinMusicMood,
  CustomAudioSource,
  MUSIC_MOOD_LABELS,
  MusicMood,
} from "./studioVideoMusic";
import {
  CreatorAccessoryItem,
  CreatorTextAnim,
  computeTextAnimation,
  drawCreatorAccessories,
} from "./creatorDecorEngine";

export type CreatorFormat = "carre" | "portrait" | "story" | "banniere";

export type CreatorTemplateId =
  | "editorial"
  | "glass"
  | "tiktok_reel"
  | "lookbook_split"
  | "bento"
  | "tambour_2027"
  | "polaroid_atelier"
  | "marche_drop";

export type CreatorFontStyle = "editorial" | "moderne" | "manuscrit";

export type CreatorFilterId =
  | "naturel"
  | "lumiere"
  | "douceur"
  | "or"
  | "contraste"
  | "editorial_nb";

export interface CreatorDesignState {
  format: CreatorFormat;
  templateId: CreatorTemplateId;
  palette: StudioPaletteKey;
  fontStyle: CreatorFontStyle;
  align: "left" | "center";
  kicker: string;
  title: string;
  subtitle: string;
  badge: string;
  cta: string;
  caption: string;
  photos: Array<string | null>;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;
  textOffsetX: number;
  textOffsetY: number;
  textScale: number;
  badgeOffsetX: number;
  badgeOffsetY: number;
  filterId: CreatorFilterId;
  brightness: number;
  warmth: number;
  showLogo: boolean;
  brandText?: string;
  hideCardBg?: boolean;
  textColor?: string;
  showStitch: boolean;
  musicMood: MusicMood;
  customMusicId: string | null;
  textAnim: CreatorTextAnim;
  accessories: CreatorAccessoryItem[];
}

export interface CreatorTemplateMeta {
  id: CreatorTemplateId;
  name: string;
  tag: string;
  slots: number;
  defaultPalette: StudioPaletteKey;
  defaultFont: CreatorFontStyle;
  defaultAlign: "left" | "center";
  description: string;
}

export interface CreatorOccasion2027 {
  id: string;
  name: string;
  dateHint: string;
  month: number;
  templateId: CreatorTemplateId;
  palette: StudioPaletteKey;
  fontStyle: CreatorFontStyle;
  kicker: string;
  title: string;
  subtitle: string;
  badge: string;
  cta: string;
  musicMood: BuiltinMusicMood;
  caption: string;
}

export const CREATOR_FORMATS: Array<{
  id: CreatorFormat;
  label: string;
  sub: string;
  w: number;
  h: number;
}> = [
  { id: "portrait", label: "4:5", sub: "Instagram", w: 1080, h: 1350 },
  { id: "story", label: "9:16", sub: "Reel / TikTok", w: 1080, h: 1920 },
  { id: "carre", label: "1:1", sub: "Carré", w: 1080, h: 1080 },
  { id: "banniere", label: "16:9", sub: "Facebook", w: 1200, h: 675 },
];

// Light, luminous Nath Point Brod signature palettes FIRST; bordeaux as optional accent at the end
export const CREATOR_PALETTE_META: Array<{
  id: StudioPaletteKey;
  name: string;
  swatch: string;
  accent: string;
  dark?: boolean;
}> = [
  { id: "creme", name: "Crème lin", swatch: "#FFF7EC", accent: "#3A3234" },
  { id: "rose", name: "Rose poudré", swatch: "#FFE3EC", accent: "#3A3234" },
  { id: "jaune", name: "Jaune doux", swatch: "#FDF3C7", accent: "#3A3234" },
  { id: "peche", name: "Pêche soleil", swatch: "#FBEADB", accent: "#3A3234" },
  { id: "sapin", name: "Sauge atelier", swatch: "#EAF0E4", accent: "#3A3234" },
  { id: "bleu", name: "Bleu brume", swatch: "#E9EEF4", accent: "#3A3234" },
  { id: "bordeaux", name: "Bordeaux", swatch: "#6D071A", accent: "#FFFDF8", dark: true },
];

export const CREATOR_TEXT_COLORS: Array<{
  id: string;
  name: string;
  swatch: string;
  dark?: boolean;
}> = [
  { id: "auto", name: "Auto", swatch: "linear-gradient(135deg, #2D2527 50%, #FFFDF8 50%)" },
  { id: "#FFFFFF", name: "Blanc", swatch: "#FFFFFF" },
  { id: "#2D2527", name: "Noir doux", swatch: "#2D2527", dark: true },
  { id: "#6D071A", name: "Bordeaux", swatch: "#6D071A", dark: true },
  { id: "#FDF3C7", name: "Crème or", swatch: "#FDF3C7" },
  { id: "#F8BBD0", name: "Rose clair", swatch: "#F8BBD0" },
];

export const CREATOR_FILTERS: Array<{
  id: CreatorFilterId;
  label: string;
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  tint?: string;
}> = [
  { id: "naturel", label: "Naturel", brightness: 100, contrast: 100, saturation: 100, sepia: 0 },
  { id: "lumiere", label: "Lumière douce", brightness: 106, contrast: 104, saturation: 105, sepia: 3 },
  {
    id: "douceur",
    label: "Rosé pastel",
    brightness: 105,
    contrast: 97,
    saturation: 106,
    sepia: 5,
    tint: "rgba(255, 200, 214, 0.10)",
  },
  {
    id: "or",
    label: "Soleil chaud",
    brightness: 104,
    contrast: 106,
    saturation: 110,
    sepia: 12,
    tint: "rgba(243, 214, 23, 0.06)",
  },
  { id: "contraste", label: "Net & clair", brightness: 103, contrast: 114, saturation: 112, sepia: 0 },
  { id: "editorial_nb", label: "Noir & Blanc", brightness: 104, contrast: 114, saturation: 0, sepia: 0 },
];

export const CREATOR_TEMPLATES_2027: CreatorTemplateMeta[] = [
  {
    id: "glass",
    name: "Verre Doux",
    tag: "Tendance 2027",
    slots: 1,
    defaultPalette: "creme",
    defaultFont: "editorial",
    defaultAlign: "left",
    description: "Photo plein écran et carte translucide lumineuse.",
  },
  {
    id: "editorial",
    name: "Magazine",
    tag: "Plein cadre",
    slots: 1,
    defaultPalette: "creme",
    defaultFont: "editorial",
    defaultAlign: "left",
    description: "Grande photo lumineuse et typographie éditoriale épurée.",
  },
  {
    id: "marche_drop",
    name: "Galerie Arche",
    tag: "Chic & aéré",
    slots: 1,
    defaultPalette: "rose",
    defaultFont: "editorial",
    defaultAlign: "center",
    description: "Cadre boutique parisienne avec fenêtre photo moderne.",
  },
  {
    id: "tiktok_reel",
    name: "Minimaliste",
    tag: "Insta & Reel",
    slots: 1,
    defaultPalette: "jaune",
    defaultFont: "moderne",
    defaultAlign: "center",
    description: "Photo pure et bulles de texte aériennes très actuelles.",
  },
  {
    id: "lookbook_split",
    name: "Lookbook Duo",
    tag: "2 photos",
    slots: 2,
    defaultPalette: "creme",
    defaultFont: "editorial",
    defaultAlign: "left",
    description: "Mise en page magazine avec 2 vues de votre création.",
  },
  {
    id: "bento",
    name: "Grille Bento",
    tag: "3 photos",
    slots: 3,
    defaultPalette: "peche",
    defaultFont: "moderne",
    defaultAlign: "left",
    description: "Mosaïque douce 3 photos (vue entière + détails).",
  },
  {
    id: "tambour_2027",
    name: "Tambour Doux",
    tag: "Signature",
    slots: 1,
    defaultPalette: "jaune",
    defaultFont: "editorial",
    defaultAlign: "center",
    description: "Tambour à broder minimaliste sur fond pastel lumineux.",
  },
  {
    id: "polaroid_atelier",
    name: "Tirage Papier",
    tag: "Fait main",
    slots: 1,
    defaultPalette: "rose",
    defaultFont: "manuscrit",
    defaultAlign: "center",
    description: "Tirage photo posé avec ombre douce et note manuscrite.",
  },
];

export const OCCASIONS_2027: CreatorOccasion2027[] = [
  {
    id: "nouveaute_2027",
    name: "Nouveauté Atelier",
    dateHint: "Toute l'année",
    month: 0,
    templateId: "glass",
    palette: "creme",
    fontStyle: "editorial",
    kicker: "NOUVEAUTÉ · PIÈCE UNIQUE",
    title: "Fraîchement sortie de l'atelier",
    subtitle: "Brodée main à Rossillon, disponible dès aujourd'hui.",
    badge: "Pièce unique",
    cta: "nathpointbrod.fr",
    musicMood: "lofi",
    caption:
      "Fraîchement sortie du tambour ✨\nUne pièce unique brodée avec soin à l'atelier de Rossillon.\nRetrait à l'atelier ou chez La Grande Louve à Belley.\n👉 À réserver sur nathpointbrod.fr\n\n#NathPointBrod #BroderiePersonnalisee #FaitMain #ArtisanatFrancais #Rossillon #Belley",
  },
  {
    id: "coulisses_reel",
    name: "Coulisses / Reel",
    dateHint: "Format TikTok",
    month: 0,
    templateId: "tiktok_reel",
    palette: "jaune",
    fontStyle: "moderne",
    kicker: "DANS L'ATELIER",
    title: "Point après point, votre pièce prend vie",
    subtitle: "Fils choisis avec soin et broderie sur-mesure.",
    badge: "Fait main",
    cta: "nathpointbrod.fr",
    musicMood: "pop",
    caption:
      "Dans les coulisses de l'atelier 🧵✨\nChaque création demande patience, précision et amour du fil.\n👉 Découvrez les pièces disponibles sur nathpointbrod.fr !\n\n#CoulissesAtelier #Broderie #FaitMainFrance #NathPointBrod",
  },
  {
    id: "st_valentin_2027",
    name: "Saint-Valentin",
    dateHint: "14 fév. 2027",
    month: 2,
    templateId: "marche_drop",
    palette: "rose",
    fontStyle: "editorial",
    kicker: "SAINT-VALENTIN 2027",
    title: "Un cadeau brodé qui dure toujours",
    subtitle: "Initiales ou petit mot doux, brodé à la main.",
    badge: "Édition Douceur",
    cta: "nathpointbrod.fr",
    musicMood: "romantique",
    caption:
      "Pour la Saint-Valentin 2027, offrez une attention brodée qui reste ✨\nPièces uniques et personnalisations réalisées à la main à Rossillon.\n👉 nathpointbrod.fr\n\n#SaintValentin2027 #CadeauPersonnalise #Broderie #NathPointBrod",
  },
  {
    id: "grands_meres_2027",
    name: "Fête des Grands-Mères",
    dateHint: "7 mars 2027",
    month: 3,
    templateId: "polaroid_atelier",
    palette: "peche",
    fontStyle: "manuscrit",
    kicker: "7 MARS 2027",
    title: "Pour nos mamies en or",
    subtitle: "Pochettes et créations fleuries brodées avec tendresse.",
    badge: "Idée cadeau",
    cta: "nathpointbrod.fr",
    musicMood: "atelier",
    caption:
      "Le 7 mars, on célèbre nos grands-mères 💐\nDes créations brodées pleines de tendresse, faites main dans le Bugey.\n👉 nathpointbrod.fr\n\n#FeteDesGrandsMeres #CadeauMamie #BroderieArtisanale #NathPointBrod",
  },
  {
    id: "printemps_2027",
    name: "Collection Printemps",
    dateHint: "Mars – Mai 2027",
    month: 4,
    templateId: "bento",
    palette: "sapin",
    fontStyle: "editorial",
    kicker: "PRINTEMPS 2027",
    title: "Les beaux jours arrivent à l'atelier",
    subtitle: "Tissus lumineux et broderies florales toutes fraîches.",
    badge: "Printemps",
    cta: "nathpointbrod.fr",
    musicMood: "joyeuse",
    caption:
      "Le printemps s'invite sur mes tambours 🌸🌿\nDe nouvelles couleurs et broderies viennent d'arriver en boutique.\n👉 nathpointbrod.fr\n\n#Printemps2027 #BroderieFlorale #CreationFrancaise #NathPointBrod",
  },
  {
    id: "fete_meres_2027",
    name: "Fête des Mères",
    dateHint: "30 mai 2027",
    month: 5,
    templateId: "marche_drop",
    palette: "rose",
    fontStyle: "editorial",
    kicker: "FÊTE DES MÈRES · 30 MAI 2027",
    title: "Merci Maman, brodé avec le cœur",
    subtitle: "Une pièce unique personnalisable, faite main à Rossillon.",
    badge: "Coup de cœur",
    cta: "nathpointbrod.fr",
    musicMood: "douce",
    caption:
      "Fête des Mères — 30 mai 2027 🌷\nOffrez-lui un cadeau aussi unique qu'elle : une création brodée à la main.\n👉 nathpointbrod.fr\n\n#FeteDesMeres2027 #CadeauMaman #BroderiePersonnalisee #NathPointBrod",
  },
  {
    id: "fete_peres_2027",
    name: "Fête des Pères",
    dateHint: "20 juin 2027",
    month: 6,
    templateId: "lookbook_split",
    palette: "bleu",
    fontStyle: "moderne",
    kicker: "FÊTE DES PÈRES · 20 JUIN 2027",
    title: "Des créations brodées rien que pour Papa",
    subtitle: "Accessoires utiles, sobres et personnalisés à l'atelier.",
    badge: "Sur-mesure",
    cta: "nathpointbrod.fr",
    musicMood: "jazz",
    caption:
      "Fête des Pères — 20 juin 2027 ✨\nDes idées cadeaux artisanales, utiles et brodées avec goût.\n👉 nathpointbrod.fr\n\n#FeteDesPeres2027 #CadeauPapa #ArtisanatLocal #NathPointBrod",
  },
  {
    id: "ete_marches_2027",
    name: "Été & Marchés",
    dateHint: "Juin – Août 2027",
    month: 7,
    templateId: "marche_drop",
    palette: "jaune",
    fontStyle: "editorial",
    kicker: "RENDEZ-VOUS DE L'ÉTÉ",
    title: "Retrouvez mon stand au marché",
    subtitle: "Venez voir les créations en vrai et parler sur-mesure.",
    badge: "Entrée libre",
    cta: "nathpointbrod.fr",
    musicMood: "ete",
    caption:
      "Rendez-vous au marché ☀️🧵\nJe vous accueille sur mon stand avec mes dernières pièces uniques !\n👉 Toutes les dates sur nathpointbrod.fr\n\n#MarcheArtisanal #Bugey #Belley #Rossillon #NathPointBrod",
  },
  {
    id: "naissance",
    name: "Naissance & Bébé",
    dateHint: "Cadeau tendre",
    month: 0,
    templateId: "tambour_2027",
    palette: "creme",
    fontStyle: "editorial",
    kicker: "BIENVENUE BÉBÉ",
    title: "Un souvenir brodé à son prénom",
    subtitle: "Doudous, capes de bain et créations tout doux.",
    badge: "Prénom brodé",
    cta: "nathpointbrod.fr",
    musicMood: "berceuse",
    caption:
      "Un cadeau de naissance unique, brodé au prénom de bébé ✨\nDes matières douces et un travail soigné à l'atelier.\n👉 nathpointbrod.fr\n\n#CadeauNaissance #BroderieBebe #FaitMain #NathPointBrod",
  },
  {
    id: "mariage",
    name: "Mariage & Fêtes",
    dateHint: "Saison 2027",
    month: 6,
    templateId: "glass",
    palette: "creme",
    fontStyle: "editorial",
    kicker: "MARIAGE 2027 · SUR-MESURE",
    title: "Des détails brodés pour votre grand jour",
    subtitle: "Coussins d'alliances et souvenirs personnalisés aux initiales.",
    badge: "Sur commande",
    cta: "nathpointbrod.fr",
    musicMood: "romantique",
    caption:
      "Mariage 2027 💍✨\nSublimez votre journée avec des créations brodées à vos initiales.\n👉 nathpointbrod.fr\n\n#Mariage2027 #BroderieMariage #ArtisanatDArt #NathPointBrod",
  },
  {
    id: "rentree_2027",
    name: "Rentrée 2027",
    dateHint: "Août – Sept. 2027",
    month: 9,
    templateId: "bento",
    palette: "jaune",
    fontStyle: "moderne",
    kicker: "RENTRÉE 2027",
    title: "Prêts pour une jolie rentrée",
    subtitle: "Sacs, trousses et pochettes brodés au prénom.",
    badge: "Prénom au choix",
    cta: "nathpointbrod.fr",
    musicMood: "pop",
    caption:
      "C'est bientôt la rentrée 2027 🎒✨\nTrousses et sacs à goûter personnalisés au prénom, faits main.\n👉 nathpointbrod.fr\n\n#Rentree2027 #TroussePersonnalisee #Broderie #NathPointBrod",
  },
  {
    id: "noel_2027",
    name: "Noël 2027",
    dateHint: "Nov. – Déc. 2027",
    month: 12,
    templateId: "marche_drop",
    palette: "sapin",
    fontStyle: "editorial",
    kicker: "NOËL 2027 · ATELIER EN FÊTE",
    title: "Des cadeaux brodés sous le sapin",
    subtitle: "Pièces uniques et créations personnalisées faites main.",
    badge: "Édition Noël",
    cta: "nathpointbrod.fr",
    musicMood: "noel",
    caption:
      "La magie de Noël 2027 s'installe à l'atelier 🎄✨\nOffrez un cadeau artisanal et personnalisé qui fera briller les yeux.\n👉 nathpointbrod.fr\n\n#Noel2027 #CadeauArtisanal #BroderiePersonnalisee #NathPointBrod",
  },
];

export function createInitialDesign(firstPhoto?: string | null): CreatorDesignState {
  const starter = OCCASIONS_2027[0];
  return {
    format: "portrait",
    templateId: starter.templateId,
    palette: "creme",
    fontStyle: starter.fontStyle,
    align: "left",
    kicker: starter.kicker,
    title: starter.title,
    subtitle: starter.subtitle,
    badge: starter.badge,
    cta: starter.cta,
    caption: starter.caption,
    photos: [firstPhoto || null, null, null],
    photoZoom: 1,
    photoOffsetX: 0,
    photoOffsetY: 0,
    textOffsetX: 0,
    textOffsetY: 0,
    textScale: 1,
    badgeOffsetX: 0,
    badgeOffsetY: 0,
    filterId: "naturel",
    brightness: 100,
    warmth: 0,
    showLogo: true,
    brandText: "Nath Point Brod",
    hideCardBg: false,
    textColor: "auto",
    showStitch: false,
    musicMood: "lofi",
    customMusicId: null,
    textAnim: "aucune",
    accessories: [],
  };
}

export function createBlankDesign(format: CreatorFormat = "portrait"): CreatorDesignState {
  return {
    ...createInitialDesign(null),
    format,
    templateId: "glass",
    palette: "creme",
    kicker: "",
    title: "",
    subtitle: "",
    badge: "",
    cta: "",
    caption: "",
    photos: [null, null, null],
    showLogo: false,
    brandText: "",
    hideCardBg: false,
    textColor: "auto",
    textOffsetX: 0,
    textOffsetY: 0,
    badgeOffsetX: 0,
    badgeOffsetY: 0,
    photoZoom: 1,
    photoOffsetX: 0,
    photoOffsetY: 0,
    filterId: "naturel",
    textAnim: "aucune",
    accessories: [],
  };
}

export interface CanvasOverlayRect {
  left: number;   // % (0..100)
  top: number;    // % (0..100)
  width: number;  // % (0..100)
  height: number; // % (0..100)
}

export function getCanvasInteractiveZones(design: CreatorDesignState): {
  brand: CanvasOverlayRect | null;
  badge: CanvasOverlayRect | null;
  textblock: CanvasOverlayRect | null;
} {
  const { w: W, h: H } = getFormatDims(design.format);
  const s = W / 1080;
  const isStory = design.format === "story";
  const isBanner = design.format === "banniere";
  const brandLabel = (design.brandText ?? "Nath Point Brod").trim();
  const showBrand = Boolean(design.showLogo && brandLabel);
  const hasBadge = Boolean(design.badge.trim());
  const hasAnyText = Boolean(
    design.kicker.trim() || design.title.trim() || design.subtitle.trim() || design.cta.trim()
  );

  const toPct = (x: number, y: number, w: number, h: number): CanvasOverlayRect => ({
    left: Math.max(0.5, Math.min(96, (x / W) * 100)),
    top: Math.max(0.5, Math.min(96, (y / H) * 100)),
    width: Math.max(8, Math.min(98, (w / W) * 100)),
    height: Math.max(4, Math.min(92, (h / H) * 100)),
  });

  // 1. Brand zone
  let brand: CanvasOverlayRect | null = null;
  if (showBrand) {
    const bw = Math.min(W * 0.56, Math.max(240 * s, brandLabel.length * 20 * s + 44 * s));
    const bh = 54 * s;
    if (design.templateId === "marche_drop") {
      const by = (isStory ? 108 : 66) * s - 38 * s;
      brand = toPct(W / 2 - bw / 2, by, bw, bh);
    } else if (design.templateId === "lookbook_split" || design.templateId === "bento") {
      brand = toPct(40 * s, 34 * s, bw, bh);
    } else if (design.templateId === "tambour_2027" || design.templateId === "polaroid_atelier") {
      brand = toPct(44 * s, 34 * s, bw, bh);
    } else {
      const by = (isStory ? 102 : 68) * s - 38 * s;
      brand = toPct(44 * s, by, bw, bh);
    }
  }

  // 2. Badge zone
  let badge: CanvasOverlayRect | null = null;
  if (hasBadge) {
    const bw = Math.min(W * 0.44, Math.max(165 * s, design.badge.trim().length * 16 * s + 54 * s));
    const bh = 58 * s;
    const defaultX = design.templateId === "marche_drop" || design.templateId === "tiktok_reel" || design.templateId === "bento"
      ? W - 270 * s
      : W - 280 * s;
    const defaultY = design.templateId === "marche_drop"
      ? Math.round((isStory ? 175 : 108) * s) + 24 * s
      : design.templateId === "glass" || design.templateId === "editorial" || design.templateId === "tiktok_reel"
      ? (isStory ? 62 : 34) * s
      : 36 * s;
    const bx = Math.max(20 * s, Math.min(W - bw - 20 * s, defaultX + design.badgeOffsetX * W));
    const by = Math.max(20 * s, Math.min(H - bh - 20 * s, defaultY + design.badgeOffsetY * H));
    badge = toPct(bx - 6 * s, by - 4 * s, bw + 12 * s, bh + 8 * s);
  }

  // 3. Text block / Card zone
  let textblock: CanvasOverlayRect | null = null;
  if (hasAnyText) {
    const dx = design.textOffsetX * W;
    const dy = design.textOffsetY * H;
    if (design.templateId === "glass") {
      const cardPad = Math.round(52 * s);
      const cardW = W - cardPad * 2;
      const cardH = Math.round((isStory ? 390 : isBanner ? 245 : 330) * s);
      const cardX = cardPad + dx;
      const cardY = H - cardH - Math.round((isStory ? 116 : 52) * s) + dy;
      textblock = toPct(cardX, cardY, cardW, cardH);
    } else if (design.templateId === "bento") {
      const pad = Math.round(44 * s);
      const gap = Math.round(18 * s);
      const innerW = W - pad * 2;
      const topY = showBrand ? Math.round(112 * s) : pad;
      const availH = H - topY - pad;
      const topRowH = Math.round(availH * 0.56);
      const botRowH = availH - topRowH - gap;
      const wBotPhoto = Math.round((innerW - gap) * 0.36);
      const wCard = innerW - gap - wBotPhoto;
      const botY = topY + topRowH + gap;
      textblock = toPct(pad + wBotPhoto + gap, botY, wCard, botRowH);
    } else if (design.templateId === "editorial") {
      const cardH = Math.round((isStory ? 420 : isBanner ? 240 : 350) * s);
      textblock = toPct(44 * s + dx, H - cardH - 28 * s + dy, W - 88 * s, cardH);
    } else if (design.templateId === "tiktok_reel") {
      const topY = H * (isStory ? 0.58 : 0.54) + dy;
      textblock = toPct(54 * s + dx, topY, W - 108 * s, H - topY - 40 * s);
    } else {
      const blockH = Math.round((isStory ? 390 : isBanner ? 210 : 300) * s);
      textblock = toPct(48 * s + dx, H - blockH - 24 * s + dy, W - 96 * s, blockH);
    }
  }

  return { brand, badge, textblock };
}

export function getFormatDims(format: CreatorFormat): { w: number; h: number } {
  const found = CREATOR_FORMATS.find((f) => f.id === format);
  return found ? { w: found.w, h: found.h } : { w: 1080, h: 1350 };
}

export function getTemplateSlotCount(templateId: CreatorTemplateId): number {
  return CREATOR_TEMPLATES_2027.find((t) => t.id === templateId)?.slots ?? 1;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rBot: number) {
  const archR = Math.min(w / 2, h * 0.42);
  ctx.beginPath();
  ctx.moveTo(x, y + archR);
  ctx.arc(x + w / 2, y + archR, archR, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h - rBot);
  ctx.arcTo(x + w, y + h, x + w - rBot, y + h, rBot);
  ctx.lineTo(x + rBot, y + h);
  ctx.arcTo(x, y + h, x, y + h - rBot, rBot);
  ctx.closePath();
}

function getFontStack(style: CreatorFontStyle, role: "title" | "body" | "kicker"): string {
  if (role === "kicker" || role === "body") return '"Plus Jakarta Sans", Poppins, sans-serif';
  if (style === "editorial") return "Fraunces, Lora, Georgia, serif";
  if (style === "manuscrit") return "Caveat, cursive";
  return '"Plus Jakarta Sans", Poppins, sans-serif';
}

function buildPhotoFilter(design: CreatorDesignState): { css: string; tint?: string } {
  const preset = CREATOR_FILTERS.find((f) => f.id === design.filterId) || CREATOR_FILTERS[0];
  const bright = Math.round((preset.brightness * design.brightness) / 100);
  const sepia = Math.max(0, Math.min(45, preset.sepia + Math.max(0, design.warmth * 0.7)));
  const hue = design.warmth < 0 ? Math.round(design.warmth * 0.6) : 0;
  const parts = [
    `brightness(${bright}%)`,
    `contrast(${preset.contrast}%)`,
    `saturate(${preset.saturation}%)`,
  ];
  if (sepia > 0) parts.push(`sepia(${Math.round(sepia)}%)`);
  if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`);
  return { css: parts.join(" "), tint: preset.tint };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const clean = (text || "").trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  design: CreatorDesignState,
  slotIndex: number,
  extraZoom = 1,
  useArch = false,
  options?: { isBlankPage?: boolean; isExport?: boolean }
) {
  const pal = STUDIO_PALETTES[design.palette] || STUDIO_PALETTES.creme;
  ctx.save();
  if (useArch) {
    archPath(ctx, x, y, w, h, radius);
  } else {
    roundRect(ctx, x, y, w, h, radius);
  }
  ctx.clip();

  if (img && img.naturalWidth > 0) {
    const { css, tint } = buildPhotoFilter(design);
    ctx.filter = css;
    const zoom = (slotIndex === 0 ? design.photoZoom : 1.01) * extraZoom;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const ox = slotIndex === 0 ? design.photoOffsetX * w : 0;
    const oy = slotIndex === 0 ? design.photoOffsetY * h : 0;
    ctx.drawImage(img, x + (w - dw) / 2 + ox, y + (h - dh) / 2 + oy, dw, dh);
    ctx.filter = "none";

    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, w, h);
    }
    if (design.warmth > 8) {
      ctx.fillStyle = `rgba(243, 214, 23, ${Math.min(0.09, (design.warmth - 6) / 240)})`;
      ctx.fillRect(x, y, w, h);
    }
  } else if (options?.isBlankPage) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x, y, w, h);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, pal.photos[slotIndex % 2]);
    grad.addColorStop(1, "#FFFFFF");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    if (!options?.isExport) {
      ctx.fillStyle = "rgba(58, 50, 52, 0.38)";
      ctx.textAlign = "center";
      ctx.font = `500 ${Math.round(Math.min(w, h) * 0.042)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(slotIndex === 0 ? "Ajoutez votre photo" : `Photo ${slotIndex + 1}`, x + w / 2, y + h / 2);
    }
  }

  ctx.restore();
}

function drawSubtleWatermark(
  ctx: CanvasRenderingContext2D,
  W: number,
  x: number,
  y: number,
  lightText: boolean,
  align: "left" | "center" = "left",
  brandText = "Nath Point Brod"
) {
  const label = brandText.trim();
  if (!label) return;
  const s = W / 1080;
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  if (lightText) {
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 10 * s;
  }
  ctx.font = `600 ${Math.round(32 * s)}px Fraunces, Georgia, serif`;
  ctx.fillStyle = lightText ? "#FFFDF8" : "#2D2527";
  ctx.fillText(label, x, y);
  ctx.restore();
}

function drawModernBadge(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  design: CreatorDesignState,
  defaultX: number,
  defaultY: number
) {
  const txt = design.badge.trim();
  if (!txt) return;
  const s = W / 1080;
  ctx.save();
  ctx.font = `600 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
  const tw = ctx.measureText(txt).width;
  const bw = Math.min(W * 0.42, tw + 44 * s);
  const bh = Math.round(50 * s);
  const bx = Math.max(24 * s, Math.min(W - bw - 24 * s, defaultX + design.badgeOffsetX * W));
  const by = Math.max(24 * s, Math.min(H - bh - 24 * s, defaultY + design.badgeOffsetY * H));

  ctx.shadowColor = "rgba(42, 30, 34, 0.12)";
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetY = 5 * s;
  roundRect(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = "rgba(255, 253, 248, 0.94)";
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.lineWidth = 1.5 * s;
  ctx.strokeStyle = "rgba(58, 50, 52, 0.12)";
  ctx.stroke();

  ctx.fillStyle = "#2D2527";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, bx + bw / 2, by + bh / 2 + 1 * s, bw - 20 * s);
  ctx.restore();
}

function drawRefinedCta(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: "left" | "center",
  isDarkSurface: boolean,
  s: number,
  maxW: number
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = `600 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
  const pillW = Math.min(maxW, ctx.measureText(clean).width + 52 * s);
  const pillH = Math.round(52 * s);
  const px = align === "center" ? x - pillW / 2 : x;

  roundRect(ctx, px, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = isDarkSurface ? "rgba(255, 253, 248, 0.94)" : "#2D2527";
  ctx.fill();

  ctx.fillStyle = isDarkSurface ? "#2D2527" : "#FFFDF8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, px + pillW / 2, y + pillH / 2 + 1 * s, pillW - 22 * s);
  ctx.restore();
}

export function drawCreatorDesignToCanvas(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  design: CreatorDesignState,
  images: Array<HTMLImageElement | null>,
  options?: {
    animProgress?: number;
    animTimeSec?: number;
    showSafeGuides?: boolean;
    selectedAccessoryId?: string | null;
    isExport?: boolean;
  }
) {
  const s = W / 1080;
  const pal = STUDIO_PALETTES[design.palette] || STUDIO_PALETTES.creme;
  const isDarkPal = design.palette === "bordeaux";
  const animP = options?.animProgress ?? 0;
  const animTimeSec = options?.animTimeSec ?? animP * 6;
  const animZoom = animP > 0 ? 1 + Math.sin(animP * Math.PI) * 0.035 : 1;
  const tAnim = computeTextAnimation(
    design.textAnim || "aucune",
    animP,
    design.title,
    design.subtitle,
    s
  );
  const textFade = tAnim.alpha;
  const subFade = tAnim.subAlpha;
  const animY = tAnim.offsetY;
  const animScale = tAnim.scale;

  const titleFont = getFontStack(design.fontStyle, "title");
  const bodyFont = getFontStack(design.fontStyle, "body");
  const kickerFont = getFontStack(design.fontStyle, "kicker");
  const isBanner = design.format === "banniere";
  const isStory = design.format === "story";
  const tScale = design.textScale * (isBanner ? 0.8 : 1);
  const dx = design.textOffsetX * W;
  const dy = design.textOffsetY * H + animY;

  const customColor =
    design.textColor && design.textColor !== "auto" ? design.textColor : null;
  const isLightCustomColor =
    customColor === "#FFFFFF" || customColor === "#FDF3C7" || customColor === "#F8BBD0";
  const ink = customColor || (isDarkPal ? "#FFFDF8" : "#2D2527");
  const mutedInk = customColor
    ? customColor
    : isDarkPal
    ? "rgba(255, 253, 248, 0.8)"
    : "#6B5F63";
  const accentLine =
    design.palette === "jaune"
      ? "#E5C11B"
      : design.palette === "rose"
      ? "#E49AB0"
      : isDarkPal
      ? "#F3D617"
      : "#C8A79A";

  const brandLabel = (design.brandText ?? "Nath Point Brod").trim();
  const showBrand = Boolean(design.showLogo && brandLabel);
  const hasAnyText = Boolean(
    design.kicker.trim() || design.title.trim() || design.subtitle.trim() || design.cta.trim()
  );
  const hasAnyPhoto = images.some((im) => Boolean(im && im.naturalWidth > 0));
  const isBlankPage =
    !hasAnyPhoto &&
    !showBrand &&
    !hasAnyText &&
    !design.badge.trim() &&
    (design.accessories?.length || 0) === 0;
  const photoOpts = { isBlankPage, isExport: Boolean(options?.isExport) };

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = isBlankPage ? "#FFFFFF" : pal.bandeau;
  ctx.fillRect(0, 0, W, H);

  if (isBlankPage) {
    ctx.restore();
    return;
  }

  // =========================================================================
  // 1. VERRE DOUX 2027 (Frosted luminous floating card over full-bleed photo)
  // =========================================================================
  if (design.templateId === "glass") {
    drawCoverPhoto(ctx, images[0], 0, 0, W, H, 0, design, 0, animZoom, false, photoOpts);

    if (hasAnyText) {
      const cardPad = Math.round(52 * s);
      const cardW = W - cardPad * 2;
      const cardH = Math.round((isStory ? 390 : isBanner ? 245 : 330) * s);
      const cardX = cardPad + dx;
      const cardY = H - cardH - Math.round((isStory ? 116 : 52) * s) + dy;

      ctx.save();
      ctx.globalAlpha = textFade;
      if (animScale !== 1) {
        const cxCard = cardX + cardW / 2;
        const cyCard = cardY + cardH / 2;
        ctx.translate(cxCard, cyCard);
        ctx.scale(animScale, animScale);
        ctx.translate(-cxCard, -cyCard);
      }
      const glassNoBg = Boolean(design.hideCardBg);
      if (!glassNoBg) {
        ctx.shadowColor = "rgba(38, 28, 32, 0.14)";
        ctx.shadowBlur = 36 * s;
        ctx.shadowOffsetY = 12 * s;
        roundRect(ctx, cardX, cardY, cardW, cardH, 34 * s);
        ctx.fillStyle = isDarkPal
          ? "rgba(109, 7, 26, 0.82)"
          : design.palette === "rose"
          ? "rgba(255, 244, 248, 0.88)"
          : design.palette === "jaune"
          ? "rgba(254, 249, 224, 0.90)"
          : "rgba(255, 253, 249, 0.88)";
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.lineWidth = 1.5 * s;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.stroke();
      } else {
        // Direct text over photo: crisp shadow for instant legibility
        ctx.shadowColor =
          customColor && !isLightCustomColor
            ? "rgba(255, 253, 248, 0.82)"
            : "rgba(20, 14, 16, 0.62)";
        ctx.shadowBlur = 14 * s;
        ctx.shadowOffsetY = 2 * s;
      }

      const glassInk = glassNoBg ? customColor || "#FFFDF8" : ink;
      const glassMuted = glassNoBg
        ? customColor || "rgba(255, 253, 248, 0.92)"
        : mutedInk;
      const glassKicker = glassNoBg
        ? customColor || "#FDF3C7"
        : customColor || (isDarkPal ? "#F3D617" : "#8A6D74");

      const innerPad = 46 * s;
      const textMaxW = cardW - innerPad * 2;
      const tx = design.align === "center" ? cardX + cardW / 2 : cardX + innerPad;
      let ty = cardY + Math.round(58 * s);
      ctx.textAlign = design.align;

      if (design.kicker.trim()) {
        ctx.font = `600 ${Math.round(19 * s * tScale)}px ${kickerFont}`;
        ctx.fillStyle = glassKicker;
        ctx.fillText(design.kicker.trim().toUpperCase(), tx, ty, textMaxW);
        ty += 48 * s * tScale;
      }

      if (tAnim.titleText.trim()) {
        const headSize = Math.round((design.fontStyle === "manuscrit" ? 72 : 54) * s * tScale);
        ctx.font = `600 ${headSize}px ${titleFont}`;
        ctx.fillStyle = glassInk;
        const lines = wrapTextLines(ctx, tAnim.titleText, textMaxW, 2);
        lines.forEach((line, i) => ctx.fillText(line, tx, ty + i * (headSize * 1.12), textMaxW));
        ty += lines.length * (headSize * 1.12) + 12 * s;
      }

      if (tAnim.subtitleText.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        const subSize = Math.round(24 * s * tScale);
        ctx.font = `400 ${subSize}px ${bodyFont}`;
        ctx.fillStyle = glassMuted;
        const subLines = wrapTextLines(ctx, tAnim.subtitleText, textMaxW, 2);
        subLines.forEach((line, i) => ctx.fillText(line, tx, ty + i * (subSize * 1.34), textMaxW));
        ty += subLines.length * (subSize * 1.34) + 18 * s;
        ctx.restore();
      }

      if (design.cta.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        ctx.shadowColor = "transparent";
        drawRefinedCta(
          ctx,
          design.cta,
          tx,
          Math.min(ty, cardY + cardH - 72 * s),
          design.align,
          isDarkPal || glassNoBg,
          s,
          textMaxW
        );
        ctx.restore();
      }
      ctx.restore();
    }

    if (showBrand) {
      drawSubtleWatermark(ctx, W, 56 * s, (isStory ? 102 : 68) * s, true, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 280 * s, (isStory ? 62 : 34) * s);
  }

  // =========================================================================
  // 2. MAGAZINE 2027 — Full-bleed luminous photography + whisper scrim
  // =========================================================================
  else if (design.templateId === "editorial") {
    drawCoverPhoto(ctx, images[0], 0, 0, W, H, 0, design, 0, animZoom);

    if (hasAnyText) {
      if (!design.hideCardBg) {
        const scrimTop = H * (isStory ? 0.52 : 0.48);
        const botGrad = ctx.createLinearGradient(0, scrimTop, 0, H);
        botGrad.addColorStop(0, "rgba(28, 22, 24, 0)");
        botGrad.addColorStop(0.55, "rgba(28, 22, 24, 0.46)");
        botGrad.addColorStop(1, "rgba(22, 18, 20, 0.78)");
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, scrimTop, W, H - scrimTop);
      }

      const padX = Math.round(70 * s);
      const textMaxW = W - padX * 2;
      const anchorX = (design.align === "center" ? W / 2 : padX) + dx;
      let baseY = H - Math.round((isStory ? 375 : isBanner ? 225 : 315) * s) + dy;

      ctx.save();
      ctx.globalAlpha = textFade;
      if (design.hideCardBg) {
        ctx.shadowColor =
          customColor && !isLightCustomColor
            ? "rgba(255, 253, 248, 0.82)"
            : "rgba(20, 14, 16, 0.62)";
        ctx.shadowBlur = 14 * s;
        ctx.shadowOffsetY = 2 * s;
      }
      if (animScale !== 1) {
        ctx.translate(W / 2, baseY + 80 * s);
        ctx.scale(animScale, animScale);
        ctx.translate(-W / 2, -(baseY + 80 * s));
      }
      ctx.textAlign = design.align;

      if (!design.hideCardBg) {
        const ruleW = 64 * s;
        const ruleX = design.align === "center" ? anchorX - ruleW / 2 : anchorX;
        ctx.fillStyle = customColor || "#FDF3C7";
        roundRect(ctx, ruleX, baseY - 26 * s, ruleW, 4 * s, 2 * s);
        ctx.fill();
      }

      if (design.kicker.trim()) {
        ctx.font = `600 ${Math.round(20 * s * tScale)}px ${kickerFont}`;
        ctx.fillStyle = customColor || "rgba(255, 253, 248, 0.9)";
        ctx.fillText(design.kicker.trim().toUpperCase(), anchorX, baseY + 12 * s, textMaxW);
        baseY += 54 * s * tScale;
      }

      if (tAnim.titleText.trim()) {
        const headSize = Math.round((design.fontStyle === "manuscrit" ? 82 : 64) * s * tScale);
        ctx.font = `600 ${headSize}px ${titleFont}`;
        ctx.fillStyle = customColor || "#FFFDF8";
        const lines = wrapTextLines(ctx, tAnim.titleText, textMaxW, 3);
        lines.forEach((line, i) => ctx.fillText(line, anchorX, baseY + i * (headSize * 1.12), textMaxW));
        baseY += lines.length * (headSize * 1.12) + 14 * s;
      }

      if (tAnim.subtitleText.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        const subSize = Math.round(26 * s * tScale);
        ctx.font = `400 ${subSize}px ${bodyFont}`;
        ctx.fillStyle = customColor || "rgba(255, 253, 248, 0.92)";
        const subLines = wrapTextLines(ctx, tAnim.subtitleText, textMaxW, 2);
        subLines.forEach((line, i) => ctx.fillText(line, anchorX, baseY + i * (subSize * 1.36), textMaxW));
        baseY += subLines.length * (subSize * 1.36) + 22 * s;
        ctx.restore();
      }

      if (design.cta.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        ctx.shadowColor = "transparent";
        drawRefinedCta(ctx, design.cta, anchorX, baseY, design.align, true, s, textMaxW);
        ctx.restore();
      }
      ctx.restore();
    }

    if (showBrand) {
      drawSubtleWatermark(ctx, W, 64 * s, (isStory ? 104 : 72) * s, true, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 280 * s, (isStory ? 64 : 36) * s);
  }

  // =========================================================================
  // 3. GALERIE ARCHE 2027 (Boutique arch window on luminous pastel canvas)
  // =========================================================================
  else if (design.templateId === "marche_drop") {
    ctx.fillStyle = pal.bandeau;
    ctx.fillRect(0, 0, W, H);

    const padX = Math.round(92 * s);
    const topSpace = Math.round((isStory ? 175 : 108) * s);
    const botSpace = Math.round((isStory ? 410 : 300) * s);
    const photoW = W - padX * 2;
    const photoH = Math.max(240 * s, H - topSpace - botSpace);

    // Subtle soft frame shadow
    ctx.save();
    ctx.shadowColor = "rgba(58, 42, 46, 0.11)";
    ctx.shadowBlur = 34 * s;
    ctx.shadowOffsetY = 14 * s;
    archPath(ctx, padX, topSpace, photoW, photoH, 24 * s);
    ctx.fillStyle = "#FFFDF8";
    ctx.fill();
    ctx.restore();

    drawCoverPhoto(ctx, images[0], padX, topSpace, photoW, photoH, 24 * s, design, 0, animZoom, true);

    // Crisp hairline arch border
    ctx.strokeStyle = isDarkPal ? "rgba(255,253,248,0.28)" : "rgba(58,50,52,0.1)";
    ctx.lineWidth = 2 * s;
    archPath(ctx, padX, topSpace, photoW, photoH, 24 * s);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = textFade;
    const maxW = W - 120 * s;
    const anchorX = (design.align === "center" ? W / 2 : 76 * s) + dx;
    let ty = topSpace + photoH + Math.round(74 * s) + dy;
    if (animScale !== 1) {
      ctx.translate(W / 2, ty + 48 * s);
      ctx.scale(animScale, animScale);
      ctx.translate(-W / 2, -(ty + 48 * s));
    }
    ctx.textAlign = design.align;

    if (design.kicker.trim()) {
      ctx.font = `600 ${Math.round(19 * s * tScale)}px ${kickerFont}`;
      ctx.fillStyle = isDarkPal ? "#F3D617" : "#8A767B";
      ctx.fillText(design.kicker.trim().toUpperCase(), anchorX, ty, maxW);
      ty += 48 * s * tScale;
    }

    if (tAnim.titleText.trim()) {
      const headSize = Math.round((design.fontStyle === "manuscrit" ? 72 : 54) * s * tScale);
      ctx.font = `600 ${headSize}px ${titleFont}`;
      ctx.fillStyle = ink;
      const lines = wrapTextLines(ctx, tAnim.titleText, maxW, 2);
      lines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (headSize * 1.12), maxW));
      ty += lines.length * (headSize * 1.12) + 12 * s;
    }

    if (tAnim.subtitleText.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      const subSize = Math.round(24 * s * tScale);
      ctx.font = `400 ${subSize}px ${bodyFont}`;
      ctx.fillStyle = mutedInk;
      const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
      subLines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (subSize * 1.35), maxW));
      ty += subLines.length * (subSize * 1.35) + 18 * s;
      ctx.restore();
    }

    if (design.cta.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      drawRefinedCta(ctx, design.cta, anchorX, ty, design.align, isDarkPal, s, maxW);
      ctx.restore();
    }
    ctx.restore();

    if (showBrand) {
      drawSubtleWatermark(ctx, W, W / 2, (isStory ? 108 : 66) * s, isDarkPal, "center", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 270 * s, topSpace + 24 * s);
  }

  // =========================================================================
  // 4. MINIMALISTE INSTA / REEL 2027 (Pure photo + airy modern bubbles)
  // =========================================================================
  else if (design.templateId === "tiktok_reel") {
    drawCoverPhoto(ctx, images[0], 0, 0, W, H, 0, design, 0, animZoom);

    ctx.save();
    ctx.globalAlpha = textFade;
    const anchorX = (design.align === "center" ? W / 2 : 76 * s) + dx;
    let curY = H * (isStory ? 0.62 : 0.58) + dy;
    if (animScale !== 1) {
      ctx.translate(W / 2, curY + 70 * s);
      ctx.scale(animScale, animScale);
      ctx.translate(-W / 2, -(curY + 70 * s));
    }
    const maxW = W - 140 * s;

    const reelNoBg = Boolean(design.hideCardBg);
    const reelShadowColor =
      customColor && !isLightCustomColor
        ? "rgba(255, 253, 248, 0.84)"
        : "rgba(20, 14, 16, 0.62)";

    if (design.kicker.trim()) {
      const kTxt = design.kicker.trim().toUpperCase();
      ctx.font = `600 ${Math.round(19 * s * tScale)}px ${kickerFont}`;
      if (!reelNoBg) {
        const kw = Math.min(maxW, ctx.measureText(kTxt).width + 36 * s);
        const kh = 42 * s;
        const kx = design.align === "center" ? anchorX - kw / 2 : anchorX;
        roundRect(ctx, kx, curY - 30 * s, kw, kh, kh / 2);
        ctx.fillStyle = "rgba(255, 253, 248, 0.9)";
        ctx.fill();
        ctx.fillStyle = customColor || "#2D2527";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(kTxt, kx + kw / 2, curY - 9 * s, kw - 16 * s);
      } else {
        ctx.save();
        ctx.shadowColor = reelShadowColor;
        ctx.shadowBlur = 12 * s;
        ctx.fillStyle = customColor || "#FDF3C7";
        ctx.textAlign = design.align;
        ctx.textBaseline = "middle";
        ctx.fillText(kTxt, anchorX, curY - 9 * s, maxW);
        ctx.restore();
      }
      curY += 38 * s;
    }

    if (tAnim.titleText.trim()) {
      const headSize = Math.round((design.fontStyle === "manuscrit" ? 72 : 52) * s * tScale);
      ctx.font = `600 ${headSize}px ${titleFont}`;
      const lines = wrapTextLines(ctx, tAnim.titleText, maxW - 40 * s, 3);
      const boxH = headSize * 1.32;
      lines.forEach((line, i) => {
        const ly = curY + i * (boxH + 8 * s);
        if (!reelNoBg) {
          const lw = Math.min(maxW, ctx.measureText(line).width + 48 * s);
          const lx = design.align === "center" ? anchorX - lw / 2 : anchorX;
          roundRect(ctx, lx, ly, lw, boxH, 22 * s);
          ctx.fillStyle = i === 0 ? "rgba(255, 253, 248, 0.94)" : pal.bandeau;
          ctx.fill();
          ctx.fillStyle = customColor || (i === 0 ? "#2D2527" : ink);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(line, lx + lw / 2, ly + boxH / 2 + 1 * s, lw - 24 * s);
        } else {
          ctx.save();
          ctx.shadowColor = reelShadowColor;
          ctx.shadowBlur = 14 * s;
          ctx.shadowOffsetY = 2 * s;
          ctx.fillStyle = customColor || "#FFFDF8";
          ctx.textAlign = design.align;
          ctx.textBaseline = "middle";
          ctx.fillText(line, anchorX, ly + boxH / 2 + 1 * s, maxW);
          ctx.restore();
        }
      });
      curY += lines.length * (boxH + 8 * s) + 20 * s;
    }

    if (tAnim.subtitleText.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      ctx.font = `500 ${Math.round(25 * s * tScale)}px ${bodyFont}`;
      ctx.fillStyle = customColor || "#FFFDF8";
      ctx.textAlign = design.align;
      ctx.textBaseline = "alphabetic";
      ctx.shadowColor = reelShadowColor;
      ctx.shadowBlur = 12 * s;
      const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
      subLines.forEach((line, i) => ctx.fillText(line, anchorX, curY + i * 35 * s * tScale, maxW));
      ctx.shadowColor = "transparent";
      ctx.restore();
    }
    ctx.restore();

    if (showBrand) {
      drawSubtleWatermark(ctx, W, 56 * s, (isStory ? 104 : 68) * s, true, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 270 * s, (isStory ? 64 : 34) * s);
  }

  // =========================================================================
  // 5. LOOKBOOK DUO — Airy 2-photo modern magazine layout
  // =========================================================================
  else if (design.templateId === "lookbook_split") {
    ctx.fillStyle = pal.bandeau;
    ctx.fillRect(0, 0, W, H);

    const pad = Math.round(50 * s);
    const gap = Math.round(22 * s);
    const topSpace = showBrand ? Math.round(118 * s) : pad;
    const textAreaH = Math.round((isStory ? 420 : isBanner ? 200 : 300) * s);
    const photoH = H - topSpace - textAreaH - pad;
    const w1 = Math.round((W - pad * 2 - gap) * 0.57);
    const w2 = W - pad * 2 - gap - w1;

    drawCoverPhoto(ctx, images[0] || null, pad, topSpace, w1, photoH, 24 * s, design, 0, animZoom);
    drawCoverPhoto(
      ctx,
      images[1] || null,
      pad + w1 + gap,
      topSpace + Math.round(photoH * 0.08),
      w2,
      Math.round(photoH * 0.92),
      24 * s,
      design,
      1,
      animZoom
    );

    const textTop = topSpace + photoH + Math.round(32 * s);
    if (hasAnyText) {
      ctx.strokeStyle = isDarkPal ? "rgba(255,253,248,0.22)" : "rgba(58,50,52,0.12)";
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(pad, textTop - 10 * s);
      ctx.lineTo(W - pad, textTop - 10 * s);
      ctx.stroke();
    }

    ctx.save();
    ctx.globalAlpha = textFade;
    const maxW = W - pad * 2;
    const anchorX = (design.align === "center" ? W / 2 : pad) + dx;
    let ty = textTop + Math.round(34 * s) + dy;
    if (animScale !== 1) {
      ctx.translate(W / 2, ty + 48 * s);
      ctx.scale(animScale, animScale);
      ctx.translate(-W / 2, -(ty + 48 * s));
    }
    ctx.textAlign = design.align;

    if (design.kicker.trim()) {
      ctx.font = `600 ${Math.round(19 * s * tScale)}px ${kickerFont}`;
      ctx.fillStyle = mutedInk;
      ctx.fillText(design.kicker.trim().toUpperCase(), anchorX, ty, maxW);
      ty += 46 * s * tScale;
    }

    if (tAnim.titleText.trim()) {
      const headSize = Math.round((design.fontStyle === "manuscrit" ? 68 : 52) * s * tScale);
      ctx.font = `600 ${headSize}px ${titleFont}`;
      ctx.fillStyle = ink;
      const lines = wrapTextLines(ctx, tAnim.titleText, maxW, 2);
      lines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (headSize * 1.12), maxW));
      ty += lines.length * (headSize * 1.12) + 12 * s;
    }

    if (tAnim.subtitleText.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      const subSize = Math.round(24 * s * tScale);
      ctx.font = `400 ${subSize}px ${bodyFont}`;
      ctx.fillStyle = mutedInk;
      const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
      subLines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (subSize * 1.35), maxW));
      ty += subLines.length * (subSize * 1.35) + 16 * s;
      ctx.restore();
    }

    if (design.cta.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      drawRefinedCta(ctx, design.cta, anchorX, ty, design.align, isDarkPal, s, maxW);
      ctx.restore();
    }
    ctx.restore();

    if (showBrand) {
      drawSubtleWatermark(ctx, W, pad, 74 * s, isDarkPal, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 280 * s, 38 * s);
  }

  // =========================================================================
  // 6. GRILLE BENTO 2027 — Soft 3-photo mosaic + pastel editorial card
  // =========================================================================
  else if (design.templateId === "bento") {
    ctx.fillStyle = "#FFFDF9";
    ctx.fillRect(0, 0, W, H);

    const pad = Math.round(44 * s);
    const gap = Math.round(18 * s);
    const innerW = W - pad * 2;
    const topY = showBrand ? Math.round(112 * s) : pad;
    const availH = H - topY - pad;
    const topRowH = Math.round(availH * 0.56);
    const botRowH = availH - topRowH - gap;

    const wHero = Math.round((innerW - gap) * 0.62);
    const wSide = innerW - gap - wHero;

    drawCoverPhoto(ctx, images[0] || null, pad, topY, wHero, topRowH, 26 * s, design, 0, animZoom);
    drawCoverPhoto(
      ctx,
      images[1] || null,
      pad + wHero + gap,
      topY,
      wSide,
      topRowH,
      26 * s,
      design,
      1,
      animZoom
    );

    const wBotPhoto = Math.round((innerW - gap) * 0.36);
    const wCard = innerW - gap - wBotPhoto;
    const botY = topY + topRowH + gap;

    drawCoverPhoto(
      ctx,
      images[2] || null,
      pad,
      botY,
      wBotPhoto,
      botRowH,
      26 * s,
      design,
      2,
      animZoom
    );

    const cardX = pad + wBotPhoto + gap;
    if (!design.hideCardBg) {
      roundRect(ctx, cardX, botY, wCard, botRowH, 26 * s);
      ctx.fillStyle = pal.bandeau;
      ctx.fill();
    }

    ctx.save();
    ctx.globalAlpha = textFade;
    const cPad = 34 * s;
    const maxW = wCard - cPad * 2;
    const tx = (design.align === "center" ? cardX + wCard / 2 : cardX + cPad) + dx * 0.45;
    let ty = botY + 54 * s + dy * 0.45;
    if (animScale !== 1) {
      ctx.translate(cardX + wCard / 2, botY + botRowH / 2);
      ctx.scale(animScale, animScale);
      ctx.translate(-(cardX + wCard / 2), -(botY + botRowH / 2));
    }
    ctx.textAlign = design.align;

    if (design.kicker.trim()) {
      ctx.font = `600 ${Math.round(17 * s * tScale)}px ${kickerFont}`;
      ctx.fillStyle = mutedInk;
      ctx.fillText(design.kicker.trim().toUpperCase(), tx, ty, maxW);
      ty += 40 * s * tScale;
    }

    if (tAnim.titleText.trim()) {
      const headSize = Math.round((design.fontStyle === "manuscrit" ? 56 : 44) * s * tScale);
      ctx.font = `600 ${headSize}px ${titleFont}`;
      ctx.fillStyle = ink;
      const lines = wrapTextLines(ctx, tAnim.titleText, maxW, 3);
      lines.forEach((line, i) => ctx.fillText(line, tx, ty + i * (headSize * 1.14), maxW));
      ty += lines.length * (headSize * 1.14) + 12 * s;
    }

    if (tAnim.subtitleText.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      const subSize = Math.round(21 * s * tScale);
      ctx.font = `400 ${subSize}px ${bodyFont}`;
      ctx.fillStyle = mutedInk;
      const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
      subLines.forEach((line, i) => ctx.fillText(line, tx, ty + i * (subSize * 1.35), maxW));
      ctx.restore();
    }
    ctx.restore();

    if (showBrand) {
      drawSubtleWatermark(ctx, W, pad, 74 * s, false, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 270 * s, 36 * s);
  }

  // =========================================================================
  // 7. TAMBOUR DOUX 2027 — Minimalist beechwood hoop on sunlit pastel
  // =========================================================================
  else if (design.templateId === "tambour_2027") {
    ctx.fillStyle = pal.bandeau;
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H * (isBanner ? 0.46 : isStory ? 0.4 : 0.41);
    const R = Math.min(W * 0.34, H * (isBanner ? 0.32 : 0.25));

    ctx.save();
    ctx.shadowColor = "rgba(58, 42, 46, 0.14)";
    ctx.shadowBlur = 38 * s;
    ctx.shadowOffsetY = 16 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 14 * s, 0, Math.PI * 2);
    ctx.fillStyle = "#D8B387";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    drawCoverPhoto(ctx, images[0], cx - R, cy - R, R * 2, R * 2, 0, design, 0, animZoom);
    ctx.restore();

    ctx.lineWidth = 18 * s;
    ctx.strokeStyle = "#DDB88B";
    ctx.beginPath();
    ctx.arc(cx, cy, R + 9 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = "#BE9362";
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    roundRect(ctx, cx - 14 * s, cy - R - 42 * s, 28 * s, 28 * s, 6 * s);
    ctx.fillStyle = "#CDA270";
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = textFade;
    const maxW = W - 120 * s;
    const anchorX = (design.align === "center" ? W / 2 : 76 * s) + dx;
    let ty = cy + R + Math.round((isStory ? 112 : 78) * s) + dy;
    if (animScale !== 1) {
      ctx.translate(W / 2, ty + 48 * s);
      ctx.scale(animScale, animScale);
      ctx.translate(-W / 2, -(ty + 48 * s));
    }
    ctx.textAlign = design.align;

    if (design.kicker.trim()) {
      ctx.font = `600 ${Math.round(19 * s * tScale)}px ${kickerFont}`;
      ctx.fillStyle = mutedInk;
      ctx.fillText(design.kicker.trim().toUpperCase(), anchorX, ty, maxW);
      ty += 48 * s * tScale;
    }

    if (tAnim.titleText.trim()) {
      const headSize = Math.round((design.fontStyle === "manuscrit" ? 74 : 56) * s * tScale);
      ctx.font = `600 ${headSize}px ${titleFont}`;
      ctx.fillStyle = ink;
      const lines = wrapTextLines(ctx, tAnim.titleText, maxW, 2);
      lines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (headSize * 1.12), maxW));
      ty += lines.length * (headSize * 1.12) + 12 * s;
    }

    if (tAnim.subtitleText.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      const subSize = Math.round(25 * s * tScale);
      ctx.font = `400 ${subSize}px ${bodyFont}`;
      ctx.fillStyle = mutedInk;
      const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
      subLines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (subSize * 1.35), maxW));
      ty += subLines.length * (subSize * 1.35) + 20 * s;
      ctx.restore();
    }

    if (design.cta.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade * subFade;
      drawRefinedCta(ctx, design.cta, anchorX, ty, design.align, isDarkPal, s, maxW);
      ctx.restore();
    }
    ctx.restore();

    if (showBrand) {
      drawSubtleWatermark(ctx, W, 56 * s, 72 * s, isDarkPal, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 280 * s, 38 * s);
  }

  // =========================================================================
  // 8. TIRAGE PAPIER (Tactile art print on warm pastel canvas)
  // =========================================================================
  else {
    ctx.fillStyle = pal.bandeau;
    ctx.fillRect(0, 0, W, H);

    const cardW = Math.round(Math.min(W * 0.74, H * 0.56));
    const cardH = Math.round(cardW * 1.15);
    const cx = W / 2;
    const cy = H * (isStory ? 0.41 : 0.42);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.028);
    ctx.shadowColor = "rgba(58, 42, 46, 0.14)";
    ctx.shadowBlur = 38 * s;
    ctx.shadowOffsetY = 16 * s;
    roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 12 * s);
    ctx.fillStyle = "#FFFDF8";
    ctx.fill();
    ctx.shadowColor = "transparent";

    const m = Math.round(28 * s);
    const photoW = cardW - m * 2;
    const photoH = cardH - m * 2 - Math.round(88 * s);
    drawCoverPhoto(ctx, images[0], -cardW / 2 + m, -cardH / 2 + m, photoW, photoH, 6 * s, design, 0, animZoom);

    if (design.kicker.trim()) {
      ctx.fillStyle = "#4A3E42";
      ctx.font = `600 ${Math.round(42 * s)}px Caveat, cursive`;
      ctx.textAlign = "center";
      ctx.fillText(design.kicker.trim(), 0, cardH / 2 - 32 * s, photoW);
    }
    ctx.restore();

    if (design.title.trim() || design.subtitle.trim() || design.cta.trim()) {
      ctx.save();
      ctx.globalAlpha = textFade;
      const maxW = W - 120 * s;
      const anchorX = (design.align === "center" ? W / 2 : 76 * s) + dx;
      let ty = cy + cardH / 2 + Math.round((isStory ? 96 : 64) * s) + dy;
      if (animScale !== 1) {
        ctx.translate(W / 2, ty + 48 * s);
        ctx.scale(animScale, animScale);
        ctx.translate(-W / 2, -(ty + 48 * s));
      }
      ctx.textAlign = design.align;

      // Subtle accent bar
      const rw = 52 * s;
      ctx.fillStyle = accentLine;
      roundRect(ctx, design.align === "center" ? anchorX - rw / 2 : anchorX, ty - 38 * s, rw, 4 * s, 2 * s);
      ctx.fill();

      if (tAnim.titleText.trim()) {
        const headSize = Math.round((design.fontStyle === "manuscrit" ? 74 : 54) * s * tScale);
        ctx.font = `600 ${headSize}px ${titleFont}`;
        ctx.fillStyle = ink;
        const lines = wrapTextLines(ctx, tAnim.titleText, maxW, 2);
        lines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (headSize * 1.12), maxW));
        ty += lines.length * (headSize * 1.12) + 12 * s;
      }

      if (tAnim.subtitleText.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        const subSize = Math.round(24 * s * tScale);
        ctx.font = `400 ${subSize}px ${bodyFont}`;
        ctx.fillStyle = mutedInk;
        const subLines = wrapTextLines(ctx, tAnim.subtitleText, maxW, 2);
        subLines.forEach((line, i) => ctx.fillText(line, anchorX, ty + i * (subSize * 1.35), maxW));
        ty += subLines.length * (subSize * 1.35) + 18 * s;
        ctx.restore();
      }

      if (design.cta.trim()) {
        ctx.save();
        ctx.globalAlpha = textFade * subFade;
        drawRefinedCta(ctx, design.cta, anchorX, ty, design.align, isDarkPal, s, maxW);
        ctx.restore();
      }
      ctx.restore();
    }

    if (showBrand) {
      drawSubtleWatermark(ctx, W, 56 * s, 72 * s, isDarkPal, "left", brandLabel);
    }
    drawModernBadge(ctx, W, H, design, W - 280 * s, 38 * s);
  }

  // Soft golden light sweep when "Éclat doré" text animation is active
  if (tAnim.shimmerPhase >= 0) {
    const sx = (tAnim.shimmerPhase * 1.6 - 0.3) * W;
    const sheen = ctx.createLinearGradient(sx - 180 * s, 0, sx + 180 * s, H * 0.45);
    sheen.addColorStop(0, "rgba(255, 250, 232, 0)");
    sheen.addColorStop(0.5, "rgba(255, 246, 206, 0.24)");
    sheen.addColorStop(1, "rgba(255, 250, 232, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
  }

  // Boutique Accessories & Stickers (draggable + optionally animated)
  drawCreatorAccessories(
    ctx,
    W,
    H,
    design.accessories || [],
    animP > 0 ? animTimeSec : 0,
    options?.selectedAccessoryId
  );

  ctx.restore();
}

function loadImg(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportCreatorPng(design: CreatorDesignState): Promise<string> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const { w, h } = getFormatDims(design.format);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible.");

  const imgs = await Promise.all(design.photos.slice(0, 3).map(loadImg));
  drawCreatorDesignToCanvas(ctx, w, h, design, imgs, { animProgress: 0, showSafeGuides: false, isExport: true });
  return canvas.toDataURL("image/png");
}

function pickVideoMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("La création vidéo n'est pas prise en charge sur ce navigateur.");
  }
  const list = [
    { mimeType: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const item of list) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) return item;
  }
  return { mimeType: "", ext: "webm" };
}

export async function exportCreatorVideoWithMusic(
  design: CreatorDesignState,
  customAudio: CustomAudioSource | null,
  onProgress?: (pct: number) => void
): Promise<{ url: string; ext: string; durationSec: number; trackLabel: string }> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const dims = getFormatDims(design.format);
  const scale = Math.min(1, 840 / Math.max(dims.w, dims.h));
  const W = Math.max(360, Math.round((dims.w * scale) / 2) * 2);
  const H = Math.max(360, Math.round((dims.h * scale) / 2) * 2);

  const imgs = await Promise.all(design.photos.slice(0, 3).map(loadImg));
  const durationSec = 6;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas vidéo indisponible.");

  const { mimeType, ext } = pickVideoMime();
  const videoStream = canvas.captureStream(25);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));

  let audioCtx: AudioContext | null = null;
  let trackLabel = MUSIC_MOOD_LABELS[design.musicMood] || "Sans musique";

  if ((customAudio || design.musicMood !== "aucune") && typeof AudioContext !== "undefined") {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const dest = audioCtx.createMediaStreamDestination();
      const { attachRealMusicToStream } = await import("./studioVideoMusic");
      trackLabel = await attachRealMusicToStream(audioCtx, dest, {
        mood: design.musicMood,
        customAudio,
        durationSec,
      });
      dest.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
    } catch {
      audioCtx = null;
    }
  }

  const chunks: Blob[] = [];
  const recorder = mimeType
    ? new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 2_600_000,
        audioBitsPerSecond: 128_000,
      })
    : new MediaRecorder(combinedStream);

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Erreur pendant la création vidéo."));
  });

  drawCreatorDesignToCanvas(ctx, W, H, design, imgs, {
    animProgress: 0.01,
    animTimeSec: 0.05,
    showSafeGuides: false,
  });
  recorder.start(300);
  const start = performance.now();
  let lastDraw = 0;

  await new Promise<void>((resolve) => {
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      if (now - lastDraw >= 38 || elapsed >= durationSec) {
        lastDraw = now;
        const p = Math.min(1, elapsed / durationSec);
        drawCreatorDesignToCanvas(ctx, W, H, design, imgs, {
          animProgress: Math.max(0.01, p),
          animTimeSec: Math.max(0.05, elapsed),
          showSafeGuides: false,
        });
        onProgress?.(Math.min(99, Math.round(p * 100)));
      }
      if (elapsed >= durationSec) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  const blob = await done;
  if (audioCtx) {
    try {
      await audioCtx.close();
    } catch {
      // ignore
    }
  }
  onProgress?.(100);

  return {
    url: URL.createObjectURL(blob),
    ext,
    durationSec,
    trackLabel,
  };
}
