// 2027 Boutique Text Animations & Vector Accessories Engine for Nath Point Brod
// 100% client-side, zero external assets, crisp HD Canvas vector rendering + smooth motion

export type CreatorTextAnim =
  | "aucune"
  | "glisse"
  | "machine"
  | "rebond"
  | "flottant"
  | "lumiere";

export type CreatorAccessoryKind =
  | "texte_libre"
  | "fil_coeur"
  | "etincelles"
  | "fleur_lin"
  | "noeud_ruban"
  | "fait_main"
  | "ruban_nouveau"
  | "aiguille_fil"
  | "papillon"
  | "feuillage"
  | "fleche_douce"
  | "couronne_or"
  | "coeur_bulle";

export type CreatorAccessoryTone = "creme" | "rose" | "or" | "charbon";

export interface CreatorAccessoryItem {
  id: string;
  kind: CreatorAccessoryKind;
  /** Normalized 0..1 position on canvas */
  x: number;
  y: number;
  /** Scale multiplier (0.5 .. 2.2) */
  scale: number;
  /** Rotation in degrees (-45 .. 45) */
  rotation: number;
  tone: CreatorAccessoryTone;
  animated: boolean;
  /** Optional custom wording for text-bearing stickers (FAIT MAIN, NOUVEAU, Coup de cœur, Texte libre) */
  customText?: string;
  /** Optional second line (for Tampon Fait main) */
  customSubtext?: string;
  /** When true on texte_libre, draws text directly over the photo without a background pill */
  noBg?: boolean;
}

export const ACCESSORY_TEXT_DEFAULTS: Partial<
  Record<CreatorAccessoryKind, { text: string; subtext?: string }>
> = {
  texte_libre: { text: "Votre phrase ici" },
  fait_main: { text: "FAIT MAIN", subtext: "Atelier · France" },
  ruban_nouveau: { text: "NOUVEAU" },
  coeur_bulle: { text: "Coup de cœur" },
};

export const CREATOR_TEXT_ANIMS: Array<{
  id: CreatorTextAnim;
  label: string;
  desc: string;
}> = [
  { id: "aucune", label: "Fixe", desc: "Image fixe classique" },
  { id: "glisse", label: "Apparition douce", desc: "Glissé vers le haut" },
  { id: "machine", label: "Machine à écrire", desc: "Lettre par lettre" },
  { id: "rebond", label: "Pop rebond", desc: "Effet dynamique Reel" },
  { id: "flottant", label: "Flottant", desc: "Respiration aérienne" },
  { id: "lumiere", label: "Éclat doré", desc: "Reflet lumineux chic" },
];

export const CREATOR_ACCESSORY_TONES: Array<{
  id: CreatorAccessoryTone;
  label: string;
  primary: string;
  secondary: string;
  ink: string;
}> = [
  { id: "creme", label: "Crème", primary: "#FFFDF8", secondary: "#F4E9DC", ink: "#2D2527" },
  { id: "rose", label: "Rose", primary: "#FFB8CC", secondary: "#FFEFF4", ink: "#2D2527" },
  { id: "or", label: "Doré", primary: "#EBC84B", secondary: "#FDF3C7", ink: "#2D2527" },
  { id: "charbon", label: "Charbon", primary: "#2D2527", secondary: "#4B4043", ink: "#FFFDF8" },
];

export const CREATOR_ACCESSORY_CATALOG: Array<{
  kind: CreatorAccessoryKind;
  label: string;
  defaultTone: CreatorAccessoryTone;
  defaultScale: number;
}> = [
  { kind: "texte_libre", label: "Texte libre", defaultTone: "creme", defaultScale: 1.05 },
  { kind: "etincelles", label: "Étincelles", defaultTone: "or", defaultScale: 1.0 },
  { kind: "fil_coeur", label: "Cœur brodé", defaultTone: "rose", defaultScale: 1.0 },
  { kind: "noeud_ruban", label: "Nœud ruban", defaultTone: "rose", defaultScale: 1.05 },
  { kind: "fleur_lin", label: "Fleur lin", defaultTone: "creme", defaultScale: 1.0 },
  { kind: "fait_main", label: "Tampon Fait main", defaultTone: "creme", defaultScale: 1.05 },
  { kind: "ruban_nouveau", label: "Sceau Nouveau", defaultTone: "or", defaultScale: 1.0 },
  { kind: "aiguille_fil", label: "Aiguille & Fil", defaultTone: "charbon", defaultScale: 1.05 },
  { kind: "papillon", label: "Papillon", defaultTone: "rose", defaultScale: 1.0 },
  { kind: "feuillage", label: "Eucalyptus", defaultTone: "creme", defaultScale: 1.05 },
  { kind: "fleche_douce", label: "Flèche", defaultTone: "charbon", defaultScale: 1.0 },
  { kind: "couronne_or", label: "Couronne", defaultTone: "or", defaultScale: 0.95 },
  { kind: "coeur_bulle", label: "Coup de cœur", defaultTone: "creme", defaultScale: 1.05 },
];

