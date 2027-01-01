import { STUDIO_PALETTES, StudioPaletteKey } from "./studioCanvas";
import { apiUrl } from "./apiBase";

export type MusicMood =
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

export type BuiltinMusicMood = Exclude<MusicMood, "aucune">;

export type VideoFormat = "story" | "carre";
export type VideoTransition = "fondu" | "zoom" | "glisse";

export interface VideoSlideSpec {
  titre?: string;
  sousTitre?: string;
}

export interface StudioVideoSpec {
  format?: VideoFormat;
  palette?: StudioPaletteKey;
  titreIntro?: string;
  sousTitreIntro?: string;
  ctaFin?: string;
  slides?: VideoSlideSpec[];
  transition?: VideoTransition;
  musique?: MusicMood;
  dureeParPhoto?: number;
  caption?: string;
}

export interface StudioMusicSpec {
  ambiance: BuiltinMusicMood;
  titre?: string;
  duree?: number;
}

export interface CustomAudioSource {
  name: string;
  blob: Blob;
}

export const MUSIC_MOOD_LABELS: Record<MusicMood, string> = {
  pop: "Pop lumineux (Reels)",
  lofi: "Lo-fi doux & tendance",
  joyeuse: "Solaire & bonne humeur",
  douce: "Chill doux & apaisant",
  atelier: "Guitare acoustique atelier",
  valse: "Balade acoustique",
  guinguette: "Marché d'été & guitare",
  jazz: "Jazz café moderne",
  ete: "Indie pop d'été",
  electro: "Pop moderne rythmé",
  romantique: "Piano tendre & élégant",
  berceuse: "Piano délicat (bébé)",
  classique: "Ambiance chic & aérienne",
  noel: "Magie de Noël moderne",
  aucune: "Sans musique",
};

export const BUILTIN_MUSIC_STYLES: Array<{
  id: BuiltinMusicMood;
  label: string;
  category: string;
}> = [
  { id: "lofi", label: MUSIC_MOOD_LABELS.lofi, category: "Tendance Reels" },
  { id: "pop", label: MUSIC_MOOD_LABELS.pop, category: "Tendance Reels" },
  { id: "douce", label: MUSIC_MOOD_LABELS.douce, category: "Aesthetic" },
  { id: "atelier", label: MUSIC_MOOD_LABELS.atelier, category: "Acoustique" },
  { id: "joyeuse", label: MUSIC_MOOD_LABELS.joyeuse, category: "Solaire" },
  { id: "ete", label: MUSIC_MOOD_LABELS.ete, category: "Indie Pop" },
  { id: "romantique", label: MUSIC_MOOD_LABELS.romantique, category: "Piano" },
  { id: "jazz", label: MUSIC_MOOD_LABELS.jazz, category: "Café Chic" },
  { id: "classique", label: MUSIC_MOOD_LABELS.classique, category: "Aérien" },
  { id: "valse", label: MUSIC_MOOD_LABELS.valse, category: "Acoustique" },
  { id: "guinguette", label: MUSIC_MOOD_LABELS.guinguette, category: "Solaire" },
  { id: "berceuse", label: MUSIC_MOOD_LABELS.berceuse, category: "Doux" },
  { id: "electro", label: MUSIC_MOOD_LABELS.electro, category: "Dynamique" },
  { id: "noel", label: MUSIC_MOOD_LABELS.noel, category: "Fêtes" },
];

export function getBuiltinMusicUrl(mood: BuiltinMusicMood): string {
  return apiUrl(`/api/music/${encodeURIComponent(mood)}`);
}

const clientAudioCache = new Map<string, ArrayBuffer>();

export async function fetchBuiltinMusicArrayBuffer(mood: BuiltinMusicMood): Promise<ArrayBuffer> {
  const cached = clientAudioCache.get(mood);
  if (cached) return cached.slice(0);
  const resp = await fetch(getBuiltinMusicUrl(mood));
  if (!resp.ok) {
    throw new Error("Impossible de charger cette piste musicale.");
  }
  const ab = await resp.arrayBuffer();
  clientAudioCache.set(mood, ab);
  return ab.slice(0);
}

