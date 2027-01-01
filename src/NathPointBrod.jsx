import React, { useState, useEffect, useRef } from "react";
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";
import AtelierAssistant from "./components/AtelierAssistant";
import PublicationCreatorStudio from "./components/PublicationCreatorStudio";
import { PWAInstallButton, OfflineIndicator } from "./components/PWAInstallButton";
import { Camera, Heart, Scissors, Sparkles, Store } from "lucide-react";
import { loadAppearancePrefs, saveAppearancePrefs } from "./utils/appearancePrefs";

/* ================================================================== */
/*  NATH POINT BROD — version branchée Firebase                       */
/*  Boutique publique + Espace gestion (…/#atelier, connexion email)  */
/* ================================================================== */

if (!firebase.apps.length) firebase.initializeApp({
  apiKey: "AIzaSyC6xr2zMOFBb6xzwTl9gHZP7L4CPuVuF0s",
  authDomain: "nathpointbrod-ddcdb.firebaseapp.com",
  projectId: "nathpointbrod-ddcdb",
  storageBucket: "nathpointbrod-ddcdb.firebasestorage.app",
  messagingSenderId: "159923377862",
  appId: "1:159923377862:web:b3d37a156a949b5867e9c7",
});
const db = firebase.firestore();
const auth = firebase.auth();

const VITESSE_BRODERIE = 600;
const DUREE_RESA_JOURS = 7;
const SERVICE_MAILS = "https://nathpointbrod-mails.vercel.app";

/* ---- lieux de retrait : adresses et horaires réels ---- */
const TEL_PRO = "06 31 77 77 78";
const LIEUX = {
  "En atelier à Rossillon": {
    nom: "Atelier Nath Point Brod — Rossillon",
    adresse: "4 rue Joséphin Soulary, 01510 Rossillon",
    horaires: "mardi et vendredi 14h–18h · samedi 14h–17h30",
    plages: { 2: [[840, 1080]], 5: [[840, 1080]], 6: [[840, 1050]] },
  },
  "En magasin à Belley (La Grande Louve)": {
    nom: "La Grande Louve, boutique d'artisans créateurs — Belley",
    adresse: "41 Grande Rue, 01300 Belley",
    horaires: "mardi, mercredi, jeudi et samedi 9h30–12h30 / 14h30–18h30 · vendredi 11h–19h",
    plages: {
      2: [[570, 750], [870, 1110]], 3: [[570, 750], [870, 1110]],
      4: [[570, 750], [870, 1110]], 5: [[660, 1140]], 6: [[570, 750], [870, 1110]],
    },
  },
};
const fmtHeure = (m) => Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0");
const isoLocal = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const heuresDispo = (lieu, d) => {
  const plages = lieu.plages[d.getDay()] || [];
  const res = [];
  plages.forEach(([debut, fin]) => {
    for (let m = debut; m <= fin - 30; m += 60) {
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m);
      if (t.getTime() > Date.now() + 60 * 60000) res.push(m); // au moins 1 h de préavis
    }
  });
  return res;
};
const joursDispo = (lieu, vac) => {
  const arr = [];
  const ajd = new Date();
  for (let i = 0; i < 8 && arr.length < 6; i++) {
    const d = new Date(ajd.getFullYear(), ajd.getMonth(), ajd.getDate() + i);
    if (vac && isoLocal(d) >= vac.debut && isoLocal(d) <= vac.fin) continue; // congés : jour fermé
    if (heuresDispo(lieu, d).length) arr.push(d);
  }
  return arr;
};
const ETAPES = ["Pièce", "Tissu", "Access.", "Broderie", "Charges", "Prix"];

const eur = (n) => (Math.round((n || 0) * 100) / 100).toFixed(2).replace(".", ",") + " €";
const AUJOURDHUI = new Date().toISOString().slice(0, 10);
const dateFR = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const limiteResa = (ts) => new Date(ts + DUREE_RESA_JOURS * 86400000).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const dateHeureFR = (ts) => new Date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) + " à " + new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const FONDS = ["#FDF3C7", "#FFE3EB"];

/* Réglages de départ (créés dans Firestore au premier passage) */
const CONFIG_DEFAUT = {
  categories: ["Bébé & Bain", "Naissance", "Pochettes & Sacs", "Cuisine", "Maison"],
  tissus: [],
  supports: [
    { nom: "Tee-shirt", prix: 5.0 },
    { nom: "Body bébé", prix: 4.0 },
    { nom: "Drap de bain", prix: 9.0 },
    { nom: "Torchon plat", prix: 3.0 },
  ],
  accessoires: [
    { nom: "Élastique", mode: "metre", prix: 1.2, largeur: 2 },
    { nom: "Boucle", mode: "piece", prix: 0.5 },
    { nom: "Scratch / Velcro", mode: "metre", prix: 1.5, largeur: 2 },
    { nom: "Bouton", mode: "piece", prix: 0.25 },
    { nom: "Fil (hors broderie)", mode: "piece", prix: 0.2 },
    { nom: "Biais", mode: "metre", prix: 1.6, largeur: 2 },
    { nom: "Fermeture éclair", mode: "metre", prix: 1.2, largeur: 3 },
  ],
  intisses: [
    { nom: "Soluble", prixMetre: 6.0, laize: 30 },
    { nom: "Déchirable", prixMetre: 4.5, laize: 30 },
    { nom: "Collant", prixMetre: 7.0, laize: 30 },
    { nom: "Tee-shirt / Polo", prixMetre: 5.5, laize: 30 },
  ],
  bobines: [
    { nom: "Bobine 1000 m", longueur: 1000, prix: 2.5 },
    { nom: "Cône 5000 m", longueur: 5000, prix: 9.0 },
  ],
  canette: { prix: 4.0, longueur: 5000 },
  charges: { confectionMin: 25, electricite: 0.3, usure: 1.5, salaire: 12 },
  urssafPct: 13,
};

/* Compression photo : carré 900×900, image ENTIÈRE centrée sur fond blanc
   (jamais coupée ni zoomée), ~80-250 Ko, stockée avec l'article */
const compresserPhoto = (fichier) => new Promise((resoudre, rejeter) => {
  const img = new Image();
  const url = URL.createObjectURL(fichier);
  img.onload = () => {
    const cote = 900;
    const c = document.createElement("canvas");
    c.width = cote; c.height = cote;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, cote, cote);
    const k = Math.min(cote / img.width, cote / img.height);
    const w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (cote - w) / 2, (cote - h) / 2, w, h);
    try { ameliorerPhoto(ctx, cote); } catch (e) { /* photo inchangée si souci */ }
    let sortie = c.toDataURL("image/jpeg", 0.68);
    if (sortie.length > 350000) sortie = c.toDataURL("image/jpeg", 0.5);
    URL.revokeObjectURL(url);
    resoudre(sortie);
  };
  img.onerror = () => { URL.revokeObjectURL(url); rejeter(new Error("Photo illisible")); };
  img.src = url;
});

/* ---- amélioration photo automatique : lumière, contraste, netteté ---- */
const ameliorerPhoto = (ctx, cote) => {
  const donnees = ctx.getImageData(0, 0, cote, cote);
  const px = donnees.data;
  const n = px.length;

  // histogramme de luminosité (fond blanc exclu pour ne pas fausser)
  const histo = new Array(256).fill(0);
  let comptes = 0;
  for (let i = 0; i < n; i += 4) {
    const l = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    if (l < 252) { histo[l]++; comptes++; }
  }
  if (comptes > 1000) {
    // bornes aux percentiles 1% et 99%
    let bas = 0, haut = 255, cumul = 0;
    for (let v = 0; v < 256; v++) { cumul += histo[v]; if (cumul >= comptes * 0.01) { bas = v; break; } }
    cumul = 0;
    for (let v = 255; v >= 0; v--) { cumul += histo[v]; if (cumul >= comptes * 0.01) { haut = v; break; } }
    const plage = haut - bas;
    // étirement seulement si la photo est terne (plage resserrée) — « si besoin »
    if (plage > 20 && plage < 235) {
      const gain = 245 / plage;
      for (let i = 0; i < n; i += 4) {
        for (let c = 0; c < 3; c++) {
          px[i + c] = Math.max(0, Math.min(255, (px[i + c] - bas) * gain + 6));
        }
      }
    }
    // légère saturation (+10 %) pour raviver les fils
    for (let i = 0; i < n; i += 4) {
      const gr = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      px[i]     = Math.max(0, Math.min(255, gr + (px[i]     - gr) * 1.1));
      px[i + 1] = Math.max(0, Math.min(255, gr + (px[i + 1] - gr) * 1.1));
      px[i + 2] = Math.max(0, Math.min(255, gr + (px[i + 2] - gr) * 1.1));
    }
  }

  // netteté douce (masque flou 3×3, mélange léger)
  const copie = new Uint8ClampedArray(px);
  const L = cote * 4;
  const force = 0.45;
  for (let y = 1; y < cote - 1; y++) {
    for (let x = 1; x < cote - 1; x++) {
      const i = y * L + x * 4;
      for (let c = 0; c < 3; c++) {
        const flou = (copie[i - L + c - 4] + copie[i - L + c] + copie[i - L + c + 4] +
                      copie[i + c - 4]     + copie[i + c]     + copie[i + c + 4] +
                      copie[i + L + c - 4] + copie[i + L + c] + copie[i + L + c + 4]) / 9;
        px[i + c] = Math.max(0, Math.min(255, copie[i + c] + (copie[i + c] - flou) * force));
      }
    }
  }
  ctx.putImageData(donnees, 0, 0);
};
const tailleKo = (base64) => Math.round(((base64 && base64.length) || 0) * 0.75 / 1024);

/* ================================================================== */
/*  MOTEUR DE TEMPLATES (posts réseaux + newsletter)                   */
/* ================================================================== */

const PALETTES_TPL = [
  { nom: "jaune", bandeau: "#FDF3C7", photos: ["#FDF3C7", "#FFEFF4"] },
  { nom: "rose", bandeau: "#FFEFF4", photos: ["#FFE3EB", "#FDF3C7"] },
  { nom: "sapin", bandeau: "#EAF0E4", photos: ["#EAF0E4", "#FDF3C7"] },
  { nom: "bleu", bandeau: "#E9EEF4", photos: ["#E9EEF4", "#FFEFF4"] },
  { nom: "pêche", bandeau: "#FBEADB", photos: ["#FBEADB", "#FDF3C7"] },
  { nom: "crème", bandeau: "#FFF7EC", photos: ["#FDF3C7", "#FFE3EB"] },
];
const GABARITS_TPL = ["g1", "g2", "g3", "g4"];
const POSITIONS_TPL = ["bas", "haut", "superpose"];
const NB_PHOTOS_TPL = { g1: 1, g2: 2, g3: 3, g4: 4, tambour: 1 };
const auHasard = (t) => t[Math.floor(Math.random() * t.length)];

