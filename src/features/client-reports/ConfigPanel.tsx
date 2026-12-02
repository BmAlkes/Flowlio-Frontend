import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { defaultConfig, errorCode, LANGUAGES, SECTIONS, usePreviewReport, useSaveReport, useSendTest, type Preview, type ProjectRow, type ReportConfig } from "./api";

const selectClass = "h-9 rounded-md border border-border bg-background px-2 text-sm";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The e-mail exactly as rendered, isolated from the app (no scripts, no access to the page). */
export function EmailFrame({ html, title }: { html: string; title: string }) {
  return <iframe title={title} sandbox="" srcDoc={html} className="h-[70vh] w-full rounded-lg border border-border bg-white" />;
}

export function ConfigPanel({ row, members }: { row: ProjectRow; members: { id: string; name: string }[] }) {
  const { t, i18n } = useTranslation();
  const [config, setConfig] = useState<ReportConfig>(() => defaultConfig(row, i18n.language));
  const [email, setEmail] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const save = useSaveReport();
  const previewReport = usePreviewReport();
  const sendTest = useSendTest();
  useEffect(() => { setConfig(defaultConfig(row, i18n.language)); setEmail(""); }, [row, i18n.language]);

  const change = (next: Partial<ReportConfig>) => setConfig(current => ({ ...current, ...next }));
  const addEmail = () => {
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value)) { toast.error(t("clientReports.errors.badEmail")); return; }
    if (config.recipients.length >= 10) { toast.error(t("clientReports.errors.tooManyRecipients")); return; }
    if (!config.recipients.includes(value)) change({ recipients: [...config.recipients, value] });
    setEmail("");
  };
  const persist = async () => {
    try {
      await save.mutateAsync({ projectId: row.projectId, config });
      toast.success(t(config.enabled ? "clientReports.savedOn" : "clientReports.savedOff"));
    } catch (error) {
      toast.error(t(errorCode(error) === "NO_RECIPIENTS" ? "clientReports.errors.noRecipients" : "clientReports.errors.generic"));
    }
  };
  const showPreview = async () => {
    try { setPreview(await previewReport.mutateAsync({ projectId: row.projectId, language: config.language, sections: config.sections })); }
    catch { toast.error(t("clientReports.errors.generic")); }
  };
  const test = async () => {
    try { const result = await sendTest.mutateAsync({ projectId: row.projectId, language: config.language, sections: config.sections }); toast.success(t("clientReports.testSent", { email: result.sentTo })); }
    catch { toast.error(t("clientReports.errors.testFailed")); }
  };
  const weekdays = Array.from({ length: 7 }, (_, day) => new Date(Date.UTC(2026, 10, 1 + day)).toLocaleDateString(i18n.language, { weekday: "long", timeZone: "UTC" }));

  return (
    <section aria-labelledby="report-config-title" className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("clientReports.config")}</p>
        <h2 id="report-config-title" className="text-lg font-semibold">{row.projectName}</h2>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium">
        <input type="checkbox" className="size-4 accent-[#1797b9]" checked={config.enabled} onChange={event => change({ enabled: event.target.checked })} />
        {t("clientReports.enabled")}
      </label>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{t("clientReports.day")}
          <select className={selectClass} value={config.weekday} onChange={event => change({ weekday: Number(event.target.value) })}>
            {[1, 2, 3, 4, 5, 6, 0].map(day => <option key={day} value={day}>{weekdays[day]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{t("clientReports.hour")}
          <select className={selectClass} value={config.hour} onChange={event => change({ hour: Number(event.target.value) })}>
            {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{`${String(hour).padStart(2, "0")}:00`}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{t("clientReports.language")}
          <select className={selectClass} value={config.language} onChange={event => change({ language: event.target.value as ReportConfig["language"] })}>
            {LANGUAGES.map(language => <option key={language} value={language}>{t(`clientReports.languages.${language}`)}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t("clientReports.timezone", { zone: config.timezone })}</p>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{t("clientReports.recipients")}</p>
        <div className="flex flex-wrap gap-1.5">
          {config.recipients.map(address => (
            <span key={address} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs">{address}
              <button type="button" aria-label={t("clientReports.removeRecipient", { email: address })} onClick={() => change({ recipients: config.recipients.filter(item => item !== address) })}><X className="size-3" aria-hidden="true" /></button>
            </span>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={event => { event.preventDefault(); addEmail(); }}>
          <Input type="email" aria-label={t("clientReports.addRecipient")} placeholder={t("clientReports.addRecipient")} value={email} onChange={event => setEmail(event.target.value)} />
          <Button type="submit" variant="outline">{t("clientReports.add")}</Button>
        </form>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">{t("clientReports.sectionsTitle")}</legend>
        {SECTIONS.map(section => (
          <label key={section} className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-[#1797b9]" checked={config.sections[section]} onChange={event => change({ sections: { ...config.sections, [section]: event.target.checked } })} />
            <span><span className="block font-medium">{t(`clientReports.sections.${section}`)}</span><span className="block text-xs text-muted-foreground">{t(`clientReports.sections.${section}Hint`)}</span></span>
          </label>
        ))}
      </fieldset>

      <div className="space-y-2 rounded-lg bg-[#eb6834]/10 p-3">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-[#1797b9]" checked={config.review} onChange={event => change({ review: event.target.checked })} />
          <span><span className="block font-medium">{t("clientReports.review")}</span><span className="block text-xs text-[#8a3a12] dark:text-[#f4a27c]">{t("clientReports.reviewHint")}</span></span>
        </label>
        {config.review && (
          <label className="flex items-center gap-2 text-xs font-medium">{t("clientReports.reviewer")}
            <select className={selectClass} value={config.reviewerId ?? ""} onChange={event => change({ reviewerId: event.target.value || null })}>
              <option value="">{t("clientReports.reviewerMe")}</option>
              {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={save.isPending} onClick={() => void persist()}>{t("clientReports.save")}</Button>
        <Button variant="outline" disabled={previewReport.isPending} onClick={() => void showPreview()}>{t("clientReports.preview")}</Button>
        <Button variant="outline" disabled={sendTest.isPending} onClick={() => void test()}>{t("clientReports.sendTest")}</Button>
      </div>

      <Dialog open={!!preview} onOpenChange={value => !value && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{preview?.subject}</DialogTitle>
            <DialogDescription>{t(preview?.empty ? "clientReports.previewEmpty" : "clientReports.previewHint")}</DialogDescription>
          </DialogHeader>
          {preview && <EmailFrame html={preview.html} title={t("clientReports.preview")} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
