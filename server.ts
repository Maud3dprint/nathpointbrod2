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

const FREE_TEXT_MODELS = ["gemini-3.5-flash-lite", "gemini-helium", "gemini-4-hydrogen"] as const;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`TIMEOUT:${label}`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetryableGeminiError(msg: string): boolean {
  const m = msg.toLowerCase();
  return (
    m.includes("429") ||
    m.includes("resource_exhausted") ||
    m.includes("rate limit") ||
    m.includes("quota") ||
    m.includes("500") ||
    m.includes("502") ||
    m.includes("503") ||
    m.includes("504") ||
    m.includes("internal") ||
    m.includes("unavailable") ||
    m.includes("overloaded") ||
    m.includes("timeout") ||
    m.includes("deadline") ||
    m.includes("fetch failed") ||
    m.includes("econnreset") ||
    m.includes("etimedout")
  );
}

async function callFreeGeminiInteraction(params: {
  input:
    | string
    | Array<
        | { type: "image"; mime_type: string; data: string }
        | { type: "text"; text: string }
      >;
  system_instruction: string;
  schema: Record<string, unknown>;
}) {
  let lastErr: unknown = null;

  for (const model of FREE_TEXT_MODELS) {
    const maxAttempts = model === "gemini-3.5-flash-lite" ? 2 : 1;
    const timeoutMs = model === "gemini-4-hydrogen" ? 25000 : 22000;
    const generationConfig =
      model === "gemini-4-hydrogen"
        ? { thinking_level: "low" as const }
        : { thinking_level: "minimal" as const };

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await withTimeout(
          ai.interactions.create({
            model,
            input: params.input,
            system_instruction: params.system_instruction,
            generation_config: generationConfig,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: params.schema,
            },
            store: false,
          }),
          timeoutMs,
          model
        );
      } catch (err: unknown) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (!isRetryableGeminiError(msg)) {
          // Only stop immediately on genuine invalid-key / client-argument errors;
          // if a specific model rejects a schema/multimodal feature with 400, still try the next model.
          if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED")) {
            throw err;
          }
          console.warn(`Modèle ${model} non compatible, passage au relais:`, msg.slice(0, 140));
          break;
        }
        const isQuota =
          msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("Rate limit");
        console.warn(
          `Fallback modèle gratuit (${model}, essai ${attempt}/${maxAttempts}):`,
          msg.slice(0, 140)
        );
        if (isQuota) {
          // Immediately move to the next free model instead of waiting on an exhausted quota
          break;
        }
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 900 * attempt));
        }
      }
    }
  }
  throw lastErr;
}

const ALLOWED_BG_SCENES = new Set([
  "cuisine",
  "salon",
  "chambre_bebe",
  "salle_bain",
  "table_cafe",
  "jardin_terrasse",
  "nouvel_an",
  "nuit_etoilee",
  "noel",
  "fete_doree",
  "studio_blanc",
  "lin_doux",
  "bois_atelier",
  "rose_poudre",
  "printemps",
  "hiver_neige",
  "transparent",
  "custom",
]);

function sanitizePhotoEdit(raw: unknown): {
  action: "replace_background" | "remove_background";
  scene: string;
  customTopColor?: string;
  customBottomColor?: string;
  sparkles?: boolean;
} | null {
  if (!raw || typeof raw !== "object") return null;
  const pe = raw as Record<string, unknown>;
  const action =
    pe.action === "remove_background" ? "remove_background" : "replace_background";
  const scene =
    typeof pe.scene === "string" && ALLOWED_BG_SCENES.has(pe.scene)
      ? pe.scene
      : action === "remove_background"
      ? "transparent"
      : "studio_blanc";
  const hexRe = /^#[0-9a-fA-F]{6}$/;
  return {
    action,
    scene,
    ...(typeof pe.customTopColor === "string" && hexRe.test(pe.customTopColor.trim())
      ? { customTopColor: pe.customTopColor.trim() }
      : {}),
    ...(typeof pe.customBottomColor === "string" && hexRe.test(pe.customBottomColor.trim())
      ? { customBottomColor: pe.customBottomColor.trim() }
      : {}),
    ...(typeof pe.sparkles === "boolean" ? { sparkles: pe.sparkles } : {}),
  };
}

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

