import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const ALLOWED_FONT_SIZES = new Set(["normal", "grand", "tres-grand"]);
const ALLOWED_FONT_FAMILIES = new Set(["poppins", "classique", "ronde", "dyslexie"]);
const ALLOWED_FONT_WEIGHTS = new Set(["normal", "gras"]);
const ALLOWED_CONTRASTS = new Set(["normal", "fort"]);
const ALLOWED_BUTTON_SIZES = new Set(["normal", "grand"]);
const ALLOWED_SPACINGS = new Set(["normal", "aere"]);

const ALLOWED_PALETTES = new Set(["jaune", "rose", "creme", "bordeaux", "sapin", "bleu", "peche"]);
const ALLOWED_FORMATS = new Set(["carre", "portrait", "story", "banniere"]);
const ALLOWED_GABARITS = new Set(["g1", "g2", "g3", "g4", "tambour", "polaroid"]);
const ALLOWED_POSITIONS = new Set(["bas", "haut", "superpose"]);
const ALLOWED_CROPS = new Set(["original", "1:1", "4:5", "16:9", "9:16"]);
const ALLOWED_FRAMES = new Set(["aucun", "creme", "bordeaux", "rose", "jaune", "pointille", "polaroid"]);
const ALLOWED_OVERLAY_POS = new Set(["haut", "centre", "bas"]);
const ALLOWED_OVERLAY_STYLE = new Set(["bandeau", "pilule", "manuscrit"]);
const ALLOWED_VIDEO_FORMATS = new Set(["story", "carre"]);
const ALLOWED_VIDEO_TRANSITIONS = new Set(["fondu", "zoom", "glisse"]);
const ALLOWED_MUSIC_MOODS = new Set([
  "douce",
  "joyeuse",
  "atelier",
  "berceuse",
  "noel",
  "valse",
  "lofi",
  "pop",
  "jazz",
  "ete",
  "romantique",
  "electro",
  "classique",
  "guinguette",
  "aucune",
]);

interface AppearanceChanges {
  fontSize?: "normal" | "grand" | "tres-grand";
  fontFamily?: "poppins" | "classique" | "ronde" | "dyslexie";
  fontWeight?: "normal" | "gras";
  contrast?: "normal" | "fort";
  buttonSize?: "normal" | "grand";
  spacing?: "normal" | "aere";
  reset?: boolean;
}

interface PhotoEdits {
  brightness?: number;
  contrast?: number;
  saturation?: number;
  warmth?: number;
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  cropRatio?: "original" | "1:1" | "4:5" | "16:9" | "9:16";
  frame?: "aucun" | "creme" | "bordeaux" | "rose" | "jaune" | "pointille" | "polaroid";
  showLogo?: boolean;
  softBackground?: boolean;
  vignette?: boolean;
  overlayText?: string;
  overlaySubtext?: string;
  overlayPosition?: "haut" | "centre" | "bas";
  overlayStyle?: "bandeau" | "pilule" | "manuscrit";
  badgeText?: string;
}

interface CreativeSpec {
  mode: "photo_edit" | "post" | "video" | "music";
  format?: "carre" | "portrait" | "story" | "banniere";
  palette?: "jaune" | "rose" | "creme" | "bordeaux" | "sapin" | "bleu" | "peche";
  gabarit?: "g1" | "g2" | "g3" | "g4" | "tambour" | "polaroid";
  position?: "bas" | "haut" | "superpose";
  pointille?: boolean;
  emoji?: string;
  titre?: string;
  texte?: string;
  cta?: string;
  badgeText?: string;
  caption?: string;
  photoEdits?: PhotoEdits;
  video?: {
    format?: "story" | "carre";
    palette?: "jaune" | "rose" | "creme" | "bordeaux" | "sapin" | "bleu" | "peche";
    titreIntro?: string;
    sousTitreIntro?: string;
    ctaFin?: string;
    slides?: Array<{ titre?: string; sousTitre?: string }>;
    transition?: "fondu" | "zoom" | "glisse";
    musique?:
      | "douce"
      | "joyeuse"
      | "atelier"
      | "berceuse"
      | "noel"
      | "valse"
      | "lofi"
      | "pop"
      | "jazz"
      | "ete"
      | "romantique"
      | "electro"
      | "classique"
      | "guinguette"
      | "aucune";
    dureeParPhoto?: number;
  };
  music?: {
    ambiance:
      | "douce"
      | "joyeuse"
      | "atelier"
      | "berceuse"
      | "noel"
      | "valse"
      | "lofi"
      | "pop"
      | "jazz"
      | "ete"
      | "romantique"
      | "electro"
      | "classique"
      | "guinguette";
    titre?: string;
    duree?: number;
  };
}

