export type StudioPaletteKey =
  | "jaune"
  | "rose"
  | "creme"
  | "bordeaux"
  | "sapin"
  | "bleu"
  | "peche";

export type StudioFormat = "carre" | "portrait" | "story" | "banniere";
export type StudioGabarit = "g1" | "g2" | "g3" | "g4" | "tambour" | "polaroid";
export type StudioPosition = "bas" | "haut" | "superpose";
export type StudioCropRatio = "original" | "1:1" | "4:5" | "16:9" | "9:16";
export type StudioFrame = "aucun" | "creme" | "bordeaux" | "rose" | "jaune" | "pointille" | "polaroid";
export type OverlayPosition = "haut" | "centre" | "bas";
export type OverlayStyle = "bandeau" | "pilule" | "manuscrit";

export interface PhotoAdjustments {
  brightness?: number; // 50..160, default 100
  contrast?: number; // 50..160, default 100
  saturation?: number; // 0..180, default 100
  warmth?: number; // -30..30, default 0
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  cropRatio?: StudioCropRatio;
  frame?: StudioFrame;
  showLogo?: boolean;
  softBackground?: boolean; // gentle dreamy focus around center embroidery
  vignette?: boolean;
  overlayText?: string;
  overlaySubtext?: string;
  overlayPosition?: OverlayPosition;
  overlayStyle?: OverlayStyle;
  badgeText?: string; // e.g. "28 €", "Nouveauté ✨", "Pièce unique"
}

export interface StudioCreativeSpec {
  mode: "photo_edit" | "post" | "video" | "music";
  // Post fields
  format?: StudioFormat;
  palette?: StudioPaletteKey;
  gabarit?: StudioGabarit;
  position?: StudioPosition;
  pointille?: boolean;
  emoji?: string;
  titre?: string;
  texte?: string;
  cta?: string;
  badgeText?: string;
  caption?: string;
  // Photo edit fields (also applied to photos inside a post)
  photoEdits?: PhotoAdjustments;
  // Video & music fields
  video?: {
    format?: "story" | "carre";
    palette?: StudioPaletteKey;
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

interface PaletteColors {
  bandeau: string;
  fond: string;
  titre: string;
  texte: string;
  ctaBg: string;
  ctaTxt: string;
  photos: [string, string];
  border: string;
}

export const STUDIO_PALETTES: Record<StudioPaletteKey, PaletteColors> = {
  jaune: {
    bandeau: "#FDF3C7",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#5E5257",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#FDF3C7", "#FFEFF4"],
    border: "rgba(109,7,26,0.4)",
  },
  rose: {
    bandeau: "#FFEFF4",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#5E5257",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#FFE3EB", "#FDF3C7"],
    border: "rgba(109,7,26,0.4)",
  },
  creme: {
    bandeau: "#FFF7EC",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#5E5257",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#FDF3C7", "#FFE3EB"],
    border: "rgba(109,7,26,0.4)",
  },
  bordeaux: {
    bandeau: "#6D071A",
    fond: "#6D071A",
    titre: "#FFFDF8",
    texte: "#FFEFF4",
    ctaBg: "#F3D617",
    ctaTxt: "#3A3234",
    photos: ["#FFE3EB", "#FDF3C7"],
    border: "rgba(243,214,23,0.65)",
  },
  sapin: {
    bandeau: "#EAF0E4",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#4C5349",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#EAF0E4", "#FDF3C7"],
    border: "rgba(109,7,26,0.38)",
  },
  bleu: {
    bandeau: "#E9EEF4",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#4A525D",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#E9EEF4", "#FFEFF4"],
    border: "rgba(109,7,26,0.38)",
  },
  peche: {
    bandeau: "#FBEADB",
    fond: "#FFFDF8",
    titre: "#6D071A",
    texte: "#5E5257",
    ctaBg: "#6D071A",
    ctaTxt: "#FFFFFF",
    photos: ["#FBEADB", "#FDF3C7"],
    border: "rgba(109,7,26,0.4)",
  },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  let line = "";
  let curY = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, cx, curY);
    curY += lineHeight;
  }
  return curY;
}

