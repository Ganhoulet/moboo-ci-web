import Link from "next/link";
import { fcfa } from "@/components/booking-ui";
import { HostLinkActions } from "@/components/backoffice/host-link-actions";
import { HostTutorialsPanel, SendHostTutorial } from "@/components/backoffice/host-tutorials";
import { SITE_URL } from "@/lib/structured-data";
import { getHostDirectory, type HostContact } from "../stay-actions";

export const dynamic = "force-dynamic";

const KINDS: [string, string][] = [["", "Tous"], ["stay", "Résidences meublées"], ["event", "Espaces événementiels"]];
const wa = (phone: string) => { const d = phone.replace(/\D/g, ""); return `https://wa.me/${d.length === 10 ? `225${d}` : d}`; };

function Contact({ c }: { c: HostContact }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="w-40 shrink-0 text-xs text-muted">{c.role}</span>
      <span className="font-medium text-ink">{c.name ? `${c.name} · ` : ""}{c.phone}</span>
      <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="text-xs font-semibold text-brand-800 hover:underline">Appeler</a>
      <a href={wa(c.phone)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand-800 hover:underline">WhatsApp</a>
    </li>
  );
}

/** Back-office → Réservations → Annuaire des hôtes : qui appeler pour vérifier une disponibilité, et quel lien envoyer au client. */
export default async function HostDirectoryPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const kind = searchParams.kind ?? "";
  const q = searchParams.q ?? "";
  const page = Math.max(1, Number(searchParams.page) || 1);
  const data = await getHostDirectory({ kind, q, page: String(page) });
  const link = (o: Record<string, string>) => `/admin/reservations/hotes?${new URLSearchParams(Object.entries({ kind, q, ...o }).filter(([, v]) => v) as [string, string][]).toString()}`;

  return (
    <div className="space-y-4">
      <div>
        <Link href="/admin/reservations" className="text-sm text-brand-800 hover:underline">← Réservations</Link>
        <h1 className="font-display text-2xl font-extrabold text-ink">Annuaire des hôtes</h1>
        <p className="text-sm text-muted">Un client appelle pour une disponibilité ? Cherchez la résidence ou l’espace, appelez l’hôte, puis envoyez au client le lien du bien : il réserve en ligne.</p>
      </div>

      <HostTutorialsPanel />

      <form className="flex flex-wrap items-center gap-2" action="/admin/reservations/hotes">
        {kind ? <input type="hidden" name="kind" value={kind} /> : null}
        <input name="q" defaultValue={q} placeholder="Nom de l’hôte, résidence, espace, commune ou numéro" className="w-96 max-w-full rounded-md border-slate-300 text-sm" />
        <button className="rounded-md bg-brand-700 px-3 py-2 text-sm font-semibold text-white">Rechercher</button>
        {q ? <Link href={link({ q: "", page: "" })} className="text-sm text-brand-800 hover:underline">Effacer</Link> : null}
      </form>
      <div className="flex flex-wrap gap-2 text-sm">
        {KINDS.map(([k, l]) => (
          <Link key={k || "all"} href={link({ kind: k, page: "" })} className={"rounded-full px-3.5 py-1.5 font-semibold " + (kind === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
            {l}{data && k ? <span className="opacity-70"> {data.counts[k as "stay" | "event"]}</span> : null}
          </Link>
        ))}
      </div>

      {!data ? <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">L’annuaire n’a pas pu être chargé. Réessayez dans un instant.</p> : <>
        <p className="text-sm text-muted">{data.total} hôte{data.total > 1 ? "s" : ""} · {data.places} bien{data.places > 1 ? "s" : ""} publié{data.places > 1 ? "s" : ""} sur Moboo.ci</p>
        {data.items.length ? data.items.map((h) => (
          <section key={h.key} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">{h.name}</h2>
                <p className="text-xs text-muted">{h.kind === "stay" ? "Hôte Moboo Resi (résidences meublées)" : "Propriétaire Moboo Event (espaces)"}{h.email ? ` · ${h.email}` : ""}</p>
              </div>
              <span className="flex flex-wrap items-center gap-3">
                {h.kind === "stay" && h.contacts[0]?.phone ? <SendHostTutorial phone={h.contacts[0].phone} name={h.contacts[0].name || h.name} /> : null}
                {h.accountHref ? <Link href={h.accountHref} className="text-sm font-semibold text-brand-800 hover:underline">Fiche du compte →</Link> : null}
              </span>
            </div>
            {h.contacts.length ? <ul className="mt-3 space-y-1.5">{h.contacts.map((c) => <Contact key={c.role + c.phone} c={c} />)}</ul> : <p className="mt-3 text-sm font-semibold text-rose-700">Aucun numéro enregistré pour ce compte.</p>}

            <div className="mt-4 divide-y divide-slate-100 rounded-md bg-slate-50 ring-1 ring-slate-200">
              {h.places.map((p) => (
                <div key={p.id} className="space-y-2 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link href={p.path} target="_blank" className="font-semibold text-ink hover:underline">{p.name}</Link>
                      <span className="block text-xs text-muted">
                        {p.where || "—"}
                        {p.kind === "stay" ? ` · ${p.units} logement${p.units > 1 ? "s" : ""}` : p.capacity ? ` · jusqu’à ${p.capacity} personnes` : ""}
                        {p.priceFrom ? ` · dès ${fcfa(p.priceFrom)}${p.kind === "stay" ? " la nuit" : ""}` : ""}
                      </span>
                    </div>
                    <HostLinkActions url={`${SITE_URL}${p.path}`} name={p.name} />
                  </div>
                  {p.contacts.length ? <ul className="space-y-1">{p.contacts.map((c) => <Contact key={c.role + c.phone} c={c} />)}</ul> : null}
                </div>
              ))}
            </div>
          </section>
        )) : <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">Aucun hôte trouvé{q ? ` pour « ${q} »` : ""}.</p>}

        {data.total > data.perPage ? (
          <div className="flex justify-between text-sm">
            {page > 1 ? <Link href={link({ page: String(page - 1) })} className="text-brand-800 hover:underline">← Précédents</Link> : <span />}
            {page * data.perPage < data.total ? <Link href={link({ page: String(page + 1) })} className="text-brand-800 hover:underline">Suivants →</Link> : null}
          </div>
        ) : null}
      </>}
    </div>
  );
}
