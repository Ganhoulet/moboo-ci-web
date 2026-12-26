import { ImageResponse } from "next/og";

/** Aperçu d'un profil partagé (1200×630) : dessin seul, sans accès à l'API. */
export const PRO_CARD_SIZE = { width: 1200, height: 630 };
const size = PRO_CARD_SIZE;
const BLUE = "#1e40af";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export function Logo({ color = "#ffffff" }: { color?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width="58" height="53" viewBox="0 0 48 44">
        <g fill="none" stroke={color} strokeWidth="5">
          <circle cx="24" cy="13" r="10" /><circle cx="15" cy="29" r="10" /><circle cx="33" cy="29" r="10" />
        </g>
      </svg>
      <div style={{ fontSize: 46, fontWeight: 800, color }}>Moboo</div>
    </div>
  );
}

export interface ProCard { name: string; username: string; role: string; zone: string; listings: number; rating: { note: number; count: number } | null; avatar: string | null }

/** Dessin de l'aperçu (séparé pour les essais avec des données fictives). */
export function proCardImage(c: ProCard) {
  const name = c.name.length > 34 ? `${c.name.slice(0, 33)}…` : c.name;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: BLUE, color: "#ffffff", padding: "56px 70px" }}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 56 }}>
          {c.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.avatar} width={270} height={270} style={{ borderRadius: 135, objectFit: "cover", border: "8px solid #ffffff" }} alt="" />
          ) : (
            <div style={{ width: 270, height: 270, borderRadius: 135, background: "#ffffff", color: BLUE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 110, fontWeight: 800 }}>
              {initials(c.name) || "M"}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: name.length > 22 ? 58 : 70, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
            <div style={{ fontSize: 34, marginTop: 14, opacity: 0.9 }}>{c.role}</div>
            <div style={{ fontSize: 28, marginTop: 8, opacity: 0.8 }}>{c.zone}</div>
            <div style={{ display: "flex", gap: 18, marginTop: 30 }}>
              <div style={{ display: "flex", background: "#ffffff", color: BLUE, borderRadius: 999, padding: "10px 26px", fontSize: 32, fontWeight: 800 }}>
                {`${c.listings} annonce${c.listings > 1 ? "s" : ""} en ligne`}
              </div>
              {c.rating ? (
                <div style={{ display: "flex", background: "#ffffff", color: BLUE, borderRadius: 999, padding: "10px 26px", fontSize: 32, fontWeight: 800 }}>
                  {`Note ${c.rating.note.toLocaleString("fr-FR")}/5 · ${c.rating.count} avis`}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Logo />
          <div style={{ display: "flex", fontSize: 30, opacity: 0.9 }}>{`moboo.ci/pro/${c.username}`}</div>
        </div>
      </div>
    ),
    size,
  );
}

