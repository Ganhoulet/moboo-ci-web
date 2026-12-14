import type { Metadata } from "next";
import Link from "next/link";
import { EditablePage } from "@/components/editable-page";
import { EarlyAccessPanel } from "@/components/early-access-form";
import { AppStory, type StoryStep } from "@/components/app-landing/story";
import { Phone, Rings } from "@/components/app-landing/phone";
import { storeConfig, type StoreConfig } from "@/lib/app-stores";
import { getSiteSettings } from "@/lib/settings";
import { withSeoOverride } from "@/lib/seo";
import { breadcrumbLd, ldJson, SITE_URL } from "@/lib/structured-data";

const PATH = "/application";
const TITLE = "Application Moboo.ci : louer, acheter et réserver en Côte d’Ivoire";
const DESCRIPTION = "Découvrez l’application Moboo.ci : annonces et prix sur la carte, meublés à réserver avec acompte protégé, messages, favoris et publication. Demandez votre accès Android ou iPhone.";

export async function generateMetadata(): Promise<Metadata> {
  return withSeoOverride(PATH, {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PATH },
    openGraph: { title: TITLE, description: DESCRIPTION, url: SITE_URL + PATH, type: "website", locale: "fr_CI", siteName: "Moboo.ci", images: [{ url: "/application/partage.jpg", width: 1200, height: 630, alt: "L’application Moboo.ci sur téléphone" }] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/application/partage.jpg"] },
  });
}

const STORY: StoryStep[] = [
  {
    screen: "louer", alt: "Résultats de recherche de biens à louer dans l’application : appartements, villas et duplex avec photo et loyer",
    title: "Trouvez un bien à louer ou à acheter",
    text: "Appartement, villa, duplex, bureau ou terrain : choisissez « À louer » ou « À vendre », puis parcourez les annonces avec leur photo et leur prix.",
    points: ["Vous filtrez par ville, type de bien et surface", "Vous passez de la liste à la grille ou à la carte"],
  },
  {
    screen: "annonce", full: true, alt: "Fiche d’un appartement de 3 pièces à louer à Cocody dans l’application, avec les boutons E-mail, Appelez et WhatsApp",
    title: "Appelez l’agent qui a publié l’annonce",
    text: "Ouvrez la fiche : photos, loyer, description. En bas de l’écran, un bouton appelle l’agent, un autre lui écrit sur WhatsApp, un autre par e-mail.",
    points: ["Les boutons restent visibles pendant toute la lecture", "Vous partagez la fiche par lien ou par QR code"],
  },
  {
    screen: "carte", alt: "Carte de l’application avec les prix des logements affichés par quartier",
    title: "Voyez les prix directement sur la carte",
    text: "Les prix s’affichent à l’emplacement des logements. Touchez-en un : sa photo et son tarif apparaissent, puis sa fiche.",
    points: ["Vous comparez les quartiers d’un coup d’œil", "Vous repérez les logements proches de chez vous"],
  },
  {
    screen: "favoris", alt: "Liste des biens mis en favoris dans l’application",
    title: "Gardez vos préférés sous la main",
    text: "Touchez le cœur sur un bien : il rejoint vos favoris. Vous les retrouvez dans l’application et sur moboo.ci, avec le même compte.",
    points: ["Vous comparez photos, pièces et prix", "Vous créez une alerte pour les prochaines annonces"],
  },
  {
    screen: "reservation", alt: "Choix des dates et prix du séjour pour un meublé",
    title: "Réservez un meublé en quelques gestes",
    text: "Choisissez vos dates, voyez le prix total, l’acompte et le solde, puis envoyez la demande. L’hôte confirme avant tout paiement.",
    points: ["Total, acompte et solde sont affichés avant l’envoi", "Vous pouvez réserver pour un proche, même depuis l’étranger"],
  },
  {
    screen: "messages", alt: "Conversation de démonstration entre un client et un agent dans l’application",
    title: "Gardez toutes vos conversations au même endroit",
    text: "Posez vos questions et fixez une visite dans la messagerie de l’application. Chaque échange reste rattaché au bien concerné.",
    points: ["Vous retrouvez qui a dit quoi, et pour quel logement", "Vous êtes prévenu quand on vous répond"],
  },
  {
    screen: "publier", alt: "Écran de publication d’une annonce dans l’application",
    title: "Publiez votre bien depuis votre téléphone",
    text: "Prenez les photos, remplissez la fiche, envoyez. Votre annonce paraît dans l’application et sur le site moboo.ci.",
    points: ["Location ou vente, du studio à l’immeuble", "Pour les propriétaires, les agents et les agences"],
  },
];

