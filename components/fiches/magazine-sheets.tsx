/* eslint-disable @next/next/no-img-element */
import { Fragment, type ReactNode } from "react";
import { DocLogo } from "@/components/documents/doc-render";
import { Qr } from "@/components/fiches/fiche-sheets";
import { foldOrder, numOf, type DataBlock } from "@/lib/fiches/market";
import { fillLine, formatAmount, groupKey, magBuckets, magPageSize, type FicheData, type FicheItem, type FicheSettings, type MagAd, type MagRubric } from "@/lib/fiches/fiche";

/**
 * Magazine dépliant Moboo.ci : 4 pages (une feuille A3 ou tabloïd pliée en deux),
 * rubriques d'annonces avec photo, prix, zone et QR code, emplacements publicitaires.
 * Trois versions : fond bleu, fond blanc, journal. Charte Moboo fixe.
 */

const Pin = () => <svg className="mg-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z" fill="#ea580c" /><circle cx="12" cy="10" r="2.6" fill="#fff" /></svg>;
const money = (n: number) => (n >= 1e6 && n % 1e5 === 0 ? `${String(n / 1e6).replace(".", ",")} M` : formatAmount(n));
const short = (t: string, max: number) => (t.length > max ? t.slice(0, max - 1).replace(/\s\S*$/, "") + "…" : t);

interface Ctx { s: FicheSettings; base: string; num: Map<string, number>; zones: Map<string, string> }
const url = (c: Ctx, it: FicheItem) => c.base + it.path;
const No = ({ c, it }: { c: Ctx; it: FicheItem }) => <>{c.s.showNumber ? <span className="mg-no">{c.num.get(it.key)}</span> : null}{c.zones.get(it.key) ? <span className="mg-zr">{c.zones.get(it.key)}</span> : null}</>;
const Price = ({ it }: { it: FicheItem }) => <span className="mg-price">{money(it.price)}<small> FCFA{it.unit ? ` ${it.unit}` : ""}</small></span>;
const Zone = ({ it }: { it: FicheItem }) => <div className="mg-cz"><Pin />{it.zone}{it.cap ? ` · ${it.cap} pers.` : ""}</div>;

function Card({ it, c }: { it: FicheItem; c: Ctx }) {
  return (
    <div className="mg-card">
      <div className="mg-ph">{it.image ? <img src={it.image} alt="" /> : null}<No c={c} it={it} /></div>
      <div className="mg-cb"><div className="mg-ct">{short(it.title, 44)}</div><Zone it={it} />
        <div className="mg-cf"><Price it={it} /><Qr url={url(c, it)} size={15} /></div></div>
    </div>
  );
}
function Hero({ it, c, label }: { it: FicheItem; c: Ctx; label: string }) {
  return (
    <div className="mg-card mg-big">
      <div className="mg-ph">{it.image ? <img src={it.image} alt="" /> : null}<No c={c} it={it} /><span className="mg-une">{label}</span></div>
      <div className="mg-cb"><div className="mg-ct">{short(it.title, 70)}</div><Zone it={it} />
        <div className="mg-cf"><Price it={it} /><span className="mg-qw"><Qr url={url(c, it)} size={22} /></span></div></div>
    </div>
  );
}
function Mini({ it, c }: { it: FicheItem; c: Ctx }) {
  return (
    <div className="mg-mini">{it.image ? <img src={it.image} alt="" /> : <span />}
      <div><div className="mg-ct">{short(it.title, 34)}</div><Zone it={it} /><Price it={it} /></div>
      <Qr url={url(c, it)} size={14} />
    </div>
  );
}

function Band({ s, k }: { s: FicheSettings; k: MagRubric }) {
  const b = s.magSections[k];
  return <div className="mg-band"><span className="mg-pill">{b.title}</span>{b.sub ? <span className="mg-sub">{b.sub}</span> : null}<i /></div>;
}
function Grid({ items, rows, c, hero }: { items: FicheItem[]; rows: number; c: Ctx; hero?: string }) {
  const [h, ...rest] = hero ? items : [null, ...items];
  return (
    <div className="mg-grid" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
      {h ? <Hero it={h} c={c} label={hero!} /> : null}
      {rest.map((it) => <Card key={it!.key} it={it!} c={c} />)}
    </div>
  );
}

function Head({ c, page, meta }: { c: Ctx; page: number; meta: { edition: number; editionDate: string } }) {
  const s = c.s;
  if (s.magTheme === "journal") {
    return (
      <div className="mg-jhead">
        <span><b>Moboo.ci</b> · Le journal de l’immobilier</span><span>{s.magBand}</span>
        <span>{fillLine("Édition n°{edition} · {date}", meta.edition, meta.editionDate)}</span><span>Page {page}</span>
      </div>
    );
  }
  const logo = <DocLogo ring="var(--mg-ring)" word="var(--mg-word)" />;
  const band = <span className="mg-mag">{page % 2 ? fillLine("Édition n°{edition} · {date}", meta.edition, meta.editionDate) : s.magBand}</span>;
  return <div className="mg-top">{page % 2 ? <>{band}{logo}</> : <>{logo}{band}</>}</div>;
}
const Foot = ({ s, page, total }: { s: FicheSettings; page: number; total: number }) => (
  <div className="mg-foot"><span><b>{s.footerSite}</b>{s.footerPowered ? <> · <span className="mg-o">{s.footerPowered}</span></> : null}</span><span className="mg-hint">{s.footerHint}</span><span>{page}/{total}</span></div>
);

