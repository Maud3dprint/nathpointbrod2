import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  X,
  Send,
  Mic,
  MicOff,
  RotateCcw,
  Check,
  Image as ImageIcon,
  Plus,
  Download,
  Copy,
  Trash2,
  FolderHeart,
  MessageCircle,
  Film,
  Music,
  Eraser,
  Play,
  Square,
  Upload,
  History,
  MessageSquarePlus,
} from "lucide-react";
import { fetchAiWithRetry } from "../utils/apiBase";
import {
  runFreeLocalGuideAssistant,
  runFreeLocalLiveStudioEdit,
  runFreeLocalStudioAssistant,
} from "../utils/freeLocalAssistant";
import {
  getLiveStudioController,
  subscribeLiveStudio,
  type LiveStudioPatch,
  type LiveStudioPhotoEdit,
} from "../utils/studioLiveBridge";
import {
  PhotoBgCustomOptions,
  PhotoBgSceneId,
  replacePhotoBackgroundFree,
} from "../utils/freePhotoBgEngine";
import {
  SavedConversation,
  SavedChatMessage,
  listConversations,
  saveConversation,
  deleteConversation,
} from "../utils/chatHistoryVault";
import {
  AppearancePrefs,
  AppearanceChanges,
  applyAppearanceChanges,
  describeChanges,
  hasCustomAppearancePrefs,
  DEFAULT_APPEARANCE_PREFS,
} from "../utils/appearancePrefs";
import {
  StockPhoto,
  listStockPhotos,
  saveStockPhoto,
  deleteStockPhoto,
  compressFileToDataUrl,
  makeAiThumbnailBase64,
} from "../utils/photoVault";
import {
  StockMusic,
  listStockMusic,
  saveStockMusic,
  deleteStockMusic,
  probeAudioDuration,
} from "../utils/musicVault";
import {
  StudioCreativeSpec,
  renderStudioCreative,
} from "../utils/studioCanvas";
import {
  BUILTIN_MUSIC_STYLES,
  BuiltinMusicMood,
  generateFreeAnimatedVideo,
  generateFreeMusicWavUrl,
  wrapImageAsVideoWithMusic,
  MUSIC_MOOD_LABELS,
} from "../utils/studioVideoMusic";
import PhotoEraserModal from "./PhotoEraserModal";

export interface BoutiquePhotoItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface AttachedPhoto {
  id: string;
  name: string;
  dataUrl: string;
}

type SelectedTrack =
  | { kind: "auto" }
  | { kind: "builtin"; mood: BuiltinMusicMood }
  | { kind: "custom"; track: StockMusic };

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachedPhotos?: AttachedPhoto[];
  appliedLabels?: string[];
  previousPrefs?: AppearancePrefs;
  refusedStructural?: boolean;
  renderedImageUrl?: string;
  renderedVideo?: { url: string; ext: string; durationSec: number; moodLabel: string };
  renderedMusic?: { url: string; durationSec: number; title: string; label: string };
  creativeSpec?: StudioCreativeSpec;
  caption?: string;
}

export interface AssistantContext {
  enAtelier: boolean;
  connectee: boolean;
  ongletG: string;
  sousEcran: string;
}

interface AtelierAssistantProps {
  prefs: AppearancePrefs;
  onUpdatePrefs: (next: AppearancePrefs) => void;
  context: AssistantContext;
  boutiquePhotos?: BoutiquePhotoItem[];
  onToast?: (msg: string) => void;
}

const SUGGESTIONS_GUIDE = [
  "Comment publier une nouvelle création ?",
  "Comment modifier ou supprimer un texte sur une photo ?",
  "Comment installer l'appli sur mon téléphone ?",
  "Comment gérer une réservation cliente ?",
  "Agrandis un peu le texte de l'appli",
];

const SUGGESTIONS_STUDIO = [
  "Enlève le fond et mets une cuisine lumineuse",
  "Mets un fond bois atelier sur ma photo",
  "Fais une publication rose avec mes photos",
  "Crée une vidéo Reel avec musique Pop",
  "Donne-moi 3 idées de posts cette semaine",
];

const SUGGESTIONS_STUDIO_LIVE = [
  "Enlève le fond de ma photo et mets une cuisine",
  "Mets le texte sans fond en blanc et plus grand",
  "Supprime l'étiquette Pièce unique et la signature",
  "Propose un plus joli titre pour cette photo",
  "Réduis un peu la taille de l'écriture",
];

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return typeof ctor === "function" ? (ctor as new () => SpeechRecognitionLike) : null;
}