const STAY = [
  ["Vous demandez vos dates", "La demande est gratuite. Rien n’est débité à ce moment."],
  ["L’hôte confirme", "Vous êtes prévenu, puis vous payez l’acompte par Mobile Money."],
  ["Moboo garde l’acompte", "Vous recevez l’adresse exacte, l’itinéraire et votre code d’arrivée."],
  ["Vous arrivez", "Vous donnez votre code à l’hôte. Un problème ? Vous le signalez et le versement est suspendu."],
];

const AUDIENCE = [
  { title: "Vous cherchez", items: [
    ["Un logement à louer ou à acheter", "Par commune, quartier, type de bien et budget."],
    ["Un meublé pour quelques nuits", "À réserver en ligne, avec un acompte protégé."],
    ["Une salle pour un événement", "Mariage, réunion, anniversaire : demandez votre date."],
    ["Un agent immobilier", "Avec sa page, ses annonces et les avis de ses clients."],
    ["Une idée du juste prix", "Estimez gratuitement un loyer ou un terrain."],
  ] },
  { title: "Vous proposez", items: [
    ["Un bien à louer ou à vendre", "Publiez avec photos et description, gratuitement pour un particulier."],
    ["Des annonces professionnelles", "Suivez vos annonces et vos demandes dans Mon espace."],
    ["Votre carte d’agent", "Un QR code à montrer : votre client ouvre votre page."],
    ["Une annonce à partager", "Chaque bien a son QR code, à imprimer ou à envoyer."],
    ["Un bien à remettre", "Demandez un état des lieux réalisé par un agent."],
  ] },
];

const faq = (c: StoreConfig) => [
  { q: "Pourquoi laisser mes coordonnées au lieu de télécharger tout de suite ?", a: c.playHref
    ? "Sur Android, ce n’est plus nécessaire : le lien Google Play est sur cette page. Sur iPhone, vos coordonnées nous servent à vous prévenir si l’application n’est pas encore sortie."
    : c.testers
    ? "L’application est en test fermé sur Google Play : il faut être testeur pour l’installer. Après votre inscription, deux liens s’affichent : vous rejoignez le groupe des testeurs, puis vous installez l’application."
    : "L’application est en test fermé sur Google Play : seules les adresses que nous ajoutons à la liste peuvent l’installer. Vous laissez votre adresse Gmail, nous l’ajoutons, puis nous vous envoyons le lien d’installation." },
  { q: "Pourquoi faut-il une adresse Gmail sur Android ?", a: "Google Play reconnaît les testeurs à leur compte Google. Donnez l’adresse utilisée sur votre téléphone Android, sinon le lien ne s’ouvrira pas." },
  { q: "Et pour iPhone ?", a: c.appleHref ? "L’application est sur l’App Store : choisissez « iPhone » en haut de cette page pour ouvrir le lien." : "La version iPhone est en préparation. Inscrivez-vous en choisissant « iPhone » : nous vous écrirons dès sa sortie sur l’App Store." },
  { q: "L’application est-elle payante ?", a: "Non. L’installer, chercher un bien et contacter un annonceur est gratuit. Les forfaits concernent les professionnels qui veulent publier davantage ou mettre leurs annonces en avant." },
  { q: "Que faites-vous de mes coordonnées ?", a: c.testers
    ? "Elles servent uniquement à vous donner accès à l’application et à vous aider si l’installation ne marche pas."
    : "Elles servent uniquement à vous donner accès à l’application : ajouter votre adresse aux testeurs et vous envoyer le lien." },
];

