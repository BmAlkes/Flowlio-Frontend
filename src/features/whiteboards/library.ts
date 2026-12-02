import type { LibraryPersistenceAdapter } from "@excalidraw/excalidraw/data/library";
import { axios } from "@/configs/axios.config";

/**
 * The whiteboard library ("Library" panel, items added from libraries.excalidraw.com) is shared by the whole team
 * and kept on the server. Items an earlier version kept in this browser are moved there once.
 */
export const libraryKey = (scope: string) => `flowlio:whiteboard-library:${scope}`;

type Item = { id: string; [key: string]: unknown };
type Stored = { items: Item[]; revision: number; canEdit: boolean };

const fetchLibrary = async () => (await axios.get<{ data: Stored }>("/whiteboards/library")).data.data;
const put = async (items: readonly Item[], revision: number) => (await axios.put<{ data: { revision: number } }>("/whiteboards/library", { items, revision })).data.data.revision;
const conflict = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 409;

function readLocal(scope: string): Item[] {
  try {
    const raw = localStorage.getItem(libraryKey(scope));
    return raw ? (JSON.parse(raw) as Item[]) : [];
  } catch {
    return [];
  }
}

/** Items in `mine` win; items only on the server (added by someone else meanwhile) are kept unless `removed`. */
export function mergeLibraries(mine: readonly Item[], theirs: readonly Item[], removed: ReadonlySet<string>) {
  const ids = new Set(mine.map(item => item.id));
  return [...mine, ...theirs.filter(item => !ids.has(item.id) && !removed.has(item.id))];
}

export function libraryAdapter(scope: string): LibraryPersistenceAdapter {
  let revision = 0;
  let canEdit = false;
  let known = new Set<string>();

  return {
    async load() {
      try {
        const stored = await fetchLibrary();
        revision = stored.revision;
        canEdit = stored.canEdit;
        let items = stored.items;
        const local = readLocal(scope);
        if (local.length && canEdit) {
          items = mergeLibraries(stored.items, local, new Set());
          try {
            revision = await put(items, revision);
            localStorage.removeItem(libraryKey(scope));
          } catch {
            // The local copy stays and is tried again next time.
          }
        }
        known = new Set(items.map(item => item.id));
        return { libraryItems: items as never };
      } catch {
        return { libraryItems: readLocal(scope) as never };
      }
    },
    async save({ libraryItems }) {
      if (!canEdit) return;
      const mine = libraryItems as unknown as Item[];
      const removed = new Set([...known].filter(id => !mine.some(item => item.id === id)));
      try {
        revision = await put(mine, revision);
        known = new Set(mine.map(item => item.id));
      } catch (error) {
        if (!conflict(error)) throw error;
        // Someone else saved first: keep their additions, apply ours on top, and try once more.
        const stored = await fetchLibrary();
        const merged = mergeLibraries(mine, stored.items, removed);
        revision = await put(merged, stored.revision);
        known = new Set(merged.map(item => item.id));
      }
    },
  };
}