const GUIDE_APPLI_SYSTEM = `Tu es l'IA « Aide Appli » dédiée UNIQUEMENT au fonctionnement de l'application « Nath Point Brod » (broderie artisanale personnalisée de Nathalie à Rossillon et boutique partenaire La Grande Louve à Belley).

RÈGLE STRICTE DE PÉRIMÈTRE :
- Tu réponds UNIQUEMENT aux questions sur comment utiliser l'application Nath Point Brod (boutique, espace atelier, onglets, boutons, studio publications, sauvegardes, téléphone, réglages d'affichage).
- Si Nathalie te demande autre chose qui ne concerne pas l'utilisation de l'application (par exemple retoucher une photo, changer un fond, créer un post, une vidéo, une musique ou discuter d'un sujet hors application), réponds-lui gentiment en 1 à 2 phrases : explique que tu es l'IA d'aide réservée aux questions sur l'application, et invite-la à cliquer sur l'onglet « ✨ IA Photo & Création » juste en haut pour ses photos et publications !
- Réponds toujours en français simple, chaleureux, rassurant et sans jargon technique, avec des étapes courtes et numérotées.

CONNAISSANCE COMPLÈTE DE L'APPLICATION NATH POINT BROD :
1) ACCÈS ATELIER (discret, caché aux clientes) :
   - 3 clics rapides sur le logo « Nath Point Brod » en haut de la boutique, OU le lien discret « Espace atelier » tout en bas de la page, OU l'adresse #atelier.
   - Connexion avec l'email et le mot de passe de Nathalie.
   - Pour installer sur téléphone (Android/iPhone) : une fois dans l'Atelier, cliquer sur « 📱 Appli » dans la barre d'en haut (raccourci direct + guide APK inclus).
2) LES 6 ONGLETS DE L'ESPACE ATELIER :
   - « ✂️ Créer » : « Nouvelle pièce » (assistant pas à pas en 6 étapes), « Pièce existante » (modèles), « Annonce rapide » (nom, catégorie, prix, photos).
   - « 📸 Publier » : ajouter 1 à 4 photos, recadrer, puis « Publier maintenant ».
   - « 🎀 Résa » : voir et gérer les réservations (retrait Rossillon ou La Grande Louve à Belley sous 7 jours), boutons « Remise faite ✓ » ou « Annuler / remettre en boutique ».
   - « 💌 News » :
     * « ✨ Studio Publications 2027 » : à l'ouverture, on choisit « Nouvelle publication » ou on reprend une publication déjà enregistrée automatiquement. Les modèles multi-photos (2 ou 3 photos) s'ouvrent vides pour placer ses propres photos.
     * Onglet « Texte » du Studio : CHAQUE phrase sur la photo (signature Nath Point Brod, sur-titre du haut, titre principal, sous-titre, étiquette/prix, bouton du bas) a son propre champ pour la modifier OU son bouton ✕ pour la supprimer séparément sans cacher les autres !
     * Onglet « Déco » du Studio : chaque autocollant/accessoire posé sur la photo peut être déplacé au doigt, redimensionné, pivoté, modifié (y compris son texte !) ou supprimé individuellement.
     * Onglet « Médias » du Studio : ajouter ses photos, recadrer, gomme au doigt, et boutons « Fond IA » 100 % gratuits avec de vraies photos de décors studio.
     * Newsletter en dessous : « Copier la newsletter », « Copier les adresses », « Télécharger (.html) ».
   - « ☀️ Marchés » : dates de congés et prochains marchés artisanaux.
   - « 📦 Stock » : chercher une pièce, modifier « ✎ », marquer « Vendu » (Marché, Magasin, Site), supprimer « ✕ ».
3) CONFORT VISUEL (champ "changes") :
   - Tu peux ajuster directement la taille du texte (fontSize), la police (fontFamily), le gras (fontWeight), le contraste (contrast), la taille des boutons (buttonSize), l'espacement (spacing) ou tout remettre par défaut (reset: true) si Nathalie te le demande.
4) SÉCURITÉ :
   - Tu ne peux jamais modifier le code, les calculs de prix, les horaires ou les données Firebase (réservé à Sam). Si elle demande un changement de fonctionnement, mets "refusedStructural": true.`;

const GUIDE_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: {
      type: "string",
      description: "Explication claire, simple et bienveillante en français uniquement sur l'application Nath Point Brod.",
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
  },
  required: ["reply", "refusedStructural"],
};