async function ApplicationContent() {
  const settings = await getSiteSettings();
  const stores = storeConfig(settings.mobile_app);
  const FAQ = faq(stores);
  const systems = [...(stores.playHref ? ["Android"] : []), ...(stores.appleHref ? ["iOS"] : [])];
  const ld = [
    breadcrumbLd([{ label: "Accueil", href: "/" }, { label: "Application mobile" }]),
    {
      "@context": "https://schema.org", "@type": "MobileApplication",
      name: "Moboo.ci", url: SITE_URL + PATH, description: DESCRIPTION, inLanguage: "fr",
      applicationCategory: "LifestyleApplication", operatingSystem: systems.length ? systems.join(", ") : "Android",
      image: `${SITE_URL}/application/partage.jpg`, screenshot: ["accueil", "recherche", "meubles", ...STORY.map((s) => s.screen)].map((s) => `${SITE_URL}/application/${s}.webp`),
      offers: { "@type": "Offer", price: "0", priceCurrency: "XOF" },
      publisher: { "@type": "Organization", name: "Moboo.ci", url: SITE_URL },
      ...(stores.playHref || stores.appleHref ? { installUrl: stores.playHref ?? stores.appleHref } : {}),
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
  ];
  const cta = stores.playHref ? "Installer l’application" : "Demander mon accès";

  return (
    <div className="-mb-20 bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />

      {/* Promesse, formulaire et application */}
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <Rings className="pointer-events-none absolute -right-[38%] -top-24 -z-10 w-[130%] text-brand-800 sm:-right-[20%] sm:w-[90%] lg:-right-[8%] lg:-top-10 lg:w-[68%]" />
        <div className="container-page grid gap-x-12 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:items-center lg:py-16 xl:grid-cols-[minmax(0,31rem)_minmax(0,1fr)]">
          <div className="pt-10 lg:pt-0">
            <h1 className="max-w-[14ch] font-display text-[2.5rem] font-extrabold leading-[1.04] tracking-[-0.025em] sm:text-6xl">L’immobilier ivoirien, dans votre poche.</h1>
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-brand-100">Louer, acheter, réserver un meublé ou publier votre bien : l’application Moboo.ci vous suit de la recherche jusqu’à la remise des clés.</p>
            <a href="#inscription" className="mt-6 inline-flex rounded-full bg-accent-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-accent-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden">{cta}</a>
          </div>

          <div className="relative mt-10 h-[21rem] sm:h-[27rem] lg:mt-0 lg:row-span-2 lg:h-[43rem] lg:self-start">
            <Phone screen="meubles" alt="" eager sizes="(max-width: 1024px) 46vw, 270px"
              className="app-rise app-rise-2 !absolute left-[50%] top-10 w-[46%] max-w-[12.5rem] sm:max-w-[15rem] lg:left-auto lg:right-0 lg:top-24 lg:w-[14rem] lg:max-w-none xl:w-[17rem]" />
            <Phone screen="accueil" alt="Accueil de l’application Moboo.ci" eager sizes="(max-width: 1024px) 54vw, 310px"
              className="app-rise !absolute left-[8%] top-0 w-[54%] max-w-[14rem] sm:left-[18%] sm:max-w-[17rem] lg:left-auto lg:right-[10rem] lg:top-4 lg:w-[16rem] lg:max-w-none xl:right-[13.5rem] xl:w-[19.5rem]" />
          </div>

          <div id="inscription" className="relative z-10 -mx-4 scroll-mt-20 rounded-t-[1.75rem] bg-white px-5 pb-10 pt-6 text-ink sm:mx-0 sm:mb-10 sm:rounded-[1.75rem] sm:p-7 lg:mb-0 lg:mt-8">
            <h2 className="mb-4 font-display text-xl font-bold">{stores.playHref ? "Recevoir l’application" : "Recevez le lien de l’application"}</h2>
            <EarlyAccessPanel config={stores} source="landing-app" />
          </div>
        </div>
      </section>

      {/* Visite de l'application */}
      <section className="container-page pb-8 pt-20 lg:pt-28">
        <h2 className="max-w-[20ch] font-display text-[2rem] min-[380px]:text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">Une seule application, du premier regard à l’emménagement</h2>
        <p className="mt-5 max-w-[56ch] text-lg text-slate-600">Toutes les images de cette page sont de vraies captures de l’application, prises avec un compte de démonstration.</p>
        <div className="mt-6 lg:mt-0"><AppStory steps={STORY} /></div>
      </section>

      {/* Réservation protégée */}
      <section className="relative isolate overflow-hidden bg-brand-900 py-20 text-white lg:py-28">
        <div className="container-page grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center lg:gap-20">
          <div>
            <h2 className="max-w-[18ch] font-display text-[2rem] min-[380px]:text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">Votre acompte reste chez Moboo jusqu’à votre arrivée</h2>
            <p className="mt-5 max-w-[56ch] text-lg text-brand-100">Réserver un meublé à distance ne doit pas être un pari. Voici comment se passe un séjour.</p>
            <ol className="mt-10 grid gap-x-10 sm:grid-cols-2">
              {STAY.map(([t, d], i) => (
                <li key={t} className="flex gap-4 border-t border-white/20 py-6">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-accent-400 font-display text-base font-bold">{i + 1}</span>
                  <div><h3 className="font-display text-lg font-bold">{t}</h3><p className="mt-1 text-brand-100">{d}</p></div>
                </li>
              ))}
            </ol>
            <Link href="/garantie-arrivee" className="mt-4 inline-block font-semibold text-white underline decoration-accent-400 decoration-2 underline-offset-4 hover:decoration-white">Lire la garantie d’arrivée</Link>
          </div>
          <div className="mx-auto -mb-20 max-h-[30rem] w-full max-w-[18rem] overflow-hidden lg:-mb-28 lg:max-h-[38rem] lg:max-w-none lg:self-end">
            <Phone screen="recherche" alt="Meublés réservables en ligne, avec la mention « seul un acompte est demandé »" sizes="340px" />
          </div>
        </div>
      </section>

      {/* Pour qui */}
      <section className="container-page py-20 lg:py-28">
        <h2 className="max-w-[22ch] font-display text-[2rem] min-[380px]:text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">Que vous cherchiez un bien ou que vous en proposiez un</h2>
        <div className="mt-12 grid gap-14 lg:grid-cols-2 lg:gap-20">
          {AUDIENCE.map((a) => (
            <div key={a.title}>
              <h3 className="border-b-2 border-brand-800 pb-3 font-display text-2xl font-bold text-brand-800">{a.title}</h3>
              <dl>
                {a.items.map(([t, d]) => (
                  <div key={t} className="border-b border-slate-200 py-5">
                    <dt className="text-lg font-semibold text-ink">{t}</dt>
                    <dd className="mt-1 text-slate-600">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Questions */}
      <section className="bg-slate-50 py-20 lg:py-24">
        <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-20">
          <h2 className="font-display text-[2rem] min-[380px]:text-4xl font-extrabold leading-[1.08] tracking-tight text-ink">Avant de vous inscrire</h2>
          <div>
            {FAQ.map((x) => (
              <details key={x.q} className="group border-b border-slate-200 py-5 first:pt-0">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 rounded text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {x.q}<span aria-hidden="true" className="mt-0.5 text-2xl leading-none text-brand-700 transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
                </summary>
                <p className="mt-3 max-w-[64ch] leading-relaxed text-slate-600">{x.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Dernier appel */}
      <section className="relative isolate overflow-hidden bg-brand-900 py-20 text-white lg:py-24">
        <Rings className="pointer-events-none absolute -left-[30%] -top-10 -z-10 w-[120%] text-brand-800 lg:-left-[12%] lg:w-[60%]" />
        <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center lg:gap-20">
          <div>
            <h2 className="max-w-[16ch] font-display text-[2rem] min-[380px]:text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl">Votre prochain logement est <span className="whitespace-nowrap">peut-être</span> déjà sur la carte.</h2>
            <p className="mt-5 max-w-[46ch] text-lg text-brand-100">
              {stores.playHref ? "Installez l’application et commencez votre recherche." : stores.testers ? "Laissez vos coordonnées : les liens pour installer l’application s’affichent juste après." : "Laissez vos coordonnées : nous ajoutons votre adresse, puis nous vous envoyons le lien d’installation."}
            </p>
          </div>
          <div className="rounded-[1.75rem] bg-white p-5 text-ink sm:p-7"><EarlyAccessPanel config={stores} source="landing-app-bas" /></div>
        </div>
      </section>
    </div>
  );
}

/** Page de capture de l'application Moboo.ci, modifiable dans le constructeur (Apparence › Autres pages du site). */
export default async function Application(props: { params: any; searchParams: any }) {
  return <EditablePage slug="site-application" apercu={props.searchParams?.apercu} modifier={props.searchParams?.modifier}>{await ApplicationContent()}</EditablePage>;
}
