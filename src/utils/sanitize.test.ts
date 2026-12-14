import { afterEach, describe, expect, it, vi } from "vitest";
import { openExternal } from "./sanitize";

describe("openExternal", () => {
  afterEach(() => vi.restoreAllMocks());

  it("opens http(s) and blob URLs without an opener", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    openExternal("https://res.cloudinary.com/x/file.pdf");
    openExternal("blob:http://localhost/abc");
    expect(open).toHaveBeenNthCalledWith(1, "https://res.cloudinary.com/x/file.pdf", "_blank", "noopener,noreferrer");
    expect(open).toHaveBeenNthCalledWith(2, "blob:http://localhost/abc", "_blank", "noopener,noreferrer");
  });

  it("refuses script and data URLs and empty values", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    openExternal("javascript:alert(1)");
    openExternal("data:text/html,<script>alert(1)</script>");
    openExternal("");
    openExternal(undefined);
    expect(open).not.toHaveBeenCalled();
  });
});