const OCCASIONS = [
  { id: "noel", nom: "Noël", emoji: "🎄", emojis: ["🎄", "🧦", "🎁", "⛄", "⭐"], titres: [
    { h: "Noël approche…", p: "Pièces brodées uniques — commandez avant le 10 décembre !", cta: "Commandes ouvertes 🎄" },
    { h: "Le Noël fait-main", p: "Cette année, glissez du fait-main sous le sapin.", cta: "Je commande 🎁" },
    { h: "Idées cadeaux de Noël", p: "Uniques, personnalisées, brodées ici à l'atelier.", cta: "Voir la boutique ☺" }]},
  { id: "voeux", nom: "Vœux", emoji: "✨", emojis: ["✨", "🥂", "🧵", "🎊"], titres: [
    { h: "Belle année à tous !", p: "Merci pour cette année à vos côtés — vos pièces préférées en mosaïque.", cta: "" },
    { h: "Bonne année ☺", p: "L'atelier repart de plus belle : plein de nouveautés arrivent.", cta: "À très vite" },
    { h: "Merci pour cette année", p: "Que la nouvelle année vous soit douce comme un fil de coton.", cta: "" }]},
  { id: "valentin", nom: "St-Valentin", emoji: "❤️", emojis: ["💌", "❤️", "💘"], titres: [
    { h: "Dites-le avec du fil", p: "Un prénom, une date, un petit mot brodé — le cadeau qui ne fane jamais.", cta: "Je commande 💌" },
    { h: "Brodé avec amour", p: "Pour la Saint-Valentin, offrez une pièce unique, comme votre histoire.", cta: "Idées cadeaux ❤️" },
    { h: "L'amour se brode", p: "Coussin, pochette ou petit mot brodé : à chacun sa déclaration.", cta: "" }]},
  { id: "mamies", nom: "Fête des grands-mères", emoji: "💐", emojis: ["🍳", "🧺", "🌷", "💐"], titres: [
    { h: "Bonne fête Mamie", p: "« La cuisine de Mamie » et autres douceurs brodées à offrir.", cta: "Idées cadeaux mamie" },
    { h: "Pour les mamies en or", p: "Un torchon, un coussin, un tablier brodé à son prénom.", cta: "Je gâte ma mamie 💐" },
    { h: "Merci Mamie ☺", p: "Le petit brodé qui lui fera monter les larmes (de joie).", cta: "" }]},
  { id: "paques", nom: "Pâques", emoji: "🐣", emojis: ["🐣", "🧺", "🥚", "🐰"], titres: [
    { h: "Joyeuses Pâques", p: "Paniers de chasse aux œufs brodés au prénom — fini les disputes de chocolats.", cta: "Je personnalise 🐰" },
    { h: "La chasse est ouverte !", p: "Chaque enfant son panier brodé, chaque chocolat son propriétaire.", cta: "Paniers de Pâques" },
    { h: "Pâques se prépare", p: "Petits paniers et douceurs brodées pour le jour J.", cta: "" }]},
  { id: "meres", nom: "Fête des mères", emoji: "🌸", emojis: ["🌸", "👝", "💕"], titres: [
    { h: "Bonne fête Maman", p: "Une pièce brodée rien que pour elle — unique, comme elle.", cta: "Idées fête des mères" },
    { h: "Pour les mamans", p: "Trousse, coussin ou pochette brodée : le cadeau fait-main qui touche.", cta: "J'offre du fait-main 🌸" },
    { h: "Merci Maman ☺", p: "Commandez à temps pour le dernier dimanche de mai !", cta: "" }]},
  { id: "peres", nom: "Fête des pères", emoji: "🧢", emojis: ["🧢", "🛠️", "👔"], titres: [
    { h: "Bonne fête Papa", p: "Tablier de barbecue, trousse à outils brodée à son nom…", cta: "Idées pour les papas" },
    { h: "Pour les papas", p: "Le cadeau qu'il ne rangera pas au fond du placard.", cta: "Je commande 🧢" },
    { h: "Merci Papa ☺", p: "Un brodé personnalisé, à son prénom ou son surnom.", cta: "" }]},
  { id: "papis", nom: "Fête des grands-pères", emoji: "🎩", emojis: ["🌰", "🎩", "🍂"], titres: [
    { h: "Bonne fête Papi", p: "« Le potager de Papi » — un petit brodé qui dit un grand merci.", cta: "Idées cadeaux papi" },
    { h: "Pour les papis en or", p: "Tablier, casquette ou trousse brodée à son prénom.", cta: "Je gâte mon papi ☺" },
    { h: "Merci Papi ☺", p: "Le cadeau fait-main qui lui ressemble.", cta: "" }]},
  { id: "naissance", nom: "Naissance", emoji: "🎀", emojis: ["🍼", "🧸", "🛁", "👶"], titres: [
    { h: "Bienvenue petit bout", p: "Brodé au prénom et à la date de naissance — le cadeau qu'on garde toute la vie.", cta: "Cadeau de naissance 🎀" },
    { h: "Un bébé arrive ?", p: "Cape de bain, doudou, bavoir brodés : le cadeau de naissance parfait.", cta: "Je découvre 🍼" },
    { h: "Pour les tout-petits", p: "Douceurs brodées, prénom et date : un souvenir pour la vie.", cta: "" }]},
  { id: "anniversaire", nom: "Anniversaire", emoji: "🎂", emojis: ["🎂", "🎁", "🎈"], titres: [
    { h: "Joyeux anniversaire !", p: "Un cadeau brodé à son prénom : introuvable en magasin, inoubliable.", cta: "J'offre du fait-main 🎁" },
    { h: "Un anniversaire arrive ?", p: "Offrez une pièce unique, brodée et personnalisée.", cta: "Idées cadeaux 🎂" },
    { h: "Le cadeau qui marque", p: "Personnalisé, fait-main, et à son prénom.", cta: "" }]},
  { id: "mariage", nom: "Mariage", emoji: "💍", emojis: ["💍", "🕊️", "💐"], titres: [
    { h: "Vive les mariés !", p: "Coussin d'alliances, linge brodé à leurs initiales et à leur date.", cta: "Cadeau de mariage 💍" },
    { h: "Un mariage en vue ?", p: "Le cadeau brodé et personnalisé qu'aucune liste ne propose.", cta: "Je commande ☺" },
    { h: "Brodé pour la vie", p: "Leurs prénoms, leur date : un souvenir cousu main.", cta: "" }]},
  { id: "rentree", nom: "Rentrée", emoji: "✏️", emojis: ["🎒", "👝", "🧦", "🧢"], titres: [
    { h: "C'est la rentrée !", p: "Tout brodé au prénom : fini les affaires perdues à l'école.", cta: "Je prépare la rentrée ✏️" },
    { h: "En route pour l'école", p: "Serviettes de cantine, sacs et trousses brodés au prénom.", cta: "Voir les indispensables" },
    { h: "Rentrée sans perte ☺", p: "Un prénom brodé, et les affaires reviennent à la maison.", cta: "" }]},
  { id: "marche", nom: "Marché à venir", emoji: "☀️", emojis: ["🧺", "🍼", "👜"], titres: [
    { h: "Retrouvez-nous au marché !", p: "[date] — [lieu]. Un aperçu de ce que j'apporte ☺", cta: "On s'y retrouve ☀️" },
    { h: "L'atelier sort ses tréteaux", p: "Rendez-vous [date] au [lieu] — venez toucher les tissus !", cta: "" },
    { h: "À [lieu] ce [date] !", p: "Les pièces en vrai, les tissus à toucher, et moi pour en discuter ☺", cta: "" }]},
  { id: "printemps", nom: "Printemps", emoji: "🌸", emojis: ["🌸", "🐝", "🌱"], titres: [
    { h: "Collection printemps", p: "Fleurs brodées, tissus légers, couleurs douces.", cta: "Voir les nouveautés 🌸" },
    { h: "Le printemps est là", p: "Nouvelles couleurs et petits motifs fleuris à l'atelier.", cta: "" },
    { h: "Ça bourgeonne à l'atelier", p: "Les tissus de saison sont arrivés — et ils sont doux.", cta: "Je découvre" }]},
  { id: "ete", nom: "Été", emoji: "☀️", emojis: ["🏖️", "👜", "🌊"], titres: [
    { h: "L'été à l'atelier", p: "Sacs de plage et capes de bain brodés au prénom.", cta: "Collection été 🏖" },
    { h: "Prêts pour la plage ?", p: "Serviettes et sacs brodés — les vacances se préparent ici.", cta: "" },
    { h: "L'été se brode", p: "Couleurs vives et coton léger pour la belle saison.", cta: "Je découvre ☀️" }]},
  { id: "automne", nom: "Automne", emoji: "🍂", emojis: ["🍂", "🌰", "🍄"], titres: [
    { h: "Douceurs d'automne", p: "Teintes chaudes et petits motifs de saison.", cta: "Voir la collection 🍂" },
    { h: "L'automne est arrivé", p: "Éponge moelleuse et couleurs feuille-morte à l'atelier.", cta: "" },
    { h: "Ça sent l'automne", p: "Champignons, écureuils et feuilles brodées de saison.", cta: "Je découvre" }]},
  { id: "hiver", nom: "Hiver", emoji: "❄️", emojis: ["❄️", "🧣", "☕"], titres: [
    { h: "Cocooning d'hiver", p: "Plaids et coussins brodés pour rester au chaud.", cta: "Collection hiver ❄️" },
    { h: "L'hiver au coin du fil", p: "Douceurs brodées et tissus tout doux pour la saison froide.", cta: "" },
    { h: "Bien au chaud ☺", p: "Flocons, tasses fumantes et petites laines brodées.", cta: "Je découvre" }]},
  { id: "broderie", nom: "Broderie de la semaine", emoji: "🧵", tambour: true, emojis: ["🦊", "🌻", "🐻", "🌸"], titres: [
    { h: "La broderie de la semaine", p: "Ce motif vous plaît ? Il se brode sur le support de votre choix.", cta: "Je choisis mon support 🧵" },
    { h: "Le motif du moment", p: "Bavoir, tote bag, torchon, trousse… vous choisissez le support !", cta: "Sur commande ☺" },
    { h: "Coup de cœur de l'atelier", p: "Une broderie, mille possibilités : dites-moi votre support préféré.", cta: "" }]},
  { id: "support", nom: "Motif + support au choix", emoji: "🪡", tambour: true, emojis: ["🌻", "🦋", "🍓"], titres: [
    { h: "Vous choisissez le support", p: "Bavoir · tote bag · torchon · trousse · serviette…", cta: "Je choisis 🧵" },
    { h: "Un motif, votre support", p: "La broderie s'invite où vous voulez — dites-moi tout.", cta: "Sur commande" },
    { h: "À votre idée ☺", p: "Ce motif brodé sur le support de votre choix, à votre prénom si vous voulez.", cta: "" }]},
  { id: "avantapres", nom: "Du motif à la pièce", emoji: "✂️", emojis: ["🧵", "🍼"], g2: true, titres: [
    { h: "Du motif… à la pièce finie", p: "À gauche la broderie, à droite sur son support : voilà comment naît une commande ☺", cta: "Sur commande 🧵" },
    { h: "Avant / après", p: "Le motif seul, puis brodé sur sa pièce — la magie de la personnalisation.", cta: "" },
    { h: "Comment naît une pièce", p: "Vous choisissez le motif et le support, je brode le reste ☺", cta: "Je commande" }]},
  { id: "nouveautes", nom: "Nouveautés", emoji: "🧺", emojis: ["🧺", "🍼", "👜", "🍳"], titres: [
    { h: "Les nouveautés de l'atelier", p: "Fraîchement sorties de la machine — toutes uniques, toutes brodées ici.", cta: "Voir la boutique ☺" },
    { h: "Ça vient de sortir !", p: "Les dernières pièces brodées viennent d'arriver en boutique.", cta: "Je découvre 🧵" },
    { h: "Nouveau à l'atelier", p: "De nouvelles pièces uniques vous attendent.", cta: "" }]},
];

const chargerImage = (src) => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
});

const arrondiCanvas = (ctx, x, y, w, h, r) => {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};

const ecrireCentre = (ctx, texte, x, y, maxL, interligne) => {
  const mots = (texte || "").split(" ");
  let ligne = "", yy = y;
  mots.forEach((m) => {
    const t = ligne ? ligne + " " + m : m;
    if (ctx.measureText(t).width > maxL && ligne) { ctx.fillText(ligne, x, yy); yy += interligne; ligne = m; }
    else ligne = t;
  });
  if (ligne) { ctx.fillText(ligne, x, yy); yy += interligne; }
  return yy;
};

async function dessinerPost(v, photosSrc, textes) {
  await document.fonts.load("700 80px Caveat");
  await document.fonts.load("300 30px Poppins");
  await document.fonts.load("600 28px Poppins");
  const T = 1080, hB = 300;
  const c = document.createElement("canvas");
  c.width = T; c.height = T;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFFDF8"; ctx.fillRect(0, 0, T, T);

  const superpose = v.position === "superpose";
  const photosY = v.position === "haut" ? hB : 0;
  const zone = superpose
    ? { x: 0, y: 0, w: T, h: T, r: 0 }
    : { x: 14, y: photosY + 14, w: T - 28, h: T - hB - 28, r: 18 };

  const imgs = [];
  for (const s of photosSrc) imgs.push(s ? await chargerImage(s) : null);
  const teintes = v.palette.photos;

  const casePhoto = (x, y, w, h, i) => {
    ctx.save();
    arrondiCanvas(ctx, x, y, w, h, zone.r); ctx.clip();
    const img = imgs[i];
    if (img) {
      const k = Math.max(w / img.width, h / img.height);
      ctx.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
    } else {
      ctx.fillStyle = teintes[i % 2]; ctx.fillRect(x, y, w, h);
      ctx.font = Math.round(Math.min(w, h) * 0.32) + "px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(v.emojis[i % v.emojis.length], x + w / 2, y + h / 2);
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
  };

  const g = 14;
  if (v.gabarit === "tambour") {
    const cx = T / 2, cy = zone.y + zone.h / 2, R = Math.min(zone.h, 640) / 2 - 30;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    const img = imgs[0];
    if (img) {
      const k = Math.max((2 * R) / img.width, (2 * R) / img.height);
      ctx.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k);
    } else {
      ctx.fillStyle = teintes[0]; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      ctx.font = "180px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(v.emojis[0], cx, cy); ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
    ctx.lineWidth = 26; ctx.strokeStyle = "#C89B6A";
    ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, 7); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = "#B0824F";
    ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, 7); ctx.stroke();
    ctx.fillStyle = "#B0824F"; ctx.fillRect(cx - 15, cy - R - 56, 30, 34);
  } else if (v.gabarit === "g1") {
    casePhoto(zone.x, zone.y, zone.w, zone.h, 0);
  } else if (v.gabarit === "g2") {
    const w = (zone.w - g) / 2;
    casePhoto(zone.x, zone.y, w, zone.h, 0); casePhoto(zone.x + w + g, zone.y, w, zone.h, 1);
  } else if (v.gabarit === "g3") {
    const w1 = (zone.w - g) * 2 / 3, w2 = zone.w - g - w1, h2 = (zone.h - g) / 2;
    casePhoto(zone.x, zone.y, w1, zone.h, 0);
    casePhoto(zone.x + w1 + g, zone.y, w2, h2, 1);
    casePhoto(zone.x + w1 + g, zone.y + h2 + g, w2, h2, 2);
  } else {
    const w = (zone.w - g) / 2, h = (zone.h - g) / 2;
    casePhoto(zone.x, zone.y, w, h, 0); casePhoto(zone.x + w + g, zone.y, w, h, 1);
    casePhoto(zone.x, zone.y + h + g, w, h, 2); casePhoto(zone.x + w + g, zone.y + h + g, w, h, 3);
  }

  const bandY = v.position === "haut" && !superpose ? 0 : T - hB;
  ctx.fillStyle = superpose ? "rgba(255,253,248,0.93)" : v.palette.bandeau;
  ctx.fillRect(0, bandY, T, hB);

  ctx.textAlign = "center";
  let ty = bandY + 88;
  ctx.fillStyle = "#6D071A"; ctx.font = "700 74px Caveat";
  ctx.fillText(v.emoji + " " + (textes.h || ""), T / 2, ty);
  ctx.font = "300 30px Poppins"; ctx.fillStyle = "#5E5257";
  ty = ecrireCentre(ctx, textes.p, T / 2, ty + 50, 880, 40);
  if (textes.cta) {
    ctx.font = "600 28px Poppins";
    const w = ctx.measureText(textes.cta).width + 60;
    arrondiCanvas(ctx, T / 2 - w / 2, ty - 12, w, 58, 29);
    ctx.fillStyle = "#6D071A"; ctx.fill();
    ctx.fillStyle = "#FFFFFF"; ctx.fillText(textes.cta, T / 2, ty + 26);
  }

  if (v.pointille) {
    ctx.strokeStyle = "rgba(109,7,26,0.4)"; ctx.lineWidth = 3;
    ctx.setLineDash([13, 11]); ctx.strokeRect(24, 24, T - 48, T - 48); ctx.setLineDash([]);
  }

  ctx.textAlign = "left";
  ctx.font = "700 46px Caveat";
  let wPil = ctx.measureText("Nath Point Brod ☺").width + 44;
  arrondiCanvas(ctx, 26, 26, wPil, 66, 33);
  ctx.fillStyle = "rgba(255,253,248,0.93)"; ctx.fill();
  ctx.fillStyle = "#6D071A"; ctx.fillText("Nath Point Brod ", 48, 72);
  ctx.fillStyle = "#E3C400"; ctx.fillText("☺", 48 + ctx.measureText("Nath Point Brod ").width, 72);
  ctx.fillStyle = "#6D071A"; ctx.font = "600 19px Poppins";
  const sousTxt = "B R O D E R I E   P E R S O N N A L I S É E";
  wPil = ctx.measureText(sousTxt).width + 36;
  arrondiCanvas(ctx, 26, 102, wPil, 36, 18);
  ctx.fillStyle = "rgba(255,253,248,0.9)"; ctx.fill();
  ctx.fillStyle = "#6D071A"; ctx.fillText(sousTxt, 44, 127);
  ctx.textAlign = "center";

  return c.toDataURL("image/png");
}

/* ------------------------------------------------------------------ */

function ApercuPost({ v, photos, textes, grand }) {
  const nb = NB_PHOTOS_TPL[v.gabarit];
  const cases = [];
  for (let i = 0; i < nb; i++) {
    const src = photos && photos[i];
    cases.push(
      <div key={i} className="tpl-ph" style={src ? {} : { background: v.palette.photos[i % 2] }}>
        {src ? <img src={src} alt="" /> : <span>{v.emojis[i % v.emojis.length]}</span>}
      </div>
    );
  }
  const zone = v.gabarit === "tambour"
    ? <div className="tpl-tambour-wrap"><div className="tpl-tambour">{cases}</div></div>
    : <div className={"tpl-photos " + v.gabarit}>{cases}</div>;
  const bandeau = (
    <div className="tpl-bandeau" style={{ background: v.position === "superpose" ? "rgba(255,253,248,0.93)" : v.palette.bandeau }}>
      <h3>{v.emoji} {textes.h}</h3>
      <p>{textes.p}</p>
      {textes.cta ? <span className="tpl-cta">{textes.cta}</span> : null}
    </div>
  );
  return (
    <div className={"tpl-post " + v.position + (v.pointille ? " pointille" : "") + (grand ? " grand" : "")}>
      <div className="tpl-logo">Nath Point Brod<em>☺</em></div>
      <div className="tpl-souslogo">BRODERIE PERSONNALISÉE</div>
      {v.position === "haut" ? <>{bandeau}{zone}</> : <>{zone}{bandeau}</>}
    </div>
  );
}

function Logo({ petit }) {
  return (
    <div className={"logo" + (petit ? " petit" : "")}>
      <svg className="rayons" viewBox="0 0 40 30" aria-hidden="true">
        <g stroke="#F3D617" strokeWidth="3" strokeLinecap="round">
          <line x1="6" y1="24" x2="12" y2="18" /><line x1="16" y1="16" x2="19" y2="8" /><line x1="28" y1="14" x2="34" y2="8" />
        </g>
      </svg>
      <div className="logo-script">Nath Point <span className="logo-brod">Brod</span><span className="smiley">☺</span></div>
      <div className="logo-artisan">Une broderie pour chaque envie</div>
    </div>
  );
}

function Champ({ label, suffixe, ...props }) {
  return (
    <div className="champ-bloc">
      <label className="label">{label}</label>
      <div className="champ-ligne">
        <input className="champ" {...props} />
        {suffixe && <span className="suffixe">{suffixe}</span>}
      </div>
    </div>
  );
}

function Stepper({ valeur, onChange }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(0, valeur - 1))}>−</button>
      <span>{valeur}</span>
      <button onClick={() => onChange(valeur + 1)}>+</button>
    </div>
  );
}

/* ================================================================== */

