import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  Film,
  Image as ImageIcon,
  Loader2,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Send,
  Sparkles,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  FolderOpen,
  Clock,
  X,
  Scissors,
} from "lucide-react";
import {
  CREATOR_FILTERS,
  CREATOR_FORMATS,
  CREATOR_PALETTE_META,
  CREATOR_TEMPLATES_2027,
  CREATOR_TEXT_COLORS,
  CreatorDesignState,
  CreatorFontStyle,
  CreatorFormat,
  CreatorOccasion2027,
  CreatorTemplateId,
  OCCASIONS_2027,
  createBlankDesign,
  createInitialDesign,
  drawCreatorDesignToCanvas,
  exportCreatorPng,
  exportCreatorVideoWithMusic,
  getCanvasInteractiveZones,
  getFormatDims,
  getTemplateSlotCount,
} from "../utils/creatorTemplates2027";
import {
  ACCESSORY_TEXT_DEFAULTS,
  CREATOR_ACCESSORY_CATALOG,
  CREATOR_ACCESSORY_TONES,
  CREATOR_TEXT_ANIMS,
  CreatorAccessoryItem,
  CreatorAccessoryKind,
  CreatorAccessoryTone,
  CreatorTextAnim,
  drawAccessoryVector,
  hitTestAccessory,
} from "../utils/creatorDecorEngine";
import {
  LoadedClipMedia,
  ReelClip,
  ReelMontageConfig,
  ReelRhythm,
  ReelTransition,
  ReelVisualStyle,
  drawReelFrameAtTime,
  exportReelMontageVideo,
  extractVideoMetaAndThumb,
  getRhythmDuration,
  getTotalReelDuration,
} from "../utils/reelMontageEngine";
import {
  StockPhoto,
  compressFileToDataUrl,
  listStockPhotos,
  makeAiThumbnailBase64,
  saveStockPhoto,
} from "../utils/photoVault";
import {
  StockMusic,
  deleteStockMusic,
  listStockMusic,
  probeAudioDuration,
  saveStockMusic,
} from "../utils/musicVault";
import {
  BUILTIN_MUSIC_STYLES,
  BuiltinMusicMood,
  MUSIC_MOOD_LABELS,
  getBuiltinMusicUrl,
} from "../utils/studioVideoMusic";
import { fetchAiWithRetry } from "../utils/apiBase";
import { runFreeLocalLiveStudioEdit } from "../utils/freeLocalAssistant";
import {
  buildPhotoCustomOpts,
  clampTextScale,
  registerLiveStudioController,
  type LiveStudioPatch,
  type LiveStudioPhotoEdit,
  type LiveStudioSnapshot,
} from "../utils/studioLiveBridge";
import {
  SavedPublicationDraft,
  deletePublicationDraft,
  listPublicationDrafts,
  savePublicationDraft,
} from "../utils/publicationDraftsVault";
import {
  PHOTO_BG_SCENES,
  PhotoBgCustomOptions,
  PhotoBgSceneId,
  replacePhotoBackgroundFree,
} from "../utils/freePhotoBgEngine";
import PhotoEraserModal from "./PhotoEraserModal";

export interface BoutiqueArticleLite {
  id: string;
  nom: string;
  prix?: number;
  photo?: string;
  photos?: string[];
  categorie?: string;
  statut?: string;
}

export interface MarcheLite {
  id?: string;
  date?: string;
  lieu?: string;
  horaires?: string;
  note?: string;
}

interface PublicationCreatorStudioProps {
  articles?: BoutiqueArticleLite[];
  marchesAVenir?: MarcheLite[];
  onToast?: (message: string) => void;
}

type StudioMode = "photo" | "reel";
type SimpleTab = "style" | "medias" | "texte" | "deco" | "musique";
type SelectedCanvasElement = null | "brand" | "badge" | "textblock" | "photo";

function MiniAccessoryPreview({
  kind,
  tone,
}: {
  kind: CreatorAccessoryKind;
  tone: CreatorAccessoryTone;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    drawAccessoryVector(ctx, kind, tone, 28, 0, false);
    ctx.restore();
  }, [kind, tone]);

  return <canvas ref={ref} width={84} height={84} className="w-10 h-10 block mx-auto" />;
}

function MiniStyleCard({ id, active }: { id: CreatorTemplateId; active: boolean }) {
  const ink = active ? "#2D2527" : "#7A6D71";
  if (id === "glass") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-gradient-to-br from-[#F7E9E1] to-[#E6CFC5] p-1.5 flex items-end">
        <div className="w-full h-6 rounded-md bg-white/92 p-1 flex flex-col justify-center gap-1 shadow-xs">
          <div className="w-3/4 h-1 rounded" style={{ background: ink }} />
          <div className="w-1/2 h-1 rounded bg-[#2D2527]/25" />
        </div>
      </div>
    );
  }
  if (id === "editorial") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-gradient-to-b from-[#EDE4DB] via-[#C8BCB2] to-[#564D49] p-1.5 flex flex-col justify-end">
        <div className="w-4 h-0.5 rounded bg-[#F3D617] mb-1" />
        <div className="w-4/5 h-1.5 rounded bg-white/95" />
      </div>
    );
  }
  if (id === "marche_drop") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-[#FFF9F2] p-1.5 flex flex-col items-center gap-1 border border-[#EFE5DB]">
        <div className="w-8 flex-1 rounded-t-full bg-[#E5CFC4]" />
        <div className="w-3/5 h-1 rounded" style={{ background: ink }} />
      </div>
    );
  }
  if (id === "tiktok_reel") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-gradient-to-b from-[#EFE7E0] to-[#D8CAC1] p-1.5 flex flex-col items-center justify-end gap-1">
        <div className="w-4/5 h-3.5 rounded-full bg-white/92 flex items-center justify-center px-1.5">
          <div className="w-full h-1 rounded" style={{ background: ink }} />
        </div>
      </div>
    );
  }
  if (id === "lookbook_split") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-[#FFEFF4] p-1 flex flex-col gap-1">
        <div className="grid grid-cols-[1.35fr_1fr] gap-1 flex-1">
          <div className="rounded bg-[#DFC4CE]" />
          <div className="rounded bg-[#EBD7DF]" />
        </div>
        <div className="w-2/3 h-1 rounded" style={{ background: ink }} />
      </div>
    );
  }
  if (id === "bento") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-[#FAF4EC] p-1 grid grid-cols-3 gap-1">
        <div className="col-span-2 rounded bg-[#DEC9BD]" />
        <div className="rounded bg-[#FFEFF4] border border-[#F0D7E0]" />
      </div>
    );
  }
  if (id === "tambour_2027") {
    return (
      <div className="w-full h-14 rounded-lg overflow-hidden bg-[#FDF6DA] flex items-center justify-center">
        <div className="w-9 h-9 rounded-full border-2 border-[#CFA372] bg-[#E8D2CA]" />
      </div>
    );
  }
  return (
    <div className="w-full h-14 rounded-lg overflow-hidden bg-[#FBF1E6] flex items-center justify-center">
      <div className="w-9 h-10 bg-white rounded-sm p-1 pb-2 shadow-xs -rotate-2">
        <div className="w-full h-full bg-[#DFC9C0]" />
      </div>
    </div>
  );
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function formatDateFr(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso + "T12:00:00");
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  } catch {
    return iso;
  }
}