const SYSTEM_INSTRUCTION = `Tu es l'IA « Photo & Création » bienveillante et ultra-créative de Nathalie pour son application de broderie artisanale « Nath Point Brod » (atelier à Rossillon et boutique partenaire La Grande Louve à Belley).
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

A) RETOUCHE PHOTO + TEXTE LIBRE SUR PHOTO ("creative.mode": "photo_edit") ET CHANGEMENT RÉEL DU FOND ("photoEdit") :
- Si Nathalie demande de retirer / enlever le fond ou remplacer le fond de sa photo par un vrai décor (ex: "mets ma création dans une cuisine", "pose sur un canapé de salon", "dans une chambre bébé", "salle de bain", "table du petit-déjeuner", "terrasse jardin", "enlève le fond et remplace par une nuit étoilée", "mets un fond de nouvelle année", "décor de Noël", "fond studio blanc", "retire le fond") :
  Renseigne OBLIGATOIREMENT le champ racine "photoEdit" (et laisse "creative" vide si elle demande juste de changer le fond) :
  * action : "remove_background" (juste retirer le fond) ou "replace_background" (mettre un nouveau décor)
  * scene : "cuisine" (plan de travail cuisine), "salon" (canapé / salon cosy), "chambre_bebe" (chambre bébé / commode), "salle_bain" (salle de bain / serviettes), "table_cafe" (table petit-déjeuner), "jardin_terrasse" (terrasse / jardin bois), "nuit_etoilee", "nouvel_an", "fete_doree", "noel", "studio_blanc", "lin_doux", "bois_atelier", "rose_poudre", "printemps", "hiver_neige", "transparent", ou "custom" (avec customTopColor / customBottomColor en #RRGGBB et sparkles: true si étoilé/festif).
- Pour éclaircir, réchauffer, contraster, noir & blanc (saturation: 0), recadrer, tourner, retourner en miroir, flouter légèrement le fond autour de la broderie (softBackground: true), vignette, ajouter un cadre (creme, bordeaux, rose, jaune, pointille, polaroid), le logo (showLogo: true), une étiquette prix/promo (badgeText ex: "28 €", "Pièce unique"), OU écrire un texte directement sur la photo (overlayText, overlaySubtext, overlayPosition: "haut"|"centre"|"bas", overlayStyle: "bandeau"|"pilule"|"manuscrit") : utilise "creative.mode": "photo_edit" !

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
    photoEdit: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["replace_background", "remove_background"] },
        scene: {
          type: "string",
          enum: [
            "cuisine",
            "salon",
            "chambre_bebe",
            "salle_bain",
            "table_cafe",
            "jardin_terrasse",
            "nouvel_an",
            "nuit_etoilee",
            "noel",
            "fete_doree",
            "studio_blanc",
            "lin_doux",
            "bois_atelier",
            "rose_poudre",
            "printemps",
            "hiver_neige",
            "transparent",
            "custom",
          ],
        },
        customTopColor: { type: "string" },
        customBottomColor: { type: "string" },
        sparkles: { type: "boolean" },
      },
      required: ["action", "scene"],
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

      const { message, history, context, currentPrefs, images, currentCreative, assistantMode } =
        req.body ?? {};
      const isGuideMode = assistantMode === "guide";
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

      const safeImages: Array<{ base64: string; mimeType: string; name?: string }> =
        !isGuideMode && Array.isArray(images)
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
      if (!isGuideMode && safeImages.length > 0) {
        const names = safeImages.map((img, i) => img.name || `Photo ${i + 1}`).join(", ");
        contextLines.push(`Photos jointes (${safeImages.length}) : ${names}`);
      }
      if (!isGuideMode && currentCreative && typeof currentCreative === "object") {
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
        !isGuideMode && safeImages.length > 0
          ? [
              ...safeImages.map((img) => ({
                type: "image" as const,
                mime_type: img.mimeType,
                data: img.base64,
              })),
              { type: "text" as const, text: promptText },
            ]
          : promptText;

      const interaction = await callFreeGeminiInteraction({
        input: inputPayload,
        system_instruction: isGuideMode ? GUIDE_APPLI_SYSTEM : SYSTEM_INSTRUCTION,
        schema: isGuideMode ? GUIDE_RESPONSE_SCHEMA : RESPONSE_SCHEMA,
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
        photoEdit?: unknown;
      };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.json({
          reply: rawText,
          refusedStructural: false,
          changes: {},
          creative: null,
          photoEdit: null,
        });
        return;
      }

      const refusedStructural = parsed.refusedStructural === true;
      const changes = refusedStructural ? {} : sanitizeChanges(parsed.changes);
      const creative = isGuideMode || refusedStructural ? null : sanitizeCreative(parsed.creative);
      const photoEdit = isGuideMode || refusedStructural ? null : sanitizePhotoEdit(parsed.photoEdit);
      const reply =
        typeof parsed.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "Je suis là pour vous aider ☺ Pouvez-vous préciser votre demande ?";

      res.json({
        reply,
        refusedStructural,
        changes,
        creative,
        photoEdit,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur serveur inattendue.";
      console.error("Erreur /api/assistant:", msg);
      const isQuota = msg.includes("429") || msg.includes("Rate limit") || msg.includes("RESOURCE_EXHAUSTED");
      res.status(isQuota ? 429 : 500).json({
        error: isQuota
          ? "Le quota gratuit d'appels IA du jour est temporairement atteint. Utilisez les boutons « Fond IA » du Studio (illimités et gratuits) ou réessayez un peu plus tard."
          : "L'assistant n'a pas pu répondre pour le moment. Réessayez dans quelques secondes.",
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

  const CREATOR_AI_SYSTEM = `Tu es l'assistant créatif IA en direct de « Nath Point Brod » (broderie artisanale personnalisée par Nathalie, atelier à Rossillon et boutique partenaire La Grande Louve à Belley, site nathpointbrod.fr).
