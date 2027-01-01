import type { AppearanceChanges } from "./appearancePrefs";
import type { PhotoBgSceneId } from "./freePhotoBgEngine";
import type { StudioCreativeSpec } from "./studioCanvas";

export type AssistantMode = "guide" | "studio";

export interface LocalAssistantResponse {
  reply: string;
  refusedStructural: boolean;
  changes: AppearanceChanges;
  creative: StudioCreativeSpec | null;
  photoEdit: {
    action: "replace_background" | "remove_background";
    scene: PhotoBgSceneId;
    customTopColor?: string;
    customBottomColor?: string;
    sparkles?: boolean;
  } | null;
  offlineFallback: true;
}

function norm(text: string): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function detectAppearanceChanges(msg: string): AppearanceChanges {
  const n = norm(msg);
  const changes: AppearanceChanges = {};

  if (/(remet|reinitialis|par defaut|normal).*(affichage|texte|taille|tout)/.test(n)) {
    return { reset: true };
  }
  if (/(tres grand|beaucoup plus grand|tres gros)/.test(n) && /(texte|police|ecriture|lettre|lire)/.test(n)) {
    changes.fontSize = "tres-grand";
  } else if (/(agrandi|plus grand|plus gros|zoom|mieux lire)/.test(n) && /(texte|police|ecriture|lettre|appli|ecran)/.test(n)) {
    changes.fontSize = "grand";
  } else if (/(redui|plus petit|taille normale)/.test(n) && /(texte|police|ecriture)/.test(n)) {
    changes.fontSize = "normal";
  }

  if (/(contraste|plus fonce|plus lisible|plus net)/.test(n)) {
    changes.contrast = "fort";
  }
  if (/(gras|plus epais)/.test(n) && /(texte|police|ecriture)/.test(n)) {
    changes.fontWeight = "gras";
  }
  if (/(aere|espace|plus d espace|calme)/.test(n)) {
    changes.spacing = "aere";
  }
  if (/(gros bouton|bouton.*plus grand|plus facile a cliquer)/.test(n)) {
    changes.buttonSize = "grand";
  }
  if (/(police simple|ecriture simple|dyslexie|lisible)/.test(n)) {
    changes.fontFamily = "dyslexie";
  }

  return changes;
}

/**
 * 100% Free Always-Connected Local Knowledge Base for "IA Aide Appli".
 * Answers strictly questions about how the Nath Point Brod application works
 * and redirects creative/photo requests to "IA Photo & Création".
 */
