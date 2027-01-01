import { STUDIO_PALETTES, StudioPaletteKey } from "./studioCanvas";
import {
  CustomAudioSource,
  MUSIC_MOOD_LABELS,
  MusicMood,
  attachRealMusicToStream,
  pickSupportedVideoMime,
} from "./studioVideoMusic";
import { CreatorFontStyle, CreatorFormat, getFormatDims } from "./creatorTemplates2027";
import { CreatorAccessoryItem, drawCreatorAccessories } from "./creatorDecorEngine";

export type ReelClipKind = "photo" | "video";
export type ReelTransition = "fondu" | "zoom" | "glisse";
export type ReelRhythm = "doux" | "dynamique" | "cinema";
export type ReelVisualStyle = "galerie" | "editorial" | "minimal";

export interface ReelClip {
  id: string;
  kind: ReelClipKind;
  src: string;
  thumbUrl: string;
  name: string;
  durationSec: number;
  maxDurationSec?: number;
  caption: string;
}

export interface ReelMontageConfig {
  format: CreatorFormat;
  palette: StudioPaletteKey;
  fontStyle: CreatorFontStyle;
  reelStyle: ReelVisualStyle;
  title: string;
  subtitle: string;
  badge: string;
  cta: string;
  showLogo: boolean;
  transition: ReelTransition;
  rhythm: ReelRhythm;
  musicMood: MusicMood;
  includeOutro: boolean;
  accessories?: CreatorAccessoryItem[];
}

export interface LoadedClipMedia {
  clip: ReelClip;
  img?: HTMLImageElement | null;
  video?: HTMLVideoElement | null;
}

export function getRhythmDuration(rhythm: ReelRhythm, kind: ReelClipKind, maxDur?: number): number {
  const base = rhythm === "dynamique" ? 2.2 : rhythm === "cinema" ? 3.8 : 3.0;
  if (kind === "video" && maxDur && Number.isFinite(maxDur)) {
    const cap = rhythm === "dynamique" ? 3.5 : rhythm === "cinema" ? 6.0 : 4.5;
    return Math.round(Math.max(1.5, Math.min(maxDur, cap)) * 10) / 10;
  }
  return base;
}

export function getTotalReelDuration(clips: ReelClip[], includeOutro: boolean): number {
  if (clips.length === 0) return 0;
  const clipsDur = clips.reduce((sum, c) => sum + Math.max(1.2, c.durationSec), 0);
  return Math.round((clipsDur + (includeOutro ? 2.2 : 0)) * 10) / 10;
}

