import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isPdf, pageImage, type Comment, type Version } from "./api";

export type Draft = { x: number; y: number };

/** Pin marker: the teardrop from the mockup, teal while open and green once resolved. */
export function PinMarker({ number, resolved, active, onClick, label }: { number: number; resolved: boolean; active?: boolean; onClick?: () => void; label: string }) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={event => { event.stopPropagation(); onClick?.(); }}
      className={`grid size-8 place-items-center rounded-[50%_50%_50%_4px] border-2 border-white text-sm font-bold text-white shadow-md transition-transform ${resolved ? "bg-[#15803d]" : "bg-[#1797b9]"} ${active ? "scale-110 ring-2 ring-[#1797b9]/40" : ""}`}>
      {number}
    </button>
  );
}

/**
 * The file with its pins. Clicking (or Enter on the focused file) places a new pin when commenting is allowed.
 * Coordinates are stored as fractions of the image, so pins stay put at any size.
 */
export function ProofCanvas({ version, page, pins, activeId, canPin, draft, onDraft, onSelect, onSubmitDraft, showInternalToggle, submitting }: {
  version: Version; page: number; pins: Comment[]; activeId: string | null; canPin: boolean; draft: Draft | null;
  onDraft: (draft: Draft | null) => void; onSelect: (id: string) => void; onSubmitDraft: (body: string, visibility: "internal" | "client") => void;
  showInternalToggle: boolean; submitting: boolean;
}) {
  const { t } = useTranslation();
  const frame = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const src = isPdf(version.mimeType) ? pageImage(version.fileUrl, page) : version.fileUrl;

  const place = (event: MouseEvent<HTMLDivElement>) => {
    if (!canPin || !frame.current) return;
    const box = frame.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    setBody("");
    onDraft({ x, y });
  };
  const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (canPin && (event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) { event.preventDefault(); setBody(""); onDraft({ x: 0.5, y: 0.5 }); }
  };
  const near = (value: number) => (value > 0.6 ? "end" : "start");

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-muted/40">
      <div ref={frame} role={canPin ? "button" : undefined} tabIndex={canPin ? 0 : undefined} aria-label={canPin ? t("proofing.canvas.placeHint") : undefined}
        onClick={place} onKeyDown={keyboard} className={`relative mx-auto w-full ${canPin ? "cursor-crosshair" : ""} focus-visible:outline-2 focus-visible:outline-[#1797b9]`}>
        {!loaded && <div className="flex min-h-80 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("proofing.loading")} /></div>}
        <img src={src} alt={t("proofing.canvas.alt", { name: version.fileName, version: version.number })} draggable={false} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)}
          className={`block h-auto w-full select-none ${loaded ? "" : "absolute opacity-0"}`} />
        {loaded && pins.map(pin => (
          <div key={pin.id} className="absolute -translate-y-full" style={{ left: `${(pin.x ?? 0) * 100}%`, top: `${(pin.y ?? 0) * 100}%` }}>
            <PinMarker number={pin.number ?? 0} resolved={pin.status === "resolved"} active={pin.id === activeId} onClick={() => onSelect(pin.id)}
              label={t(pin.status === "resolved" ? "proofing.canvas.pinResolved" : "proofing.canvas.pinOpen", { number: pin.number })} />
          </div>
        ))}
        {loaded && draft && (
          <div className="absolute z-10" style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%` }} onClick={event => event.stopPropagation()}>
            <div className="-translate-y-full"><PinMarker number={(pins.reduce((max, pin) => Math.max(max, pin.number ?? 0), 0) || 0) + 1} resolved={false} active label={t("proofing.canvas.newPin")} /></div>
            <form className={`absolute top-1 w-72 max-w-[80vw] space-y-2 rounded-xl border border-border bg-popover p-3 text-sm shadow-xl ${near(draft.x) === "end" ? "end-0" : "start-0"} ${draft.y > 0.7 ? "bottom-10 top-auto" : ""}`}
              onSubmit={event => { event.preventDefault(); if (body.trim()) onSubmitDraft(body.trim(), internal ? "internal" : "client"); }}>
              <label className="flex flex-col gap-1 font-medium">{t("proofing.canvas.commentHere")}
                <textarea autoFocus rows={3} maxLength={4000} value={body} onChange={event => setBody(event.target.value)} className="rounded-md border border-border bg-background p-2 font-normal"
                  onKeyDown={event => { if (event.key === "Escape") onDraft(null); }} />
              </label>
              {showInternalToggle && (
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" className="size-4 accent-[#1797b9]" checked={internal} onChange={event => setInternal(event.target.checked)} />{t("proofing.canvas.internal")}</label>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => onDraft(null)}>{t("proofing.cancel")}</Button>
                <Button type="submit" size="sm" className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={!body.trim() || submitting}>{submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{t("proofing.canvas.submit")}</Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