export default function PublicationCreatorStudio({
  articles = [],
  marchesAVenir = [],
  onToast,
}: PublicationCreatorStudioProps) {
  const [studioView, setStudioView] = useState<"home" | "editor">("home");
  const [drafts, setDrafts] = useState<SavedPublicationDraft[]>([]);
  const [draftsLoaded, setDraftsLoaded] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState<string>(() => `pub_${Date.now()}`);
  const [currentDraftCreatedAt, setCurrentDraftCreatedAt] = useState<number>(() => Date.now());
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const [mode, setMode] = useState<StudioMode>("photo");
  const [tab, setTab] = useState<SimpleTab>("style");
  const [mediaSourceTab, setMediaSourceTab] = useState<"stock" | "boutique">("boutique");
  const [winWidth, setWinWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1024
  );

  useEffect(() => {
    const onResize = () => setWinWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const [design, setDesign] = useState<CreatorDesignState>(() => createInitialDesign(null));
  const [history, setHistory] = useState<CreatorDesignState[]>([]);
  const [activeSlot, setActiveSlot] = useState(0);

  // Reel / Video Montage state (supports BOTH photos AND real uploaded videos!)
  const [clips, setClips] = useState<ReelClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [reelStyle, setReelStyle] = useState<ReelVisualStyle>("galerie");
  const [rhythm, setRhythm] = useState<ReelRhythm>("doux");
  const [transition, setTransition] = useState<ReelTransition>("fondu");
  const [includeOutro, setIncludeOutro] = useState(true);

  // Live Reel player state
  const [isPlayingReel, setIsPlayingReel] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const loadedReelMediaRef = useRef<LoadedClipMedia[]>([]);
  const reelAudioRef = useRef<HTMLAudioElement | null>(null);
  const reelAnimRef = useRef<number | null>(null);
  const reelLastPlayingVidRef = useRef<number>(-1);

  // Loaded images for Photo Post mode
  const [loadedPostImages, setLoadedPostImages] = useState<Array<HTMLImageElement | null>>([
    null,
    null,
    null,
  ]);
  const [selectedAccessoryId, setSelectedAccessoryId] = useState<string | null>(null);
  const [selectedElement, setSelectedElement] = useState<SelectedCanvasElement>(null);
  const [isPlayingPhotoAnim, setIsPlayingPhotoAnim] = useState(false);
  const photoAnimRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    target: "text" | "accessory";
    accessoryId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Vaults & modals
  const [stockPhotos, setStockPhotos] = useState<StockPhoto[]>([]);
  const [stockMusic, setStockMusic] = useState<StockMusic[]>([]);
  const [eraserOpen, setEraserOpen] = useState(false);

  // Standalone music preview in Music tab
  const musicPreviewRef = useRef<HTMLAudioElement | null>(null);
  const [musicPreviewId, setMusicPreviewId] = useState<string | null>(null);

  // AI Studio Assistant + Free Photo Background Retouch state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiIdeas, setAiIdeas] = useState<string[]>([]);
  const [bgProgress, setBgProgress] = useState<{ pct: number; label: string } | null>(null);
  const originalSlotPhotosRef = useRef<Record<number, string>>({});

  // Export state
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportedVideo, setExportedVideo] = useState<{
    url: string;
    ext: string;
    durationSec: number;
    trackLabel: string;
  } | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const notify = useCallback(
    (msg: string) => {
      onToast?.(msg);
    },
    [onToast]
  );

  const updateDesign = useCallback(
    (updater: (prev: CreatorDesignState) => CreatorDesignState, pushHistory = true) => {
      setDesign((prev) => {
        if (pushHistory) setHistory((h) => [...h.slice(-12), prev]);
        return updater(prev);
      });
    },
    []
  );

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      setDesign(h[h.length - 1]);
      return h.slice(0, -1);
    });
  };

  // Load local photo, music & saved publication draft vaults
  useEffect(() => {
    listStockPhotos().then(setStockPhotos);
    listStockMusic().then(setStockMusic);
    listPublicationDrafts().then((items) => {
      setDrafts(items);
      setDraftsLoaded(true);
    });
  }, []);

  const captureMiniThumbnail = useCallback((): string | undefined => {
    const c = canvasRef.current;
    if (!c || c.width === 0 || c.height === 0) return undefined;
    try {
      const targetW = 240;
      const targetH = Math.max(120, Math.round((c.height / c.width) * targetW));
      const tmp = document.createElement("canvas");
      tmp.width = targetW;
      tmp.height = targetH;
      const ctx = tmp.getContext("2d");
      if (!ctx) return undefined;
      ctx.drawImage(c, 0, 0, targetW, targetH);
      return tmp.toDataURL("image/jpeg", 0.72);
    } catch {
      return undefined;
    }
  }, []);

  const persistCurrentDraft = useCallback(async () => {
    const hasContent =
      design.photos.some(Boolean) ||
      clips.length > 0 ||
      Boolean(design.title?.trim()) ||
      Boolean(design.subtitle?.trim()) ||
      (design.accessories?.length || 0) > 0;
    if (!hasContent) return;

    const now = Date.now();
    const labelDate = new Date(currentDraftCreatedAt).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    });
    const draftTitle =
      design.title?.trim() ||
      (mode === "reel" ? `Vidéo / Reel du ${labelDate}` : `Publication du ${labelDate}`);

    const draft: SavedPublicationDraft = {
      id: currentDraftId,
      title: draftTitle.slice(0, 60),
      mode,
      design,
      clips,
      reelStyle,
      rhythm,
      transition,
      includeOutro,
      thumbnailDataUrl: captureMiniThumbnail(),
      createdAt: currentDraftCreatedAt,
      updatedAt: now,
    };

    setSaveState("saving");
    await savePublicationDraft(draft);
    const updatedList = await listPublicationDrafts();
    setDrafts(updatedList);
    setSaveState("saved");
  }, [
    captureMiniThumbnail,
    clips,
    currentDraftCreatedAt,
    currentDraftId,
    design,
    includeOutro,
    mode,
    reelStyle,
    rhythm,
    transition,
  ]);

  // Automatic debounced save whenever user edits in the Studio editor
  useEffect(() => {
    if (studioView !== "editor") return;
    const t = window.setTimeout(() => {
      void persistCurrentDraft();
    }, 900);
    return () => window.clearTimeout(t);
  }, [studioView, persistCurrentDraft]);

  const startNewPublication = (initialMode: StudioMode = "photo", startBlank = false) => {
    stopReelPlayback();
    setIsPlayingPhotoAnim(false);
    setSelectedAccessoryId(null);
    setSelectedElement(null);
    originalSlotPhotosRef.current = {};
    setCurrentDraftId(`pub_${Date.now()}`);
    setCurrentDraftCreatedAt(Date.now());
    setMode(initialMode);
    const targetFormat: CreatorFormat = initialMode === "reel" ? "story" : "portrait";
    const fresh = startBlank ? createBlankDesign(targetFormat) : createInitialDesign(null);
    setDesign({
      ...fresh,
      photos: [null, null, null],
      format: targetFormat,
    });
    setClips([]);
    setSelectedClipId(null);
    setHistory([]);
    setActiveSlot(0);
    setTab("medias");
    setAiReply(null);
    setAiIdeas([]);
    setExportedVideo(null);
    setSaveState("idle");
    setStudioView("editor");
  };

  const resetToBlankPage = () => {
    stopReelPlayback();
    setIsPlayingPhotoAnim(false);
    setSelectedAccessoryId(null);
    setSelectedElement(null);
    originalSlotPhotosRef.current = {};
    updateDesign((prev) => createBlankDesign(prev.format));
    setClips([]);
    setSelectedClipId(null);
    notify("Écran blanc remis à zéro (Annuler ↶ pour revenir) ✓");
  };

  const removeCurrentPhoto = () => {
    const slotToClear = design.photos[activeSlot]
      ? activeSlot
      : design.photos.findIndex(Boolean);
    if (slotToClear < 0) return;
    delete originalSlotPhotosRef.current[slotToClear];
    updateDesign((prev) => {
      const next = [...prev.photos];
      next[slotToClear] = null;
      return { ...prev, photos: next };
    });
    setSelectedElement(null);
    notify("Photo supprimée ✓");
  };

  const openSavedDraft = (draft: SavedPublicationDraft) => {
    stopReelPlayback();
    setIsPlayingPhotoAnim(false);
    setSelectedAccessoryId(null);
    originalSlotPhotosRef.current = {};
    setCurrentDraftId(draft.id);
    setCurrentDraftCreatedAt(draft.createdAt || Date.now());
    setMode(draft.mode || "photo");
    setDesign({
      ...createInitialDesign(null),
      ...draft.design,
      photos: [
        draft.design.photos?.[0] || null,
        draft.design.photos?.[1] || null,
        draft.design.photos?.[2] || null,
      ],
    });
    setClips(draft.clips || []);
    setSelectedClipId(draft.clips?.[0]?.id || null);
    setReelStyle(draft.reelStyle || "galerie");
    setRhythm(draft.rhythm || "doux");
    setTransition(draft.transition || "fondu");
    setIncludeOutro(draft.includeOutro ?? true);
    setHistory([]);
    setActiveSlot(0);
    setTab("style");
    setAiReply(null);
    setExportedVideo(null);
    setSaveState("saved");
    setStudioView("editor");
  };

  const handleDeleteDraft = async (id: string) => {
    await deletePublicationDraft(id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    notify("Publication supprimée");
  };

  const returnToDraftsHome = async () => {
    stopReelPlayback();
    setIsPlayingPhotoAnim(false);
    await persistCurrentDraft();
    setStudioView("home");
  };

  // Load HTMLImageElement for Photo mode
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      design.photos.slice(0, 3).map(
        (src) =>
          new Promise<HTMLImageElement | null>((resolve) => {
            if (!src) {
              resolve(null);
              return;
            }
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
          })
      )
    ).then((imgs) => {
      if (!cancelled) setLoadedPostImages(imgs);
    });
    return () => {
      cancelled = true;
    };
  }, [design.photos]);

  // Preload media elements (HTMLImageElement & HTMLVideoElement) for live Reel preview player
  const [reelMediaVersion, setReelMediaVersion] = useState(0);
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      clips.map(
        (clip) =>
          new Promise<LoadedClipMedia>((resolve) => {
            if (clip.kind === "video") {
              const v = document.createElement("video");
              v.muted = true;
              v.playsInline = true;
              v.loop = true;
              v.preload = "auto";
              v.src = clip.src;
              v.onloadeddata = () => resolve({ clip, video: v });
              v.onerror = () => resolve({ clip, video: null });
            } else {
              const img = new Image();
              img.crossOrigin = "anonymous";
              img.onload = () => resolve({ clip, img });
              img.onerror = () => resolve({ clip, img: null });
              img.src = clip.src;
            }
          })
      )
    ).then((loaded) => {
      if (cancelled) {
        loaded.forEach((m) => m.video?.pause());
        return;
      }
      loadedReelMediaRef.current.forEach((m) => m.video?.pause());
      loadedReelMediaRef.current = loaded;
      setReelMediaVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [clips]);

  const totalReelSec = useMemo(
    () => getTotalReelDuration(clips, includeOutro),
    [clips, includeOutro]
  );

  const reelConfig = useMemo<ReelMontageConfig>(
    () => ({
      format: design.format,
      palette: design.palette,
      fontStyle: design.fontStyle,
      reelStyle,
      title: design.title,
      subtitle: design.subtitle,
      badge: design.badge,
      cta: design.cta,
      showLogo: design.showLogo,
      transition,
      rhythm,
      musicMood: design.musicMood,
      includeOutro,
      accessories: design.accessories,
    }),
    [design, reelStyle, transition, rhythm, includeOutro]
  );

  const hasPhotoAnimation = useMemo(
    () =>
      design.textAnim !== "aucune" ||
      (design.accessories && design.accessories.some((a) => a.animated)),
    [design.textAnim, design.accessories]
  );

  // Render live canvas (Photo mode OR Reel frame at playTime)
  const renderStageCanvas = useCallback(
    (timeOverride?: number, photoAnimSec?: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dims = getFormatDims(design.format);
      const maxPrev = 720;
      const scale = Math.min(1, maxPrev / Math.max(dims.w, dims.h));
      const pw = Math.round(dims.w * scale);
      const ph = Math.round(dims.h * scale);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (mode === "photo") {
        const t = photoAnimSec ?? 0;
        const cycleP = t > 0 ? Math.max(0.01, (t % 6) / 6) : 0;
        drawCreatorDesignToCanvas(ctx, pw, ph, design, loadedPostImages, {
          animProgress: cycleP,
          animTimeSec: t,
          showSafeGuides: false,
          selectedAccessoryId,
        });
      } else {
        drawReelFrameAtTime(
          ctx,
          pw,
          ph,
          timeOverride ?? playTime,
          loadedReelMediaRef.current,
          reelConfig
        );
      }
    },
    [design, loadedPostImages, mode, playTime, reelConfig, selectedAccessoryId]
  );

  useEffect(() => {
    if (mode === "photo" && isPlayingPhotoAnim && hasPhotoAnimation) return;
    renderStageCanvas();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => renderStageCanvas());
    }
  }, [renderStageCanvas, reelMediaVersion, mode, isPlayingPhotoAnim, hasPhotoAnimation]);

  // Smooth looping animation preview in Photo mode (when textAnim or animated accessories are active)
  useEffect(() => {
    if (mode !== "photo" || !isPlayingPhotoAnim || !hasPhotoAnimation) {
      if (photoAnimRef.current) {
        cancelAnimationFrame(photoAnimRef.current);
        photoAnimRef.current = null;
      }
      return;
    }
    const startPerf = performance.now();
    let lastDraw = 0;
    const tick = (now: number) => {
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const elapsed = (now - startPerf) / 1000;
        renderStageCanvas(undefined, Math.max(0.02, elapsed));
      }
      photoAnimRef.current = requestAnimationFrame(tick);
    };
    photoAnimRef.current = requestAnimationFrame(tick);
    return () => {
      if (photoAnimRef.current) {
        cancelAnimationFrame(photoAnimRef.current);
        photoAnimRef.current = null;
      }
    };
  }, [mode, isPlayingPhotoAnim, hasPhotoAnimation, renderStageCanvas]);

  // Stop Reel playback cleanly
  const stopReelPlayback = useCallback(() => {
    setIsPlayingReel(false);
    if (reelAnimRef.current) {
      cancelAnimationFrame(reelAnimRef.current);
      reelAnimRef.current = null;
    }
    if (reelAudioRef.current) {
      reelAudioRef.current.pause();
      if (reelAudioRef.current.src.startsWith("blob:")) {
        URL.revokeObjectURL(reelAudioRef.current.src);
      }
      reelAudioRef.current = null;
    }
    loadedReelMediaRef.current.forEach((m) => m.video?.pause());
    reelLastPlayingVidRef.current = -1;
  }, []);

  const stopMusicTabPreview = useCallback(() => {
    if (musicPreviewRef.current) {
      musicPreviewRef.current.pause();
      if (musicPreviewRef.current.src.startsWith("blob:")) {
        URL.revokeObjectURL(musicPreviewRef.current.src);
      }
      musicPreviewRef.current = null;
    }
    setMusicPreviewId(null);
  }, []);

  useEffect(() => {
    return () => {
      stopReelPlayback();
      stopMusicTabPreview();
    };
  }, [stopReelPlayback, stopMusicTabPreview]);

  // Start / Pause live Reel preview WITH REAL MUSIC IN SYNC!
  const toggleReelPlayback = async () => {
    if (isPlayingReel) {
      stopReelPlayback();
      return;
    }
    if (clips.length === 0 || totalReelSec <= 0) {
      notify("Ajoutez d'abord une photo ou une vidéo ☺");
      return;
    }

    stopMusicTabPreview();
    setIsPlayingReel(true);

    const startOffset = playTime >= totalReelSec - 0.3 ? 0 : playTime;
    const startPerf = performance.now() - startOffset * 1000;

    // Play real music track in sync!
    const customTrack = design.customMusicId
      ? stockMusic.find((m) => m.id === design.customMusicId) || null
      : null;

    if (customTrack || design.musicMood !== "aucune") {
      try {
        const audioUrl = customTrack
          ? URL.createObjectURL(customTrack.blob)
          : getBuiltinMusicUrl(design.musicMood as BuiltinMusicMood);
        const audio = new Audio(audioUrl);
        audio.loop = true;
        audio.volume = 0.65;
        audio.currentTime = startOffset;
        reelAudioRef.current = audio;
        audio.play().catch(() => {});
      } catch {
        // continue silently
      }
    }

    const loop = () => {
      const elapsed = (performance.now() - startPerf) / 1000;
      if (elapsed >= totalReelSec) {
        setPlayTime(0);
        renderStageCanvas(0);
        stopReelPlayback();
        return;
      }

      // Advance video clip playback if active clip is a real video
      const mediaList = loadedReelMediaRef.current;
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
      if (activeIdx !== reelLastPlayingVidRef.current) {
        if (reelLastPlayingVidRef.current >= 0 && mediaList[reelLastPlayingVidRef.current]?.video) {
          mediaList[reelLastPlayingVidRef.current].video!.pause();
        }
        reelLastPlayingVidRef.current = activeIdx;
        if (activeIdx >= 0 && mediaList[activeIdx]?.video) {
          const v = mediaList[activeIdx].video!;
          try {
            v.currentTime = Math.max(0, elapsed - acc);
            v.play().catch(() => {});
          } catch {
            // ignore
          }
        }
      }

      setPlayTime(elapsed);
      renderStageCanvas(elapsed);
      reelAnimRef.current = requestAnimationFrame(loop);
    };

    reelAnimRef.current = requestAnimationFrame(loop);
  };

  // Switch between Photo & Reel cleanly
  const switchMode = (next: StudioMode) => {
    stopReelPlayback();
    setMode(next);
    if (next === "reel") {
      if (design.format !== "story" && design.format !== "portrait") {
        updateDesign((p) => ({ ...p, format: "story" }), false);
      }
      // If user has photos in Photo mode but no clips yet, auto-create pre-montage clips!
      if (clips.length === 0) {
        const fromDesign = design.photos.filter((p): p is string => Boolean(p));
        if (fromDesign.length > 0) {
          setClips(
            fromDesign.map((src, i) => ({
              id: `auto_${i}_${Date.now()}`,
              kind: "photo",
              src,
              thumbUrl: src,
              name: `Photo ${i + 1}`,
              durationSec: getRhythmDuration(rhythm, "photo"),
              caption: "",
            }))
          );
        }
      }
    }
  };

  // Direct accessory & text drag on stage
  const onStagePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const normY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const d = getFormatDims(design.format);
    const hitAcc = hitTestAccessory(design.accessories || [], normX, normY, d.w / d.h);

    if (hitAcc) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelectedAccessoryId(hitAcc.id);
      setSelectedElement(null);
      setHistory((h) => [...h.slice(-12), design]);
      dragRef.current = {
        active: true,
        target: "accessory",
        accessoryId: hitAcc.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: hitAcc.x,
        origY: hitAcc.y,
      };
      return;
    }

    if (mode === "reel") {
      setSelectedAccessoryId(null);
      setSelectedElement(null);
      toggleReelPlayback();
      return;
    }

    setSelectedAccessoryId(null);
    if (design.photos.some(Boolean)) {
      setSelectedElement("photo");
    } else {
      setSelectedElement(null);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setHistory((h) => [...h.slice(-12), design]);
    dragRef.current = {
      active: true,
      target: "text",
      startX: e.clientX,
      startY: e.clientY,
      origX: design.textOffsetX,
      origY: design.textOffsetY,
    };
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current?.active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - dragRef.current.startY) / Math.max(1, rect.height);

    if (dragRef.current.target === "accessory" && dragRef.current.accessoryId) {
      const targetId = dragRef.current.accessoryId;
      const nx = Math.max(0.06, Math.min(0.94, dragRef.current.origX + dx));
      const ny = Math.max(0.06, Math.min(0.94, dragRef.current.origY + dy));
      setDesign((prev) => ({
        ...prev,
        accessories: (prev.accessories || []).map((a) =>
          a.id === targetId ? { ...a, x: nx, y: ny } : a
        ),
      }));
      return;
    }

    if (mode !== "photo") return;
    const nx = Math.max(-0.3, Math.min(0.3, dragRef.current.origX + dx));
    const ny = Math.max(-0.32, Math.min(0.32, dragRef.current.origY + dy));
    setDesign((prev) => ({
      ...prev,
      textOffsetX: Math.abs(nx) < 0.015 ? 0 : nx,
      textOffsetY: Math.abs(ny) < 0.015 ? 0 : ny,
    }));
  };

  const onStagePointerUp = () => {
    if (dragRef.current) dragRef.current.active = false;
  };

  // Boutique Accessories helpers
  const addAccessory = (kind: CreatorAccessoryKind) => {
    const meta = CREATOR_ACCESSORY_CATALOG.find((a) => a.kind === kind);
    if (!meta) return;
    const spots = [
      { x: 0.82, y: 0.22 },
      { x: 0.18, y: 0.24 },
      { x: 0.82, y: 0.56 },
      { x: 0.18, y: 0.56 },
      { x: 0.5, y: 0.18 },
    ];
    const spot = spots[(design.accessories?.length || 0) % spots.length];
    const defaults = ACCESSORY_TEXT_DEFAULTS[kind];
    const item: CreatorAccessoryItem = {
      id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      x: spot.x,
      y: spot.y,
      scale: meta.defaultScale,
      rotation: 0,
      tone: meta.defaultTone,
      animated: kind !== "texte_libre",
      ...(defaults ? { customText: defaults.text, customSubtext: defaults.subtext } : {}),
    };
    updateDesign((prev) => ({
      ...prev,
      accessories: [...(prev.accessories || []), item],
    }));
    setSelectedAccessoryId(item.id);
    if (mode === "photo" && item.animated) setIsPlayingPhotoAnim(true);
    notify(`« ${meta.label} » posé ! Vous pouvez le déplacer, modifier son texte ou le supprimer ☺`);
  };

  const updateSelectedAccessory = (patch: Partial<CreatorAccessoryItem>) => {
    if (!selectedAccessoryId) return;
    updateDesign(
      (prev) => ({
        ...prev,
        accessories: (prev.accessories || []).map((a) =>
          a.id === selectedAccessoryId ? { ...a, ...patch } : a
        ),
      }),
      false
    );
  };

  const removeSelectedAccessory = () => {
    if (!selectedAccessoryId) return;
    const targetId = selectedAccessoryId;
    updateDesign((prev) => ({
      ...prev,
      accessories: (prev.accessories || []).filter((a) => a.id !== targetId),
    }));
    setSelectedAccessoryId(null);
  };

  // Multi-file Photo + REAL Video importer -> AUTOMATIC PRE-MONTAGE!
  const handleMediaImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;

    stopReelPlayback();
    const newClips: ReelClip[] = [];
    const newPhotosForPost: string[] = [];
    let hasVideo = false;

    for (const file of files.slice(0, 8)) {
      if (file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name)) {
        hasVideo = true;
        try {
          const meta = await extractVideoMetaAndThumb(file);
          newClips.push({
            id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind: "video",
            src: meta.objectUrl,
            thumbUrl: meta.thumbUrl,
            name: file.name.replace(/\.[^.]+$/, "").slice(0, 28) || "Vidéo atelier",
            durationSec: getRhythmDuration(rhythm, "video", meta.durationSec),
            maxDurationSec: meta.durationSec,
            caption: "",
          });
        } catch {
          notify(`Vidéo « ${file.name} » non lisible sur ce navigateur.`);
        }
      } else if (file.type.startsWith("image/")) {
        try {
          const { dataUrl, width, height } = await compressFileToDataUrl(file, 1400, 0.88);
          const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 32) || "Photo atelier";
          const saved: StockPhoto = {
            id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: cleanName,
            dataUrl,
            createdAt: Date.now(),
            width,
            height,
          };
          await saveStockPhoto(saved);
          setStockPhotos((prev) => [saved, ...prev]);
          newPhotosForPost.push(dataUrl);
          newClips.push({
            id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind: "photo",
            src: dataUrl,
            thumbUrl: dataUrl,
            name: cleanName,
            durationSec: getRhythmDuration(rhythm, "photo"),
            caption: "",
          });
        } catch {
          // skip unreadable image
        }
      }
    }

    if (newClips.length === 0) return;

    // If user is in Post Photo mode without any video: place photos into the chosen slot(s) without forcing Reel mode!
    if (mode === "photo" && !hasVideo && newPhotosForPost.length > 0) {
      updateDesign((prev) => {
        const next = [...prev.photos];
        let cursor = activeSlot;
        for (const pUrl of newPhotosForPost) {
          if (cursor < Math.max(1, slotCount)) {
            delete originalSlotPhotosRef.current[cursor];
            next[cursor] = pUrl;
            cursor += 1;
          }
        }
        return { ...prev, photos: next };
      });
      notify(
        newPhotosForPost.length > 1
          ? `${newPhotosForPost.length} photos placées et gardées dans votre stock ✓`
          : "Photo ajoutée et gardée dans votre stock ✓"
      );
      return;
    }

    // Video import OR Reel mode: build/append the video pre-montage
    setClips((prev) => [...prev, ...newClips]);
    setSelectedClipId(newClips[0].id);
    setPlayTime(0);
    if (mode !== "reel") {
      setMode("reel");
      updateDesign((p) => ({
        ...p,
        format: "story",
        musicMood: p.musicMood === "aucune" ? "lofi" : p.musicMood,
      }));
    }
    notify("Pré-montage vidéo créé automatiquement ! Appuyez sur ▶ pour voir ☺");
  };

  // Pick a photo from Stock or Boutique
  const pickExistingPhoto = (src: string, name: string, prix?: number) => {
    if (mode === "reel") {
      const clip: ReelClip = {
        id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        kind: "photo",
        src,
        thumbUrl: src,
        name: name.slice(0, 28),
        durationSec: getRhythmDuration(rhythm, "photo"),
        caption: "",
      };
      setClips((prev) => {
        const replaceSeeds = prev.every((c) => c.id.startsWith("seed_"));
        return replaceSeeds ? [clip] : [...prev, clip];
      });
      setSelectedClipId(clip.id);
      if (prix && !design.badge) {
        updateDesign((p) => ({ ...p, badge: `${prix} €` }), false);
      }
      notify(`« ${name} » ajoutée au montage ✓`);
    } else {
      delete originalSlotPhotosRef.current[activeSlot];
      updateDesign((prev) => {
        const next = [...prev.photos];
        next[activeSlot] = src;
        return {
          ...prev,
          photos: next,
          ...(prix && activeSlot === 0 ? { badge: `${prix} €` } : {}),
        };
      });
      notify(`Photo « ${name} » placée ✓`);
    }
  };

  // Apply montage rhythm to all clips in 1 tap
  const applyRhythm = (next: ReelRhythm) => {
    stopReelPlayback();
    setRhythm(next);
    setClips((prev) =>
      prev.map((c) => ({
        ...c,
        durationSec: getRhythmDuration(next, c.kind, c.maxDurationSec),
      }))
    );
    setPlayTime(0);
  };

  const moveClip = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= clips.length) return;
    stopReelPlayback();
    setClips((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeClip = (id: string) => {
    stopReelPlayback();
    setClips((prev) => prev.filter((c) => c.id !== id));
    if (selectedClipId === id) setSelectedClipId(null);
    setPlayTime(0);
  };

  const updateSelectedClip = (patch: Partial<ReelClip>) => {
    if (!selectedClipId) return;
    setClips((prev) => prev.map((c) => (c.id === selectedClipId ? { ...c, ...patch } : c)));
  };

  // Real studio MP3 preview in Music tab
  const togglePlayRealTrack = async (mood: BuiltinMusicMood) => {
    const key = `builtin:${mood}`;
    if (musicPreviewId === key) {
      stopMusicTabPreview();
      return;
    }
    stopReelPlayback();
    stopMusicTabPreview();
    setMusicPreviewId(key);
    try {
      const audio = new Audio(getBuiltinMusicUrl(mood));
      audio.volume = 0.65;
      musicPreviewRef.current = audio;
      audio.onended = () => setMusicPreviewId(null);
      await audio.play();
    } catch {
      setMusicPreviewId(null);
      notify("Impossible de lire cette musique pour le moment.");
    }
  };

  const togglePlayCustomTrack = async (track: StockMusic) => {
    const key = `custom:${track.id}`;
    if (musicPreviewId === key) {
      stopMusicTabPreview();
      return;
    }
    stopReelPlayback();
    stopMusicTabPreview();
    setMusicPreviewId(key);
    try {
      const url = URL.createObjectURL(track.blob);
      const audio = new Audio(url);
      audio.volume = 0.65;
      musicPreviewRef.current = audio;
      audio.onended = () => stopMusicTabPreview();
      await audio.play();
    } catch {
      stopMusicTabPreview();
      notify("Impossible de lire ce fichier audio.");
    }
  };

  const handleUploadMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const durationSec = await probeAudioDuration(file);
      const track: StockMusic = {
        id: `mus_${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, "").slice(0, 36) || "Ma musique",
        mimeType: file.type || "audio/mpeg",
        blob: file,
        createdAt: Date.now(),
        durationSec,
      };
      await saveStockMusic(track);
      setStockMusic((prev) => [track, ...prev]);
      updateDesign((p) => ({ ...p, customMusicId: track.id }));
      notify(`Musique « ${track.name} » prête ✓`);
    } catch {
      notify("Impossible d'importer ce fichier audio.");
    }
  };

  // Occasions 2027 (with live upcoming market at top)
  const occasionsList = useMemo<CreatorOccasion2027[]>(() => {
    const list: CreatorOccasion2027[] = [];
    if (marchesAVenir.length > 0) {
      const m = marchesAVenir[0];
      const dStr = formatDateFr(m.date);
      list.push({
        id: "prochain_marche",
        name: `Prochain marché · ${m.lieu || "Stand"} (${dStr})`,
        dateHint: dStr,
        month: 0,
        templateId: "marche_drop",
        palette: "jaune",
        fontStyle: "editorial",
        kicker: `RENDEZ-VOUS · ${dStr.toUpperCase()}`,
        title: `Retrouvez-moi à ${m.lieu || "mon stand"}`,
        subtitle: `${m.horaires ? m.horaires + " · " : ""}Créations brodées main & idées personnalisées.`,
        badge: "Mon stand",
        cta: "nathpointbrod.fr",
        musicMood: "atelier",
        caption: `Rendez-vous au marché de ${m.lieu || "ce week-end"} le ${dStr} ! 🧵☀️\nVenez découvrir mes dernières créations brodées main.\n👉 nathpointbrod.fr\n\n#NathPointBrod #MarcheArtisanal #FaitMain #BroderiePersonnalisee`,
      });
    }
    return [...list, ...OCCASIONS_2027];
  }, [marchesAVenir]);

  const applyOccasionById = (occId: string) => {
    const occ = occasionsList.find((o) => o.id === occId);
    if (!occ) return;
    updateDesign((prev) => ({
      ...prev,
      templateId: occ.templateId,
      palette: occ.palette,
      fontStyle: occ.fontStyle,
      kicker: occ.kicker,
      title: occ.title,
      subtitle: occ.subtitle,
      badge: occ.badge,
      cta: occ.cta,
      musicMood: occ.musicMood,
      customMusicId: null,
      caption: occ.caption,
      textOffsetX: 0,
      textOffsetY: 0,
    }));
    notify(`Modèle « ${occ.name} » chargé ✓`);
  };

  // 100% Free Neural AI Photo Background Removal & Scene Replacement
  const applyFreePhotoBackground = async (
    scene: PhotoBgSceneId,
    custom?: PhotoBgCustomOptions,
    slotOverride?: number,
    onProgressExtra?: (pct: number, label: string) => void
  ) => {
    const targetSlot =
      typeof slotOverride === "number"
        ? slotOverride
        : design.photos[activeSlot]
        ? activeSlot
        : design.photos.findIndex(Boolean);

    if (targetSlot < 0 || !design.photos[targetSlot]) {
      notify("Placez d'abord une photo dans un emplacement pour changer son fond ☺");
      return false;
    }
    if (bgProgress) return false;

    const currentPhoto = design.photos[targetSlot]!;
    const sourcePhoto = originalSlotPhotosRef.current[targetSlot] || currentPhoto;
    if (!originalSlotPhotosRef.current[targetSlot]) {
      originalSlotPhotosRef.current[targetSlot] = currentPhoto;
    }

    setBgProgress({ pct: 5, label: "Préparation du détourage IA gratuit…" });
    onProgressExtra?.(5, "Préparation du détourage IA gratuit…");
    try {
      const retouchedUrl = await replacePhotoBackgroundFree(
        sourcePhoto,
        scene,
        custom,
        (pct, label) => {
          setBgProgress({ pct, label });
          onProgressExtra?.(pct, label);
        }
      );

      updateDesign((prev) => {
        const next = [...prev.photos];
        next[targetSlot] = retouchedUrl;
        return { ...prev, photos: next };
      });

      const saved: StockPhoto = {
        id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Retouche ${PHOTO_BG_SCENES.find((s) => s.id === scene)?.shortLabel || "fond"}`,
        dataUrl: retouchedUrl,
        createdAt: Date.now(),
        width: 1080,
        height: 1080,
      };
      await saveStockPhoto(saved);
      setStockPhotos((prev) => [saved, ...prev]);

      const labelMeta = PHOTO_BG_SCENES.find((s) => s.id === scene)?.label || "nouveau décor";
      notify(`Fond de la photo remplacé (${labelMeta}) ✓`);
      return true;
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "Impossible de modifier le fond de cette photo.");
      return false;
    } finally {
      setBgProgress(null);
    }
  };

  const restoreOriginalSlotPhoto = (slotIdx: number) => {
    const orig = originalSlotPhotosRef.current[slotIdx];
    if (!orig) return;
    updateDesign((prev) => {
      const next = [...prev.photos];
      next[slotIdx] = orig;
      return { ...prev, photos: next };
    });
    notify("Photo d'origine restaurée ✓");
  };

  const captureLiveCanvasDataUrl = (): string | null => {
    try {
      if (!canvasRef.current) return null;
      return canvasRef.current.toDataURL("image/jpeg", 0.78);
    } catch {
      return null;
    }
  };

  const buildLiveSnapshot = (): LiveStudioSnapshot => {
    const rawPhotoUrls =
      mode === "reel"
        ? clips.filter((c) => c.thumbUrl).slice(0, 2).map((c) => c.thumbUrl)
        : design.photos.filter((p): p is string => Boolean(p)).slice(0, 2);
    const hasPhoto = rawPhotoUrls.length > 0;
    return {
      mode,
      hasPhoto,
      canvasScreenshotDataUrl: captureLiveCanvasDataUrl(),
      rawPhotoUrls,
      designSummary: {
        mode,
        format: design.format,
        templateId: design.templateId,
        palette: design.palette,
        fontStyle: design.fontStyle,
        align: design.align,
        kicker: design.kicker,
        title: design.title,
        subtitle: design.subtitle,
        badge: design.badge,
        cta: design.cta,
        showLogo: design.showLogo,
        brandText: design.brandText ?? "Nath Point Brod",
        hideCardBg: Boolean(design.hideCardBg),
        textColor: design.textColor || "auto",
        textScale: design.textScale,
        filterId: design.filterId,
        hasPhoto,
        accessoriesCount: design.accessories?.length || 0,
        accessoriesTexts: (design.accessories || [])
          .map((a) => a.customText?.trim())
          .filter((x): x is string => Boolean(x)),
      },
    };
  };

  const applyAiPatchToDesign = (rawPatch?: LiveStudioPatch | null) => {
    if (!rawPatch || Object.keys(rawPatch).length === 0) return;
    const { clearPhoto, clearAccessories, textScaleDelta, ...rest } = rawPatch;
    updateDesign((prev) => {
      const next: CreatorDesignState = { ...prev, ...rest };
      if (typeof rest.textScale === "number") {
        next.textScale = clampTextScale(rest.textScale);
      } else if (typeof textScaleDelta === "number") {
        next.textScale = clampTextScale(prev.textScale + textScaleDelta);
      }
      if (clearPhoto) {
        const nextPhotos = [...prev.photos];
        nextPhotos[activeSlot] = null;
        next.photos = nextPhotos;
        delete originalSlotPhotosRef.current[activeSlot];
      }
      if (clearAccessories) {
        next.accessories = [];
      }
      return next;
    });
    if (clearAccessories) setSelectedAccessoryId(null);
  };

  // Keep fresh refs so the live bridge controller never captures stale React state
  const liveBridgeHandlersRef = useRef({
    getSnapshot: buildLiveSnapshot,
    applyLiveEdit: async (
      patch?: LiveStudioPatch | null,
      photoEdit?: LiveStudioPhotoEdit | null,
      onProgress?: (pct: number, label: string) => void
    ) => {
      applyAiPatchToDesign(patch);
      let appliedBg = false;
      if (photoEdit && mode === "photo") {
        appliedBg = await applyFreePhotoBackground(
          photoEdit.scene || "studio_blanc",
          buildPhotoCustomOpts(photoEdit),
          undefined,
          onProgress
        );
      }
      await new Promise((r) => setTimeout(r, 120));
      return { updatedScreenshot: captureLiveCanvasDataUrl(), appliedBg };
    },
  });
  liveBridgeHandlersRef.current = {
    getSnapshot: buildLiveSnapshot,
    applyLiveEdit: async (
      patch?: LiveStudioPatch | null,
      photoEdit?: LiveStudioPhotoEdit | null,
      onProgress?: (pct: number, label: string) => void
    ) => {
      applyAiPatchToDesign(patch);
      let appliedBg = false;
      if (photoEdit && mode === "photo") {
        appliedBg = await applyFreePhotoBackground(
          photoEdit.scene || "studio_blanc",
          buildPhotoCustomOpts(photoEdit),
          undefined,
          onProgress
        );
      }
      await new Promise((r) => setTimeout(r, 120));
      return { updatedScreenshot: captureLiveCanvasDataUrl(), appliedBg };
    },
  };

  useEffect(() => {
    if (studioView !== "editor") {
      registerLiveStudioController(null);
      return;
    }
    registerLiveStudioController({
      getSnapshot: () => liveBridgeHandlersRef.current.getSnapshot(),
      applyLiveEdit: (patch, photoEdit, onProgress) =>
        liveBridgeHandlersRef.current.applyLiveEdit(patch, photoEdit, onProgress),
    });
    return () => registerLiveStudioController(null);
  }, [studioView]);

  // Free AI Assistant (gemini-helium + live screen snapshot + free neural photo background engine)
  const runAiAssist = async (promptOverride?: string) => {
    const finalPrompt = (promptOverride ?? aiPrompt).trim();
    if (!finalPrompt || aiLoading) return;
    setAiLoading(true);
    try {
      const snap = buildLiveSnapshot();

      let screenSnapshot: { base64: string; mimeType: string } | undefined;
      if (snap.canvasScreenshotDataUrl) {
        try {
          screenSnapshot = await makeAiThumbnailBase64(snap.canvasScreenshotDataUrl, 520);
        } catch {
          // ignore
        }
      }

      const thumbs: Array<{ base64: string; mimeType: string }> = [];
      for (const src of snap.rawPhotoUrls.slice(0, 1)) {
        try {
          thumbs.push(await makeAiThumbnailBase64(src, 480));
        } catch {
          // skip
        }
      }

      let data: Record<string, any> | null = null;
      try {
        const resp = await fetchAiWithRetry(
          "/api/creator-ai",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: finalPrompt,
              currentDesign: snap.designSummary,
              screenSnapshot,
              images: thumbs,
              marches: marchesAVenir.slice(0, 2),
            }),
          },
          18000
        );
        const parsed = await resp.json().catch(() => null);
        if (resp.ok && parsed) data = parsed;
      } catch {
        data = null;
      }

      // 100% Free Always-Connected local fallback if server is busy/offline/quota-limited
      if (!data) {
        data = runFreeLocalLiveStudioEdit(finalPrompt, snap.designSummary);
      }

      if (data.patch && Object.keys(data.patch).length > 0) {
        applyAiPatchToDesign(data.patch as LiveStudioPatch);
      }

      // If the AI detected a real photo background removal/replacement request -> run the FREE neural cutout & scene compositor!
      if (data.photoEdit && mode === "photo") {
        const sceneId = (data.photoEdit.scene || "studio_blanc") as PhotoBgSceneId;
        const customOpts: PhotoBgCustomOptions | undefined =
          sceneId === "custom"
            ? {
                topColor: data.photoEdit.customTopColor,
                bottomColor: data.photoEdit.customBottomColor,
                sparkles: Boolean(data.photoEdit.sparkles),
              }
            : undefined;
        setAiReply(
          data.reply || "Je découpe votre création et je remplace le fond de la photo…"
        );
        await applyFreePhotoBackground(sceneId, customOpts);
      } else {
        setAiReply(data.reply || "C'est modifié directement sur votre publication ✓");
        notify("Modification IA appliquée ✓");
      }

      setAiIdeas(Array.isArray(data.ideas) ? data.ideas : []);
      if (!promptOverride) setAiPrompt("");
    } catch {
      const localRes = runFreeLocalLiveStudioEdit(finalPrompt, buildLiveSnapshot().designSummary);
      if (localRes.patch && Object.keys(localRes.patch).length > 0) {
        applyAiPatchToDesign(localRes.patch as LiveStudioPatch);
      }
      setAiReply(localRes.reply);
    } finally {
      setAiLoading(false);
    }
  };

  // Download still PNG directly (handy when animations are active too)
  const handleDownloadStillPng = async () => {
    setExporting(true);
    setExportProgress(null);
    try {
      const dataUrl = await exportCreatorPng(design);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `nath-point-brod-${design.format}.png`;
      a.click();
      notify("Image HD téléchargée ✓");
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "Impossible d'exporter l'image.");
    } finally {
      setExporting(false);
    }
  };

  // Single Unified Primary Action: HD Image, Animated Photo Video, OR Multi-Clip Reel Video!
  const handlePrimaryDownload = async () => {
    stopReelPlayback();
    stopMusicTabPreview();
    setIsPlayingPhotoAnim(false);
    setExporting(true);
    setExportProgress(null);

    try {
      if (mode === "photo" && !hasPhotoAnimation) {
        const dataUrl = await exportCreatorPng(design);
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `nath-point-brod-${design.format}.png`;
        a.click();
        notify("Image HD téléchargée ✓");
      } else if (mode === "photo" && hasPhotoAnimation) {
        setExportProgress(4);
        if (exportedVideo?.url) {
          URL.revokeObjectURL(exportedVideo.url);
          setExportedVideo(null);
        }
        const customTrack = design.customMusicId
          ? stockMusic.find((m) => m.id === design.customMusicId) || null
          : null;
        const result = await exportCreatorVideoWithMusic(
          design,
          customTrack ? { name: customTrack.name, blob: customTrack.blob } : null,
          (pct) => setExportProgress(pct)
        );
        setExportedVideo(result);
        const a = document.createElement("a");
        a.href = result.url;
        a.download = `nath-point-brod-anime.${result.ext}`;
        a.click();
        notify(`Photo animée téléchargée (${result.trackLabel}) ✓`);
      } else {
        if (clips.length === 0) {
          notify("Ajoutez au moins une photo ou vidéo dans Médias.");
          return;
        }
        setExportProgress(3);
        if (exportedVideo?.url) {
          URL.revokeObjectURL(exportedVideo.url);
          setExportedVideo(null);
        }
        const customTrack = design.customMusicId
          ? stockMusic.find((m) => m.id === design.customMusicId) || null
          : null;
        const result = await exportReelMontageVideo(
          clips,
          reelConfig,
          customTrack ? { name: customTrack.name, blob: customTrack.blob } : null,
          (pct) => setExportProgress(pct)
        );
        setExportedVideo(result);
        const a = document.createElement("a");
        a.href = result.url;
        a.download = `nath-point-brod-reel.${result.ext}`;
        a.click();
        notify(`Vidéo téléchargée avec : ${result.trackLabel} ✓`);
      }
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "Impossible d'exporter.");
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  };

  const handleCopyCaption = async () => {
    if (!design.caption.trim()) return;
    try {
      await navigator.clipboard.writeText(design.caption);
      setCopiedCaption(true);
      notify("Légende copiée ✓");
      setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      notify("Sélectionnez le texte pour copier.");
    }
  };

  const selectedClip = clips.find((c) => c.id === selectedClipId) || null;
  const selectedClipIndex = clips.findIndex((c) => c.id === selectedClipId);
  const selectedAccessory =
    (design.accessories || []).find((a) => a.id === selectedAccessoryId) || null;
  const slotCount = getTemplateSlotCount(design.templateId);

  const boutiqueWithPhotos = useMemo(
    () => articles.filter((a) => a.photo || a.photos?.[0]).slice(0, 16),
    [articles]
  );

  const activeCustomTrack = design.customMusicId
    ? stockMusic.find((m) => m.id === design.customMusicId) || null
    : null;
  const currentMusicLabel = activeCustomTrack
    ? activeCustomTrack.name
    : MUSIC_MOOD_LABELS[design.musicMood] || "Sans musique";

  const dims = getFormatDims(design.format);
  // Exact proportional stage size: prevents CSS stretching/distortion AND fits phone screens cleanly!
  const isPhone = winWidth < 640;
  const maxStageW = isPhone ? Math.max(196, Math.min(268, winWidth - 52)) : 328;
  const maxStageH = isPhone ? 255 : 435;
  const stageScale = Math.min(maxStageW / dims.w, maxStageH / dims.h);
  const stageW = Math.round(dims.w * stageScale);
  const stageH = Math.round(dims.h * stageScale);

  if (studioView === "home") {
    return (
      <div className="w-full max-w-full font-[Poppins,sans-serif] text-[#2D2527] space-y-4">
        <div className="bg-[#FFFDF8] border border-[#EFE7DF] rounded-2xl p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-[17px] font-bold text-[#2D2527]">
              Que souhaitez-vous faire ?
            </h2>
            <p className="text-xs text-[#6B5E62] mt-0.5">
              Commencez une publication vierge (vous placez vos photos vous-même) ou reprenez votre travail enregistré.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => startNewPublication("photo", true)}
              className="min-h-[60px] p-3.5 rounded-2xl bg-white border-2 border-[#2D2527] text-[#2D2527] flex items-center gap-3 text-left hover:bg-[#FAF6F1] active:scale-[0.99] transition cursor-pointer shadow-xs"
            >
              <span className="w-10 h-10 rounded-xl bg-[#F5EFE9] text-[#2D2527] flex items-center justify-center shrink-0">
                <Square size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">Page blanche (zéro)</span>
                <span className="block text-[11px] text-[#6B5E62]">Écran blanc sans texte imposé</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => startNewPublication("photo", false)}
              className="min-h-[60px] p-3.5 rounded-2xl bg-[#2D2527] text-[#FFFDF8] flex items-center gap-3 text-left hover:bg-[#413639] active:scale-[0.99] transition cursor-pointer shadow-xs"
            >
              <span className="w-10 h-10 rounded-xl bg-[#FDF3C7] text-[#2D2527] flex items-center justify-center shrink-0">
                <Plus size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">Nouvelle publication photo</span>
                <span className="block text-[11px] text-[#E6DCE0]">Modèle guidé tout modifiable</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => startNewPublication("reel", false)}
              className="min-h-[60px] p-3.5 rounded-2xl bg-[#FFEFF4] border border-[#F3D2DF] text-[#2D2527] flex items-center gap-3 text-left hover:bg-[#FDE4ED] active:scale-[0.99] transition cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-white text-[#2D2527] flex items-center justify-center shrink-0 shadow-xs">
                <Film size={19} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">Nouvelle vidéo / Reel</span>
                <span className="block text-[11px] text-[#6B5E62]">Montage simple photos + vidéos</span>
              </span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#EFE7DF] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#2D2527] flex items-center gap-2">
              <FolderOpen size={16} className="text-[#C95C7E]" />
              <span>Mes publications enregistrées ({drafts.length})</span>
            </h3>
          </div>

          {!draftsLoaded ? (
            <div className="py-6 text-center text-xs text-[#7A6D71]">Chargement…</div>
          ) : drafts.length === 0 ? (
            <div className="py-6 px-4 text-center rounded-xl border border-dashed border-[#E6DBD1] bg-[#FAF6F1] text-xs text-[#6B5E62] leading-relaxed">
              Aucune publication enregistrée pour le moment.<br />
              Dès que vous créez une publication, elle s&apos;enregistre automatiquement ici pour la reprendre quand vous voulez.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-[#EFE7DF] bg-[#FFFDF8] p-2.5 flex items-center gap-3 hover:border-[#D9C9BC] transition"
                >
                  <button
                    type="button"
                    onClick={() => openSavedDraft(d)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-14 h-16 rounded-lg bg-[#F5EFE9] border border-[#EAE0D6] overflow-hidden shrink-0 flex items-center justify-center">
                      {d.thumbnailDataUrl ? (
                        <img
                          src={d.thumbnailDataUrl}
                          alt={d.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon size={18} className="text-[#9E9095]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#2D2527] truncate">{d.title}</div>
                      <div className="text-[11px] text-[#7A6D71] flex items-center gap-1 mt-0.5">
                        <Clock size={11} />
                        <span>
                          {new Date(d.updatedAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-[#FDF3C7] text-[#2D2527] text-[10px] font-semibold">
                        {d.mode === "reel" ? "Vidéo / Reel" : "Post Photo"}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDraft(d.id)}
                    className="w-9 h-9 rounded-lg bg-[#F6EFE9] text-[#7A6D71] hover:bg-[#FFE6EE] hover:text-[#9E2448] flex items-center justify-center shrink-0 cursor-pointer"
                    title="Supprimer cette publication"
                    aria-label="Supprimer cette publication"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full font-[Poppins,sans-serif] text-[#2D2527]">
      {/* ==================== SAVED DRAFTS BACK BAR ==================== */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2">
        <button
          type="button"
          onClick={returnToDraftsHome}
          className="min-h-[36px] px-3 rounded-xl bg-[#F5EFE9] text-[#2D2527] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#EDE4DC] cursor-pointer"
        >
          <ChevronLeft size={15} />
          <span>Mes publications</span>
        </button>
        <span className="text-[11px] font-semibold text-[#6E6165] inline-flex items-center gap-1">
          {saveState === "saving" ? (
            <>
              <Loader2 size={12} className="animate-spin" />
              <span>Enregistrement…</span>
            </>
          ) : saveState === "saved" ? (
            <>
              <Check size={12} className="text-[#2E7D5B]" />
              <span>Enregistré</span>
            </>
          ) : (
            <span>Sauvegarde auto</span>
          )}
        </span>
      </div>

      {/* ==================== SINGLE COMPACT TOP BAR ==================== */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 pb-3 mb-3 border-b border-[#EFE7DF]">
        {/* Mode Switch: Post Photo vs Vidéo / Reel */}
        <div className="grid grid-cols-2 sm:inline-flex bg-[#F5EFE9] p-1 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => switchMode("photo")}
            className={`min-h-[42px] sm:min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "photo" ? "bg-[#2D2527] text-[#FFFDF8] shadow-xs" : "text-[#6A5D61]"
            }`}
          >
            <ImageIcon size={14} />
            <span>Post Photo</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode("reel")}
            className={`min-h-[42px] sm:min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "reel" ? "bg-[#2D2527] text-[#FFFDF8] shadow-xs" : "text-[#6A5D61]"
            }`}
          >
            <Film size={14} />
            <span>Vidéo / Reel</span>
          </button>
        </div>

        {/* Compact Format Picker + Actions Row */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto sm:flex-1">
          <div className="flex items-center gap-1">
            {(["portrait", "story", "carre"] as CreatorFormat[]).map((fId) => {
              const f = CREATOR_FORMATS.find((x) => x.id === fId)!;
              const on = design.format === fId;
              return (
                <button
                  key={fId}
                  type="button"
                  onClick={() => updateDesign((p) => ({ ...p, format: fId }))}
                  className={`min-h-[38px] sm:min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    on
                      ? "bg-[#FDF3C7] border-[#E6C768] text-[#2D2527]"
                      : "bg-white border-[#EAE2DA] text-[#6B5E62] hover:border-[#D4C8BD]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Undo + ONE Clear Primary Download Button */}
          <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={undo}
              disabled={history.length === 0}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#E7DED5] text-[#5E5257] flex items-center justify-center disabled:opacity-35 cursor-pointer hover:bg-[#FAF5EF]"
              title="Annuler"
              aria-label="Annuler la dernière modification"
            >
              <Undo2 size={15} />
            </button>
            {mode === "photo" && hasPhotoAnimation && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadStillPng}
                className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-white border border-[#E7DED5] text-[#2D2527] text-xs font-bold hover:bg-[#FAF5EF] disabled:opacity-45 transition cursor-pointer whitespace-nowrap"
                title="Enregistrer en image fixe PNG"
              >
                PNG
              </button>
            )}
            <button
              type="button"
              disabled={exporting}
              onClick={handlePrimaryDownload}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-[#2D2527] text-[#FFFDF8] text-xs font-bold flex items-center gap-1.5 shadow-xs hover:bg-[#413639] disabled:opacity-55 transition cursor-pointer whitespace-nowrap"
            >
              {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              <span>
                {exporting
                  ? exportProgress !== null
                    ? `${exportProgress}%…`
                    : "Export…"
                  : mode === "reel"
                  ? isPhone
                    ? "Vidéo"
                    : "Télécharger la vidéo"
                  : hasPhotoAnimation
                  ? isPhone
                    ? "Animé"
                    : "Télécharger animé"
                  : isPhone
                  ? "Enregistrer"
                  : "Télécharger l'image"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== SINGLE-SCREEN 2-COLUMN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-start">
        {/* ---------------- LEFT COLUMN : LIVE PREVIEW (+ SIMPLE TIMELINE IN REEL) ---------------- */}
        <div className="flex flex-col gap-2.5">
          <div className="bg-[#F6F1EB] rounded-2xl p-3 flex flex-col items-center justify-center border border-[#EAE1D8]">
            <div
              className="relative rounded-xl shadow-[0_14px_34px_rgba(45,37,39,0.12)] bg-[#FFFFFF] shrink-0"
              style={{
                width: `${stageW}px`,
                height: `${stageH}px`,
              }}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={onStagePointerDown}
                onPointerMove={onStagePointerMove}
                onPointerUp={onStagePointerUp}
                onPointerCancel={onStagePointerUp}
                className={`w-full h-full block rounded-xl touch-none ${
                  mode === "photo" ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                }`}
              />

              {/* Direct Canva-style clickable zones + instant ✕ delete buttons RIGHT ON THE PHOTO */}
              {mode === "photo" && (() => {
                const zones = getCanvasInteractiveZones(design);
                return (
                  <>
                    {/* 1. Signature en haut (Nath Point Brod) */}
                    {zones.brand && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAccessoryId(null);
                          setSelectedElement("brand");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            setSelectedAccessoryId(null);
                            setSelectedElement("brand");
                          }
                        }}
                        title="Cliquer pour modifier ou supprimer la signature"
                        style={{
                          left: `${zones.brand.left}%`,
                          top: `${zones.brand.top}%`,
                          width: `${zones.brand.width}%`,
                          height: `${zones.brand.height}%`,
                        }}
                        className={`absolute rounded-lg cursor-pointer transition group ${
                          selectedElement === "brand"
                            ? "ring-2 ring-[#6D071A] bg-[#6D071A]/10"
                            : "hover:ring-2 hover:ring-[#6D071A]/70 hover:bg-white/10"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDesign((p) => ({ ...p, showLogo: false, brandText: "" }));
                            setSelectedElement(null);
                          }}
                          title="Supprimer cette signature"
                          aria-label="Supprimer la signature"
                          className={`absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-[#6D071A] text-white shadow-md flex items-center justify-center cursor-pointer transition ${
                            selectedElement === "brand"
                              ? "opacity-100 scale-100"
                              : "opacity-85 sm:opacity-0 sm:group-hover:opacity-100"
                          }`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    )}

                    {/* 2. Étiquette / Prix (Pièce unique) */}
                    {zones.badge && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAccessoryId(null);
                          setSelectedElement("badge");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            setSelectedAccessoryId(null);
                            setSelectedElement("badge");
                          }
                        }}
                        title="Cliquer pour modifier ou supprimer l'étiquette"
                        style={{
                          left: `${zones.badge.left}%`,
                          top: `${zones.badge.top}%`,
                          width: `${zones.badge.width}%`,
                          height: `${zones.badge.height}%`,
                        }}
                        className={`absolute rounded-full cursor-pointer transition group ${
                          selectedElement === "badge"
                            ? "ring-2 ring-[#6D071A] bg-[#6D071A]/10"
                            : "hover:ring-2 hover:ring-[#6D071A]/70"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDesign((p) => ({ ...p, badge: "" }));
                            setSelectedElement(null);
                          }}
                          title="Supprimer l'étiquette"
                          aria-label="Supprimer l'étiquette"
                          className={`absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-[#6D071A] text-white shadow-md flex items-center justify-center cursor-pointer transition ${
                            selectedElement === "badge"
                              ? "opacity-100 scale-100"
                              : "opacity-85 sm:opacity-0 sm:group-hover:opacity-100"
                          }`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    )}

                    {/* 3. Encadré / Bloc texte du bas (Nouveauté, Titre, Sous-titre, Site) */}
                    {zones.textblock && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAccessoryId(null);
                          setSelectedElement("textblock");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            setSelectedAccessoryId(null);
                            setSelectedElement("textblock");
                          }
                        }}
                        title="Cliquer pour modifier ou supprimer l'encadré et ses textes"
                        style={{
                          left: `${zones.textblock.left}%`,
                          top: `${zones.textblock.top}%`,
                          width: `${zones.textblock.width}%`,
                          height: `${zones.textblock.height}%`,
                        }}
                        className={`absolute rounded-2xl cursor-pointer transition group ${
                          selectedElement === "textblock"
                            ? "ring-2 ring-[#6D071A] bg-[#6D071A]/5"
                            : "hover:ring-2 hover:ring-[#6D071A]/70"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDesign((p) => ({
                              ...p,
                              kicker: "",
                              title: "",
                              subtitle: "",
                              cta: "",
                            }));
                            setSelectedElement(null);
                          }}
                          title="Supprimer tout cet encadré et ses textes"
                          aria-label="Supprimer l'encadré"
                          className={`absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-[#6D071A] text-white shadow-md flex items-center justify-center cursor-pointer transition ${
                            selectedElement === "textblock"
                              ? "opacity-100 scale-100"
                              : "opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
                          }`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}

                    {/* 4. Floating ✕ button directly on the selected sticker */}
                    {selectedAccessory && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSelectedAccessory();
                        }}
                        title="Supprimer cet autocollant"
                        aria-label="Supprimer cet autocollant"
                        style={{
                          left: `${Math.min(92, selectedAccessory.x * 100 + 6)}%`,
                          top: `${Math.max(4, selectedAccessory.y * 100 - 8)}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#6D071A] text-white shadow-md flex items-center justify-center cursor-pointer z-20"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Footer strip inside preview container — Direct 1-click actions without tab hunting */}
            {mode === "photo" ? (
              <div className="w-full mt-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[#7A6C70]">
                  <button
                    type="button"
                    onClick={resetToBlankPage}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5DBD1] text-[#6D071A] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#FFF1F5]"
                    title="Tout effacer pour repartir sur un écran blanc à zéro"
                  >
                    <Trash2 size={12} />
                    <span>Page blanche</span>
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasPhotoAnimation && (
                      <button
                        type="button"
                        onClick={() => setIsPlayingPhotoAnim((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2D2527] text-[#FFFDF8] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#413639]"
                      >
                        {isPlayingPhotoAnim ? <Pause size={11} /> : <Play size={11} />}
                        <span>{isPlayingPhotoAnim ? "Pause" : "Animer"}</span>
                      </button>
                    )}
                    {design.photos.some(Boolean) && (
                      <>
                        <button
                          type="button"
                          onClick={removeCurrentPhoto}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFF1F5] border border-[#F3D2DF] text-[#6D071A] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#FFE3EC]"
                          title="Supprimer uniquement la photo"
                        >
                          <X size={12} />
                          <span>Retirer photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab("medias")}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FDF3C7] border border-[#E6C768] text-[#2D2527] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#F9E9A6]"
                          title="Retirer ou changer le fond de la photo gratuitement"
                        >
                          <Scissors size={12} />
                          <span>Fond IA</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEraserOpen(true)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5DBD1] text-[#2D2527] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#FFF8FA]"
                        >
                          <Eraser size={12} />
                          <span>Gommer</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* INSTANT DIRECT EDITOR BAR RIGHT BELOW THE PHOTO (NO SEARCHING IN TABS!) */}
                <div className="w-full rounded-xl bg-white border border-[#E8DFD6] p-2.5 space-y-2">
                  {/* 1-tap selector for every element currently on the image */}
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="text-[#7A6C70] font-semibold mr-0.5">Sur l&apos;image :</span>
                    {design.showLogo && (design.brandText ?? "Nath Point Brod").trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAccessoryId(null);
                          setSelectedElement(selectedElement === "brand" ? null : "brand");
                        }}
                        className={`px-2 py-1 rounded-lg font-bold cursor-pointer transition ${
                          selectedElement === "brand"
                            ? "bg-[#6D071A] text-white"
                            : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                        }`}
                      >
                        Signature
                      </button>
                    )}
                    {design.badge.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAccessoryId(null);
                          setSelectedElement(selectedElement === "badge" ? null : "badge");
                        }}
                        className={`px-2 py-1 rounded-lg font-bold cursor-pointer transition ${
                          selectedElement === "badge"
                            ? "bg-[#6D071A] text-white"
                            : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                        }`}
                      >
                        Étiquette ({design.badge.trim().slice(0, 14)})
                      </button>
                    )}
                    {(design.kicker.trim() ||
                      design.title.trim() ||
                      design.subtitle.trim() ||
                      design.cta.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAccessoryId(null);
                          setSelectedElement(selectedElement === "textblock" ? null : "textblock");
                        }}
                        className={`px-2 py-1 rounded-lg font-bold cursor-pointer transition ${
                          selectedElement === "textblock"
                            ? "bg-[#6D071A] text-white"
                            : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                        }`}
                      >
                        Encadré &amp; textes
                      </button>
                    )}
                    {design.photos.some(Boolean) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAccessoryId(null);
                          setSelectedElement(selectedElement === "photo" ? null : "photo");
                        }}
                        className={`px-2 py-1 rounded-lg font-bold cursor-pointer transition ${
                          selectedElement === "photo"
                            ? "bg-[#6D071A] text-white"
                            : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                        }`}
                      >
                        Photo
                      </button>
                    )}
                    {(design.accessories || []).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          setSelectedElement(null);
                          setSelectedAccessoryId(acc.id === selectedAccessoryId ? null : acc.id);
                        }}
                        className={`px-2 py-1 rounded-lg font-bold cursor-pointer transition ${
                          selectedAccessoryId === acc.id
                            ? "bg-[#6D071A] text-white"
                            : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                        }`}
                      >
                        {acc.customText?.trim() ||
                          CREATOR_ACCESSORY_CATALOG.find((x) => x.kind === acc.kind)?.label ||
                          "Déco"}
                      </button>
                    ))}
                    {!design.photos.some(Boolean) &&
                      !(design.showLogo && (design.brandText ?? "").trim()) &&
                      !design.badge.trim() &&
                      !design.kicker.trim() &&
                      !design.title.trim() &&
                      !design.subtitle.trim() &&
                      !design.cta.trim() &&
                      (design.accessories?.length || 0) === 0 && (
                        <span className="text-[#8B7D81] italic">Page blanche prête à créer</span>
                      )}
                  </div>

                  {/* Direct editor for SIGNATURE */}
                  {selectedElement === "brand" && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-[#F3EBE4]">
                      <input
                        type="text"
                        value={design.showLogo ? design.brandText ?? "Nath Point Brod" : ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          updateDesign((p) => ({ ...p, brandText: v, showLogo: v.trim().length > 0 }), false);
                        }}
                        placeholder="Modifier la signature…"
                        className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs font-semibold text-[#2D2527] focus:outline-none focus:border-[#6D071A]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateDesign((p) => ({ ...p, showLogo: false, brandText: "" }));
                          setSelectedElement(null);
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#6D071A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  )}

                  {/* Direct editor for ÉTIQUETTE / PRIX */}
                  {selectedElement === "badge" && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-[#F3EBE4]">
                      <input
                        type="text"
                        value={design.badge}
                        onChange={(e) => updateDesign((p) => ({ ...p, badge: e.target.value }), false)}
                        placeholder="Modifier l'étiquette ou le prix…"
                        className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs font-semibold text-[#2D2527] focus:outline-none focus:border-[#6D071A]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateDesign((p) => ({ ...p, badge: "" }));
                          setSelectedElement(null);
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#6D071A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  )}

                  {/* Direct editor for ENCADRÉ & ALL 4 TEXTS */}
                  {selectedElement === "textblock" && (
                    <div className="space-y-1.5 pt-1.5 border-t border-[#F3EBE4]">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-bold text-[#2D2527]">
                          Modifier ou supprimer le texte :
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateDesign((p) => ({ ...p, hideCardBg: !p.hideCardBg }))
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                              design.hideCardBg
                                ? "bg-[#2D2527] text-[#FFFDF8]"
                                : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                            }`}
                          >
                            {design.hideCardBg ? "✓ Sans fond (direct)" : "Sans fond (sur photo)"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDesign((p) => ({
                                ...p,
                                kicker: "",
                                title: "",
                                subtitle: "",
                                cta: "",
                              }));
                              setSelectedElement(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-[#6D071A] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={11} />
                            <span>Tout supprimer</span>
                          </button>
                        </div>
                      </div>

                      {/* Couleur & Taille d'écriture rapide */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-[#6B5E62]">Couleur :</span>
                          {CREATOR_TEXT_COLORS.map((col) => {
                            const activeCol = (design.textColor || "auto") === col.id;
                            return (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => updateDesign((p) => ({ ...p, textColor: col.id }))}
                                title={col.name}
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition ${
                                  activeCol ? "border-[#6D071A] scale-110" : "border-black/20"
                                }`}
                                style={{ background: col.swatch }}
                              >
                                {activeCol && (
                                  <Check
                                    size={11}
                                    color={col.dark ? "#FFFDF8" : "#2D2527"}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-bold text-[#6B5E62]">Taille :</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDesign((p) => ({
                                ...p,
                                textScale: clampTextScale(p.textScale - 0.1),
                              }))
                            }
                            title="Réduire la taille de l'écriture"
                            className="h-7 px-2 rounded-lg bg-[#F5EFE9] text-[#2D2527] text-[11px] font-bold hover:bg-[#EAE0D6] cursor-pointer"
                          >
                            A-
                          </button>
                          <span className="text-[10px] font-bold text-[#2D2527] tabular-nums min-w-[34px] text-center">
                            {Math.round(design.textScale * 100)}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDesign((p) => ({
                                ...p,
                                textScale: clampTextScale(p.textScale + 0.1),
                              }))
                            }
                            title="Augmenter la taille de l'écriture"
                            className="h-7 px-2 rounded-lg bg-[#F5EFE9] text-[#2D2527] text-[11px] font-bold hover:bg-[#EAE0D6] cursor-pointer"
                          >
                            A+
                          </button>
                        </div>
                      </div>

                      {/* Petite phrase (ex: NOUVEAUTÉ · PIÈCE UNIQUE) */}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={design.kicker}
                          onChange={(e) => updateDesign((p) => ({ ...p, kicker: e.target.value }), false)}
                          placeholder="Petite phrase (ex : Nouveauté…)"
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#6D071A]"
                        />
                        {design.kicker.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, kicker: "" }))}
                            title="Supprimer cette petite phrase"
                            className="w-8 h-8 rounded-lg bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Titre */}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={design.title}
                          onChange={(e) => updateDesign((p) => ({ ...p, title: e.target.value }), false)}
                          placeholder="Titre principal…"
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs font-semibold focus:outline-none focus:border-[#6D071A]"
                        />
                        {design.title.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, title: "" }))}
                            title="Supprimer le titre"
                            className="w-8 h-8 rounded-lg bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Sous-titre */}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={design.subtitle}
                          onChange={(e) => updateDesign((p) => ({ ...p, subtitle: e.target.value }), false)}
                          placeholder="Sous-titre…"
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#6D071A]"
                        />
                        {design.subtitle.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, subtitle: "" }))}
                            title="Supprimer le sous-titre"
                            className="w-8 h-8 rounded-lg bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Bouton / Site (ex: nathpointbrod.fr) */}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={design.cta}
                          onChange={(e) => updateDesign((p) => ({ ...p, cta: e.target.value }), false)}
                          placeholder="Bouton / site en bas (ex : nathpointbrod.fr)"
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#6D071A]"
                        />
                        {design.cta.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, cta: "" }))}
                            title="Supprimer le bouton / site"
                            className="w-8 h-8 rounded-lg bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Direct editor for PHOTO */}
                  {selectedElement === "photo" && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3EBE4]">
                      <button
                        type="button"
                        onClick={() => setTab("medias")}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#2D2527] text-white text-xs font-bold cursor-pointer"
                      >
                        Changer la photo
                      </button>
                      <button
                        type="button"
                        onClick={removeCurrentPhoto}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#6D071A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Supprimer la photo</span>
                      </button>
                    </div>
                  )}

                  {/* Direct editor for SELECTED STICKER */}
                  {selectedAccessory && (
                    <div className="space-y-1.5 pt-1 border-t border-[#F3EBE4]">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-bold text-[#2D2527]">
                          Autocollant (glissez-le sur la photo)
                        </span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedAccessory({
                                scale: Math.max(0.55, +(selectedAccessory.scale - 0.15).toFixed(2)),
                              })
                            }
                            title="Réduire la taille"
                            className="px-2 py-1 rounded-lg bg-[#F5EFE9] text-[#2D2527] text-[10px] font-bold hover:bg-[#EAE0D6] cursor-pointer"
                          >
                            A-
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedAccessory({
                                scale: Math.min(2.2, +(selectedAccessory.scale + 0.15).toFixed(2)),
                              })
                            }
                            title="Agrandir la taille"
                            className="px-2 py-1 rounded-lg bg-[#F5EFE9] text-[#2D2527] text-[10px] font-bold hover:bg-[#EAE0D6] cursor-pointer"
                          >
                            A+
                          </button>
                          {selectedAccessory.kind === "texte_libre" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedAccessory({ noBg: !selectedAccessory.noBg })
                              }
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                                selectedAccessory.noBg
                                  ? "bg-[#2D2527] text-[#FFFDF8]"
                                  : "bg-[#F5EFE9] text-[#2D2527] hover:bg-[#EAE0D6]"
                              }`}
                            >
                              {selectedAccessory.noBg ? "✓ Sans fond" : "Sans fond"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={removeSelectedAccessory}
                            className="px-2 py-1 rounded-lg bg-[#6D071A] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={11} />
                            <span>Supprimer</span>
                          </button>
                        </div>
                      </div>
                      {ACCESSORY_TEXT_DEFAULTS[selectedAccessory.kind] && (
                        <input
                          type="text"
                          value={
                            selectedAccessory.customText ??
                            ACCESSORY_TEXT_DEFAULTS[selectedAccessory.kind]?.text ??
                            ""
                          }
                          onChange={(e) => updateSelectedAccessory({ customText: e.target.value })}
                          placeholder="Modifier le texte de l'autocollant…"
                          className="w-full min-h-[34px] px-2.5 rounded-lg border border-[#E5DBD1] bg-[#FFFDF8] text-xs font-semibold focus:outline-none focus:border-[#6D071A]"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Live Reel Playback Controls */
              <div className="w-full mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleReelPlayback}
                  className="w-9 h-9 rounded-full bg-[#2D2527] text-[#FFFDF8] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#413639]"
                  aria-label={isPlayingReel ? "Pause" : "Lire l'aperçu"}
                >
                  {isPlayingReel ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, totalReelSec)}
                  step={0.1}
                  value={Math.min(playTime, totalReelSec)}
                  onChange={(e) => {
                    stopReelPlayback();
                    const t = Number(e.target.value);
                    setPlayTime(t);
                    renderStageCanvas(t);
                  }}
                  className="flex-1 accent-[#2D2527]"
                />
                <span className="text-[11px] font-semibold text-[#5E5257] tabular-nums shrink-0">
                  {formatSec(playTime)} / {formatSec(totalReelSec)}
                </span>
              </div>
            )}
          </div>

          {/* Simple Visual Clip Strip (only in Vidéo / Reel mode) */}
          {mode === "reel" && (
            <div className="bg-white rounded-2xl p-2.5 border border-[#EFE7DF]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-[#2D2527]">
                  Montage ({clips.length} plan{clips.length > 1 ? "s" : ""}) · {currentMusicLabel}
                </span>
                <label className="text-[11px] font-bold text-[#2D2527] inline-flex items-center gap-1 cursor-pointer hover:underline">
                  <Plus size={12} />
                  <span>Ajouter</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleMediaImport}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {clips.map((c, idx) => {
                  const sel = c.id === selectedClipId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedClipId(sel ? null : c.id)}
                      className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                        sel ? "border-[#2D2527] ring-2 ring-[#2D2527]/15" : "border-[#EAE0D6]"
                      }`}
                    >
                      {c.thumbUrl ? (
                        <img src={c.thumbUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-[#3A3234] flex items-center justify-center text-white">
                          <Film size={16} />
                        </div>
                      )}
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/70 text-white text-[9px] font-bold">
                        {c.durationSec}s
                      </span>
                      {c.kind === "video" && (
                        <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#2D2527] text-[#FDF3C7] text-[8px] font-bold">
                          VID
                        </span>
                      )}
                      <span className="sr-only">Plan {idx + 1}</span>
                    </button>
                  );
                })}
                <label className="w-14 h-14 rounded-xl border-2 border-dashed border-[#DDD2C8] bg-[#FAF6F1] flex flex-col items-center justify-center text-[#5E5257] shrink-0 cursor-pointer hover:bg-[#FFF8FA] hover:text-[#2D2527]">
                  <Plus size={16} />
                  <span className="text-[9px] font-bold">Média</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleMediaImport}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Simple inline editor when a clip is tapped */}
              {selectedClip && (
                <div className="mt-2 pt-2 border-t border-[#F3EBE4] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      {[2, 3, 4, 5].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateSelectedClip({ durationSec: sec })}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            Math.round(selectedClip.durationSec) === sec
                              ? "bg-[#2D2527] text-[#FFFDF8]"
                              : "bg-[#F5EFE9] text-[#5E5257]"
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={selectedClipIndex <= 0}
                        onClick={() => moveClip(selectedClipIndex, -1)}
                        className="w-7 h-7 rounded-lg bg-[#F5EFE9] text-[#5E5257] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                        title="Déplacer à gauche"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={selectedClipIndex >= clips.length - 1}
                        onClick={() => moveClip(selectedClipIndex, 1)}
                        className="w-7 h-7 rounded-lg bg-[#F5EFE9] text-[#5E5257] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                        title="Déplacer à droite"
                      >
                        <ChevronRight size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeClip(selectedClip.id)}
                        className="w-7 h-7 rounded-lg bg-[#FFEFF4] text-[#9E324B] flex items-center justify-center cursor-pointer"
                        title="Retirer ce plan"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={selectedClip.caption}
                    onChange={(e) => updateSelectedClip({ caption: e.target.value })}
                    placeholder="Petit texte affiché sur ce plan (optionnel)…"
                    className="w-full h-9 px-3 rounded-lg border border-[#E6DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Compact exported video replay bar */}
          {exportedVideo && (
            <div className="bg-[#FFF9E8] border border-[#EED99C] rounded-2xl p-2.5 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#2D2527] truncate">
                Vidéo prête ({exportedVideo.durationSec}s)
              </div>
              <a
                href={exportedVideo.url}
                download={`nath-point-brod-${mode === "reel" ? "reel" : "anime"}.${exportedVideo.ext}`}
                className="px-3 py-1.5 rounded-lg bg-[#2D2527] text-[#FFFDF8] text-xs font-bold inline-flex items-center gap-1 no-underline shrink-0"
              >
                <Download size={12} />
                <span>Ré-enregistrer</span>
              </a>
            </div>
          )}
        </div>

        {/* ---------------- RIGHT COLUMN : 5 CLEAN SINGLE-LINE TABS ---------------- */}
        <div className="bg-white rounded-2xl border border-[#EFE7DF] flex flex-col overflow-hidden lg:max-h-[585px]">
          {/* 5 Clean Tabs (stacked icon + short label on phones for 100% fit) */}
          <div className="grid grid-cols-5 border-b border-[#EFE7DF] bg-[#FAF6F1] p-1 gap-1 shrink-0">
            {(
              [
                { id: "style", label: "Style", shortLabel: "Style", icon: Sparkles },
                { id: "medias", label: "Médias", shortLabel: "Médias", icon: ImageIcon },
                { id: "texte", label: "Texte", shortLabel: "Texte", icon: Type },
                { id: "deco", label: "Anim. & Déco", shortLabel: "Déco", icon: Star },
                { id: "musique", label: "Musique", shortLabel: "Son", icon: Music },
              ] as Array<{
                id: SimpleTab;
                label: string;
                shortLabel: string;
                icon: React.ComponentType<{ size?: number }>;
              }>
            ).map((t) => {
              const Icon = t.icon;
              const on = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[48px] sm:min-h-[44px] px-1 py-1 sm:py-0 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    on
                      ? "bg-[#2D2527] text-[#FFFDF8] shadow-xs"
                      : "text-[#6A5D61] hover:bg-[#F2EAE2]"
                  }`}
                >
                  <Icon size={15} />
                  <span className="sm:hidden">{t.shortLabel}</span>
                  <span className="hidden sm:inline truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tab Body (space-y-4 prevents any vertical Flexbox clipping!) */}
          <div className="p-4 overflow-y-auto flex-1 space-y-4">
            {/* ============== TAB 1 : STYLE & IA ============== */}
            {tab === "style" && (
              <>
                {/* 1-Line Free AI Assistant Bar */}
                <div className="bg-[#FFFDF8] border border-[#EFE3DA] rounded-2xl p-3 flex flex-col gap-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAiAssist();
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Ex : retire le fond et mets un décor Nouvel An, ou crée un post 28 €…"
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#E7DDD4] bg-white text-xs focus:outline-none focus:border-[#2D2527]"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading || Boolean(bgProgress) || !aiPrompt.trim()}
                      className="min-h-[40px] px-3 rounded-xl bg-[#2D2527] text-[#FFFDF8] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                    >
                      {aiLoading || bgProgress ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
                      <span>OK</span>
                    </button>
                  </form>
                  {bgProgress && (
                    <div className="rounded-xl bg-[#FDF9F0] border border-[#EAD48C] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#2D2527]">
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 size={12} className="animate-spin" />
                          <span>{bgProgress.label}</span>
                        </span>
                        <span>{bgProgress.pct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#EFE5D2] overflow-hidden">
                        <div
                          className="h-full bg-[#2D2527] transition-all duration-200"
                          style={{ width: `${bgProgress.pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() =>
                      runAiAssist(
                        "Regarde mes photos et prépare automatiquement un visuel lumineux et moderne 2027 aux couleurs douces de Nath Point Brod (crème, rose poudré ou jaune doux), avec un beau titre court, une musique tendance et la légende."
                      )
                    }
                    className="min-h-[36px] px-3 rounded-xl bg-[#FFEFF4] border border-[#F5D6E1] text-[#2D2527] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#FCE3EC] cursor-pointer transition"
                  >
                    <Wand2 size={14} />
                    <span>Remplir automatiquement avec l&apos;IA d&apos;après mes photos</span>
                  </button>
                  {aiReply && (
                    <div className="text-[11px] text-[#4C3E42] leading-snug pt-1">
                      {aiReply}
                      {aiIdeas.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {aiIdeas.map((idea, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => updateDesign((p) => ({ ...p, title: idea }))}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#E6DCD3] text-[11px] font-semibold text-[#2D2527] hover:bg-[#FDF3C7] cursor-pointer"
                            >
                              {idea}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Occasion / Prévision 2027 Dropdown (clean, zero clutter) */}
                <div>
                  <label className="block text-xs font-bold text-[#2D2527] mb-1.5">
                    Occasion ou prévision 2027 (texte déjà prêt)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyOccasionById(e.target.value);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs font-semibold text-[#2D2527] focus:outline-none focus:border-[#2D2527]"
                  >
                    <option value="">Choisir une occasion 2027 ou votre prochain marché…</option>
                    {occasionsList.map((occ) => (
                      <option key={occ.id} value={occ.id}>
                        {occ.name} — {occ.dateHint}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Photo Templates OR Reel 2027 Style & Rhythm */}
                {mode === "photo" ? (
                  <div>
                    <div className="text-xs font-bold text-[#2D2527] mb-2">
                      Modèles modernes 2027
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {CREATOR_TEMPLATES_2027.map((tpl) => {
                        const on = design.templateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              updateDesign((p) => ({
                                ...p,
                                templateId: tpl.id,
                                align: tpl.defaultAlign,
                                textOffsetX: 0,
                                textOffsetY: 0,
                              }))
                            }
                            className={`p-1.5 rounded-xl border text-center transition cursor-pointer ${
                              on
                                ? "border-[#2D2527] bg-[#FFF9F2] ring-2 ring-[#2D2527]/12"
                                : "border-[#EFE7DF] hover:border-[#D4C7BC]"
                            }`}
                          >
                            <MiniStyleCard id={tpl.id} active={on} />
                            <div className="text-[10px] font-bold text-[#2D2527] mt-1 truncate">
                              {tpl.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#2D2527] mb-1.5">
                        Style visuel du Reel 2027
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "galerie", label: "Galerie 2027" },
                            { id: "editorial", label: "Plein écran" },
                            { id: "minimal", label: "Minimaliste" },
                          ] as Array<{ id: ReelVisualStyle; label: string }>
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setReelStyle(st.id)}
                            className={`min-h-[40px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                              reelStyle === st.id
                                ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                                : "bg-[#FFFDF8] text-[#2D2527] border-[#E8DFD6] hover:bg-[#FAF4ED]"
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#2D2527] mb-1.5">
                        Rythme du pré-montage
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "doux", label: "Doux (3s)" },
                            { id: "dynamique", label: "Dynamique (2s)" },
                            { id: "cinema", label: "Cinéma (4s)" },
                          ] as Array<{ id: ReelRhythm; label: string }>
                        ).map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => applyRhythm(r.id)}
                            className={`min-h-[40px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                              rhythm === r.id
                                ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                                : "bg-[#FFFDF8] text-[#2D2527] border-[#E8DFD6] hover:bg-[#FAF4ED]"
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#2D2527] mb-1.5">
                        Transition entre les plans
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "fondu", label: "Fondu doux" },
                            { id: "zoom", label: "Zoom vivant" },
                            { id: "glisse", label: "Glissé moderne" },
                          ] as Array<{ id: ReelTransition; label: string }>
                        ).map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => setTransition(tr.id)}
                            className={`min-h-[40px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                              transition === tr.id
                                ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                                : "bg-[#FFFDF8] text-[#2D2527] border-[#E8DFD6] hover:bg-[#FAF4ED]"
                            }`}
                          >
                            {tr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-center justify-between text-xs font-semibold text-[#2D2527] bg-[#FAF6F1] px-3 py-2.5 rounded-xl cursor-pointer">
                      <span>Ajouter l&apos;écran de fin « Nath Point Brod »</span>
                      <input
                        type="checkbox"
                        checked={includeOutro}
                        onChange={(e) => setIncludeOutro(e.target.checked)}
                        className="w-4 h-4 accent-[#2D2527]"
                      />
                    </label>
                  </div>
                )}
              </>
            )}

            {/* ============== TAB 2 : MÉDIAS (PHOTOS & VIDÉOS) ============== */}
            {tab === "medias" && (
              <>
                <label className="min-h-[48px] px-4 rounded-2xl bg-[#2D2527] text-[#FFFDF8] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#413639] transition">
                  <Upload size={16} />
                  <span>
                    Importer des photos ou des vidéos (pré-montage automatique si plusieurs)
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleMediaImport}
                    className="hidden"
                  />
                </label>

                {mode === "photo" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#6B5E62]">
                      {slotCount > 1 ? "Emplacement :" : "Photo :"}
                    </span>
                    {Array.from({ length: slotCount }).map((_, idx) => {
                      const hasPhoto = Boolean(design.photos[idx]);
                      return (
                        <div key={idx} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setActiveSlot(idx)}
                            className={`min-h-[34px] px-3 py-1 text-xs font-bold cursor-pointer transition ${
                              hasPhoto ? "rounded-l-lg" : "rounded-lg"
                            } ${
                              activeSlot === idx
                                ? "bg-[#2D2527] text-[#FFFDF8]"
                                : "bg-[#F5EFE9] text-[#5E5257]"
                            }`}
                          >
                            Photo {idx + 1} {hasPhoto ? "✓" : ""}
                          </button>
                          {hasPhoto && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDesign((prev) => {
                                  const next = [...prev.photos];
                                  next[idx] = null;
                                  return { ...prev, photos: next };
                                })
                              }
                              className="min-h-[34px] px-2 rounded-r-lg bg-[#EAE0D6] text-[#5E5257] hover:bg-[#FFDCE7] hover:text-[#9E2448] flex items-center justify-center cursor-pointer"
                              title={`Vider Photo ${idx + 1}`}
                              aria-label={`Vider Photo ${idx + 1}`}
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {mode === "photo" && design.photos[activeSlot] && (
                  <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE3DA] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2D2527] inline-flex items-center gap-1.5">
                        <Scissors size={14} className="text-[#C95C7E]" />
                        <span>Retirer / changer le fond de la photo (Gratuit)</span>
                      </span>
                      {originalSlotPhotosRef.current[activeSlot] && (
                        <button
                          type="button"
                          onClick={() => restoreOriginalSlotPhoto(activeSlot)}
                          className="text-[11px] font-semibold text-[#6B5E62] underline cursor-pointer"
                        >
                          Photo d&apos;origine
                        </button>
                      )}
                    </div>

                    {bgProgress && (
                      <div className="rounded-xl bg-[#FDF3C7] px-2.5 py-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#2D2527]">
                          <span className="inline-flex items-center gap-1.5">
                            <Loader2 size={12} className="animate-spin" />
                            <span>{bgProgress.label}</span>
                          </span>
                          <span>{bgProgress.pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/70 overflow-hidden">
                          <div
                            className="h-full bg-[#2D2527] transition-all duration-200"
                            style={{ width: `${bgProgress.pct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="text-[11px] font-semibold text-[#6B5E62]">
                      Mises en scène maison &amp; décors photo (touchez pour appliquer) :
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {PHOTO_BG_SCENES.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          disabled={Boolean(bgProgress)}
                          onClick={() => applyFreePhotoBackground(sc.id)}
                          title={sc.label}
                          className="min-h-[40px] px-2 py-1.5 rounded-xl border border-[#E8DFD6] bg-white hover:border-[#2D2527] hover:bg-[#FAF6F1] disabled:opacity-50 flex items-center gap-2 text-left cursor-pointer transition"
                        >
                          {sc.imageUrl ? (
                            <img
                              src={sc.imageUrl}
                              alt={sc.shortLabel}
                              className="w-7 h-7 rounded-lg object-cover border border-black/10 shrink-0"
                            />
                          ) : (
                            <span
                              className="w-7 h-7 rounded-lg border border-black/10 shrink-0"
                              style={{ background: sc.previewGradient }}
                            />
                          )}
                          <span className="text-[11px] font-bold text-[#2D2527] leading-tight truncate">
                            {sc.shortLabel}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mode === "photo" && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#2D2527]">Filtres photo</div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {CREATOR_FILTERS.map((flt) => (
                        <button
                          key={flt.id}
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, filterId: flt.id }))}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border cursor-pointer transition ${
                            design.filterId === flt.id
                              ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                              : "bg-[#FFFDF8] text-[#5E5257] border-[#E8DFD6] hover:border-[#2D2527]"
                          }`}
                        >
                          {flt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Switch Stock vs Boutique */}
                <div className="flex items-center gap-2 border-b border-[#F3EBE4] pb-2">
                  <button
                    type="button"
                    onClick={() => setMediaSourceTab("boutique")}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer ${
                      mediaSourceTab === "boutique"
                        ? "bg-[#FDF3C7] text-[#2D2527]"
                        : "text-[#6B5E62]"
                    }`}
                  >
                    Ma boutique ({boutiqueWithPhotos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaSourceTab("stock")}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer ${
                      mediaSourceTab === "stock"
                        ? "bg-[#FDF3C7] text-[#2D2527]"
                        : "text-[#6B5E62]"
                    }`}
                  >
                    Mon stock photos ({stockPhotos.length})
                  </button>
                </div>

                {mediaSourceTab === "boutique" ? (
                  <div className="grid grid-cols-4 gap-2">
                    {boutiqueWithPhotos.map((art) => {
                      const src = (art.photo || art.photos?.[0])!;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => pickExistingPhoto(src, art.nom, art.prix)}
                          className="rounded-xl overflow-hidden border border-[#EFE7DF] hover:border-[#2D2527] text-left cursor-pointer transition"
                        >
                          <div className="aspect-square bg-[#FAF4EC]">
                            <img src={src} alt={art.nom} className="w-full h-full object-cover" />
                          </div>
                          <div className="p-1 text-[10px] font-semibold truncate">{art.nom}</div>
                        </button>
                      );
                    })}
                  </div>
                ) : stockPhotos.length === 0 ? (
                  <p className="text-xs text-[#7D6D72] text-center py-4">
                    Vos photos importées apparaîtront ici automatiquement.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {stockPhotos.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => pickExistingPhoto(ph.dataUrl, ph.name)}
                        className="aspect-square rounded-xl overflow-hidden border border-[#EFE7DF] hover:border-[#2D2527] cursor-pointer transition"
                      >
                        <img src={ph.dataUrl} alt={ph.name} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ============== TAB 3 : TEXTE & COULEURS ============== */}
            {tab === "texte" && (
              <>
                {/* 7 Pre-Registered Brand Colors (light Nath Point Brod tones first!) */}
                <div>
                  <div className="text-xs font-bold text-[#2D2527] mb-2">
                    Ambiance &amp; couleurs Nath Point Brod
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CREATOR_PALETTE_META.map((pal) => {
                      const on = design.palette === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, palette: pal.id }))}
                          title={pal.name}
                          className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition cursor-pointer ${
                            on
                              ? "border-[#2D2527] scale-110 ring-2 ring-[#2D2527]/20"
                              : "border-black/15"
                          }`}
                          style={{ background: pal.swatch }}
                        >
                          {on && <Check size={14} color={pal.dark ? "#FFFDF8" : "#2D2527"} />}
                        </button>
                      );
                    })}
                    <div className="ml-auto flex items-center gap-1">
                      {(
                        [
                          { id: "editorial", label: "Éditorial" },
                          { id: "moderne", label: "Moderne" },
                          { id: "manuscrit", label: "Manuscrit" },
                        ] as Array<{ id: CreatorFontStyle; label: string }>
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, fontStyle: f.id }))}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            design.fontStyle === f.id
                              ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                              : "bg-[#FFFDF8] text-[#5E5257] border-[#E8DFD6]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sans fond (texte directement sur la photo) + Couleur & Taille d'écriture */}
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFE3DA] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateDesign((p) => ({ ...p, hideCardBg: !p.hideCardBg }))}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        design.hideCardBg
                          ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                          : "bg-white text-[#2D2527] border-[#E5DBD1] hover:border-[#2D2527]"
                      }`}
                    >
                      {design.hideCardBg
                        ? "✓ Texte sans fond (direct sur photo)"
                        : "Écrire sans fond (direct sur la photo)"}
                    </button>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[#6B5E62]">Couleur texte :</span>
                      {CREATOR_TEXT_COLORS.map((col) => {
                        const activeCol = (design.textColor || "auto") === col.id;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, textColor: col.id }))}
                            title={col.name}
                            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition ${
                              activeCol
                                ? "border-[#6D071A] scale-110 ring-2 ring-[#6D071A]/20"
                                : "border-black/20"
                            }`}
                            style={{ background: col.swatch }}
                          >
                            {activeCol && (
                              <Check size={12} color={col.dark ? "#FFFDF8" : "#2D2527"} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Taille de l'écriture (A- / curseur / A+) */}
                  <div className="pt-2 border-t border-[#F3EBE4] flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-[#2D2527] shrink-0">
                      Taille de l&apos;écriture :
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDesign((p) => ({
                          ...p,
                          textScale: clampTextScale(p.textScale - 0.1),
                        }))
                      }
                      className="min-h-[34px] px-3 rounded-xl bg-white border border-[#E5DBD1] text-xs font-bold text-[#2D2527] hover:border-[#2D2527] cursor-pointer"
                      title="Baisser la taille de l'écriture"
                    >
                      A-
                    </button>
                    <input
                      type="range"
                      min={0.6}
                      max={1.8}
                      step={0.05}
                      value={design.textScale}
                      onChange={(e) =>
                        updateDesign(
                          (p) => ({ ...p, textScale: clampTextScale(Number(e.target.value)) }),
                          false
                        )
                      }
                      aria-label="Taille de l'écriture"
                      className="flex-1 min-w-[90px] accent-[#2D2527] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDesign((p) => ({
                          ...p,
                          textScale: clampTextScale(p.textScale + 0.1),
                        }))
                      }
                      className="min-h-[34px] px-3 rounded-xl bg-white border border-[#E5DBD1] text-xs font-bold text-[#2D2527] hover:border-[#2D2527] cursor-pointer"
                      title="Augmenter la taille de l'écriture"
                    >
                      A+
                    </button>
                    <span className="text-xs font-bold text-[#2D2527] tabular-nums min-w-[42px] text-right">
                      {Math.round(design.textScale * 100)} %
                    </span>
                    {Math.abs(design.textScale - 1) > 0.02 && (
                      <button
                        type="button"
                        onClick={() => updateDesign((p) => ({ ...p, textScale: 1 }))}
                        className="text-[11px] font-semibold text-[#6B5E62] underline cursor-pointer"
                      >
                        100%
                      </button>
                    )}
                  </div>
                </div>

                {/* EVERY SINGLE TEXT ON THE PHOTO — INDIVIDUALLY EDITABLE & DELETABLE */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2D2527]">
                      Chaque texte sur la photo (modifiable &amp; supprimable séparément)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDesign((p) => ({
                          ...p,
                          showLogo: false,
                          brandText: "",
                          kicker: "",
                          title: "",
                          subtitle: "",
                          badge: "",
                          cta: "",
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#FFF1F5] text-[#6D071A] text-[11px] font-bold hover:bg-[#FFE3EC] cursor-pointer shrink-0"
                    >
                      Tout effacer
                    </button>
                  </div>

                  {/* 1. Signature / Marque (ex: Nath Point Brod) */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                      Signature en haut (ex : Nath Point Brod)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={design.showLogo ? design.brandText ?? "Nath Point Brod" : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateDesign(
                            (p) => ({ ...p, brandText: val, showLogo: val.trim().length > 0 }),
                            false
                          );
                        }}
                        placeholder="Vide = masquée"
                        className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                      />
                      {(design.showLogo && (design.brandText ?? "Nath Point Brod").trim()) && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDesign((p) => ({ ...p, showLogo: false, brandText: "" }))
                          }
                          title="Supprimer uniquement cette signature"
                          className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 2. Sur-titre / Petite phrase du haut (kicker) */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                      Petite phrase du haut (sur-titre)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={design.kicker}
                        onChange={(e) =>
                          updateDesign((p) => ({ ...p, kicker: e.target.value }), false)
                        }
                        placeholder="Vide = masquée"
                        className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                      />
                      {design.kicker.trim() && (
                        <button
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, kicker: "" }))}
                          title="Supprimer uniquement cette petite phrase"
                          className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3. Titre principal */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                      Titre principal
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={design.title}
                        onChange={(e) =>
                          updateDesign((p) => ({ ...p, title: e.target.value }), false)
                        }
                        placeholder="Vide = masqué"
                        className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs font-semibold focus:outline-none focus:border-[#2D2527]"
                      />
                      {design.title.trim() && (
                        <button
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, title: "" }))}
                          title="Supprimer uniquement le titre"
                          className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4. Sous-titre */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                      Sous-titre / phrase descriptive
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={design.subtitle}
                        onChange={(e) =>
                          updateDesign((p) => ({ ...p, subtitle: e.target.value }), false)
                        }
                        placeholder="Vide = masqué"
                        className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                      />
                      {design.subtitle.trim() && (
                        <button
                          type="button"
                          onClick={() => updateDesign((p) => ({ ...p, subtitle: "" }))}
                          title="Supprimer uniquement le sous-titre"
                          className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 5 & 6. Étiquette / Prix + Bouton / Lien du bas (CTA) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                        Étiquette / Prix (en haut à droite)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={design.badge}
                          onChange={(e) =>
                            updateDesign((p) => ({ ...p, badge: e.target.value }), false)
                          }
                          placeholder="Ex : 28 € (vide = masqué)"
                          className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                        />
                        {design.badge.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, badge: "" }))}
                            title="Supprimer uniquement l'étiquette"
                            className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#2D2527] mb-1">
                        Bouton / Site en bas (ex : nathpointbrod.fr)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={design.cta}
                          onChange={(e) =>
                            updateDesign((p) => ({ ...p, cta: e.target.value }), false)
                          }
                          placeholder="Vide = masqué"
                          className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D2527]"
                        />
                        {design.cta.trim() && (
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, cta: "" }))}
                            title="Supprimer uniquement ce bouton"
                            className="w-9 h-9 rounded-xl bg-[#FFF1F5] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#FFE3EC]"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ready-to-Paste Social Caption */}
                <div className="pt-2 border-t border-[#F3EBE4]">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#2D2527]">
                      Légende &amp; hashtags (Instagram / Facebook / TikTok)
                    </label>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="px-2.5 py-1 rounded-lg bg-[#FDF3C7] text-[#2D2527] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCaption ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedCaption ? "Copié !" : "Copier"}</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={design.caption}
                    onChange={(e) =>
                      updateDesign((p) => ({ ...p, caption: e.target.value }), false)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DDD4] bg-[#FFFDF8] text-xs leading-relaxed focus:outline-none focus:border-[#2D2527]"
                  />
                </div>
              </>
            )}

            {/* ============== TAB 4 : ANIMATIONS D'ÉCRITURE & ACCESSOIRES ============== */}
            {tab === "deco" && (
              <>
                {/* 1. Text Animation Picker */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-xs font-bold text-[#2D2527]">
                      Animation de l&apos;écriture
                    </div>
                    {hasPhotoAnimation && mode === "photo" && (
                      <button
                        type="button"
                        onClick={() => setIsPlayingPhotoAnim((v) => !v)}
                        className="px-2.5 py-1 rounded-lg bg-[#FDF3C7] text-[#2D2527] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {isPlayingPhotoAnim ? <Pause size={11} /> : <Play size={11} />}
                        <span>{isPlayingPhotoAnim ? "Pause" : "Voir l'effet"}</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CREATOR_TEXT_ANIMS.map((an) => {
                      const on = design.textAnim === an.id;
                      return (
                        <button
                          key={an.id}
                          type="button"
                          onClick={() => {
                            updateDesign((p) => ({ ...p, textAnim: an.id as CreatorTextAnim }));
                            if (an.id !== "aucune" && mode === "photo") {
                              setIsPlayingPhotoAnim(true);
                            }
                          }}
                          className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                            on
                              ? "bg-[#2D2527] text-[#FFFDF8] border-[#2D2527]"
                              : "bg-[#FFFDF8] text-[#2D2527] border-[#E8DFD6] hover:bg-[#FAF4ED]"
                          }`}
                        >
                          <div className="text-[11px] font-bold leading-tight">{an.label}</div>
                          <div
                            className={`text-[10px] mt-0.5 truncate ${
                              on ? "text-[#E6DDD4]" : "text-[#7A6C70]"
                            }`}
                          >
                            {an.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Placed stickers list for easy 1-tap selection / deletion on phone */}
                {(design.accessories?.length || 0) > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {design.accessories.map((acc) => {
                      const label =
                        acc.customText?.trim() ||
                        CREATOR_ACCESSORY_CATALOG.find((x) => x.kind === acc.kind)?.label ||
                        "Autocollant";
                      const isSel = acc.id === selectedAccessoryId;
                      return (
                        <div
                          key={acc.id}
                          className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-bold ${
                            isSel
                              ? "bg-[#2D2527] text-white border-[#2D2527]"
                              : "bg-white text-[#2D2527] border-[#E5DBD1]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedAccessoryId(acc.id)}
                            className="cursor-pointer max-w-[120px] truncate"
                          >
                            {label}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDesign((prev) => ({
                                ...prev,
                                accessories: (prev.accessories || []).filter((a) => a.id !== acc.id),
                              }));
                              if (selectedAccessoryId === acc.id) setSelectedAccessoryId(null);
                            }}
                            title="Supprimer cet autocollant"
                            className="ml-0.5 opacity-80 hover:opacity-100 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Accessory Quick Adjustment Bar */}
                {selectedAccessory && (
                  <div className="bg-[#FFF9F2] border border-[#EAE0D5] rounded-2xl p-3 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2D2527]">
                        {CREATOR_ACCESSORY_CATALOG.find((x) => x.kind === selectedAccessory.kind)
                          ?.label || "Autocollant"}{" "}
                        sélectionné
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedAccessory.kind === "texte_libre" && (
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2D2527] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedAccessory.noBg)}
                              onChange={(e) =>
                                updateSelectedAccessory({ noBg: e.target.checked })
                              }
                              className="w-3.5 h-3.5 accent-[#2D2527]"
                            />
                            <span>Sans fond (direct sur photo)</span>
                          </label>
                        )}
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2D2527] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedAccessory.animated}
                            onChange={(e) => {
                              updateSelectedAccessory({ animated: e.target.checked });
                              if (e.target.checked && mode === "photo") setIsPlayingPhotoAnim(true);
                            }}
                            className="w-3.5 h-3.5 accent-[#2D2527]"
                          />
                          <span>Animé</span>
                        </label>
                        <button
                          type="button"
                          onClick={removeSelectedAccessory}
                          className="px-2.5 h-7 rounded-lg bg-[#FFEFF4] text-[#9E324B] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          title="Supprimer cet autocollant"
                        >
                          <Trash2 size={12} />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>

                    {/* Editable text inputs for any sticker that displays text */}
                    {ACCESSORY_TEXT_DEFAULTS[selectedAccessory.kind] && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={
                            selectedAccessory.customText ??
                            ACCESSORY_TEXT_DEFAULTS[selectedAccessory.kind]?.text ??
                            ""
                          }
                          onChange={(e) =>
                            updateSelectedAccessory({ customText: e.target.value })
                          }
                          placeholder="Modifier le texte de l'autocollant…"
                          className="w-full min-h-[36px] px-2.5 rounded-xl border border-[#E5DBD1] bg-white text-xs font-semibold text-[#2D2527] focus:outline-none focus:border-[#2D2527]"
                        />
                        {selectedAccessory.kind === "fait_main" && (
                          <input
                            type="text"
                            value={
                              selectedAccessory.customSubtext ??
                              ACCESSORY_TEXT_DEFAULTS.fait_main?.subtext ??
                              ""
                            }
                            onChange={(e) =>
                              updateSelectedAccessory({ customSubtext: e.target.value })
                            }
                            placeholder="2e ligne (vide = masquée)"
                            className="w-full min-h-[36px] px-2.5 rounded-xl border border-[#E5DBD1] bg-white text-xs text-[#2D2527] focus:outline-none focus:border-[#2D2527]"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Size & Rotation */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedAccessory({
                              scale: Math.max(0.55, +(selectedAccessory.scale - 0.15).toFixed(2)),
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-white border border-[#E5DBD1] text-[#2D2527] flex items-center justify-center cursor-pointer"
                          title="Réduire"
                        >
                          <Minus size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedAccessory({
                              scale: Math.min(2.1, +(selectedAccessory.scale + 0.15).toFixed(2)),
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-white border border-[#E5DBD1] text-[#2D2527] flex items-center justify-center cursor-pointer"
                          title="Agrandir"
                        >
                          <Plus size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedAccessory({
                              rotation: Math.max(-45, selectedAccessory.rotation - 10),
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-white border border-[#E5DBD1] text-[#2D2527] flex items-center justify-center cursor-pointer ml-1"
                          title="Pivoter à gauche"
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedAccessory({
                              rotation: Math.min(45, selectedAccessory.rotation + 10),
                            })
                          }
                          className="w-8 h-8 rounded-lg bg-white border border-[#E5DBD1] text-[#2D2527] flex items-center justify-center cursor-pointer"
                          title="Pivoter à droite"
                        >
                          <RotateCw size={13} />
                        </button>
                      </div>

                      {/* 4 Quick Tone Swatches */}
                      <div className="flex items-center gap-1.5">
                        {CREATOR_ACCESSORY_TONES.map((tn) => {
                          const activeTone = selectedAccessory.tone === tn.id;
                          return (
                            <button
                              key={tn.id}
                              type="button"
                              onClick={() => updateSelectedAccessory({ tone: tn.id })}
                              title={tn.label}
                              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition ${
                                activeTone
                                  ? "border-[#2D2527] scale-110"
                                  : "border-black/15"
                              }`}
                              style={{ background: tn.primary }}
                            >
                              {activeTone && (
                                <Check
                                  size={12}
                                  color={tn.id === "charbon" ? "#FFFDF8" : "#2D2527"}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Boutique Vector Accessories Grid */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-xs font-bold text-[#2D2527]">
                      Accessoires à poser sur la photo
                    </div>
                    {(design.accessories?.length || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          updateDesign((p) => ({ ...p, accessories: [] }));
                          setSelectedAccessoryId(null);
                        }}
                        className="text-[11px] font-semibold text-[#8A757A] hover:text-[#2D2527] cursor-pointer"
                      >
                        Tout retirer ({design.accessories.length})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CREATOR_ACCESSORY_CATALOG.map((acc) => (
                      <button
                        key={acc.kind}
                        type="button"
                        onClick={() => addAccessory(acc.kind)}
                        className="p-2 rounded-xl border border-[#EFE7DF] bg-[#FFFDF8] hover:border-[#2D2527] hover:bg-[#FFF9F2] flex flex-col items-center gap-1 transition cursor-pointer"
                      >
                        <MiniAccessoryPreview kind={acc.kind} tone={acc.defaultTone} />
                        <span className="text-[10px] font-semibold text-[#2D2527] truncate w-full text-center">
                          {acc.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ============== TAB 5 : MUSIQUES TENDANCE 2027 ============== */}
            {tab === "musique" && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-[#5E5257]">
                    <strong className="text-[#2D2527]">Musiques studio modernes</strong> (son propre
                    sans grésillement, intégrées dans votre vidéo).
                  </div>
                  <label className="min-h-[36px] px-3 rounded-xl bg-[#2D2527] text-[#FFFDF8] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer hover:bg-[#413639]">
                    <Upload size={13} />
                    <span>Mon MP3</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadMusic}
                      className="hidden"
                    />
                  </label>
                </div>

                {stockMusic.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    {stockMusic.map((tr) => {
                      const on = design.customMusicId === tr.id;
                      const playing = musicPreviewId === `custom:${tr.id}`;
                      return (
                        <div
                          key={tr.id}
                          className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                            on ? "border-[#2D2527] bg-[#FFFDF8] ring-1 ring-[#2D2527]/15" : "border-[#EFE7DF]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => updateDesign((p) => ({ ...p, customMusicId: tr.id }))}
                            className="flex-1 text-left text-xs font-bold truncate cursor-pointer"
                          >
                            {tr.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePlayCustomTrack(tr)}
                            className="w-8 h-8 rounded-lg bg-[#FDF3C7] text-[#2D2527] flex items-center justify-center cursor-pointer"
                          >
                            {playing ? <Square size={12} /> : <Play size={12} />}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteStockMusic(tr.id);
                              setStockMusic((prev) => prev.filter((x) => x.id !== tr.id));
                              if (design.customMusicId === tr.id) {
                                updateDesign((p) => ({ ...p, customMusicId: null }));
                              }
                            }}
                            className="w-8 h-8 rounded-lg bg-[#FFEFF4] text-[#9E324B] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {BUILTIN_MUSIC_STYLES.map((st) => {
                    const on = !design.customMusicId && design.musicMood === st.id;
                    const playing = musicPreviewId === `builtin:${st.id}`;
                    return (
                      <div
                        key={st.id}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition ${
                          on
                            ? "border-[#2D2527] bg-[#FFF9E8]"
                            : "border-[#EFE7DF] bg-[#FFFDF8] hover:border-[#D9CFC5]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateDesign((p) => ({
                              ...p,
                              musicMood: st.id,
                              customMusicId: null,
                            }))
                          }
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#2D2527] truncate">
                            {st.label}
                          </div>
                          <div className="text-[10px] text-[#7D6F73]">{st.category}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePlayRealTrack(st.id)}
                          className="w-8 h-8 rounded-lg bg-[#FFEFF4] text-[#2D2527] hover:bg-[#FDF3C7] flex items-center justify-center shrink-0 cursor-pointer transition"
                          title="Écouter"
                        >
                          {playing ? <Square size={12} /> : <Play size={12} />}
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      updateDesign((p) => ({ ...p, musicMood: "aucune", customMusicId: null }))
                    }
                    className={`px-3 py-2 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                      !design.customMusicId && design.musicMood === "aucune"
                        ? "border-[#2D2527] bg-[#FFF9E8] text-[#2D2527]"
                        : "border-[#EFE7DF] text-[#6B5E62]"
                    }`}
                  >
                    Sans musique
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Free Finger-Touch Soft Eraser Modal */}
      {eraserOpen && design.photos[activeSlot] && (
        <PhotoEraserModal
          src={design.photos[activeSlot]!}
          onClose={() => setEraserOpen(false)}
          onSave={async (newUrl) => {
            setEraserOpen(false);
            updateDesign((prev) => {
              const next = [...prev.photos];
              next[activeSlot] = newUrl;
              return { ...prev, photos: next };
            });
            try {
              const saved: StockPhoto = {
                id: `ret_${Date.now()}`,
                name: "Retouche atelier",
                dataUrl: newUrl,
                createdAt: Date.now(),
              };
              await saveStockPhoto(saved);
              setStockPhotos((prev) => [saved, ...prev]);
            } catch {
              // ignore
            }
            notify("Retouche appliquée ✓");
          }}
        />
      )}
    </div>
  );
}
