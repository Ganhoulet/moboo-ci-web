"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { WaTemplate } from "@/app/admin/centre-commercial/actions";
import {
  getConversation, listConversations, markReadAction, noteAction, replyAction, saveQuickRepliesAction, startAction,
  templateAction, updateConversationAction,
  type Conversation, type ConvRow, type InboxFilter, type InboxList, type InboxMessage, type QuickReply,
} from "@/app/admin/centre-commercial/conversations/actions";

const FILTERS: [InboxFilter, string][] = [["todo", "À traiter"], ["mine", "Les miennes"], ["unassigned", "Sans responsable"], ["done", "Terminées"], ["all", "Toutes"]];
const COUNT: Partial<Record<InboxFilter, keyof InboxList["counts"]>> = { todo: "todo", mine: "mine", unassigned: "unassigned" };
const PURPOSE: Record<string, string> = { rent: "à louer", buy: "à acheter", furnished: "meublé" };
const TYPE: Record<string, string> = { particulier: "Particulier", proprietaire: "Propriétaire", agent: "Agent", entreprise: "Agence / entreprise", promoteur: "Promoteur" };
const input = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm";
const btn = "rounded-md px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50";

const time = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
    : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
};
const full = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
/** Numéro lisible : +2250748038392 → 07 48 03 83 92 ; ancien format à 8 chiffres et étrangers tels quels. */
const local = (phone: string) => (/^\+225\d{10}$/.test(phone) ? phone.slice(4).replace(/(\d{2})(?=\d)/g, "$1 ") : /^\+225\d{8}$/.test(phone) ? phone.slice(4).replace(/(\d{2})(?=\d)/g, "$1 ") : phone);
/** Numéro affiché : format actuel à 10 chiffres (WhatsApp donne parfois l’ancien format à 8 chiffres). */
const shown = (c: { phone: string; phoneModern?: string | null }) => local(c.phoneModern || c.phone);
const who = (c: { name: string | null; account?: string | null; phone: string; phoneModern?: string | null }) => c.account || c.name || shown(c);
const left = (iso: string | null) => {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "";
  const h = Math.floor(ms / 3600_000);
  return h >= 1 ? `${h} h` : `${Math.max(1, Math.round(ms / 60_000))} min`;
};

