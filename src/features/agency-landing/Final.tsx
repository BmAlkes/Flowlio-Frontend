import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useCopy } from "./Mocks";

/** The sales WhatsApp number, digits only with country code. Without it the WhatsApp paths stay hidden. */
export function salesNumber(raw = import.meta.env.VITE_SALES_WHATSAPP as string | undefined) {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function Final({ signup, phone = salesNumber() }: { signup: string; phone?: string | null }) {
  const { k, list } = useCopy();
  const teams = list("final.teamOptions");
  const [name, setName] = useState("");
  const [agency, setAgency] = useState("");
  const [team, setTeam] = useState(teams[0] ?? "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!phone || !name.trim()) return;
    const text = k("final.message", { name: name.trim(), agency: agency.trim() ? k("final.agencyJoin", { agency: agency.trim() }) : "", team: team || teams[0] });
    window.open(whatsappLink(phone, text), "_blank", "noopener,noreferrer");
  };

  return <section id="comecar" className="al-final">
    <div className="al-w al-final-row">
      <div className="al-final-copy" data-reveal="">
        <h2>{k("final.title")}</h2>
        <p>{k("final.subtitle")}</p>
        <div className="al-ctas">
          <Link className="al-btn light" to={signup}>{k("final.start")} <ArrowRight size={18} aria-hidden="true" className="al-flip" /></Link>
          {phone && <a className="al-btn ghost" href={whatsappLink(phone, k("final.formTitle"))} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" />{k("final.whatsapp")}</a>}
        </div>
      </div>
      {phone && <form className="al-form" onSubmit={submit} data-reveal="">
        <h3>{k("final.formTitle")}</h3>
        <p>{k("final.formText")}</p>
        <label>{k("final.name")}<input required value={name} onChange={event => setName(event.target.value)} autoComplete="name" maxLength={80} /></label>
        <label>{k("final.agency")}<input value={agency} onChange={event => setAgency(event.target.value)} autoComplete="organization" maxLength={80} /></label>
        <label>{k("final.team")}<select value={team} onChange={event => setTeam(event.target.value)}>{teams.map(option => <option key={option}>{option}</option>)}</select></label>
        <button type="submit" className="al-btn p">{k("final.submit")}</button>
        <small>{k("final.note")}</small>
      </form>}
    </div>
  </section>;
}
