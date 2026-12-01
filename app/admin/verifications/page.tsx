import Link from "next/link";
import { VerificationActions } from "@/components/admin-verification-actions";
import { getSiteSettings, roleName } from "@/lib/settings";
import { listVerifications } from "./actions";

export const dynamic = "force-dynamic";

const TABS: [string, string][] = [["pending", "À examiner"], ["more_info", "Complément demandé"], ["approved", "Validées"], ["rejected", "Refusées"], ["", "Toutes"]];
const LEVELS: [string, string][] = [["", "Tous les niveaux"], ["identity", "Identité"], ["business", "Professionnel"]];
const CLS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", approved: "bg-emerald-100 text-emerald-800", rejected: "bg-red-100 text-red-700", more_info: "bg-sky-100 text-sky-800",
};
const SEV: Record<string, string> = { high: "bg-red-50 text-red-800 ring-red-200", medium: "bg-amber-50 text-amber-900 ring-amber-200", low: "bg-slate-50 text-slate-700 ring-slate-200" };
const SEV_ICON: Record<string, string> = { high: "⛔", medium: "⚠", low: "ℹ" };
const CHANNEL: Record<string, string> = { site: "moboo.ci", mobooci: "app Moboo.ci", pro: "Moboo Pro", resi: "Moboo Resi", event: "Moboo Event" };
const channelLabel = (c: string | null) => (!c ? null : c.startsWith("qr:") ? `QR code · ${CHANNEL[c.slice(3)] ?? c.slice(3)}` : c === "app" ? "App Moboo.ci (ancien écran)" : "Formulaire du site");
const PROVIDER_NAME: Record<string, string> = { didit: "Didit", danaya: "Danaya", manual: "équipe Moboo" };
const when = (d: string) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
const fr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

function Doc({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="group block min-w-0">
      <span className="grid h-56 w-full place-items-center overflow-hidden rounded-md bg-slate-100 text-xs font-semibold text-brand-800 ring-1 ring-slate-200 group-hover:ring-brand-400">
        {/\.pdf(\?|$)/i.test(url) ? `📄 ${label} (PDF)` : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className="h-full w-full object-contain" />
        )}
      </span>
      <span className="mt-1 block text-center text-xs text-slate-600">{label}</span>
    </a>
  );
}

