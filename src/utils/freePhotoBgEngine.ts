/**
 * 100% Free Client-Side Neural Background Removal + Realistic Studio Photo Replacement
 * Uses @imgly/background-removal (ISNet FP16 neural net in-browser via onnxruntime-web@1.21.0 WASM)
 * and composites the cleanly cut-out subject directly onto real DSLR editorial photography backdrops.
 */

import sceneNuitEtoilee from "../assets/images/scene_nuit_etoilee_1798816700826.jpg";
import sceneNouvelAn from "../assets/images/scene_nouvel_an_1798816701042.jpg";
import sceneNoel from "../assets/images/scene_noel_1798816703903.jpg";
import sceneFeteDoree from "../assets/images/scene_fete_doree_1798816701208.jpg";
import sceneBoisAtelier from "../assets/images/scene_bois_atelier_1798816702404.jpg";
import sceneLinDoux from "../assets/images/scene_lin_doux_1798816703589.jpg";
import sceneRosePoudre from "../assets/images/scene_rose_poudre_1798816723967.jpg";
import scenePrintemps from "../assets/images/scene_printemps_1798816726882.jpg";
import sceneHiverNeige from "../assets/images/scene_hiver_neige_1798816727019.jpg";
import sceneStudioBlanc from "../assets/images/scene_studio_blanc_1798816726491.jpg";
import sceneCuisine from "../assets/images/scene_cuisine_1798820296704.jpg";
import sceneSalonCanape from "../assets/images/scene_salon_canape_1798820298508.jpg";
import sceneChambreBebe from "../assets/images/scene_chambre_bebe_1798820297454.jpg";
import sceneSalleBain from "../assets/images/scene_salle_bain_1798820297655.jpg";
import sceneTableCafe from "../assets/images/scene_table_cafe_1798820300205.jpg";
import sceneJardinTerrasse from "../assets/images/scene_jardin_terrasse_1798820300274.jpg";

export type PhotoBgSceneId =
  | "cuisine"
  | "salon"
  | "chambre_bebe"
  | "salle_bain"
  | "table_cafe"
  | "jardin_terrasse"
  | "nouvel_an"
  | "nuit_etoilee"
  | "noel"
  | "fete_doree"
  | "studio_blanc"
  | "lin_doux"
  | "bois_atelier"
  | "rose_poudre"
  | "printemps"
  | "hiver_neige"
  | "transparent"
  | "custom";

export interface PhotoBgSceneMeta {
  id: Exclude<PhotoBgSceneId, "custom">;
  label: string;
  shortLabel: string;
  previewGradient: string;
  imageUrl?: string;
}

export interface PhotoBgCustomOptions {
  topColor?: string;
  bottomColor?: string;
  sparkles?: boolean;
}

const SCENE_PHOTO_MAP: Partial<
  Record<
    PhotoBgSceneId,
    {
      url: string;
      ambientTint: string;
      ambientAlpha: number;
      shadowAlpha: number;
      surfaceYRatio: number;
    }
  >
