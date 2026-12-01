import type { Metadata } from "next";
import Link from "next/link";
import { getAdsPricing } from "@/lib/ads";
import { getSlotCatalog, SLOT_FORMATS, SLOT_ORDER, type SlotId, type SlotOffer } from "@/lib/ad-slots";
import { AdCallbackForm } from "@/components/ad-callback-form";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Espace annonceur Moboo.ci — emplacements publicitaires et tarifs",
  description: "Meubles, électroménager, déménageurs, banques, assurances, fibre : affichez votre marque là où les Ivoiriens cherchent un logement. Formats standards, ciblage par zone, statistiques.",
  alternates: { canonical: "/annonceurs" },
};

const n = (v: number) => Math.round(v).toLocaleString("fr-FR");
const START = "/annonceurs/inscription";

/** Maquette simplifiée de la page, avec l'emplacement mis en évidence. */
function Mockup({ id }: { id: SlotId }) {
  const bar = <div className="h-2 rounded bg-slate-200" />;
  const card = <div className="h-10 rounded bg-slate-100 ring-1 ring-slate-200" />;
  const ad = (label: string, cls: string) => (
    <div className={"flex items-center justify-center rounded bg-accent-600/15 text-[10px] font-bold text-accent-700 ring-2 ring-accent-600 " + cls}>{label}</div>
  );
  return (
    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-white p-3 ring-1 ring-slate-200" aria-hidden>
      <div className="mb-2 flex gap-1"><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /></div>
      {id === "home_leaderboard" ? (
        <div className="space-y-2">
          <div className="h-14 rounded bg-brand-800/80" />
          {ad("970 × 250", "h-10")}
          <div className="grid grid-cols-3 gap-1.5">{card}{card}{card}</div>
        </div>
      ) : id === "listing_mpu" ? (
        <div className="grid grid-cols-[1fr_38%] gap-2">
          <div className="space-y-1.5"><div className="h-16 rounded bg-slate-200" />{bar}{bar}{bar}</div>
          <div className="space-y-1.5"><div className="h-9 rounded bg-brand-800/80" />{ad("300 × 250", "aspect-[6/5]")}</div>
        </div>
      ) : id === "stay_mpu" ? (
        <div className="space-y-2">{bar}<div className="grid grid-cols-3 gap-1.5">{card}{card}{card}</div><div className="mx-auto w-[38%]">{ad("300 × 250", "aspect-[6/5]")}</div></div>
      ) : id === "guide_mpu" ? (
        <div className="mx-auto w-4/5 space-y-1.5">{bar}{bar}{bar}<div className="mx-auto w-1/2">{ad("300 × 250", "aspect-[6/5]")}</div>{bar}{bar}</div>
      ) : id === "pro_mpu" ? (
        <div className="grid grid-cols-[22%_1fr] gap-2">
          <div className="space-y-1.5 rounded bg-slate-100 p-1.5">{bar}{bar}{bar}{bar}</div>
          <div className="space-y-1.5"><div className="grid grid-cols-3 gap-1.5">{card}{card}{card}</div><div className="w-1/2">{ad("300 × 250", "aspect-[6/5]")}</div></div>
        </div>
      ) : (
        <div className="mx-auto w-4/5 space-y-1.5 rounded bg-slate-50 p-2 ring-1 ring-slate-200">{bar}{bar}<div className="h-6 rounded bg-brand-800/80" />{ad("600 × 150", "aspect-[4/1]")}</div>
      )}
    </div>
  );
}

function Price({ s, launch }: { s: SlotOffer; launch: number }) {
  const unit = s.perSend ? `par envoi (${n(s.emailsPerSend)} e-mails)` : s.perZone ? "par mois et par zone" : "par mois";
  return (
    <div>
      <p>
        {launch ? <span className="mr-2 text-sm text-muted line-through">{n(s.month)} F</span> : null}
        <span className="font-display text-2xl font-extrabold text-ink">{n(s.monthNet)} FCFA</span>
      </p>
      <p className="text-xs text-muted">{unit}{s.cpm && !s.perSend ? ` · ou ${n(s.cpmNet)} FCFA les 1 000 affichages` : ""}</p>
    </div>
  );
}