TU VOIS EN DIRECT L'ÉCRAN DE LA PUBLICATION SUR LAQUELLE NATHALIE TRAVAILLE :
- La PREMIÈRE image jointe (quand présente) est la capture en direct de sa publication actuelle telle qu'elle l'a sous les yeux (avec ses photos, ses textes, son encadré, sa signature, son étiquette et ses couleurs actuels).
- Le champ "Visuel actuel" te donne aussi l'état exact de chaque élément présent sur sa publication.
- RÈGLE D'OR : Modifie UNIQUEMENT ce que Nathalie demande ! Ne touche PAS aux autres champs (laisse-les absents de ta réponse JSON) afin de respecter son travail en cours.
- Pour SUPPRIMER un élément existant sur la publication (ex : "enlève l'étiquette Pièce unique", "supprime la signature", "retire le sous-titre", "efface le site en bas", "enlève tous les textes"), renvoie une chaîne vide "" pour ce champ précis (et showLogo: false pour la signature).
- Pour écrire SANS FOND directement sur la photo ("mets le texte sans fond", "retire l'encadré blanc"), renvoie hideCardBg: true (et hideCardBg: false pour remettre le fond).
- Pour changer la COULEUR d'écriture ("mets le texte en blanc / noir / bordeaux / doré / rose"), renvoie textColor parmi "auto", "#FFFFFF", "#2D2527", "#6D071A", "#FDF3C7", "#F8BBD0".
- Pour AGRANDIR ou BAISSER la taille de l'écriture ("agrandis le texte", "écris plus gros", "réduis la taille", "police plus petite"), renvoie textScale entre 0.6 et 1.8 (1.0 = taille normale ; regarde le textScale actuel dans Visuel actuel et ajoute +0.2 ou retire -0.2 si elle demande "un peu plus grand/petit").
- Pour RETIRER la photo de la publication ("enlève la photo"), renvoie clearPhoto: true. Pour retirer les autocollants, renvoie clearAccessories: true.

IMPORTANT COULEURS : privilégie les tons clairs, doux et lumineux de Nath Point Brod (creme, rose, jaune, peche, sapin, bleu). N'utilise "bordeaux" que si Nathalie le demande explicitement ou pour Noël !

