import type { CreatorDesignState } from "./creatorTemplates2027";
import type { PhotoBgCustomOptions, PhotoBgSceneId } from "./freePhotoBgEngine";

export interface LiveStudioPatch extends Partial<CreatorDesignState> {
  clearPhoto?: boolean;
  clearAccessories?: boolean;
  /** Optional relative delta for textScale (e.g., +0.18 or -0.18) */
  textScaleDelta?: number;
}

export interface LiveStudioPhotoEdit {
  action: "replace_background" | "remove_background";
  scene: PhotoBgSceneId;
  customTopColor?: string;
  customBottomColor?: string;
  sparkles?: boolean;
}

export interface LiveStudioSnapshot {
  mode: "photo" | "reel";
  hasPhoto: boolean;
  canvasScreenshotDataUrl: string | null;
  rawPhotoUrls: string[];
  designSummary: {
    mode: "photo" | "reel";
    format: CreatorDesignState["format"];
    templateId: CreatorDesignState["templateId"];
    palette: CreatorDesignState["palette"];
    fontStyle: CreatorDesignState["fontStyle"];
    align: CreatorDesignState["align"];
    kicker: string;
    title: string;
    subtitle: string;
    badge: string;
    cta: string;
    showLogo: boolean;
    brandText: string;
    hideCardBg: boolean;
    textColor: string;
    textScale: number;
    filterId: CreatorDesignState["filterId"];
    hasPhoto: boolean;
    accessoriesCount: number;
    accessoriesTexts: string[];
  };
}

export interface LiveStudioController {
  getSnapshot: () => LiveStudioSnapshot;
  applyLiveEdit: (
    patch?: LiveStudioPatch | null,
    photoEdit?: LiveStudioPhotoEdit | null,
    onProgress?: (pct: number, label: string) => void
  ) => Promise<{ updatedScreenshot: string | null; appliedBg: boolean }>;
}

let activeController: LiveStudioController | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function registerLiveStudioController(controller: LiveStudioController | null): void {
  activeController = controller;
  emitChange();
}

export function getLiveStudioController(): LiveStudioController | null {
  return activeController;
}

export function subscribeLiveStudio(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clampTextScale(val: number): number {
  return Math.max(0.6, Math.min(1.8, Math.round(val * 100) / 100));
}

export function buildPhotoCustomOpts(
  photoEdit?: LiveStudioPhotoEdit | null
): PhotoBgCustomOptions | undefined {
  if (!photoEdit || photoEdit.scene !== "custom") return undefined;
  return {
    topColor: photoEdit.customTopColor,
    bottomColor: photoEdit.customBottomColor,
    sparkles: Boolean(photoEdit.sparkles),
  };
}