function buildFilterString(edits?: PhotoAdjustments): string {
  const b = Math.min(160, Math.max(50, edits?.brightness ?? 100));
  const c = Math.min(160, Math.max(50, edits?.contrast ?? 100));
  const s = Math.min(180, Math.max(0, edits?.saturation ?? 100));
  const w = Math.min(30, Math.max(-30, edits?.warmth ?? 0));
  const parts = [`brightness(${b}%)`, `contrast(${c}%)`, `saturate(${s}%)`];
  if (w > 0) parts.push(`sepia(${Math.round(w * 0.9)}%)`);
  if (w < 0) parts.push(`hue-rotate(${Math.round(w * 0.6)}deg)`);
  return parts.join(" ");
}

function drawNathLogoBadge(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.textAlign = "left";
  ctx.font = "700 44px Caveat, cursive";
  const prefix = "Nath Point Brod ";
  const fullW = ctx.measureText(prefix + "☺").width + 44;
  roundRectPath(ctx, 0, 0, fullW, 64, 32);
  ctx.fillStyle = "rgba(255,253,248,0.94)";
  ctx.fill();
  ctx.fillStyle = "#6D071A";
  ctx.fillText(prefix, 22, 44);
  ctx.fillStyle = "#E3C400";
  ctx.fillText("☺", 22 + ctx.measureText(prefix).width, 44);

  ctx.font = "600 18px Poppins, sans-serif";
  const sub = "B R O D E R I E   P E R S O N N A L I S É E";
  const subW = ctx.measureText(sub).width + 34;
  roundRectPath(ctx, 0, 74, subW, 34, 17);
  ctx.fillStyle = "rgba(255,253,248,0.91)";
  ctx.fill();
  ctx.fillStyle = "#6D071A";
  ctx.fillText(sub, 17, 97);
  ctx.restore();
}

function drawPromoBadge(ctx: CanvasRenderingContext2D, text: string, canvasW: number, y: number) {
  if (!text) return;
  ctx.save();
  ctx.font = "700 30px Poppins, sans-serif";
  const w = Math.min(340, ctx.measureText(text).width + 48);
  const h = 60;
  const x = canvasW - w - 34;
  roundRectPath(ctx, x, y, w, h, 30);
  ctx.fillStyle = "#6D071A";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#F3D617";
  ctx.stroke();
  ctx.fillStyle = "#FFFDF8";
  ctx.textAlign = "center";
  ctx.fillText(text, x + w / 2, y + 40, w - 20);
  ctx.restore();
}