/** Section de chiffres : barres, tableau, grands chiffres ou texte. */
function DataSection({ b }: { b: DataBlock }) {
  const max = Math.max(1, ...b.rows.map((r) => numOf(r.value)));
  return (
    <div className={"mg-data" + (b.wide ? " mg-wide" : "")}>
      <div className="mg-dh">{b.title}</div>
      {b.sub ? <div className="mg-ds">{b.sub}</div> : null}
      {b.kind === "text" || (!b.rows.length && b.text) ? <p className="mg-dt">{b.text}</p> : null}
      {b.look === "kpis" ? (
        <div className="mg-kpis">{b.rows.map((r, i) => <div key={i}><b>{r.value}</b><span>{r.label}</span>{r.range || r.note ? <small>{[r.range, r.note].filter(Boolean).join(" · ")}</small> : null}</div>)}</div>
      ) : b.look === "bars" ? (
        <div className="mg-bars">{b.rows.map((r, i) => (
          <div key={i} className={"mg-bar" + (r.hl ? " mg-hl" : "")}>
            <span className="mg-bl">{r.label}{r.note ? <small>{r.note}</small> : null}</span>
            <span className="mg-bt"><i style={{ width: `${Math.max(4, (numOf(r.value) / max) * 100)}%` }} /></span>
            <span className="mg-bv">{r.value}{r.range ? <small>{r.range}</small> : null}</span>
          </div>
        ))}</div>
      ) : b.kind !== "text" ? (
        <table className="mg-table"><tbody>{b.rows.map((r, i) => (
          <tr key={i} className={r.hl ? "mg-hl" : ""}><th>{r.label}{r.note ? <small>{r.note}</small> : null}</th><td>{r.value}{r.range ? <small>{r.range}</small> : null}</td></tr>
        ))}</tbody></table>
      ) : null}
      {b.kind !== "text" && !b.rows.length ? <p className="mg-dt mg-miss">Chiffres à compléter dans le back-office.</p> : null}
      {b.source ? <p className="mg-src">{b.source}</p> : null}
    </div>
  );
}

