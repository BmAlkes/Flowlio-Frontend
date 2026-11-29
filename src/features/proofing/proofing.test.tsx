import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { pageImage } from "./api";
import { ProofCanvas } from "./ProofCanvas";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string, options?: Record<string, unknown>) => (options?.number !== undefined ? `${key}:${options.number}` : key) }) }));

const version = { id: "v1", number: 1, fileUrl: "https://res.cloudinary.com/demo/image/upload/v1/proofs/home.png", fileName: "home.png", mimeType: "image/png", pageCount: 1, createdAt: "", uploadedByName: null, decision: null, decidedAt: null, decidedByName: null, decisionNote: null };
const pin = { id: "c1", versionId: "v1", parentId: null, number: 1, x: 0.5, y: 0.25, page: 1, body: "Trocar foto", authorKind: "client" as const, authorName: "Marcos", authorId: "m", visibility: "client" as const, status: "open" as const, taskId: null, createdAt: "", resolvedAt: null };

describe("proofing", () => {
  it("renders a PDF page through Cloudinary and leaves other hosts alone", () => {
    expect(pageImage("https://res.cloudinary.com/demo/image/upload/v1/proofs/menu.pdf", 3)).toBe("https://res.cloudinary.com/demo/image/upload/pg_3/v1/proofs/menu.pdf".replace(".pdf", ".jpg"));
    expect(pageImage("https://example.com/menu.pdf", 2)).toBe("https://example.com/menu.pdf");
  });

  it("places a pin where the person clicks, as a fraction of the image, and submits the comment", () => {
    const onDraft = vi.fn();
    const onSubmit = vi.fn();
    const { rerender } = render(<ProofCanvas version={version} page={1} pins={[pin]} activeId={null} canPin draft={null} onDraft={onDraft} onSelect={vi.fn()} onSubmitDraft={onSubmit} showInternalToggle submitting={false} />);
    const image = screen.getByAltText("proofing.canvas.alt");
    fireEvent.load(image);
    expect(screen.getByRole("button", { name: "proofing.canvas.pinOpen:1" }).parentElement).toHaveStyle({ left: "50%", top: "25%" });

    const area = screen.getByRole("button", { name: "proofing.canvas.placeHint" });
    vi.spyOn(area, "getBoundingClientRect").mockReturnValue({ left: 100, top: 50, width: 400, height: 200, right: 500, bottom: 250, x: 100, y: 50, toJSON: () => ({}) });
    fireEvent.click(area, { clientX: 200, clientY: 150 });
    expect(onDraft).toHaveBeenCalledWith({ x: 0.25, y: 0.5 });

    rerender(<ProofCanvas version={version} page={1} pins={[pin]} activeId={null} canPin draft={{ x: 0.25, y: 0.5 }} onDraft={onDraft} onSelect={vi.fn()} onSubmitDraft={onSubmit} showInternalToggle submitting={false} />);
    expect(screen.getByRole("button", { name: "proofing.canvas.newPin" })).toHaveTextContent("2");
    fireEvent.change(screen.getByLabelText("proofing.canvas.commentHere"), { target: { value: "Logo maior" } });
    fireEvent.click(screen.getByLabelText("proofing.canvas.internal"));
    fireEvent.click(screen.getByRole("button", { name: "proofing.canvas.submit" }));
    expect(onSubmit).toHaveBeenCalledWith("Logo maior", "internal");
  });

  it("read-only viewers cannot place pins", () => {
    render(<ProofCanvas version={version} page={1} pins={[]} activeId={null} canPin={false} draft={null} onDraft={vi.fn()} onSelect={vi.fn()} onSubmitDraft={vi.fn()} showInternalToggle={false} submitting={false} />);
    expect(screen.queryByRole("button", { name: "proofing.canvas.placeHint" })).toBeNull();
  });
});