> = {
  cuisine: {
    url: sceneCuisine,
    ambientTint: "#FFF3DC",
    ambientAlpha: 0.05,
    shadowAlpha: 0.32,
    surfaceYRatio: 0.87,
  },
  salon: {
    url: sceneSalonCanape,
    ambientTint: "#FBF1E3",
    ambientAlpha: 0.05,
    shadowAlpha: 0.3,
    surfaceYRatio: 0.87,
  },
  chambre_bebe: {
    url: sceneChambreBebe,
    ambientTint: "#FFF6EB",
    ambientAlpha: 0.04,
    shadowAlpha: 0.28,
    surfaceYRatio: 0.87,
  },
  salle_bain: {
    url: sceneSalleBain,
    ambientTint: "#FAF7F2",
    ambientAlpha: 0.04,
    shadowAlpha: 0.28,
    surfaceYRatio: 0.87,
  },
  table_cafe: {
    url: sceneTableCafe,
    ambientTint: "#FBEBD2",
    ambientAlpha: 0.06,
    shadowAlpha: 0.34,
    surfaceYRatio: 0.87,
  },
  jardin_terrasse: {
    url: sceneJardinTerrasse,
    ambientTint: "#FFF4D6",
    ambientAlpha: 0.05,
    shadowAlpha: 0.32,
    surfaceYRatio: 0.87,
  },
  nuit_etoilee: {
    url: sceneNuitEtoilee,
    ambientTint: "#7DA2E8",
    ambientAlpha: 0.09,
    shadowAlpha: 0.52,
    surfaceYRatio: 0.89,
  },
  nouvel_an: {
    url: sceneNouvelAn,
    ambientTint: "#F4CE78",
    ambientAlpha: 0.08,
    shadowAlpha: 0.5,
    surfaceYRatio: 0.88,
  },
  noel: {
    url: sceneNoel,
    ambientTint: "#F6CE7E",
    ambientAlpha: 0.07,
    shadowAlpha: 0.44,
    surfaceYRatio: 0.88,
  },
  fete_doree: {
    url: sceneFeteDoree,
    ambientTint: "#F8E3B5",
    ambientAlpha: 0.05,
    shadowAlpha: 0.28,
    surfaceYRatio: 0.88,
  },
  studio_blanc: {
    url: sceneStudioBlanc,
    ambientTint: "#FFFFFF",
    ambientAlpha: 0.02,
    shadowAlpha: 0.22,
    surfaceYRatio: 0.88,
  },
  lin_doux: {
    url: sceneLinDoux,
    ambientTint: "#F6E9D7",
    ambientAlpha: 0.04,
    shadowAlpha: 0.28,
    surfaceYRatio: 0.88,
  },
  bois_atelier: {
    url: sceneBoisAtelier,
    ambientTint: "#F2D5AE",
    ambientAlpha: 0.05,
    shadowAlpha: 0.34,
    surfaceYRatio: 0.88,
  },
  rose_poudre: {
    url: sceneRosePoudre,
    ambientTint: "#F5D0DC",
    ambientAlpha: 0.05,
    shadowAlpha: 0.24,
    surfaceYRatio: 0.88,
  },
  printemps: {
    url: scenePrintemps,
    ambientTint: "#FFF3D2",
    ambientAlpha: 0.05,
    shadowAlpha: 0.28,
    surfaceYRatio: 0.88,
  },
  hiver_neige: {
    url: sceneHiverNeige,
    ambientTint: "#D8EBFA",
    ambientAlpha: 0.06,
    shadowAlpha: 0.3,
    surfaceYRatio: 0.88,
  },
};

