import { siteListingForm } from "@/lib/api";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingEditor } from "@/components/listing-editor";
import { AdminListingExtras } from "@/components/admin-listing-extras";
import { TwinNotice } from "@/components/backoffice/twin-notice";
import { OwnerTransfer } from "@/components/backoffice/owner-transfer";
import { getSiteSettings } from "@/lib/settings";
import { editorLists, getTaxonomies } from "@/lib/taxonomies";
import { draftFromListing } from "@/lib/listing-draft";
import { getAdminListing, saveAdminListingAction } from "../actions";

/** Vues de l'annonce : visiteurs et robots séparés, ancien cumul à part, et ce que la fiche affiche. */
function ViewsSplit({ l, mode }: { l: { views?: number; viewsBefore?: number | null; robotViews?: number }; mode?: string }) {
  const views = l.views ?? 0, robots = l.robotViews ?? 0, before = Math.min(views, l.viewsBefore ?? 0);
  const n = (x: number) => x.toLocaleString("fr-FR");
  return (
    <p className="mt-1 text-sm text-muted">
      <b className="text-ink">{n(views - before)}</b> visiteur(s) · <b className="text-ink">{n(robots)}</b> robot(s)
      {before ? <> · <b className="text-ink">{n(before)}</b> avant la séparation (mélangés)</> : null} · total <b className="text-ink">{n(views + robots)}</b>.{" "}
      Sur la fiche : {mode === "hidden" ? "rien" : mode === "visitors" ? "visiteurs seulement" : "total, robots compris"} (<Link href="/admin/reglages/listing" className="font-semibold text-brand-800 hover:underline">changer</Link>)
    </p>
  );
}

export default async function AdminEditListing({ params, searchParams }: { params: { id: string }; searchParams: { creee?: string } }) {
  const [l, settings, tax] = await Promise.all([getAdminListing(params.id), getSiteSettings(), getTaxonomies()]);
  if (!l) notFound();
  // API pas encore à jour : on garde l'ancien lien.
  const viewHref: string | null = l.publicPath === undefined ? `/annonce/${l.id}` : l.publicPath;
  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Link href="/admin/immobilier" className="text-sm font-semibold text-brand-800 hover:underline">← Annonces</Link>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">{l.title}</h1>
          <p className="text-sm text-muted">Créée le {new Date(l.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
          <ViewsSplit l={l} mode={settings.listing.viewsMode} />
        </div>
        {viewHref ? <a href={viewHref} target="_blank" rel="noopener" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">Voir sur le site ↗</a>
          : <span className="rounded-md bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-600">Pas visible sur le site</span>}
      </div>
      {l.twin ? <TwinNotice id={l.id} twin={l.twin} /> : viewHref ? null : <p className="rounded-md bg-amber-50 px-4 py-2 text-sm text-amber-900">Cette annonce n’est pas visible sur le site : vérifiez son statut, sa validation et sa date d’expiration dans les réglages ci-dessous.</p>}
      {searchParams.creee ? <p className="rounded-md bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">Annonce créée. Réglez ci-dessous son propriétaire et sa mise en avant.</p> : null}
      <OwnerTransfer kind="listing" id={l.id} />
      <AdminListingExtras
        id={l.id}
        ownerField={false}
        labels={tax.label}
        initial={{
          status: l.status, featured: !!l.featured, labels: Array.isArray(l.labels) ? l.labels : [],
          expiresAt: l.expiresAt ?? null, ownerPhone: l.ownerPhone ?? null, ownerName: l.ownerName ?? null,
        }}
      />
      <ListingEditor id={l.id} initial={draftFromListing(l)} maxPhotos={settings.submit.maxPhotos} form={await siteListingForm(settings.forms.listingForm)} team viewHref={viewHref} saveAction={saveAdminListingAction} {...editorLists(tax)} />
    </div>
  );
}
