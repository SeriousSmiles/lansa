import type { ImageRatio } from "./careerFeedModel";
import { announceStyle, announcementSize, companyMeta, fitLines, type AnnouncedCompany, type AnnounceStyleId } from "./companyAnnouncementModel";

export interface AnnouncementCard extends AnnouncedCompany { style: AnnounceStyleId; ratio: ImageRatio; logo?: HTMLImageElement | null }

const FONT = "'Urbanist', 'Public Sans', system-ui, sans-serif";

/** Loads a logo for drawing. A logo that cannot be read safely is skipped; the card then shows the company's initial. */
export function loadCardLogo(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img.naturalWidth ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function cardFontsReady(): Promise<void> {
  try { await Promise.all([document.fonts.load(`800 80px 'Urbanist'`), document.fonts.load(`600 30px 'Urbanist'`)]); } catch { /* the fallback font still draws */ }
}

// Small fixed random source so the confetti sits in the same place on every redraw.
function seeded(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws the announcement at full size. The same drawing is the preview and the published picture. */
export function drawAnnouncement(canvas: HTMLCanvasElement, card: AnnouncementCard): void {
  const { width: w, height: h } = announcementSize(card.ratio);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const s = announceStyle(card.style);
  const u = Math.min(w, h) / 1080;
  const pad = 76 * u;
  const side = card.ratio === "landscape";

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, s.stops[0]); bg.addColorStop(1, s.stops[1]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, `${color}00`);
    ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  };
  glow(w * 0.95, h * 0.08, Math.max(w, h) * 0.62, s.glow[0], 0.5);
  glow(w * 0.05, h * 1.0, Math.max(w, h) * 0.55, s.glow[1], 0.38);

  // Layout: logo tile, company name, meta line. Stacked for tall and square cards, side by side for the rectangle.
  const tile = (side ? 300 : card.ratio === "portrait" ? 300 : 230) * u;
  const textX = side ? pad + tile + 64 * u : pad;
  const maxText = w - textX - pad;
  const measure = (size: number, t: string) => { ctx.font = `800 ${size}px ${FONT}`; return ctx.measureText(t).width; };
  const top = card.ratio === "portrait" ? 118 : card.ratio === "square" ? 96 : 88;
  const name = card.name.trim() || "Your company";
  const fit = fitLines(name, maxText, 3, [top, top - 14, top - 28, top - 40, 46].map((n) => n * u), measure);
  const lineH = fit.size * 1.06;
  const meta = companyMeta(card);
  const metaSize = 36 * u;
  const textH = fit.lines.length * lineH + (meta ? 26 * u + metaSize : 0);
  const blockH = side ? Math.max(tile, textH) : tile + 56 * u + textH;
  const blockY = (h - blockH) / 2 + (side ? 0 : 10 * u);
  const tileY = side ? blockY + (blockH - tile) / 2 : blockY;
  const textY = side ? blockY + (blockH - textH) / 2 : blockY + tile + 56 * u;

  // Confetti, kept clear of the logo and words.
  const rnd = seeded(card.ratio.length * 97 + 11);
  const keepOut = { x: pad - 30 * u, y: blockY - 40 * u, w: w - 2 * pad + 60 * u, h: blockH + 80 * u };
  for (let i = 0, placed = 0; i < 400 && placed < (side ? 26 : 30); i++) {
    const x = rnd() * w, y = rnd() * h, size = (16 + rnd() * 26) * u, rot = rnd() * Math.PI, dot = rnd() > 0.5, color = s.bits[Math.floor(rnd() * s.bits.length)];
    if (x > keepOut.x && x < keepOut.x + keepOut.w && y > keepOut.y && y < keepOut.y + keepOut.h) continue;
    if (y < pad + 90 * u && x < pad + 420 * u) continue; // the "New on LANSA" label
    if (y > h - pad - 70 * u) continue; // the footer line
    placed++;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = 0.92; ctx.fillStyle = color;
    if (dot) { ctx.beginPath(); ctx.arc(0, 0, size / 2, 0, Math.PI * 2); ctx.fill(); }
    else { roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.28); ctx.fill(); }
    ctx.restore();
  }

  // Label
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const label = "NEW ON LANSA";
  ctx.font = `800 ${28 * u}px ${FONT}`;
  const labelW = ctx.measureText(label).width + 56 * u, labelH = 64 * u;
  ctx.globalAlpha = 0.18; ctx.fillStyle = s.ink; roundRect(ctx, pad, pad, labelW, labelH, labelH / 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = s.ink; ctx.fillText(label, pad + 28 * u, pad + labelH / 2 + 2 * u);

  // Logo tile
  ctx.save();
  ctx.shadowColor = "rgba(8, 12, 60, .35)"; ctx.shadowBlur = 50 * u; ctx.shadowOffsetY = 22 * u;
  ctx.fillStyle = "#ffffff"; roundRect(ctx, pad, tileY, tile, tile, tile * 0.24); ctx.fill();
  ctx.restore();
  ctx.save(); roundRect(ctx, pad, tileY, tile, tile, tile * 0.24); ctx.clip();
  if (card.logo) {
    const lw = card.logo.naturalWidth, lh = card.logo.naturalHeight, scale = Math.max(tile / lw, tile / lh);
    ctx.drawImage(card.logo, pad + (tile - lw * scale) / 2, tileY + (tile - lh * scale) / 2, lw * scale, lh * scale);
  } else {
    ctx.fillStyle = "#191f71"; ctx.textAlign = "center"; ctx.font = `800 ${tile * 0.52}px ${FONT}`;
    ctx.fillText(name[0].toUpperCase(), pad + tile / 2, tileY + tile / 2 + tile * 0.03);
  }
  ctx.restore();

  // Company name and meta
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = s.ink;
  ctx.font = `800 ${fit.size}px ${FONT}`;
  fit.lines.forEach((l, i) => ctx.fillText(l, textX, textY + fit.size * 0.86 + i * lineH));
  if (meta) {
    ctx.globalAlpha = 0.86; ctx.font = `600 ${metaSize}px ${FONT}`;
    let m = meta;
    while (m.length > 4 && ctx.measureText(m).width > maxText) m = `${m.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    ctx.fillText(m, textX, textY + fit.lines.length * lineH + 26 * u + metaSize * 0.8);
    ctx.globalAlpha = 1;
  }

  // Footer
  ctx.textBaseline = "alphabetic"; ctx.font = `700 ${32 * u}px ${FONT}`;
  ctx.fillText("Now meeting talent on LANSA", pad, h - pad);
  ctx.textAlign = "right"; ctx.globalAlpha = 0.86; ctx.font = `600 ${30 * u}px ${FONT}`;
  ctx.fillText("lansa.online", w - pad, h - pad); ctx.globalAlpha = 1; ctx.textAlign = "left";
}

/** The finished picture as a file the feed's normal picture upload accepts. */
export async function announcementFile(card: AnnouncementCard): Promise<File> {
  await cardFontsReady();
  const canvas = document.createElement("canvas");
  drawAnnouncement(canvas, card);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The announcement picture couldn't be prepared.");
  return new File([blob], "new-on-lansa.png", { type: "image/png" });
}