function drawOverlayTextOnPhoto(
  ctx: CanvasRenderingContext2D,
  edits: PhotoAdjustments,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const main = (edits.overlayText || "").trim();
  const sub = (edits.overlaySubtext || "").trim();
  if (!main && !sub) return;

  const pos: OverlayPosition = edits.overlayPosition || "bas";
  const style: OverlayStyle = edits.overlayStyle || "bandeau";
  const cx = boxX + boxW / 2;

  ctx.save();
  ctx.textAlign = "center";

  if (style === "bandeau") {
    const bandH = sub ? 148 : 100;
    const by =
      pos === "haut"
        ? boxY + 24
        : pos === "centre"
        ? boxY + (boxH - bandH) / 2
        : boxY + boxH - bandH - 22;

    roundRectPath(ctx, boxX + 26, by, boxW - 52, bandH, 24);
    ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(109, 7, 26, 0.28)";
    ctx.stroke();

    ctx.fillStyle = "#6D071A";
    ctx.font = `700 ${Math.round(Math.min(58, boxW * 0.06))}px Caveat, cursive`;
    ctx.fillText(main, cx, by + (sub ? 66 : 64), boxW - 96);

    if (sub) {
      ctx.fillStyle = "#4A3F42";
      ctx.font = `400 ${Math.round(Math.min(26, boxW * 0.026))}px Poppins, sans-serif`;
      wrapCenterText(ctx, sub, cx, by + 106, boxW - 110, 32);
    }
  } else if (style === "pilule") {
    ctx.font = `600 ${Math.round(Math.min(34, boxW * 0.036))}px Poppins, sans-serif`;
    const pillW = Math.min(boxW - 72, ctx.measureText(main).width + 68);
    const pillH = 68;
    const by =
      pos === "haut"
        ? boxY + 38
        : pos === "centre"
        ? boxY + (boxH - pillH) / 2
        : boxY + boxH - pillH - 36;

    roundRectPath(ctx, cx - pillW / 2, by, pillW, pillH, 34);
    ctx.fillStyle = "#6D071A";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#F3D617";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(main, cx, by + 45, pillW - 26);
  } else {
    // Manuscrit with crisp shadow directly over the image
    const by =
      pos === "haut"
        ? boxY + 94
        : pos === "centre"
        ? boxY + boxH / 2
        : boxY + boxH - 64;

    ctx.shadowColor = "rgba(40, 12, 18, 0.72)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#FFFDF8";
    ctx.font = `700 ${Math.round(Math.min(72, boxW * 0.075))}px Caveat, cursive`;
    ctx.fillText(main, cx, by, boxW - 72);

    if (sub) {
      ctx.font = `600 ${Math.round(Math.min(26, boxW * 0.028))}px Poppins, sans-serif`;
      ctx.fillText(sub, cx, by + 40, boxW - 84);
    }
  }
  ctx.restore();
}