/**
 * Returns the real recorded studio MP3 URL for preview or download (no synthetic computer beeps!).
 */
export async function generateFreeMusicWavUrl(
  spec: StudioMusicSpec
): Promise<{ url: string; durationSec: number; label: string }> {
  const mood: BuiltinMusicMood =
    spec.ambiance && spec.ambiance in MUSIC_MOOD_LABELS ? spec.ambiance : "douce";
  return {
    url: getBuiltinMusicUrl(mood),
    durationSec: spec.duree ?? 30,
    label: MUSIC_MOOD_LABELS[mood],
  };
}

/**
 * Decodes and connects either a custom imported MP3/WAV OR one of our 14 real studio MP3 tracks
 * to a MediaStreamAudioDestinationNode with clean fade-in & fade-out for video export.
 */
export async function attachRealMusicToStream(
  audioCtx: AudioContext,
  dest: MediaStreamAudioDestinationNode,
  options: {
    mood?: MusicMood;
    customAudio?: CustomAudioSource | null;
    durationSec: number;
    startOffsetSec?: number;
  }
): Promise<string> {
  const mood: MusicMood = options.mood ?? "douce";
  if (!options.customAudio && mood === "aucune") {
    return MUSIC_MOOD_LABELS.aucune;
  }

  let arrayBuf: ArrayBuffer;
  let trackLabel: string;
  if (options.customAudio) {
    arrayBuf = await options.customAudio.blob.arrayBuffer();
    trackLabel = `Ma musique : ${options.customAudio.name}`;
  } else {
    const validMood: BuiltinMusicMood =
      mood !== "aucune" && mood in MUSIC_MOOD_LABELS ? mood : "douce";
    arrayBuf = await fetchBuiltinMusicArrayBuffer(validMood);
    trackLabel = MUSIC_MOOD_LABELS[validMood];
  }

  const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
  const src = audioCtx.createBufferSource();
  src.buffer = decoded;
  src.loop = decoded.duration < options.durationSec + 1;

  // Soft compressor + clean headroom prevents any digital clipping or crackling during MediaRecorder encoding
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
  compressor.knee.setValueAtTime(18, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(4, audioCtx.currentTime);
  compressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
  compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

  const gain = audioCtx.createGain();
  const t0 = audioCtx.currentTime + 0.08;
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(0.56, t0 + 0.65);
  gain.gain.setValueAtTime(0.56, Math.max(t0 + 0.75, t0 + options.durationSec - 1.2));
  gain.gain.linearRampToValueAtTime(0.001, t0 + options.durationSec);

  src.connect(gain);
  gain.connect(compressor);
  compressor.connect(dest);

  const offset =
    options.startOffsetSec && decoded.duration > options.startOffsetSec + 4
      ? options.startOffsetSec
      : 0;
  src.start(t0, offset);
  src.stop(t0 + options.durationSec + 0.1);

  return trackLabel;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCenter(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxW: number,
  lh: number
): number {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  let line = "";
  let cy = y;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, cy);
      line = w;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, cx, cy);
    cy += lh;
  }
  return cy;
}

export function pickSupportedVideoMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("La création vidéo n'est pas prise en charge sur ce navigateur.");
  }
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: "", ext: "webm" };
}