export function extractVideoMetaAndThumb(
  file: File
): Promise<{ objectUrl: string; thumbUrl: string; durationSec: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = objectUrl;

    let settled = false;
    const finish = (thumbUrl: string, dur: number) => {
      if (settled) return;
      settled = true;
      resolve({
        objectUrl,
        thumbUrl,
        durationSec: Number.isFinite(dur) && dur > 0.4 ? Math.round(dur * 10) / 10 : 4,
      });
    };

    video.onloadeddata = () => {
      const targetTime = Math.min(0.4, (video.duration || 1) * 0.2);
      try {
        video.currentTime = targetTime;
      } catch {
        // ignore
      }
    };

    video.onseeked = () => {
      try {
        const vw = video.videoWidth || 320;
        const vh = video.videoHeight || 320;
        const w = Math.min(360, vw);
        const h = Math.round(w * (vh / Math.max(1, vw)));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(120, w);
        canvas.height = Math.max(120, h);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL("image/jpeg", 0.8), video.duration);
          return;
        }
      } catch {
        // fallback below
      }
      finish("", video.duration);
    };

    video.onerror = () => {
      if (!settled) {
        settled = true;
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Format vidéo non pris en charge par ce navigateur."));
      }
    };

    setTimeout(() => {
      if (!settled) finish("", video.duration || 4);
    }, 3500);
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getTitleFont(style: CreatorFontStyle): string {
  if (style === "editorial") return "Fraunces, Lora, Georgia, serif";
  if (style === "manuscrit") return "Caveat, cursive";
  return '"Plus Jakarta Sans", Poppins, sans-serif';
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 2): string[] {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/**
 * Draws an image or video with strict aspect-ratio preservation (cover crop) inside box (x, y, w, h).
 * NEVER stretches or distorts pixels!
 */
function drawCoverInBox(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  zoom = 1,
  panX = 0
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();

  if (source) {
    const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    if (sw > 0 && sh > 0) {
      const scale = Math.max(w / sw, h / sh) * zoom;
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(source, x + (w - dw) / 2 + panX, y + (h - dh) / 2, dw, dh);
    }
  }
  ctx.restore();
}

function drawSubtleBrand(
  ctx: CanvasRenderingContext2D,
  W: number,
  x: number,
  y: number,
  align: "left" | "center",
  lightText: boolean
) {
  const s = W / 1080;
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 ${Math.round(30 * s)}px Fraunces, Georgia, serif`;
  ctx.fillStyle = lightText ? "rgba(255, 253, 248, 0.94)" : "#3A3234";
  ctx.fillText("Nath Point Brod", x, y);
  ctx.restore();
}

function drawModernPillBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  xRight: number,
  y: number,
  s: number,
  isDarkBg: boolean
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = `600 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
  const bw = Math.min(300 * s, ctx.measureText(clean).width + 44 * s);
  const bh = 48 * s;
  const bx = xRight - bw;

  roundRect(ctx, bx, y, bw, bh, bh / 2);
  ctx.fillStyle = isDarkBg ? "rgba(255, 253, 248, 0.9)" : "rgba(255, 253, 248, 0.92)";
  ctx.fill();
  ctx.lineWidth = 1.5 * s;
  ctx.strokeStyle = "rgba(58, 50, 52, 0.12)";
  ctx.stroke();

  ctx.fillStyle = "#3A3234";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, bx + bw / 2, y + bh / 2 + 1 * s, bw - 20 * s);
  ctx.restore();
}

/**
 * Draws a single modern 2027 Reel frame at timestamp `elapsedSec`.
 * 3 modern styles: "galerie" (luminous framed studio look), "editorial" (full-bleed chic), "minimal" (pure airy frosted pill).
 */