/** Image de couverture n° i : annonce choisie, adresse d'image, ou automatique. */
function coverImg(s: FicheSettings, items: FicheItem[], auto: (FicheItem | undefined)[], i: number) {
  const v = s.magCover[i]?.trim();
  if (v) { const it = items.find((x) => x.key === v); if (it) return it.image; if (/^https:\/\//.test(v)) return v; }
  return auto[i]?.image ?? "";
}

function Cover({ c, data, b, meta }: { c: Ctx; data: FicheData; b: ReturnType<typeof magBuckets>; meta: { edition: number; editionDate: string } }) {
  const s = c.s;
  const auto = [b.rent.cover[0] ?? b.rent.inner[0], b.furnished.cover[0] ?? b.furnished.inner[0], b.event.cover[0] ?? b.event.inner[0]];
  const img = [0, 1, 2].map((i) => coverImg(s, data.items, auto, i));
  const scan = s.scanUrl.trim() || `${c.base}/annonces`;
  const cols = (["rent", "furnished", "event"] as MagRubric[]).filter((k) => s.magSections[k].on && b[k].cover.length);
  const spons = (
    <div className="mg-spons" style={{ gridTemplateColumns: `repeat(${Math.max(1, cols.length)}, minmax(0, 1fr))` }}>
      {cols.map((k) => (
        <div key={k} className={`mg-spon mg-s-${k}`}><div className="mg-sh">{k === "rent" ? `${s.magSections.rent.title.replace(/^Logements /, "")} · à la une` : s.magSections[k].title}</div>
          {b[k].cover.map((it) => <Mini key={it.key} it={it} c={c} />)}</div>
      ))}
    </div>
  );
  const edLine = fillLine(s.editionLine, meta.edition, meta.editionDate);
  if (s.magTheme === "journal") {
    return (
      <>
        <div className="mg-jtopline"><span>{edLine}</span><span>Gratuit · ne peut être vendu</span><span>{s.footerSite}</span></div>
        <div className="mg-mast"><DocLogo big /><div><div className="mg-mt">Le journal de l’immobilier</div><div className="mg-ms">{s.magKicker} <b>{s.magTitle}</b></div></div></div>
        <div className="mg-jlead">
          <div className="mg-jmain">
            <div className="mg-jphoto">{img[0] ? <img src={img[0]} alt="" /> : null}</div>
            <h1>{s.magTitle} : {s.magTagline}</h1>
            <p>{s.magTaglineBold} {s.magShowStamp ? <>Plus de <b>{s.magStampValue.replace(/\+$/, "")}</b> {s.magStampText}.</> : null} Scannez le QR code de chaque annonce pour voir les photos et contacter l’annonceur.</p>
          </div>
          <div className="mg-jside">
            {img[1] ? <div className="mg-jsmall"><img src={img[1]} alt="" /></div> : null}
            {img[2] ? <div className="mg-jsmall"><img src={img[2]} alt="" /></div> : null}
            <div className="mg-jscan"><Qr url={scan} size={22} /><span><b>{s.scanTitle}</b>{s.scanText}</span></div>
          </div>
        </div>
        {spons}
      </>
    );
  }
  return (
    <>
      <div className="mg-cover">
        <div className="mg-ctop"><DocLogo big ring="var(--mg-ring)" word="var(--mg-word)" /><span className="mg-ed"><b>{edLine.split(" — ")[0]}</b>{edLine.includes(" — ") ? <><br />{edLine.split(" — ").slice(1).join(" — ")}</> : null}</span></div>
        <div className="mg-kick">{s.magKicker}</div>
        <h1>{s.magTitle}</h1>
        <p className="mg-tag">{s.magTagline}<br /><b>{s.magTaglineBold}</b></p>
        {s.magShowStamp ? <div className="mg-stamp"><b>{s.magStampValue}</b><span>{s.magStampText}</span></div> : null}
        {img.map((src, i) => (src ? <div key={i} className={`mg-bub mg-b${i}`}><img src={src} alt="" /></div> : null))}
        <div className="mg-scan"><span className="mg-qw"><Qr url={scan} size={20} /></span><span><b>{s.scanTitle}</b><br />{s.scanText}</span></div>
      </div>
      {spons}
    </>
  );
}

function Ad({ ad, c, cls }: { ad: MagAd; c: Ctx; cls: string }) {
  if (ad.image) return <div className={`mg-ad mg-adimg ${cls}`}><img src={ad.image} alt="" />{ad.url ? <span className="mg-qw mg-adq"><Qr url={ad.url} size={14} /></span> : null}</div>;
  return <div className={`mg-ad ${cls}`}><b>{ad.title}</b><span>{ad.text}</span>{ad.url ? <span className="mg-qw"><Qr url={ad.url} size={14} /></span> : null}</div>;
}

export interface MagMeta { edition: number; editionDate: string }

/** Les 4 pages (ou 2 feuilles à plier : extérieur 4 | 1, intérieur 2 | 3). */
export function MagazineSheets({ data, meta, base }: { data: FicheData; meta: MagMeta; base: string }) {
  const s = data.settings;
  const key = groupKey(s);
  const b = magBuckets(data.items, key);
  const num = new Map<string, number>();
  const order: FicheItem[] = [...b.rent.cover, ...b.furnished.cover, ...b.event.cover, ...b.rent.inner, ...b.sale.inner, ...b.terrain.inner, ...b.furnished.inner, ...b.event.inner];
  order.forEach((it, i) => num.set(it.key, i + 1));
  // Ruban de zone sur la première annonce de chaque zone, dans chaque bloc d'annonces.
  const zones = new Map<string, string>();
  if (key) for (const list of [b.rent.inner, b.sale.inner, b.terrain.inner, b.furnished.inner, b.event.inner]) list.forEach((it, j) => { if (j === 0 || key(list[j - 1]) !== key(it)) zones.set(it.key, key(it)); });
  const c: Ctx = { s, base, num, zones };
  const on = (k: MagRubric) => s.magSections[k].on;
  const { w, h, k, bw, bh } = magPageSize(s);

  const base4: ReactNode[] = [
    <Cover key="c" c={c} data={data} b={b} meta={meta} />,
    <>
      <Head c={c} page={2} meta={meta} />
      {on("rent") ? <><Band s={s} k="rent" /><Grid items={b.rent.inner} rows={4} c={c} hero="Coup de cœur" /></> : <Empty />}
    </>,
    <>
      <Head c={c} page={3 + Math.min(4, s.magDataPages?.length ?? 0)} meta={meta} />
      {on("sale") ? <><Band s={s} k="sale" /><Grid items={b.sale.inner} rows={on("terrain") ? 2 : 4} c={c} /></> : null}
      {on("terrain") ? <><Band s={s} k="terrain" /><Grid items={b.terrain.inner} rows={on("sale") ? 2 : 4} c={c} /></> : null}
      {!on("sale") && !on("terrain") ? <Empty /> : null}
    </>,
    <>
      <Head c={c} page={4 + Math.min(4, s.magDataPages?.length ?? 0)} meta={meta} />
      {on("furnished") ? <><Band s={s} k="furnished" /><Grid items={b.furnished.inner} rows={1} c={c} /></> : null}
      {on("event") ? <><Band s={s} k="event" /><Grid items={b.event.inner} rows={1} c={c} /></> : null}
      {s.magShowAds ? <>
        <div className="mg-band"><span className="mg-pill">Espace publicité</span><span className="mg-sub">entreprises</span><i /></div>
        <div className="mg-ads"><Ad ad={s.magAds[0]} c={c} cls="mg-a1" /><Ad ad={s.magAds[1]} c={c} cls="" /><Ad ad={s.magAds[2]} c={c} cls="" /></div>
      </> : null}
      {s.magShowInfo ? (
        <div className="mg-info">
          <div><div className="mg-ih">Comment ça marche ?</div><ol><li><b>Scannez</b> le QR code du bien qui vous plaît.</li><li><b>Voyez</b> toutes les photos, la vidéo et le détail sur Moboo.ci.</li><li><b>Contactez</b> l’annonceur ou réservez en ligne.</li></ol>{s.magContact ? <p className="mg-contact">{s.magContact}</p> : null}</div>
          <div><div className="mg-ih">Vous avez un bien ?</div><span className="mg-it">Publiez-le sur Moboo.ci et touchez des milliers de visiteurs.</span><span className="mg-qw"><Qr url={`${base}/publier`} size={17} /></span></div>
          <div><div className="mg-ih">Moboo.ci partout</div><span className="mg-qw"><Qr url={`${base}/telecharger`} size={17} /></span><span className="mg-it">Annonces, résidences meublées et espaces, sur le site et l’application.</span></div>
        </div>
      ) : null}
    </>,
  ];

  // Pages « Chiffres du marché » insérées après la page Location.
  const dataList = (s.magDataPages ?? []).slice(0, 4);
  const dataPages: ReactNode[] = dataList.map((blocks, j) => (
    <Fragment key={`d${j}`}>
      <Head c={c} page={3 + j} meta={meta} />
      <div className="mg-band"><span className="mg-pill">Chiffres du marché</span><span className="mg-sub">{s.magZone}</span><i /></div>
      <div className="mg-dgrid">{blocks.map((b) => <DataSection key={b.id} b={b} />)}</div>
    </Fragment>
  ));
  const pages: ReactNode[] = [base4[0], base4[1], ...dataPages, base4[2], base4[3]];
  // Pliage : le nombre de pages doit être un multiple de 4 (pages blanches ajoutées à la fin sinon).
  const fold = s.magPrint === "a3";
  while (fold && pages.length % 4) pages.splice(pages.length - 1, 0, <div key={`b${pages.length}`} className="mg-blank">Page de notes</div>);
  const total = pages.length;
  const page = (i: number) => (
    <section key={i} className={`fz-page mg-page mg-${s.magTheme}`} style={{ width: `${w}mm`, height: `${h}mm` }}>
      <div className="mg-base" style={{ width: `${bw}mm`, height: `${bh}mm`, transform: `scale(${k})` }}>
        <div className={"mg-in" + (i === 0 ? " mg-p1" : "")}>{pages[i]}<Foot s={s} page={i + 1} total={total} /></div>
      </div>
    </section>
  );
  if (fold) return <>{foldOrder(total).map(([a, b2], j) => <div key={j} className="mg-spread">{page(a - 1)}{page(b2 - 1)}</div>)}</>;
  return <>{pages.map((_, i) => page(i))}</>;
}

const Empty = () => <div className="mg-empty">Rubrique masquée : activez une rubrique pour remplir cette page.</div>;

/** Feuille de style du magazine (écran et impression). */
export function magazineCss(s: FicheSettings) {
  const { w, h } = magPageSize(s);
  const t = s.magTheme;
  const vars = t === "bleu"
    ? "--mg-bg:#1e3a8a; --mg-bg2:#1e40af; --mg-ink:#fff; --mg-muted:#bfd3fe; --mg-ring:#fff; --mg-word:#fff; --mg-line:#ea580c; --mg-foot:#172554; --mg-big:#ea580c; --mg-bigprice:#c2410c; --mg-sb:#2563eb;"
    : t === "blanc"
      ? "--mg-bg:#fff; --mg-bg2:#eff4ff; --mg-ink:#0f172a; --mg-muted:#475569; --mg-ring:#1e40af; --mg-word:#1e3a8a; --mg-line:#1e40af; --mg-foot:#1e3a8a; --mg-big:#1e40af; --mg-bigprice:#1e40af; --mg-sb:#1e40af;"
      : "--mg-bg:#fff; --mg-bg2:#f8fafc; --mg-ink:#0f172a; --mg-muted:#334155; --mg-ring:#1e40af; --mg-word:#1e3a8a; --mg-line:#0f172a; --mg-foot:#0f172a; --mg-big:#0f172a; --mg-bigprice:#0f172a; --mg-sb:#1e40af;";
  const P = "font-family: var(--font-poppins), Poppins, sans-serif;";
  return `
@page { size: ${s.magPrint === "a3" ? w * 2 : w}mm ${h}mm; margin: 0; }
.mg-spread { display: flex; width: ${w * 2}mm; height: ${h}mm; }
.fz-sheets .mg-spread { break-after: page; page-break-after: always; }
.fz-sheets .mg-spread:last-child { break-after: auto; page-break-after: auto; }
.fz-sheets .mg-spread .fz-page { break-after: avoid !important; page-break-after: avoid !important; box-shadow: none; }
@media screen { .fz-sheets .mg-spread { box-shadow: 0 6px 24px rgba(15,23,42,.18); } }
.mg-page { position: relative; overflow: hidden; ${vars} background: var(--mg-bg); color: var(--mg-ink); font-family: var(--font-inter), Inter, system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; flex: none; }
.mg-page *, .mg-page *::before, .mg-page *::after { box-sizing: border-box; }
.mg-base { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.mg-in { position: absolute; inset: 0; padding: 7mm 7mm 0; display: flex; flex-direction: column; }
.mg-in.mg-p1 { padding: 0; }
.mg-page .logo { display: inline-flex; align-items: center; gap: 1.6mm; } .mg-page .logo svg { width: 9mm; height: 8.2mm; }
.mg-page .logo .word { ${P} font-weight: 900; font-size: 16pt; letter-spacing: -.02em; } .mg-page .logo .ci { font-weight: 700; opacity: .85; }
.mg-page .logo.big svg { width: 12mm; height: 11mm; } .mg-page .logo.big .word { font-size: 22pt; }
.mg-top { display: flex; align-items: center; justify-content: space-between; height: 12mm; flex: none; }
.mg-mag { ${P} font-weight: 700; font-size: 9pt; color: var(--mg-muted); text-transform: uppercase; letter-spacing: .06em; }
.mg-band { display: flex; align-items: center; gap: 2.5mm; margin: 2.5mm 0 2mm; flex: none; }
.mg-pill { background: #ea580c; color: #fff; ${P} font-weight: 800; font-size: 11pt; padding: 1.2mm 4mm; border-radius: 10mm; box-shadow: 0 .6mm 0 #c2410c; white-space: nowrap; }
.mg-sub { font-size: 8pt; font-weight: 600; color: var(--mg-muted); white-space: nowrap; }
.mg-band i { flex: 1; height: .5mm; background: var(--mg-line); opacity: .7; }
.mg-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2.4mm; }
.mg-card { background: #fff; color: #0f172a; border-radius: 2.6mm; overflow: hidden; display: flex; flex-direction: column; min-height: 0; ${t === "bleu" ? "" : "border: .3mm solid #e2e8f0; box-shadow: 0 .6mm 2mm rgba(15,23,42,.08);"} }
.mg-ph { position: relative; height: 46%; flex: none; background: #e2e8f0; }
.mg-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mg-no { position: absolute; right: 1.4mm; top: 1.4mm; width: 6mm; height: 6mm; border-radius: 50%; background: #ea580c; color: #fff; ${P} font-weight: 800; font-size: 7pt; display: grid; place-items: center; border: .4mm solid #fff; }
.mg-zr { position: absolute; left: 0; top: 1.4mm; background: #1e40af; color: #fff; ${P} font-weight: 800; font-size: 7pt; padding: .6mm 2.4mm .6mm 1.6mm; border-radius: 0 3mm 3mm 0; max-width: 80%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mg-journal .mg-zr { background: #ea580c; border-radius: 0; }
.mg-une { position: absolute; left: 0; bottom: 2mm; background: #ea580c; color: #fff; ${P} font-weight: 800; font-size: 9pt; padding: 1mm 3mm; border-radius: 0 6mm 6mm 0; }
.mg-cb { flex: 1; min-height: 0; padding: 1.6mm 1.8mm; display: flex; flex-direction: column; }
.mg-ct { font-weight: 700; font-size: 7.4pt; line-height: 1.22; max-height: 2.44em; overflow: hidden; }
.mg-cz { display: flex; align-items: center; gap: .6mm; font-size: 6.6pt; color: #475569; font-weight: 600; margin-top: .6mm; white-space: nowrap; overflow: hidden; }
.mg-pin { width: 2.6mm; height: 2.6mm; flex: none; }
.mg-cf { margin-top: auto; display: flex; align-items: flex-end; justify-content: space-between; gap: 1mm; }
.mg-price { background: #ea580c; color: #fff; ${P} font-weight: 800; font-size: 8.6pt; line-height: 1.05; padding: 1mm 2mm; border-radius: 1.6mm; }
.mg-price small { display: block; font-size: 5.6pt; font-weight: 600; opacity: .95; }
.mg-qw { display: block; background: #fff; padding: .7mm; border-radius: 1.2mm; flex: none; }
.mg-big { grid-column: span 2; grid-row: span 2; background: var(--mg-big); color: #fff; }
.mg-big .mg-ph { height: 62%; } .mg-big .mg-ct { ${P} font-size: 12pt; max-height: 2.5em; } .mg-big .mg-cz { color: #fff; font-size: 8pt; }
.mg-big .mg-price { background: #fff; color: var(--mg-bigprice); font-size: 15pt; padding: 1.6mm 3mm; } .mg-big .mg-price small { font-size: 7pt; }
.mg-foot { flex: none; height: 9mm; margin: auto -7mm 0; padding: 0 7mm; display: flex; align-items: center; justify-content: space-between; gap: 4mm; font-size: 7.2pt; background: var(--mg-foot); color: #dbe6fe; }
.mg-p1 .mg-foot { margin: 3mm 0 0; }
.mg-foot b { ${P} font-size: 10pt; color: #fff; } .mg-o { color: #fdba74; font-weight: 700; } .mg-hint { flex: 1; text-align: center; }
/* Chiffres du marché */
.mg-dgrid { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; align-content: start; overflow: hidden; }
.mg-data { background: ${t === "bleu" ? "#fff" : "#fff"}; color: #0f172a; border-radius: ${t === "journal" ? "0" : "2.6mm"}; padding: 3mm 3.5mm; ${t === "journal" ? "border-top: 1mm solid #0f172a;" : t === "blanc" ? "border: .3mm solid #e2e8f0;" : ""} break-inside: avoid; }
.mg-wide { grid-column: span 2; }
.mg-dh { ${P} font-weight: 800; font-size: 11.5pt; line-height: 1.15; color: #1e3a8a; }
.mg-ds { font-size: 7.4pt; color: #64748b; margin-top: .5mm; }
.mg-dt { font-size: 8.6pt; line-height: 1.45; color: #334155; margin: 2mm 0 0; white-space: pre-line; } .mg-miss { color: #c2410c; font-style: italic; }
.mg-src { font-size: 6.4pt; color: #94a3b8; margin: 2mm 0 0; }
.mg-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(38mm, 1fr)); gap: 2.4mm; margin-top: 2.5mm; }
.mg-kpis > div { background: #eff4ff; border-radius: 2mm; padding: 2.4mm 3mm; }
.mg-kpis b { display: block; ${P} font-weight: 900; font-size: 14pt; color: #ea580c; line-height: 1.1; }
.mg-kpis span { display: block; font-size: 7.6pt; font-weight: 700; color: #0f172a; margin-top: .6mm; } .mg-kpis small { display: block; font-size: 6.6pt; color: #64748b; }
.mg-bars { margin-top: 2.5mm; display: flex; flex-direction: column; gap: 1.6mm; }
.mg-bar { display: grid; grid-template-columns: 34% 1fr 30%; gap: 2mm; align-items: center; font-size: 7.6pt; }
.mg-bl { font-weight: 700; line-height: 1.15; } .mg-bl small { display: block; font-weight: 500; font-size: 6.2pt; color: #94a3b8; }
.mg-bt { height: 3.6mm; background: #eff4ff; border-radius: 1mm; overflow: hidden; } .mg-bt i { display: block; height: 100%; background: #1e40af; border-radius: 1mm; }
.mg-hl .mg-bt i { background: #ea580c; } .mg-hl .mg-bl { color: #c2410c; }
.mg-bv { ${P} font-weight: 800; font-size: 7.8pt; color: #1e3a8a; text-align: right; line-height: 1.15; } .mg-bv small { display: block; font-family: var(--font-inter), Inter, sans-serif; font-weight: 500; font-size: 6.2pt; color: #64748b; }
.mg-table { width: 100%; border-collapse: collapse; margin-top: 2mm; font-size: 8pt; }
.mg-table th { text-align: left; font-weight: 600; padding: 1.4mm 0; border-bottom: .2mm solid #e2e8f0; } .mg-table th small { display: block; font-weight: 500; font-size: 6.4pt; color: #94a3b8; }
.mg-table td { text-align: right; ${P} font-weight: 800; color: #1e3a8a; padding: 1.4mm 0; border-bottom: .2mm solid #e2e8f0; white-space: nowrap; } .mg-table td small { display: block; font-family: var(--font-inter), Inter, sans-serif; font-weight: 500; font-size: 6.4pt; color: #64748b; }
.mg-table tr.mg-hl th, .mg-table tr.mg-hl td { color: #c2410c; }
.mg-blank { flex: 1; display: grid; place-items: center; color: var(--mg-muted); font-size: 9pt; }
.mg-empty { flex: 1; display: grid; place-items: center; color: var(--mg-muted); font-size: 10pt; border: .5mm dashed var(--mg-muted); border-radius: 3mm; margin: 4mm 0; }
/* Couverture bleu / blanc */
.mg-cover { position: relative; height: 128mm; flex: none; overflow: hidden; padding: 8mm 9mm; background: ${t === "bleu" ? "radial-gradient(120% 90% at 85% 30%, #2563eb 0%, #1e40af 45%, #1e3a8a 100%)" : "linear-gradient(160deg, #eff4ff 0%, #fff 60%)"}; }
.mg-ctop { display: flex; justify-content: space-between; align-items: flex-start; }
.mg-ed { text-align: right; font-size: 8.5pt; color: var(--mg-muted); font-weight: 600; } .mg-ed b { color: #ea580c; ${P} font-size: 11pt; }
.mg-kick { margin-top: 9mm; ${P} font-weight: 700; font-size: 12pt; color: #ea580c; text-transform: uppercase; letter-spacing: .1em; }
.mg-cover h1 { margin: 0; ${P} font-weight: 900; font-size: 50pt; line-height: .95; letter-spacing: -.03em; color: var(--mg-ink); max-width: 110mm; }
.mg-tag { margin: 3mm 0 0; font-size: 12pt; line-height: 1.35; color: var(--mg-muted); max-width: 88mm; } .mg-tag b { color: var(--mg-ink); }
.mg-stamp { position: absolute; left: 9mm; bottom: 9mm; display: flex; align-items: center; gap: 2.5mm; background: #ea580c; color: #fff; border-radius: 3mm; padding: 2mm 4mm; box-shadow: 0 1mm 0 #c2410c; }
.mg-stamp b { ${P} font-weight: 900; font-size: 22pt; line-height: 1; } .mg-stamp span { font-size: 8.5pt; font-weight: 600; max-width: 34mm; line-height: 1.2; }
.mg-bub { position: absolute; border-radius: 50%; overflow: hidden; border: 1.6mm solid #fff; box-shadow: 0 2mm 6mm rgba(0,0,0,.25); }
.mg-bub img { width: 100%; height: 100%; object-fit: cover; }
.mg-b0 { width: 62mm; height: 62mm; right: 30mm; top: 20mm; } .mg-b1 { width: 40mm; height: 40mm; right: 6mm; top: 62mm; } .mg-b2 { width: 34mm; height: 34mm; right: 64mm; top: 76mm; }
.mg-scan { position: absolute; right: 9mm; bottom: 7mm; display: flex; flex-direction: row-reverse; align-items: center; gap: 2mm; font-size: 7.5pt; color: var(--mg-muted); text-align: right; }
.mg-scan b { ${P} color: #ea580c; font-size: 10pt; }
.mg-spons { flex: 1; min-height: 0; display: grid; gap: 3mm; padding: 4mm 7mm 0; }
.mg-spon { border-radius: 3mm; padding: 2.4mm; display: flex; flex-direction: column; gap: 2mm; min-height: 0; }
.mg-s-rent { background: #ea580c; } .mg-s-furnished { background: var(--mg-sb); } .mg-s-event { background: #0f172a; }
.mg-sh { ${P} font-weight: 800; font-size: 9.5pt; color: #fff; text-align: center; text-transform: uppercase; letter-spacing: .03em; }
.mg-mini { flex: 1; min-height: 0; background: #fff; color: #0f172a; border-radius: 2mm; display: flex; gap: 1.6mm; padding: 1.4mm; align-items: stretch; }
.mg-mini > img { width: 17mm; flex: none; object-fit: cover; border-radius: 1.4mm; }
.mg-mini > div { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mg-mini .mg-ct { font-size: 6.8pt; } .mg-mini .mg-cz { font-size: 6pt; } .mg-mini .mg-price { margin-top: auto; align-self: flex-start; font-size: 7.6pt; padding: .7mm 1.5mm; }
.mg-mini .fz-qr { align-self: center; }
/* Page 4 */
.mg-page .mg-grid[style*="repeat(1,"] { flex: none; height: 58mm; }
.mg-ads { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 2.4mm; height: 40mm; flex: none; }
.mg-ad { position: relative; border: .5mm dashed ${t === "bleu" ? "#fdba74" : "#ea580c"}; border-radius: 2.6mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 2mm 4mm; gap: 1mm; background: ${t === "bleu" ? "rgba(255,255,255,.08)" : "#fff7ed"}; overflow: hidden; }
.mg-ad b { ${P} font-size: 14pt; color: #ea580c; line-height: 1.1; } .mg-ad span:not(.mg-qw) { font-size: 7.4pt; color: var(--mg-muted); }
.mg-adimg { border: 0; padding: 0; } .mg-adimg > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.mg-adq { position: absolute; right: 1.5mm; bottom: 1.5mm; }
.mg-info { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 2.4mm; margin: 3mm 0; flex: 1; min-height: 0; max-height: 52mm; }
.mg-info > div { background: var(--mg-bg2); border-radius: 2.6mm; padding: 2.5mm 3mm; font-size: 7.6pt; color: ${t === "bleu" ? "#dbe6fe" : "#334155"}; display: flex; flex-wrap: wrap; gap: 1.5mm; align-content: flex-start; }
.mg-ih { width: 100%; ${P} font-weight: 800; font-size: 10pt; color: ${t === "bleu" ? "#fff" : "#1e3a8a"}; }
.mg-info ol { margin: 0; padding-left: 4mm; line-height: 1.45; } .mg-info ol b { color: #ea580c; }
.mg-it { flex: 1; min-width: 20mm; } .mg-contact { width: 100%; margin: 1mm 0 0; ${P} font-weight: 800; font-size: 10pt; color: #ea580c; }
${t === "journal" ? `
/* Journal : une, filets noirs, rubriques en bandeaux */
.mg-journal .mg-in.mg-p1 { padding: 7mm 8mm 0; }
.mg-jtopline { display: flex; justify-content: space-between; font-size: 7.5pt; font-weight: 600; color: #334155; text-transform: uppercase; letter-spacing: .05em; border-top: .4mm solid #0f172a; border-bottom: .2mm solid #0f172a; padding: 1mm 0; flex: none; }
.mg-mast { display: flex; align-items: center; gap: 5mm; padding: 3mm 0 2.5mm; border-bottom: 1.4mm solid #0f172a; flex: none; }
.mg-mast .logo.big svg { width: 16mm; height: 14.6mm; } .mg-mast .logo.big .word { font-size: 28pt; }
.mg-mt { ${P} font-weight: 900; font-size: 25pt; line-height: 1; text-transform: uppercase; letter-spacing: -.01em; color: #0f172a; }
.mg-ms { margin-top: 1mm; ${P} font-weight: 600; font-size: 10pt; color: #ea580c; text-transform: uppercase; letter-spacing: .08em; } .mg-ms b { color: #1e3a8a; }
.mg-jlead { display: grid; grid-template-columns: 2fr 1fr; gap: 4mm; padding: 3mm 0; border-bottom: .3mm solid #0f172a; height: 112mm; flex: none; }
.mg-jmain { display: flex; flex-direction: column; min-height: 0; border-right: .2mm solid #94a3b8; padding-right: 4mm; }
.mg-jphoto { flex: 1; min-height: 0; } .mg-jphoto img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mg-jmain h1 { margin: 2.5mm 0 1mm; ${P} font-weight: 900; font-size: 19pt; line-height: 1.05; color: #0f172a; }
.mg-jmain p { margin: 0; font-size: 8.6pt; line-height: 1.4; color: #334155; } .mg-jmain p b { color: #ea580c; }
.mg-jside { display: flex; flex-direction: column; gap: 3mm; min-height: 0; }
.mg-jsmall { flex: 1; min-height: 0; } .mg-jsmall img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mg-jscan { display: flex; align-items: center; gap: 2mm; font-size: 7.5pt; color: #334155; border-top: .2mm solid #0f172a; padding-top: 2mm; } .mg-jscan b { display: block; ${P} color: #ea580c; font-size: 10pt; }
.mg-journal .mg-spons { padding: 3mm 0 0; }
.mg-journal .mg-spon { background: #fff; border-radius: 0; border-top: 1mm solid #0f172a; padding: 1.5mm 0 0; }
.mg-journal .mg-sh { color: #0f172a; text-align: left; border-bottom: .2mm solid #0f172a; padding-bottom: 1mm; }
.mg-journal .mg-mini { border-radius: 0; border-bottom: .2mm dashed #94a3b8; padding: 1mm 0; }
.mg-journal .mg-mini > img { border-radius: 0; }
.mg-jhead { display: flex; justify-content: space-between; gap: 3mm; height: 9mm; align-items: center; flex: none; font-size: 7.4pt; font-weight: 600; color: #334155; text-transform: uppercase; letter-spacing: .04em; border-top: .4mm solid #0f172a; border-bottom: 1mm solid #0f172a; }
.mg-jhead b { ${P} color: #1e3a8a; text-transform: none; font-size: 9pt; }
.mg-journal .mg-band { margin: 3mm 0 2mm; }
.mg-journal .mg-pill { background: #0f172a; border-radius: 0; box-shadow: 4px 0 0 #ea580c; text-transform: uppercase; letter-spacing: .04em; font-size: 10pt; }
.mg-journal .mg-band i { height: .3mm; opacity: 1; }
.mg-journal .mg-card { border-radius: 0; border: 0; border-top: .6mm solid #0f172a; box-shadow: none; }
.mg-journal .mg-card .mg-cb { padding: 1.4mm 0 0; }
.mg-journal .mg-ph img { filter: saturate(1.05); }
.mg-journal .mg-price { background: none; color: #ea580c; padding: 0; font-size: 10pt; } .mg-journal .mg-price small { color: #475569; }
.mg-journal .mg-big { background: #fff; color: #0f172a; border-top: 1.2mm solid #0f172a; }
.mg-journal .mg-big .mg-cz { color: #475569; } .mg-journal .mg-big .mg-ct { font-size: 16pt; line-height: 1.1; max-height: 2.3em; }
.mg-journal .mg-big .mg-price { background: none; color: #ea580c; font-size: 20pt; padding: 0; }
.mg-journal .mg-une { background: #0f172a; border-radius: 0; }
.mg-journal .mg-no { background: #0f172a; border-radius: 0; }
.mg-journal .mg-ad { border-radius: 0; border: .4mm solid #0f172a; background: #f8fafc; }
.mg-journal .mg-info > div { border-radius: 0; border-top: 1mm solid #0f172a; background: #fff; padding-left: 0; }
` : ""}
`;
}