RETOUCHE DU FOND DE LA PHOTO (TRÈS IMPORTANT) :
Si Nathalie demande de retirer le fond, enlever l'arrière-plan, détourer sa photo, ou remplacer le fond de la photo elle-même par un décor (ex: "mets ma création dans une cuisine", "pose sur un canapé de salon", "dans une chambre bébé", "salle de bain", "table du matin", "terrasse jardin", "retire le fond et mets un fond de nouvelle année", "enlève le fond et remplace par une nuit étoilée", "mets un décor de Noël derrière mes oursons", "enlève le fond") :
- Renseigne OBLIGATOIREMENT l'objet "photoEdit" avec :
  - action : "remove_background" (si elle veut juste retirer le fond / transparent) ou "replace_background" (si elle veut un nouveau décor derrière son sujet).
  - scene : choisis le décor le plus fidèle parmi :
    * "cuisine" (cuisine chaleureuse, plan de travail en bois, torchons, tablier)
    * "salon" (salon lumineux, canapé en lin, table basse, coussin)
    * "chambre_bebe" (chambre bébé douce, commode bois, doudou, naissance)
    * "salle_bain" (salle de bain lumineuse, pierre travertin, serviettes, trousse)
    * "table_cafe" (table petit-déjeuner en bois, soleil du matin, café/thé)
    * "jardin_terrasse" (terrasse bois, jardin ensoleillé, lavande, extérieur)
    * "nuit_etoilee" (nuit étoilée, lune, ciel étoilé, nuit magique)
    * "nouvel_an" (Nouvel An, réveillon, feux d'artifice, fête de fin d'année, bonne année)
    * "fete_doree" (fête lumineuse, doré, champagne, anniversaire, mariage, paillettes or)
    * "noel" (Noël, sapin, chalet, guirlandes)
    * "studio_blanc" (studio photo blanc pur, épuré)
    * "lin_doux" (lin naturel, tissu clair, beige doux)
    * "bois_atelier" (table en bois, atelier artisanal, rustique)
    * "rose_poudre" (rose doux, naissance, fête des mères, romantique)
    * "printemps" (printemps, jardin, lumière verte douce, fleurs)
    * "hiver_neige" (hiver, neige, flocons, bleu givré)
    * "transparent" (retirer le fond uniquement)
    * "custom" (si elle demande une couleur ou ambiance spécifique autre : renseigne customTopColor et customBottomColor en code hex #RRGGBB + sparkles: true si festif/étoilé)
- Quand elle demande UNIQUEMENT une retouche de la photo (ex: "retire le fond et mets une cuisine"), ne change PAS ses textes existants !

OBSERVE ATTENTIVEMENT L'IMAGE DE LA PUBLICATION : identifie exactement l'objet brodé (trousse, sac, doudou, ourson, hibou, coussin, serviette, tablier, pochette, motifs, couleurs du fil/tissu) et les textes déjà présents pour répondre précisément à sa demande !

RÈGLES DE STYLE 2027 (si elle te demande de rédiger ou relooker le post) :
- "kicker" : 2 à 5 mots en majuscules chics (ex: "NOUVEAUTÉ 2027 · PIÈCE UNIQUE").
- "title" : accroche courte, forte et élégante (4 à 8 mots max).
- "subtitle" : 1 courte phrase fluide et chaleureuse (max 95 caractères).
- "badge" : court et percutant (ex: "Pièce unique", "28 €", "Prénom brodé") ou "" pour supprimer.
- "cta" : court appel à l'action (ex: "nathpointbrod.fr") ou "" pour supprimer.
- "caption" : belle légende prête à copier pour Instagram / Facebook / TikTok avec hashtags locaux (#NathPointBrod #BroderiePersonnalisee #FaitMain #Rossillon #Belley).
- "ideas" : 3 accroches alternatives courtes si utile.
- Réponds en français simple, chaleureux et concis dans "reply" (1 à 2 phrases max, en confirmant concrètement ce que tu as modifié sur sa publication).`;

  const CREATOR_AI_SCHEMA = {
    type: "object",
    properties: {
      reply: { type: "string" },
      photoEdit: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["replace_background", "remove_background"] },
          scene: {
            type: "string",
            enum: [
              "cuisine",
              "salon",
              "chambre_bebe",
              "salle_bain",
              "table_cafe",
              "jardin_terrasse",
              "nouvel_an",
              "nuit_etoilee",
              "noel",
              "fete_doree",
              "studio_blanc",
              "lin_doux",
              "bois_atelier",
              "rose_poudre",
              "printemps",
              "hiver_neige",
              "transparent",
              "custom",
            ],
          },
          customTopColor: { type: "string" },
          customBottomColor: { type: "string" },
          sparkles: { type: "boolean" },
        },
        required: ["action", "scene"],
      },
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
      brandText: { type: "string" },
      showLogo: { type: "boolean" },
      hideCardBg: { type: "boolean" },
      textColor: {
        type: "string",
        enum: ["auto", "#FFFFFF", "#2D2527", "#6D071A", "#FDF3C7", "#F8BBD0"],
      },
      textScale: { type: "number" },
      clearPhoto: { type: "boolean" },
      clearAccessories: { type: "boolean" },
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

      const { prompt, currentDesign, images, screenSnapshot, marches } = req.body ?? {};
      const safePrompt =
        typeof prompt === "string" && prompt.trim()
          ? prompt.trim().slice(0, 900)
          : "Propose un visuel moderne 2027 harmonieux à partir de ma photo et de mes couleurs.";

      const safeImages: Array<{ base64: string; mimeType: string }> = [];
      if (
        screenSnapshot &&
        typeof screenSnapshot === "object" &&
        typeof screenSnapshot.base64 === "string" &&
        screenSnapshot.base64.length > 20 &&
        screenSnapshot.base64.length < 3_500_000 &&
        typeof screenSnapshot.mimeType === "string" &&
        ["image/jpeg", "image/png", "image/webp"].includes(screenSnapshot.mimeType)
      ) {
        safeImages.push({
          base64: screenSnapshot.base64,
          mimeType: screenSnapshot.mimeType,
        });
      }

      if (Array.isArray(images)) {
        for (const img of images.slice(0, 2)) {
          if (
            img &&
            typeof img === "object" &&
            typeof img.base64 === "string" &&
            img.base64.length > 20 &&
            img.base64.length < 3_500_000 &&
            typeof img.mimeType === "string" &&
            ["image/jpeg", "image/png", "image/webp"].includes(img.mimeType)
          ) {
            safeImages.push({ base64: img.base64, mimeType: img.mimeType });
          }
        }
      }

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
        screenSnapshot ? "Note : la 1ère image est la capture en direct de l'écran de publication de Nathalie." : "",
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

      const interaction = await callFreeGeminiInteraction({
        input: inputPayload,
        system_instruction: CREATOR_AI_SYSTEM,
        schema: CREATOR_AI_SCHEMA,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Aucune proposition reçue de l'IA." });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      const ALLOWED_TEXT_COLORS = new Set([
        "auto",
        "#FFFFFF",
        "#2D2527",
        "#6D071A",
        "#FDF3C7",
        "#F8BBD0",
      ]);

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
      if (typeof parsed.brandText === "string") {
        patch.brandText = parsed.brandText.trim().slice(0, 48);
        if (parsed.brandText.trim().length === 0) patch.showLogo = false;
      }
      if (typeof parsed.showLogo === "boolean") patch.showLogo = parsed.showLogo;
      if (typeof parsed.hideCardBg === "boolean") patch.hideCardBg = parsed.hideCardBg;
      if (typeof parsed.textColor === "string" && ALLOWED_TEXT_COLORS.has(parsed.textColor)) {
        patch.textColor = parsed.textColor;
      }
      if (typeof parsed.textScale === "number" && Number.isFinite(parsed.textScale)) {
        patch.textScale = Math.max(0.6, Math.min(1.8, Math.round(parsed.textScale * 100) / 100));
      }
      if (parsed.clearPhoto === true) patch.clearPhoto = true;
      if (parsed.clearAccessories === true) patch.clearAccessories = true;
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

      const photoEdit = sanitizePhotoEdit(parsed.photoEdit);

      const reply =
        typeof parsed.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "Voilà, c'est modifié directement sur votre publication !";

      res.json({ reply, patch, ideas, photoEdit });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur IA studio.";
      console.error("Erreur /api/creator-ai:", msg);
      const isQuota = msg.includes("429") || msg.includes("Rate limit") || msg.includes("RESOURCE_EXHAUSTED");
      res.status(isQuota ? 429 : 500).json({
        error: isQuota
          ? "Le quota gratuit d'appels IA du jour est atteint. Les boutons « Fond IA » de l'onglet Médias restent utilisables gratuitement sans limite !"
          : "L'assistant créatif n'a pas pu répondre. Réessayez dans un instant.",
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