/** Boîte de réception WhatsApp partagée : liste, conversation, fiche du contact. */
export function Inbox({ initial, initialConv, team, quick: quick0, templates, q: q0 }: {
  initial: InboxList; initialConv: Conversation | null; team: { id: string; name: string }[];
  quick: QuickReply[]; templates: WaTemplate[]; q: string;
}) {
  const router = useRouter();
  const path = usePathname();
  const [list, setList] = useState(initial);
  const [filter, setFilter] = useState<InboxFilter>(initial.filter);
  const [q, setQ] = useState(q0);
  const [conv, setConv] = useState<Conversation | null>(initialConv);
  const [quick, setQuick] = useState(quick0);
  const [starting, setStarting] = useState(false);

  const url = useCallback((p: { filtre?: string; q?: string; c?: string | null }) => {
    const s = new URLSearchParams();
    const f = p.filtre ?? filter;
    if (f !== "todo") s.set("filtre", f);
    const qq = p.q ?? q;
    if (qq) s.set("q", qq);
    const c = p.c === undefined ? conv?.id : p.c;
    if (c) s.set("c", c);
    return `${path}${s.toString() ? `?${s}` : ""}`;
  }, [filter, q, conv?.id, path]);

  const refreshList = useCallback(async (f = filter, qq = q) => {
    const r = await listConversations({ filter: f, q: qq });
    if (r) setList(r);
  }, [filter, q]);
  const refreshConv = useCallback(async (id?: string) => {
    const target = id ?? conv?.id;
    if (!target) return;
    const r = await getConversation(target);
    if (r) setConv(r);
  }, [conv?.id]);

  // Nouveaux messages : relecture toutes les 15 s (et au retour sur l'onglet).
  useEffect(() => {
    const tick = () => { if (!document.hidden) { void refreshList(); void refreshConv(); } };
    const t = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [refreshList, refreshConv]);

  // Recherche : 400 ms après la frappe.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => { void refreshList(filter, q); router.replace(url({ q }), { scroll: false }); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Conversation ouverte : marquée lue.
  useEffect(() => {
    if (conv?.id && conv.unread > 0) {
      void markReadAction(conv.id).then(() => { void refreshList(); router.refresh(); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv?.id, conv?.unread]);

  const open = async (c: ConvRow) => {
    router.replace(url({ c: c.id }), { scroll: false });
    const r = await getConversation(c.id);
    if (r) setConv(r);
  };
  const pick = (f: InboxFilter) => {
    setFilter(f);
    void refreshList(f, q);
    router.replace(url({ filtre: f }), { scroll: false });
  };
  const close = () => { setConv(null); router.replace(url({ c: null }), { scroll: false }); };
  const changed = async () => { await Promise.all([refreshConv(), refreshList()]); };

  return (
    <div className="space-y-3">
      {!list.ready ? (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Les réponses ne peuvent pas partir : WhatsApp n’est pas branché, ou « Réponses de l’équipe » est éteint dans Connexion des canaux. Les messages reçus s’affichent quand même.
        </p>
      ) : null}
      {list.signed === false ? (
        <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-700 ring-1 ring-slate-200">
          Conseil sécurité : renseignez le secret de l’application WhatsApp (WHATSAPP_APP_SECRET) sur le serveur. Sans lui, Moboo ne peut pas vérifier qu’un message vient bien de WhatsApp.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Liste : cachée sur téléphone quand une conversation est ouverte. */}
        <section className={"min-w-0 space-y-2 " + (conv ? "hidden lg:block" : "")}>
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, numéro ou texte…" aria-label="Chercher une conversation" className={input} />
            <button type="button" onClick={() => setStarting(true)} className="shrink-0 rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">Écrire</button>
          </div>
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {FILTERS.map(([k, l]) => {
              const n = COUNT[k] ? list.counts[COUNT[k]!] : null;
              return (
                <button key={k} type="button" onClick={() => pick(k)} aria-pressed={filter === k}
                  className={"shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 " + (filter === k ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-300")}>
                  {l}{n ? ` · ${n}` : ""}
                </button>
              );
            })}
          </div>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
            {list.items.length ? list.items.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => void open(c)} aria-current={conv?.id === c.id ? "true" : undefined}
                  className={"flex w-full gap-3 p-3 text-left hover:bg-slate-50 " + (conv?.id === c.id ? "bg-brand-50" : "")}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">{who(c).slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={"truncate text-sm " + (c.unread ? "font-bold text-ink" : "font-semibold text-slate-800")}>{who(c)}</span>
                      <span className="shrink-0 text-[11px] text-muted">{time(c.lastMessageAt)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={"truncate text-xs " + (c.unread ? "text-ink" : "text-muted")}>{c.lastDirection === "out" ? "Vous : " : c.lastDirection === "note" ? "Note : " : ""}{c.lastText}</span>
                      {c.unread ? <span className="ml-auto shrink-0 rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white">{c.unread}</span> : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted">{c.assignedName ? `Suivi par ${c.assignedName}` : "Sans responsable"}{c.status === "done" ? " · terminée" : ""}</span>
                  </span>
                </button>
              </li>
            )) : <li className="p-6 text-center text-sm text-muted">{q ? "Aucune conversation ne correspond." : filter === "todo" ? "Rien à traiter. Les messages reçus sur WhatsApp arriveront ici." : "Aucune conversation."}</li>}
          </ul>
          {list.pages > 1 ? <p className="text-center text-xs text-muted">{list.total} conversations · les {list.items.length} plus récentes affichées</p> : null}
        </section>

        <section className={"min-w-0 " + (conv ? "" : "hidden lg:block")}>
          {conv ? (
            <Thread key={conv.id} conv={conv} team={team} quick={quick} templates={templates} onBack={close} onChanged={changed} onQuick={setQuick} />
          ) : (
            <div className="grid h-full min-h-[300px] place-items-center rounded-lg bg-white p-6 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">
              Choisissez une conversation à gauche.
            </div>
          )}
        </section>
      </div>
      {starting ? <StartDialog templates={templates} onClose={() => setStarting(false)} onDone={async (id) => { setStarting(false); await refreshList(); if (id) { const r = await getConversation(id); if (r) setConv(r); router.replace(url({ c: id }), { scroll: false }); } }} /> : null}
    </div>
  );
}

function Thread({ conv, team, quick, templates, onBack, onChanged, onQuick }: {
  conv: Conversation; team: { id: string; name: string }[]; quick: QuickReply[]; templates: WaTemplate[];
  onBack: () => void; onChanged: () => Promise<void>; onQuick: (q: QuickReply[]) => void;
}) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"reply" | "note" | "template">(conv.canReply ? "reply" : "template");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [showContact, setShowContact] = useState(false);
  const [editQuick, setEditQuick] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [conv.messages.length]);
  useEffect(() => { if (!conv.canReply && mode === "reply") setMode("template"); }, [conv.canReply, mode]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => start(async () => {
    setError(null);
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Action impossible.");
    else after?.();
    await onChanged();
  });
  const send = () => {
    const t = text.trim();
    if (!t) return;
    run(() => (mode === "note" ? noteAction(conv.id, t) : replyAction(conv.id, t)), () => setText(""));
  };
  const remaining = left(conv.freeUntil);

  return (
    <div className="flex h-[calc(100dvh-220px)] min-h-[520px] flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
      {/* En-tête */}
      <header className="space-y-2 border-b border-slate-200 p-3">
        <div className="flex items-start gap-2">
          <button type="button" onClick={onBack} className="rounded-md px-2 py-1 text-lg leading-none ring-1 ring-slate-300 lg:hidden" aria-label="Retour à la liste">←</button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold text-ink">{conv.account?.name || conv.name || shown(conv)}</p>
            <p className="truncate text-xs text-muted">
              <a href={`https://wa.me/${conv.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="underline">{shown(conv)}</a>
              {conv.name && conv.account?.name ? ` · WhatsApp : ${conv.name}` : ""}
              {conv.account ? ` · ${TYPE[conv.account.type] ?? conv.account.type}` : " · pas de compte Moboo.ci"}
            </p>
          </div>
          <button type="button" onClick={() => setShowContact((v) => !v)} className={btn + " xl:hidden"} aria-expanded={showContact}>Fiche</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5">
            <span className="text-xs text-muted">Responsable</span>
            <select value={conv.assignedTo ?? ""} disabled={pending} onChange={(e) => run(() => updateConversationAction(conv.id, { assignedTo: e.target.value || null }))}
              className="rounded-md border border-slate-300 px-2 py-1 text-sm">
              <option value="">Personne</option>
              {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              {conv.assignedTo && !team.some((t) => t.id === conv.assignedTo) ? <option value={conv.assignedTo}>{conv.assignedName}</option> : null}
            </select>
          </label>
          <button type="button" disabled={pending} onClick={() => run(() => updateConversationAction(conv.id, { assignedTo: "me" }))} className={btn}>Je m’en occupe</button>
          {conv.status === "open"
            ? <button type="button" disabled={pending} onClick={() => run(() => updateConversationAction(conv.id, { status: "done" }))} className={btn + " text-emerald-800"}>✓ Terminer</button>
            : <button type="button" disabled={pending} onClick={() => run(() => updateConversationAction(conv.id, { status: "open" }))} className={btn}>Rouvrir</button>}
          {conv.botPausedUntil
            ? <button type="button" disabled={pending} onClick={() => run(() => updateConversationAction(conv.id, { bot: true }))} className={btn} title="L’assistant automatique ne répond plus à ce numéro tant qu’un membre de l’équipe s’en occupe.">Relancer l’assistant</button>
            : <button type="button" disabled={pending} onClick={() => run(() => updateConversationAction(conv.id, { bot: false }))} className={btn}>Mettre l’assistant en pause</button>}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Messages */}
        <div className="flex min-w-0 flex-1 flex-col">
          {showContact ? <div className="max-h-[45%] overflow-y-auto border-b border-slate-200 xl:hidden"><Contact conv={conv} /></div> : null}
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#efeae2] p-3">
            {conv.messages.length ? conv.messages.map((m) => <Bubble key={m.id} m={m} />) : <p className="text-center text-sm text-muted">Pas encore de message.</p>}
            <div ref={end} />
          </div>

          {/* Réponse */}
          <div className="space-y-2 border-t border-slate-200 p-3">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {([["reply", "Répondre"], ["template", "Envoyer un modèle"], ["note", "Note interne"]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setMode(k)} disabled={k === "reply" && !conv.canReply} aria-pressed={mode === k}
                  className={"rounded-full px-3 py-1 font-semibold ring-1 disabled:opacity-40 " + (mode === k ? (k === "note" ? "bg-amber-100 text-amber-900 ring-amber-300" : "bg-brand-700 text-white ring-brand-700") : "bg-white text-slate-700 ring-slate-300")}>{l}</button>
              ))}
              <span className="ml-auto text-muted">
                {conv.canReply ? `Réponse libre encore ${remaining} · gratuite jusqu’à 1 000 par mois` : "Plus de 24 h depuis son dernier message : modèle approuvé seulement"}
              </span>
            </div>
            {conv.optedOut ? <p className="text-xs font-semibold text-amber-800">Cette personne a répondu STOP : pas de message publicitaire (les réponses à ses questions restent possibles).</p> : null}
            {mode === "template" ? (
              <TemplateForm templates={templates} pending={pending} onSend={(t) => run(() => templateAction(conv.id, t))} />
            ) : (
              <>
                {mode === "reply" && quick.length ? (
                  <div className="flex flex-wrap gap-1">
                    {quick.map((r) => <button key={r.title} type="button" onClick={() => setText((v) => (v ? `${v}\n${r.text}` : r.text))} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-200">{r.title}</button>)}
                  </div>
                ) : null}
                <div className="flex items-end gap-2">
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={mode === "note" ? 2000 : 4000}
                    onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}
                    placeholder={mode === "note" ? "Note visible de l’équipe seulement, jamais envoyée" : "Votre réponse… (Ctrl + Entrée pour envoyer)"}
                    aria-label={mode === "note" ? "Note interne" : "Réponse"}
                    className={input + " min-h-[44px] resize-y " + (mode === "note" ? "bg-amber-50" : "")} />
                  <button type="button" onClick={send} disabled={pending || !text.trim()} className="shrink-0 rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
                    {pending ? "…" : mode === "note" ? "Noter" : "Envoyer"}
                  </button>
                </div>
                {mode === "reply" ? <button type="button" onClick={() => setEditQuick(true)} className="text-xs text-brand-700 underline">Gérer les réponses rapides</button> : null}
              </>
            )}
            {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
          </div>
        </div>
        {/* Fiche du contact (écran large) */}
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-slate-200 xl:block"><Contact conv={conv} /></aside>
      </div>
      {editQuick ? <QuickDialog items={quick} onClose={() => setEditQuick(false)} onSaved={(q) => { onQuick(q); setEditQuick(false); }} /> : null}
    </div>
  );
}

function Bubble({ m }: { m: InboxMessage }) {
  if (m.direction === "note") {
    return (
      <div className={"mx-auto max-w-[85%] rounded-md px-3 py-1.5 text-xs " + (m.kind === "event" ? "text-center text-slate-600" : "bg-amber-50 text-amber-950 ring-1 ring-amber-200")}>
        {m.kind === "event" ? <>{m.authorName} {m.text} · {full(m.createdAt)}</> : <><strong>Note de {m.authorName}</strong> · {full(m.createdAt)}<p className="mt-0.5 whitespace-pre-line text-sm">{m.text}</p></>}
      </div>
    );
  }
  const out = m.direction === "out";
  const media = m.mediaId ? `/api/admin-inbox-media/${encodeURIComponent(m.id)}` : null;
  const tick = m.status === "read" ? "✓✓ lu" : m.status === "delivered" ? "✓✓" : m.status === "sent" ? "✓" : m.status === "failed" ? "non remis" : "";
  return (
    <div className={"flex " + (out ? "justify-end" : "justify-start")}>
      <div className={"max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm " + (out ? (m.auto ? "bg-slate-100" : "bg-[#d9fdd3]") : "bg-white")}>
        {out ? <p className="mb-0.5 text-[11px] font-semibold text-slate-600">{m.authorName ?? "Moboo"}{m.kind === "template" ? ` · modèle ${m.template ?? ""}` : ""}</p> : null}
        {media && m.kind === "image" ? <a href={media} target="_blank" rel="noreferrer"><img src={media} alt="Photo reçue" className="mb-1 max-h-64 rounded" /></a> : null}
        {media && m.kind === "sticker" ? <img src={media} alt="Autocollant" className="mb-1 h-28 w-28" /> : null}
        {media && m.kind === "audio" ? <audio controls src={media} className="mb-1 max-w-full" /> : null}
        {media && m.kind === "video" ? <video controls src={media} className="mb-1 max-h-64 max-w-full rounded" /> : null}
        {media && m.kind === "document" ? <a href={media} target="_blank" rel="noreferrer" className="mb-1 block font-semibold text-brand-700 underline">📄 Ouvrir le document</a> : null}
        {m.kind === "location" ? <p className="font-semibold">📍 Position</p> : null}
        {m.kind === "reaction" ? <p className="text-xs text-muted">a réagi {m.text}</p> : null}
        {m.text && m.kind !== "reaction" ? (
          m.kind === "location" && /(-?\d+\.\d+),(-?\d+\.\d+)/.test(m.text)
            ? <a href={`https://www.google.com/maps?q=${m.text.match(/(-?\d+\.\d+,-?\d+\.\d+)/)![1]}`} target="_blank" rel="noreferrer" className="underline">{m.text}</a>
            : <p className="whitespace-pre-line break-words">{m.text}</p>
        ) : null}
        {m.kind === "template" && !m.text ? <p className="text-xs text-slate-600">Modèle « {m.template} » envoyé automatiquement</p> : null}
        <p className="mt-0.5 text-right text-[10px] text-slate-500">
          {full(m.createdAt)}{out && tick ? ` · ${tick}` : ""}
        </p>
        {m.status === "failed" && m.error ? <p className="text-[11px] font-semibold text-red-700">{m.error}</p> : null}
      </div>
    </div>
  );
}

function Contact({ conv }: { conv: Conversation }) {
  const a = conv.account;
  return (
    <div className="space-y-3 p-3 text-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Contact</p>
        {a ? (
          <div className="mt-1 space-y-0.5">
            <p className="font-semibold text-ink">{a.name || "Sans nom"}</p>
            <p className="text-xs text-slate-700">{TYPE[a.type] ?? a.type} · inscrit le {new Date(a.since).toLocaleDateString("fr-FR", { timeZone: "UTC" })}</p>
            <p className="text-xs text-slate-700">{a.listings} annonce{a.listings > 1 ? "s" : ""} en ligne</p>
            {a.email ? <p className="truncate text-xs text-slate-700">{a.email}</p> : null}
            <a href={`/admin/utilisateurs/${a.id}`} className="text-xs font-semibold text-brand-700 underline">Ouvrir sa fiche</a>
          </div>
        ) : <p className="mt-1 text-xs text-slate-700">Pas de compte Moboo.ci avec ce numéro.</p>}
      </div>
      {conv.leads.length ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Ses demandes</p>
          <ul className="mt-1 space-y-1">
            {conv.leads.map((l) => (
              <li key={l.id} className="rounded-md bg-slate-50 p-2 text-xs text-slate-800">
                {l.propType || "Un bien"} {PURPOSE[l.purpose] ?? ""}{l.commune ? ` à ${l.commune}` : ""}{l.quartier ? ` (${l.quartier})` : ""}
                {l.budgetMax ? `, jusqu’à ${l.budgetMax.toLocaleString("fr-FR")} FCFA` : ""}
                <span className="block text-muted">{new Date(l.createdAt).toLocaleDateString("fr-FR", { timeZone: "UTC" })}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="space-y-1 text-xs text-slate-700">
        <p><strong>WhatsApp :</strong> {conv.name || "nom non communiqué"}</p>
        {conv.optedOut ? <p className="font-semibold text-amber-800">A demandé à ne plus recevoir de publicités (STOP).</p> : null}
        {conv.botPausedUntil ? <p>Assistant automatique en pause jusqu’au {full(conv.botPausedUntil)}.</p> : null}
      </div>
    </div>
  );
}

function TemplateForm({ templates, pending, onSend, phone }: {
  templates: WaTemplate[]; pending: boolean; onSend: (t: { template: string; language: string; vars: string[] }) => void; phone?: boolean;
}) {
  const [key, setKey] = useState("");
  const [vars, setVars] = useState<string[]>([]);
  const t = templates.find((x) => `${x.name}|${x.language}` === key);
  if (!templates.length) {
    return <p className="text-xs text-muted">Aucun modèle simple approuvé par Meta. Les modèles avec image ou bouton à lien variable partent depuis une campagne. Proposez-en dans Centre commercial › WhatsApp.</p>;
  }
  return (
    <div className="space-y-2">
      <select value={key} onChange={(e) => { setKey(e.target.value); const n = templates.find((x) => `${x.name}|${x.language}` === e.target.value); setVars(Array.from({ length: n?.variables ?? 0 }, () => "")); }}
        className={input} aria-label="Modèle approuvé">
        <option value="">Choisir un modèle approuvé…</option>
        {templates.map((x) => <option key={`${x.name}|${x.language}`} value={`${x.name}|${x.language}`}>{x.name} ({x.category === "MARKETING" ? "publicité, ~14 F" : "service, ~2,5 F"})</option>)}
      </select>
      {t ? (
        <>
          <p className="whitespace-pre-line rounded-md bg-emerald-50 p-2 text-sm text-slate-800 ring-1 ring-emerald-200">{t.body.replace(/\{\{(\d+)\}\}/g, (m, n) => vars[Number(n) - 1] || m)}</p>
          {vars.map((v, i) => (
            <input key={i} value={v} onChange={(e) => { const n = [...vars]; n[i] = e.target.value; setVars(n); }} placeholder={`Valeur de {{${i + 1}}}`} aria-label={`Variable ${i + 1}`} className={input} />
          ))}
          <button type="button" disabled={pending || vars.some((v) => !v.trim())} onClick={() => onSend({ template: t.name, language: t.language, vars })}
            className="rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{pending ? "Envoi…" : phone ? "Envoyer et ouvrir la conversation" : "Envoyer le modèle"}</button>
        </>
      ) : null}
    </div>
  );
}

function StartDialog({ templates, onClose, onDone }: { templates: WaTemplate[]; onClose: () => void; onDone: (id?: string) => void }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Dialog title="Écrire sur WhatsApp" onClose={onClose}>
      <p className="text-xs text-muted">WhatsApp n’accepte qu’un modèle approuvé pour écrire en premier. Dès que la personne répond, vous pourrez lui écrire librement pendant 24 h.</p>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07 00 00 00 00" inputMode="tel" aria-label="Numéro" className={input} />
      <TemplateForm phone templates={templates} pending={pending} onSend={(t) => start(async () => {
        setError(null);
        const r = await startAction({ phone, ...t });
        if (!r.ok) setError(r.error ?? "Envoi impossible.");
        else onDone(r.id);
      })} />
      {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
    </Dialog>
  );
}

function QuickDialog({ items, onClose, onSaved }: { items: QuickReply[]; onClose: () => void; onSaved: (q: QuickReply[]) => void }) {
  const [rows, setRows] = useState<QuickReply[]>(items.length ? items : [{ title: "", text: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Dialog title="Réponses rapides" onClose={onClose}>
      <p className="text-xs text-muted">Partagées par toute l’équipe. Un clic sur le titre ajoute le texte à la réponse.</p>
      <div className="max-h-[50vh] space-y-2 overflow-y-auto">
        {rows.map((r, i) => (
          <div key={i} className="space-y-1 rounded-md bg-slate-50 p-2">
            <div className="flex gap-2">
              <input value={r.title} maxLength={60} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Titre (ex. Visite)" aria-label="Titre" className={input} />
              <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="shrink-0 text-sm font-semibold text-red-700">Retirer</button>
            </div>
            <textarea value={r.text} maxLength={1000} rows={2} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} placeholder="Texte de la réponse" aria-label="Texte" className={input} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={rows.length >= 30} onClick={() => setRows([...rows, { title: "", text: "" }])} className={btn}>+ Ajouter</button>
        <button type="button" disabled={pending} onClick={() => start(async () => {
          const r = await saveQuickRepliesAction(rows);
          if (!r.ok) setError(r.error ?? "Enregistrement impossible.");
          else onSaved(r.items ?? []);
        })} className="rounded-md bg-brand-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">Enregistrer</button>
      </div>
      {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
    </Dialog>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-lg bg-white p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded px-2 text-lg">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
