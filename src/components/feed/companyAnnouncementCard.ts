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
  try { await Promise.all([document.fonts.load(`900 80px 'Urbanist'`), document.fonts.load(`800 30px 'Urbanist'`), document.fonts.load(`700 30px 'Urbanist'`), document.fonts.load(`600 30px 'Urbanist'`), document.fonts.load(`300 60px 'Urbanist'`)]); } catch { /* the fallback font still draws */ }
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
  const pad = 80 * u;
  const wide = card.ratio === "landscape";
  const name = card.name.trim() || "Your company";

  // Background: gradient and two soft glows.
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
  // Top row: the logo, large, with the "new" label opposite.
  const tile = (wide ? 190 : card.ratio === "portrait" ? 250 : 220) * u;
  const footerH = 40 * u;

  // Words, set like a poster and anchored to the bottom: a light opening line, the name in heavy type, an accent bar, then the details.
  const maxText = w - 2 * pad - (wide ? w * 0.22 : 0);
  const measure = (weight: number) => (size: number, t: string) => { ctx.font = `${weight} ${size}px ${FONT}`; return ctx.measureText(t).width; };
  const meta = companyMeta(card);
  const avail = h - 2 * pad - tile - footerH - 110 * u;
  const top = card.ratio === "portrait" ? 168 : card.ratio === "square" ? 150 : 132;
  let k = 1, fit = fitLines(name, maxText, 3, [top * u], measure(900)), hello = 0, lineH = 0, metaSize = 0, textH = 0;
  for (const scale of [1, 0.88, 0.76, 0.66, 0.56, 0.46]) {
    k = scale;
    fit = fitLines(name, maxText, wide ? 2 : 3, [top, top - 18, top - 36, top - 54, top - 72, 58].map((n) => n * u * k), measure(900));
    hello = Math.max(46 * u, fit.size * 0.46); lineH = fit.size * 0.98; metaSize = Math.max(32, 40 * k) * u;
    textH = hello * 1.25 + fit.lines.length * lineH + 44 * u + (meta ? 34 * u + metaSize : 0);
    if (textH <= avail) break;
  }
  const textBottom = h - pad - footerH - 64 * u;
  const textY = textBottom - textH;

  // Large brand shapes behind the words; the accent dot always sits above the text, never under it.
  const big = Math.min(w, h) * (wide ? 0.62 : 0.5);
  const dot = big * 0.12, cx = w - big * 0.18, cy = wide ? h * 0.42 : h * 0.3;
  ctx.globalAlpha = 0.12; ctx.fillStyle = s.ink; ctx.beginPath(); ctx.arc(cx, cy, big, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.2; ctx.strokeStyle = s.ink; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(cx, cy, big * 1.22, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.9; ctx.fillStyle = s.bits[0]; ctx.beginPath(); ctx.arc(Math.max(cx - big * 0.86, pad + tile + dot + 50 * u), Math.min(cy + big * 0.5, textY - dot - 44 * u), dot, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;


  // Confetti, kept clear of the logo, the label, the words and the footer.
  const rnd = seeded(card.ratio.length * 97 + 11);
  const widest = Math.max(...fit.lines.map((l) => measure(900)(fit.size, l)), meta ? measure(600)(metaSize, meta) : 0);
  for (let i = 0, placed = 0; i < 500 && placed < (wide ? 20 : 24); i++) {
    const x = rnd() * w, y = rnd() * h, size = (16 + rnd() * 28) * u, rot = rnd() * Math.PI, dot = rnd() > 0.5, color = s.bits[Math.floor(rnd() * s.bits.length)];
    if (y > textY - 50 * u && y < textBottom + 40 * u && x < pad + Math.min(maxText, widest) + 60 * u) continue;
    if (y < pad + tile + 50 * u && x < pad + tile + 50 * u) continue;
    if (y < pad + 110 * u && x > w - pad - 380 * u) continue;
    if (y > h - pad - footerH - 40 * u) continue;
    placed++;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = 0.92; ctx.fillStyle = color;
    if (dot) { ctx.beginPath(); ctx.arc(0, 0, size / 2, 0, Math.PI * 2); ctx.fill(); }
    else { roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.28); ctx.fill(); }
    ctx.restore();
  }

  // Logo tile
  ctx.save();
  ctx.shadowColor = "rgba(8, 12, 60, .35)"; ctx.shadowBlur = 50 * u; ctx.shadowOffsetY = 22 * u;
  ctx.fillStyle = "#ffffff"; roundRect(ctx, pad, pad, tile, tile, tile * 0.24); ctx.fill();
  ctx.restore();
  ctx.save(); roundRect(ctx, pad, pad, tile, tile, tile * 0.24); ctx.clip();
  if (card.logo) {
    const lw = card.logo.naturalWidth, lh = card.logo.naturalHeight;
    // Near-square logos fill the tile; wide or tall ones sit whole inside it so nothing is cut off.
    const squareish = Math.max(lw, lh) / Math.min(lw, lh) < 1.15;
    const scale = squareish ? Math.max(tile / lw, tile / lh) : Math.min(tile / lw, tile / lh) * 0.8;
    ctx.drawImage(card.logo, pad + (tile - lw * scale) / 2, pad + (tile - lh * scale) / 2, lw * scale, lh * scale);
  } else {
    ctx.fillStyle = "#191f71"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `900 ${tile * 0.52}px ${FONT}`;
    ctx.fillText(name[0].toUpperCase(), pad + tile / 2, pad + tile / 2 + tile * 0.03);
  }
  ctx.restore();

  // Label
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const label = "NEW ON LANSA";
  ctx.font = `800 ${28 * u}px ${FONT}`;
  const labelW = ctx.measureText(label).width + 56 * u, labelH = 64 * u, labelX = w - pad - labelW;
  ctx.fillStyle = s.ink; roundRect(ctx, labelX, pad, labelW, labelH, labelH / 2); ctx.fill();
  ctx.fillStyle = s.ink === "#ffffff" ? s.stops[0] : "#ffffff"; ctx.fillText(label, labelX + 28 * u, pad + labelH / 2 + 2 * u);

  // Words
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = s.ink;
  ctx.globalAlpha = 0.92; ctx.font = `300 ${hello}px ${FONT}`;
  ctx.fillText("Say hello to", pad, textY + hello * 0.82); ctx.globalAlpha = 1;
  const nameY = textY + hello * 1.25;
  ctx.font = `900 ${fit.size}px ${FONT}`;
  fit.lines.forEach((l, i) => ctx.fillText(l, pad - fit.size * 0.03, nameY + fit.size * 0.8 + i * lineH));
  const barY = nameY + fit.lines.length * lineH + 22 * u;
  ctx.fillStyle = s.bits[0]; roundRect(ctx, pad, barY, 150 * u, 14 * u, 7 * u); ctx.fill();
  ctx.fillStyle = s.ink;
  if (meta) {
    ctx.globalAlpha = 0.9; ctx.font = `600 ${metaSize}px ${FONT}`;
    let m = meta;
    while (m.length > 4 && ctx.measureText(m).width > w - 2 * pad) m = `${m.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    ctx.fillText(m, pad, barY + 14 * u + 34 * u + metaSize * 0.78);
    ctx.globalAlpha = 1;
  }

  // Footer
  ctx.globalAlpha = 0.28; ctx.fillRect(pad, h - pad - footerH - 22 * u, w - 2 * pad, 2 * u); ctx.globalAlpha = 1;
  ctx.font = `700 ${32 * u}px ${FONT}`;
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
