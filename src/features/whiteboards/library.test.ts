import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/configs/axios.config", () => ({ axios: api }));
const { libraryAdapter, libraryKey, mergeLibraries } = await import("./library");

const item = (id: string) => ({ id, status: "unpublished", created: 1, elements: [] });
const server = (items: unknown[], revision: number, canEdit = true) => ({ data: { data: { items, revision, canEdit } } });

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });

describe("shared whiteboard library", () => {
  it("loads the team library and moves what this browser kept locally to the server once", async () => {
    localStorage.setItem(libraryKey("org"), JSON.stringify([item("local")]));
    api.get.mockResolvedValue(server([item("team")], 3));
    api.put.mockResolvedValue({ data: { data: { revision: 4 } } });
    const adapter = libraryAdapter("org");
    const loaded = await adapter.load({ source: "load" } as never);
    expect((loaded?.libraryItems as unknown as { id: string }[]).map(i => i.id)).toEqual(["team", "local"]);
    expect(api.put).toHaveBeenCalledWith("/whiteboards/library", { items: [item("team"), item("local")], revision: 3 });
    expect(localStorage.getItem(libraryKey("org"))).toBeNull();
    await adapter.save({ libraryItems: [item("team")] } as never);
    expect(api.put).toHaveBeenLastCalledWith("/whiteboards/library", { items: [item("team")], revision: 4 });
  });

  it("when someone saved first, keeps their additions, applies our removals and retries", async () => {
    api.get.mockResolvedValueOnce(server([item("a"), item("b")], 1));
    const adapter = libraryAdapter("org");
    await adapter.load({ source: "load" } as never);
    api.put.mockRejectedValueOnce({ response: { status: 409 } }).mockResolvedValueOnce({ data: { data: { revision: 3 } } });
    api.get.mockResolvedValueOnce(server([item("a"), item("b"), item("theirs")], 2));
    await adapter.save({ libraryItems: [item("a"), item("mine")] } as never);
    expect(api.put).toHaveBeenLastCalledWith("/whiteboards/library", { items: [item("a"), item("mine"), item("theirs")], revision: 2 });
  });

  it("viewers never write, and a failed load falls back to this browser", async () => {
    api.get.mockResolvedValueOnce(server([item("a")], 1, false));
    const viewer = libraryAdapter("org");
    await viewer.load({ source: "load" } as never);
    await viewer.save({ libraryItems: [] } as never);
    expect(api.put).not.toHaveBeenCalled();
    localStorage.setItem(libraryKey("org"), JSON.stringify([item("offline")]));
    api.get.mockRejectedValueOnce(new Error("offline"));
    expect(((await libraryAdapter("org").load({ source: "load" } as never))?.libraryItems as unknown as { id: string }[])[0].id).toBe("offline");
  });

  it("merge keeps mine first and drops what was removed", () => {
    expect(mergeLibraries([item("x")], [item("x"), item("y"), item("z")], new Set(["z"])).map(i => i.id)).toEqual(["x", "y"]);
  });
});
