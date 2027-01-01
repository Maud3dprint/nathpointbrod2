import { CreatorDesignState } from "./creatorTemplates2027";
import { ReelClip, ReelRhythm, ReelTransition, ReelVisualStyle } from "./reelMontageEngine";

export interface SavedPublicationDraft {
  id: string;
  title: string;
  mode: "photo" | "reel";
  design: CreatorDesignState;
  clips: ReelClip[];
  reelStyle: ReelVisualStyle;
  rhythm: ReelRhythm;
  transition: ReelTransition;
  includeOutro: boolean;
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = "npb_publication_drafts_v1";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

function openDraftsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Stockage local indisponible."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Impossible d'ouvrir les brouillons."));
  });
}

export async function listPublicationDrafts(): Promise<SavedPublicationDraft[]> {
  try {
    const db = await openDraftsDb();
    return await new Promise<SavedPublicationDraft[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedPublicationDraft[]) || [];
        items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function savePublicationDraft(draft: SavedPublicationDraft): Promise<void> {
  try {
    const db = await openDraftsDb();
    // Strip transient blob: URLs from video clips so IndexedDB never keeps dead object URLs
    const sanitizedClips: ReelClip[] = (draft.clips || []).map((c) => {
      if (c.kind === "video" && c.src.startsWith("blob:")) {
        return {
          ...c,
          kind: "photo" as const,
          src: c.thumbUrl || "",
        };
      }
      return c;
    }).filter((c) => Boolean(c.src));

    const payload: SavedPublicationDraft = {
      ...draft,
      clips: sanitizedClips,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore quota / private-browsing errors silently
  }
}

export async function deletePublicationDraft(id: string): Promise<void> {
  try {
    const db = await openDraftsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