export function runFreeLocalGuideAssistant(message: string): LocalAssistantResponse {
  const n = norm(message);
  const changes = detectAppearanceChanges(message);

  if (Object.keys(changes).length > 0) {
    return {
      reply:
        "C'est fait ☺ J'ai ajusté le confort d'affichage de l'application pour vous. Vous pouvez revenir par défaut à tout moment avec le bouton « Remettre par défaut » en haut.",
      refusedStructural: false,
      changes,
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // Strictly block creative / photo-editing requests in Guide mode
  const isCreativeOrPhotoEdit =
    /(enleve|retire|supprime|change|remplace).*(fond|arriere[\s-]?plan)/.test(n) ||
    /(cree|fais|prepare|genere).*(post|publication|reel|video|visuel|musique|affiche|story)/.test(n) ||
    /(idee.*post|idee.*creation|nuit etoilee|nouvel an|detourage|floute)/.test(n);

  if (isCreativeOrPhotoEdit && !/(comment|ou se trouve|ou trouver|explique)/.test(n)) {
    return {
      reply:
        "Je suis l'IA « Aide Appli », réservée uniquement aux questions sur le fonctionnement de l'application Nath Point Brod ☺\n\nPour modifier le fond d'une photo, créer une publication, une vidéo Reel ou trouver des idées, cliquez sur le bouton « ✨ IA Photo & Création » juste au-dessus !",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 1. Editing / deleting text, cards, badges, photos, blank page in Studio
  if (
    /(supprim|effac|enlev|modifi|encadre|texte|etiquette|piece unique|page blanche|ecran blanc|zero|autocollant|sticker|photo)/.test(n) &&
    /(studio|publication|photo|encadre|texte|etiquette|page blanche|autocollant|piece unique)/.test(n)
  ) {
    return {
      reply:
        "Dans le Studio Publications (onglet News & Studio), tout se modifie directement sur l'image sans chercher :\n\n• Touchez directement la signature, l'étiquette (« Pièce unique »), l'encadré du bas ou un autocollant sur la photo : une petite croix rouge ✕ apparaît dessus pour le supprimer, et une barre juste en dessous vous permet de modifier le texte.\n• Pour enlever uniquement la photo, cliquez sur « Retirer photo » sous l'aperçu.\n• Pour tout remettre à zéro sur un écran blanc, cliquez sur « Page blanche » juste sous l'aperçu !",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 2. Installing on phone / PWA
  if (
    /(telephone|iphone|android|install|ecran d accueil|application mobile|appli)/.test(n) &&
    /(install|mettre|ajouter|telephone|iphone|android|accueil)/.test(n)
  ) {
    return {
      reply:
        "Pour installer l'application Nath Point Brod sur votre téléphone :\n\n• Ouvrez votre espace Atelier (4 clics discrets sur « © Nath Point Brod » tout en bas de la boutique), puis cliquez sur « Appli téléphone ».\n• Sur iPhone (Safari) : touchez l'icône Partager en bas, puis « Sur l'écran d'accueil ».\n• Sur Android (Chrome) : touchez les 3 points en haut à droite puis « Installer l'application ».",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 3. Accessing Atelier / Admin secretly
  if (/(atelier|connecter|mot de passe|espace prive|acceder|ouvrir.*atelier|cacher.*cliente)/.test(n)) {
    return {
      reply:
        "Pour accéder à votre Atelier privé (invisible pour vos clientes) :\n\n• Descendez tout en bas de la boutique et touchez 4 fois rapidement « © Nath Point Brod » (ou ouvrez le lien avec #atelier).\n• Saisissez ensuite votre code atelier pour gérer vos articles, commandes, marchés et le Studio Publications.",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 4. Adding / editing products (Articles & Stock)
  if (/(article|creation|produit|stock|prix|ajouter.*piece|publier.*piece|vendu|boutique)/.test(n)) {
    return {
      reply:
        "Pour ajouter ou modifier une création en boutique :\n\n1. Ouvrez votre Atelier puis l'onglet « Articles & Stock ».\n2. Cliquez sur « + Nouvelle pièce », ajoutez vos photos, le nom, le prix, la catégorie et la description.\n3. Cliquez sur Enregistrer : la pièce apparaît aussitôt dans la boutique (et vous pouvez la passer en « Vendue » ou « Réservée » en 1 clic).",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 5. Reservations / Orders / Clients
  if (/(reservation|commande|client|confirmer|annuler|retrait|belley|rossillon)/.test(n)) {
    return {
      reply:
        "Pour gérer vos réservations clientes :\n\n1. Allez dans l'onglet « Commandes » de votre Atelier.\n2. Vous y voyez toutes les demandes avec les coordonnées de la cliente et le lieu choisi (Atelier à Rossillon ou dépôt La Grande Louve à Belley).\n3. Changez le statut en 1 clic (En attente, Confirmée, Prête ou Remise).",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 6. Markets / Calendar
  if (/(marche|date|evenement|stand|calendrier|salon)/.test(n)) {
    return {
      reply:
        "Pour gérer vos prochains marchés :\n\n1. Ouvrez l'onglet « Marchés » dans votre Atelier.\n2. Ajoutez la date, le lieu, les horaires et une petite note.\n3. Les dates s'affichent automatiquement sur votre boutique ET dans les modèles d'occasions du Studio Publications !",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 7. News & Studio Publications / Drafts / Video / Music
  if (/(news|studio|publication|brouillon|sauvegard|video|reel|musique|fond ia|gomme)/.test(n)) {
    return {
      reply:
        "Le Studio Publications (onglet « News & Studio ») fonctionne ainsi :\n\n• À l'ouverture, choisissez entre « Page blanche (zéro) », une nouvelle publication guidée ou un brouillon enregistré.\n• Votre travail s'enregistre tout seul automatiquement.\n• Cliquez directement sur n'importe quel texte, étiquette ou autocollant sur la photo pour le modifier ou le supprimer.\n• Utilisez « Fond IA » pour changer le décor d'une photo gratuitement, « Gommer » pour flouter un détail au doigt, et « Vidéo / Reel » + « Musique » pour créer un Reel animé.",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 8. Default helpful overview strictly about the app
  return {
    reply:
      "Je suis l'IA « Aide Appli » de Nath Point Brod ☺ Je peux vous expliquer étape par étape :\n\n• Comment ajouter ou modifier un article dans « Articles & Stock »\n• Comment gérer vos réservations dans « Commandes » et vos « Marchés »\n• Comment utiliser le Studio Publications (modifier/supprimer un texte, un encadré, une photo ou repartir d'une Page blanche)\n• Comment installer l'appli sur votre téléphone ou agrandir le texte.\n\nQuelle partie de l'application souhaitez-vous que je vous explique ?",
    refusedStructural: false,
    changes: {},
    creative: null,
    photoEdit: null,
    offlineFallback: true,
  };
}

function detectPhotoBgScene(msg: string): {
  action: "replace_background" | "remove_background";
  scene: PhotoBgSceneId;
  sparkles?: boolean;
} | null {
  const n = norm(msg);
  const asksBgChange =
    /(enleve|retire|supprime|change|remplace|mets|met|ajoute|pose|scene|fond|arriere[\s-]?plan|decor|detour)/.test(n) &&
    /(fond|arriere[\s-]?plan|decor|cuisine|salon|canape|chambre|bebe|nursery|salle de bain|bain|douche|table|cafe|petit[\s-]?dejeuner|terrasse|jardin|exterieur|nuit|etoil|nouvel an|noel|sapin|bois|studio|blanc|rose|printemps|fleur|neige|hiver|fete|dore|lin|creme|transparent|detour)/.test(n);

  if (!asksBgChange) return null;

  if (/(transparent|sans fond|png transparent|juste detoure|detoure uniquement)/.test(n)) {
    return { action: "remove_background", scene: "transparent" };
  }
  if (/(cuisine|plan de travail|torchon|tablier|comptoir)/.test(n)) {
    return { action: "replace_background", scene: "cuisine" };
  }
  if (/(salon|canape|fauteuil|sejour|table basse|coussin)/.test(n)) {
    return { action: "replace_background", scene: "salon" };
  }
  if (/(chambre|bebe|naissance|commode|nursery|berceau|doudou)/.test(n)) {
    return { action: "replace_background", scene: "chambre_bebe" };
  }
  if (/(salle de bain|bain|douche|lavabo|serviette|vasque)/.test(n)) {
    return { action: "replace_background", scene: "salle_bain" };
  }
  if (/(petit[\s-]?dejeuner|cafe|the|matin|table a manger)/.test(n)) {
    return { action: "replace_background", scene: "table_cafe" };
  }
  if (/(terrasse|exterieur|lavande|table de jardin|dehors)/.test(n)) {
    return { action: "replace_background", scene: "jardin_terrasse" };
  }
  if (/(nuit|etoil|lune|galaxie|ciel nocturne|feerique)/.test(n)) {
    return { action: "replace_background", scene: "nuit_etoilee", sparkles: true };
  }
  if (/(nouvel an|bonne annee|reveillon|champagne|feu d artifice)/.test(n)) {
    return { action: "replace_background", scene: "nouvel_an", sparkles: true };
  }
  if (/(fete|dore|or|paillette|chic)/.test(n)) {
    return { action: "replace_background", scene: "fete_doree", sparkles: true };
  }
  if (/(noel|sapin|guirlande)/.test(n)) {
    return { action: "replace_background", scene: "noel", sparkles: true };
  }
  if (/(hiver|neige|flocon)/.test(n)) {
    return { action: "replace_background", scene: "hiver_neige" };
  }
  if (/(bois|atelier|table|rustique|chaud|naturel)/.test(n)) {
    return { action: "replace_background", scene: "bois_atelier" };
  }
  if (/(rose|poudre|doux|pastel|saint valentin|coeur|romantique)/.test(n)) {
    return { action: "replace_background", scene: "rose_poudre" };
  }
  if (/(printemps|fleur|floral|jardin|champetre|herbe|verdure|feuille)/.test(n)) {
    return { action: "replace_background", scene: "printemps" };
  }
  if (/(lin|creme|beige|tissu|coton)/.test(n)) {
    return { action: "replace_background", scene: "lin_doux" };
  }
  return { action: "replace_background", scene: "studio_blanc" };
}

/**
 * 100% Free Always-Connected Local Creative Engine for "IA Photo & Création".
 * Guarantees photo background editing, posts, videos, and music NEVER get blocked
 * even if the cloud server is sleeping, busy, or offline.
 */
export function runFreeLocalStudioAssistant(
  message: string,
  hasAttachedPhotos: boolean
): LocalAssistantResponse {
  const n = norm(message);

  // 1. Photo background removal / replacement (runs 100% free locally!)
  const bgEdit = detectPhotoBgScene(message);
  if (bgEdit) {
    if (!hasAttachedPhotos) {
      return {
        reply:
          "Avec plaisir ☺ Ajoutez d'abord votre photo avec le bouton 🖼️ en bas à gauche, puis redemandez-moi le décor souhaité et je m'occupe du détourage gratuitement !",
        refusedStructural: false,
        changes: {},
        creative: null,
        photoEdit: null,
        offlineFallback: true,
      };
    }
    const sceneNames: Record<PhotoBgSceneId, string> = {
      cuisine: "une cuisine lumineuse en chêne",
      salon: "un salon cosy avec canapé en lin",
      chambre_bebe: "une chambre bébé douce",
      salle_bain: "une salle de bain lumineuse",
      table_cafe: "une table petit-déjeuner ensoleillée",
      jardin_terrasse: "une terrasse de jardin en bois",
      studio_blanc: "un fond studio blanc lumineux",
      lin_doux: "un tissu lin crème naturel",
      bois_atelier: "une table en bois d'atelier",
      rose_poudre: "une ambiance rose poudré",
      nouvel_an: "un décor festif Nouvel An",
      fete_doree: "une ambiance fête dorée",
      noel: "un décor chaleureux de Noël",
      printemps: "un décor fleuri de printemps",
      hiver_neige: "un décor d'hiver enneigé",
      nuit_etoilee: "une vraie nuit étoilée photographique",
      transparent: "un fond transparent détouré",
      custom: "votre décor sur-mesure",
    };
    return {
      reply: `C'est parti ☺ Je détoure votre création et j'applique ${sceneNames[bgEdit.scene] || "votre nouveau décor"} !`,
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: bgEdit,
      offlineFallback: true,
    };
  }

  // Extract optional price (e.g. "28 €", "28€", "28 euros")
  const priceMatch = message.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i);
  const badgeText = priceMatch ? `${priceMatch[1]} €` : "Pièce unique";

  // Detect palette
  const palette: StudioCreativeSpec["palette"] = /(rose|poudre|valentin|maman|tendre)/.test(n)
    ? "rose"
    : /(jaune|soleil|ete|marche|printemps)/.test(n)
    ? "jaune"
    : /(bordeaux|chic|noel|fete|hiver)/.test(n)
    ? "bordeaux"
    : /(vert|sapin|nature|sauge)/.test(n)
    ? "sapin"
    : /(bleu|papa|nuit|ciel)/.test(n)
    ? "bleu"
    : /(peche|chaleur|automne|doux)/.test(n)
    ? "peche"
    : "creme";

  // Detect music mood
  const musique = /(pop|dynamique|entraine|rythme)/.test(n)
    ? ("pop" as const)
    : /(jazz|chic|cosy)/.test(n)
    ? ("jazz" as const)
    : /(noel|hiver|fete)/.test(n)
    ? ("noel" as const)
    : /(romantique|valentin|amour|mariage)/.test(n)
    ? ("romantique" as const)
    : /(ete|soleil|marche)/.test(n)
    ? ("ete" as const)
    : /(berceuse|bebe|naissance|doudou)/.test(n)
    ? ("berceuse" as const)
    : /(joyeuse|printemps)/.test(n)
    ? ("joyeuse" as const)
    : ("lofi" as const);

  // 2. Standalone music request
  if (/(musique|melodie|bande son|sonorite)/.test(n) && !/(video|reel|montage|post|publication)/.test(n)) {
    return {
      reply: "Voici votre ambiance musicale prête à écouter et à utiliser pour vos créations ☺",
      refusedStructural: false,
      changes: {},
      creative: {
        mode: "music",
        music: {
          ambiance: musique,
          duree: 15,
          titre: "Mélodie Atelier Nath Point Brod",
        },
      },
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 3. Video / Reel request
  if (/(video|reel|tiktok|montage|anime|story anime)/.test(n)) {
    return {
      reply: "J'ai préparé votre vidéo Reel animée avec musique intégrée ☺",
      refusedStructural: false,
      changes: {},
      creative: {
        mode: "video",
        format: "story",
        palette,
        video: {
          format: "story",
          palette,
          titreIntro: "Nouveauté Atelier",
          sousTitreIntro: "Brodé main à Rossillon",
          ctaFin: "nathpointbrod.fr",
          musique,
          dureeParPhoto: 3,
          transition: "fondu",
        },
        caption:
          "Fraîchement sortie de l'atelier ✨\nUne pièce unique brodée avec soin à Rossillon.\n👉 Découvrez toutes les créations sur nathpointbrod.fr\n\n#NathPointBrod #BroderieArtisanale #FaitMain #Rossillon #Belley",
      },
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 4. Ideas / Inspiration request (no photos attached, asking for ideas)
  if (/(idee|inspiration|quoi poster|conseil|texte pour)/.test(n) && !hasAttachedPhotos) {
    return {
      reply:
        "Voici 3 idées de publications faciles pour cette semaine ☺\n\n1. « Coulisses du tambour » : une photo gros plan de vos fils ou de la broderie en cours — légende : « Point après point, une nouvelle pièce unique prend vie à l'atelier de Rossillon ✨ ».\n2. « Zoom pièce unique » : votre création du moment avec son prix et le lien nathpointbrod.fr.\n3. « Idée cadeau personnalisée » : rappelez que vous brodez au prénom pour les naissances, anniversaires et fêtes, avec retrait à Rossillon ou chez La Grande Louve à Belley.",
      refusedStructural: false,
      changes: {},
      creative: null,
      photoEdit: null,
      offlineFallback: true,
    };
  }

  // 5. Publication / Post creation
  const format: StudioCreativeSpec["format"] = /(story|9:16|vertical)/.test(n)
    ? "story"
    : /(banniere|facebook|16:9|couverture)/.test(n)
    ? "banniere"
    : /(carre|1:1)/.test(n)
    ? "carre"
    : "portrait";

  const titre = /(marche|stand)/.test(n)
    ? "Rendez-vous au marché"
    : /(noel|sapin)/.test(n)
    ? "Cadeaux brodés de Noël"
    : /(naissance|bebe|doudou)/.test(n)
    ? "Souvenir brodé pour bébé"
    : /(nouvel an|bonne annee)/.test(n)
    ? "Belle année créative"
    : "Fraîchement sortie de l'atelier";

  return {
    reply: hasAttachedPhotos
      ? "Voici votre publication prête à télécharger avec sa légende ☺ Vous pouvez me demander de changer la couleur, le titre ou de la passer en vidéo avec musique !"
      : "J'ai préparé votre publication prête à l'emploi ☺ Ajoutez une photo avec le bouton 🖼️ si vous souhaitez y placer votre création !",
    refusedStructural: false,
    changes: {},
    creative: {
      mode: "post",
      format,
      palette,
      gabarit: "g1",
      titre,
      texte: "Pièce unique brodée à la main à Rossillon",
      badgeText,
      cta: "nathpointbrod.fr",
      caption: `${titre} ✨\nPièce unique brodée avec soin à l'atelier de Rossillon.\nRetrait à l'atelier ou chez La Grande Louve à Belley.\n👉 À découvrir sur nathpointbrod.fr\n\n#NathPointBrod #BroderiePersonnalisee #FaitMain #ArtisanatFrancais #Rossillon`,
    },
    photoEdit: null,
    offlineFallback: true,
  };
}

/**
 * 100% Free Always-Connected Live Publication Editor fallback.
 * Inspects Nathalie's currently open publication and applies direct surgical edits
 * (background swaps, text size, transparent text, text color, deletions, fonts, filters, prices).
 */
export function runFreeLocalLiveStudioEdit(
  message: string,
  currentDesign: {
    textScale?: number;
    hideCardBg?: boolean;
    title?: string;
    hasPhoto?: boolean;
  } | null
): {
  reply: string;
  patch: Record<string, unknown>;
  photoEdit: {
    action: "replace_background" | "remove_background";
    scene: PhotoBgSceneId;
    sparkles?: boolean;
  } | null;
  ideas: string[];
} {
  const n = norm(message);
  const patch: Record<string, unknown> = {};
  const actions: string[] = [];
  const curScale = typeof currentDesign?.textScale === "number" ? currentDesign.textScale : 1;

  // 1. Background removal / replacement on the live photo
  const bgEdit = detectPhotoBgScene(message);
  if (bgEdit) {
    if (currentDesign && currentDesign.hasPhoto === false) {
      return {
        reply:
          "Je vois votre publication en cours, mais il n'y a pas encore de photo dessus ☺ Ajoutez d'abord une photo dans l'onglet « Médias », puis redemandez-moi le décor !",
        patch: {},
        photoEdit: null,
        ideas: [],
      };
    }
    actions.push("j'ai changé le fond de votre photo");
  }

  // 2. Text size up / down
  if (/(agrandi|augmente|plus grand|plus gros|grossi).*(texte|ecriture|police|titre|lettre)/.test(n) || /(texte|ecriture|police|titre).*(plus grand|plus gros|agrandi|augmente)/.test(n)) {
    const nextScale = Math.min(1.8, Math.round((curScale + 0.2) * 100) / 100);
    patch.textScale = nextScale;
    actions.push(`j'ai agrandi l'écriture (${Math.round(nextScale * 100)} %)`);
  } else if (/(redui|baisse|diminue|plus petit|rapetiss).*(texte|ecriture|police|titre|lettre)/.test(n) || /(texte|ecriture|police|titre).*(plus petit|redui|baisse)/.test(n)) {
    const nextScale = Math.max(0.6, Math.round((curScale - 0.2) * 100) / 100);
    patch.textScale = nextScale;
    actions.push(`j'ai réduit l'écriture (${Math.round(nextScale * 100)} %)`);
  } else if (/(taille normale).*(texte|ecriture|police)/.test(n)) {
    patch.textScale = 1;
    actions.push("j'ai remis l'écriture à sa taille normale");
  }

  // 3. Transparent text (sans fond) vs with background card
  if (/(sans fond|direct sur la photo|retire l encadre|enleve l encadre|supprime l encadre|pas de fond|enleve le fond blanc|retire le fond blanc)/.test(n)) {
    patch.hideCardBg = true;
    actions.push("j'ai mis le texte sans fond directement sur la photo");
  } else if (/(remet.*fond|avec fond|avec encadre|remet.*encadre)/.test(n)) {
    patch.hideCardBg = false;
    actions.push("j'ai remis l'encadré derrière le texte");
  }

  // 4. Text color
  if (/(texte|ecriture|titre|lettre).*(blanc|blanche)/.test(n) || /(en blanc)/.test(n)) {
    patch.textColor = "#FFFFFF";
    actions.push("j'ai passé l'écriture en blanc");
  } else if (/(texte|ecriture|titre|lettre).*(noir|fonce)/.test(n) || /(en noir)/.test(n)) {
    patch.textColor = "#2D2527";
    actions.push("j'ai passé l'écriture en noir doux");
  } else if (/(texte|ecriture|titre|lettre).*(bordeaux|rouge)/.test(n) || /(en bordeaux)/.test(n)) {
    patch.textColor = "#6D071A";
    actions.push("j'ai passé l'écriture en bordeaux");
  } else if (/(texte|ecriture|titre|lettre).*(dore|or|creme|jaune)/.test(n)) {
    patch.textColor = "#FDF3C7";
    actions.push("j'ai passé l'écriture en crème doré");
  } else if (/(texte|ecriture|titre|lettre).*(rose)/.test(n)) {
    patch.textColor = "#F8BBD0";
    actions.push("j'ai passé l'écriture en rose clair");
  }

  // 5. Targeted deletions
  if (/(supprim|enlev|effac|retir).*(tout.*texte|tous.*texte)/.test(n)) {
    patch.showLogo = false;
    patch.brandText = "";
    patch.kicker = "";
    patch.title = "";
    patch.subtitle = "";
    patch.badge = "";
    patch.cta = "";
    actions.push("j'ai effacé tous les textes de la publication");
  } else {
    if (/(supprim|enlev|effac|retir).*(etiquette|piece unique|badge|prix)/.test(n)) {
      patch.badge = "";
      actions.push("j'ai supprimé l'étiquette");
    }
    if (/(supprim|enlev|effac|retir).*(signature|logo|nath point brod)/.test(n)) {
      patch.showLogo = false;
      patch.brandText = "";
      actions.push("j'ai supprimé la signature en haut");
    }
    if (/(supprim|enlev|effac|retir).*(sous[\s-]?titre)/.test(n)) {
      patch.subtitle = "";
      actions.push("j'ai supprimé le sous-titre");
    } else if (/(supprim|enlev|effac|retir).*(titre)/.test(n)) {
      patch.title = "";
      actions.push("j'ai supprimé le titre");
    }
    if (/(supprim|enlev|effac|retir).*(site|lien|bouton|nathpointbrod)/.test(n)) {
      patch.cta = "";
      actions.push("j'ai supprimé le bouton du bas");
    }
    if (/(supprim|enlev|effac|retir).*(petite phrase|nouveaute|sur[\s-]?titre)/.test(n)) {
      patch.kicker = "";
      actions.push("j'ai supprimé la petite phrase du haut");
    }
  }
  if (/(supprim|enlev|effac|retir).*(la photo|photo)/.test(n) && !bgEdit) {
    patch.clearPhoto = true;
    actions.push("j'ai retiré la photo");
  }
  if (/(supprim|enlev|effac|retir).*(autocollant|sticker|deco)/.test(n)) {
    patch.clearAccessories = true;
    actions.push("j'ai supprimé les autocollants");
  }

  // 6. Font style & alignment
  if (/(manuscrit|attache|calligraphie)/.test(n)) {
    patch.fontStyle = "manuscrit";
    actions.push("j'ai mis l'écriture manuscrite");
  } else if (/(police moderne|ecriture moderne)/.test(n)) {
    patch.fontStyle = "moderne";
    actions.push("j'ai mis l'écriture moderne");
  } else if (/(editorial|classique|serif)/.test(n)) {
    patch.fontStyle = "editorial";
    actions.push("j'ai mis l'écriture éditoriale");
  }
  if (/(centre|au milieu)/.test(n) && /(texte|titre|ecriture)/.test(n)) {
    patch.align = "center";
    actions.push("j'ai centré le texte");
  } else if (/(a gauche)/.test(n) && /(texte|titre|ecriture)/.test(n)) {
    patch.align = "left";
    actions.push("j'ai aligné le texte à gauche");
  }

  // 7. Photo filters
  if (/(noir et blanc|noir & blanc)/.test(n)) {
    patch.filterId = "editorial_nb";
    actions.push("j'ai appliqué le filtre Noir & Blanc");
  } else if (/(plus lumineu|eclairci|lumiere douce)/.test(n)) {
    patch.filterId = "lumiere";
    actions.push("j'ai éclairci la photo");
  } else if (/(soleil|plus chaud)/.test(n)) {
    patch.filterId = "or";
    actions.push("j'ai réchauffé la lumière de la photo");
  } else if (/(rose pastel)/.test(n)) {
    patch.filterId = "douceur";
    actions.push("j'ai appliqué le filtre Rosé pastel");
  }

  // 8. Price / badge extraction
  const priceMatch = message.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i);
  if (priceMatch) {
    patch.badge = `${priceMatch[1]} €`;
    actions.push(`j'ai mis l'étiquette à ${priceMatch[1]} €`);
  }

  // 9. Explicit new title ("change le titre en/par/pour ...")
  const titleMatch = message.match(
    /(?:titre|ecris|mets)\s+(?:en|par|pour|:)?\s*[«"']?([^»"'\n]{3,65})[»"']?/i
  );
  if (
    titleMatch &&
    /(titre|ecris)/.test(n) &&
    !/(taille|plus grand|plus petit|couleur|blanc|noir|bordeaux|rose|sans fond|supprim|enlev)/.test(n)
  ) {
    const cleanTitle = titleMatch[1].trim();
    if (cleanTitle.length >= 2) {
      patch.title = cleanTitle;
      actions.push(`j'ai mis le titre « ${cleanTitle} »`);
    }
  }

  // 10. Palette change if explicitly asked
  if (!patch.textColor && /(ambiance|palette|couleur|theme)/.test(n)) {
    if (/rose/.test(n)) {
      patch.palette = "rose";
      actions.push("j'ai passé l'ambiance en Rose poudré");
    } else if (/jaune|soleil/.test(n)) {
      patch.palette = "jaune";
      actions.push("j'ai passé l'ambiance en Jaune doux");
    } else if (/bordeaux/.test(n)) {
      patch.palette = "bordeaux";
      actions.push("j'ai passé l'ambiance en Bordeaux");
    } else if (/vert|sauge|sapin/.test(n)) {
      patch.palette = "sapin";
      actions.push("j'ai passé l'ambiance en Sauge atelier");
    } else if (/bleu/.test(n)) {
      patch.palette = "bleu";
      actions.push("j'ai passé l'ambiance en Bleu brume");
    } else if (/creme|beige/.test(n)) {
      patch.palette = "creme";
      actions.push("j'ai passé l'ambiance en Crème lin");
    }
  }

  if (actions.length > 0 || bgEdit) {
    const summary = actions.length > 0 ? actions.join(", ") : "j'ai mis à jour votre publication";
    return {
      reply: `C'est fait sur votre publication en cours ☺ ${summary.charAt(0).toUpperCase() + summary.slice(1)}.`,
      patch,
      photoEdit: bgEdit,
      ideas: [],
    };
  }

  // Default fallback if she asked for a fresh title/rewrite on her current publication
  const fallback = runFreeLocalStudioAssistant(message, Boolean(currentDesign?.hasPhoto));
  if (fallback.creative) {
    if (fallback.creative.titre) patch.title = fallback.creative.titre;
    if (fallback.creative.texte) patch.subtitle = fallback.creative.texte;
    if (fallback.creative.badgeText) patch.badge = fallback.creative.badgeText;
    if (fallback.creative.caption) patch.caption = fallback.creative.caption;
  }
  return {
    reply:
      "J'ai mis à jour votre publication en cours ☺ Dites-moi si vous voulez agrandir le texte, le mettre sans fond, changer le décor photo ou ajuster une phrase !",
    patch,
    photoEdit: fallback.photoEdit,
    ideas: [],
  };
}
