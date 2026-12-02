import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Activity, CheckCheck, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useUser } from "@/providers/user.provider";

/** The client's first visit to the portal: what they can do here. A bottom sheet on phones, a dialog on wider screens. */
export function PortalWelcome({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useUser();
  const firstName = data?.user?.name?.trim().split(/\s+/)[0];
  const agency = data?.user?.organization?.name;
  const rows = [
    { icon: Activity, key: "progress", tone: "bg-[#eef7fa] text-[#1797b9] dark:bg-[#0d2a33]" },
    { icon: CheckCheck, key: "approve", tone: "bg-[#fdf0e8] text-[#b4501f] dark:bg-[#3a2216] dark:text-[#f0a57c]" },
    { icon: MessageCircle, key: "chat", tone: "bg-[#eef7fa] text-[#1797b9] dark:bg-[#0d2a33]" },
  ];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent withoutCloseButton className="gap-1.5 p-6 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-x-0 max-sm:border-b-0 sm:max-w-md">
      <span aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#d5dce3] sm:hidden" />
      {agency && <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-xl bg-[#1b2430] text-sm font-semibold text-white">{agency.slice(0, 1).toUpperCase()}</span>
        <span className="text-[13px] text-muted-foreground">{agency}</span>
      </div>}
      <DialogTitle className="mt-2 text-[22px] leading-tight">{firstName ? t("tips.portal.greeting", { name: firstName }) : t("tips.portal.greetingNoName")}</DialogTitle>
      <DialogDescription className="mb-1 text-sm">{t("tips.portal.intro")}</DialogDescription>
      <ul>
        {rows.map(({ icon: Icon, key, tone }, i) => <li key={key} className={`flex items-start gap-3 py-3 ${i < rows.length - 1 ? "border-b border-border" : ""}`}>
          <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${tone}`}><Icon className="size-[18px]" /></span>
          <span><strong className="block text-sm">{t(`tips.portal.${key}Title`)}</strong><span className="text-[13px] leading-snug text-muted-foreground">{t(`tips.portal.${key}Text`)}</span></span>
        </li>)}
      </ul>
      <button type="button" onClick={() => { onClose(); navigate("/clients/projects"); }}
        className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-[#1797b9] text-[15px] font-semibold text-white hover:bg-[#11718c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1797b9]">
        {t("tips.portal.cta")}
      </button>
      <button type="button" onClick={onClose} className="min-h-11 text-sm font-medium text-muted-foreground hover:text-foreground">{t("tips.portal.later")}</button>
    </DialogContent>
  </Dialog>;
}
