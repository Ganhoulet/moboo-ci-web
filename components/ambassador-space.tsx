import { fcfa, STATUS_TONE, type MyAmbassador } from "@/lib/ambassador";
import { AmbassadorShare } from "@/components/ambassador-share";
import { AmbassadorJoin } from "@/components/ambassador-join";

const date = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "");

/** Mon espace › Ambassadeur (présentation seule). */
export function AmbassadorSpace({ d, name, base }: { d: MyAmbassador; name: string; base: string }) {
  const r = d.rules;
  const reward = [r.rewardCredits > 0 ? `${fcfa(r.rewardCredits)} crédits` : "", r.rewardDays > 0 ? `${r.rewardDays} jours de forfait offerts` : ""].filter(Boolean).join(" + ");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Ambassadeur Moboo</h1>
        <p className="max-w-2xl text-sm text-muted">Invitez d’autres agents et agences. Quand un confrère invité devient actif sur Moboo.ci, vous êtes récompensé en visibilité.</p>
      </div>

      {d.invitedBy ? (
        <section className="rounded-2xl bg-white p-5 shadow-card">
          <p className="text-sm text-muted">Vous avez été invité par</p>
          <p className="font-bold text-ink">{d.invitedBy.name}</p>
          <p className="mt-1 text-sm">
            <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + (STATUS_TONE[d.invitedBy.status] ?? "")}>{d.invitedBy.statusLabel}</span>
            {d.invitedBy.missing ? <span className="ml-2 text-slate-700">Il vous reste : {d.invitedBy.missing}, pour recevoir {fcfa(d.invitedBy.welcomeCredits)} crédits de bienvenue.</span> : null}
          </p>
        </section>
      ) : null}

      {d.ambassador ? (
        <>
          {d.ambassador.status !== "active" ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Votre lien est en pause : contactez l’équipe Moboo.</p>
          ) : null}
          <section className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="mb-3 font-bold text-ink">Votre lien d’invitation</h2>
            <AmbassadorShare code={d.ambassador.code} name={name} base={base} rules={r} />
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Clics sur le lien", d.stats?.visits ?? 0],
              ["Inscrits", d.stats?.signups ?? 0],
              ["Agents actifs", d.stats?.active ?? 0],
              ["Crédits gagnés", fcfa(d.stats?.credits ?? 0)],
            ].map(([label, v]) => (
              <div key={String(label)} className="rounded-2xl bg-white p-4 shadow-card">
                <p className="text-xs text-muted">{label}</p>
                <p className="font-display text-2xl font-extrabold text-ink">{v}</p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="mb-1 font-bold text-ink">Comment ça marche</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              <li>Envoyez votre lien à un agent ou une agence qui n’a pas encore de compte Moboo.ci.</li>
              <li>Il crée son compte avec votre lien (dans les {r.windowDays} jours après son clic).</li>
              <li>Il devient actif : numéro vérifié et {r.minListings} annonce{r.minListings > 1 ? "s" : ""} en ligne{r.paidCounts ? ", ou un forfait payé" : ""}.</li>
              <li>{r.holdDays > 0 ? `${r.holdDays} jours plus tard, ` : ""}vous recevez {reward || "votre récompense"}{r.welcomeCredits > 0 ? `, et lui ${fcfa(r.welcomeCredits)} crédits de bienvenue` : ""}.</li>
            </ol>
            <p className="mt-2 text-xs text-muted">Les crédits servent à mettre vos annonces en avant (Mon espace › Publicité). Les comptes créés pour tricher (même téléphone, même personne) ne sont pas récompensés.</p>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="mb-3 font-bold text-ink">Vos invités ({d.referrals?.length ?? 0})</h2>
            {!d.referrals?.length ? (
              <p className="text-sm text-muted">Personne pour l’instant. Partagez votre lien sur WhatsApp à vos confrères.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {d.referrals.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{x.name}</p>
                      <p className="text-xs text-muted">
                        Inscrit le {date(x.joinedAt)} · {x.listings} annonce{x.listings > 1 ? "s" : ""} en ligne
                        {x.missing ? ` · reste : ${x.missing}` : ""}
                        {x.releaseAt ? ` · récompense le ${date(x.releaseAt)}` : ""}
                        {x.status === "rewarded" ? ` · ${fcfa(x.rewardCredits)} crédits${x.rewardDays ? ` + ${x.rewardDays} jours` : ""}` : ""}
                      </p>
                    </div>
                    <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + (STATUS_TONE[x.status] ?? "")}>{x.statusLabel}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : d.canJoin ? (
        <section className="rounded-2xl bg-white p-5 shadow-card">
          <h2 className="font-bold text-ink">Invitez vos confrères, gagnez de la visibilité</h2>
          <p className="mt-1 text-sm text-slate-700">
            Pour chaque agent invité qui devient actif : {reward || "une récompense"}{r.welcomeCredits > 0 ? `, et ${fcfa(r.welcomeCredits)} crédits de bienvenue pour lui` : ""}.
          </p>
          <div className="mt-4"><AmbassadorJoin /></div>
        </section>
      ) : null}
    </div>
  );
}