export async function generateFreeAnimatedVideo(
  photoSrcs: string[],
  spec: StudioVideoSpec,
  onProgress?: (pct: number) => void,
  customAudio?: CustomAudioSource | null
): Promise<{ url: string; ext: string; durationSec: number; trackLabel: string }> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const format: VideoFormat = spec.format === "carre" ? "carre" : "story";
  const W = 720;
  const H = format === "story" ? 1280 : 720;

  const paletteKey: StudioPaletteKey =
    spec.palette && STUDIO_PALETTES[spec.palette] ? spec.palette : "rose";
  const palette = STUDIO_PALETTES[paletteKey];

  const loaded = (await Promise.all(photoSrcs.slice(0, 6).map(loadImage))).filter(
    (img): img is HTMLImageElement => Boolean(img)
  );
  const slideCount = Math.max(1, loaded.length);
  const secPerSlide = Math.min(4.5, Math.max(2.6, spec.dureeParPhoto ?? 3.2));
  const outroSec = 2.4;
  const totalSec = slideCount * secPerSlide + outroSec;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas vidéo indisponible.");

  const { mimeType, ext } = pickSupportedVideoMime();

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));

  let audioCtx: AudioContext | null = null;
  const mood: MusicMood = spec.musique ?? "douce";
  let trackLabel = MUSIC_MOOD_LABELS[mood] || MUSIC_MOOD_LABELS.douce;

  if ((customAudio || mood !== "aucune") && typeof AudioContext !== "undefined") {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      const dest = audioCtx.createMediaStreamDestination();
      trackLabel = await attachRealMusicToStream(audioCtx, dest, {
        mood,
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
    ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_600_000 })
    : new MediaRecorder(combinedStream);

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    };
    recorder.onerror = () => reject(new Error("Erreur pendant l'enregistrement vidéo."));
  });

  const drawFrame = (elapsed: number) => {
    ctx.fillStyle = palette.fond;
    ctx.fillRect(0, 0, W, H);

    const isOutro = elapsed >= slideCount * secPerSlide;

    if (!isOutro) {
      const idx = Math.min(slideCount - 1, Math.floor(elapsed / secPerSlide));
      const localT = elapsed - idx * secPerSlide;
      const p = Math.min(1, Math.max(0, localT / secPerSlide));
      const img = loaded[idx];

      const fadeIn = Math.min(1, localT / 0.45);
      const fadeOut = idx < slideCount - 1 ? Math.min(1, (secPerSlide - localT) / 0.35) : 1;
      const alpha = Math.min(fadeIn, fadeOut);

      const pad = 30;
      const bandH = format === "story" ? 310 : 210;
      const photoX = pad;
      const photoY = 104;
      const photoW = W - pad * 2;
      const photoH = H - bandH - 124;

      ctx.save();
      ctx.globalAlpha = alpha;
      roundRect(ctx, photoX, photoY, photoW, photoH, 22);
      ctx.clip();

      if (img) {
        const zoomStart = 1.02;
        const zoomEnd = spec.transition === "glisse" ? 1.08 : 1.14;
        const zoom = zoomStart + (zoomEnd - zoomStart) * p;
        const baseScale = Math.max(photoW / img.width, photoH / img.height);
        const drawW = img.width * baseScale * zoom;
        const drawH = img.height * baseScale * zoom;
        const panX = spec.transition === "glisse" ? (p - 0.5) * 34 : 0;
        ctx.drawImage(
          img,
          photoX + (photoW - drawW) / 2 + panX,
          photoY + (photoH - drawH) / 2,
          drawW,
          drawH
        );
      } else {
        ctx.fillStyle = palette.photos[idx % 2];
        ctx.fillRect(photoX, photoY, photoW, photoH);
      }
      ctx.restore();

      const bandY = H - bandH;
      ctx.fillStyle = palette.bandeau;
      ctx.fillRect(0, bandY, W, bandH);

      const slideInfo = spec.slides?.[idx];
      const slideTitre =
        slideInfo?.titre ||
        (idx === 0 ? spec.titreIntro || "Nath Point Brod" : spec.titreIntro || "Fait main à l'atelier");
      const slideSub =
        slideInfo?.sousTitre ||
        (idx === 0 ? spec.sousTitreIntro || "Broderie personnalisée, pièces uniques" : "");

      ctx.save();
      ctx.globalAlpha = fadeIn;
      ctx.textAlign = "center";
      ctx.fillStyle = palette.titre;
      ctx.font = `700 ${format === "story" ? 54 : 48}px Caveat, cursive`;
      ctx.fillText(slideTitre, W / 2, bandY + (format === "story" ? 94 : 74), W - 70);

      if (slideSub) {
        ctx.fillStyle = palette.texte;
        ctx.font = `400 ${format === "story" ? 23 : 20}px Poppins, sans-serif`;
        wrapCenter(ctx, slideSub, W / 2, bandY + (format === "story" ? 148 : 118), W - 100, 32);
      }
      ctx.restore();
    } else {
      const outroT = elapsed - slideCount * secPerSlide;
      const alpha = Math.min(1, outroT / 0.45);
      ctx.fillStyle = palette.bandeau;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.fillStyle = palette.titre;
      ctx.font = "700 76px Caveat, cursive";
      ctx.fillText("Nath Point Brod ☺", W / 2, H / 2 - 55);

      ctx.font = "600 18px Poppins, sans-serif";
      ctx.fillText("B R O D E R I E   P E R S O N N A L I S É E", W / 2, H / 2 - 12);

      const cta = spec.ctaFin || "À découvrir sur nathpointbrod.fr";
      ctx.font = "600 22px Poppins, sans-serif";
      const pillW = Math.min(W - 80, ctx.measureText(cta).width + 52);
      roundRect(ctx, W / 2 - pillW / 2, H / 2 + 28, pillW, 54, 27);
      ctx.fillStyle = palette.ctaBg;
      ctx.fill();
      ctx.fillStyle = palette.ctaTxt;
      ctx.fillText(cta, W / 2, H / 2 + 63, pillW - 20);
      ctx.restore();
    }

    if (!isOutro) {
      ctx.textAlign = "left";
      ctx.font = "700 32px Caveat, cursive";
      const label = "Nath Point Brod ";
      const wPill = ctx.measureText(label + "☺").width + 32;
      roundRect(ctx, 22, 24, wPill, 48, 24);
      ctx.fillStyle = "rgba(255,253,248,0.94)";
      ctx.fill();
      ctx.fillStyle = "#6D071A";
      ctx.fillText(label, 38, 57);
      ctx.fillStyle = "#E3C400";
      ctx.fillText("☺", 38 + ctx.measureText(label).width, 57);
    }
  };

  recorder.start(250);
  const startPerf = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startPerf) / 1000;
      drawFrame(Math.min(elapsed, totalSec));
      onProgress?.(Math.min(99, Math.round((elapsed / totalSec) * 100)));
      if (elapsed >= totalSec) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  recorder.stop();
  const blob = await donePromise;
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