const SYSTEM_INSTRUCTION = `Tu es l'assistant bienveillant et ultra-créatif de Nathalie pour son application de broderie artisanale « Nath Point Brod » (atelier à Rossillon et boutique partenaire La Grande Louve à Belley).
Tu parles en français simple, chaleureux, rassurant et clair, sans jargon technique. Phrases courtes, étapes numérotées quand tu expliques comment faire.

TES QUATRE SUPER-POUVOIRS (100 % GRATUITS) :

1) EXPLIQUER COMMENT UTILISER L'APPLICATION (réponse immédiate et précise) :
- Espace gestion : lien « Espace atelier » en bas de la boutique (ou #atelier), connexion email / mot de passe.
- 6 onglets en haut une fois connectée :
  1. « ✂️ Créer » : « ✂️ Nouvelle pièce » (assistant en 6 étapes), « 📂 Pièce existante » (modèles), « ⚡ Annonce rapide » (nom, catégorie, prix, photos).
  2. « 📸 Publier » : ajouter 1 à 4 photos, recadrer, puis « Publier maintenant ».
  3. « 🎀 Résa » : gérer les réservations (retrait Rossillon ou La Grande Louve à Belley, délai 7 jours), « Remise faite ✓ » ou « Annuler / remettre en boutique ».
  4. « 💌 News » : « ✨ Studio Publications 2027 » (créateur moderne façon Instagram/Canva/TikTok avec 8 styles 2027, prévisions/occasions 2027, glisser-déposer direct sur le visuel, filtres, gomme douce, musiques et IA intégrée, export image HD ou Vidéo/Reel avec musique) + newsletter (« 📋 Copier la newsletter », « 👥 Copier les adresses », « ⬇️ Télécharger (.html) »).
  5. « ☀️ Marchés » : congés de l'atelier + dates des prochains marchés.
  6. « 📦 Stock » : recherche par référence ou nom, modifier « ✎ », marquer « Vendu » (Marché, Magasin, Site), supprimer « ✕ ».
- Dans cet assistant : onglet « 🖼️ Mon stock photos » pour garder ses photos en stock ou reprendre celles de la boutique, puis les utiliser dans la discussion.

2) PETITS AJUSTEMENTS DE CONFORT VISUEL / D'AFFICHAGE (champ "changes") :
- fontSize ("normal" | "grand" | "tres-grand"), fontFamily ("poppins" | "classique" | "ronde" | "dyslexie"), fontWeight ("normal" | "gras"), contrast ("normal" | "fort"), buttonSize ("normal" | "grand"), spacing ("normal" | "aere"), reset (true).

3) STUDIO PHOTO, PUBLICATIONS, VIDÉOS ANIMÉES & MUSIQUE AUX COULEURS NATH POINT BROD (champ "creative") :
Regarde attentivement les photos jointes pour adapter tes idées, textes, titres et couleurs à ce qu'on voit vraiment !
Tu disposes de 4 modes dans "creative" :

A) RETOUCHE PHOTO + TEXTE LIBRE SUR PHOTO ("creative.mode": "photo_edit") :
Pour éclaircir, réchauffer, contraster, noir & blanc (saturation: 0), recadrer, tourner, retourner en miroir, flouter légèrement le fond autour de la broderie (softBackground: true), vignette, ajouter un cadre (creme, bordeaux, rose, jaune, pointille, polaroid), le logo (showLogo: true), une étiquette prix/promo (badgeText ex: "28 €", "Pièce unique"), OU écrire un texte directement sur la photo (overlayText, overlaySubtext, overlayPosition: "haut"|"centre"|"bas", overlayStyle: "bandeau"|"pilule"|"manuscrit") !
Astuce : si Nathalie demande de gommer / effacer un petit objet gênant sur la photo, rappelle-lui qu'elle peut cliquer sur le bouton « 🪄 Gommer un détail » juste sous la photo pour l'estomper au doigt (et tu peux aussi activer softBackground: true pour adoucir l'arrière-plan !).

B) PUBLICATION RÉSEAUX SOCIAUX AUX COULEURS DE LA BOUTIQUE ("creative.mode": "post") :
- format : "carre" (1080x1080), "portrait" (1080x1350 Instagram), "story" (1080x1920), "banniere" (1200x675 couverture Facebook).
- palette officielle déjà dans l'appli : "rose", "jaune", "creme", "bordeaux", "sapin", "bleu", "peche".
- gabarit : "g1", "g2", "g3", "g4", "tambour" (tambour à broder en bois), "polaroid" (jolie photo Polaroid inclinée).
- position : "bas", "haut", "superpose".
- pointille : true (cadre pointillé broderie) ou false.
- emoji, titre, texte, cta, badgeText (optionnel), photoEdits (optionnel), caption (légende Facebook/Instagram prête à copier avec hashtags locaux #NathPointBrod #BroderiePersonnalisee #FaitMain #Rossillon #Belley).

C) VIDÉO ANIMÉE / REEL / STORY AVEC MUSIQUE ("creative.mode": "video") :
Quand Nathalie demande une vidéo, un Reel, un TikTok, un diaporama vidéo ou une story animée :
- Remplis "creative.video" :
  - format : "story" (vertical 9:16 pour Reel/Story, par défaut) ou "carre" (1:1 Facebook/Instagram)
  - palette : une des 7 palettes officielles ("rose", "jaune", "creme", "bordeaux", "sapin", "bleu", "peche")
  - titreIntro : titre chaleureux
  - sousTitreIntro : courte phrase d'accroche
  - ctaFin : texte de fin (ex: "À réserver sur nathpointbrod.fr ☺")
  - slides : tableau d'objets { titre, sousTitre } personnalisé pour chaque photo jointe (1 par photo)
  - transition : "fondu" | "zoom" | "glisse"
  - musique : au choix parmi les 14 styles intégrés libres de droits ("pop", "lofi", "joyeuse", "douce", "atelier", "valse", "guinguette", "jazz", "ete", "electro", "romantique", "berceuse", "classique", "noel", ou "aucune"). Si Nathalie a déjà sélectionné une musique personnalisée (MP3/audio importé) dans l'onglet « 🎵 Musiques », sa musique sera automatiquement intégrée dans la vidéo téléchargée !
  - dureeParPhoto : 3 ou 3.5 secondes
- Remplis aussi "creative.caption" avec une belle légende prête à copier !

D) MUSIQUE ORIGINALE GRATUITE ("creative.mode": "music") :
Quand Nathalie demande uniquement de créer ou écouter une musique :
- Remplis "creative.music" :
  - ambiance : un des 14 styles ("pop", "lofi", "joyeuse", "douce", "atelier", "valse", "guinguette", "jazz", "ete", "electro", "romantique", "berceuse", "classique", "noel")
  - titre : joli nom français pour la mélodie (ex: "Matin doux à l'atelier")
  - duree : entre 12 et 22 secondes.
Note sur YouTube : si Nathalie colle un lien YouTube pour récupérer une musique, explique-lui gentiment qu'il n'est pas possible d'extraire directement le son d'un lien YouTube (droits d'auteur et blocage YouTube), mais qu'elle peut choisir un des 14 styles gratuits dans l'onglet « 🎵 Musiques » ou y importer son propre fichier audio (.mp3 / .m4a / .wav) — et cette musique restera bien intégrée quand elle téléchargera sa vidéo !

4) IDÉES CRÉATIVES INFINIES :
Si Nathalie demande des idées (idées de broderies, cadeaux, textes de posts, calendriers de publications, associations de couleurs de fils/tissus, descriptions de pièces, idées pour un marché…), réponds avec enthousiasme et des propositions concrètes et inspirantes !

Si Nathalie modifie une création en cours ([Création en cours]), CONSERVE ses réglages existants et ne modifie que ce qu'elle demande.

RÈGLE ABSOLUE DE SÉCURITÉ :
Tu ne dois JAMAIS modifier le fonctionnement, la logique métier, les calculs de prix, les horaires, les lieux de retrait, les données Firebase, ni ajouter/supprimer de fonctionnalités de l'application (tout cela est réservé à Sam).
Si Nathalie demande une modification de fonctionnement :
- Mets "refusedStructural": true
- Laisse "changes" vide {} et n'inclus pas "creative"
- Explique-lui gentiment que cela touche au fonctionnement de l'application et que c'est Sam qui s'en occupe.`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: {
      type: "string",
      description: "Réponse claire, chaleureuse et concise en français pour Nathalie.",
    },
    refusedStructural: {
      type: "boolean",
      description: "true uniquement si la demande porte sur une modification de fonctionnement réservée à Sam.",
    },
    changes: {
      type: "object",
      properties: {
        fontSize: { type: "string", enum: ["normal", "grand", "tres-grand"] },
        fontFamily: { type: "string", enum: ["poppins", "classique", "ronde", "dyslexie"] },
        fontWeight: { type: "string", enum: ["normal", "gras"] },
        contrast: { type: "string", enum: ["normal", "fort"] },
        buttonSize: { type: "string", enum: ["normal", "grand"] },
        spacing: { type: "string", enum: ["normal", "aere"] },
        reset: { type: "boolean" },
      },
    },
    creative: {
      type: "object",
      description: "Renseigner uniquement pour retoucher une photo, créer une publication, une vidéo animée ou une musique.",
      properties: {
        mode: { type: "string", enum: ["photo_edit", "post", "video", "music"] },
        format: { type: "string", enum: ["carre", "portrait", "story", "banniere"] },
        palette: { type: "string", enum: ["jaune", "rose", "creme", "bordeaux", "sapin", "bleu", "peche"] },
        gabarit: { type: "string", enum: ["g1", "g2", "g3", "g4", "tambour", "polaroid"] },
        position: { type: "string", enum: ["bas", "haut", "superpose"] },
        pointille: { type: "boolean" },
        emoji: { type: "string" },
        titre: { type: "string" },
        texte: { type: "string" },
        cta: { type: "string" },
        badgeText: { type: "string" },
        caption: { type: "string" },
        photoEdits: {
          type: "object",
          properties: {
            brightness: { type: "number" },
            contrast: { type: "number" },
            saturation: { type: "number" },
            warmth: { type: "number" },
            rotate: { type: "integer", enum: [0, 90, 180, 270] },
            flipH: { type: "boolean" },
            cropRatio: { type: "string", enum: ["original", "1:1", "4:5", "16:9", "9:16"] },
            frame: { type: "string", enum: ["aucun", "creme", "bordeaux", "rose", "jaune", "pointille", "polaroid"] },
            showLogo: { type: "boolean" },
            softBackground: { type: "boolean" },
            vignette: { type: "boolean" },
            overlayText: { type: "string" },
            overlaySubtext: { type: "string" },
            overlayPosition: { type: "string", enum: ["haut", "centre", "bas"] },
            overlayStyle: { type: "string", enum: ["bandeau", "pilule", "manuscrit"] },
            badgeText: { type: "string" },
          },
        },
        video: {
          type: "object",
          properties: {
            format: { type: "string", enum: ["story", "carre"] },
            palette: { type: "string", enum: ["jaune", "rose", "creme", "bordeaux", "sapin", "bleu", "peche"] },
            titreIntro: { type: "string" },
            sousTitreIntro: { type: "string" },
            ctaFin: { type: "string" },
            slides: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  titre: { type: "string" },
                  sousTitre: { type: "string" },
                },
              },
            },
            transition: { type: "string", enum: ["fondu", "zoom", "glisse"] },
            musique: {
              type: "string",
              enum: [
                "douce",
                "joyeuse",
                "atelier",
                "berceuse",
                "noel",
                "valse",
                "lofi",
                "pop",
                "jazz",
                "ete",
                "romantique",
                "electro",
                "classique",
                "guinguette",
                "aucune",
              ],
            },
            dureeParPhoto: { type: "number" },
          },
        },
        music: {
          type: "object",
          properties: {
            ambiance: {
              type: "string",
              enum: [
                "douce",
                "joyeuse",
                "atelier",
                "berceuse",
                "noel",
                "valse",
                "lofi",
                "pop",
                "jazz",
                "ete",
                "romantique",
                "electro",
                "classique",
                "guinguette",
              ],
            },
            titre: { type: "string" },
            duree: { type: "number" },
          },
          required: ["ambiance"],
        },
      },
      required: ["mode"],
    },
  },
  required: ["reply", "refusedStructural"],
};