async function renderPhotoEdit(
  photoSrc: string,
  edits: PhotoAdjustments
): Promise<string> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const img = await loadImage(photoSrc);
  if (!img) {
    throw new Error("Impossible de charger la photo sélectionnée.");
  }

  const rot = edits.rotate ?? 0;
  const swapped = rot === 90 || rot === 270;
  const srcW = swapped ? img.height : img.width;
  const srcH = swapped ? img.width : img.height;

  let targetW = srcW;
  let targetH = srcH;
  const ratioMap: Record<StudioCropRatio, number | null> = {
    original: null,
    "1:1": 1,
    "4:5": 4 / 5,
    "16:9": 16 / 9,
    "9:16": 9 / 16,
  };
  const desiredRatio = ratioMap[edits.cropRatio ?? "original"];
  if (desiredRatio) {
    if (srcW / srcH > desiredRatio) {
      targetW = Math.round(srcH * desiredRatio);
      targetH = srcH;
    } else {
      targetW = srcW;
      targetH = Math.round(srcW / desiredRatio);
    }
  }

  const maxDim = 1200;
  const scaleOut = Math.min(1, maxDim / Math.max(targetW, targetH));
  const innerW = Math.max(320, Math.round(targetW * scaleOut));
  const innerH = Math.max(320, Math.round(targetH * scaleOut));

  const frame = edits.frame ?? "aucun";
  const isPolaroid = frame === "polaroid";
  const pad = frame === "aucun" ? 0 : Math.round(Math.min(innerW, innerH) * 0.055);
  const bottomExtra = isPolaroid ? Math.round(innerH * 0.16) : 0;
  const canvasW = innerW + pad * 2;
  const canvasH = innerH + pad * 2 + bottomExtra;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible.");

  const frameBg: Record<StudioFrame, string> = {
    aucun: "#FFFDF8",
    creme: "#FFFDF8",
    bordeaux: "#6D071A",
    rose: "#FFEFF4",
    jaune: "#FDF3C7",
    pointille: "#FFFDF8",
    polaroid: "#FFFDF8",
  };
  ctx.fillStyle = frameBg[frame];
  ctx.fillRect(0, 0, canvasW, canvasH);

  const drawMainPhoto = (blurPx = 0) => {
    ctx.save();
    ctx.filter = blurPx > 0 ? `${buildFilterString(edits)} blur(${blurPx}px)` : buildFilterString(edits);
    ctx.translate(pad + innerW / 2, pad + innerH / 2);
    ctx.rotate((rot * Math.PI) / 180);
    if (edits.flipH) ctx.scale(-1, 1);
    const drawScale = Math.max(innerW / srcW, innerH / srcH);
    const drawW = img.width * drawScale;
    const drawH = img.height * drawScale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  };

  ctx.save();
  if (pad > 0) {
    roundRectPath(ctx, pad, pad, innerW, innerH, isPolaroid ? 8 : 20);
    ctx.clip();
  }

  if (edits.softBackground) {
    // Draw softly blurred full background first, then sharp radial center focus
    drawMainPhoto(8);
    ctx.save();
    const rx = innerW * 0.42;
    const ry = innerH * 0.42;
    ctx.beginPath();
    ctx.ellipse(pad + innerW / 2, pad + innerH / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    drawMainPhoto(0);
    ctx.restore();
  } else {
    drawMainPhoto(0);
  }

  if ((edits.warmth ?? 0) > 8) {
    ctx.fillStyle = `rgba(243, 214, 23, ${Math.min(0.14, (edits.warmth! - 5) / 220)})`;
    ctx.fillRect(pad, pad, innerW, innerH);
  }

  if (edits.vignette) {
    const grad = ctx.createRadialGradient(
      pad + innerW / 2,
      pad + innerH / 2,
      Math.min(innerW, innerH) * 0.3,
      pad + innerW / 2,
      pad + innerH / 2,
      Math.max(innerW, innerH) * 0.72
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(58, 22, 30, 0.36)");
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, innerW, innerH);
  }

  // Direct text overlay on photo (unless polaroid bottom text)
  if (!isPolaroid) {
    drawOverlayTextOnPhoto(ctx, edits, pad, pad, innerW, innerH);
  }
  ctx.restore();

  if (isPolaroid) {
    const captionLine = edits.overlayText || "Nath Point Brod ☺";
    ctx.fillStyle = "#6D071A";
    ctx.font = `700 ${Math.round(Math.min(58, innerW * 0.06))}px Caveat, cursive`;
    ctx.textAlign = "center";
    ctx.fillText(captionLine, canvasW / 2, pad + innerH + bottomExtra * 0.65, innerW);
  }

  if (frame === "pointille") {
    ctx.save();
    ctx.strokeStyle = "rgba(109, 7, 26, 0.55)";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 11]);
    roundRectPath(ctx, 18, 18, canvasW - 36, canvasH - 36, 22);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (edits.showLogo) {
    const logoScale = Math.min(1, canvasW / 1080) * 0.9;
    drawNathLogoBadge(ctx, pad + 24, pad + 24, logoScale);
  }

  if (edits.badgeText) {
    drawPromoBadge(ctx, edits.badgeText, canvasW, pad + 26);
  }

  return canvas.toDataURL("image/png");
}