/** Page publique « Annoncer sur Moboo » : emplacements, formats, tarifs (lus dans les réglages). */
export default async function AdvertisePage() {
  const [catalog, pricing] = await Promise.all([getSlotCatalog(), getAdsPricing()]);
  const launch = catalog?.launch?.pct ?? 0;
  const slots = catalog ? SLOT_ORDER.map((id) => catalog.slots.find((s) => s.id === id)).filter((s): s is SlotOffer => !!s && s.enabled) : [];

  return (
    <div className="pb-16">
      <section className="bg-brand-900 text-white">
        <div className="container-page py-12 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/70">Publicité Moboo.ci</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Annoncez là où les Ivoiriens cherchent leur logement</h1>
          <p className="mt-4 max-w-2xl text-white/85">Meubles, électroménager, déménageurs, banques, assurances, fibre, décoration : votre visuel sur la page d’accueil, les fiches d’annonces, les meublés, les guides, l’espace des propriétaires et des agents, et les e-mails d’alerte.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={START} className="rounded-full bg-accent-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-accent-700">Commencer</Link>
            <a href="#tarifs" className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/20">Voir les tarifs</a>
            <a href="#rappel" className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/20">Être rappelé</a>
          </div>
          <p className="mt-4 text-sm text-white/80">Déjà annonceur ? <Link href="/annonceurs/connexion" className="font-semibold text-white underline">Se connecter à mon espace</Link></p>
          {launch ? <p className="mt-4 inline-block rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold">Offre de lancement : −{launch} %{catalog?.launch?.until ? ` jusqu’au ${new Date(`${catalog.launch.until}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : ""}</p> : null}
        </div>
      </section>

      <section className="container-page mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Ciblage", "Par commune ou ville, et par type d’annonces : location, vente, meublés."],
          ["Formats standards", "970 × 250, 320 × 100, 300 × 250, 600 × 150 : votre image est contrôlée et recadrée à l’envoi."],
          ["Statistiques", "Affichages et clics par emplacement et par jour, dans votre espace annonceur."],
          ["Sans surprise", "Validation par l’équipe Moboo avant diffusion, crédits rendus en cas de refus, arrêt automatique en fin de période."],
        ].map(([t, x]) => (
          <div key={t} className="rounded-2xl bg-white p-5 shadow-card"><p className="font-display font-bold text-ink">{t}</p><p className="mt-1 text-sm text-muted">{x}</p></div>
        ))}
      </section>

      <section id="tarifs" className="container-page mt-14 scroll-mt-20">
        <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Emplacements et tarifs</h2>
        <p className="mt-2 max-w-3xl text-muted">Paiement en crédits Moboo, rechargés par Wave, Orange Money, MTN, Moov ou carte (1 crédit = 1 FCFA). Au mois, ou au volume pour 1 000 affichages : le reste non servi vous est rendu.</p>
        {slots.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {slots.map((s) => {
              const f = s.formats ?? SLOT_FORMATS[s.id];
              return (
                <article key={s.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-card">
                  <Mockup id={s.id} />
                  <h3 className="mt-4 font-display text-lg font-bold text-ink">{s.label}</h3>
                  <p className="mt-1 text-sm text-muted">{s.where}</p>
                  <ul className="mt-3 space-y-1 text-sm text-slate-700">
                    <li>Format : <strong>{f.main.label}</strong>{f.mobile ? <> et <strong>{f.mobile.label}</strong></> : null}</li>
                    <li>{s.max === 1 ? "Un seul annonceur à la fois" : `${s.max} annonceurs au plus, en rotation`}</li>
                  </ul>
                  <div className="mt-auto pt-4"><Price s={s} launch={launch} /></div>
                </article>
              );
            })}
          </div>
        ) : <p className="mt-6 rounded-2xl bg-white p-6 text-muted shadow-card">Les emplacements seront bientôt ouverts. Écrivez-nous pour réserver le vôtre.</p>}
      </section>

      {pricing?.enabled ? (
        <section className="container-page mt-14">
          <h2 className="font-display text-xl font-bold text-ink">Aussi dans l’espace annonceur</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white p-5 shadow-card"><p className="font-semibold text-ink">Boost d’annonce</p><p className="mt-1 text-sm text-muted">En tête des résultats d’une zone : {n(pricing.boost.pricePerDay)} crédits par jour.</p></div>
            <div className="rounded-2xl bg-white p-5 shadow-card"><p className="font-semibold text-ink">Vitrine premium</p><p className="mt-1 text-sm text-muted">Grand format et badge : {n(pricing.showcase.price30)} crédits pour 30 jours.</p></div>
            <div className="rounded-2xl bg-white p-5 shadow-card"><p className="font-semibold text-ink">Partenaire de zone</p><p className="mt-1 text-sm text-muted">{pricing.partner.slots} places par zone : {n(pricing.partner.price30)} crédits pour 30 jours.</p></div>
            <div className="rounded-2xl bg-white p-5 shadow-card"><p className="font-semibold text-ink">Cartes « Sponsorisé »</p><p className="mt-1 text-sm text-muted">Votre entreprise entre les annonces et une mini-page pour recevoir des demandes de devis.</p></div>
          </div>
        </section>
      ) : null}

      <section className="container-page mt-14">
        <h2 className="font-display text-xl font-bold text-ink">Comment ça marche ?</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["1. Créez votre compte annonceur", "Gratuit, en une minute : nom de l’entreprise, secteur, téléphone. Pas besoin de publier d’annonces immobilières."],
            ["2. Rechargez vos crédits", "Par Wave, Orange Money, MTN, Moov ou carte. 1 crédit = 1 FCFA, avec un bonus sur les grosses recharges."],
            ["3. Envoyez votre visuel", "Choisissez l’emplacement, la zone et la durée. Après validation par l’équipe, votre publicité s’affiche et vous suivez affichages et clics."],
          ].map(([t, x]) => <li key={t} className="rounded-2xl bg-white p-5 shadow-card"><p className="font-display font-bold text-ink">{t}</p><p className="mt-1 text-sm text-muted">{x}</p></li>)}
        </ol>
      </section>

      <section id="rappel" className="container-page mt-14 scroll-mt-20">
        <div className="grid gap-6 rounded-3xl bg-white p-6 shadow-card sm:p-8 lg:grid-cols-[minmax(0,18rem)_1fr]">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Banque, assurance, grande marque ?</h2>
            <p className="mt-2 text-sm text-muted">Laissez vos coordonnées : un membre de l’équipe Moboo vous rappelle, prépare une offre sur mesure (devis, facture, pack de plusieurs mois) et met votre campagne en ligne pour vous.</p>
          </div>
          <AdCallbackForm slots={slots.map((s) => ({ id: s.id, label: s.label.split(" — ")[0] }))} />
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="rounded-3xl bg-white p-6 shadow-card sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Prêt à vous lancer ?</h2>
            <p className="mt-1 text-sm text-muted">Créez votre compte annonceur (gratuit), rechargez vos crédits et préparez votre publicité en quelques minutes.</p>
          </div>
          <Link href={START} className="mt-4 inline-flex shrink-0 rounded-full bg-accent-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-accent-700 sm:mt-0">Commencer</Link>
        </div>
      </section>
    </div>
  );
}