export interface ComputedTextAnim {
  titleText: string;
  subtitleText: string;
  alpha: number;
  subAlpha: number;
  offsetY: number;
  scale: number;
  shimmerPhase: number; // -1 when inactive, 0..1 sweep
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * Computes smooth frame parameters for animated typography on Photo posts.
 * animProgress is 0 for static render, or (0..1] during live loop / video export.
 */
export function computeTextAnimation(
  anim: CreatorTextAnim,
  animProgress: number,
  fullTitle: string,
  fullSubtitle: string,
  canvasScale: number
): ComputedTextAnim {
  if (animProgress <= 0 || anim === "aucune") {
    return {
      titleText: fullTitle,
      subtitleText: fullSubtitle,
      alpha: 1,
      subAlpha: 1,
      offsetY: 0,
      scale: 1,
      shimmerPhase: -1,
    };
  }

  // Loop phase inside a 6s cycle (animProgress 0..1)
  const p = Math.max(0.001, Math.min(1, animProgress));

  if (anim === "machine") {
    const clean = fullTitle || "";
    const revealP = Math.min(1, p / 0.44);
    const chars = Math.max(1, Math.ceil(clean.length * revealP));
    const showCursor = revealP < 0.99 && Math.floor(p * 26) % 2 === 0;
    const titleText =
      revealP < 0.99 ? clean.slice(0, chars) + (showCursor ? "|" : "") : clean;
    const subAlpha = easeOutCubic((p - 0.36) / 0.22);
    return {
      titleText,
      subtitleText: fullSubtitle,
      alpha: 1,
      subAlpha,
      offsetY: 0,
      scale: 1,
      shimmerPhase: -1,
    };
  }

  if (anim === "glisse") {
    const e = easeOutCubic(p / 0.28);
    const subE = easeOutCubic((p - 0.14) / 0.26);
    return {
      titleText: fullTitle,
      subtitleText: fullSubtitle,
      alpha: e,
      subAlpha: subE,
      offsetY: (1 - e) * 44 * canvasScale,
      scale: 1,
      shimmerPhase: -1,
    };
  }

  if (anim === "rebond") {
    const e = easeOutBack(p / 0.26);
    const fade = easeOutCubic(p / 0.14);
    const subE = easeOutCubic((p - 0.18) / 0.22);
    return {
      titleText: fullTitle,
      subtitleText: fullSubtitle,
      alpha: fade,
      subAlpha: subE,
      offsetY: (1 - Math.min(1, e)) * 18 * canvasScale,
      scale: 0.72 + 0.28 * e,
      shimmerPhase: -1,
    };
  }

  if (anim === "flottant") {
    const fade = easeOutCubic(p / 0.18);
    const wave = Math.sin(p * Math.PI * 4) * 11 * canvasScale;
    return {
      titleText: fullTitle,
      subtitleText: fullSubtitle,
      alpha: fade,
      subAlpha: fade,
      offsetY: wave,
      scale: 1 + Math.sin(p * Math.PI * 4) * 0.014,
      shimmerPhase: -1,
    };
  }

  // "lumiere": crisp entrance + smooth warm golden sheen sweeping across
  const fade = easeOutCubic(p / 0.22);
  const sweep = ((p * 2.2) % 1.4) - 0.2; // passes twice cleanly across 6s
  return {
    titleText: fullTitle,
    subtitleText: fullSubtitle,
    alpha: fade,
    subAlpha: easeOutCubic((p - 0.1) / 0.22),
    offsetY: (1 - fade) * 16 * canvasScale,
    scale: 1,
    shimmerPhase: sweep >= 0 && sweep <= 1 ? sweep : -1,
  };
}

function getToneColors(tone: CreatorAccessoryTone) {
  return CREATOR_ACCESSORY_TONES.find((t) => t.id === tone) || CREATOR_ACCESSORY_TONES[0];
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.32);
  ctx.bezierCurveTo(r * 0.02, -r * 0.28, -r * 0.88, -r * 0.28, -r * 0.88, r * 0.28);
  ctx.bezierCurveTo(-r * 0.88, r * 0.72, -r * 0.24, r * 0.96, 0, r * 1.18);
  ctx.bezierCurveTo(r * 0.24, r * 0.96, r * 0.88, r * 0.72, r * 0.88, r * 0.28);
  ctx.bezierCurveTo(r * 0.88, -r * 0.28, -r * 0.02, -r * 0.28, 0, r * 0.32);
  ctx.closePath();
}

function drawRoundPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Draws a single boutique vector accessory centered at (0, 0) in local coordinates.
 * unit = 100 * (W / 1080) * item.scale
 */
export function drawAccessoryVector(
  ctx: CanvasRenderingContext2D,
  kind: CreatorAccessoryKind,
  tone: CreatorAccessoryTone,
  unit: number,
  tSec: number,
  animated: boolean,
  customText?: string,
  customSubtext?: string,
  noBg?: boolean
) {
  const c = getToneColors(tone);
  const pulse = animated ? 1 + Math.sin(tSec * 3.8) * 0.06 : 1;
  const sway = animated ? Math.sin(tSec * 2.4) * 0.08 : 0;

  ctx.save();
  ctx.shadowColor = "rgba(45, 37, 39, 0.14)";
  ctx.shadowBlur = unit * 0.16;
  ctx.shadowOffsetY = unit * 0.05;

  if (kind === "texte_libre") {
    ctx.scale(pulse, pulse);
    const labelTxt = (customText ?? "Votre phrase ici").trim() || "Texte";
    if (noBg) {
      ctx.font = `700 ${Math.round(unit * 0.28)}px "Plus Jakarta Sans", sans-serif`;
      ctx.shadowColor =
        tone === "charbon" ? "rgba(255, 253, 248, 0.88)" : "rgba(20, 14, 16, 0.65)";
      ctx.shadowBlur = unit * 0.16;
      ctx.shadowOffsetY = unit * 0.03;
      ctx.fillStyle =
        tone === "charbon"
          ? "#2D2527"
          : tone === "rose"
          ? "#FFD6E5"
          : tone === "or"
          ? "#FDF3C7"
          : "#FFFDF8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelTxt, 0, 1);
    } else {
      ctx.font = `600 ${Math.round(unit * 0.24)}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(labelTxt).width;
      const w = Math.max(unit * 1.4, tw + unit * 0.62);
      const h = unit * 0.62;
      drawRoundPill(ctx, -w / 2, -h / 2, w, h, h / 2);
      ctx.fillStyle =
        tone === "charbon"
          ? "rgba(45, 37, 39, 0.92)"
          : tone === "rose"
          ? "rgba(255, 227, 236, 0.95)"
          : tone === "or"
          ? "rgba(253, 243, 199, 0.95)"
          : "rgba(255, 253, 248, 0.95)";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = tone === "charbon" ? "rgba(255,253,248,0.22)" : "rgba(45,37,39,0.12)";
      ctx.lineWidth = Math.max(1.2, unit * 0.024);
      ctx.stroke();

      ctx.fillStyle = c.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelTxt, 0, 1);
    }
  } else if (kind === "etincelles") {
    const twinkle1 = animated ? 0.78 + 0.28 * Math.sin(tSec * 4.5) : 1;
    const twinkle2 = animated ? 0.72 + 0.32 * Math.cos(tSec * 4.5 + 1.2) : 1;
    const twinkle3 = animated ? 0.75 + 0.3 * Math.sin(tSec * 4.5 + 2.4) : 1;

    ctx.fillStyle = c.primary;
    ctx.save();
    ctx.globalAlpha = Math.min(1, twinkle1);
    drawFourPointStar(ctx, -unit * 0.18, -unit * 0.08, unit * 0.44 * twinkle1);
    ctx.restore();

    ctx.fillStyle = tone === "charbon" ? "#635559" : "#FFFDF8";
    ctx.save();
    ctx.globalAlpha = Math.min(1, twinkle2);
    drawFourPointStar(ctx, unit * 0.36, -unit * 0.34, unit * 0.24 * twinkle2);
    ctx.restore();

    ctx.fillStyle = c.primary;
    ctx.save();
    ctx.globalAlpha = Math.min(1, twinkle3);
    drawFourPointStar(ctx, unit * 0.28, unit * 0.32, unit * 0.19 * twinkle3);
    ctx.restore();
  } else if (kind === "fil_coeur") {
    ctx.scale(pulse, pulse);
    ctx.translate(0, -unit * 0.42);
    // Soft fill
    drawHeartPath(ctx, unit * 0.68);
    ctx.fillStyle = c.primary;
    ctx.fill();
    // Stitched embroidery dashed inner outline
    ctx.shadowColor = "transparent";
    ctx.scale(0.84, 0.84);
    ctx.translate(0, unit * 0.08);
    drawHeartPath(ctx, unit * 0.68);
    ctx.strokeStyle = tone === "creme" ? "#C88A9E" : "rgba(255,253,248,0.88)";
    ctx.lineWidth = Math.max(1.5, unit * 0.045);
    ctx.setLineDash([unit * 0.11, unit * 0.08]);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === "noeud_ruban") {
    ctx.rotate(sway);
    ctx.strokeStyle = c.primary;
    ctx.lineWidth = Math.max(2, unit * 0.09);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Left loop
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-unit * 0.68, -unit * 0.54, -unit * 0.88, unit * 0.24, 0, unit * 0.04);
    ctx.stroke();
    // Right loop
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(unit * 0.68, -unit * 0.54, unit * 0.88, unit * 0.24, 0, unit * 0.04);
    ctx.stroke();
    // Flowing tails
    ctx.beginPath();
    ctx.moveTo(-unit * 0.04, unit * 0.04);
    ctx.quadraticCurveTo(-unit * 0.34, unit * 0.42, -unit * 0.52, unit * 0.72);
    ctx.moveTo(unit * 0.04, unit * 0.04);
    ctx.quadraticCurveTo(unit * 0.34, unit * 0.42, unit * 0.52, unit * 0.72);
    ctx.stroke();
    // Center knot
    ctx.fillStyle = c.secondary;
    ctx.beginPath();
    ctx.arc(0, unit * 0.02, unit * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === "fleur_lin") {
    ctx.rotate(sway * 1.4);
    const petals = 5;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(0, -unit * 0.34, unit * 0.22, unit * 0.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.primary;
      ctx.fill();
      ctx.strokeStyle = "rgba(45,37,39,0.12)";
      ctx.lineWidth = Math.max(1, unit * 0.02);
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.arc(0, 0, unit * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = tone === "or" ? "#FFFDF8" : "#F3D617";
    ctx.fill();
  } else if (kind === "fait_main") {
    const spin = animated ? tSec * 0.35 : 0;
    const r = unit * 0.68;
    // Outer translucent seal
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = tone === "charbon" ? "rgba(45,37,39,0.9)" : "rgba(255,253,248,0.94)";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = tone === "charbon" ? "rgba(255,253,248,0.4)" : "rgba(45,37,39,0.22)";
    ctx.lineWidth = Math.max(1.2, unit * 0.03);
    ctx.stroke();

    // Rotating dashed stitch ring
    ctx.save();
    ctx.rotate(spin);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.setLineDash([unit * 0.09, unit * 0.07]);
    ctx.strokeStyle = tone === "rose" ? "#E48FA9" : tone === "or" ? "#D6AF2A" : c.ink;
    ctx.lineWidth = Math.max(1.2, unit * 0.028);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const stampMain = (customText ?? "FAIT MAIN").trim();
    const stampSub = (customSubtext ?? "Atelier · France").trim();
    ctx.fillStyle = c.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(unit * 0.2)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(stampMain, 0, stampSub ? -unit * 0.08 : 0, r * 1.48);
    if (stampSub) {
      ctx.font = `600 ${Math.round(unit * 0.13)}px Fraunces, Georgia, serif`;
      ctx.globalAlpha = 0.78;
      ctx.fillText(stampSub, 0, unit * 0.16, r * 1.42);
    }
  } else if (kind === "ruban_nouveau") {
    ctx.scale(pulse, pulse);
    ctx.rotate(sway * 0.8);
    // Scalloped boutique badge (12 soft lobes)
    const rOuter = unit * 0.68;
    const rInner = unit * 0.58;
    const lobes = 14;
    ctx.beginPath();
    for (let i = 0; i <= lobes * 2; i++) {
      const ang = (i * Math.PI) / lobes;
      const rad = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = c.primary;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = c.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(unit * 0.19)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText((customText ?? "NOUVEAU").trim(), 0, 1, rInner * 1.65);
  } else if (kind === "aiguille_fil") {
    ctx.rotate(sway * 0.6);
    // Graceful curving embroidery thread
    ctx.beginPath();
    ctx.moveTo(-unit * 0.72, unit * 0.26);
    ctx.bezierCurveTo(
      -unit * 0.32,
      -unit * 0.44,
      unit * 0.12,
      unit * 0.56,
      unit * 0.54,
      -unit * 0.24
    );
    ctx.strokeStyle = tone === "charbon" ? "#E895AE" : c.primary;
    ctx.lineWidth = Math.max(2, unit * 0.055);
    ctx.lineCap = "round";
    ctx.stroke();

    // Sleek sewing needle
    ctx.save();
    ctx.rotate(-0.62);
    ctx.beginPath();
    ctx.moveTo(-unit * 0.56, 0);
    ctx.lineTo(unit * 0.62, 0);
    ctx.strokeStyle = tone === "creme" ? "#2D2527" : c.ink === "#FFFDF8" ? "#FFFDF8" : "#2D2527";
    ctx.lineWidth = Math.max(2, unit * 0.065);
    ctx.lineCap = "round";
    ctx.stroke();
    // Eye of needle
    ctx.fillStyle = "#FFFDF8";
    ctx.beginPath();
    ctx.ellipse(-unit * 0.38, 0, unit * 0.09, unit * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === "papillon") {
    const flap = animated ? 0.72 + 0.28 * Math.abs(Math.cos(tSec * 5.2)) : 1;
    ctx.rotate(sway);
    ctx.fillStyle = c.primary;
    // Left wings
    ctx.save();
    ctx.scale(flap, 1);
    ctx.beginPath();
    ctx.ellipse(-unit * 0.34, -unit * 0.18, unit * 0.36, unit * 0.26, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-unit * 0.25, unit * 0.22, unit * 0.25, unit * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Right wings
    ctx.beginPath();
    ctx.ellipse(unit * 0.34, -unit * 0.18, unit * 0.36, unit * 0.26, 0.35, 0, Math.PI * 2);
    ctx.ellipse(unit * 0.25, unit * 0.22, unit * 0.25, unit * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Delicate body
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = Math.max(1.5, unit * 0.045);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -unit * 0.32);
    ctx.lineTo(0, unit * 0.32);
    ctx.stroke();
  } else if (kind === "feuillage") {
    ctx.rotate(sway * 1.1);
    const stemColor = tone === "creme" ? "#6F8A72" : c.primary;
    ctx.strokeStyle = stemColor;
    ctx.lineWidth = Math.max(1.6, unit * 0.04);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-unit * 0.56, unit * 0.48);
    ctx.quadraticCurveTo(0, 0, unit * 0.54, -unit * 0.48);
    ctx.stroke();

    ctx.fillStyle = stemColor;
    const leaves = [
      { x: -0.32, y: 0.22, ang: -0.95 },
      { x: -0.14, y: 0.26, ang: 0.55 },
      { x: -0.06, y: -0.04, ang: -1.0 },
      { x: 0.14, y: 0.04, ang: 0.5 },
      { x: 0.22, y: -0.28, ang: -0.9 },
      { x: 0.38, y: -0.2, ang: 0.45 },
      { x: 0.54, y: -0.48, ang: -0.75 },
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x * unit, lf.y * unit);
      ctx.rotate(lf.ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, unit * 0.19, unit * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (kind === "fleche_douce") {
    const nudge = animated ? Math.sin(tSec * 4.2) * unit * 0.09 : 0;
    ctx.translate(nudge, -nudge * 0.35);
    ctx.strokeStyle = c.primary;
    ctx.lineWidth = Math.max(2.2, unit * 0.065);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-unit * 0.62, unit * 0.26);
    ctx.quadraticCurveTo(-unit * 0.05, -unit * 0.34, unit * 0.56, -unit * 0.12);
    ctx.stroke();
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(unit * 0.34, -unit * 0.34);
    ctx.lineTo(unit * 0.58, -unit * 0.11);
    ctx.lineTo(unit * 0.32, unit * 0.08);
    ctx.stroke();
  } else if (kind === "couronne_or") {
    ctx.rotate(sway);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.moveTo(-unit * 0.54, unit * 0.32);
    ctx.lineTo(-unit * 0.62, -unit * 0.24);
    ctx.lineTo(-unit * 0.24, unit * 0.04);
    ctx.lineTo(0, -unit * 0.38);
    ctx.lineTo(unit * 0.24, unit * 0.04);
    ctx.lineTo(unit * 0.62, -unit * 0.24);
    ctx.lineTo(unit * 0.54, unit * 0.32);
    ctx.closePath();
    ctx.fillStyle = c.primary;
    ctx.fill();
    // Little pearl tips
    ctx.shadowColor = "transparent";
    [-0.62, 0, 0.62].forEach((px, i) => {
      ctx.beginPath();
      ctx.arc(px * unit, (i === 1 ? -0.44 : -0.3) * unit, unit * 0.065, 0, Math.PI * 2);
      ctx.fillStyle = c.primary;
      ctx.fill();
    });
  } else {
    // "coeur_bulle": Frosted boutique tag (default "♥ Coup de cœur", fully editable!)
    ctx.scale(pulse, pulse);
    const pillText = (customText ?? "Coup de cœur").trim() || "Coup de cœur";
    ctx.font = `600 ${Math.round(unit * 0.21)}px "Plus Jakarta Sans", sans-serif`;
    const tw = ctx.measureText(pillText).width;
    const w = Math.max(unit * 1.72, tw + unit * 0.76);
    const h = unit * 0.62;
    drawRoundPill(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle =
      tone === "charbon" ? "rgba(45, 37, 39, 0.92)" : "rgba(255, 253, 248, 0.94)";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = tone === "charbon" ? "rgba(255,253,248,0.22)" : "rgba(45,37,39,0.12)";
    ctx.lineWidth = Math.max(1.2, unit * 0.024);
    ctx.stroke();

    // Small rose heart inside pill
    ctx.save();
    ctx.translate(-w / 2 + unit * 0.3, -unit * 0.09);
    drawHeartPath(ctx, unit * 0.16);
    ctx.fillStyle = tone === "or" ? "#EBC84B" : "#E882A2";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = c.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, -w / 2 + unit * 0.56, 1);
  }

  ctx.restore();
}

export function drawCreatorAccessories(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accessories: CreatorAccessoryItem[],
  animTimeSec: number,
  selectedId?: string | null
) {
  if (!accessories || accessories.length === 0) return;
  const s = W / 1080;

  for (const item of accessories) {
    const cx = item.x * W;
    const cy = item.y * H;
    const unit = 104 * s * item.scale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((item.rotation * Math.PI) / 180);

    drawAccessoryVector(
      ctx,
      item.kind,
      item.tone,
      unit,
      animTimeSec,
      item.animated && animTimeSec > 0,
      item.customText,
      item.customSubtext,
      item.noBg
    );

    // Subtle editor selection indicator (NEVER shown during PNG/video export since selectedId is omitted)
    if (selectedId && item.id === selectedId) {
      const box = unit * 0.92;
      ctx.strokeStyle = "rgba(45, 37, 39, 0.72)";
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.setLineDash([7 * s, 5 * s]);
      drawRoundPill(ctx, -box, -box * 0.8, box * 2, box * 1.6, 16 * s);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

/**
 * Hit-test accessories from topmost to bottommost in normalized (0..1) coordinates.
 */
export function hitTestAccessory(
  accessories: CreatorAccessoryItem[],
  normX: number,
  normY: number,
  aspectRatio: number
): CreatorAccessoryItem | null {
  for (let i = accessories.length - 1; i >= 0; i--) {
    const item = accessories[i];
    const dx = normX - item.x;
    const dy = (normY - item.y) / Math.max(0.4, aspectRatio);
    const hitRadius = 0.085 * item.scale;
    if (Math.hypot(dx, dy) <= hitRadius) {
      return item;
    }
  }
  return null;
}