export const PHOTO_BG_SCENES: PhotoBgSceneMeta[] = [
  {
    id: "cuisine",
    label: "Cuisine lumineuse (plan de travail chêne)",
    shortLabel: "Cuisine",
    previewGradient: "linear-gradient(135deg, #FAF3E6 0%, #DFC6A4 100%)",
    imageUrl: sceneCuisine,
  },
  {
    id: "salon",
    label: "Salon cosy (canapé lin & table basse)",
    shortLabel: "Salon",
    previewGradient: "linear-gradient(135deg, #F8EFE4 0%, #D9C4AF 100%)",
    imageUrl: sceneSalonCanape,
  },
  {
    id: "chambre_bebe",
    label: "Chambre bébé douce & commode bois",
    shortLabel: "Chambre bébé",
    previewGradient: "linear-gradient(135deg, #FFF7EE 0%, #EEDAC5 100%)",
    imageUrl: sceneChambreBebe,
  },
  {
    id: "salle_bain",
    label: "Salle de bain lumineuse & pierre douce",
    shortLabel: "Salle de bain",
    previewGradient: "linear-gradient(135deg, #F7F5F0 0%, #DDD6CB 100%)",
    imageUrl: sceneSalleBain,
  },
  {
    id: "table_cafe",
    label: "Table petit-déjeuner & soleil matin",
    shortLabel: "Table matin",
    previewGradient: "linear-gradient(135deg, #FFF2DD 0%, #D9B07F 100%)",
    imageUrl: sceneTableCafe,
  },
  {
    id: "jardin_terrasse",
    label: "Terrasse jardin & table bois au soleil",
    shortLabel: "Terrasse",
    previewGradient: "linear-gradient(135deg, #F1F6EA 0%, #C8D8B5 100%)",
    imageUrl: sceneJardinTerrasse,
  },
  {
    id: "studio_blanc",
    label: "Studio photo blanc pur",
    shortLabel: "Studio blanc",
    previewGradient: "linear-gradient(135deg, #FFFFFF 0%, #F6F2EC 100%)",
    imageUrl: sceneStudioBlanc,
  },
  {
    id: "lin_doux",
    label: "Lin naturel d'atelier",
    shortLabel: "Lin doux",
    previewGradient: "linear-gradient(135deg, #FAF3E8 0%, #E7D9C5 100%)",
    imageUrl: sceneLinDoux,
  },
  {
    id: "bois_atelier",
    label: "Table chêne & atelier",
    shortLabel: "Bois atelier",
    previewGradient: "linear-gradient(135deg, #F5ECE0 0%, #D9B68C 60%, #A9794A 100%)",
    imageUrl: sceneBoisAtelier,
  },
  {
    id: "rose_poudre",
    label: "Enduit rose poudré",
    shortLabel: "Rose poudré",
    previewGradient: "linear-gradient(135deg, #FFF5F8 0%, #FAD6E3 100%)",
    imageUrl: sceneRosePoudre,
  },
  {
    id: "nuit_etoilee",
    label: "Nuit étoilée (photo réelle)",
    shortLabel: "Nuit étoilée",
    previewGradient: "linear-gradient(135deg, #090E24 0%, #1B2A59 55%, #6A7BB8 100%)",
    imageUrl: sceneNuitEtoilee,
  },
  {
    id: "nouvel_an",
    label: "Nouvel An chic & bokeh or",
    shortLabel: "Nouvel An",
    previewGradient: "linear-gradient(135deg, #16182B 0%, #3A2C4A 52%, #D4A94E 100%)",
    imageUrl: sceneNouvelAn,
  },
  {
    id: "noel",
    label: "Noël chalet & guirlandes",
    shortLabel: "Noël",
    previewGradient: "linear-gradient(135deg, #1B3B2F 0%, #2E5A44 55%, #D9A74A 100%)",
    imageUrl: sceneNoel,
  },
  {
    id: "fete_doree",
    label: "Soie champagne & lumière or",
    shortLabel: "Fête dorée",
    previewGradient: "linear-gradient(135deg, #FFF7E2 0%, #F4D89C 55%, #C9963B 100%)",
    imageUrl: sceneFeteDoree,
  },
  {
    id: "printemps",
    label: "Jardin de printemps flouté",
    shortLabel: "Printemps",
    previewGradient: "linear-gradient(135deg, #F4FAF0 0%, #DCEFD8 55%, #F9EAC3 100%)",
    imageUrl: scenePrintemps,
  },
  {
    id: "hiver_neige",
    label: "Hiver & sapins enneigés",
    shortLabel: "Hiver",
    previewGradient: "linear-gradient(135deg, #E8F1FA 0%, #C7DCF0 60%, #FFFFFF 100%)",
    imageUrl: sceneHiverNeige,
  },
  {
    id: "transparent",
    label: "Sans fond (détouré PNG)",
    shortLabel: "Sans fond",
    previewGradient:
      "repeating-conic-gradient(#EBE5DE 0% 25%, #FFFFFF 0% 50%) 50% / 14px 14px",
  },
];

// Cache transparent subject cutouts by source key so switching backgrounds is instant!
const cutoutCache = new Map<string, HTMLCanvasElement>();