/** Back-office → Vérification des comptes : identité (pièce + selfie) et activité professionnelle. */
export default async function Verifications({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const status = searchParams.status ?? "pending";
  const level = searchParams.level ?? "";
  const flagged = searchParams.flagged === "1";
  const person = searchParams.person ?? "";
  const [data, settings] = await Promise.all([listVerifications({ status: person ? searchParams.status : status, page: searchParams.page, level, flagged: flagged ? "1" : undefined, person: person || undefined }), getSiteSettings()]);
  const counts = data?.counts ?? {};
  const qs = (o: Record<string, string>) => `/admin/verifications?${new URLSearchParams({ status, level, ...(flagged ? { flagged: "1" } : {}), ...o }).toString()}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Vérification des comptes</h1>
          <p className="text-sm text-muted">Pièces d’identité avec selfie, et documents professionnels. Les fichiers s’ouvrent par un lien temporaire (10 min).</p>
        </div>
        <Link href="/admin/verifications/reglages" className="text-sm font-semibold text-brand-800 hover:underline">Réglages de la vérification →</Link>
      </div>
      {person ? (
        <p className="rounded-lg bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-200">
          Historique d’une personne (tous ses comptes Moboo reliés). <Link href="/admin/verifications" className="font-semibold text-brand-800 hover:underline">Revenir à la file</Link>
        </p>
      ) : null}
      {data?.meta.provider ? (
        <p className={"rounded-lg p-3 text-sm ring-1 " + (data.meta.provider.ready ? "bg-white text-slate-700 ring-slate-200" : "bg-amber-50 text-amber-900 ring-amber-200")}>
          Prestataire : <strong>{data.meta.provider.activeLabel}</strong>
          {data.meta.provider.chosen !== "manual" && !data.meta.provider.ready ? <> · {data.meta.provider.chosenLabel} est choisi mais ses clés ne sont pas saisies sur le serveur : revue manuelle en attendant.</> : null}
          {data.meta.provider.active !== "manual" ? <> · validation automatique {data.meta.provider.autoApprove ? "activée (seulement si tout est confirmé)" : "désactivée : l’équipe décide avec le résultat sous les yeux"}.</> : null}
        </p>
      ) : null}
      {!settings.verification.enabled ? <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">La vérification est désactivée : activez-la dans les réglages pour que les comptes puissent envoyer leurs pièces.</p> : null}
      <div className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([k, l]) => (
          <Link key={k || "all"} href={qs({ status: k })}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + (status === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
            {l} <span className="opacity-70">({k ? counts[k] ?? 0 : Object.values(counts).reduce((s, n) => s + n, 0)})</span>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {LEVELS.map(([k, l]) => <Link key={k || "all"} href={qs({ level: k })} className={level === k ? "font-bold text-ink" : "text-brand-800 hover:underline"}>{l}</Link>)}
        <span className="text-slate-300">|</span>
        <Link href={`/admin/verifications?${new URLSearchParams({ status, level, ...(flagged ? {} : { flagged: "1" }) }).toString()}`} className={flagged ? "font-bold text-ink" : "text-brand-800 hover:underline"}>
          {flagged ? "✓ " : ""}Avec alertes seulement
        </Link>
      </div>

      <div className="space-y-3">
        {data?.items.length ? data.items.map((v) => (
          <article key={v.id} className="space-y-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap gap-4">
              <div className="min-w-[16rem] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={"rounded px-2 py-0.5 text-xs font-bold " + (v.level === "business" ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800")}>{v.level === "business" ? "Professionnel" : "Identité"}</span>
                  <p className="font-semibold text-ink">{v.account?.name ?? v.appUser?.name ?? "Compte supprimé"}</p>
                  {channelLabel(v.channel) ? <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{channelLabel(v.channel)}</span> : null}
                  <span className={"rounded px-2 py-0.5 text-xs font-bold " + (CLS[v.status] ?? "")}>{v.statusLabel}</span>
                  {v.appUser?.verified ? <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">✓ Identité</span> : null}
                  {v.account?.verified ? <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">✓ Identité</span> : null}
                  {v.account?.businessVerified ? <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">✓ Pro</span> : null}
                </div>
                <p className="text-sm text-slate-600">
                  {v.account ? <>
                    {roleName(settings, v.account.accountType)} · {v.account.phone} {v.account.phoneVerified ? <span className="text-emerald-700">(confirmé)</span> : <span className="text-amber-800">(non confirmé)</span>}
                    {v.account.email ? ` · ${v.account.email}` : ""} · inscrit le {fr(v.account.createdAt)}
                  </> : null}
                  {!v.account && v.appUser ? <>Compte Moboo Pro / Resi / Event · {v.appUser.email}{v.appUser.phone ? ` · ${v.appUser.phone}` : ""} · inscrit le {fr(v.appUser.createdAt)}</> : null}
                </p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
                  <dt className="text-muted">Document</dt><dd className="font-medium text-ink">{v.docType}</dd>
                  {v.level === "business" ? <><dt className="text-muted">Raison sociale</dt><dd className="font-medium text-ink">{v.businessName ?? "—"} <span className="text-xs text-muted">(compte : {v.account?.companyName || "—"})</span></dd></> : null}
                  <dt className="text-muted">{v.level === "business" ? "Responsable" : "Nom sur la pièce"}</dt>
                  <dd className="font-medium text-ink">{v.fullName}{v.level === "identity" && v.account?.personName ? <span className="text-xs font-normal text-muted"> (compte : {v.account.personName})</span> : null}</dd>
                  <dt className="text-muted">Numéro</dt><dd className="font-mono text-ink">{v.businessNumber ?? v.docNumber ?? "—"}</dd>
                  {v.level === "identity" ? <><dt className="text-muted">Expire le</dt><dd className="text-ink">{v.docExpiry ? fr(v.docExpiry) : "—"}</dd></> : null}
                </dl>
                {v.note ? <p className="mt-1 text-sm text-slate-600">« {v.note} »</p> : null}
                {v.adminNote ? <p className="mt-1 text-xs text-slate-500">Réponse envoyée : {v.adminNote}</p> : null}
                <p className="mt-1 text-xs text-muted">
                  Envoyée le {new Date(v.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
                  {v.account ? <> · <Link href={`/admin/utilisateurs/${v.account.id}`} className="text-brand-800 hover:underline">fiche utilisateur</Link></> : null}
                  {v.account?.username ? <> · <Link href={`/pro/${v.account.username}`} target="_blank" className="text-brand-800 hover:underline">page publique</Link></> : null}
                  {v.person && !person ? <> · <Link href={`/admin/verifications?${new URLSearchParams({ person: v.person }).toString()}`} className="text-brand-800 hover:underline">historique</Link></> : null}
                </p>
              </div>
            </div>
            {v.purgedAt ? (
              <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600 ring-1 ring-slate-200">Photos effacées le {fr(v.purgedAt)} (durée de conservation écoulée).</p>
            ) : (
              <div className={"grid gap-3 " + (v.backUrl && v.selfieUrl ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
                {v.frontUrl ? <Doc label={v.level === "business" ? "Document" : "Recto"} url={v.frontUrl} /> : <span className="text-xs text-muted">Document indisponible (stockage).</span>}
                {v.backUrl ? <Doc label={v.level === "business" ? "Page 2" : "Verso"} url={v.backUrl} /> : null}
                {v.selfieUrl ? <Doc label={v.challenge ? `Selfie · geste demandé : ${v.challenge.toLowerCase()}` : "Selfie avec la pièce"} url={v.selfieUrl} /> : null}
              </div>
            )}
            {v.providerResult ? (
              <div className={"rounded-md p-3 text-sm ring-1 " + (v.providerResult.error ? "bg-amber-50 text-amber-900 ring-amber-200" : v.providerResult.decision === "approved" ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-slate-50 text-slate-700 ring-slate-200")}>
                <p className="font-semibold">
                  Contrôle automatique ({PROVIDER_NAME[v.provider] ?? v.provider}) : {v.providerResult.error ? "indisponible" : v.providerResult.pending ? "en attente" : v.providerResult.decision === "approved" ? "tout est confirmé" : "à examiner par l’équipe"}
                </p>
                <ul className="mt-1 space-y-0.5 whitespace-pre-wrap">{v.providerResult.summary.map((l, i) => <li key={i}>{l}</li>)}</ul>
              </div>
            ) : null}
            {v.access.length ? (
              <p className="text-xs text-muted">Consultations des photos : {v.access.map((x) => `${when(x.at)} (${x.by})`).join(" · ")}</p>
            ) : null}
            {v.flags.length ? (
              <ul className="space-y-1">
                {v.flags.map((f, i) => (
                  <li key={i} className={"flex flex-wrap items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm ring-1 " + (SEV[f.severity] ?? SEV.low)}>
                    <span aria-hidden="true">{SEV_ICON[f.severity] ?? "ℹ"}</span>{f.label}
                    {f.accountId ? <Link href={`/admin/utilisateurs/${f.accountId}`} className="font-semibold underline">voir l’autre compte</Link> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {data.meta ? <VerificationActions v={v} meta={data.meta} /> : null}
          </article>
        )) : <p className="rounded-lg bg-white p-8 text-center text-sm text-muted shadow-sm ring-1 ring-slate-200">Aucune demande.</p>}
      </div>
    </div>
  );
}