export default function AtelierAssistant({
  prefs,
  onUpdatePrefs,
  context,
  boutiquePhotos = [],
  onToast,
}: AtelierAssistantProps) {
  const [ouvert, setOuvert] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"guide" | "studio">("guide");
  const [vue, setVue] = useState<"chat" | "stock" | "musique">("chat");
  const [saisie, setSaisie] = useState("");
  const [chargement, setChargement] = useState(false);
  const [progressVideo, setProgressVideo] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState<string>("");
  const [enEcoute, setEnEcoute] = useState(false);

  const [stockPhotos, setStockPhotos] = useState<StockPhoto[]>([]);
  const [stockMusiques, setStockMusiques] = useState<StockMusic[]>([]);
  const [musiqueChoisie, setMusiqueChoisie] = useState<SelectedTrack>({ kind: "auto" });
  const [previewPlayId, setPreviewPlayId] = useState<string | null>(null);

  const [importEnCours, setImportEnCours] = useState(false);
  const [importAudioEnCours, setImportAudioEnCours] = useState(false);
  const [photosJointes, setPhotosJointes] = useState<AttachedPhoto[]>([]);
  const [creationEnCours, setCreationEnCours] = useState<{
    spec: StudioCreativeSpec;
    photos: AttachedPhoto[];
  } | null>(null);
  const [gommeSource, setGommeSource] = useState<{ src: string; name: string } | null>(null);

  const WELCOME_GUIDE: ChatMessage = {
    id: "bienvenue-guide",
    role: "assistant",
    text: "Bonjour Nathalie ☺ Je suis l'IA « Aide Appli ».\n\nJe réponds uniquement à vos questions sur le fonctionnement de l'application Nath Point Brod (créer une pièce, gérer les réservations, utiliser le Studio, installer sur téléphone ou agrandir le texte).\n\nPour retoucher une photo ou créer un visuel, cliquez sur « ✨ IA Photo & Création » juste au-dessus !",
  };

  const WELCOME_STUDIO: ChatMessage = {
    id: "bienvenue-studio",
    role: "assistant",
    text: "Bonjour Nathalie ☺ Je suis l'IA « Photo & Création » (100 % gratuite).\n\nJe peux :\n• Enlever et remplacer le fond de vos photos par de vrais décors studio\n• Créer vos publications, vidéos Reels et musiques\n• Vous proposer des idées de textes et de créations ☺",
  };

  const [conversationId, setConversationId] = useState<string>(
    () => "conv-" + Date.now()
  );
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [showHistorique, setShowHistorique] = useState(false);
  const [guideMessages, setGuideMessages] = useState<ChatMessage[]>([WELCOME_GUIDE]);
  const [studioMessages, setStudioMessages] = useState<ChatMessage[]>([WELCOME_STUDIO]);

  const messages = assistantMode === "guide" ? guideMessages : studioMessages;
  const setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>> =
    assistantMode === "guide" ? setGuideMessages : setStudioMessages;

  const filRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recoRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputChatRef = useRef<HTMLInputElement | null>(null);
  const fileInputStockRef = useRef<HTMLInputElement | null>(null);
  const fileInputMusicRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [liveStudioActive, setLiveStudioActive] = useState<boolean>(() =>
    Boolean(getLiveStudioController())
  );
  const [editLivePublication, setEditLivePublication] = useState<boolean>(true);
  const [liveThumb, setLiveThumb] = useState<string | null>(null);

  const vocalDispo = Boolean(getSpeechRecognitionCtor());
  const customActif = hasCustomAppearancePrefs(prefs);
  const suggestions =
    assistantMode === "guide"
      ? SUGGESTIONS_GUIDE
      : liveStudioActive && editLivePublication
      ? SUGGESTIONS_STUDIO_LIVE
      : SUGGESTIONS_STUDIO;

  useEffect(() => {
    const sync = () => {
      const ctrl = getLiveStudioController();
      setLiveStudioActive(Boolean(ctrl));
      if (ctrl) {
        try {
          setLiveThumb(ctrl.getSnapshot().canvasScreenshotDataUrl);
        } catch {
          setLiveThumb(null);
        }
      } else {
        setLiveThumb(null);
      }
    };
    sync();
    return subscribeLiveStudio(sync);
  }, []);

  useEffect(() => {
    if (!ouvert) return;
    const ctrl = getLiveStudioController();
    if (ctrl) {
      setLiveStudioActive(true);
      setAssistantMode("studio");
      try {
        setLiveThumb(ctrl.getSnapshot().canvasScreenshotDataUrl);
      } catch {
        // ignore
      }
    }
  }, [ouvert]);

  useEffect(() => {
    listStockPhotos().then(setStockPhotos);
    listStockMusic().then(setStockMusiques);
    listConversations().then(setConversations);
  }, []);

  // Auto-save active studio conversation to IndexedDB (Gemini-style persistent history)
  useEffect(() => {
    const realMsgs = studioMessages.filter((m) => !m.id.startsWith("bienvenue"));
    if (realMsgs.length === 0) return;

    const firstUser = realMsgs.find((m) => m.role === "user");
    const title = (firstUser?.text || realMsgs[0].text || "Discussion création")
      .trim()
      .slice(0, 56);

    const serializable: SavedChatMessage[] = realMsgs.map((m) => ({
      id: m.id,
      role: m.role,
      text: m.text,
      appliedLabels: m.appliedLabels,
      refusedStructural: m.refusedStructural,
      renderedImageUrl: m.renderedImageUrl,
      caption: m.caption,
    }));

    const existing = conversations.find((c) => c.id === conversationId);
    const updatedConv: SavedConversation = {
      id: conversationId,
      title,
      createdAt: existing?.createdAt || Date.now(),
      updatedAt: Date.now(),
      messages: serializable,
    };

    saveConversation(updatedConv).then(() => {
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== conversationId);
        return [updatedConv, ...filtered];
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioMessages, conversationId]);

  const demarrerNouvelleDiscussion = () => {
    stopPreviewAudio();
    if (assistantMode === "guide") {
      setGuideMessages([WELCOME_GUIDE]);
      setShowHistorique(false);
      setVue("chat");
      onToast?.("Nouvelle question prête ☺");
      return;
    }
    setConversationId("conv-" + Date.now());
    setStudioMessages([WELCOME_STUDIO]);
    setPhotosJointes([]);
    setCreationEnCours(null);
    setShowHistorique(false);
    setVue("chat");
    onToast?.("Nouvelle discussion création prête ☺");
  };

  const ouvrirDiscussion = (conv: SavedConversation) => {
    stopPreviewAudio();
    setAssistantMode("studio");
    setConversationId(conv.id);
    setStudioMessages([
      WELCOME_STUDIO,
      ...conv.messages.map((m) => ({
        ...m,
      })),
    ]);
    setCreationEnCours(null);
    setPhotosJointes([]);
    setShowHistorique(false);
    setVue("chat");
  };

  const supprimerDiscussion = async (id: string) => {
    await deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === conversationId) {
      setConversationId("conv-" + Date.now());
      setStudioMessages([WELCOME_STUDIO]);
    }
    onToast?.("Discussion supprimée");
  };

  useEffect(() => {
    if (ouvert && vue === "chat" && filRef.current) {
      filRef.current.scrollTop = filRef.current.scrollHeight;
    }
  }, [messages, ouvert, vue, chargement, progressVideo]);

  useEffect(() => {
    if (ouvert && vue === "chat") {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [ouvert, vue]);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (previewUrlRef.current && previewUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewPlayId(null);
  };

  useEffect(() => {
    return () => {
      try {
        recoRef.current?.stop();
      } catch {
        // ignore
      }
      stopPreviewAudio();
    };
  }, []);

  const ecouterStyle = async (mood: BuiltinMusicMood) => {
    const key = "builtin-" + mood;
    if (previewPlayId === key) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    setPreviewPlayId(key);
    try {
      const res = await generateFreeMusicWavUrl({ ambiance: mood, duree: 20 });
      previewUrlRef.current = res.url;
      const audio = new Audio(res.url);
      previewAudioRef.current = audio;
      audio.onended = () => stopPreviewAudio();
      await audio.play();
    } catch {
      stopPreviewAudio();
      onToast?.("Impossible de lire cet extrait.");
    }
  };

  const ecouterMusiqueStock = async (track: StockMusic) => {
    const key = "custom-" + track.id;
    if (previewPlayId === key) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    setPreviewPlayId(key);
    try {
      const url = URL.createObjectURL(track.blob);
      previewUrlRef.current = url;
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.onended = () => stopPreviewAudio();
      await audio.play();
    } catch {
      stopPreviewAudio();
      onToast?.("Impossible de lire ce fichier audio.");
    }
  };

  const importerFichiersAudio = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImportAudioEnCours(true);
    try {
      const ajoutes: StockMusic[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|aac)$/i.test(file.name)) {
          continue;
        }
        const durationSec = await probeAudioDuration(file);
        const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 42) || "Ma musique";
        const item: StockMusic = {
          id: "mus-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          name: cleanName,
          mimeType: file.type || "audio/mpeg",
          blob: file,
          createdAt: Date.now(),
          durationSec,
        };
        await saveStockMusic(item);
        ajoutes.push(item);
      }
      if (ajoutes.length > 0) {
        setStockMusiques((prev) => [...ajoutes, ...prev]);
        setMusiqueChoisie({ kind: "custom", track: ajoutes[0] });
        onToast?.("Musique ajoutée et sélectionnée pour vos vidéos ☺");
      } else {
        onToast?.("Choisissez un fichier audio (.mp3, .m4a, .wav).");
      }
    } catch {
      onToast?.("Impossible d'importer ce fichier audio.");
    } finally {
      setImportAudioEnCours(false);
    }
  };

  const supprimerMusiqueDuStock = async (id: string) => {
    if (previewPlayId === "custom-" + id) stopPreviewAudio();
    await deleteStockMusic(id);
    setStockMusiques((prev) => prev.filter((m) => m.id !== id));
    if (musiqueChoisie.kind === "custom" && musiqueChoisie.track.id === id) {
      setMusiqueChoisie({ kind: "auto" });
    }
    onToast?.("Musique retirée du stock");
  };

  const importerFichiers = async (files: FileList | null, joindreAuChat: boolean) => {
    if (!files || files.length === 0) return;
    setImportEnCours(true);
    try {
      const ajoutes: StockPhoto[] = [];
      for (const file of Array.from(files).slice(0, 12)) {
        if (!file.type.startsWith("image/")) continue;
        const { dataUrl, width, height } = await compressFileToDataUrl(file);
        const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Photo atelier";
        const item: StockPhoto = {
          id: "ph-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
          name: cleanName,
          dataUrl,
          createdAt: Date.now(),
          width,
          height,
        };
        await saveStockPhoto(item);
        ajoutes.push(item);
      }

      if (ajoutes.length > 0) {
        setStockPhotos((prev) => [...ajoutes, ...prev]);
        if (joindreAuChat) {
          setPhotosJointes((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const next = [...prev];
            for (const p of ajoutes) {
              if (next.length >= 6) break;
              if (!existingIds.has(p.id)) {
                next.push({ id: p.id, name: p.name, dataUrl: p.dataUrl });
              }
            }
            return next;
          });
        }
        onToast?.(
          ajoutes.length > 1
            ? `${ajoutes.length} photos enregistrées dans votre stock ☺`
            : "Photo enregistrée dans votre stock ☺"
        );
      }
    } catch {
      onToast?.("Impossible d'importer une des photos.");
    } finally {
      setImportEnCours(false);
    }
  };

  const basculerSelectionPhoto = (photo: AttachedPhoto) => {
    setPhotosJointes((prev) => {
      if (prev.some((p) => p.id === photo.id)) {
        return prev.filter((p) => p.id !== photo.id);
      }
      if (prev.length >= 6) {
        onToast?.("Maximum 6 photos à la fois pour une création ou vidéo.");
        return prev;
      }
      return [...prev, photo];
    });
  };

  const supprimerPhotoDuStock = async (id: string) => {
    await deleteStockPhoto(id);
    setStockPhotos((prev) => prev.filter((p) => p.id !== id));
    setPhotosJointes((prev) => prev.filter((p) => p.id !== id));
    onToast?.("Photo retirée du stock");
  };

  const garderCreationEnStock = async (dataUrl: string, titre?: string) => {
    const item: StockPhoto = {
      id: "crea-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      name: (titre || "Création Nath Point Brod").slice(0, 42),
      dataUrl,
      createdAt: Date.now(),
    };
    await saveStockPhoto(item);
    setStockPhotos((prev) => [item, ...prev]);
    onToast?.("Enregistrée dans votre stock photos ☺");
    return item;
  };

  const telechargerFichier = (url: string, nom: string, ext: string) => {
    const a = document.createElement("a");
    a.href = url;
    const slug = (nom || "creation")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    a.download = `nathpointbrod-${slug || "atelier"}.${ext}`;
    a.click();
    onToast?.("Téléchargement lancé ☺");
  };

  const copierTexte = async (texte: string) => {
    try {
      await navigator.clipboard.writeText(texte);
      onToast?.("Texte copié — prêt à coller sur Facebook ou Instagram ☺");
    } catch {
      onToast?.("Sélectionnez le texte pour le copier.");
    }
  };

  const validerGomme = async (newDataUrl: string) => {
    const nom = (gommeSource?.name || "Photo retouchée") + " (retouchée)";
    setGommeSource(null);
    const saved = await garderCreationEnStock(newDataUrl, nom);
    setPhotosJointes([{ id: saved.id, name: saved.name, dataUrl: saved.dataUrl }]);
    setVue("chat");
    setMessages((prev) => [
      ...prev,
      {
        id: "gomme-" + Date.now(),
        role: "assistant",
        text: "Votre retouche au doigt est enregistrée dans votre stock et prête dans la discussion ☺ Vous pouvez la télécharger ou la mettre en vidéo avec musique !",
        renderedImageUrl: newDataUrl,
      },
    ]);
  };

  const exporterImageEnVideoAvecMusique = async (imageUrl: string, titre?: string, caption?: string) => {
    if (chargement) return;
    stopPreviewAudio();
    setChargement(true);
    setProgressVideo(5);
    try {
      const res = await wrapImageAsVideoWithMusic(
        imageUrl,
        {
          mood: musiqueChoisie.kind === "builtin" ? musiqueChoisie.mood : "douce",
          customAudio:
            musiqueChoisie.kind === "custom"
              ? { name: musiqueChoisie.track.name, blob: musiqueChoisie.track.blob }
              : null,
          durationSec: 8,
        },
        (pct) => setProgressVideo(pct)
      );
      setMessages((prev) => [
        ...prev,
        {
          id: "vidimg-" + Date.now(),
          role: "assistant",
          text: `Voici votre publication en vidéo avec la musique intégrée (${res.trackLabel}) ! Quand vous la téléchargez, la musique reste bien dedans ☺`,
          renderedVideo: {
            url: res.url,
            ext: res.ext,
            durationSec: res.durationSec,
            moodLabel: res.trackLabel,
          },
          creativeSpec: { mode: "video", video: { titreIntro: titre || "publication-musique" } },
          caption,
        },
      ]);
    } catch (err: unknown) {
      onToast?.(
        err instanceof Error ? err.message : "Impossible de créer la vidéo avec musique."
      );
    } finally {
      setChargement(false);
      setProgressVideo(null);
    }
  };

  const labelMusiqueActive =
    musiqueChoisie.kind === "auto"
      ? "Auto (choisie par l'assistant)"
      : musiqueChoisie.kind === "builtin"
      ? MUSIC_MOOD_LABELS[musiqueChoisie.mood]
      : `Ma musique : ${musiqueChoisie.track.name}`;

  const envoyer = async (texteForce?: string) => {
    const texte = (texteForce ?? saisie).trim();
    if (!texte || chargement) return;
    stopPreviewAudio();

    const activeMode = assistantMode;
    const setTargetMessages = activeMode === "guide" ? setGuideMessages : setStudioMessages;
    const photosPourCeTour =
      activeMode === "guide"
        ? []
        : photosJointes.length > 0
        ? photosJointes
        : creationEnCours?.photos && creationEnCours.photos.length > 0
        ? creationEnCours.photos
        : [];

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      role: "user",
      text: texte,
      attachedPhotos:
        activeMode === "studio" && photosJointes.length > 0 ? [...photosJointes] : undefined,
    };

    const historique = [...messages, userMsg]
      .filter((m) => !m.id.startsWith("bienvenue"))
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setTargetMessages((prev) => [...prev, userMsg]);
    setSaisie("");
    if (activeMode === "studio") setPhotosJointes([]);
    setChargement(true);
    setProgressVideo(null);
    setProgressLabel("");

    try {
      // === LIVE STUDIO PUBLICATION MODE ===
      // When Nathalie is editing a publication on screen and asks the Studio AI to modify it,
      // capture a live screenshot of her canvas + full current design state and edit it directly!
      const liveCtrl =
        activeMode === "studio" && editLivePublication && photosJointes.length === 0
          ? getLiveStudioController()
          : null;
      const lowerNorm = texte
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const wantsStandaloneVideoOrMusic =
        /(cree|fais|genere).*(video|reel|musique|melodie)/.test(lowerNorm);

      if (liveCtrl && !wantsStandaloneVideoOrMusic) {
        const snap = liveCtrl.getSnapshot();
        setLiveThumb(snap.canvasScreenshotDataUrl);

        let screenSnapshot: { base64: string; mimeType: string } | undefined;
        if (snap.canvasScreenshotDataUrl) {
          try {
            screenSnapshot = await makeAiThumbnailBase64(snap.canvasScreenshotDataUrl, 520);
          } catch {
            // ignore
          }
        }

        const rawThumbs: Array<{ base64: string; mimeType: string }> = [];
        for (const src of snap.rawPhotoUrls.slice(0, 1)) {
          try {
            rawThumbs.push(await makeAiThumbnailBase64(src, 480));
          } catch {
            // ignore
          }
        }

        let liveData: {
          reply?: string;
          patch?: LiveStudioPatch;
          photoEdit?: LiveStudioPhotoEdit | null;
          ideas?: string[];
        } | null = null;

        try {
          const resp = await fetchAiWithRetry(
            "/api/creator-ai",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prompt: texte,
                currentDesign: snap.designSummary,
                screenSnapshot,
                images: rawThumbs,
              }),
            },
            18000
          );
          const parsed = await resp.json().catch(() => null);
          if (resp.ok && parsed) liveData = parsed;
        } catch {
          liveData = null;
        }

        if (!liveData) {
          const localEdit = runFreeLocalLiveStudioEdit(texte, snap.designSummary);
          liveData = {
            reply: localEdit.reply,
            patch: localEdit.patch as LiveStudioPatch,
            photoEdit: localEdit.photoEdit,
            ideas: localEdit.ideas,
          };
        }

        const hasPatch = Boolean(liveData.patch && Object.keys(liveData.patch).length > 0);
        const hasBgEdit = Boolean(liveData.photoEdit);

        let appliedResult = { updatedScreenshot: snap.canvasScreenshotDataUrl, appliedBg: false };
        if (hasPatch || hasBgEdit) {
          appliedResult = await liveCtrl.applyLiveEdit(
            liveData.patch || null,
            liveData.photoEdit || null,
            (pct, lbl) => {
              setProgressVideo(pct);
              setProgressLabel(lbl);
            }
          );
          if (appliedResult.updatedScreenshot) {
            setLiveThumb(appliedResult.updatedScreenshot);
          }
          onToast?.("Modification appliquée en direct sur votre publication ✓");
        }

        setTargetMessages((prev) => [
          ...prev,
          {
            id: "a-live-" + Date.now(),
            role: "assistant",
            text:
              liveData?.reply ||
              "C'est fait directement sur votre publication en cours ☺",
            appliedLabels:
              hasPatch || hasBgEdit ? ["Modifié en direct sur votre publication"] : undefined,
          },
        ]);
        return;
      }

      const aiImages: Array<{ base64: string; mimeType: string; name: string }> = [];
      if (activeMode === "studio") {
        for (const ph of photosPourCeTour.slice(0, 6)) {
          try {
            const thumb = await makeAiThumbnailBase64(ph.dataUrl, 480);
            aiImages.push({ base64: thumb.base64, mimeType: thumb.mimeType, name: ph.name });
          } catch {
            // skip
          }
        }
      }

      // Try live free Gemini backend first (fast timeout); if busy/offline/quota-limited,
      // seamlessly fall back to the 100% free built-in always-connected engine so it NEVER blocks!
      let data: Record<string, any> | null = null;
      try {
        const resp = await fetchAiWithRetry(
          "/api/assistant",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              assistantMode: activeMode,
              message: texte,
              history: historique.slice(0, -1),
              context,
              currentPrefs: prefs,
              images: aiImages,
              currentCreative: activeMode === "studio" ? creationEnCours?.spec ?? null : null,
            }),
          },
          18000
        );
        const parsed = await resp.json().catch(() => null);
        if (resp.ok && parsed && typeof parsed.reply === "string") {
          data = parsed;
        }
      } catch {
        data = null;
      }

      if (!data) {
        data =
          activeMode === "guide"
            ? runFreeLocalGuideAssistant(texte)
            : runFreeLocalStudioAssistant(texte, photosPourCeTour.length > 0);
      }

      const changes: AppearanceChanges = data.changes || {};
      const labels = describeChanges(changes);
      let previousPrefs: AppearancePrefs | undefined;

      if (labels.length > 0 && !data.refusedStructural) {
        previousPrefs = { ...prefs };
        const nextPrefs = applyAppearanceChanges(prefs, changes);
        onUpdatePrefs(nextPrefs);
        onToast?.("Affichage ajusté ☺");
      }

      let renderedImageUrl: string | undefined;
      let renderedVideo: ChatMessage["renderedVideo"];
      let renderedMusic: ChatMessage["renderedMusic"];

      // If AI requested real background removal/replacement on attached photo -> execute FREE neural cutout + real photo scene!
      if (activeMode === "studio" && data.photoEdit && !data.refusedStructural && photosPourCeTour.length > 0) {
        try {
          setProgressVideo(10);
          setProgressLabel("Détourage haute précision de votre création…");
          const sceneId = (data.photoEdit.scene || "studio_blanc") as PhotoBgSceneId;
          const customOpts: PhotoBgCustomOptions | undefined =
            sceneId === "custom"
              ? {
                  topColor: data.photoEdit.customTopColor,
                  bottomColor: data.photoEdit.customBottomColor,
                  sparkles: Boolean(data.photoEdit.sparkles),
                }
              : undefined;
          renderedImageUrl = await replacePhotoBackgroundFree(
            photosPourCeTour[0].dataUrl,
            sceneId,
            customOpts,
            (pct, lbl) => {
              setProgressVideo(pct);
              setProgressLabel(lbl);
            }
          );
          const savedItem: StockPhoto = {
            id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: `Retouche ${sceneId}`,
            dataUrl: renderedImageUrl,
            createdAt: Date.now(),
            width: 1080,
            height: 1080,
          };
          await saveStockPhoto(savedItem);
          setStockPhotos((prev) => [savedItem, ...prev]);
          onToast?.("Fond de la photo remplacé et enregistré dans votre stock ✓");
        } catch (bgErr: unknown) {
          const msgBg =
            bgErr instanceof Error
              ? bgErr.message
              : "Impossible de modifier le fond de cette photo.";
          onToast?.(msgBg);
          data.reply = msgBg;
        } finally {
          setProgressVideo(null);
          setProgressLabel("");
        }
      }

      const creativeSpec: StudioCreativeSpec | undefined =
        activeMode === "studio" && !renderedImageUrl && data.creative && !data.refusedStructural
          ? data.creative
          : undefined;

      if (creativeSpec) {
        const srcs = photosPourCeTour.map((p) => p.dataUrl);

        if (creativeSpec.mode === "video") {
          try {
            setProgressVideo(5);
            const vSpec = { ...(creativeSpec.video || {}) };
            // Respect Nathalie's explicitly chosen track from the Music tab if set
            if (musiqueChoisie.kind === "builtin") {
              vSpec.musique = musiqueChoisie.mood;
            }
            const customAudio =
              musiqueChoisie.kind === "custom"
                ? { name: musiqueChoisie.track.name, blob: musiqueChoisie.track.blob }
                : null;

            const result = await generateFreeAnimatedVideo(
              srcs,
              vSpec,
              (pct) => setProgressVideo(pct),
              customAudio
            );
            renderedVideo = {
              url: result.url,
              ext: result.ext,
              durationSec: result.durationSec,
              moodLabel: result.trackLabel,
            };
            setCreationEnCours({ spec: creativeSpec, photos: photosPourCeTour });
          } catch (vErr: unknown) {
            onToast?.(
              vErr instanceof Error ? vErr.message : "Impossible de créer la vidéo sur cet appareil."
            );
          } finally {
            setProgressVideo(null);
          }
        } else if (creativeSpec.mode === "music") {
          try {
            const mSpec = creativeSpec.music || { ambiance: "douce" as const };
            const resMusic = await generateFreeMusicWavUrl(mSpec);
            renderedMusic = {
              url: resMusic.url,
              durationSec: resMusic.durationSec,
              title: mSpec.titre || "Mélodie Nath Point Brod",
              label: resMusic.label,
            };
            setCreationEnCours({ spec: creativeSpec, photos: photosPourCeTour });
          } catch {
            onToast?.("Impossible de générer la musique sur ce navigateur.");
          }
        } else if (creativeSpec.mode === "post" || srcs.length > 0) {
          try {
            renderedImageUrl = await renderStudioCreative(srcs, creativeSpec);
            setCreationEnCours({ spec: creativeSpec, photos: photosPourCeTour });
          } catch {
            // keep text reply
          }
        }
      }

      const aiMsg: ChatMessage = {
        id: "a-" + Date.now(),
        role: "assistant",
        text: data.reply || "Je suis là pour vous aider ☺",
        appliedLabels: labels.length > 0 ? labels : undefined,
        previousPrefs,
        refusedStructural: Boolean(data.refusedStructural),
        renderedImageUrl,
        renderedVideo,
        renderedMusic,
        creativeSpec,
        caption: creativeSpec?.caption,
      };
      setTargetMessages((prev) => [...prev, aiMsg]);
    } catch {
      const localBackup =
        activeMode === "guide"
          ? runFreeLocalGuideAssistant(texte)
          : runFreeLocalStudioAssistant(texte, photosPourCeTour.length > 0);
      setTargetMessages((prev) => [
        ...prev,
        {
          id: "loc-" + Date.now(),
          role: "assistant",
          text: localBackup.reply,
        },
      ]);
    } finally {
      setChargement(false);
      setProgressVideo(null);
      setProgressLabel("");
    }
  };

  const basculerMicro = () => {
    if (enEcoute) {
      try {
        recoRef.current?.stop();
      } catch {
        // ignore
      }
      setEnEcoute(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    try {
      const reco = new Ctor();
      reco.lang = "fr-FR";
      reco.interimResults = false;
      reco.maxAlternatives = 1;
      reco.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setSaisie((prev) => (prev ? prev + " " + transcript : transcript));
        }
      };
      reco.onerror = () => setEnEcoute(false);
      reco.onend = () => setEnEcoute(false);
      recoRef.current = reco;
      setEnEcoute(true);
      reco.start();
    } catch {
      setEnEcoute(false);
    }
  };

  const annulerModif = (precedent: AppearancePrefs) => {
    onUpdatePrefs(precedent);
    onToast?.("Réglage précédent rétabli");
  };

  const toutReinitialiser = () => {
    onUpdatePrefs({ ...DEFAULT_APPEARANCE_PREFS });
    onToast?.("Affichage remis par défaut");
  };

  return (
    <>
      {!ouvert && (
        <button
          type="button"
          className="assistant-fab"
          onClick={() => setOuvert(true)}
          aria-label="Ouvrir les assistants IA Appli et Création"
        >
          <Sparkles size={18} />
          <span>IA Appli &amp; Création</span>
          {customActif && <span className="assistant-fab-dot" title="Affichage personnalisé actif" />}
        </button>
      )}

      {ouvert && (
        <div
          className="assistant-voile"
          onClick={() => {
            stopPreviewAudio();
            setOuvert(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Assistants IA Nath Point Brod"
        >
          <div className="assistant-panneau" onClick={(e) => e.stopPropagation()}>
            <div className="assistant-tete">
              <div className="assistant-tete-gauche">
                <div className="assistant-avatar">
                  <Sparkles size={20} />
                </div>
                <div>
                  <div className="assistant-titre">
                    {assistantMode === "guide"
                      ? "❓ IA Aide Appli"
                      : "✨ IA Photo & Création"}
                  </div>
                  <div className="assistant-soustitre">
                    {assistantMode === "guide"
                      ? "Uniquement le fonctionnement de l'appli · Toujours disponible"
                      : "Photos, fonds, publications & vidéos · Toujours disponible"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="assistant-fermer"
                onClick={() => {
                  stopPreviewAudio();
                  setOuvert(false);
                }}
                aria-label="Fermer l'assistant"
              >
                <X size={18} />
              </button>
            </div>

            {/* 2 DISTINCT AIs SWITCHER — 1-TAP EASY CHOICE */}
            <div className="grid grid-cols-2 gap-1.5 px-3 py-2 bg-[#FAF5F0] border-b border-[#EFE3DA]">
              <button
                type="button"
                onClick={() => {
                  stopPreviewAudio();
                  setAssistantMode("guide");
                  setVue("chat");
                  setShowHistorique(false);
                }}
                className={`min-h-[46px] px-2.5 py-1.5 rounded-xl text-left transition cursor-pointer flex flex-col justify-center ${
                  assistantMode === "guide"
                    ? "bg-[#6D071A] text-white shadow-sm"
                    : "bg-white text-[#2D2527] border border-[#E6D9CE] hover:border-[#6D071A]/40"
                }`}
              >
                <span className="text-xs font-bold leading-tight">❓ IA Aide Appli</span>
                <span
                  className={`text-[10px] leading-tight mt-0.5 ${
                    assistantMode === "guide" ? "text-white/85" : "text-[#7A6C70]"
                  }`}
                >
                  Comment utiliser l&apos;appli
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPreviewAudio();
                  setAssistantMode("studio");
                  setVue("chat");
                }}
                className={`min-h-[46px] px-2.5 py-1.5 rounded-xl text-left transition cursor-pointer flex flex-col justify-center ${
                  assistantMode === "studio"
                    ? "bg-[#6D071A] text-white shadow-sm"
                    : "bg-white text-[#2D2527] border border-[#E6D9CE] hover:border-[#6D071A]/40"
                }`}
              >
                <span className="text-xs font-bold leading-tight">✨ IA Photo &amp; Création</span>
                <span
                  className={`text-[10px] leading-tight mt-0.5 ${
                    assistantMode === "studio" ? "text-white/85" : "text-[#7A6C70]"
                  }`}
                >
                  Retouches, posts &amp; vidéos
                </span>
              </button>
            </div>

            {assistantMode === "studio" && (
              <div className="assistant-tabs">
                <button
                  type="button"
                  className={"assistant-tab" + (vue === "chat" ? " actif" : "")}
                  onClick={() => {
                    stopPreviewAudio();
                    setVue("chat");
                  }}
                >
                  <MessageCircle size={14} />
                  <span>Discussion</span>
                  {photosJointes.length > 0 && (
                    <span className="assistant-tab-badge">{photosJointes.length}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={"assistant-tab" + (vue === "stock" ? " actif" : "")}
                  onClick={() => {
                    stopPreviewAudio();
                    setVue("stock");
                  }}
                >
                  <FolderHeart size={14} />
                  <span>Photos ({stockPhotos.length})</span>
                </button>
                <button
                  type="button"
                  className={"assistant-tab" + (vue === "musique" ? " actif" : "")}
                  onClick={() => setVue("musique")}
                >
                  <Music size={14} />
                  <span>Musiques</span>
                  {musiqueChoisie.kind !== "auto" && <span className="assistant-tab-badge">✓</span>}
                </button>
              </div>
            )}

            {customActif && vue === "chat" && (
              <div className="assistant-barre-prefs">
                <span>Affichage personnalisé actif</span>
                <button
                  type="button"
                  className="assistant-btn-reset"
                  onClick={toutReinitialiser}
                >
                  <RotateCcw size={12} style={{ display: "inline", marginRight: 4, verticalAlign: "-1px" }} />
                  Remettre par défaut
                </button>
              </div>
            )}

            {assistantMode === "studio" && liveStudioActive && vue === "chat" && (
              <div className="px-3 py-2 bg-[#F2FBF4] border-b border-[#CBEAD2] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {liveThumb ? (
                    <img
                      src={liveThumb}
                      alt="Aperçu en cours"
                      className="w-8 h-9 rounded-md object-cover border border-[#A7D9B2] shrink-0"
                    />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1E8E3E] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#14532D] truncate">
                      Connectée à votre publication en cours
                    </div>
                    <div className="text-[10px] text-[#276749] truncate">
                      L&apos;IA voit votre écran et modifie directement votre visuel
                    </div>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-[#14532D] shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editLivePublication}
                    onChange={(e) => setEditLivePublication(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1E8E3E]"
                  />
                  <span>Direct</span>
                </label>
              </div>
            )}

            {assistantMode === "studio" && musiqueChoisie.kind !== "auto" && vue === "chat" && (
              <div className="assistant-barre-musique">
                <span>🎵 Musique sélectionnée : <strong>{labelMusiqueActive}</strong></span>
                <button
                  type="button"
                  className="assistant-annuler-lien"
                  onClick={() => setMusiqueChoisie({ kind: "auto" })}
                >
                  Auto
                </button>
              </div>
            )}

            {/* ==================== VUE DISCUSSION ==================== */}
            {vue === "chat" && (
              <>
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FAF5F0] border-b border-[#EFE3DA]">
                  <button
                    type="button"
                    onClick={demarrerNouvelleDiscussion}
                    className="min-h-[34px] px-3 rounded-xl bg-white border border-[#E5D7CE] text-[#6D071A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#FFF5F7] transition cursor-pointer"
                  >
                    <MessageSquarePlus size={14} />
                    <span>{assistantMode === "guide" ? "Effacer le fil" : "Nouvelle discussion"}</span>
                  </button>
                  {assistantMode === "studio" && (
                    <button
                      type="button"
                      onClick={() => setShowHistorique((v) => !v)}
                      className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                        showHistorique
                          ? "bg-[#FFEFF4] border-[#6D071A] text-[#6D071A]"
                          : "bg-white border-[#E5D7CE] text-[#5E5257]"
                      }`}
                    >
                      <History size={14} />
                      <span>Historique ({conversations.length})</span>
                    </button>
                  )}
                </div>

                {showHistorique ? (
                  <div className="assistant-fil">
                    <div className="text-xs font-bold text-[#6D071A] mb-2">
                      Vos discussions enregistrées
                    </div>
                    {conversations.length === 0 ? (
                      <div className="text-xs text-[#7D6D72] bg-[#FAF6F1] rounded-2xl p-4 text-center">
                        Vos discussions apparaîtront ici automatiquement dès votre premier message.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {conversations.map((conv) => {
                          const active = conv.id === conversationId;
                          const dateStr = new Date(conv.updatedAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          });
                          return (
                            <div
                              key={conv.id}
                              onClick={() => ouvrirDiscussion(conv)}
                              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                                active
                                  ? "border-[#6D071A] bg-[#FFF8FA]"
                                  : "border-[#EFE3DA] bg-white hover:border-[#D6B4BD]"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#3A3234] truncate">
                                  {conv.title}
                                </div>
                                <div className="text-[11px] text-[#7D6D72] mt-0.5">
                                  {dateStr} · {conv.messages.length} message
                                  {conv.messages.length > 1 ? "s" : ""}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  supprimerDiscussion(conv.id);
                                }}
                                className="w-8 h-8 rounded-lg bg-[#FAF3EC] text-[#6D071A] flex items-center justify-center shrink-0 cursor-pointer"
                                title="Supprimer cette discussion"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                <div className="assistant-fil" ref={filRef}>
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={
                        "assistant-msg " +
                        m.role +
                        (m.refusedStructural ? " sam-note" : "")
                      }
                    >
                      {m.attachedPhotos && m.attachedPhotos.length > 0 && (
                        <div className="assistant-msg-photos">
                          {m.attachedPhotos.map((ph) => (
                            <img key={ph.id} src={ph.dataUrl} alt={ph.name} />
                          ))}
                        </div>
                      )}

                      <div className="assistant-bulle">{m.text}</div>

                      {/* Image / Post preview */}
                      {m.renderedImageUrl && (
                        <div className="assistant-crea-carte">
                          <img
                            src={m.renderedImageUrl}
                            alt={m.creativeSpec?.titre || "Visuel Nath Point Brod"}
                            className="assistant-crea-img"
                          />
                          <div className="assistant-crea-actions">
                            <button
                              type="button"
                              className="assistant-crea-btn principal"
                              onClick={() =>
                                telechargerFichier(
                                  m.renderedImageUrl!,
                                  m.creativeSpec?.titre || "publication",
                                  "png"
                                )
                              }
                            >
                              <Download size={14} />
                              <span>Télécharger</span>
                            </button>
                            <button
                              type="button"
                              className="assistant-crea-btn"
                              onClick={() =>
                                garderCreationEnStock(m.renderedImageUrl!, m.creativeSpec?.titre)
                              }
                            >
                              <FolderHeart size={14} />
                              <span>Stock</span>
                            </button>
                            <button
                              type="button"
                              className="assistant-crea-btn"
                              onClick={() =>
                                setGommeSource({
                                  src: m.renderedImageUrl!,
                                  name: m.creativeSpec?.titre || "Photo",
                                })
                              }
                              title="Effacer ou flouter un détail au doigt"
                            >
                              <Eraser size={14} />
                              <span>Gommer</span>
                            </button>
                          </div>

                          <div className="assistant-crea-musique-bar">
                            <button
                              type="button"
                              className="assistant-crea-btn musique"
                              disabled={chargement}
                              onClick={() =>
                                exporterImageEnVideoAvecMusique(
                                  m.renderedImageUrl!,
                                  m.creativeSpec?.titre,
                                  m.caption
                                )
                              }
                            >
                              <Music size={14} />
                              <span>Mettre en vidéo avec musique (pour télécharger avec son)</span>
                            </button>
                          </div>

                          {m.caption && (
                            <div className="assistant-caption-bloc">
                              <div className="assistant-caption-tete">
                                <span>Texte prêt pour Facebook / Instagram</span>
                                <button
                                  type="button"
                                  className="assistant-annuler-lien"
                                  onClick={() => copierTexte(m.caption!)}
                                >
                                  <Copy size={12} style={{ display: "inline", marginRight: 4, verticalAlign: "-1px" }} />
                                  Copier
                                </button>
                              </div>
                              <div className="assistant-caption-texte">{m.caption}</div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Animated Video + Music preview */}
                      {m.renderedVideo && (
                        <div className="assistant-crea-carte">
                          <video
                            src={m.renderedVideo.url}
                            controls
                            playsInline
                            className="assistant-crea-video"
                          />
                          <div className="assistant-media-meta">
                            <Film size={14} />
                            <span>
                              Vidéo {m.renderedVideo.durationSec}s · 🎵 {m.renderedVideo.moodLabel}
                            </span>
                          </div>
                          <div className="assistant-crea-actions">
                            <button
                              type="button"
                              className="assistant-crea-btn principal"
                              onClick={() =>
                                telechargerFichier(
                                  m.renderedVideo!.url,
                                  m.creativeSpec?.video?.titreIntro || "reel",
                                  m.renderedVideo!.ext
                                )
                              }
                            >
                              <Download size={14} />
                              <span>Télécharger la vidéo avec musique</span>
                            </button>
                          </div>
                          {m.caption && (
                            <div className="assistant-caption-bloc">
                              <div className="assistant-caption-tete">
                                <span>Texte prêt pour Reel / Story / Facebook</span>
                                <button
                                  type="button"
                                  className="assistant-annuler-lien"
                                  onClick={() => copierTexte(m.caption!)}
                                >
                                  <Copy size={12} style={{ display: "inline", marginRight: 4, verticalAlign: "-1px" }} />
                                  Copier
                                </button>
                              </div>
                              <div className="assistant-caption-texte">{m.caption}</div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Standalone Free Music preview */}
                      {m.renderedMusic && (
                        <div className="assistant-crea-carte assistant-music-carte">
                          <div className="assistant-music-tete">
                            <div className="assistant-music-ico">
                              <Music size={18} />
                            </div>
                            <div>
                              <div className="assistant-music-titre">{m.renderedMusic.title}</div>
                              <div className="assistant-music-sub">
                                {m.renderedMusic.label} · {m.renderedMusic.durationSec}s
                              </div>
                            </div>
                          </div>
                          <audio
                            controls
                            src={m.renderedMusic.url}
                            className="assistant-audio"
                          />
                          <div className="assistant-crea-actions">
                            <button
                              type="button"
                              className="assistant-crea-btn principal"
                              onClick={() =>
                                telechargerFichier(
                                  m.renderedMusic!.url,
                                  m.renderedMusic!.title,
                                  "mp3"
                                )
                              }
                            >
                              <Download size={14} />
                              <span>Télécharger la musique (.mp3)</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {m.appliedLabels && m.appliedLabels.length > 0 && (
                        <div className="assistant-badge-modif">
                          <Check size={14} />
                          <span>{m.appliedLabels.join(" · ")}</span>
                          {m.previousPrefs && (
                            <button
                              type="button"
                              className="assistant-annuler-lien"
                              onClick={() => annulerModif(m.previousPrefs!)}
                            >
                              Annuler
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {chargement && (
                    <div className="assistant-msg assistant">
                      <div className="assistant-bulle">
                        {progressVideo !== null ? (
                          <div>
                            <div>
                              {progressLabel || "Traitement en cours…"} {progressVideo} %
                            </div>
                            <div className="assistant-progress-bar">
                              <div
                                className="assistant-progress-fill"
                                style={{ width: `${progressVideo}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          "Je prépare votre réponse…"
                        )}
                      </div>
                    </div>
                  )}
                </div>
                )}

                {messages.length <= 2 && !chargement && (
                  <div className="assistant-suggestions">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="assistant-suggestion"
                        onClick={() => envoyer(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {assistantMode === "studio" && photosJointes.length > 0 && (
                  <div className="assistant-selection-barre">
                    <div className="assistant-selection-thumbs">
                      {photosJointes.map((ph) => (
                        <div key={ph.id} className="assistant-mini-thumb">
                          <img src={ph.dataUrl} alt={ph.name} />
                          <button
                            type="button"
                            onClick={() =>
                              setPhotosJointes((prev) => prev.filter((p) => p.id !== ph.id))
                            }
                            aria-label="Retirer cette photo"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <span className="assistant-selection-info">
                      {photosJointes.length} photo{photosJointes.length > 1 ? "s" : ""} prête
                      {photosJointes.length > 1 ? "s" : ""}
                    </span>
                  </div>
                )}

                <input
                  ref={fileInputChatRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    importerFichiers(e.target.files, true);
                    e.target.value = "";
                  }}
                />

                <form
                  className="assistant-saisie"
                  onSubmit={(e) => {
                    e.preventDefault();
                    envoyer();
                  }}
                >
                  {assistantMode === "studio" && (
                    <button
                      type="button"
                      className="assistant-btn-icone"
                      onClick={() => {
                        if (stockPhotos.length > 0 || boutiquePhotos.length > 0) {
                          setVue("stock");
                        } else {
                          fileInputChatRef.current?.click();
                        }
                      }}
                      title="Choisir ou charger des photos"
                      aria-label="Choisir ou charger des photos"
                    >
                      <ImageIcon size={18} />
                    </button>
                  )}
                  {vocalDispo && (
                    <button
                      type="button"
                      className={"assistant-btn-icone" + (enEcoute ? " ecoute" : "")}
                      onClick={basculerMicro}
                      aria-label={enEcoute ? "Arrêter la dictée vocale" : "Dicter votre question"}
                      title={enEcoute ? "Arrêter la dictée" : "Parler au micro"}
                    >
                      {enEcoute ? <MicOff size={18} /> : <Mic size={18} />}
                    </button>
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    className="assistant-input"
                    placeholder={
                      enEcoute
                        ? "Je vous écoute…"
                        : assistantMode === "guide"
                        ? "Posez une question sur l'application…"
                        : photosJointes.length > 0
                        ? "Changer le fond, créer un post, une vidéo…"
                        : "Retouche photo, post, vidéo, musique…"
                    }
                    value={saisie}
                    onChange={(e) => setSaisie(e.target.value)}
                    disabled={chargement}
                  />
                  <button
                    type="submit"
                    className="assistant-btn-envoyer"
                    disabled={chargement || !saisie.trim()}
                  >
                    <Send size={15} />
                    <span>Envoyer</span>
                  </button>
                </form>
              </>
            )}

            {/* ==================== VUE MON STOCK PHOTOS ==================== */}
            {vue === "stock" && (
              <div className="assistant-stock-wrap">
                <input
                  ref={fileInputStockRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    importerFichiers(e.target.files, false);
                    e.target.value = "";
                  }}
                />

                <div className="assistant-stock-haut">
                  <button
                    type="button"
                    className="assistant-btn-ajouter"
                    onClick={() => fileInputStockRef.current?.click()}
                    disabled={importEnCours}
                  >
                    <Plus size={18} />
                    <span>
                      {importEnCours ? "Enregistrement…" : "Charger des photos dans mon stock"}
                    </span>
                  </button>
                  <p className="assistant-stock-aide">
                    Touchez 1 à 6 photos pour les retoucher, créer une publication ou une vidéo avec musique. Le bouton gomme permet d'estomper un détail au doigt.
                  </p>
                </div>

                <div className="assistant-stock-scroll">
                  <div className="assistant-stock-section-titre">
                    Mes photos enregistrées ({stockPhotos.length})
                  </div>

                  {stockPhotos.length === 0 ? (
                    <div className="assistant-stock-vide">
                      Aucune photo en stock pour le moment. Appuyez sur le bouton bordeaux ci-dessus pour charger vos photos !
                    </div>
                  ) : (
                    <div className="assistant-stock-grille">
                      {stockPhotos.map((ph) => {
                        const idx = photosJointes.findIndex((p) => p.id === ph.id);
                        const sel = idx >= 0;
                        return (
                          <div
                            key={ph.id}
                            className={"assistant-stock-item" + (sel ? " choisi" : "")}
                            onClick={() =>
                              basculerSelectionPhoto({
                                id: ph.id,
                                name: ph.name,
                                dataUrl: ph.dataUrl,
                              })
                            }
                          >
                            <img src={ph.dataUrl} alt={ph.name} />
                            {sel && <span className="assistant-stock-num">{idx + 1}</span>}
                            <button
                              type="button"
                              className="assistant-stock-gomme"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGommeSource({ src: ph.dataUrl, name: ph.name });
                              }}
                              aria-label="Gommer un détail sur cette photo"
                              title="Gommer / flouter un détail"
                            >
                              <Eraser size={12} />
                            </button>
                            <button
                              type="button"
                              className="assistant-stock-del"
                              onClick={(e) => {
                                e.stopPropagation();
                                supprimerPhotoDuStock(ph.id);
                              }}
                              aria-label="Supprimer cette photo du stock"
                              title="Supprimer du stock"
                            >
                              <Trash2 size={12} />
                            </button>
                            <div className="assistant-stock-nom">{ph.name}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {boutiquePhotos.length > 0 && (
                    <>
                      <div className="assistant-stock-section-titre" style={{ marginTop: 18 }}>
                        Photos déjà sur ma boutique ({boutiquePhotos.length})
                      </div>
                      <div className="assistant-stock-grille">
                        {boutiquePhotos.map((ph) => {
                          const idx = photosJointes.findIndex((p) => p.id === ph.id);
                          const sel = idx >= 0;
                          return (
                            <div
                              key={ph.id}
                              className={"assistant-stock-item" + (sel ? " choisi" : "")}
                              onClick={() => basculerSelectionPhoto(ph)}
                            >
                              <img src={ph.dataUrl} alt={ph.name} />
                              {sel && <span className="assistant-stock-num">{idx + 1}</span>}
                              <button
                                type="button"
                                className="assistant-stock-gomme"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setGommeSource({ src: ph.dataUrl, name: ph.name });
                                }}
                                aria-label="Gommer un détail sur cette photo"
                                title="Gommer / flouter un détail"
                              >
                                <Eraser size={12} />
                              </button>
                              <div className="assistant-stock-nom">{ph.name}</div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                <div className="assistant-stock-pied">
                  {photosJointes.length > 0 ? (
                    <button
                      type="button"
                      className="assistant-btn-utiliser"
                      onClick={() => setVue("chat")}
                    >
                      <Sparkles size={16} />
                      <span>
                        Utiliser {photosJointes.length} photo
                        {photosJointes.length > 1 ? "s" : ""} dans la discussion
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="assistant-btn-retour"
                      onClick={() => setVue("chat")}
                    >
                      ← Retour à la discussion
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ==================== VUE MUSIQUES ==================== */}
            {vue === "musique" && (
              <div className="assistant-stock-wrap">
                <input
                  ref={fileInputMusicRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    importerFichiersAudio(e.target.files);
                    e.target.value = "";
                  }}
                />

                <div className="assistant-stock-haut">
                  <button
                    type="button"
                    className="assistant-btn-ajouter"
                    onClick={() => fileInputMusicRef.current?.click()}
                    disabled={importAudioEnCours}
                  >
                    <Upload size={17} />
                    <span>
                      {importAudioEnCours
                        ? "Import en cours…"
                        : "Importer ma propre musique (.mp3 / .m4a / .wav)"}
                    </span>
                  </button>
                  <p className="assistant-stock-aide">
                    Choisissez un des 14 styles gratuits ou importez votre propre fichier audio. La musique choisie reste intégrée quand vous téléchargez la vidéo ☺
                  </p>
                </div>

                <div className="assistant-stock-scroll">
                  {stockMusiques.length > 0 && (
                    <>
                      <div className="assistant-stock-section-titre">
                        Mes musiques importées ({stockMusiques.length})
                      </div>
                      <div className="music-liste">
                        {stockMusiques.map((m) => {
                          const actif =
                            musiqueChoisie.kind === "custom" &&
                            musiqueChoisie.track.id === m.id;
                          const enLecture = previewPlayId === "custom-" + m.id;
                          return (
                            <div
                              key={m.id}
                              className={"music-ligne" + (actif ? " actif" : "")}
                              onClick={() => {
                                setMusiqueChoisie({ kind: "custom", track: m });
                                onToast?.(`Musique « ${m.name} » sélectionnée ☺`);
                              }}
                            >
                              <button
                                type="button"
                                className="music-play-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  ecouterMusiqueStock(m);
                                }}
                                aria-label={enLecture ? "Arrêter" : "Écouter"}
                              >
                                {enLecture ? <Square size={13} /> : <Play size={13} />}
                              </button>
                              <div className="music-info">
                                <div className="music-nom">{m.name}</div>
                                <div className="music-cat">
                                  Mon fichier audio{m.durationSec ? ` · ${m.durationSec}s` : ""}
                                </div>
                              </div>
                              {actif && <span className="music-check">✓ Choisie</span>}
                              <button
                                type="button"
                                className="music-del-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  supprimerMusiqueDuStock(m.id);
                                }}
                                aria-label="Supprimer cette musique"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <div
                    className="assistant-stock-section-titre"
                    style={{ marginTop: stockMusiques.length ? 16 : 0 }}
                  >
                    14 styles intégrés (100 % gratuits & libres de droits)
                  </div>
                  <div className="music-liste">
                    {BUILTIN_MUSIC_STYLES.map((st) => {
                      const actif =
                        musiqueChoisie.kind === "builtin" && musiqueChoisie.mood === st.id;
                      const enLecture = previewPlayId === "builtin-" + st.id;
                      return (
                        <div
                          key={st.id}
                          className={"music-ligne" + (actif ? " actif" : "")}
                          onClick={() => {
                            setMusiqueChoisie({ kind: "builtin", mood: st.id });
                            onToast?.(`Style « ${st.label} » sélectionné ☺`);
                          }}
                        >
                          <button
                            type="button"
                            className="music-play-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              ecouterStyle(st.id);
                            }}
                            aria-label={enLecture ? "Arrêter" : "Écouter l'extrait"}
                          >
                            {enLecture ? <Square size={13} /> : <Play size={13} />}
                          </button>
                          <div className="music-info">
                            <div className="music-nom">
                              {st.label}
                            </div>
                            <div className="music-cat">{st.category}</div>
                          </div>
                          {actif && <span className="music-check">✓ Choisie</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="assistant-stock-pied">
                  <button
                    type="button"
                    className="assistant-btn-utiliser"
                    onClick={() => {
                      stopPreviewAudio();
                      setVue("chat");
                    }}
                  >
                    <Check size={16} />
                    <span>Valider ({labelMusiqueActive})</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {gommeSource && (
        <PhotoEraserModal
          src={gommeSource.src}
          onClose={() => setGommeSource(null)}
          onSave={validerGomme}
        />
      )}
    </>
  );
}