export async function wrapImageAsVideoWithMusic(
  imageDataUrl: string,
  options: {
    mood?: MusicMood;
    customAudio?: CustomAudioSource | null;
    durationSec?: number;
  },
  onProgress?: (pct: number) => void
): Promise<{ url: string; ext: string; durationSec: number; trackLabel: string }> {
  const img = await loadImage(imageDataUrl);
  if (!img) throw new Error("Impossible de charger l'image.");

  const maxSide = 900;
  const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
  const W = Math.max(360, Math.round((img.width * ratio) / 2) * 2);
  const H = Math.max(360, Math.round((img.height * ratio) / 2) * 2);
  const totalSec = Math.min(15, Math.max(6, options.durationSec ?? 8));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible.");

  const { mimeType, ext } = pickSupportedVideoMime();
  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));

  let audioCtx: AudioContext | null = null;
  const mood: MusicMood = options.mood ?? "douce";
  let trackLabel = MUSIC_MOOD_LABELS[mood] || MUSIC_MOOD_LABELS.douce;

  if ((options.customAudio || mood !== "aucune") && typeof AudioContext !== "undefined") {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const dest = audioCtx.createMediaStreamDestination();
      trackLabel = await attachRealMusicToStream(audioCtx, dest, {
        mood,
        customAudio: options.customAudio,
        durationSec: totalSec,
      });
      dest.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
    } catch {
      audioCtx = null;
    }
  }

  const chunks: Blob[] = [];
  const recorder = mimeType
    ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_600_000 })
    : new MediaRecorder(combinedStream);

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Erreur d'enregistrement vidéo."));
  });

  recorder.start(250);
  const startPerf = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = (performance.now() - startPerf) / 1000;
      const p = Math.min(1, elapsed / totalSec);
      const zoom = 1 + 0.04 * p;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.fillStyle = "#FFFDF8";
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);

      onProgress?.(Math.min(99, Math.round(p * 100)));
      if (elapsed >= totalSec) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  const blob = await donePromise;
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
    durationSec: totalSec,
    trackLabel,
  };
}