function NathPointBrod() {
  /* ---------- connexion & navigation ---------- */
  const [utilisateur, setUtilisateur] = useState(null);
  const [enAtelier, setEnAtelier] = useState(window.location.hash === "#atelier");
  const [authForm, setAuthForm] = useState({ email: "", mdp: "" });
  const [authErreur, setAuthErreur] = useState("");
  const [toast, setToast] = useState(null);
  const montrerToast = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const [apparence, setApparence] = useState(() => loadAppearancePrefs());
  const majApparence = (suivant) => { setApparence(suivant); saveAppearancePrefs(suivant); };

  useEffect(() => auth.onAuthStateChanged((u) => setUtilisateur(u)), []);
  useEffect(() => {
    const f = () => setEnAtelier(window.location.hash === "#atelier");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);

  /* ---------- données temps réel ---------- */
  const [articles, setArticles] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [marches, setMarches] = useState([]);
  const [reservations, setReservations] = useState([]);

  useEffect(() => {
    const col = db.collection("articles");
    const requete = utilisateur ? col : col.where("statut", "in", ["publié", "réservé"]);
    return requete.onSnapshot(
      (s) => { setArticles(s.docs.map((d) => ({ id: d.id, ...d.data() }))); setChargement(false); },
      (e) => { console.error("Lecture articles : " + e.message); setChargement(false); }
    );
  }, [utilisateur]);

  useEffect(() => db.collection("marches").onSnapshot(
    (s) => setMarches(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (e) => console.error("Lecture marchés : " + e.message)
  ), []);

  useEffect(() => {
    if (!utilisateur) { setReservations([]); return; }
    return db.collection("reservations").orderBy("quand", "desc").onSnapshot(
      (s) => setReservations(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error("Lecture réservations : " + e.message)
    );
  }, [utilisateur]);

  useEffect(() => {
    if (!utilisateur) { setContacts([]); return; }
    return db.collection("contacts").onSnapshot(
      (s) => setContacts(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error("Lecture contacts : " + e.message)
    );
  }, [utilisateur]);

  /* ---------- réglages (référentiels) ---------- */
  const [categories, setCategories] = useState(CONFIG_DEFAUT.categories);
  const [tissusRef, setTissusRef] = useState(CONFIG_DEFAUT.tissus);
  const [supportsRef, setSupportsRef] = useState(CONFIG_DEFAUT.supports);
  const [accRef, setAccRef] = useState(CONFIG_DEFAUT.accessoires);
  const [intisseRef, setIntisseRef] = useState(CONFIG_DEFAUT.intisses);
  const [bobinesRef, setBobinesRef] = useState(CONFIG_DEFAUT.bobines);
  const [canette, setCanette] = useState(CONFIG_DEFAUT.canette);
  const [charges, setCharges] = useState(CONFIG_DEFAUT.charges);
  const [urssafPct, setUrssafPct] = useState(CONFIG_DEFAUT.urssafPct);

  useEffect(() => {
    if (!utilisateur) return;
    const doc = db.collection("referentiels").doc("config");
    return doc.onSnapshot((s) => {
      if (!s.exists) { doc.set(CONFIG_DEFAUT); return; }
      const c = s.data();
      if (c.categories) setCategories(c.categories);
      if (c.tissus) setTissusRef(c.tissus);
      if (c.supports) setSupportsRef(c.supports);
      if (c.accessoires) {
        let acc = c.accessoires;
        if (acc.some((a) => a.nom.toLowerCase().includes("fermeture") && a.mode === "piece")) {
          acc = acc.map((a) => a.nom.toLowerCase().includes("fermeture") && a.mode === "piece"
            ? { ...a, mode: "metre", largeur: a.largeur || 3 } : a);
          db.collection("referentiels").doc("config").set({ accessoires: acc }, { merge: true });
        }
        setAccRef(acc);
      }
      if (c.intisses) setIntisseRef(c.intisses);
      if (c.bobines) setBobinesRef(c.bobines);
      if (c.canette) setCanette(c.canette);
      if (c.charges) setCharges(c.charges);
      if (c.urssafPct) setUrssafPct(c.urssafPct);
    }, (e) => console.error("Lecture réglages : " + e.message));
  }, [utilisateur]);

  /* écritures des réglages, regroupées (évite un envoi par frappe) */
  const attente = useRef({ patch: {}, minuteur: null });
  const persister = (cle, valeur) => {
    if (!auth.currentUser) return;
    const a = attente.current;
    a.patch[cle] = valeur;
    clearTimeout(a.minuteur);
    a.minuteur = setTimeout(() => {
      db.collection("referentiels").doc("config").set(a.patch, { merge: true })
        .catch((e) => console.error("Sauvegarde réglages : " + e.message));
      a.patch = {};
    }, 800);
  };

  /* ---------- boutique ---------- */
  const [filtre, setFiltre] = useState("Tout");
  const [fiche, setFiche] = useState(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [editionId, setEditionId] = useState(null);
  const [editForm, setEditForm] = useState({ nom: "", dims: "", prix: "", categorie: "" });
  const [recadrage, setRecadrage] = useState(null); // { articleId, src, w, h, zoom, x, y }
  const glisser = useRef(null);
  const [resaPour, setResaPour] = useState(null);
  const [form, setForm] = useState({ nomF: "", prenom: "", tel: "", email: "", nlOk: false, retrait: "", creneauJour: "", creneauHeure: "" });
  const [erreur, setErreur] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [mentionsOuvertes, setMentionsOuvertes] = useState(false);

  /* ---------- gestion ---------- */
  const [ongletG, setOngletG] = useState("creer");
  const [resaVue, setResaVue] = useState("encours");
  const [resaOuvertes, setResaOuvertes] = useState({});
  const [sousEcran, setSousEcran] = useState("choix");
  const [etape, setEtape] = useState(0);
  const [nvMarche, setNvMarche] = useState({ date: "", lieu: "" });
  const [nvVac, setNvVac] = useState({ debut: "", fin: "" });
  const [recherche, setRecherche] = useState("");
  const [canalPour, setCanalPour] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [nlTitre, setNlTitre] = useState("Les nouveautés du mois");
  const [nlMessage, setNlMessage] = useState("Bonjour ! Voici quelques pièces sorties de l’atelier récemment — toutes brodées ici, toutes uniques. Un coup de cœur ? Elles sont à retrouver sur la boutique.");
  const [nlSel, setNlSel] = useState(null); // null = sélection par défaut (30 derniers jours)
  const [sousNews, setSousNews] = useState("post"); // "post" | "nl"
  const [nvOcc, setNvOcc] = useState(null);
  const [nvVariantes, setNvVariantes] = useState([]);
  const [nvChoix, setNvChoix] = useState(null);
  const [nvTextes, setNvTextes] = useState({ h: "", p: "", cta: "" });
  const [nvPhotos, setNvPhotos] = useState([]);
  const [generationEnCours, setGenerationEnCours] = useState(false);

  /* ---------- pièce en cours ---------- */
  const [nomPiece, setNomPiece] = useState("");
  const [descPiece, setDescPiece] = useState("");
  const [prixDirect, setPrixDirect] = useState("");
  const [categorie, setCategorie] = useState(CONFIG_DEFAUT.categories[0]);
  const [dimsArticle, setDimsArticle] = useState("");
  const [tissuNom, setTissuNom] = useState("");
  const [baseMode, setBaseMode] = useState("tissu");
  const [supportNom, setSupportNom] = useState("");
  const [formSupport, setFormSupport] = useState(null);
  const [dims, setDims] = useState({ largeur: 40, hauteur: 26 });
  const [accUsage, setAccUsage] = useState({});
  const [brod, setBrod] = useState({ bobine: "Bobine 1000 m", points: 8000, largeur: 8, hauteur: 6, consoSup: 5, consoCan: 3.5 });
  const [intisseUsage, setIntisseUsage] = useState({});
  const [margePct, setMargePct] = useState(40);
  const [formCat, setFormCat] = useState(null);
  const [formTissu, setFormTissu] = useState(null);
  const [formAcc, setFormAcc] = useState(null);
  const [formIntisse, setFormIntisse] = useState(null);

  /* ---------- calculs du chiffrage ---------- */
  const tissuSel = tissusRef.find((t) => t.nom === tissuNom) || tissusRef[0];
  const surfaceM2 = ((dims.largeur || 0) / 100) * ((dims.hauteur || 0) / 100);
  const coutTissu = tissuSel ? surfaceM2 * (tissuSel.prixMetre / (tissuSel.laize / 100)) : 0;
  const supportSel = supportsRef.find((s) => s.nom === supportNom) || supportsRef[0];
  const coutBase = baseMode === "support" ? (supportSel ? Number(supportSel.prix) || 0 : 0) : coutTissu;
  const coutAccessoires = Object.entries(accUsage).reduce((s, [nom, q]) => {
    const a = accRef.find((x) => x.nom === nom);
    return !a || !q ? s : s + (a.mode === "piece" ? q * a.prix : (q / 100) * a.prix);
  }, 0);
  const bobineSel = bobinesRef.find((b) => b.nom === brod.bobine) || bobinesRef[0];
  const prixMetreFil = bobineSel ? bobineSel.prix / bobineSel.longueur : 0;
  const prixMetreCanette = canette.longueur ? canette.prix / canette.longueur : 0;
  const metresFilSup = ((brod.points || 0) / 1000) * (brod.consoSup || 0);
  const metresFilCan = ((brod.points || 0) / 1000) * (brod.consoCan || 0);
  const coutFil = metresFilSup * prixMetreFil + metresFilCan * prixMetreCanette;
  const coutIntisses = Object.entries(intisseUsage).reduce((s, [nom, cm]) => {
    const i = intisseRef.find((x) => x.nom === nom);
    return i && cm ? s + (cm / 100) * i.prixMetre : s;
  }, 0);
  const minutesBroderie = (brod.points || 0) / VITESSE_BRODERIE;
  const minutesTotal = minutesBroderie + (charges.confectionMin || 0);
  const heures = minutesTotal / 60;
  const coutSalaire = heures * (charges.salaire || 0);
  const coutMachine = heures * ((charges.electricite || 0) + (charges.usure || 0));
  const coutRevient = coutBase + coutAccessoires + coutFil + coutIntisses + coutSalaire + coutMachine;
  const prixAvantUrssaf = margePct < 100 ? coutRevient / (1 - margePct / 100) : coutRevient;
  const prixFinal = urssafPct < 100 ? prixAvantUrssaf / (1 - urssafPct / 100) : prixAvantUrssaf;
  const montantUrssaf = prixFinal * (urssafPct / 100);
  const benefice = prixAvantUrssaf - coutRevient;

  /* ---------- actions ---------- */
  const genererRef = (cat) => {
    const prefixe = cat.normalize("NFD").replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase() || "ART";
    const numero = articles.filter((p) => p.ref && p.ref.startsWith(prefixe)).length + 1;
    return prefixe + "-" + String(numero).padStart(3, "0");
  };

  const nouvellePiece = () => {
    setNomPiece(""); setCategorie(categories[0]); setDimsArticle("");
    setTissuNom(tissusRef[0] ? tissusRef[0].nom : ""); setDims({ largeur: 40, hauteur: 26 });
    setBaseMode("tissu"); setSupportNom(supportsRef[0] ? supportsRef[0].nom : ""); setFormSupport(null);
    setAccUsage({}); setIntisseUsage({});
    setBrod({ bobine: bobinesRef[0] ? bobinesRef[0].nom : "", points: 8000, largeur: 8, hauteur: 6, consoSup: 5, consoCan: 3.5 });
    setEtape(0); setSousEcran("assistant");
  };

  const chargerPiece = (p) => {
    setNomPiece(p.nom); setCategorie(p.categorie); setDimsArticle(p.dims || "");
    if (p.chiffrage) {
      setTissuNom(p.chiffrage.tissuNom); setDims({ ...p.chiffrage.dims });
      setBaseMode(p.chiffrage.baseMode || "tissu"); setSupportNom(p.chiffrage.supportNom || (supportsRef[0] ? supportsRef[0].nom : ""));
      setAccUsage({ ...p.chiffrage.accUsage }); setIntisseUsage({ ...p.chiffrage.intisseUsage });
      setBrod({ ...p.chiffrage.brod }); setMargePct(p.chiffrage.margePct || 40);
    }
    setEtape(0); setSousEcran("assistant");
    montrerToast("Modèle chargé — tout reste modifiable");
  };

  const CLE_BROUILLON = "npb_brouillon_direct";
  const sauverBrouillonDirect = (nom, desc, prix, cat) => {
    try { localStorage.setItem(CLE_BROUILLON, JSON.stringify({ nom, desc, prix, cat })); } catch (e) {}
  };
  const restaurerBrouillonDirect = () => {
    try {
      const b = JSON.parse(localStorage.getItem(CLE_BROUILLON) || "null");
      if (b) {
        if (b.nom) setNomPiece(b.nom);
        if (b.desc) setDescPiece(b.desc);
        if (b.prix) setPrixDirect(b.prix);
        if (b.cat) setCategorie(b.cat);
        if (b.nom || b.prix) montrerToast("Brouillon récupéré — reprends où tu t'étais arrêtée ☺");
      }
    } catch (e) {}
  };
  const enregistrerDirect = () => {
    if (!nomPiece.trim()) { montrerToast("Donne un nom à la pièce"); return; }
    const p = parseFloat(String(prixDirect).replace(",", "."));
    if (!p || p <= 0) { montrerToast("Indique un prix de vente"); return; }
    const ref = genererRef(categorie);
    db.collection("articles").add({
      ref, statut: "attente", photo: null, emoji: "🧵", fond: FONDS[articles.length % 2],
      nom: nomPiece.trim(), categorie, dims: "—", description: descPiece.trim(),
      tissu: "", prix: Math.round(p * 10) / 10, cree: Date.now(),
    }).then(() => {
      try { localStorage.removeItem(CLE_BROUILLON); } catch (e) {}
      montrerToast("« " + nomPiece.trim() + " » enregistrée — ajoute la photo dans Publier");
      setNomPiece(""); setDescPiece(""); setPrixDirect("");
      setSousEcran("choix"); setOngletG("publier");
    }).catch((e) => montrerToast("Erreur : " + e.message));
  };

  const enregistrer = () => {
    const ref = genererRef(categorie);
    db.collection("articles").add({
      ref, statut: "attente", photo: null, emoji: "🧵", fond: FONDS[articles.length % 2],
      nom: nomPiece || "Pièce sans nom", categorie, dims: dimsArticle || "—",
      tissu: baseMode === "support" ? (supportSel ? supportSel.nom : "") : (tissuSel ? tissuSel.nom : ""), prix: Math.round(prixFinal * 10) / 10,
      chiffrage: { tissuNom, dims, accUsage, intisseUsage, brod, margePct, baseMode, supportNom }, cree: Date.now(),
    }).then(() => {
      montrerToast("« " + (nomPiece || "Pièce") + " » pré-enregistrée — réf. " + ref);
      setSousEcran("choix"); setOngletG("publier");
    }).catch((e) => montrerToast("Erreur : " + e.message));
  };

  const ajouterPhoto = (article, fichier) => {
    compresserPhoto(fichier).then((base64) => {
      const photos = [...(article.photos || (article.photo ? [article.photo] : [])), base64];
      if (photos.length > 4) { montrerToast("4 photos maximum par article"); return; }
      const total = photos.reduce((s, p) => s + p.length, 0);
      if (total > 900000) { montrerToast("Trop lourd — retirez d'abord une photo"); return; }
      db.collection("articles").doc(article.id).update({ photos, photo: photos[0] })
        .then(() => montrerToast("Photo ajoutée (" + tailleKo(base64) + " Ko)"))
        .catch((e) => montrerToast("Erreur : " + e.message));
    }).catch((e) => montrerToast("Photo : " + e.message));
  };

  const retirerPhoto = (article, index) => {
    const photos = (article.photos || []).filter((_, i) => i !== index);
    db.collection("articles").doc(article.id).update({ photos, photo: photos[0] || null })
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const ajouterPhotoBase64 = (articleId, base64) => {
    const article = articles.find((x) => x.id === articleId);
    if (!article) return;
    const photos = [...(article.photos || (article.photo ? [article.photo] : [])), base64];
    if (photos.length > 4) { montrerToast("4 photos maximum par article"); return; }
    const total = photos.reduce((s, p) => s + p.length, 0);
    if (total > 900000) { montrerToast("Trop lourd — retirez d'abord une photo"); return; }
    db.collection("articles").doc(articleId).update({ photos, photo: photos[0] })
      .then(() => montrerToast("Photo ajoutée (" + tailleKo(base64) + " Ko)"))
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const chargerImage = (fichier, onOk) => {
    if (!fichier || !/^image\//.test(fichier.type || "")) { montrerToast("Choisissez une photo (JPEG ou PNG)"); return; }
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const img = new Image();
      img.onload = () => onOk(lecteur.result, img.width, img.height);
      img.onerror = () => montrerToast("Cette photo n'a pas pu être ouverte — réessayez avec une autre (format JPEG conseillé)");
      img.src = lecteur.result;
    };
    lecteur.onerror = () => montrerToast("Lecture de la photo impossible — réessayez");
    lecteur.readAsDataURL(fichier);
  };

  const ouvrirRecadrage = (article, fichier) => {
    chargerImage(fichier, (src, w, h) => setRecadrage({ articleId: article.id, src, w, h, zoom: 1, x: null, y: null }));
  };

  const ouvrirRecadrageLocal = (slot, fichier) => {
    chargerImage(fichier, (src, w, h) => setRecadrage({ slot, src, w, h, zoom: 1, x: null, y: null }));
  };

  const validerRecadrage = (entiere) => {
    const r = recadrage;
    const img = new Image();
    img.onload = () => {
      const cote = 900;
      const c = document.createElement("canvas");
      c.width = cote; c.height = cote;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, cote, cote);
      if (entiere) {
        const k = Math.min(cote / r.w, cote / r.h);
        ctx.drawImage(img, (cote - r.w * k) / 2, (cote - r.h * k) / 2, r.w * k, r.h * k);
      } else {
        const S = 300, F = cote / S;
        const echelle = (S / Math.min(r.w, r.h)) * r.zoom;
        const dw = r.w * echelle, dh = r.h * echelle;
        const x = r.x === null ? (S - dw) / 2 : r.x;
        const y = r.y === null ? (S - dh) / 2 : r.y;
        ctx.drawImage(img, x * F, y * F, dw * F, dh * F);
      }
      try { ameliorerPhoto(ctx, cote); } catch (e) { /* photo inchangée si souci */ }
      let sortie = c.toDataURL("image/jpeg", 0.68);
      if (sortie.length > 350000) sortie = c.toDataURL("image/jpeg", 0.5);
      if (r.articleId) {
        ajouterPhotoBase64(r.articleId, sortie);
      } else {
        setNvPhotos((prev) => {
          const next = [...prev];
          next[r.slot] = sortie;
          return next;
        });
      }
      setRecadrage(null);
    };
    img.src = r.src;
  };

  const publier = (article) => {
    db.collection("articles").doc(article.id).update({ statut: "publié", datePub: Date.now() })
      .then(() => montrerToast(article.ref + " publié — visible en boutique"))
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const vendre = (article, canal) => {
    db.collection("articles").doc(article.id).update({ statut: "vendu", canal })
      .then(() => { setCanalPour(null); montrerToast(article.ref + " vendu (" + canal.toLowerCase() + ")"); })
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const supprimerArticle = (article) => {
    if (!window.confirm("Supprimer définitivement « " + article.nom + " » (" + article.ref + ") ?")) return;
    db.collection("articles").doc(article.id).delete()
      .then(() => montrerToast(article.ref + " supprimé"))
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const confirmerResa = () => {
    if (!form.nomF.trim() || !form.prenom.trim() || !form.tel.trim() || !form.email.includes("@")) {
      setErreur("Merci de remplir nom, prénom, téléphone et email."); return;
    }
    if (enVacances) { setErreur("Les réservations sont en pause pendant les congés de l'atelier — à très vite !"); return; }
    if (!form.retrait) { setErreur("Choisissez un lieu de retrait."); return; }
    if (!form.creneauJour || !form.creneauHeure) { setErreur("Choisissez le jour et l'heure de votre passage."); return; }
    setEnvoiEnCours(true);
    const lieuChoisi = LIEUX[form.retrait];
    const artDoc = db.collection("articles").doc(resaPour.id);
    const resDoc = db.collection("reservations").doc();
    const quand = Date.now();
    db.runTransaction((t) => t.get(artDoc).then((s) => {
      if (!s.exists || s.data().statut !== "publié") throw new Error("Cette pièce vient d" + "'" + "être réservée par quelqu" + "'" + "un d" + "'" + "autre.");
      t.update(artDoc, { statut: "réservé" });
      t.set(resDoc, {
        articleId: resaPour.id, articleRef: resaPour.ref, articleNom: resaPour.nom, prix: resaPour.prix,
        nomF: form.nomF.trim(), prenom: form.prenom.trim(), tel: form.tel.trim(), email: form.email.trim(),
        nlOk: form.nlOk, retrait: form.retrait, quand, dateLimite: quand + DUREE_RESA_JOURS * 86400000,
        creneau: {
          jour: form.creneauJour, heure: form.creneauHeure,
          lieuNom: lieuChoisi.nom, lieuAdresse: lieuChoisi.adresse, lieuHoraires: lieuChoisi.horaires,
        },
      });
    })).then(() => {
      if (form.nlOk) {
        const idContact = form.email.trim().toLowerCase().replace(/[\/#?\[\]]/g, "_");
        db.collection("contacts").doc(idContact)
          .set({ email: form.email.trim().toLowerCase(), prenom: form.prenom.trim(), quand })
          .catch(() => {}); // adresse déjà connue : rien à faire
      }
      if (!SERVICE_MAILS.includes("REMPLACE")) {
        fetch(SERVICE_MAILS + "/api/reservation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: resDoc.id }),
        }).catch(() => {}); // l'email est un bonus : son échec ne bloque jamais la réservation
      }
      setConfirmation({ ...resaPour, quand, creneau: { jour: form.creneauJour, heure: form.creneauHeure, lieuNom: lieuChoisi.nom, lieuAdresse: lieuChoisi.adresse } });
      setResaPour(null); setFiche(null); setErreur("");
      setForm({ nomF: "", prenom: "", tel: "", email: "", nlOk: false, retrait: "", creneauJour: "", creneauHeure: "" });
    }).catch((e) => setErreur(e.message))
      .finally(() => setEnvoiEnCours(false));
  };

  const traiterResa = (r, remise) => {
    const lot = db.batch();
    if (r.articleId) {
      lot.update(db.collection("articles").doc(r.articleId),
        remise ? { statut: "vendu", canal: "Réservation" } : { statut: "publié" });
    }
    lot.update(db.collection("reservations").doc(r.id), { statut: remise ? "remise" : "annulée", traiteLe: Date.now() });
    lot.commit()
      .then(() => montrerToast(remise ? "Pièce remise — vente enregistrée et archivée" : "Réservation annulée — pièce de retour en boutique"))
      .catch((e) => montrerToast("Erreur : " + e.message));
  };

  const seConnecter = () => {
    setAuthErreur("");
    auth.signInWithEmailAndPassword(authForm.email.trim(), authForm.mdp)
      .catch(() => setAuthErreur("Email ou mot de passe incorrect."));
  };

  /* ---------- générateur de posts & newsletter ---------- */
  const tirerVariantes = (occ) => {
    const prochain = marchesAVenir[0];
    const remplacer = (s) => s
      .replace(/\[date\]/g, prochain ? dateFR(prochain.date) : "dimanche prochain")
      .replace(/\[lieu\]/g, prochain ? prochain.lieu : "au marché");
    const arr = [];
    for (let i = 0; i < 12; i++) {
      const t = auHasard(occ.titres);
      const gab = occ.tambour ? (Math.random() < 0.6 ? "tambour" : auHasard(GABARITS_TPL))
        : occ.g2 ? "g2" : auHasard(GABARITS_TPL);
      arr.push({
        gabarit: gab, palette: auHasard(PALETTES_TPL),
        position: gab === "tambour" ? "bas" : auHasard(POSITIONS_TPL),
        pointille: Math.random() < 0.35,
        emoji: occ.emoji, emojis: occ.emojis,
        titre: { h: remplacer(t.h), p: remplacer(t.p), cta: t.cta },
      });
    }
    return arr;
  };

  const ouvrirOccasion = (occ) => { setNvOcc(occ); setNvChoix(null); setNvVariantes(tirerVariantes(occ)); };
  const choisirVariante = (v) => {
    setNvChoix(v); setNvTextes({ ...v.titre });
    setNvPhotos(new Array(NB_PHOTOS_TPL[v.gabarit]).fill(null));
  };
  const telechargerPost = async () => {
    setGenerationEnCours(true);
    try {
      const url = await dessinerPost(nvChoix, nvPhotos, nvTextes);
      const a = document.createElement("a");
      a.href = url; a.download = "nathpointbrod-" + nvOcc.id + ".png"; a.click();
      montrerToast("Image téléchargée — prête pour les réseaux ☺");
    } catch (e) { montrerToast("Erreur : " + e.message); }
    finally { setGenerationEnCours(false); }
  };

  const piecesNewsletter = articles
    .filter((a) => (a.statut === "publié" || a.statut === "réservé") && a.photo)
    .sort((a, b) => (b.datePub || 0) - (a.datePub || 0));
  const selectionNl = nlSel || (() => {
    const defaut = {};
    piecesNewsletter.slice(0, 6).forEach((p) => { defaut[p.id] = true; });
    return defaut;
  })();

  const genererNlHTML = () => {
    const pieces = piecesNewsletter.filter((p) => selectionNl[p.id]);
    const cartes = pieces.map((p) =>
      '<td width="50%" style="padding:6px"><div style="background:#FFFDF8;border-radius:10px;overflow:hidden;text-align:center">' +
      '<img src="' + p.photo + '" width="100%" style="display:block" alt="" />' +
      '<div style="font:600 13px Arial;color:#3A3234;padding:8px 6px 2px">' + p.nom + "</div>" +
      '<div style="font:600 13px Arial;color:#6D071A;padding-bottom:10px">' + eur(p.prix) + "</div></div></td>"
    );
    let lignes = "";
    for (let i = 0; i < cartes.length; i += 2) {
      lignes += "<tr>" + cartes[i] + (cartes[i + 1] || "<td></td>") + "</tr>";
    }
    return '<div style="max-width:560px;margin:0 auto;background:#fff;font-family:Arial,sans-serif;color:#3A3234">' +
      '<div style="text-align:center;padding:18px 10px;border-bottom:2px dashed #6D071A">' +
      '<div style="font-size:26px;font-weight:bold;color:#6D071A">Nath Point Brod <span style="color:#F3D617">&#9786;</span></div>' +
      '<div style="font-size:10px;letter-spacing:3px;color:#6D071A">BRODERIE PERSONNALIS&Eacute;E</div></div>' +
      '<h2 style="text-align:center;color:#6D071A;font-size:22px;margin:16px 10px 6px">' + nlTitre + "</h2>" +
      '<p style="text-align:center;font-size:13px;line-height:1.6;color:#5E5257;margin:0 24px 12px">' + nlMessage + "</p>" +
      '<table width="100%" cellpadding="0" cellspacing="0">' + lignes + "</table>" +
      '<div style="text-align:center;margin:16px"><a href="' + window.location.origin + window.location.pathname +
      '" style="background:#6D071A;color:#fff;text-decoration:none;font:600 13px Arial;border-radius:999px;padding:10px 22px;display:inline-block">Voir toutes les cr&eacute;ations sur la boutique</a></div>' +
      '<p style="text-align:center;font-size:10px;color:#A09A8C;padding-bottom:16px">Vous recevez cet email car vous avez accept&eacute; la newsletter de Nath Point Brod. Pour vous d&eacute;sinscrire, r&eacute;pondez simplement &laquo;&nbsp;stop&nbsp;&raquo;.</p></div>';
  };

  const telechargerNl = () => {
    const blob = new Blob(["<!DOCTYPE html><html><head><meta charset='utf-8'></head><body style='margin:0;background:#F2EEE6;padding:14px'>" + genererNlHTML() + "</body></html>"], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "newsletter-nathpointbrod.html"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    montrerToast("Newsletter téléchargée (.html)");
  };

  const copierNewsletter = async () => {
    const html = genererNlHTML();
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([nlTitre + "\n\n" + nlMessage], { type: "text/plain" }),
      })]);
      montrerToast("Newsletter copiée — collez-la dans un nouvel email ☺");
    } catch (e) { telechargerNl(); }
  };

  const copierAdresses = () => {
    navigator.clipboard.writeText(contacts.map((c) => c.email).join(", "))
      .then(() => montrerToast(contacts.length + " adresse(s) copiée(s) — à coller en Cci"))
      .catch(() => montrerToast("Copie impossible sur ce navigateur"));
  };

  const publies = articles.filter((a) => a.statut === "publié" || a.statut === "réservé");
  const catsBoutique = ["Tout", ...new Set(publies.map((a) => a.categorie))];
  const visibles = filtre === "Tout" ? publies : publies.filter((a) => a.categorie === filtre);
  const marchesAVenir = marches.filter((m) => m.type !== "vacances" && m.date >= AUJOURDHUI).sort((a, b) => a.date.localeCompare(b.date));
  const vacances = marches.find((m) => m.type === "vacances" && m.fin >= AUJOURDHUI) || null;
  const enVacances = !!(vacances && vacances.debut <= AUJOURDHUI);
  const reprise = vacances ? new Date(new Date(vacances.fin + "T12:00:00").getTime() + 86400000) : null;
  const enAttente = articles.filter((a) => a.statut === "attente");

  /* ================================================================ */

  return (
    <div
      className={"app" + (enAtelier && utilisateur ? " app-atelier" : "")}
      data-npb-size={apparence.fontSize !== "normal" ? apparence.fontSize : undefined}
      data-npb-font={apparence.fontFamily !== "poppins" ? apparence.fontFamily : undefined}
      data-npb-weight={apparence.fontWeight !== "normal" ? apparence.fontWeight : undefined}
      data-npb-contrast={apparence.contrast !== "normal" ? apparence.contrast : undefined}
      data-npb-buttons={apparence.buttonSize !== "normal" ? apparence.buttonSize : undefined}
      data-npb-spacing={apparence.spacing !== "normal" ? apparence.spacing : undefined}
    >
      <OfflineIndicator />
{/* ================= CONNEXION ATELIER ================= */}
      {enAtelier && !utilisateur && (
        <main className="contenu pin-ecran">
          <Logo petit />
          <p className="aide" style={{ textAlign: "center", marginTop: 18 }}>Espace réservé à l’atelier.</p>
          <div style={{ maxWidth: 320, margin: "0 auto", textAlign: "left" }}>
            <label className="label">Email</label>
            <input className="champ" type="email" inputMode="email" autoFocus value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
            <label className="label">Mot de passe</label>
            <input className="champ" type="password" value={authForm.mdp}
              onChange={(e) => setAuthForm({ ...authForm, mdp: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && seConnecter()} />
            {authErreur && <div className="erreur">{authErreur}</div>}
            <button className="btn-principal" onClick={seConnecter}>Se connecter</button>
          </div>
          <button className="retour-lien" style={{ display: "block", margin: "18px auto 0" }}
            onClick={() => { window.location.hash = ""; }}>← Retour à la boutique</button>
        </main>
      )}

      {/* ================= BOUTIQUE ================= */}
      {!enAtelier && (
        <>
          <header
            className="entete"
            onClick={(e) => {
              // Accès discret pour Nathalie : 3 clics rapides sur le logo ouvre l'Atelier (invisible pour les clientes)
              const el = e.currentTarget;
              const now = Date.now();
              const prev = Number(el.dataset.tapTs || 0);
              const count = now - prev < 650 ? Number(el.dataset.tapCount || 0) + 1 : 1;
              el.dataset.tapTs = String(now);
              el.dataset.tapCount = String(count);
              if (count >= 3) {
                el.dataset.tapCount = "0";
                window.location.hash = "#atelier";
              }
            }}
          >
            <Logo />
          </header>
          <div className="bandeau">
            Chaque pièce est unique et déjà confectionnée. Un coup de cœur&nbsp;?
            Réservez-la : elle est <strong>mise de côté 1 semaine</strong>, sans paiement en ligne.
          </div>

          {vacances && (
            <div className="bandeau-vacances">
              {enVacances ? (
                <>🌴 <strong>L’atelier fait une petite pause jusqu’au {dateFR(vacances.fin)}</strong> — les réservations en ligne reprennent le {reprise && dateFR(isoLocal(reprise))}. En attendant, retrouvez plein de pièces Nath Point Brod à <strong>La Grande Louve</strong>, boutique d’artisans créateurs, 41 Grande Rue à Belley ☺</>
              ) : (
                <>🌴 L’atelier sera en pause du <strong>{dateFR(vacances.debut)}</strong> au <strong>{dateFR(vacances.fin)}</strong> — les retraits reprendront ensuite. Pendant les congés, retrouvez les pièces Nath Point Brod à <strong>La Grande Louve</strong>, 41 Grande Rue à Belley ☺</>
              )}
            </div>
          )}
          {marchesAVenir.length > 0 && (
            <div className="marches-bloc">
              <div className="marches-titre">☀️ Retrouvez-nous prochainement</div>
              {marchesAVenir.map((m) => (
                <div key={m.id} className="marche-ligne">
                  <span className="marche-date">{dateFR(m.date)}</span>
                  <span className="marche-lieu">{m.lieu}</span>
                </div>
              ))}
            </div>
          )}

          <div className="chips">
            {catsBoutique.map((c) => (
              <button key={c} className={"chip" + (filtre === c ? " actif" : "")} onClick={() => setFiltre(c)}>{c}</button>
            ))}
          </div>

          <main className="grille">
            {chargement && <div className="vide-msg" style={{ gridColumn: "1 / -1" }}>Chargement de la boutique…</div>}
            {!chargement && visibles.length === 0 && (
              <div className="vide-msg" style={{ gridColumn: "1 / -1" }}>
                Les créations arrivent bientôt dans la boutique ☺<br />
                Retrouvez-nous en attendant sur les marchés et en magasin à Belley.
              </div>
            )}
            {visibles.map((a) => {
              const prise = a.statut === "réservé";
              return (
                <article key={a.id} className={"carte" + (prise ? " prise" : "")} onClick={() => { if (!prise) { setFiche(a); setPhotoIdx(0); } }}>
                  <div className="photo" style={{ background: a.fond }}>
                    {a.photo ? <img src={a.photo} alt="" className="photo-img" /> : <span>{a.emoji}</span>}
                    {prise && <div className="ruban">Réservée ☺</div>}
                  </div>
                  <div className="carte-corps">
                    <div className="carte-cat">{a.categorie}</div>
                    <div className="carte-nom">{a.nom}</div>
                    <div className="carte-dims">{a.dims}</div>
                    <div className="carte-pied">
                      <span className="prix">{eur(a.prix)}</span>
                      {!prise && <span className="voir">Voir ›</span>}
                    </div>
                  </div>
                </article>
              );
            })}
          </main>

          <footer className="pied">
            Retrait en atelier à Rossillon ou en magasin à Belley.<br />Nath Point Brod — une broderie pour chaque envie ☺<br />
            <div className="pied-liens">
              <button className="lien-mentions" onClick={() => setMentionsOuvertes(true)}>Mentions légales & confidentialité</button>
              <span>·</span>
              <button className="lien-mentions" onClick={() => { window.location.hash = "#atelier"; }}>Espace atelier</button>
            </div>
          </footer>
        </>
      )}

      {/* ================= GESTION ================= */}
      {enAtelier && utilisateur && (
        <>
          <header className="entete">
            <Logo petit />
            <div className="barre-session">
              <span className="session-email">{utilisateur.email}</span>
              <PWAInstallButton variant="atelier" allowApkGuideWhenInstalled />
              <button className="retour-lien" onClick={() => window.location.hash = ""}>Voir la boutique</button>
              <button className="retour-lien" onClick={() => auth.signOut()}>Se déconnecter</button>
            </div>
          </header>
          <div className="onglets-g">
            {[["creer", "✂️ Créer"], ["publier", "📸 Publier" + (enAttente.length ? " (" + enAttente.length + ")" : "")],
              ["resa", "🎀 Résa (" + reservations.filter((r) => !r.statut).length + ")"], ["news", "💌 News"], ["marches", "☀️ Marchés"], ["stock", "📦 Stock"]].map(([id, titre]) => (
              <button key={id} className={"onglet-g" + (ongletG === id ? " actif" : "")}
                onClick={() => { setOngletG(id); setSousEcran("choix"); }}>{titre}</button>
            ))}
          </div>

          {/* ------ CRÉER ------ */}
          {ongletG === "creer" && sousEcran === "choix" && (
            <main className="contenu">
              <button className="grand-choix" onClick={nouvellePiece}>
                <span className="gc-titre">✂️ Nouvelle pièce</span>
                <span className="gc-texte">Je crée un modèle qui n’existe pas encore.</span>
              </button>
              <button className="grand-choix second" onClick={() => setSousEcran("modeles")}>
                <span className="gc-titre">📂 Pièce existante</span>
                <span className="gc-texte">Je refais un modèle déjà chiffré — tout est pré-rempli et modifiable.</span>
              </button>
              <button className="grand-choix direct" onClick={() => { restaurerBrouillonDirect(); setSousEcran("direct"); }}>
                <span className="gc-titre">⚡ Annonce rapide</span>
                <span className="gc-texte">Je mets directement le titre, le prix et la photo — sans passer par le calcul du coût.</span>
              </button>
            </main>
          )}

          {ongletG === "creer" && sousEcran === "direct" && (
            <main className="contenu">
              <button className="retour-lien" onClick={() => setSousEcran("choix")}>← Retour</button>
              <p className="aide">Renseigne au moins un <strong>nom</strong> et un <strong>prix</strong>. La photo pourra être ajoutée maintenant ou plus tard, dans l'onglet Publier.</p>
              <label className="label">Nom de la pièce *</label>
              <input className="champ" placeholder="Ex. Trousse brodée Coquelicot" value={nomPiece}
                onChange={(e) => { setNomPiece(e.target.value); sauverBrouillonDirect(e.target.value, descPiece, prixDirect, categorie); }} />
              <label className="label">Catégorie</label>
              <div className="choix-grille">
                {categories.map((c) => (
                  <button key={c} className={"choix-case" + (categorie === c ? " choisi" : "")}
                    onClick={() => { setCategorie(c); sauverBrouillonDirect(nomPiece, descPiece, prixDirect, c); }}>{c}</button>
                ))}
                <button className="choix-case ajout" onClick={() => setFormCat(formCat === null ? "" : null)}>+ Nouvelle</button>
              </div>
              {formCat !== null && (
                <div className="ajout-form">
                  <input className="champ" placeholder="Nom de la catégorie" autoFocus value={formCat}
                    onChange={(e) => setFormCat(e.target.value)} />
                  <button className="btn-principal petit" onClick={() => {
                    if (!formCat.trim()) return;
                    const next = [...categories, formCat.trim()];
                    setCategories(next); persister("categories", next);
                    setCategorie(formCat.trim()); sauverBrouillonDirect(nomPiece, descPiece, prixDirect, formCat.trim());
                    setFormCat(null);
                  }}>Ajouter</button>
                </div>
              )}
              <label className="label">Description (facultatif)</label>
              <textarea className="champ zone" rows={3} placeholder="Quelques mots sur la pièce, les matières, les dimensions…"
                value={descPiece} onChange={(e) => { setDescPiece(e.target.value); sauverBrouillonDirect(nomPiece, e.target.value, prixDirect, categorie); }} />
              <Champ label="Prix de vente *" suffixe="€" type="number" inputMode="decimal" step="0.50" value={prixDirect}
                onChange={(e) => { setPrixDirect(e.target.value); sauverBrouillonDirect(nomPiece, descPiece, e.target.value, categorie); }} />
              <p className="aide">Tu mets exactement le prix que tu veux — aucun calcul imposé.</p>
              <button className="btn-principal" onClick={enregistrerDirect}>Enregistrer l'annonce</button>
            </main>
          )}

          {ongletG === "creer" && sousEcran === "modeles" && (
            <main className="contenu">
              <button className="retour-lien" onClick={() => setSousEcran("choix")}>← Retour</button>
              {articles.filter((a) => a.chiffrage).length === 0 ? (
                <div className="vide-msg">Aucune pièce chiffrée pour l’instant : créez une nouvelle pièce, elle apparaîtra ici dans sa catégorie.</div>
              ) : (
                [...new Set(articles.filter((a) => a.chiffrage).map((a) => a.categorie))].map((cat) => (
                  <section key={cat}>
                    <h3 className="titre-section">{cat}</h3>
                    {articles.filter((a) => a.chiffrage && a.categorie === cat).map((p) => (
                      <button key={p.id} className="modele-ligne" onClick={() => chargerPiece(p)}>
                        <span>{p.nom} · {eur(p.prix)}</span><span className="modele-fleche">›</span>
                      </button>
                    ))}
                  </section>
                ))
              )}
            </main>
          )}

          {ongletG === "creer" && sousEcran === "assistant" && (
            <main className="contenu">
              <div className="etapes">
                {ETAPES.map((e, i) => (
                  <button key={e} className={"etape" + (i === etape ? " actif" : i < etape ? " fait" : "")} onClick={() => setEtape(i)}>
                    <span className="etape-rond">{i < etape ? "✓" : i + 1}</span>
                    <span className="etape-nom">{e}</span>
                  </button>
                ))}
              </div>

              {etape === 0 && (
                <section>
                  <Champ label="Titre de la pièce (avec couleurs du biais et de la broderie)"
                    placeholder="ex. Bavoir éponge blanc, biais terracotta & broderie bordeaux"
                    value={nomPiece} onChange={(e) => setNomPiece(e.target.value)} />
                  <Champ label="Dimensions de l’article (affichées en boutique)" placeholder="ex. 28 × 40 cm"
                    value={dimsArticle} onChange={(e) => setDimsArticle(e.target.value)} />
                  <label className="label">Catégorie</label>
                  <div className="choix-grille">
                    {categories.map((c) => (
                      <span key={c} className={"choix-case avec-suppr" + (categorie === c ? " choisi" : "")} onClick={() => setCategorie(c)}>
                        {c}
                        <button className="mini-suppr" aria-label="Supprimer" onClick={(ev) => {
                          ev.stopPropagation();
                          if (!window.confirm("Supprimer la catégorie « " + c + " » de la liste ?")) return;
                          const next = categories.filter((x) => x !== c);
                          setCategories(next); persister("categories", next);
                          if (categorie === c) setCategorie(next[0] || "");
                        }}>✕</button>
                      </span>
                    ))}
                    <button className="choix-case ajout" onClick={() => setFormCat(formCat === null ? "" : null)}>+ Nouvelle</button>
                  </div>
                  {formCat !== null && (
                    <div className="ajout-form">
                      <input className="champ" placeholder="Nom de la catégorie" autoFocus value={formCat}
                        onChange={(e) => setFormCat(e.target.value)} />
                      <button className="btn-principal petit" onClick={() => {
                        if (!formCat.trim()) return;
                        const next = [...categories, formCat.trim()];
                        setCategories(next); persister("categories", next);
                        setCategorie(formCat.trim()); setFormCat(null);
                      }}>Ajouter</button>
                    </div>
                  )}
                </section>
              )}

              {etape === 1 && (
                <section>
                  <label className="label">Base de la pièce</label>
                  <div className="choix-grille">
                    <button className={"choix-case" + (baseMode === "tissu" ? " choisi" : "")} onClick={() => setBaseMode("tissu")}>🧵 Tissu au mètre</button>
                    <button className={"choix-case" + (baseMode === "support" ? " choisi" : "")} onClick={() => { setBaseMode("support"); if (!supportNom && supportsRef[0]) setSupportNom(supportsRef[0].nom); }}>👕 Support tout prêt</button>
                  </div>
                  {baseMode === "support" && (
                    <>
                      <p className="aide">Une pièce achetée toute faite que tu brodes : tee-shirt, body, drap de bain, torchon…</p>
                      <label className="label">Support utilisé</label>
                      <div className="choix-grille">
                        {supportsRef.map((s) => (
                          <span key={s.nom} className={"choix-case avec-suppr" + (supportNom === s.nom ? " choisi" : "")} onClick={() => setSupportNom(s.nom)}>
                            {s.nom}
                            <button className="mini-suppr" aria-label="Supprimer" onClick={(ev) => {
                              ev.stopPropagation();
                              if (!window.confirm("Supprimer le support « " + s.nom + " » de la liste ?")) return;
                              const next = supportsRef.filter((x) => x.nom !== s.nom);
                              setSupportsRef(next); persister("supports", next);
                              if (supportNom === s.nom) setSupportNom(next[0] ? next[0].nom : "");
                            }}>✕</button>
                          </span>
                        ))}
                        <button className="choix-case ajout" onClick={() => setFormSupport(formSupport ? null : { nom: "", prix: "" })}>+ Nouveau support</button>
                      </div>
                      {formSupport && (
                        <div className="ajout-form colonne">
                          <input className="champ" placeholder="Nom du support (ex. Bavoir, Sweat…)" autoFocus value={formSupport.nom}
                            onChange={(e) => setFormSupport({ ...formSupport, nom: e.target.value })} />
                          <Champ label="Prix d'achat" suffixe="€ / pièce" type="number" inputMode="decimal" step="0.10" value={formSupport.prix}
                            onChange={(e) => setFormSupport({ ...formSupport, prix: +e.target.value })} />
                          <button className="btn-principal petit" onClick={() => {
                            if (!formSupport.nom.trim() || !formSupport.prix) return;
                            const next = [...supportsRef, { nom: formSupport.nom.trim(), prix: +formSupport.prix }];
                            setSupportsRef(next); persister("supports", next);
                            setSupportNom(formSupport.nom.trim()); setFormSupport(null);
                          }}>Ajouter le support</button>
                        </div>
                      )}
                      {supportSel && (
                        <Champ label={"Prix d'achat — " + supportSel.nom} suffixe="€ / pièce" type="number" inputMode="decimal" step="0.10"
                          value={supportSel.prix} onChange={(e) => {
                            const next = supportsRef.map((s) => s.nom === supportSel.nom ? { ...s, prix: +e.target.value } : s);
                            setSupportsRef(next); persister("supports", next);
                          }} />
                      )}
                      <div className="sous-total">Support : <strong>{eur(coutBase)}</strong></div>
                    </>
                  )}
                  {baseMode === "tissu" && (<>
                  <label className="label">Tissu utilisé</label>
                  <div className="choix-grille">
                    {tissusRef.map((t) => (
                      <span key={t.nom} className={"choix-case avec-suppr" + (tissuNom === t.nom ? " choisi" : "")} onClick={() => setTissuNom(t.nom)}>
                        {t.nom}
                        <button className="mini-suppr" aria-label="Supprimer" onClick={(ev) => {
                          ev.stopPropagation();
                          if (!window.confirm("Supprimer le tissu « " + t.nom + " » de la liste ?")) return;
                          const next = tissusRef.filter((x) => x.nom !== t.nom);
                          setTissusRef(next); persister("tissus", next);
                          if (tissuNom === t.nom) setTissuNom(next[0] ? next[0].nom : "");
                        }}>✕</button>
                      </span>
                    ))}
                    <button className="choix-case ajout" onClick={() => setFormTissu(formTissu ? null : { nom: "", prixMetre: "", laize: 140 })}>+ Nouveau tissu</button>
                  </div>
                  {formTissu && (
                    <div className="ajout-form colonne">
                      <input className="champ" placeholder="Nom du tissu" autoFocus value={formTissu.nom}
                        onChange={(e) => setFormTissu({ ...formTissu, nom: e.target.value })} />
                      <div className="deux-cols">
                        <Champ label="Prix" suffixe="€ / m" type="number" inputMode="decimal" value={formTissu.prixMetre}
                          onChange={(e) => setFormTissu({ ...formTissu, prixMetre: +e.target.value })} />
                        <Champ label="Laize" suffixe="cm" type="number" inputMode="numeric" value={formTissu.laize}
                          onChange={(e) => setFormTissu({ ...formTissu, laize: +e.target.value })} />
                      </div>
                      <button className="btn-principal petit" onClick={() => {
                        if (!formTissu.nom.trim() || !formTissu.prixMetre) return;
                        const next = [...tissusRef, { ...formTissu, nom: formTissu.nom.trim() }];
                        setTissusRef(next); persister("tissus", next);
                        setTissuNom(formTissu.nom.trim()); setFormTissu(null);
                      }}>Ajouter le tissu</button>
                    </div>
                  )}
                  {tissuSel && (
                    <div className="deux-cols">
                      <Champ label={"Prix — " + tissuSel.nom} suffixe="€ / m" type="number" inputMode="decimal" step="0.10"
                        value={tissuSel.prixMetre} onChange={(e) => {
                          const next = tissusRef.map((t) => t.nom === tissuSel.nom ? { ...t, prixMetre: +e.target.value } : t);
                          setTissusRef(next); persister("tissus", next);
                        }} />
                      <Champ label="Laize" suffixe="cm" type="number" inputMode="numeric"
                        value={tissuSel.laize} onChange={(e) => {
                          const next = tissusRef.map((t) => t.nom === tissuSel.nom ? { ...t, laize: +e.target.value } : t);
                          setTissusRef(next); persister("tissus", next);
                        }} />
                    </div>
                  )}
                  <label className="label">Dimensions du tissu découpé</label>
                  <div className="champ-ligne">
                    <input className="champ mini" type="number" inputMode="decimal" value={dims.largeur}
                      onChange={(e) => setDims({ ...dims, largeur: +e.target.value })} />
                    <span className="suffixe">×</span>
                    <input className="champ mini" type="number" inputMode="decimal" value={dims.hauteur}
                      onChange={(e) => setDims({ ...dims, hauteur: +e.target.value })} />
                    <span className="suffixe">cm — le calcul se fait tout seul</span>
                  </div>
                  <div className="sous-total">Tissu : <strong>{eur(coutTissu)}</strong></div>
                  </>)}
                </section>
              )}

              {etape === 2 && (
                <section>
                  <p className="aide">À la pièce : quantité. Au mètre : centimètres utilisés.</p>
                  {accRef.map((a) => {
                    const q = accUsage[a.nom] || 0;
                    const actif = q > 0;
                    return (
                      <div key={a.nom} className={"acc-ligne" + (actif ? " actif" : "")}>
                        <button className="acc-nom" onClick={() => setAccUsage({ ...accUsage, [a.nom]: actif ? 0 : a.mode === "piece" ? 1 : 20 })}>
                          <span className="acc-coche">{actif ? "✓" : ""}</span>
                          <span>{a.nom}<small className="acc-detail">{a.mode === "piece" ? eur(a.prix) + " / pièce" : eur(a.prix) + " / m · larg. " + a.largeur + " cm"}</small></span>
                        </button>
                        {actif && (
                          <div className="acc-droite">
                            {a.mode === "piece" ? (
                              <Stepper valeur={q} onChange={(v) => setAccUsage({ ...accUsage, [a.nom]: v })} />
                            ) : (
                              <div className="champ-ligne">
                                <input className="champ mini" type="number" inputMode="numeric" value={q}
                                  onChange={(e) => setAccUsage({ ...accUsage, [a.nom]: +e.target.value })} />
                                <span className="suffixe">cm</span>
                              </div>
                            )}
                            <div className="champ-ligne">
                              <input className="champ mini" type="number" inputMode="decimal" step="0.05" value={a.prix}
                                onChange={(e) => {
                                  const next = accRef.map((x) => x.nom === a.nom ? { ...x, prix: +e.target.value } : x);
                                  setAccRef(next); persister("accessoires", next);
                                }} />
                              <span className="suffixe">{a.mode === "piece" ? "€/p" : "€/m"}</span>
                            </div>
                          </div>
                        )}
                        <button className="mini-suppr" aria-label="Supprimer de la liste" onClick={() => {
                          if (!window.confirm("Supprimer « " + a.nom + " » de la liste des accessoires ?")) return;
                          const next = accRef.filter((x) => x.nom !== a.nom);
                          setAccRef(next); persister("accessoires", next);
                        }}>✕</button>
                      </div>
                    );
                  })}
                  <button className="lien-ajout" onClick={() => setFormAcc(formAcc ? null : { nom: "", mode: "piece", prix: "", largeur: 2 })}>+ Ajouter un accessoire</button>
                  {formAcc && (
                    <div className="ajout-form colonne">
                      <input className="champ" placeholder="Nom de l'accessoire" autoFocus value={formAcc.nom}
                        onChange={(e) => setFormAcc({ ...formAcc, nom: e.target.value })} />
                      <div className="choix-grille">
                        <button className={"choix-case" + (formAcc.mode === "piece" ? " choisi" : "")} onClick={() => setFormAcc({ ...formAcc, mode: "piece" })}>à la pièce</button>
                        <button className={"choix-case" + (formAcc.mode === "metre" ? " choisi" : "")} onClick={() => setFormAcc({ ...formAcc, mode: "metre" })}>au mètre</button>
                      </div>
                      <div className="deux-cols">
                        <Champ label="Prix" suffixe={formAcc.mode === "piece" ? "€ / pièce" : "€ / m"} type="number" inputMode="decimal" step="0.05"
                          value={formAcc.prix} onChange={(e) => setFormAcc({ ...formAcc, prix: +e.target.value })} />
                        {formAcc.mode === "metre" && (
                          <Champ label="Largeur" suffixe="cm" type="number" inputMode="decimal" value={formAcc.largeur}
                            onChange={(e) => setFormAcc({ ...formAcc, largeur: +e.target.value })} />
                        )}
                      </div>
                      <button className="btn-principal petit" onClick={() => {
                        if (!formAcc.nom.trim() || !formAcc.prix) return;
                        const next = [...accRef, { ...formAcc, nom: formAcc.nom.trim() }];
                        setAccRef(next); persister("accessoires", next); setFormAcc(null);
                      }}>Ajouter l'accessoire</button>
                    </div>
                  )}
                  <div className="sous-total">Accessoires : <strong>{eur(coutAccessoires)}</strong></div>
                </section>
              )}

              {etape === 3 && (
                <section>
                  <label className="label">Fil de broderie (bobine utilisée)</label>
                  <div className="choix-grille">
                    {bobinesRef.map((b) => (
                      <button key={b.nom} className={"choix-case" + (brod.bobine === b.nom ? " choisi" : "")}
                        onClick={() => setBrod({ ...brod, bobine: b.nom })}>{b.nom} — {eur(b.prix)}</button>
                    ))}
                  </div>
                  <div className="deux-cols">
                    <Champ label={"Prix " + (bobineSel ? bobineSel.nom : "bobine")} suffixe="€" type="number" inputMode="decimal" step="0.10"
                      value={bobineSel ? bobineSel.prix : ""} onChange={(e) => {
                        const next = bobinesRef.map((b) => b.nom === brod.bobine ? { ...b, prix: +e.target.value } : b);
                        setBobinesRef(next); persister("bobines", next);
                      }} />
                    <Champ label="Prix canette (5000 m)" suffixe="€" type="number" inputMode="decimal" step="0.10"
                      value={canette.prix} onChange={(e) => {
                        const next = { ...canette, prix: +e.target.value };
                        setCanette(next); persister("canette", next);
                      }} />
                  </div>
                  <div className="deux-cols">
                    <Champ label="Nombre de points" type="number" inputMode="numeric" value={brod.points}
                      onChange={(e) => setBrod({ ...brod, points: +e.target.value })} />
                    <div className="champ-bloc">
                      <label className="label">Dimensions broderie</label>
                      <div className="champ-ligne">
                        <input className="champ mini" type="number" inputMode="decimal" value={brod.largeur}
                          onChange={(e) => setBrod({ ...brod, largeur: +e.target.value })} />
                        <span className="suffixe">×</span>
                        <input className="champ mini" type="number" inputMode="decimal" value={brod.hauteur}
                          onChange={(e) => setBrod({ ...brod, hauteur: +e.target.value })} />
                        <span className="suffixe">cm</span>
                      </div>
                    </div>
                  </div>
                  <div className="info-calc">
                    🧵 {Math.round(metresFilSup)} m de fil + {Math.round(metresFilCan)} m de canette
                    (5 m + 3,5 m / 1000 points) · ⏱ {Math.round(minutesBroderie)} min de machine
                  </div>
                  <label className="label">Intissés utilisés</label>
                  {intisseRef.map((i) => {
                    const cm = intisseUsage[i.nom] || 0;
                    const actif = cm > 0;
                    return (
                      <div key={i.nom} className={"acc-ligne" + (actif ? " actif" : "")}>
                        <button className="acc-nom" onClick={() => setIntisseUsage({ ...intisseUsage, [i.nom]: actif ? 0 : 20 })}>
                          <span className="acc-coche">{actif ? "✓" : ""}</span>
                          <span>{i.nom}<small className="acc-detail">{eur(i.prixMetre)} / m · laize {i.laize} cm</small></span>
                        </button>
                        {actif && (
                          <div className="acc-droite">
                            <div className="champ-ligne">
                              <input className="champ mini" type="number" inputMode="numeric" value={cm}
                                onChange={(e) => setIntisseUsage({ ...intisseUsage, [i.nom]: +e.target.value })} />
                              <span className="suffixe">cm</span>
                            </div>
                            <div className="champ-ligne">
                              <input className="champ mini" type="number" inputMode="decimal" step="0.10" value={i.prixMetre}
                                onChange={(e) => {
                                  const next = intisseRef.map((x) => x.nom === i.nom ? { ...x, prixMetre: +e.target.value } : x);
                                  setIntisseRef(next); persister("intisses", next);
                                }} />
                              <span className="suffixe">€/m</span>
                            </div>
                          </div>
                        )}
                        <button className="mini-suppr" aria-label="Supprimer de la liste" onClick={() => {
                          if (!window.confirm("Supprimer « " + i.nom + " » de la liste des intissés ?")) return;
                          const next = intisseRef.filter((x) => x.nom !== i.nom);
                          setIntisseRef(next); persister("intisses", next);
                        }}>✕</button>
                      </div>
                    );
                  })}
                  <button className="lien-ajout" onClick={() => setFormIntisse(formIntisse ? null : { nom: "", prixMetre: "", laize: 30 })}>+ Ajouter une matière</button>
                  {formIntisse && (
                    <div className="ajout-form colonne">
                      <input className="champ" placeholder="Nom de la matière" autoFocus value={formIntisse.nom}
                        onChange={(e) => setFormIntisse({ ...formIntisse, nom: e.target.value })} />
                      <div className="deux-cols">
                        <Champ label="Prix" suffixe="€ / m" type="number" inputMode="decimal" step="0.10" value={formIntisse.prixMetre}
                          onChange={(e) => setFormIntisse({ ...formIntisse, prixMetre: +e.target.value })} />
                        <Champ label="Laize" suffixe="cm" type="number" inputMode="numeric" value={formIntisse.laize}
                          onChange={(e) => setFormIntisse({ ...formIntisse, laize: +e.target.value })} />
                      </div>
                      <button className="btn-principal petit" onClick={() => {
                        if (!formIntisse.nom.trim() || !formIntisse.prixMetre) return;
                        const next = [...intisseRef, { ...formIntisse, nom: formIntisse.nom.trim() }];
                        setIntisseRef(next); persister("intisses", next); setFormIntisse(null);
                      }}>Ajouter la matière</button>
                    </div>
                  )}
                  <div className="sous-total">Broderie : <strong>{eur(coutFil + coutIntisses)}</strong></div>
                </section>
              )}

              {etape === 4 && (
                <section>
                  <p className="aide">Ces valeurs se règlent une fois pour toutes — elles sont mémorisées. L’URSSAF se calcule à l’étape Prix.</p>
                  <Champ label="Temps de confection (hors broderie)" suffixe="min" type="number" inputMode="numeric"
                    value={charges.confectionMin} onChange={(e) => {
                      const next = { ...charges, confectionMin: +e.target.value };
                      setCharges(next); persister("charges", next);
                    }} />
                  <div className="deux-cols">
                    <Champ label="Électricité" suffixe="€ / h" type="number" inputMode="decimal" step="0.05" value={charges.electricite}
                      onChange={(e) => { const next = { ...charges, electricite: +e.target.value }; setCharges(next); persister("charges", next); }} />
                    <Champ label="Usure machine" suffixe="€ / h" type="number" inputMode="decimal" step="0.10" value={charges.usure}
                      onChange={(e) => { const next = { ...charges, usure: +e.target.value }; setCharges(next); persister("charges", next); }} />
                  </div>
                  <Champ label="Salaire" suffixe="€ / h" type="number" inputMode="decimal" value={charges.salaire}
                    onChange={(e) => { const next = { ...charges, salaire: +e.target.value }; setCharges(next); persister("charges", next); }} />
                  <div className="info-calc">⏱ Temps total : {Math.round(minutesTotal)} min ({Math.round(minutesBroderie)} broderie + {charges.confectionMin || 0} confection)</div>
                  <div className="sous-total">Main d'œuvre + machine : <strong>{eur(coutSalaire + coutMachine)}</strong></div>
                </section>
              )}

              {etape === 5 && (
                <section>
                  <div className="recap">
                    <div className="recap-ligne"><span>Tissu ({tissuSel ? tissuSel.nom : "—"})</span><span>{eur(coutTissu)}</span></div>
                    <div className="recap-ligne"><span>Accessoires</span><span>{eur(coutAccessoires)}</span></div>
                    <div className="recap-ligne"><span>Fil de broderie</span><span>{eur(coutFil)}</span></div>
                    <div className="recap-ligne"><span>Intissés</span><span>{eur(coutIntisses)}</span></div>
                    <div className="recap-ligne"><span>Salaire ({Math.round(minutesTotal)} min)</span><span>{eur(coutSalaire)}</span></div>
                    <div className="recap-ligne"><span>Électricité + usure machine</span><span>{eur(coutMachine)}</span></div>
                    <div className="recap-ligne total"><span>Coût de revient</span><span>{eur(coutRevient)}</span></div>
                  </div>
                  <label className="label">Marge (% du prix hors URSSAF) — réglable au dixième près</label>
                  <div className="champ-ligne">
                    <input type="range" min="0" max="70" step="0.1" value={margePct} className="curseur"
                      onChange={(e) => setMargePct(+e.target.value)} />
                    <input className="champ mini" type="number" inputMode="decimal" step="0.1" min="0" max="95"
                      value={margePct} onChange={(e) => setMargePct(Math.max(0, Math.min(95, +e.target.value || 0)))} />
                    <span className="suffixe">%</span>
                  </div>
                  <div className="recap" style={{ marginTop: 12 }}>
                    <div className="recap-ligne"><span>Coût + bénéfice ({eur(benefice)})</span><span>{eur(prixAvantUrssaf)}</span></div>
                    <div className="recap-ligne"><span>URSSAF {urssafPct} % du prix final</span><span>{eur(montantUrssaf)}</span></div>
                  </div>
                  <div className="prix-final">
                    <div>
                      <div className="pf-label">Prix de vente client</div>
                      <div className="pf-valeur">{eur(prixFinal)}</div>
                    </div>
                    <div className="pf-benef">bénéfice net {eur(benefice)}</div>
                  </div>
                  <button className="btn-principal" onClick={enregistrer}>Pré-enregistrer « {nomPiece || "la pièce"} »</button>
                </section>
              )}

              <div className="nav-bas">
                <button className="btn-secondaire" onClick={() => (etape === 0 ? setSousEcran("choix") : setEtape(etape - 1))}>
                  ← {etape === 0 ? "Quitter" : "Retour"}
                </button>
                {etape < ETAPES.length - 1 && (
                  <button className="btn-principal petit" onClick={() => setEtape(etape + 1)}>Suivant →</button>
                )}
              </div>
            </main>
          )}

          {/* ------ PUBLIER ------ */}
          {ongletG === "publier" && (
            <main className="contenu">
              {enAttente.length === 0 ? (
                <div className="vide-msg">Rien en attente : toutes vos pièces ont leur photo et sont publiées.</div>
              ) : (
                enAttente.map((p) => {
                  const photos = p.photos || (p.photo ? [p.photo] : []);
                  return (
                    <div key={p.id} className="publier-carte">
                      <div className="publier-haut">
                        <div className="ligne-infos">
                          <div className="ligne-nom">{p.nom} · {eur(p.prix)}</div>
                          <div className="ligne-detail">{p.categorie}{p.dims && p.dims !== "—" ? " · " + p.dims : ""}</div>
                          <span className="ref-badge">{p.ref}</span>
                        </div>
                        <button className="btn-edit" aria-label="Modifier" onClick={() => {
                          setEditionId(p.id);
                          setEditForm({ nom: p.nom, dims: p.dims, prix: p.prix, categorie: p.categorie });
                        }}>✎</button>
                        <button className="btn-suppr" onClick={() => supprimerArticle(p)} aria-label="Supprimer">✕</button>
                      </div>
                      <div className="photos-rangee">
                        {photos.map((ph, i) => (
                          <div key={i} className="photo-vignette">
                            <img src={ph} alt="" />
                            <span className="photo-poids">{tailleKo(ph)} Ko</span>
                            <button className="photo-retirer" onClick={() => retirerPhoto(p, i)} aria-label="Retirer">✕</button>
                          </div>
                        ))}
                        {photos.length < 4 && (
                          <label className="photo-bouton">📷 {photos.length ? "+ Vue" : "Photo"}
                            <input type="file" accept="image/*" className="photo-input"
                              onChange={(e) => {
                                const f = e.target.files && e.target.files[0];
                                if (f) ouvrirRecadrage(p, f);
                                e.target.value = "";
                              }} />
                          </label>
                        )}
                      </div>
                      <button className={"btn-principal petit" + (photos.length ? "" : " inactif")} disabled={!photos.length}
                        onClick={() => publier(p)}>
                        {photos.length ? "Publier maintenant" : "Ajoutez au moins une photo pour publier"}
                      </button>
                    </div>
                  );
                })
              )}
            </main>
          )}

          {/* ------ RÉSERVATIONS ------ */}
          {ongletG === "resa" && (() => {
            const actives = reservations.filter((r) => !r.statut);
            const historique = reservations.filter((r) => r.statut).sort((a, b) => (b.traiteLe || 0) - (a.traiteLe || 0));
            const debutSemaine = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
            const semaines = [];
            historique.forEach((r) => {
              const cle = debutSemaine(r.traiteLe || r.quand);
              let s = semaines.find((x) => x.cle === cle);
              if (!s) { s = { cle, liste: [] }; semaines.push(s); }
              s.liste.push(r);
            });
            semaines.sort((a, b) => b.cle - a.cle);
            const jourCourt = (ts) => new Date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
            const carteResa = (r) => (
              <div key={r.id} className={"resa-carte" + (r.statut ? " archive" : "")}>
                <div className="resa-article">{r.articleNom} · {eur(r.prix)} <span className="ref-badge">{r.articleRef}</span></div>
                {r.statut && (
                  <div className={"resa-statut " + r.statut}>
                    {r.statut === "remise" ? "✓ Remise et vendue" : "✕ Annulée"}{r.traiteLe ? " le " + dateHeureFR(r.traiteLe) : ""}
                  </div>
                )}
                <div className="resa-client">👤 {r.prenom} {r.nomF}</div>
                <div className="resa-detail">📞 {r.tel} · ✉️ {r.email}</div>
                <div className="resa-detail">🕐 Réservée le {dateHeureFR(r.quand)}</div>
                <div className="resa-detail">📍 Retrait : {r.retrait}</div>
                {r.creneau && <div className="resa-detail resa-creneau">📅 Passage prévu : <strong>{dateFR(r.creneau.jour)} vers {r.creneau.heure}</strong></div>}
                {!r.statut && (
                  <>
                    <div className="resa-detail">⏳ Mise de côté jusqu’au {limiteResa(r.quand)}{Date.now() > r.dateLimite && " — délai dépassé"}</div>
                    <div className="resa-detail">{r.nlOk ? "💌 OK newsletter" : "— Ne souhaite pas la newsletter"}</div>
                    <div className="resa-actions">
                      <button className="btn-secondaire mini-btn" onClick={() => traiterResa(r, false)}>Annuler / remettre en boutique</button>
                      <button className="btn-principal petit" onClick={() => traiterResa(r, true)}>Remise faite ✓</button>
                    </div>
                  </>
                )}
              </div>
            );
            return (
              <main className="contenu">
                <div className="chips" style={{ padding: "0 0 10px" }}>
                  <button className={"chip" + (resaVue === "encours" ? " actif" : "")} onClick={() => setResaVue("encours")}>En cours ({actives.length})</button>
                  <button className={"chip" + (resaVue === "historique" ? " actif" : "")} onClick={() => setResaVue("historique")}>Historique ({historique.length})</button>
                </div>
                {resaVue === "encours" ? (
                  actives.length === 0
                    ? <div className="vide-msg">Aucune réservation en cours.</div>
                    : actives.map(carteResa)
                ) : (
                  semaines.length === 0
                    ? <div className="vide-msg">Aucune réservation archivée pour l’instant.</div>
                    : semaines.map((s, idx) => {
                        const ventes = s.liste.filter((r) => r.statut === "remise");
                        const annulees = s.liste.filter((r) => r.statut !== "remise");
                        const total = ventes.reduce((somme, r) => somme + (Number(r.prix) || 0), 0);
                        const ouverte = resaOuvertes[s.cle] !== undefined ? resaOuvertes[s.cle] : idx === 0;
                        return (
                          <div key={s.cle} className="semaine-tiroir">
                            <button className="semaine-titre" onClick={() => setResaOuvertes({ ...resaOuvertes, [s.cle]: !ouverte })}>
                              <span className="chevron">{ouverte ? "▾" : "▸"}</span>
                              <span className="semaine-nom">Semaine du {jourCourt(s.cle)} au {jourCourt(s.cle + 6 * 86400000)}</span>
                              <span className="semaine-total">{ventes.length} vendue{ventes.length > 1 ? "s" : ""} · {eur(total)}</span>
                            </button>
                            {ouverte && (
                              <div className="semaine-contenu">
                                {ventes.length > 0 && (
                                  <>
                                    <div className="sous-groupe vendues">✓ Vendues ({ventes.length})</div>
                                    {ventes.map(carteResa)}
                                  </>
                                )}
                                {annulees.length > 0 && (
                                  <>
                                    <div className="sous-groupe annulations">✕ Annulations ({annulees.length})</div>
                                    {annulees.map(carteResa)}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                )}
              </main>
            );
          })()}

          {/* ------ NEWS : STUDIO PUBLICATIONS 2027 & NEWSLETTER ------ */}
          {ongletG === "news" && (
            <main className={"contenu" + (sousNews === "post" ? " contenu-studio" : "")}>
              <div className="chips" style={{ padding: "0 0 12px" }}>
                <button className={"chip" + (sousNews === "post" ? " actif" : "")} onClick={() => setSousNews("post")}>✨ Studio Publications 2027</button>
                <button className={"chip" + (sousNews === "nl" ? " actif" : "")} onClick={() => setSousNews("nl")}>💌 Newsletter</button>
              </div>

              {sousNews === "post" && (
                <PublicationCreatorStudio
                  articles={articles}
                  marchesAVenir={marchesAVenir}
                  onToast={montrerToast}
                />
              )}

              {sousNews === "nl" && (
                <>
                  <p className="aide">La newsletter se remplit avec les pièces de la boutique. Modifiez le texte, cochez les pièces, puis copiez-la dans un email.</p>
                  <Champ label="Titre" value={nlTitre} onChange={(e) => setNlTitre(e.target.value)} />
                  <div className="champ-bloc">
                    <label className="label">Message d’introduction</label>
                    <textarea className="champ" rows="3" value={nlMessage} onChange={(e) => setNlMessage(e.target.value)} />
                  </div>
                  <label className="label">Pièces à montrer ({piecesNewsletter.filter((p) => selectionNl[p.id]).length} choisies)</label>
                  {piecesNewsletter.length === 0 && <div className="vide-msg">Publiez d’abord des pièces avec photo : elles apparaîtront ici.</div>}
                  {piecesNewsletter.map((p) => (
                    <button key={p.id} className={"acc-ligne" + (selectionNl[p.id] ? " actif" : "")} style={{ width: "100%" }}
                      onClick={() => setNlSel({ ...selectionNl, [p.id]: !selectionNl[p.id] })}>
                      <span className="acc-nom">
                        <span className="acc-coche">{selectionNl[p.id] ? "✓" : ""}</span>
                        <img src={p.photo} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} />
                        <span>{p.nom}<small className="acc-detail">{eur(p.prix)}</small></span>
                      </span>
                    </button>
                  ))}
                  <button className="btn-principal" onClick={copierNewsletter}>📋 Copier la newsletter (à coller dans un email)</button>
                  <div className="resa-actions" style={{ justifyContent: "space-between", marginTop: 10 }}>
                    <button className="btn-secondaire mini-btn" onClick={copierAdresses}>👥 Copier les adresses ({contacts.length})</button>
                    <button className="btn-secondaire mini-btn" onClick={telechargerNl}>⬇️ Télécharger (.html)</button>
                  </div>
                  <p className="note-resa">Dans votre boîte mail : nouveau message → collez la newsletter → collez les adresses en <strong>Cci</strong> (jamais en À, pour protéger les emails de vos clientes) → envoyez quand vous voulez ☺</p>
                </>
              )}
            </main>
          )}

          {/* ------ MARCHÉS ------ */}
          {ongletG === "marches" && (
            <main className="contenu">
              <div className="carte-vacances">
                <div className="marches-titre">🌴 Congés de l’atelier</div>
                {vacances ? (
                  <>
                    <p className="aide">Pause du <strong>{dateFR(vacances.debut)}</strong> au <strong>{dateFR(vacances.fin)}</strong> — les réservations sont bloquées sur ces dates et la boutique affiche le message qui renvoie vers La Grande Louve.</p>
                    <button className="btn-secondaire mini-btn" onClick={() => {
                      db.collection("marches").doc("vacances").delete()
                        .then(() => montrerToast("Congés terminés — réservations rouvertes"))
                        .catch((e) => montrerToast("Erreur : " + e.message));
                    }}>Terminer / annuler les congés</button>
                  </>
                ) : (
                  <>
                    <p className="aide">Tu pars ? Indique tes dates : les clientes ne pourront pas réserver de retrait sur cette période, et la boutique les invitera à passer à La Grande Louve.</p>
                    <div className="deux-cols">
                      <div className="champ-bloc">
                        <label className="label">Premier jour</label>
                        <input className="champ" type="date" value={nvVac.debut}
                          onChange={(e) => setNvVac({ ...nvVac, debut: e.target.value })} />
                      </div>
                      <div className="champ-bloc">
                        <label className="label">Dernier jour</label>
                        <input className="champ" type="date" value={nvVac.fin}
                          onChange={(e) => setNvVac({ ...nvVac, fin: e.target.value })} />
                      </div>
                    </div>
                    <button className="btn-principal petit" onClick={() => {
                      if (!nvVac.debut || !nvVac.fin) { montrerToast("Indique le premier et le dernier jour"); return; }
                      if (nvVac.fin < nvVac.debut) { montrerToast("Le dernier jour doit être après le premier ☺"); return; }
                      db.collection("marches").doc("vacances").set({ type: "vacances", date: nvVac.debut, debut: nvVac.debut, fin: nvVac.fin })
                        .then(() => { setNvVac({ debut: "", fin: "" }); montrerToast("Congés enregistrés — la boutique est prévenue"); })
                        .catch((e) => montrerToast("Erreur : " + e.message));
                    }}>Enregistrer mes congés</button>
                  </>
                )}
              </div>
              <p className="aide">Vos marchés s’affichent sur la boutique et disparaissent tout seuls une fois la date passée.</p>
              <div className="deux-cols">
                <div className="champ-bloc">
                  <label className="label">Date</label>
                  <input className="champ" type="date" value={nvMarche.date}
                    onChange={(e) => setNvMarche({ ...nvMarche, date: e.target.value })} />
                </div>
                <div className="champ-bloc">
                  <label className="label">Lieu</label>
                  <input className="champ" placeholder="ex. Marché de Belley" value={nvMarche.lieu}
                    onChange={(e) => setNvMarche({ ...nvMarche, lieu: e.target.value })} />
                </div>
              </div>
              <button className="btn-principal" onClick={() => {
                if (!nvMarche.date || !nvMarche.lieu.trim()) return;
                db.collection("marches").add({ date: nvMarche.date, lieu: nvMarche.lieu.trim() })
                  .then(() => { setNvMarche({ date: "", lieu: "" }); montrerToast("Marché ajouté — visible sur la boutique"); })
                  .catch((e) => montrerToast("Erreur : " + e.message));
              }}>Ajouter ce marché</button>
              {[...marches].filter((m) => m.type !== "vacances").sort((a, b) => b.date.localeCompare(a.date)).map((m) => {
                const passe = m.date < AUJOURDHUI;
                return (
                  <div key={m.id} className={"ligne" + (passe ? " passe" : "")}>
                    <div className="ligne-infos">
                      <div className="ligne-nom">{m.lieu}</div>
                      <div className="ligne-detail">{dateFR(m.date)}{passe && " — passé, masqué de la boutique"}</div>
                    </div>
                    <button className="btn-suppr" onClick={() => db.collection("marches").doc(m.id).delete()}>✕</button>
                  </div>
                );
              })}
            </main>
          )}

          {/* ------ STOCK ------ */}
          {ongletG === "stock" && (
            <main className="contenu">
              <input className="champ" placeholder="🔍 Référence (ex. BEB-001) ou nom…" value={recherche}
                onChange={(e) => setRecherche(e.target.value)} />
              {(() => {
                const stockActif = articles.filter((a) => a.statut === "publié" || a.statut === "réservé");
                const compte = {};
                stockActif.forEach((a) => { compte[a.categorie] = (compte[a.categorie] || 0) + 1; });
                const q = recherche.trim().toLowerCase();
                const liste = stockActif.filter((a) => !q || a.ref.toLowerCase().includes(q) || a.nom.toLowerCase().includes(q));
                return (
                  <>
                    <div className="chips" style={{ padding: "10px 0 4px" }}>
                      <span className="chip actif">Tout ({stockActif.length})</span>
                      {Object.entries(compte).map(([c, n]) => <span key={c} className="chip">{c} ({n})</span>)}
                    </div>
                    {liste.map((a) => (
                      <div key={a.id} className="ligne">
                        <div className="photo-mini" style={{ background: a.fond }}>
                          {a.photo ? <img src={a.photo} alt="" className="photo-mini-img" /> : a.emoji}
                        </div>
                        <div className="ligne-infos">
                          <div className="ligne-nom">{a.nom}</div>
                          <div className="ligne-detail">
                            {eur(a.prix)} · {a.dims} · <span className="ref-badge">{a.ref}</span>
                            {a.statut === "réservé" && <span className="badge-resa"> réservé</span>}
                          </div>
                        </div>
                        <button className="btn-edit" aria-label="Modifier" onClick={() => {
                          setEditionId(a.id);
                          setEditForm({ nom: a.nom, dims: a.dims, prix: a.prix, categorie: a.categorie });
                        }}>✎</button>
                        {canalPour === a.id ? (
                          <div className="canaux">
                            {["Marché", "Magasin", "Site"].map((c) => (
                              <button key={c} className="canal" onClick={() => vendre(a, c)}>{c}</button>
                            ))}
                          </div>
                        ) : (
                          <button className="btn-vendu" onClick={() => setCanalPour(a.id)}>Vendu</button>
                        )}
                        <button className="btn-suppr" onClick={() => supprimerArticle(a)} aria-label="Supprimer">✕</button>
                      </div>
                    ))}
                  </>
                );
              })()}
            </main>
          )}
        </>
      )}

      {/* ================= FICHE ARTICLE ================= */}
      {fiche && !resaPour && (() => {
        const photosF = fiche.photos || (fiche.photo ? [fiche.photo] : []);
        const phActive = photosF[Math.min(photoIdx, photosF.length - 1)] || null;
        return (
          <div className="voile" onClick={() => setFiche(null)}>
            <div className="panneau" onClick={(e) => e.stopPropagation()}>
              <button className="fermer" onClick={() => setFiche(null)}>✕</button>
              <div className="photo grande" style={{ background: fiche.fond }}>
                {phActive ? <img src={phActive} alt="" className="photo-img" /> : <span>{fiche.emoji}</span>}
              </div>
              {photosF.length > 1 && (
                <div className="fiche-vignettes">
                  {photosF.map((ph, i) => (
                    <img key={i} src={ph} alt="" className={i === photoIdx ? "choisi" : ""} onClick={() => setPhotoIdx(i)} />
                  ))}
                </div>
              )}
              <div className="panneau-corps">
                <div className="carte-cat">{fiche.categorie}</div>
                <h2 className="panneau-nom">{fiche.nom}</h2>
                {fiche.description && <p className="fiche-desc">{fiche.description}</p>}
                <div className="details">
                  {fiche.dims && fiche.dims !== "—" && <div className="detail-ligne"><span>Dimensions</span><span>{fiche.dims}</span></div>}
                  {fiche.tissu && <div className="detail-ligne"><span>Tissu</span><span>{fiche.tissu}</span></div>}
                  <div className="detail-ligne"><span>Référence</span><span>{fiche.ref}</span></div>
                </div>
                <div className="panneau-pied">
                  <span className="prix grand">{eur(fiche.prix)}</span>
                  {enVacances ? (
                    <div className="fiche-vacances">🌴 Les réservations reprennent le {reprise && dateFR(isoLocal(reprise))} — en attendant, retrouvez nos pièces à La Grande Louve, 41 Grande Rue à Belley ☺</div>
                  ) : (
                    <button className="btn-principal petit" onClick={() => setResaPour(fiche)}>Réserver cette pièce</button>
                  )}
                </div>
                <p className="note-resa">
                  Réservation gratuite : la pièce est <strong>mise de côté 1 semaine</strong> à compter d’aujourd’hui.
                  Règlement au retrait, en atelier à Rossillon ou en magasin à Belley.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= FORMULAIRE RÉSERVATION ================= */}
      {resaPour && (
        <div className="voile" onClick={() => !envoiEnCours && setResaPour(null)}>
          <div className="panneau" onClick={(e) => e.stopPropagation()}>
            <button className="fermer" onClick={() => setResaPour(null)}>✕</button>
            <div className="panneau-corps">
              <h2 className="panneau-nom">Réserver : {resaPour.nom}</h2>
              <p className="panneau-desc">{resaPour.dims} — {eur(resaPour.prix)}</p>
              <div className="deux-cols">
                <div className="champ-bloc">
                  <label className="label">Prénom *</label>
                  <input className="champ" autoFocus value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
                </div>
                <div className="champ-bloc">
                  <label className="label">Nom *</label>
                  <input className="champ" value={form.nomF} onChange={(e) => setForm({ ...form, nomF: e.target.value })} />
                </div>
              </div>
              <label className="label">Téléphone *</label>
              <input className="champ" type="tel" inputMode="tel" placeholder="06 12 34 56 78" value={form.tel}
                onChange={(e) => setForm({ ...form, tel: e.target.value })} />
              <label className="label">Email *</label>
              <input className="champ" type="email" inputMode="email" placeholder="vous@exemple.fr" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <label className="label">Retrait de la pièce *</label>
              <div className="retraits">
                {Object.keys(LIEUX).map((r) => (
                  <button key={r} className={"retrait" + (form.retrait === r ? " choisi" : "")}
                    onClick={() => setForm({ ...form, retrait: r, creneauJour: "", creneauHeure: "" })}>{r}</button>
                ))}
              </div>
              {form.retrait && (() => {
                const lieu = LIEUX[form.retrait];
                const jours = joursDispo(lieu, vacances);
                const jourSel = jours.find((d) => isoLocal(d) === form.creneauJour);
                return (
                  <>
                    <div className="encart-lieu">
                      <strong>{lieu.nom}</strong><br />
                      📍 {lieu.adresse}<br />
                      🕐 {lieu.horaires}<br />
                      📞 {TEL_PRO} · 💳 Règlement au retrait : espèces, chèque ou carte bancaire
                    </div>
                    <label className="label">Jour de retrait *</label>
                    <div className="choix-grille">
                      {jours.map((d) => (
                        <button key={isoLocal(d)} className={"choix-case" + (form.creneauJour === isoLocal(d) ? " choisi" : "")}
                          onClick={() => setForm({ ...form, creneauJour: isoLocal(d), creneauHeure: "" })}>
                          {d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}
                        </button>
                      ))}
                    </div>
                    {jourSel && (
                      <>
                        <label className="label">Vers quelle heure ? *</label>
                        <div className="choix-grille">
                          {heuresDispo(lieu, jourSel).map((m) => (
                            <button key={m} className={"choix-case" + (form.creneauHeure === fmtHeure(m) ? " choisi" : "")}
                              onClick={() => setForm({ ...form, creneauHeure: fmtHeure(m) })}>{fmtHeure(m)}</button>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                );
              })()}
              <div className="encart-duree">
                ⏳ Votre pièce est mise de côté <strong>1 semaine</strong> à compter d’aujourd’hui —
                jusqu’au <strong>{limiteResa(Date.now())}</strong>. Passé ce délai, elle est remise en boutique.
              </div>
              <label className="case">
                <input type="checkbox" checked={form.nlOk} onChange={(e) => setForm({ ...form, nlOk: e.target.checked })} />
                <span>J’accepte de recevoir la newsletter des nouveautés de Nath Point Brod (1 email par mois environ).</span>
              </label>
              {erreur && <div className="erreur">{erreur}</div>}
              <button className="btn-principal" disabled={envoiEnCours} onClick={confirmerResa}>
                {envoiEnCours ? "Réservation en cours…" : "Confirmer la réservation"}
              </button>
              <p className="note-resa">Aucun paiement en ligne : la pièce est simplement mise de côté pour vous.</p>
            </div>
          </div>
        </div>
      )}

      {/* ================= CONFIRMATION ================= */}
      {confirmation && (
        <div className="voile" onClick={() => setConfirmation(null)}>
          <div className="panneau confirmation" onClick={(e) => e.stopPropagation()}>
            <div className="conf-icone">☺</div>
            <h2 className="panneau-nom centre">C’est réservé !</h2>
            <p className="panneau-desc centre">
              Votre pièce est mise de côté jusqu’au <strong>{limiteResa(confirmation.quand)}</strong>.
              {confirmation.creneau && (
                <><br /><br />📅 Rendez-vous <strong>{dateFR(confirmation.creneau.jour)} vers {confirmation.creneau.heure}</strong><br />
                📍 {confirmation.creneau.lieuNom}<br />{confirmation.creneau.lieuAdresse}<br /><br />
                💳 Règlement sur place : espèces, chèque ou carte bancaire.</>
              )}
            </p>
            <button className="btn-principal" onClick={() => setConfirmation(null)}>Continuer la visite</button>
          </div>
        </div>
      )}

      {/* ================= MODIFIER UN ARTICLE ================= */}
      {editionId && (() => {
        const art = articles.find((xx) => xx.id === editionId);
        if (!art) return null;
        const photos = art.photos || (art.photo ? [art.photo] : []);
        return (
          <div className="voile" onClick={() => setEditionId(null)}>
            <div className="panneau" onClick={(e) => e.stopPropagation()}>
              <button className="fermer" onClick={() => setEditionId(null)}>✕</button>
              <div className="panneau-corps">
                <h2 className="panneau-nom">Modifier {art.ref}</h2>
                <Champ label="Titre" value={editForm.nom} onChange={(e) => setEditForm({ ...editForm, nom: e.target.value })} />
                <Champ label="Dimensions affichées" value={editForm.dims} onChange={(e) => setEditForm({ ...editForm, dims: e.target.value })} />
                <Champ label="Prix" suffixe="€" type="number" inputMode="decimal" step="0.10" value={editForm.prix}
                  onChange={(e) => setEditForm({ ...editForm, prix: e.target.value })} />
                <label className="label">Catégorie</label>
                <div className="choix-grille">
                  {categories.map((cc) => (
                    <button key={cc} className={"choix-case" + (editForm.categorie === cc ? " choisi" : "")}
                      onClick={() => setEditForm({ ...editForm, categorie: cc })}>{cc}</button>
                  ))}
                </div>
                <label className="label">Photos (modifications immédiates)</label>
                <div className="photos-rangee">
                  {photos.map((ph, i) => (
                    <div key={i} className="photo-vignette">
                      <img src={ph} alt="" />
                      <span className="photo-poids">{tailleKo(ph)} Ko</span>
                      <button className="photo-retirer" onClick={() => retirerPhoto(art, i)} aria-label="Retirer">✕</button>
                    </div>
                  ))}
                  {photos.length < 4 && (
                    <label className="photo-bouton">📷 + Vue
                      <input type="file" accept="image/*" className="photo-input"
                        onChange={(e) => {
                          const f = e.target.files && e.target.files[0];
                          if (f) ouvrirRecadrage(art, f);
                          e.target.value = "";
                        }} />
                    </label>
                  )}
                </div>
                <button className="btn-principal" onClick={() => {
                  db.collection("articles").doc(art.id).update({
                    nom: editForm.nom.trim() || art.nom,
                    dims: editForm.dims.trim() || "—",
                    prix: +editForm.prix || art.prix,
                    categorie: editForm.categorie || art.categorie,
                  }).then(() => { montrerToast(art.ref + " modifié"); setEditionId(null); })
                    .catch((e) => montrerToast("Erreur : " + e.message));
                }}>Enregistrer les modifications</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= CADRAGE PHOTO ================= */}
      {recadrage && (() => {
        const S = 300;
        const echelle = (S / Math.min(recadrage.w, recadrage.h)) * recadrage.zoom;
        const dw = recadrage.w * echelle, dh = recadrage.h * echelle;
        const x = recadrage.x === null ? (S - dw) / 2 : recadrage.x;
        const y = recadrage.y === null ? (S - dh) / 2 : recadrage.y;
        const borne = (v, min) => Math.min(0, Math.max(min, v));
        return (
          <div className="voile">
            <div className="panneau" onClick={(e) => e.stopPropagation()}>
              <div className="panneau-corps">
                <h2 className="panneau-nom">Cadrer la photo</h2>
                <p className="aide">Déplacez la photo avec le doigt, zoomez avec le curseur — ou gardez l’image entière sur fond blanc.</p>
                <div className="recadrage-zone"
                  onPointerDown={(e) => {
                    glisser.current = { sx: e.clientX, sy: e.clientY, ox: x, oy: y };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!glisser.current) return;
                    setRecadrage({ ...recadrage,
                      x: borne(glisser.current.ox + e.clientX - glisser.current.sx, S - dw),
                      y: borne(glisser.current.oy + e.clientY - glisser.current.sy, S - dh) });
                  }}
                  onPointerUp={() => { glisser.current = null; }}>
                  <img src={recadrage.src} alt="" style={{ width: dw, height: dh, left: x, top: y }} draggable={false} />
                </div>
                <label className="label">Zoom</label>
                <input type="range" min="1" max="3" step="0.01" value={recadrage.zoom} className="curseur"
                  onChange={(e) => {
                    const z2 = +e.target.value;
                    const base = S / Math.min(recadrage.w, recadrage.h);
                    const dw2 = recadrage.w * base * z2, dh2 = recadrage.h * base * z2;
                    const rapport = z2 / recadrage.zoom;
                    setRecadrage({ ...recadrage, zoom: z2,
                      x: borne(S / 2 - (S / 2 - x) * rapport, S - dw2),
                      y: borne(S / 2 - (S / 2 - y) * rapport, S - dh2) });
                  }} />
                <div className="resa-actions">
                  <button className="btn-secondaire mini-btn" onClick={() => { URL.revokeObjectURL(recadrage.src); setRecadrage(null); }}>Annuler</button>
                  <button className="btn-secondaire mini-btn" onClick={() => validerRecadrage(true)}>Image entière</button>
                  <button className="btn-principal petit" onClick={() => validerRecadrage(false)}>Valider ce cadrage</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= MENTIONS LÉGALES ================= */}
      {mentionsOuvertes && (
        <div className="voile" onClick={() => setMentionsOuvertes(false)}>
          <div className="panneau" onClick={(e) => e.stopPropagation()}>
            <button className="fermer" onClick={() => setMentionsOuvertes(false)}>✕</button>
            <div className="panneau-corps mentions">
              <h2 className="panneau-nom">Mentions légales</h2>
              <p><strong>Éditeur du site</strong><br />
                Nath Point Brod — [PRÉNOM NOM DE TA MÈRE], entrepreneure individuelle<br />
                Atelier : Rossillon (01510) · Point de vente : Belley (01300)<br />
                SIRET : [NUMÉRO SIRET]<br />
                Contact : [EMAIL DE CONTACT] · [TÉLÉPHONE — facultatif]</p>
              <p><strong>Directrice de la publication</strong> : [PRÉNOM NOM DE TA MÈRE]</p>
              <p><strong>Hébergement</strong><br />
                Site : GitHub Inc., 88 Colin P. Kelly Jr St, San Francisco, CA 94107, États-Unis (GitHub Pages)<br />
                Données : Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande (Firebase — données hébergées en région Paris, europe-west9)</p>

              <h2 className="panneau-nom" style={{ marginTop: 18 }}>Politique de confidentialité</h2>
              <p><strong>Données collectées.</strong> Lors d’une réservation, nous recueillons : nom, prénom, téléphone, adresse email, lieu de retrait choisi et, si vous l’acceptez, votre consentement à recevoir notre newsletter. Aucune donnée bancaire n’est collectée : le site ne propose pas de paiement en ligne.</p>
              <p><strong>Finalité et base légale.</strong> Ces données servent uniquement à traiter votre réservation et à vous recontacter pour la remise de la pièce (exécution de mesures précontractuelles), et — avec votre consentement explicite — à vous envoyer la newsletter des nouveautés (environ 1 email par mois).</p>
              <p><strong>Destinataires.</strong> Vos données sont accessibles à la seule éditrice du site. Elles ne sont ni vendues, ni transmises à des tiers. Elles sont stockées de façon sécurisée sur Firebase (Google), en Europe.</p>
              <p><strong>Durée de conservation.</strong> Les données de réservation sont supprimées au plus tard 1 an après la remise ou l’annulation. Les données de la newsletter sont conservées jusqu’à votre désinscription, possible à tout moment via le lien présent dans chaque email ou sur simple demande.</p>
              <p><strong>Cookies.</strong> Ce site n’utilise ni cookie publicitaire ni traceur d’audience.</p>
              <p><strong>Vos droits.</strong> Conformément au RGPD, vous disposez d’un droit d’accès, de rectification, d’effacement, d’opposition et de portabilité de vos données. Pour l’exercer : [EMAIL DE CONTACT]. Vous pouvez également adresser une réclamation à la CNIL (www.cnil.fr).</p>
            </div>
          </div>
        </div>
      )}

      {(enAtelier || utilisateur) && (
        <AtelierAssistant
          prefs={apparence}
          onUpdatePrefs={majApparence}
          context={{
            enAtelier,
            connectee: Boolean(utilisateur),
            ongletG,
            sousEcran,
          }}
          boutiquePhotos={articles
            .filter((a) => a.photo)
            .slice(0, 30)
            .map((a) => ({ id: "art-" + a.id, name: a.nom || a.ref || "Pièce boutique", dataUrl: a.photo }))}
          onToast={montrerToast}
        />
      )}

      {!enAtelier && utilisateur && (
        <button
          type="button"
          className="retour-atelier-fab"
          onClick={() => { window.location.hash = "#atelier"; }}
          aria-label="Revenir en mode Atelier"
        >
          <Scissors size={16} />
          <span>Atelier</span>
        </button>
      )}

      {enAtelier && utilisateur && (
        <nav className="atelier-mobile-nav" aria-label="Navigation mobile Atelier">
          <button
            type="button"
            className={"atelier-mnav-btn" + (ongletG === "creer" ? " actif" : "")}
            onClick={() => { setOngletG("creer"); setSousEcran("choix"); }}
          >
            <Scissors size={18} />
            <span>Créer</span>
          </button>
          <button
            type="button"
            className={"atelier-mnav-btn" + (ongletG === "publier" ? " actif" : "")}
            onClick={() => { setOngletG("publier"); setSousEcran("choix"); }}
          >
            <span className="atelier-mnav-icon-wrap">
              <Camera size={18} />
              {enAttente.length > 0 && <span className="atelier-mnav-badge">{enAttente.length}</span>}
            </span>
            <span>Publier</span>
          </button>
          <button
            type="button"
            className={"atelier-mnav-btn" + (ongletG === "resa" ? " actif" : "")}
            onClick={() => { setOngletG("resa"); setSousEcran("choix"); }}
          >
            <span className="atelier-mnav-icon-wrap">
              <Heart size={18} />
              {reservations.filter((r) => !r.statut).length > 0 && (
                <span className="atelier-mnav-badge">{reservations.filter((r) => !r.statut).length}</span>
              )}
            </span>
            <span>Résa</span>
          </button>
          <button
            type="button"
            className={"atelier-mnav-btn" + (ongletG === "news" ? " actif" : "")}
            onClick={() => { setOngletG("news"); setSousNews("post"); setSousEcran("choix"); }}
          >
            <Sparkles size={18} />
            <span>Studio</span>
          </button>
          <button
            type="button"
            className="atelier-mnav-btn boutique-switch"
            onClick={() => { window.location.hash = ""; }}
          >
            <Store size={18} />
            <span>Boutique</span>
          </button>
        </nav>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/* ================================================================== */
/*  Styles — charte Nath Point Brod (inchangés + barre de session)     */
/* ================================================================== */
export default NathPointBrod;
