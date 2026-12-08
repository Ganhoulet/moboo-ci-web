/**
 * Captures tirées d'une vidéo, dans le navigateur (aucun envoi de la vidéo pour cela) :
 * n images réparties sur la durée, en évitant le tout début et la toute fin (souvent noirs
 * ou flous). Renvoie des data URI JPEG ; liste vide si le téléphone ne sait pas lire la vidéo.
 */

/** Instants des captures (secondes) : répartis entre 10 % et 90 % de la durée. */
export function frameTimes(duration: number, n: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0 || n <= 0) return [];
  if (n === 1) return [round(duration * 0.3)];
  const from = duration * 0.1;
  const to = duration * 0.9;
  return Array.from({ length: n }, (_, i) => round(from + ((to - from) * i) / (n - 1)));
}
const round = (x: number) => Math.round(x * 100) / 100;

/** Image presque noire ou unie (plan de transition) : on ne la propose pas comme photo. */
export function isBlankFrame(pixels: Uint8ClampedArray): boolean {
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4 * 16) {
    const l = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    sum += l; sumSq += l * l; count++;
  }
  if (!count) return true;
  const mean = sum / count;
  const variance = sumSq / count - mean * mean;
  return mean < 18 || variance < 40;
}

export async function extractVideoFrames(file: File, n: number, maxSide = 1600): Promise<string[]> {
  if (n <= 0 || typeof document === "undefined") return [];
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.preload = "auto"; video.src = url;
  const wait = (event: string, ms: number) => new Promise<boolean>((res) => {
    const t = setTimeout(() => res(false), ms);
    video.addEventListener(event, () => { clearTimeout(t); res(true); }, { once: true });
    video.addEventListener("error", () => { clearTimeout(t); res(false); }, { once: true });
  });
  try {
    if (!(await wait("loadeddata", 8000)) || !video.videoWidth) return [];
    // Certains fichiers n'annoncent pas leur durée : aller très loin force le navigateur à la calculer.
    if (!Number.isFinite(video.duration)) {
      const found = wait("durationchange", 4000);
      video.currentTime = 1e7;
      await found;
      if (!Number.isFinite(video.duration)) return [];
    }
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    const out: string[] = [];
    for (const t of frameTimes(video.duration, n)) {
      const seeked = wait("seeked", 5000);
      video.currentTime = t;
      if (!(await seeked)) continue;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (isBlankFrame(ctx.getImageData(0, 0, canvas.width, canvas.height).data)) continue;
      out.push(canvas.toDataURL("image/jpeg", 0.8));
    }
    return out;
  } catch {
    return [];
  } finally {
    video.removeAttribute("src"); video.load();
    URL.revokeObjectURL(url);
  }
}

/** Accroche du lien rapide : personnes ayant cherché dans une commune (null si rien à afficher). */
export interface Demand { days: number; items: { commune: string; people: number }[] }
const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const period = (days: number) => (days === 7 ? "ces 7 derniers jours" : days === 90 ? "ces 3 derniers mois" : `ces ${days} derniers jours`);

export function demandLine(demand: Demand | null | undefined, commune?: string): string | null {
  if (!demand?.items?.length) return null;
  const wanted = commune ? key(commune) : "";
  const item = wanted ? demand.items.find((i) => key(i.commune) === wanted) : demand.items[0];
  if (!item) return null;
  return `${item.people.toLocaleString("fr-FR")} personnes ont cherché un bien à ${item.commune} ${period(demand.days)}`;
}
