import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Check, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorCode, FILE_ACCEPT, LIMITS, usePublicBriefing, useSubmitBriefing, type Question } from "@/features/briefings/api";

type Picked = { name: string; data: string; size: number };
const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});
const fieldClass = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[15px]";

/** The form a prospect opens from the agency's link. No account, no Flowlio chrome beyond a small footer. */
export default function PublicBriefingPage() {
  const { orgSlug = "", slug = "" } = useParams();
  const { t } = useTranslation();
  const { data: form, isLoading, isError } = usePublicBriefing(orgSlug, slug);
  const submit = useSubmitBriefing(orgSlug, slug);
  const [step, setStep] = useState(0);
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [files, setFiles] = useState<Record<string, Picked[]>>({});
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (form) document.title = `${form.title} · ${form.organizationName}`; }, [form]);
  useEffect(() => { top.current?.focus(); }, [step, done]);

  if (isLoading) return <main className="flex min-h-screen items-center justify-center bg-[#eef3f6]"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("briefings.public.loading")} /></main>;
  if (isError || !form) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#eef3f6] p-4 text-center">
        <div className="max-w-md space-y-2"><h1 className="text-xl font-semibold">{t("briefings.public.notFound")}</h1><p className="text-sm text-muted-foreground">{t("briefings.public.notFoundHint")}</p></div>
      </main>
    );
  }

  const steps = form.steps;
  const last = step === steps.length - 1;
  const current = steps[step];
  const allFiles = Object.values(files).flat();
  const empty = (q: Question) => q.type === "file" ? !(files[q.id]?.length) : (() => { const v = answers[q.id]; return v === undefined || (Array.isArray(v) ? !v.length : !v.trim()); })();

  const validate = () => {
    if (step === 0 && (!contact.name.trim() || !/^\S+@\S+\.\S+$/.test(contact.email.trim()))) return t("briefings.public.contactRequired");
    if (current.questions.some(q => q.required && empty(q))) return t("briefings.public.requiredMissing");
    if (last && !consent) return t("briefings.public.consentRequired");
    return null;
  };
  const next = async () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    if (!last) { setStep(step + 1); window.scrollTo({ top: 0 }); return; }
    try {
      await submit.mutateAsync({
        name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim() || undefined, consent: true, website,
        answers, files: Object.fromEntries(Object.entries(files).filter(([, list]) => list.length).map(([key, list]) => [key, list.map(({ name, data }) => ({ name, data }))])),
      });
      setDone(true);
    } catch (failure) {
      const code = errorCode(failure);
      setError(t(`briefings.public.errors.${["FILES_TOO_LARGE", "TOO_MANY_FILES", "MISSING_ANSWER", "INVALID_ANSWER", "NOT_FOUND"].includes(code) ? code : (failure as { response?: { status?: number } })?.response?.status === 429 ? "RATE_LIMITED" : "generic"}`));
    }
  };
  const addFiles = async (questionId: string, list: FileList | null) => {
    if (!list) return;
    const picked = [...list];
    if (allFiles.length + picked.length > LIMITS.files) { setError(t("briefings.public.errors.TOO_MANY_FILES")); return; }
    if (allFiles.reduce((sum, f) => sum + f.size, 0) + picked.reduce((sum, f) => sum + f.size, 0) > LIMITS.totalBytes) { setError(t("briefings.public.errors.FILES_TOO_LARGE")); return; }
    if (picked.some(f => !FILE_ACCEPT.split(",").includes(f.type))) { setError(t("briefings.public.errors.UNSUPPORTED_FILE")); return; }
    const read = await Promise.all(picked.map(async f => ({ name: f.name, size: f.size, data: await readFile(f) })));
    setError(null);
    setFiles(current => ({ ...current, [questionId]: [...(current[questionId] ?? []), ...read] }));
  };
  const toggle = (q: Question, option: string, checked: boolean) => {
    const list = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
    setAnswers({ ...answers, [q.id]: checked ? [...list, option] : list.filter(item => item !== option) });
  };

  const header = (
    <header className="flex w-full max-w-2xl items-center gap-3">
      {form.organizationLogo
        ? <img src={form.organizationLogo} alt="" className="size-12 rounded-xl object-cover" />
        : <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-xl bg-[#1b2430] text-lg font-bold text-white">{form.organizationName.slice(0, 1).toUpperCase()}</span>}
      <div><p className="font-bold">{form.organizationName}</p><p className="text-sm text-muted-foreground">{form.title}</p></div>
    </header>
  );

  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-[#eef3f6] px-4 py-10 text-[#1b2430] dark:bg-background dark:text-foreground">
      {header}
      {done ? (
        <section className="flex w-full max-w-2xl flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-[#008300]/20"><Check className="size-7 text-[#0d4a2c] dark:text-[#7fd68f]" aria-hidden="true" /></span>
          <h1 ref={top} tabIndex={-1} className="text-2xl font-semibold outline-none">{t("briefings.public.doneTitle")}</h1>
          <p className="max-w-md text-[15px] text-muted-foreground">{t("briefings.public.doneText", { name: contact.name.trim().split(" ")[0], organization: form.organizationName })}</p>
        </section>
      ) : (
        <form noValidate onSubmit={event => { event.preventDefault(); void next(); }} className="w-full max-w-2xl space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-9">
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-muted-foreground"><span>{t("briefings.public.stepOf", { step: step + 1, total: steps.length })} · {current.title}</span></div>
            <div role="progressbar" aria-label={t("briefings.public.progress")} aria-valuenow={Math.round(((step + 1) / steps.length) * 100)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-[#1797b9] transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
            </div>
            <h1 ref={top} tabIndex={-1} className="text-2xl font-semibold outline-none">{step === 0 ? form.title : current.title}</h1>
            {step === 0 && <p className="whitespace-pre-wrap text-[15px] text-muted-foreground">{form.intro || t("briefings.public.intro")}</p>}
          </div>

          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-[15px] font-medium">{t("briefings.public.name")} <Input required autoComplete="name" maxLength={200} value={contact.name} onChange={e => setContact({ ...contact, name: e.target.value })} /></label>
              <label className="flex flex-col gap-2 text-[15px] font-medium">{t("briefings.public.email")} <Input required type="email" autoComplete="email" maxLength={200} value={contact.email} onChange={e => setContact({ ...contact, email: e.target.value })} /></label>
              <label className="flex flex-col gap-2 text-[15px] font-medium sm:col-span-2">{t("briefings.public.phone")} <Input type="tel" autoComplete="tel" maxLength={40} value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} /></label>
            </div>
          )}
          {/* Hidden from people and screen readers; bots that fill every field are dropped by the server. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" value={website} onChange={e => setWebsite(e.target.value)} />

          {current.questions.map(q => {
            const help = q.help ? <span className="block text-sm font-normal text-muted-foreground">{q.help}</span> : null;
            const label = <>{q.label}{q.required && <span className="text-[#b4441c]" aria-hidden="true"> *</span>}</>;
            if (q.type === "single" || q.type === "multi") {
              return (
                <fieldset key={q.id} className="space-y-2" aria-required={q.required}>
                  <legend className="mb-2 text-[15px] font-semibold">{label}{help}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options!.map(option => {
                      const checked = q.type === "single" ? answers[q.id] === option : Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(option);
                      return (
                        <label key={option} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 text-[15px] ${checked ? "border-[#1797b9] bg-[#1797b9]/5 ring-1 ring-[#1797b9]" : "border-border"}`}>
                          <input type={q.type === "single" ? "radio" : "checkbox"} name={q.id} className="size-[18px] accent-[#1797b9]" checked={checked}
                            onChange={e => (q.type === "single" ? setAnswers({ ...answers, [q.id]: option }) : toggle(q, option, e.target.checked))} />
                          {option}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            }
            if (q.type === "file") {
              return (
                <div key={q.id} className="space-y-2">
                  <p className="text-[15px] font-semibold">{label}{help}</p>
                  <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed border-border bg-muted/30 p-6 text-center">
                    <Upload className="size-6 text-[#1797b9]" aria-hidden="true" />
                    <span className="text-sm font-semibold">{t("briefings.public.chooseFiles")}</span>
                    <span className="text-xs text-muted-foreground">{t("briefings.public.fileRules")}</span>
                    <input type="file" multiple accept={FILE_ACCEPT} className="sr-only" onChange={e => { void addFiles(q.id, e.target.files); e.target.value = ""; }} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(files[q.id] ?? []).map((file, n) => (
                      <span key={n} className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm">{file.name}
                        <button type="button" aria-label={t("briefings.public.removeFile", { name: file.name })} onClick={() => setFiles({ ...files, [q.id]: files[q.id].filter((_, i) => i !== n) })}><X className="size-4" aria-hidden="true" /></button>
                      </span>
                    ))}
                  </div>
                </div>
              );
            }
            const value = typeof answers[q.id] === "string" ? (answers[q.id] as string) : "";
            return (
              <label key={q.id} className="flex flex-col gap-2 text-[15px] font-semibold">
                <span>{label}{help}</span>
                {q.type === "long"
                  ? <textarea className={`${fieldClass} min-h-32 font-normal`} maxLength={5000} required={q.required} value={value} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} />
                  : <input className={`${fieldClass} font-normal ${q.type === "date" ? "max-w-60" : ""}`} type={q.type === "date" ? "date" : "text"} maxLength={300} required={q.required} value={value} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} />}
              </label>
            );
          })}

          {last && (
            <label className="flex items-start gap-3 text-sm text-muted-foreground">
              <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[#1797b9]" checked={consent} onChange={e => setConsent(e.target.checked)} />
              <span>{t("briefings.public.consent", { organization: form.organizationName })}</span>
            </label>
          )}

          {error && <p role="alert" className="rounded-lg bg-[#eb6834]/10 px-3 py-2 text-sm text-[#8a3a12] dark:text-[#f4a27c]">{error}</p>}

          <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
            {step > 0 ? <Button type="button" variant="outline" size="lg" onClick={() => { setError(null); setStep(step - 1); }}>{t("briefings.public.back")}</Button> : <span />}
            <Button type="submit" size="lg" className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={submit.isPending}>
              {submit.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {t(last ? "briefings.public.send" : "briefings.public.next")}
            </Button>
          </div>
        </form>
      )}
      <footer className="text-sm text-muted-foreground">{t("briefings.public.madeWith")} <strong className="text-[#1797b9]">Flowlio</strong></footer>
    </main>
  );
}
