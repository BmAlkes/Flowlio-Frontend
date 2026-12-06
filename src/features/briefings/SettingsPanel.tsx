import { useTranslation } from "react-i18next";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { publicUrl, type BriefingForm, type FormDetail } from "./api";

type Settings = Pick<BriefingForm, "destination" | "notifyUserIds">;

/** Where the link lives and what happens to each answer. */
export function SettingsPanel({ form, value, onChange, readOnly }: { form: FormDetail; value: Settings; onChange: (value: Settings) => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const link = publicUrl(form.orgSlug, form.slug);
  const published = form.status === "published";
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success(t("briefings.settings.copied")); } catch { toast.error(t("briefings.settings.copyFailed")); }
  };
  const toggleMember = (id: string, checked: boolean) =>
    onChange({ ...value, notifyUserIds: checked ? [...value.notifyUserIds, id] : value.notifyUserIds.filter(item => item !== id) });

  return (
    <div className="space-y-4">
      <section aria-labelledby="briefing-link" className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 id="briefing-link" className="text-sm font-semibold">{t("briefings.settings.link")}</h2>
        <div className="flex gap-2">
          <output className="min-w-0 flex-1 truncate rounded-md border border-border bg-muted/50 px-3 py-2 text-sm" title={link}>{link}</output>
          <Button type="button" variant="outline" size="icon" aria-label={t("briefings.settings.copy")} onClick={() => void copy()}><Copy className="size-4" aria-hidden="true" /></Button>
          {published && (
            <Button asChild variant="outline" size="icon">
              <a href={link} target="_blank" rel="noreferrer" aria-label={t("briefings.settings.open")}><ExternalLink className="size-4" aria-hidden="true" /></a>
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{t(published ? "briefings.settings.linkHint" : "briefings.settings.draftHint")}</p>
      </section>

      <fieldset className="space-y-3 rounded-xl border border-border bg-card p-4" disabled={readOnly}>
        <legend className="sr-only">{t("briefings.settings.whenAnswered")}</legend>
        <p aria-hidden="true" className="text-sm font-semibold">{t("briefings.settings.whenAnswered")}</p>
        {(["lead", "project"] as const).map(option => (
          <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${value.destination === option ? "border-[#1797b9] bg-[#1797b9]/5" : "border-border"}`}>
            <input type="radio" name="briefing-destination" className="mt-1 size-4 accent-[#1797b9]" checked={value.destination === option} onChange={() => onChange({ ...value, destination: option })} />
            <span><span className="block font-medium">{t(`briefings.settings.destination.${option}`)}</span><span className="block text-muted-foreground">{t(`briefings.settings.destination.${option}Hint`)}</span></span>
          </label>
        ))}
        <p className="text-xs text-muted-foreground">{t("briefings.settings.planHint")}</p>
      </fieldset>

      <fieldset className="space-y-2 rounded-xl border border-border bg-card p-4" disabled={readOnly}>
        <legend className="sr-only">{t("briefings.settings.notify")}</legend>
        <p aria-hidden="true" className="text-sm font-semibold">{t("briefings.settings.notify")}</p>
        {form.members.map(member => (
          <label key={member.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[#1797b9]" checked={value.notifyUserIds.includes(member.id)} onChange={event => toggleMember(member.id, event.target.checked)} />
            {member.name}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