async function renderPost(
  photoSrcs: string[],
  spec: StudioCreativeSpec
): Promise<string> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const format = spec.format ?? "carre";
  const W = format === "banniere" ? 1200 : 1080;
  const H =
    format === "story"
      ? 1920
      : format === "portrait"
      ? 1350
      : format === "banniere"
      ? 675
      : 1080;

  const paletteKey: StudioPaletteKey =
    spec.palette && STUDIO_PALETTES[spec.palette] ? spec.palette : "rose";
  const palette = STUDIO_PALETTES[paletteKey];

  const imgs = await Promise.all(photoSrcs.slice(0, 4).map(loadImage));
  const validCount = imgs.filter(Boolean).length;

  let gabarit: StudioGabarit =
    spec.gabarit ??
    (validCount <= 1 ? "g1" : validCount === 2 ? "g2" : validCount === 3 ? "g3" : "g4");

  if (gabarit !== "tambour" && gabarit !== "polaroid") {
    const needed = { g1: 1, g2: 2, g3: 3, g4: 4 }[gabarit];
    if (validCount > 0 && validCount < needed) {
      gabarit = validCount === 1 ? "g1" : validCount === 2 ? "g2" : "g3";
    }
  }

  const position: StudioPosition = spec.position ?? "bas";
  const superpose = position === "superpose" && gabarit !== "tambour" && gabarit !== "polaroid";
  const hB = format === "story" ? 440 : format === "banniere" ? 215 : 320;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible.");

  ctx.fillStyle = palette.fond;
  ctx.fillRect(0, 0, W, H);

  const margin = 44;
  const photoZone = superpose
    ? { x: 0, y: 0, w: W, h: H, r: 0 }
    : {
        x: margin,
        y: position === "haut" ? hB + 26 : 152,
        w: W - margin * 2,
        h: H - hB - (position === "haut" ? 70 : 186),
        r: 24,
      };

  const filterStr = buildFilterString(spec.photoEdits);

  const drawPhotoSlot = (x: number, y: number, w: number, h: number, idx: number) => {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, photoZone.r);
    ctx.clip();
    const img = imgs[idx];
    if (img) {
      ctx.filter = filterStr;
      const k = Math.max(w / img.width, h / img.height);
      ctx.drawImage(
        img,
        x + (w - img.width * k) / 2,
        y + (h - img.height * k) / 2,
        img.width * k,
        img.height * k
      );
      ctx.filter = "none";
    } else {
      ctx.fillStyle = palette.photos[idx % 2];
      ctx.fillRect(x, y, w, h);
      ctx.font = Math.round(Math.min(w, h) * 0.28) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.emoji || "🧵", x + w / 2, y + h / 2);
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();
  };

  const gap = 16;
  if (gabarit === "tambour") {
    const cx = W / 2;
    const cy = photoZone.y + photoZone.h / 2;
    const R = Math.min(photoZone.h, W - 180) / 2 - 26;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const img = imgs[0];
    if (img) {
      ctx.filter = filterStr;
      const k = Math.max((2 * R) / img.width, (2 * R) / img.height);
      ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
      ctx.filter = "none";
    } else {
      ctx.fillStyle = palette.photos[0];
      ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      ctx.font = "150px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.emoji || "🧵", cx, cy);
      ctx.textBaseline = "alphabetic";
    }
    ctx.restore();

    ctx.lineWidth = 26;
    ctx.strokeStyle = "#C89B6A";
    ctx.beginPath();
    ctx.arc(cx, cy, R + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#B0824F";
    ctx.beginPath();
    ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#B0824F";
    ctx.fillRect(cx - 16, cy - R - 56, 32, 34);
  } else if (gabarit === "polaroid") {
    const cardW = Math.min(photoZone.w * 0.78, photoZone.h * 0.9);
    const cardH = Math.min(photoZone.h * 0.94, cardW * 1.12);
    const cx = W / 2;
    const cy = photoZone.y + photoZone.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.04);
    ctx.shadowColor = "rgba(109, 7, 26, 0.16)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.shadowColor = "transparent";

    const pPad = 24;
    const pW = cardW - pPad * 2;
    const pH = cardH - pPad * 2 - 74;
    drawPhotoSlot(-cardW / 2 + pPad, -cardH / 2 + pPad, pW, pH, 0);

    ctx.fillStyle = "#6D071A";
    ctx.font = "700 42px Caveat, cursive";
    ctx.textAlign = "center";
    ctx.fillText("Fait main à l'atelier ☺", 0, cardH / 2 - 26, pW);
    ctx.restore();
  } else if (gabarit === "g1") {
    drawPhotoSlot(photoZone.x, photoZone.y, photoZone.w, photoZone.h, 0);
  } else if (gabarit === "g2") {
    const w = (photoZone.w - gap) / 2;
    drawPhotoSlot(photoZone.x, photoZone.y, w, photoZone.h, 0);
    drawPhotoSlot(photoZone.x + w + gap, photoZone.y, w, photoZone.h, 1);
  } else if (gabarit === "g3") {
    const w1 = ((photoZone.w - gap) * 2) / 3;
    const w2 = photoZone.w - gap - w1;
    const h2 = (photoZone.h - gap) / 2;
    drawPhotoSlot(photoZone.x, photoZone.y, w1, photoZone.h, 0);
    drawPhotoSlot(photoZone.x + w1 + gap, photoZone.y, w2, h2, 1);
    drawPhotoSlot(photoZone.x + w1 + gap, photoZone.y + h2 + gap, w2, h2, 2);
  } else {
    const w = (photoZone.w - gap) / 2;
    const h = (photoZone.h - gap) / 2;
    drawPhotoSlot(photoZone.x, photoZone.y, w, h, 0);
    drawPhotoSlot(photoZone.x + w + gap, photoZone.y, w, h, 1);
    drawPhotoSlot(photoZone.x, photoZone.y + h + gap, w, h, 2);
    drawPhotoSlot(photoZone.x + w + gap, photoZone.y + h + gap, w, h, 3);
  }

  const bandY = position === "haut" && !superpose ? 0 : H - hB;
  ctx.fillStyle = superpose
    ? paletteKey === "bordeaux"
      ? "rgba(109, 7, 26, 0.90)"
      : "rgba(255, 253, 248, 0.93)"
    : palette.bandeau;
  ctx.fillRect(0, bandY, W, hB);

  ctx.textAlign = "center";
  const topPad = format === "story" ? 110 : format === "banniere" ? 66 : 88;
  let ty = bandY + topPad;
  ctx.fillStyle = palette.titre;
  ctx.font = `700 ${format === "banniere" ? 58 : 72}px Caveat, cursive`;
  const titreComplet = ((spec.emoji ? spec.emoji + " " : "") + (spec.titre || "Nath Point Brod")).trim();
  ctx.fillText(titreComplet, W / 2, ty, W - 90);

  ctx.font = `400 ${format === "banniere" ? 24 : 30}px Poppins, sans-serif`;
  ctx.fillStyle = palette.texte;
  ty = wrapCenterText(ctx, spec.texte || "", W / 2, ty + (format === "banniere" ? 40 : 52), W - 160, 40);

  if (spec.cta) {
    ctx.font = "600 26px Poppins, sans-serif";
    const pillW = Math.min(W - 120, ctx.measureText(spec.cta).width + 64);
    roundRectPath(ctx, W / 2 - pillW / 2, ty - 6, pillW, 56, 28);
    ctx.fillStyle = palette.ctaBg;
    ctx.fill();
    ctx.fillStyle = palette.ctaTxt;
    ctx.fillText(spec.cta, W / 2, ty + 31, pillW - 24);
  }

  if (spec.pointille !== false) {
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3;
    ctx.setLineDash([13, 11]);
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.setLineDash([]);
  }

  const logoY = position === "haut" && !superpose ? bandY + hB + 26 : 26;
  drawNathLogoBadge(ctx, 26, logoY, format === "banniere" ? 0.85 : 1);

  if (spec.badgeText || spec.photoEdits?.badgeText) {
    drawPromoBadge(ctx, spec.badgeText || spec.photoEdits!.badgeText!, W, logoY + 4);
  }

  return canvas.toDataURL("image/png");
}

export async function renderStudioCreative(
  photoSrcs: string[],
  spec: StudioCreativeSpec
): Promise<string> {
  if (spec.mode === "photo_edit" && photoSrcs.length > 0) {
    return renderPhotoEdit(photoSrcs[0], spec.photoEdits || {});
  }
  return renderPost(photoSrcs, spec);
}
