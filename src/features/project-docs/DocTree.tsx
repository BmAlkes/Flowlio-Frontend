import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { DocSummary } from "./api";
import { DOC_TEMPLATES, type DocTemplate } from "./templates";

type Create = (input: { title: string; parentId: string | null; template: DocTemplate }) => Promise<void>;

/** Pages of the project, two levels deep, with search and a "new page" dialog. */
export function DocTree({ docs, selectedId, canEdit, onSelect, onCreate, onDelete, creating }: {
  docs: DocSummary[]; selectedId: string | null; canEdit: boolean; creating: boolean;
  onSelect: (id: string) => void; onCreate: Create; onDelete: (doc: DocSummary) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [template, setTemplate] = useState<DocTemplate>("blank");
  const term = query.trim().toLowerCase();
  const roots = docs.filter(doc => !doc.parentId);
  const childrenOf = (id: string) => docs.filter(doc => doc.parentId === id);
  const matches = (doc: DocSummary) => !term || doc.title.toLowerCase().includes(term);

  const item = (doc: DocSummary, nested: boolean) => (
    <li key={doc.id} className="group relative">
      <button type="button" aria-current={doc.id === selectedId ? "page" : undefined} onClick={() => onSelect(doc.id)}
        className={`flex w-full items-center gap-2 rounded-md py-1.5 pe-8 text-start text-sm ${nested ? "ps-7" : "ps-2"} ${doc.id === selectedId ? "bg-[#1797b9]/15 font-semibold text-[#0b4a5b] dark:text-[#7fd0e6]" : "hover:bg-muted"}`}>
        <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{doc.title}</span>
        {doc.visibility === "client" && <span className="rounded-full bg-[#eb6834]/15 px-1.5 text-[11px] text-[#8a3a12] dark:text-[#f4a27c]">{t("projectDocs.clientBadge")}</span>}
      </button>
      {canEdit && (
        <Button type="button" variant="ghost" size="icon" className="absolute end-0.5 top-0.5 size-7 opacity-0 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100" aria-label={t("projectDocs.delete", { title: doc.title })} onClick={() => onDelete(doc)}>
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      )}
    </li>
  );

  const submit = async () => {
    await onCreate({ title: title.trim() || t(`projectDocs.templates.${template}.title`), parentId: parentId || null, template });
    setOpen(false);
  };

  return (
    <nav aria-label={t("projectDocs.pages")} className="space-y-2 rounded-xl border border-border bg-card p-3">
      <Input aria-label={t("projectDocs.search")} placeholder={t("projectDocs.search")} value={query} onChange={event => setQuery(event.target.value)} />
      <ul className="space-y-0.5">
        {roots.map(root => {
          const kids = childrenOf(root.id).filter(matches);
          if (!matches(root) && !kids.length) return null;
          return [item(root, false), ...kids.map(kid => item(kid, true))];
        })}
      </ul>
      {!docs.length && <p className="px-2 text-sm text-muted-foreground">{t(canEdit ? "projectDocs.emptyTeam" : "projectDocs.emptyClient")}</p>}
      {canEdit && (
        <Button type="button" variant="ghost" className="w-full justify-start text-[#0f6f8a] dark:text-[#7fd0e6]" onClick={() => { setTitle(""); setParentId(""); setTemplate("blank"); setOpen(true); }}>
          <Plus className="size-4" aria-hidden="true" />{t("projectDocs.newPage")}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form className="space-y-4" onSubmit={event => { event.preventDefault(); void submit(); }}>
            <DialogHeader>
              <DialogTitle>{t("projectDocs.newPage")}</DialogTitle>
              <DialogDescription>{t("projectDocs.newPageHint")}</DialogDescription>
            </DialogHeader>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">{t("projectDocs.template")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {DOC_TEMPLATES.map(id => (
                  <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${template === id ? "border-[#1797b9] bg-[#1797b9]/5" : "border-border"}`}>
                    <input type="radio" name="doc-template" className="size-4 accent-[#1797b9]" checked={template === id} onChange={() => setTemplate(id)} />
                    {t(`projectDocs.templates.${id}.title`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("projectDocs.pageTitle")}</span>
              <Input maxLength={200} value={title} placeholder={t(`projectDocs.templates.${template}.title`)} onChange={event => setTitle(event.target.value)} /></label>
            {roots.length > 0 && (
              <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("projectDocs.inside")}</span>
                <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={parentId} onChange={event => setParentId(event.target.value)}>
                  <option value="">{t("projectDocs.topLevel")}</option>
                  {roots.map(root => <option key={root.id} value={root.id}>{root.title}</option>)}
                </select>
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("projectDocs.cancel")}</Button>
              <Button type="submit" disabled={creating}>{t("projectDocs.create")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </nav>
  );
}
