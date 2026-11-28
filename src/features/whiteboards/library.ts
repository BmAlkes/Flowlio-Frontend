import type { LibraryPersistenceAdapter } from "@excalidraw/excalidraw/data/library";

/**
 * Where the whiteboard library ("Library" panel, items added from libraries.excalidraw.com) is kept:
 * this browser, per organization, so it survives reloads and board changes.
 */
export const libraryKey = (scope: string) => `flowlio:whiteboard-library:${scope}`;

export function libraryAdapter(scope: string): LibraryPersistenceAdapter {
  return {
    load() {
      try {
        const raw = localStorage.getItem(libraryKey(scope));
        return raw ? { libraryItems: JSON.parse(raw) } : null;
      } catch {
        return null;
      }
    },
    save({ libraryItems }) {
      try {
        localStorage.setItem(libraryKey(scope), JSON.stringify(libraryItems));
      } catch {
        // Storage full or blocked: the library still works until the page reloads.
      }
    },
  };
}