function sanitizeChanges(raw: unknown): AppearanceChanges {
  if (!raw || typeof raw !== "object") return {};
  const obj = raw as Record<string, unknown>;
  const clean: AppearanceChanges = {};

  if (obj.reset === true) return { reset: true };
  if (typeof obj.fontSize === "string" && ALLOWED_FONT_SIZES.has(obj.fontSize)) {
    clean.fontSize = obj.fontSize as AppearanceChanges["fontSize"];
  }
  if (typeof obj.fontFamily === "string" && ALLOWED_FONT_FAMILIES.has(obj.fontFamily)) {
    clean.fontFamily = obj.fontFamily as AppearanceChanges["fontFamily"];
  }
  if (typeof obj.fontWeight === "string" && ALLOWED_FONT_WEIGHTS.has(obj.fontWeight)) {
    clean.fontWeight = obj.fontWeight as AppearanceChanges["fontWeight"];
  }
  if (typeof obj.contrast === "string" && ALLOWED_CONTRASTS.has(obj.contrast)) {
    clean.contrast = obj.contrast as AppearanceChanges["contrast"];
  }
  if (typeof obj.buttonSize === "string" && ALLOWED_BUTTON_SIZES.has(obj.buttonSize)) {
    clean.buttonSize = obj.buttonSize as AppearanceChanges["buttonSize"];
  }
  if (typeof obj.spacing === "string" && ALLOWED_SPACINGS.has(obj.spacing)) {
    clean.spacing = obj.spacing as AppearanceChanges["spacing"];
  }
  return clean;
}

