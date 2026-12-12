import Link from "next/link";
import { VideoChannel } from "@/components/backoffice/video-channel";
import { getChannel } from "./actions";

export const dynamic = "force-dynamic";

/** Filtres rapides (cumulables avec le formulaire). */
const PRESETS: [string, string, Record<string, string>][] = [
  ["Toutes", "", {}],
  ["Jamais publiées", "jamais", { published: "never" }],
  ["À publier sur TikTok", "tiktok", { todo: "tiktok" }],
  ["À publier sur Facebook", "facebook", { todo: "facebook" }],
  ["À publier sur Instagram", "instagram", { todo: "instagram" }],
  ["Les plus vues", "vues", { sort: "views" }],
];

export default async function CanalVideos({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const preset = PRESETS.find(([, k]) => k === (searchParams.f ?? "")) ?? PRESETS[0];
  const params = { ...preset[2], ...Object.fromEntries(Object.entries(searchParams).filter(([k, v]) => k !== "f" && v)) };
  const data = await getChannel(params);
  const link = (page: number) => `?${new URLSearchParams({ ...(searchParams as Record<string, string>), page: String(page) })}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Canal vidéos</h1>
        <p className="max-w-3xl text-sm text-muted">
          Toutes les vidéos d’annonces à partager sur TikTok, Facebook, Instagram ou WhatsApp. La copie téléchargée porte le filigrane Moboo
          (logo, moboo.ci, annonceur, référence) qui change de coin, et se termine sur le lien de l’annonce. Sur le site et dans l’application,
          la vidéo reste propre. Rien n’est publié automatiquement : cochez les réseaux une fois la vidéo publiée.
        </p>
      </div>

      {data && (!data.ready.r2 || !data.ready.worker) ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          La copie avec filigrane n’est pas encore disponible : {!data.ready.r2 ? "le stockage Cloudflare R2 n’est pas configuré sur Render" : "l’outil vidéo (ffmpeg) n’est pas installé sur le serveur"}.
          Les légendes et les cases « publiée » fonctionnent déjà.
        </p>
      ) : null}

      {data?.queue && (data.queue.now || data.queue.night) ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
          ⏳ Copies en préparation : <b>{data.queue.now}</b> demandée{data.queue.now > 1 ? "s" : ""} aujourd’hui (faites une à une)
          {" · "}<b>{data.queue.night}</b> prévue{data.queue.night > 1 ? "s" : ""} cette nuit (prêtes au matin).
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2 text-sm">
        {PRESETS.map(([label, k]) => (
          <Link key={k} href={k ? `/admin/canal-videos?f=${k}` : "/admin/canal-videos"}
            className={"rounded-full px-3.5 py-1.5 font-semibold " + (preset[1] === k ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
            {label}
          </Link>
        ))}
      </div>

      <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/canal-videos">
        {preset[1] ? <input type="hidden" name="f" value={preset[1]} /> : null}
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder="Titre de l’annonce" className="input w-52" />
        <input name="commune" defaultValue={searchParams.commune ?? ""} placeholder="Commune (Cocody, Yopougon…)" className="input w-52" />
        <select name="transaction" defaultValue={searchParams.transaction ?? ""} className="input w-40">
          <option value="">Tous les types</option><option value="rent">Locations</option><option value="sale">Ventes</option><option value="furnished">Meublés</option>
        </select>
        <label className="text-xs text-muted">Envoyée du<input type="date" name="from" defaultValue={searchParams.from ?? ""} className="input ml-1 w-40" /></label>
        <label className="text-xs text-muted">au<input type="date" name="to" defaultValue={searchParams.to ?? ""} className="input ml-1 w-40" /></label>
        <select name="state" defaultValue={searchParams.state ?? ""} className="input w-44">
          <option value="">Annonces en ligne</option><option value="all">Toutes les annonces</option>
        </select>
        <button className="rounded-full bg-brand-700 px-4 py-2 font-semibold text-white">Filtrer</button>
      </form>

      {!data ? <p className="text-muted">Canal vidéos indisponible.</p> : (
        <>
          <p className="text-sm text-muted">{data.total.toLocaleString("fr-FR")} vidéo{data.total > 1 ? "s" : ""}</p>
          <VideoChannel items={data.items} />
          {data.total > data.perPage ? (
            <div className="flex gap-3 text-sm">
              {data.page > 1 ? <Link className="font-semibold text-brand-800" href={link(data.page - 1)}>← Précédentes</Link> : null}
              {data.page * data.perPage < data.total ? <Link className="font-semibold text-brand-800" href={link(data.page + 1)}>Suivantes →</Link> : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
