import 'server-only';
import sharp from 'sharp';
import type { Group, Item, Locale } from '../components/data';
import { displayName, fmtGroupDateLong } from '../components/data';

export function formatGroupForSignal(g: Group, items: Item[], locale: Locale = 'en'): string {
  const map = new Map(items.map((it) => [it.id, it]));
  const lines = g.items
    .map((gi) => {
      const it = map.get(gi.itemId);
      if (!it) return null;
      const name = displayName(it, locale);
      return gi.qty > 1 ? `• ${name} ×${gi.qty}` : `• ${name}`;
    })
    .filter((x): x is string => x !== null);
  return [`${g.store} · ${fmtGroupDateLong(g, locale)}`, '', ...lines].join('\n');
}

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function buildGroupComposite(
  g: Group,
  items: Item[],
  locale: Locale = 'en',
): Promise<string | null> {
  const map = new Map(items.map((it) => [it.id, it]));
  const cells = g.items
    .map((gi) => {
      const it = map.get(gi.itemId);
      if (!it) return null;
      return {
        name: displayName(it, locale),
        qty: gi.qty,
        img: it.img.includes(';base64,') ? it.img : null,
      };
    })
    .filter((x): x is { name: string; qty: number; img: string | null } => x !== null);

  if (cells.length === 0) return null;

  const cols = cells.length === 1 ? 1 : 2;
  const rows = Math.ceil(cells.length / cols);
  const cellW = 360;
  const cellH = 420;
  const pad = 18;
  const photoSize = cellW - pad * 2;
  const headerH = 110;
  const W = cols * cellW;
  const H = headerH + rows * cellH;

  const fontStack = "'Helvetica Neue', Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";
  const displayStack = "Georgia, 'Songti SC', 'Noto Serif CJK SC', serif";

  const title = escapeXml(`${g.store} · ${fmtGroupDateLong(g, locale)}`);
  let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#f6f1e7"/>
  <text x="${pad * 2}" y="64" font-family="${displayStack}" font-size="36" fill="#2a2419">${title}</text>
  <line x1="${pad * 2}" y1="${headerH - 10}" x2="${W - pad * 2}" y2="${headerH - 10}" stroke="#ddd2bb" stroke-width="1"/>`;

  cells.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellW;
    const y = headerH + row * cellH;
    const cardX = x + pad / 2;
    const cardY = y + pad / 2;
    const cardW = cellW - pad;
    const cardH = cellH - pad;
    svg += `
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="#fffaf0" stroke="#e3d9c2" stroke-width="1" rx="8"/>`;
    if (c.img) {
      svg += `
  <clipPath id="clip-${i}"><rect x="${x + pad}" y="${y + pad}" width="${photoSize}" height="${photoSize}" rx="6"/></clipPath>
  <image x="${x + pad}" y="${y + pad}" width="${photoSize}" height="${photoSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#clip-${i})" xlink:href="${c.img}"/>`;
    } else {
      svg += `
  <rect x="${x + pad}" y="${y + pad}" width="${photoSize}" height="${photoSize}" fill="#efe6d2" rx="6"/>`;
    }
    const labelY = y + pad + photoSize + 38;
    svg += `
  <text x="${x + cellW / 2}" y="${labelY}" text-anchor="middle" font-family="${fontStack}" font-size="20" font-weight="500" fill="#2a2419">${escapeXml(c.name)}</text>`;
    if (c.qty > 1) {
      svg += `
  <text x="${x + cellW / 2}" y="${labelY + 28}" text-anchor="middle" font-family="${fontStack}" font-size="18" font-weight="600" fill="#a35030">×${c.qty}</text>`;
    }
  });

  svg += `\n</svg>`;

  const png = await sharp(Buffer.from(svg, 'utf8')).png({ quality: 92 }).toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

export async function sendSignalMessage(
  message: string,
  recipients: string[],
  attachments: string[] = [],
): Promise<void> {
  const url = process.env.SIGNAL_API_URL;
  const sender = process.env.SIGNAL_SENDER;
  if (!url || !sender) throw new Error('SIGNAL_API_URL or SIGNAL_SENDER not set');
  if (recipients.length === 0) throw new Error('No recipients selected');

  const body: Record<string, unknown> = { message, number: sender, recipients };
  if (attachments.length > 0) body.base64_attachments = attachments;

  const res = await fetch(`${url.replace(/\/$/, '')}/v2/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Signal send failed: ${res.status} ${errBody}`);
  }
}