function clampNum(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== "number" || Number.isNaN(val)) return undefined;
  return Math.round(Math.min(max, Math.max(min, val)) * 10) / 10;
}

function sanitizePhotoEdits(raw: unknown): PhotoEdits | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const clean: PhotoEdits = {};
  const b = clampNum(obj.brightness, 50, 160);
  if (b !== undefined) clean.brightness = Math.round(b);
  const c = clampNum(obj.contrast, 50, 160);
  if (c !== undefined) clean.contrast = Math.round(c);
  const s = clampNum(obj.saturation, 0, 180);
  if (s !== undefined) clean.saturation = Math.round(s);
  const w = clampNum(obj.warmth, -30, 30);
  if (w !== undefined) clean.warmth = Math.round(w);
  if (obj.rotate === 0 || obj.rotate === 90 || obj.rotate === 180 || obj.rotate === 270) {
    clean.rotate = obj.rotate;
  }
  if (typeof obj.flipH === "boolean") clean.flipH = obj.flipH;
  if (typeof obj.cropRatio === "string" && ALLOWED_CROPS.has(obj.cropRatio)) {
    clean.cropRatio = obj.cropRatio as PhotoEdits["cropRatio"];
  }
  if (typeof obj.frame === "string" && ALLOWED_FRAMES.has(obj.frame)) {
    clean.frame = obj.frame as PhotoEdits["frame"];
  }
  if (typeof obj.showLogo === "boolean") clean.showLogo = obj.showLogo;
  if (typeof obj.softBackground === "boolean") clean.softBackground = obj.softBackground;
  if (typeof obj.vignette === "boolean") clean.vignette = obj.vignette;
  if (typeof obj.overlayText === "string" && obj.overlayText.trim()) {
    clean.overlayText = obj.overlayText.trim().slice(0, 90);
  }
  if (typeof obj.overlaySubtext === "string" && obj.overlaySubtext.trim()) {
    clean.overlaySubtext = obj.overlaySubtext.trim().slice(0, 140);
  }
  if (typeof obj.overlayPosition === "string" && ALLOWED_OVERLAY_POS.has(obj.overlayPosition)) {
    clean.overlayPosition = obj.overlayPosition as PhotoEdits["overlayPosition"];
  }
  if (typeof obj.overlayStyle === "string" && ALLOWED_OVERLAY_STYLE.has(obj.overlayStyle)) {
    clean.overlayStyle = obj.overlayStyle as PhotoEdits["overlayStyle"];
  }
  if (typeof obj.badgeText === "string" && obj.badgeText.trim()) {
    clean.badgeText = obj.badgeText.trim().slice(0, 24);
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

function sanitizeCreative(raw: unknown): CreativeSpec | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (
    obj.mode !== "photo_edit" &&
    obj.mode !== "post" &&
    obj.mode !== "video" &&
    obj.mode !== "music"
  ) {
    return null;
  }

  const clean: CreativeSpec = { mode: obj.mode };
  if (typeof obj.format === "string" && ALLOWED_FORMATS.has(obj.format)) {
    clean.format = obj.format as CreativeSpec["format"];
  }
  if (typeof obj.palette === "string" && ALLOWED_PALETTES.has(obj.palette)) {
    clean.palette = obj.palette as CreativeSpec["palette"];
  }
  if (typeof obj.gabarit === "string" && ALLOWED_GABARITS.has(obj.gabarit)) {
    clean.gabarit = obj.gabarit as CreativeSpec["gabarit"];
  }
  if (typeof obj.position === "string" && ALLOWED_POSITIONS.has(obj.position)) {
    clean.position = obj.position as CreativeSpec["position"];
  }
  if (typeof obj.pointille === "boolean") clean.pointille = obj.pointille;
  if (typeof obj.emoji === "string") clean.emoji = obj.emoji.trim().slice(0, 6);
  if (typeof obj.titre === "string") clean.titre = obj.titre.trim().slice(0, 80);
  if (typeof obj.texte === "string") clean.texte = obj.texte.trim().slice(0, 220);
  if (typeof obj.cta === "string") clean.cta = obj.cta.trim().slice(0, 60);
  if (typeof obj.badgeText === "string" && obj.badgeText.trim()) {
    clean.badgeText = obj.badgeText.trim().slice(0, 24);
  }
  if (typeof obj.caption === "string") clean.caption = obj.caption.trim().slice(0, 1400);

  const photoEdits = sanitizePhotoEdits(obj.photoEdits);
  if (photoEdits) clean.photoEdits = photoEdits;

  if (obj.mode === "video" && obj.video && typeof obj.video === "object") {
    const v = obj.video as Record<string, unknown>;
    clean.video = {
      format:
        typeof v.format === "string" && ALLOWED_VIDEO_FORMATS.has(v.format)
          ? (v.format as "story" | "carre")
          : "story",
      palette:
        typeof v.palette === "string" && ALLOWED_PALETTES.has(v.palette)
          ? (v.palette as CreativeSpec["palette"])
          : clean.palette || "rose",
      titreIntro: typeof v.titreIntro === "string" ? v.titreIntro.trim().slice(0, 70) : clean.titre,
      sousTitreIntro:
        typeof v.sousTitreIntro === "string" ? v.sousTitreIntro.trim().slice(0, 120) : clean.texte,
      ctaFin:
        typeof v.ctaFin === "string"
          ? v.ctaFin.trim().slice(0, 65)
          : "À réserver sur nathpointbrod.fr ☺",
      transition:
        typeof v.transition === "string" && ALLOWED_VIDEO_TRANSITIONS.has(v.transition)
          ? (v.transition as "fondu" | "zoom" | "glisse")
          : "zoom",
      musique:
        typeof v.musique === "string" && ALLOWED_MUSIC_MOODS.has(v.musique)
          ? (v.musique as NonNullable<CreativeSpec["video"]>["musique"])
          : "douce",
      dureeParPhoto: clampNum(v.dureeParPhoto, 2.6, 4.5) ?? 3.2,
      slides: Array.isArray(v.slides)
        ? v.slides.slice(0, 6).map((s: unknown) => {
            const so = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
            return {
              titre: typeof so.titre === "string" ? so.titre.trim().slice(0, 60) : undefined,
              sousTitre:
                typeof so.sousTitre === "string" ? so.sousTitre.trim().slice(0, 100) : undefined,
            };
          })
        : undefined,
    };
  }

  if (obj.mode === "music" && obj.music && typeof obj.music === "object") {
    const m = obj.music as Record<string, unknown>;
    const rawMood = typeof m.ambiance === "string" ? m.ambiance : "douce";
    const ambiance =
      rawMood !== "aucune" && ALLOWED_MUSIC_MOODS.has(rawMood)
        ? (rawMood as NonNullable<CreativeSpec["music"]>["ambiance"])
        : "douce";
    clean.music = {
      ambiance,
      titre: typeof m.titre === "string" ? m.titre.trim().slice(0, 60) : "Mélodie Nath Point Brod",
      duree: Math.round(clampNum(m.duree, 10, 24) ?? 15),
    };
  }

  return clean;
}