function hashSourceKey(src: string): string {
  let h = 2166136261;
  const step = Math.max(1, Math.floor(src.length / 240));
  for (let i = 0; i < src.length; i += step) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `v2_${src.length}_${(h >>> 0).toString(36)}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossible de charger l'image."));
    img.src = src;
  });
}

async function prepareSourceBlob(
  src: string,
  maxSide = 1200
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImageElement(src);
  const w0 = img.naturalWidth || img.width || 800;
  const h0 = img.naturalHeight || img.height || 800;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(64, Math.round(w0 * scale));
  const h = Math.max(64, Math.round(h0 * scale));

  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible.");
  ctx.drawImage(img, 0, 0, w, h);

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Conversion image impossible."))),
      "image/png"
    );
  });
  return { blob, width: w, height: h };
}

/**
 * Cleans faint green/background halo on semi-transparent cutout edge pixels
 * and removes isolated low-alpha noise so plush/embroidered outlines blend naturally.
 */
function refineCutoutEdges(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d");
  if (!ctx) return 0;
  const { width, height } = canvas;
  const id = ctx.getImageData(0, 0, width, height);
  const d = id.data;
  const total = width * height;
  let transparentCount = 0;

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const a = d[idx + 3];
    if (a < 18) {
      d[idx + 3] = 0;
      transparentCount++;
      continue;
    }
    // Softly tighten & despill semi-transparent fringe pixels (e.g. green foliage halo)
    if (a < 230) {
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      // If green channel dominates strongly on a fringe pixel, neutralize green spill
      const avgRB = (r + b) * 0.5;
      if (g > avgRB + 14) {
        d[idx + 1] = Math.round(avgRB + (g - avgRB) * 0.35);
      }
      // Smooth S-curve on fringe alpha for crisp, natural plush edges
      const norm = (a - 18) / (230 - 18);
      d[idx + 3] = Math.round(Math.pow(norm, 1.15) * 230);
      if (d[idx + 3] < 12) {
        d[idx + 3] = 0;
        transparentCount++;
      }
    }
  }

  ctx.putImageData(id, 0, 0);
  return transparentCount / Math.max(1, total);
}

/**
 * Extracts the foreground subject as a clean transparent RGBA canvas using
 * real neural AI (@imgly/background-removal with onnxruntime-web@1.21.0 WASM).
 * Tries high-precision ISNet FP16 first, then ISNet Quint8 if needed.
 */
export async function extractSubjectCutoutFree(
  sourceSrc: string,
  onProgress?: (pct: number, label: string) => void
): Promise<HTMLCanvasElement> {
  const key = hashSourceKey(sourceSrc);
  const cached = cutoutCache.get(key);
  if (cached) {
    onProgress?.(88, "Application du nouveau décor photo…");
    return cached;
  }

  onProgress?.(8, "Préparation de votre photo…");
  const { blob } = await prepareSourceBlob(sourceSrc, 1200);

  const mod = await import("@imgly/background-removal");
  const removeBackground = mod.removeBackground;

  const modelsToTry: Array<"isnet_fp16" | "isnet_quint8"> = ["isnet_fp16", "isnet_quint8"];
  let lastError: unknown = null;

  for (const model of modelsToTry) {
    try {
      onProgress?.(
        14,
        model === "isnet_fp16"
          ? "Détourage haute précision de votre création…"
          : "Nouvel essai en mode rapide…"
      );

      const resultBlob = await removeBackground(blob, {
        model,
        device: "cpu",
        output: {
          format: "image/png",
          quality: 0.95,
        },
        progress: (stageKey: string, current: number, total: number) => {
          if (!onProgress || !total) return;
          const ratio = Math.max(0, Math.min(1, current / total));
          if (stageKey.includes("fetch")) {
            onProgress(16 + Math.round(ratio * 46), "Chargement du moteur de détourage (1re fois)…");
          } else {
            onProgress(64 + Math.round(ratio * 22), "Découpage précis des contours…");
          }
        },
      });

      const outUrl = URL.createObjectURL(resultBlob);
      try {
        const outImg = await loadImageElement(outUrl);
        const canvas = document.createElement("canvas");
        canvas.width = outImg.naturalWidth || outImg.width;
        canvas.height = outImg.naturalHeight || outImg.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(outImg, 0, 0);

        const removedRatio = refineCutoutEdges(canvas);
        // Sanity check: ensure the model actually cut out a background (>4% transparent)
        if (removedRatio < 0.04 && model === "isnet_fp16") {
          console.warn("Détourage isnet_fp16 trop faible, essai isnet_quint8…");
          continue;
        }

        cutoutCache.set(key, canvas);
        return canvas;
      } finally {
        URL.revokeObjectURL(outUrl);
      }
    } catch (err) {
      lastError = err;
      console.warn(`Erreur détourage ${model}:`, err);
    }
  }

  throw new Error(
    lastError instanceof Error && lastError.message
      ? "Le moteur de détourage photo n'a pas pu se charger (vérifiez votre connexion internet puis réessayez)."
      : "Impossible de détourer cette photo pour le moment."
  );
}

/**
 * Draws an image covering the target canvas cleanly (object-fit: cover),
 * aligned slightly toward the bottom so tabletop horizons sit naturally.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  outW: number,
  outH: number,
  biasY = 0.62
) {
  const iw = img.naturalWidth || img.width || 1024;
  const ih = img.naturalHeight || img.height || 1024;
  const scale = Math.max(outW / iw, outH / ih);
  const sw = outW / scale;
  const sh = outH / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * biasY;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
}

function paintCustomGradientBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  custom?: PhotoBgCustomOptions
): { ambientTint: string; ambientAlpha: number; shadowAlpha: number } {
  const topCol = custom?.topColor || "#FAF4EC";
  const botCol = custom?.bottomColor || "#EFE0D0";
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, topCol);
  bg.addColorStop(1, botCol);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle realistic soft studio spotlight glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, w * 0.04, w * 0.5, h * 0.42, w * 0.68);
  glow.addColorStop(0, "rgba(255,255,255,0.22)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  return { ambientTint: topCol, ambientAlpha: 0.04, shadowAlpha: 0.28 };
}

/**
 * Finds the tight non-transparent bounding box of the cut-out subject.
 */
function findAlphaBounds(canvas: HTMLCanvasElement): {
  x: number;
  y: number;
  w: number;
  h: number;
  touchesBottom: boolean;
} {
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  const step = Math.max(1, Math.floor(Math.max(width, height) / 400));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    return { x: 0, y: 0, w: width, h: height, touchesBottom: true };
  }
  const touchesBottom = maxY >= height * 0.94;
  return {
    x: Math.max(0, minX - step),
    y: Math.max(0, minY - step),
    w: Math.min(width - Math.max(0, minX - step), maxX - minX + step * 2),
    h: Math.min(height - Math.max(0, minY - step), maxY - minY + step * 2),
    touchesBottom,
  };
}

/**
 * Full pipeline: removes background with real free neural AI (ISNet FP16) + composites
 * the subject seamlessly inside her photo onto a realistic studio photograph backdrop.
 */
export async function replacePhotoBackgroundFree(
  sourceSrc: string,
  scene: PhotoBgSceneId,
  custom?: PhotoBgCustomOptions,
  onProgress?: (pct: number, label: string) => void
): Promise<string> {
  const cutout = await extractSubjectCutoutFree(sourceSrc, onProgress);
  onProgress?.(92, "Intégration lumineuse sur le décor photo…");

  const outW = Math.max(720, Math.min(1200, cutout.width));
  const outH = Math.max(720, Math.min(1400, Math.round((cutout.height / cutout.width) * outW)));

  const out = document.createElement("canvas");
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext("2d")!;

  let ambientTint = "#FFFFFF";
  let ambientAlpha = 0;
  let shadowAlpha = 0.24;
  let surfaceYRatio = 0.89;

  if (scene === "transparent") {
    ctx.clearRect(0, 0, outW, outH);
  } else if (scene === "custom") {
    const res = paintCustomGradientBackdrop(ctx, outW, outH, custom);
    ambientTint = res.ambientTint;
    ambientAlpha = res.ambientAlpha;
    shadowAlpha = res.shadowAlpha;
  } else {
    const cfg = SCENE_PHOTO_MAP[scene] || SCENE_PHOTO_MAP.studio_blanc!;
    const bgImg = await loadImageElement(cfg.url);
    drawImageCover(ctx, bgImg, outW, outH, 0.58);
    ambientTint = cfg.ambientTint;
    ambientAlpha = cfg.ambientAlpha;
    shadowAlpha = cfg.shadowAlpha;
    surfaceYRatio = cfg.surfaceYRatio;
  }

  const bounds = findAlphaBounds(cutout);

  // If the subject already rests against the bottom edge of her original photo (e.g. upright owl/bag/plush),
  // preserve its EXACT original scale & position inside the photo so we genuinely replace the background
  // inside the photo rather than shrinking it into a sticker!
  let sx = 0;
  let sy = 0;
  let sw = cutout.width;
  let sh = cutout.height;
  let drawX = 0;
  let drawY = 0;
  let drawW = outW;
  let drawH = outH;

  if (scene !== "transparent" && !bounds.touchesBottom) {
    sx = bounds.x;
    sy = bounds.y;
    sw = bounds.w;
    sh = bounds.h;
    const padX = outW * 0.08;
    const padTop = outH * 0.1;
    const targetBottom = outH * surfaceYRatio;
    const availW = outW - padX * 2;
    const availH = targetBottom - padTop;
    const scale = Math.min(availW / bounds.w, availH / bounds.h);
    drawW = bounds.w * scale;
    drawH = bounds.h * scale;
    drawX = (outW - drawW) / 2;
    drawY = targetBottom - drawH;
  }

  // Soft realistic contact shadow grounded under the subject
  if (scene !== "transparent") {
    const shadowCenterX = bounds.touchesBottom
      ? ((bounds.x + bounds.w * 0.5) / cutout.width) * outW
      : outW * 0.5;
    const shadowWidth = bounds.touchesBottom
      ? (bounds.w / cutout.width) * outW * 0.44
      : drawW * 0.42;
    const shadowCy = bounds.touchesBottom ? outH * 0.985 : drawY + drawH - drawH * 0.02;
    const shadowRy = Math.max(12, outH * 0.045);

    ctx.save();
    ctx.translate(shadowCenterX, shadowCy);
    ctx.scale(1, shadowRy / Math.max(1, shadowWidth));
    const shGrad = ctx.createRadialGradient(0, 0, shadowWidth * 0.06, 0, 0, shadowWidth);
    shGrad.addColorStop(0, `rgba(10, 8, 14, ${shadowAlpha})`);
    shGrad.addColorStop(0.6, `rgba(10, 8, 14, ${shadowAlpha * 0.4})`);
    shGrad.addColorStop(1, "rgba(10, 8, 14, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shadowWidth, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw the cleanly cut-out subject with subtle natural depth shadow
  ctx.save();
  if (scene !== "transparent") {
    ctx.shadowColor = `rgba(10, 8, 16, ${shadowAlpha * 0.42})`;
    ctx.shadowBlur = Math.round(outW * 0.018);
    ctx.shadowOffsetY = Math.round(outH * 0.006);
  }
  ctx.drawImage(cutout, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Gentle ambient color-grading tint clipped strictly to the subject so its lighting matches the scene
  if (ambientAlpha > 0 && scene !== "transparent") {
    const tintCanvas = document.createElement("canvas");
    tintCanvas.width = outW;
    tintCanvas.height = outH;
    const tctx = tintCanvas.getContext("2d")!;
    tctx.drawImage(cutout, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
    tctx.globalCompositeOperation = "source-atop";
    tctx.fillStyle = ambientTint;
    tctx.globalAlpha = ambientAlpha;
    tctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(tintCanvas, 0, 0);
  }

  onProgress?.(100, "Fond photo remplacé ✓");
  return out.toDataURL("image/png");
}