export function drawReelFrameAtTime(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  elapsedSec: number,
  mediaList: LoadedClipMedia[],
  config: ReelMontageConfig
) {
  const s = W / 1080;
  const pal = STUDIO_PALETTES[config.palette] || STUDIO_PALETTES.creme;
  const isDarkPal = config.palette === "bordeaux";

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = pal.bandeau;
  ctx.fillRect(0, 0, W, H);

  if (mediaList.length === 0) {
    ctx.fillStyle = isDarkPal ? "#FFFDF8" : "#3A3234";
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.round(44 * s)}px Fraunces, Georgia, serif`;
    ctx.fillText("Ajoutez vos photos ou vidéos", W / 2, H / 2 - 12 * s, W - 120 * s);
    ctx.font = `400 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = isDarkPal ? "rgba(255,253,248,0.75)" : "#7A6F72";
    ctx.fillText("Le pré-montage démarre tout seul", W / 2, H / 2 + 36 * s, W - 120 * s);
    ctx.restore();
    return;
  }

  let acc = 0;
  let clipIndex = -1;
  let localT = 0;
  for (let i = 0; i < mediaList.length; i++) {
    const dur = Math.max(1.2, mediaList[i].clip.durationSec);
    if (elapsedSec < acc + dur) {
      clipIndex = i;
      localT = elapsedSec - acc;
      break;
    }
    acc += dur;
  }

  const isOutro = clipIndex === -1 && config.includeOutro;

  if (!isOutro) {
    const idx = clipIndex === -1 ? mediaList.length - 1 : clipIndex;
    const item = mediaList[idx];
    const dur = Math.max(1.2, item.clip.durationSec);
    const p = Math.min(1, Math.max(0, localT / dur));

    const transDur = 0.4;
    const rawIn = Math.min(1, localT / transDur);
    const easeIn = 1 - Math.pow(1 - rawIn, 3);
    const fadeOut = idx < mediaList.length - 1 ? Math.min(1, (dur - localT) / 0.25) : 1;

    const activeSource = item.clip.kind === "video" ? item.video : item.img;
    const zoom =
      item.clip.kind === "photo"
        ? config.transition === "zoom"
          ? 1.02 + p * 0.1
          : 1.01 + p * 0.06
        : 1.0;
    const panX = item.clip.kind === "photo" ? (idx % 2 === 0 ? 1 : -1) * (p - 0.5) * 24 * s : 0;

    const activeTitle = item.clip.caption.trim() || (idx === 0 ? config.title.trim() : "");
    const activeSub = idx === 0 && !item.clip.caption.trim() ? config.subtitle.trim() : "";

    // ==================== STYLE 1: GALERIE 2027 (Luminous framed boutique Reel) ====================
    if (config.reelStyle === "galerie") {
      // Soft sunlit background in official pastel palette
      ctx.fillStyle = pal.bandeau;
      ctx.fillRect(0, 0, W, H);

      const padX = Math.round(64 * s);
      const topHeaderH = Math.round((config.format === "story" ? 190 : 115) * s);
      const botTextH = Math.round((config.format === "story" ? 370 : 230) * s);
      const frameX = padX;
      const frameY = topHeaderH;
      const frameW = W - padX * 2;
      const frameH = Math.max(240 * s, H - topHeaderH - botTextH);

      // Soft studio card shadow behind the media frame
      ctx.save();
      ctx.shadowColor = "rgba(58, 42, 46, 0.13)";
      ctx.shadowBlur = 40 * s;
      ctx.shadowOffsetY = 18 * s;
      roundRect(ctx, frameX, frameY, frameW, frameH, 34 * s);
      ctx.fillStyle = "#FFFDF8";
      ctx.fill();
      ctx.restore();

      // Previous clip during crossfade
      if (idx > 0 && localT < transDur) {
        const prevItem = mediaList[idx - 1];
        const prevSrc = prevItem.clip.kind === "video" ? prevItem.video : prevItem.img;
        drawCoverInBox(ctx, prevSrc, frameX, frameY, frameW, frameH, 34 * s, 1.05, 0);
      }

      // Active clip inside sleek rounded gallery window (zero stretching!)
      ctx.save();
      if (config.transition === "fondu") {
        ctx.globalAlpha = idx === 0 ? Math.min(1, localT / 0.3) : easeIn;
      } else if (config.transition === "glisse" && idx > 0 && localT < transDur) {
        ctx.translate((1 - easeIn) * W * 0.45, 0);
        ctx.globalAlpha = easeIn;
      }
      drawCoverInBox(ctx, activeSource, frameX, frameY, frameW, frameH, 34 * s, zoom, panX);
      ctx.restore();

      // Crisp 1px inner border
      ctx.strokeStyle = isDarkPal ? "rgba(255,253,248,0.22)" : "rgba(58, 50, 52, 0.08)";
      ctx.lineWidth = 2 * s;
      roundRect(ctx, frameX, frameY, frameW, frameH, 34 * s);
      ctx.stroke();

      // Top minimal editorial header
      if (config.showLogo) {
        drawSubtleBrand(ctx, W, padX, topHeaderH - 42 * s, "left", isDarkPal);
      }
      if (config.badge.trim()) {
        drawModernPillBadge(ctx, config.badge, W - padX, topHeaderH - 80 * s, s, isDarkPal);
      }

      // Clean editorial typography below frame
      if (activeTitle || activeSub) {
        ctx.save();
        ctx.globalAlpha = Math.min(easeIn, fadeOut);
        const slideUp = (1 - easeIn) * 18 * s;
        ctx.textAlign = "center";
        let ty = frameY + frameH + Math.round(78 * s) + slideUp;
        const maxW = W - padX * 2;

        if (activeTitle) {
          const size = Math.round((config.fontStyle === "manuscrit" ? 72 : 54) * s);
          ctx.font = `600 ${size}px ${getTitleFont(config.fontStyle)}`;
          ctx.fillStyle = isDarkPal ? "#FFFDF8" : "#2D2527";
          const lines = wrapLines(ctx, activeTitle, maxW, 2);
          lines.forEach((line, i) => ctx.fillText(line, W / 2, ty + i * (size * 1.14), maxW));
          ty += lines.length * (size * 1.14) + 12 * s;
        }
        if (activeSub) {
          const subSize = Math.round(25 * s);
          ctx.font = `400 ${subSize}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = isDarkPal ? "rgba(255,253,248,0.82)" : "#6A5F62";
          const subLines = wrapLines(ctx, activeSub, maxW, 2);
          subLines.forEach((line, i) => ctx.fillText(line, W / 2, ty + i * (subSize * 1.35), maxW));
        }
        ctx.restore();
      }
    }

    // ==================== STYLE 2 & 3: EDITORIAL & MINIMAL (Full-bleed) ====================
    else {
      if (idx > 0 && localT < transDur) {
        const prevItem = mediaList[idx - 1];
        const prevSrc = prevItem.clip.kind === "video" ? prevItem.video : prevItem.img;
        drawCoverInBox(ctx, prevSrc, 0, 0, W, H, 0, 1.05, 0);
      }

      ctx.save();
      if (config.transition === "fondu") {
        ctx.globalAlpha = idx === 0 ? Math.min(1, localT / 0.3) : easeIn;
      } else if (config.transition === "glisse" && idx > 0 && localT < transDur) {
        ctx.translate((1 - easeIn) * W, 0);
      }
      drawCoverInBox(ctx, activeSource, 0, 0, W, H, 0, zoom, panX);
      ctx.restore();

      if (config.reelStyle === "editorial") {
        // Whisper-light neutral scrim (never muddy burgundy!)
        const scrim = ctx.createLinearGradient(0, H * 0.58, 0, H);
        scrim.addColorStop(0, "rgba(24, 20, 22, 0)");
        scrim.addColorStop(0.65, "rgba(24, 20, 22, 0.42)");
        scrim.addColorStop(1, "rgba(24, 20, 22, 0.72)");
        ctx.fillStyle = scrim;
        ctx.fillRect(0, H * 0.58, W, H * 0.42);

        if (activeTitle || activeSub) {
          ctx.save();
          ctx.globalAlpha = Math.min(easeIn, fadeOut);
          const slideUp = (1 - easeIn) * 20 * s;
          const padX = 68 * s;
          const maxW = W - padX * 2;
          let ty = H - Math.round((config.format === "story" ? 290 : 190) * s) + slideUp;
          ctx.textAlign = "left";

          if (activeTitle) {
            const size = Math.round((config.fontStyle === "manuscrit" ? 78 : 60) * s);
            ctx.font = `600 ${size}px ${getTitleFont(config.fontStyle)}`;
            ctx.fillStyle = "#FFFDF8";
            const lines = wrapLines(ctx, activeTitle, maxW, 2);
            lines.forEach((line, i) => ctx.fillText(line, padX, ty + i * (size * 1.12), maxW));
            ty += lines.length * (size * 1.12) + 14 * s;
          }
          if (activeSub) {
            const subSize = Math.round(26 * s);
            ctx.font = `400 ${subSize}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = "rgba(255, 253, 248, 0.9)";
            const subLines = wrapLines(ctx, activeSub, maxW, 2);
            subLines.forEach((line, i) => ctx.fillText(line, padX, ty + i * (subSize * 1.35), maxW));
          }
          ctx.restore();
        }
      } else {
        // MINIMAL 2027: Clean floating frosted white pill card
        if (activeTitle || activeSub) {
          ctx.save();
          ctx.globalAlpha = Math.min(easeIn, fadeOut);
          const slideUp = (1 - easeIn) * 16 * s;
          const cardW = W - 112 * s;
          const cardH = activeSub ? 176 * s : 114 * s;
          const cx = 56 * s;
          const cy = H - cardH - (config.format === "story" ? 130 * s : 56 * s) + slideUp;

          roundRect(ctx, cx, cy, cardW, cardH, 30 * s);
          ctx.fillStyle = "rgba(255, 253, 248, 0.88)";
          ctx.fill();
          ctx.lineWidth = 1.5 * s;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
          ctx.stroke();

          ctx.textAlign = "center";
          const size = Math.round((config.fontStyle === "manuscrit" ? 56 : 42) * s);
          ctx.font = `600 ${size}px ${getTitleFont(config.fontStyle)}`;
          ctx.fillStyle = "#2D2527";
          ctx.fillText(activeTitle, W / 2, cy + (activeSub ? 70 * s : 68 * s), cardW - 60 * s);

          if (activeSub) {
            ctx.font = `400 ${Math.round(23 * s)}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = "#6B5F63";
            ctx.fillText(activeSub, W / 2, cy + 122 * s, cardW - 60 * s);
          }
          ctx.restore();
        }
      }

      if (config.showLogo) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 10 * s;
        drawSubtleBrand(ctx, W, 56 * s, (config.format === "story" ? 112 : 68) * s, "left", true);
        ctx.restore();
      }
      if (config.badge.trim()) {
        drawModernPillBadge(
          ctx,
          config.badge,
          W - 56 * s,
          (config.format === "story" ? 76 : 36) * s,
          s,
          true
        );
      }
    }

    // Minimal story progress indicators at top
    if (mediaList.length > 1) {
      const barPad = 42 * s;
      const gap = 10 * s;
      const totalBarW = W - barPad * 2 - gap * (mediaList.length - 1);
      const segW = totalBarW / mediaList.length;
      const by = 26 * s;
      const trackBg =
        config.reelStyle === "galerie" && !isDarkPal
          ? "rgba(58, 50, 52, 0.14)"
          : "rgba(255, 255, 255, 0.34)";
      const trackFg =
        config.reelStyle === "galerie" && !isDarkPal ? "#3A3234" : "#FFFDF8";
      for (let i = 0; i < mediaList.length; i++) {
        const bx = barPad + i * (segW + gap);
        roundRect(ctx, bx, by, segW, 5 * s, 2.5 * s);
        ctx.fillStyle = trackBg;
        ctx.fill();
        const fillRatio = i < idx ? 1 : i === idx ? p : 0;
        if (fillRatio > 0) {
          roundRect(ctx, bx, by, segW * fillRatio, 5 * s, 2.5 * s);
          ctx.fillStyle = trackFg;
          ctx.fill();
        }
      }
    }
  } else {
    // Luminous, chic 2027 Closing Card (Outro)
    const clipsTotal = mediaList.reduce((sum, m) => sum + Math.max(1.2, m.clip.durationSec), 0);
    const outroT = Math.max(0, elapsedSec - clipsTotal);
    const alpha = Math.min(1, outroT / 0.45);

    ctx.fillStyle = pal.bandeau;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";

    // Delicate top hairline
    ctx.fillStyle = isDarkPal ? "#F3D617" : "#D4A3B0";
    roundRect(ctx, W / 2 - 36 * s, H / 2 - 148 * s, 72 * s, 4 * s, 2 * s);
    ctx.fill();

    ctx.fillStyle = isDarkPal ? "#FFFDF8" : "#2D2527";
    ctx.font = `600 ${Math.round(78 * s)}px Fraunces, Georgia, serif`;
    ctx.fillText("Nath Point Brod", W / 2, H / 2 - 58 * s);

    ctx.font = `500 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = isDarkPal ? "rgba(255,253,248,0.78)" : "#786C70";
    ctx.fillText("BRODERIE PERSONNALISÉE · FAIT MAIN", W / 2, H / 2 - 4 * s);

    const cta = config.cta.trim() || "nathpointbrod.fr";
    ctx.font = `600 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
    const pillW = Math.min(W - 140 * s, ctx.measureText(cta).width + 72 * s);
    const pillH = 62 * s;
    roundRect(ctx, W / 2 - pillW / 2, H / 2 + 42 * s, pillW, pillH, pillH / 2);
    ctx.fillStyle = isDarkPal ? "#FFFDF8" : "#2D2527";
    ctx.fill();
    ctx.fillStyle = isDarkPal ? "#2D2527" : "#FFFDF8";
    ctx.textBaseline = "middle";
    ctx.fillText(cta, W / 2, H / 2 + 42 * s + pillH / 2, pillW - 24 * s);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = isDarkPal ? "rgba(255,253,248,0.72)" : "#8A7E82";
    ctx.font = `400 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("Rossillon · La Grande Louve à Belley", W / 2, H / 2 + 150 * s);
    ctx.restore();
  }

  if (!isOutro && config.accessories && config.accessories.length > 0) {
    drawCreatorAccessories(ctx, W, H, config.accessories, Math.max(0.05, elapsedSec));
  }

  ctx.restore();
}

function loadClipMediaForExport(clip: ReelClip): Promise<LoadedClipMedia> {
  if (clip.kind === "video") {
    return new Promise((resolve) => {
      const vid = document.createElement("video");
      vid.muted = true;
      vid.playsInline = true;
      vid.loop = true;
      vid.preload = "auto";
      vid.src = clip.src;
      vid.onloadeddata = () => resolve({ clip, video: vid });
      vid.onerror = () => resolve({ clip, video: null });
    });
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve({ clip, img });
    img.onerror = () => resolve({ clip, img: null });
    img.src = clip.src;
  });
}

/**
 * Exports the multi-clip Photo+Video Reel with crystal-clear crackle-free real music baked in!
 * Uses a steady 25fps render gate so MediaRecorder never starves the audio thread.
 */
export async function exportReelMontageVideo(
  clips: ReelClip[],
  config: ReelMontageConfig,
  customAudio: CustomAudioSource | null,
  onProgress?: (pct: number) => void
): Promise<{ url: string; ext: string; durationSec: number; trackLabel: string }> {
  if (clips.length === 0) {
    throw new Error("Ajoutez au moins une photo ou une vidéo pour créer votre Reel.");
  }
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const dims = getFormatDims(config.format);
  const scale = Math.min(1, 840 / Math.max(dims.w, dims.h));
  const W = Math.max(360, Math.round((dims.w * scale) / 2) * 2);
  const H = Math.max(360, Math.round((dims.h * scale) / 2) * 2);

  const mediaList = await Promise.all(clips.map(loadClipMediaForExport));
  const totalSec = getTotalReelDuration(clips, config.includeOutro);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas vidéo indisponible.");

  const { mimeType, ext } = pickSupportedVideoMime();
  const videoStream = canvas.captureStream(25);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));

  let audioCtx: AudioContext | null = null;
  let trackLabel = MUSIC_MOOD_LABELS[config.musicMood] || MUSIC_MOOD_LABELS.aucune;

  if ((customAudio || config.musicMood !== "aucune") && typeof AudioContext !== "undefined") {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const dest = audioCtx.createMediaStreamDestination();
      trackLabel = await attachRealMusicToStream(audioCtx, dest, {
        mood: config.musicMood,
        customAudio,
        durationSec: totalSec,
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
    recorder.onerror = () => reject(new Error("Erreur pendant l'enregistrement vidéo."));
  });

  let currentPlayingVideoIdx = -1;
  let lastDrawMs = 0;

  // Draw initial frame before starting recorder
  drawReelFrameAtTime(ctx, W, H, 0, mediaList, config);

  recorder.start(300);
  const startPerf = performance.now();

  await new Promise<void>((resolve) => {
    const tick = (now: number) => {
      const elapsed = (now - startPerf) / 1000;

      if (now - lastDrawMs >= 38 || elapsed >= totalSec) {
        lastDrawMs = now;

        let acc = 0;
        let activeIdx = -1;
        for (let i = 0; i < mediaList.length; i++) {
          const d = Math.max(1.2, mediaList[i].clip.durationSec);
          if (elapsed < acc + d) {
            activeIdx = i;
            break;
          }
          acc += d;
        }

        if (activeIdx !== currentPlayingVideoIdx) {
          if (currentPlayingVideoIdx >= 0 && mediaList[currentPlayingVideoIdx]?.video) {
            mediaList[currentPlayingVideoIdx].video!.pause();
          }
          currentPlayingVideoIdx = activeIdx;
          if (activeIdx >= 0 && mediaList[activeIdx]?.video) {
            const v = mediaList[activeIdx].video!;
            try {
              v.currentTime = 0;
              v.play().catch(() => {});
            } catch {
              // ignore
            }
          }
        }

        drawReelFrameAtTime(ctx, W, H, Math.min(elapsed, totalSec), mediaList, config);
        onProgress?.(Math.min(99, Math.round((elapsed / totalSec) * 100)));
      }

      if (elapsed >= totalSec) {
        mediaList.forEach((m) => m.video?.pause());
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
    durationSec: Math.round(totalSec),
    trackLabel,
  };
}