const ALLOWED_CORS_ORIGINS = new Set([
  "https://nathpointbrod.fr",
  "https://www.nathpointbrod.fr",
  "https://maud3dprint.github.io",
  "https://nath-point-brod.ai.studio",
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "16mb" }));

  // Allow cross-origin API calls strictly from the official Nath Point Brod storefront/GitHub Pages domains
  app.use("/api", (req: Request, res: Response, next) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
    if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.post("/api/assistant", async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "La clé Gemini n'est pas configurée sur le serveur.",
        });
        return;
      }

      const { message, history, context, currentPrefs, images, currentCreative } = req.body ?? {};
      if (typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Veuillez écrire une question ou une demande." });
        return;
      }

      const safeMessage = message.trim().slice(0, 1400);
      const safeHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter(
              (item): item is { role: string; text: string } =>
                item &&
                typeof item === "object" &&
                (item.role === "user" || item.role === "assistant") &&
                typeof item.text === "string"
            )
        : [];

      const safeImages: Array<{ base64: string; mimeType: string; name?: string }> = Array.isArray(
        images
      )
        ? images
            .slice(0, 6)
            .filter(
              (img): img is { base64: string; mimeType: string; name?: string } =>
                img &&
                typeof img === "object" &&
                typeof img.base64 === "string" &&
                img.base64.length > 20 &&
                img.base64.length < 3_500_000 &&
                typeof img.mimeType === "string" &&
                ["image/jpeg", "image/png", "image/webp"].includes(img.mimeType)
            )
        : [];

      const contextLines: string[] = [];
      if (context && typeof context === "object") {
        const ctx = context as Record<string, unknown>;
        contextLines.push(
          `Écran actuel : ${ctx.enAtelier ? (ctx.connectee ? "Espace Atelier (connectée)" : "Écran de connexion Atelier") : "Boutique publique"}`
        );
        if (ctx.enAtelier && ctx.connectee && typeof ctx.ongletG === "string") {
          contextLines.push(`Onglet actif : ${ctx.ongletG}`);
          if (typeof ctx.sousEcran === "string" && ctx.ongletG === "creer") {
            contextLines.push(`Sous-écran Créer : ${ctx.sousEcran}`);
          }
        }
      }
      if (currentPrefs && typeof currentPrefs === "object") {
        contextLines.push(`Réglages d'affichage actuels : ${JSON.stringify(currentPrefs)}`);
      }
      if (safeImages.length > 0) {
        const names = safeImages.map((img, i) => img.name || `Photo ${i + 1}`).join(", ");
        contextLines.push(`Photos jointes (${safeImages.length}) : ${names}`);
      }
      if (currentCreative && typeof currentCreative === "object") {
        contextLines.push(`Création en cours : ${JSON.stringify(currentCreative)}`);
      }

      const conversationTranscript = safeHistory
        .map((m) => `${m.role === "user" ? "Nathalie" : "Assistant"} : ${m.text.slice(0, 600)}`)
        .join("\n");

      const promptText = [
        contextLines.length ? `[Contexte actuel]\n${contextLines.join("\n")}` : "",
        conversationTranscript ? `[Échanges précédents]\n${conversationTranscript}` : "",
        `[Message actuel de Nathalie]\n${safeMessage}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const inputPayload:
        | string
        | Array<
            | { type: "image"; mime_type: string; data: string }
            | { type: "text"; text: string }
          > =
        safeImages.length > 0
          ? [
              ...safeImages.map((img) => ({
                type: "image" as const,
                mime_type: img.mimeType,
                data: img.base64,
              })),
              { type: "text" as const, text: promptText },
            ]
          : promptText;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: inputPayload,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Aucune réponse reçue de l'assistant." });
        return;
      }

      let parsed: {
        reply?: unknown;
        refusedStructural?: unknown;
        changes?: unknown;
        creative?: unknown;
      };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.json({
          reply: rawText,
          refusedStructural: false,
          changes: {},
          creative: null,
        });
        return;
      }

      const refusedStructural = parsed.refusedStructural === true;
      const changes = refusedStructural ? {} : sanitizeChanges(parsed.changes);
      const creative = refusedStructural ? null : sanitizeCreative(parsed.creative);
      const reply =
        typeof parsed.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "Je suis là pour vous aider ☺ Pouvez-vous préciser votre demande ?";

      res.json({
        reply,
        refusedStructural,
        changes,
        creative,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur serveur inattendue.";
      console.error("Erreur /api/assistant:", msg);
      res.status(500).json({
        error: "L'assistant n'a pas pu répondre pour le moment. Réessayez dans quelques secondes.",
      });
    }
  });

  // Verified modern studio-mastered royalty-free MP3 tracks (Mixkit Free License — crisp Instagram/TikTok vibe)
  const REAL_MUSIC_CATALOG: Record<string, { url: string; title: string }> = {
    pop: { url: "https://assets.mixkit.co/music/1000/1000.mp3", title: "Pop lumineux & tendance" },
    lofi: { url: "https://assets.mixkit.co/music/135/135.mp3", title: "Lo-fi doux (Reels & TikTok)" },
    joyeuse: { url: "https://assets.mixkit.co/music/1012/1012.mp3", title: "Solaire & bonne humeur" },
    douce: { url: "https://assets.mixkit.co/music/1009/1009.mp3", title: "Chill doux & apaisant" },
    atelier: { url: "https://assets.mixkit.co/music/1028/1028.mp3", title: "Guitare acoustique atelier" },
    valse: { url: "https://assets.mixkit.co/music/1063/1063.mp3", title: "Balade acoustique française" },
    guinguette: { url: "https://assets.mixkit.co/music/1072/1072.mp3", title: "Marché d'été & guitare" },
    jazz: { url: "https://assets.mixkit.co/music/1033/1033.mp3", title: "Jazz café moderne" },
    ete: { url: "https://assets.mixkit.co/music/227/227.mp3", title: "Indie pop d'été" },
    electro: { url: "https://assets.mixkit.co/music/1030/1030.mp3", title: "Pop moderne rythmé" },
    romantique: { url: "https://assets.mixkit.co/music/1001/1001.mp3", title: "Piano tendre & élégant" },
    berceuse: { url: "https://assets.mixkit.co/music/1073/1073.mp3", title: "Piano délicat (bébé & naissance)" },
    classique: { url: "https://assets.mixkit.co/music/1023/1023.mp3", title: "Ambiance chic & aérienne" },
    noel: { url: "https://assets.mixkit.co/music/1005/1005.mp3", title: "Magie de Noël moderne" },
  };
  const musicBufferCache = new Map<string, Buffer>();

  app.get("/api/music/:mood", async (req: Request, res: Response) => {
    const mood = String(req.params.mood || "").toLowerCase();
    const entry = REAL_MUSIC_CATALOG[mood];
    if (!entry) {
      res.status(404).json({ error: "Style musical introuvable." });
      return;
    }

    try {
      let buf = musicBufferCache.get(mood);
      if (!buf) {
        const upstream = await fetch(entry.url);
        if (!upstream.ok) {
          throw new Error(`Upstream HTTP ${upstream.status}`);
        }
        buf = Buffer.from(await upstream.arrayBuffer());
        musicBufferCache.set(mood, buf);
      }

      const total = buf.length;
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "public, max-age=86400");

      const range = req.headers.range;
      if (range && range.startsWith("bytes=")) {
        const [startStr, endStr] = range.replace("bytes=", "").split("-");
        const start = Math.max(0, parseInt(startStr, 10) || 0);
        const end = Math.min(total - 1, endStr ? parseInt(endStr, 10) : total - 1);
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
        res.setHeader("Content-Length", String(end - start + 1));
        res.end(buf.subarray(start, end + 1));
        return;
      }

      res.setHeader("Content-Length", String(total));
      res.end(buf);
    } catch (err: unknown) {
      console.error("Erreur /api/music:", mood, err instanceof Error ? err.message : err);
      res.status(502).json({ error: "Impossible de charger cette musique pour le moment." });
    }
  });

  const ALLOWED_CREATOR_TEMPLATES = new Set([
    "editorial",
    "glass",
    "tiktok_reel",
    "lookbook_split",
    "bento",
    "tambour_2027",
    "polaroid_atelier",
    "marche_drop",
  ]);
  const ALLOWED_CREATOR_FONTS = new Set(["editorial", "moderne", "manuscrit"]);
  const ALLOWED_CREATOR_FILTERS = new Set([
    "naturel",
    "lumiere",
    "douceur",
    "or",
    "contraste",
    "editorial_nb",
  ]);

  const CREATOR_AI_SYSTEM = `Tu es le directeur artistique IA ultra-moderne 2027 de « Nath Point Brod » (broderie artisanale personnalisée par Nathalie, atelier à Rossillon et boutique partenaire La Grande Louve à Belley, site nathpointbrod.fr).
Ton rôle : aider Nathalie dans son Studio Publications (façon Instagram × Canva × TikTok) à créer ou moderniser en 1 clic une publication lumineuse, fraîche et actuelle (codes visuels 2027 : épuré, aérien, style créateur moderne type Sézane/Pinterest/Instagram 2027).
IMPORTANT COULEURS : privilégie les tons clairs, doux et lumineux de Nath Point Brod (creme, rose, jaune, peche, sapin, bleu). N'utilise "bordeaux" que si Nathalie le demande explicitement ou pour Noël !

OBSERVE ATTENTIVEMENT LES PHOTOS JOINTES si elles sont présentes : identifie exactement l'objet brodé (trousse, sac, doudou, coussin, serviette, tablier, pochette, motifs, couleurs du fil/tissu) pour écrire un titre et une légende 100 % sur-mesure !

RÈGLES DE STYLE 2027 :
- "kicker" : 2 à 5 mots en majuscules chics (ex: "NOUVEAUTÉ 2027 · PIÈCE UNIQUE", "FÊTE DES MÈRES · 30 MAI 2027", "COULISSES DE L'ATELIER").
- "title" : accroche courte, forte et élégante (4 à 8 mots max), qui donne envie de s'arrêter en scrollant.
- "subtitle" : 1 courte phrase fluide et chaleureuse (max 95 caractères).
- "badge" : court et percutant (ex: "Pièce unique", "28 €", "Édition 2027", "Prénom brodé") ou vide si inutile.
- "cta" : court appel à l'action (ex: "À réserver sur nathpointbrod.fr", "Voir en boutique").
- "caption" : belle légende prête à copier pour Instagram / Facebook / TikTok (avec sauts de ligne propres et 5-7 hashtags ciblés #NathPointBrod #BroderiePersonnalisee #FaitMain #Rossillon #Belley + hashtags du thème).
- "ideas" : 3 accroches alternatives courtes et modernes que Nathalie peut tester en 1 clic.
- Ne modifie que les champs utiles si Nathalie demande un ajustement précis (ex: "change juste le texte" ou "mets en bordeaux").
- Réponds en français simple, enthousiaste et bienveillant dans "reply" (1 à 2 phrases max).`;

  const CREATOR_AI_SCHEMA = {
    type: "object",
    properties: {
      reply: { type: "string" },
      templateId: {
        type: "string",
        enum: [
          "editorial",
          "glass",
          "tiktok_reel",
          "lookbook_split",
          "bento",
          "tambour_2027",
          "polaroid_atelier",
          "marche_drop",
        ],
      },
      palette: {
        type: "string",
        enum: ["jaune", "rose", "creme", "bordeaux", "sapin", "bleu", "peche"],
      },
      fontStyle: { type: "string", enum: ["editorial", "moderne", "manuscrit"] },
      align: { type: "string", enum: ["left", "center"] },
      filterId: {
        type: "string",
        enum: ["naturel", "lumiere", "douceur", "or", "contraste", "editorial_nb"],
      },
      kicker: { type: "string" },
      title: { type: "string" },
      subtitle: { type: "string" },
      badge: { type: "string" },
      cta: { type: "string" },
      musicMood: {
        type: "string",
        enum: [
          "douce",
          "joyeuse",
          "atelier",
          "berceuse",
          "noel",
          "valse",
          "lofi",
          "pop",
          "jazz",
          "ete",
          "romantique",
          "electro",
          "classique",
          "guinguette",
          "aucune",
        ],
      },
      caption: { type: "string" },
      ideas: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: ["reply"],
  };

  app.post("/api/creator-ai", async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "La clé Gemini n'est pas configurée sur le serveur.",
        });
        return;
      }

      const { prompt, currentDesign, images, marches } = req.body ?? {};
      const safePrompt =
        typeof prompt === "string" && prompt.trim()
          ? prompt.trim().slice(0, 900)
          : "Propose un visuel moderne 2027 harmonieux à partir de ma photo et de mes couleurs.";

      const safeImages: Array<{ base64: string; mimeType: string }> = Array.isArray(images)
        ? images
            .slice(0, 3)
            .filter(
              (img): img is { base64: string; mimeType: string } =>
                img &&
                typeof img === "object" &&
                typeof img.base64 === "string" &&
                img.base64.length > 20 &&
                img.base64.length < 3_500_000 &&
                typeof img.mimeType === "string" &&
                ["image/jpeg", "image/png", "image/webp"].includes(img.mimeType)
            )
        : [];

      const safeMarches = Array.isArray(marches)
        ? marches
            .slice(0, 4)
            .map((m: Record<string, unknown>) =>
              `${m?.date || ""} ${m?.lieu || ""} ${m?.horaires || ""}`.trim()
            )
            .filter(Boolean)
        : [];

      const ctxLines = [
        `Date du jour : ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`,
        currentDesign ? `Visuel actuel : ${JSON.stringify(currentDesign)}` : "",
        safeMarches.length ? `Prochains marchés enregistrés : ${safeMarches.join(" | ")}` : "",
        `Demande de Nathalie : ${safePrompt}`,
      ]
        .filter(Boolean)
        .join("\n");

      const inputPayload =
        safeImages.length > 0
          ? [
              ...safeImages.map((img) => ({
                type: "image" as const,
                mime_type: img.mimeType,
                data: img.base64,
              })),
              { type: "text" as const, text: ctxLines },
            ]
          : ctxLines;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: inputPayload,
        system_instruction: CREATOR_AI_SYSTEM,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: CREATOR_AI_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Aucune proposition reçue de l'IA." });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const patch: Record<string, unknown> = {};

      if (typeof parsed.templateId === "string" && ALLOWED_CREATOR_TEMPLATES.has(parsed.templateId)) {
        patch.templateId = parsed.templateId;
      }
      if (typeof parsed.palette === "string" && ALLOWED_PALETTES.has(parsed.palette)) {
        patch.palette = parsed.palette;
      }
      if (typeof parsed.fontStyle === "string" && ALLOWED_CREATOR_FONTS.has(parsed.fontStyle)) {
        patch.fontStyle = parsed.fontStyle;
      }
      if (parsed.align === "left" || parsed.align === "center") {
        patch.align = parsed.align;
      }
      if (typeof parsed.filterId === "string" && ALLOWED_CREATOR_FILTERS.has(parsed.filterId)) {
        patch.filterId = parsed.filterId;
      }
      if (typeof parsed.kicker === "string") patch.kicker = parsed.kicker.trim().slice(0, 56);
      if (typeof parsed.title === "string") patch.title = parsed.title.trim().slice(0, 75);
      if (typeof parsed.subtitle === "string") patch.subtitle = parsed.subtitle.trim().slice(0, 140);
      if (typeof parsed.badge === "string") patch.badge = parsed.badge.trim().slice(0, 26);
      if (typeof parsed.cta === "string") patch.cta = parsed.cta.trim().slice(0, 50);
      if (typeof parsed.musicMood === "string" && ALLOWED_MUSIC_MOODS.has(parsed.musicMood)) {
        patch.musicMood = parsed.musicMood;
      }
      if (typeof parsed.caption === "string") patch.caption = parsed.caption.trim().slice(0, 1400);

      const ideas = Array.isArray(parsed.ideas)
        ? parsed.ideas
            .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
            .slice(0, 3)
            .map((x) => x.trim().slice(0, 75))
        : [];

      const reply =
        typeof parsed.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "Voilà une proposition 2027 aux couleurs de votre atelier !";

      res.json({ reply, patch, ideas });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur IA studio.";
      console.error("Erreur /api/creator-ai:", msg);
      res.status(500).json({
        error: "L'assistant créatif n'a pas pu répondre. Réessayez dans un instant.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nath Point Brod server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
