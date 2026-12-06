// Sayfa oluşturucu: public/index.html ve public/menu.html şablonlarını
// content.json (veya panelden kaydedilen içerik) ile doldurur.

export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Sadece güvenli adreslere izin ver (göreli yol, /media/, http/https).
export function safeUrl(u) {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^(https?:)?\/\//i.test(s) || /^https?:/i.test(s)) return /^https?:\/\//i.test(s) ? s : '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return ''; // javascript:, data: vb.
  return s;
}

const HEX = /^#[0-9a-fA-F]{3,8}$/;
const RGBA = /^rgba?\(\s*[\d.\s,%]+\)$/;
export function safeColor(c, fallback = '#FFFFFF') {
  const s = String(c ?? '').trim();
  return HEX.test(s) || RGBA.test(s) ? s : fallback;
}
const POS = /^[a-z0-9%.\s-]{1,40}$/i;
function safePos(p) { const s = String(p ?? '').trim(); return POS.test(s) ? s : 'center'; }

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function waLink(c) {
  const num = String(c.contact?.whatsapp || '').replace(/\D/g, '');
  const msg = encodeURIComponent(c.contact?.whatsappMessage || '');
  return `https://wa.me/${num}${msg ? `?text=${msg}` : ''}`;
}

function derived(c) {
  const ct = c.contact || {};
  return {
    'site.nameUpper': String(c.site?.name || '').toLocaleUpperCase('tr-TR'),
    'contact.addressFull': [ct.address, ct.city].filter(Boolean).join(', '),
  };
}

// ---------- Küçük ikonlar ----------
const GAME_ICONS = {
  ball: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7l4 3-1.5 4.5h-5L8 10z"></path>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"></path>',
  wheel: '<circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="2.5"></circle><path d="M3.5 10h6M14.5 10h6M12 14.5V21"></path>',
  truck: '<path d="M2 6h11v10H2zM13 10h5l3 3v3h-8z"></path><circle cx="6" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle>',
  pad: '<path d="M6 8h12a4 4 0 0 1 4 4l-1 5a2 2 0 0 1-3.6.9L16 16H8l-1.4 1.9A2 2 0 0 1 3 17l-1-5a4 4 0 0 1 4-4z"></path>',
  sword: '<path d="M14.5 3H21v6.5L9 21.5 2.5 15z"></path><path d="M5 19l-2 2"></path>',
};
export const GAME_ICON_KEYS = Object.keys(GAME_ICONS);

const STAR = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="#FFC531"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FF2B2B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: 1px"><path d="M20 6 9 17l-5-5"></path></svg>';
const PAD_ICON = '<svg width="34" height="24" viewBox="0 0 120 80" aria-hidden="true" fill="none" stroke="#FF2B2B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M30 14h60c14 0 22 10 26 28 4 18 0 30-10 30-8 0-12-8-18-16H32c-6 8-10 16-18 16-10 0-14-12-10-30C8 24 16 14 30 14z"/></svg>';

// ---------- Ana sayfa listeleri ----------
function heroStats(c) {
  return (c.hero?.stats || []).map(s =>
    `<div><div style="font-family: Unbounded, sans-serif; font-weight: 700; font-size: 34px; color: #FFFFFF">${esc(s.value)}</div><div style="font-size: 14px; color: #A3A3B5">${esc(s.label)}</div></div>`
  ).join('');
}

function games(c) {
  const list = (c.games || []).slice(0, 8);
  const n = list.length || 1;
  const step = 360 / n;
  const radius = n <= 5 ? 200 : 200 + (n - 5) * 30;
  return list.map((g, i) => {
    const col = safeColor(g.color, '#FF2B2B');
    const name = String(g.name || '');
    const fs = name.length > 8 ? 17 : 28;
    const cover = safeUrl(g.cover);
    const icon = GAME_ICONS[g.icon] || GAME_ICONS.pad;
    return `<div class="tps-game" role="listitem" style="position: absolute; left: 50%; top: 50%; width: 128px; height: 176px; margin: -88px 0 0 -64px; border-radius: 20px; background: #12121C; border: 2px solid ${col}; box-shadow: 0 0 30px -6px ${col}, inset 0 0 40px rgba(0,0,0,.45); transform: rotateY(${(i * step).toFixed(2)}deg) translateZ(${radius}px); display: flex; flex-direction: column; justify-content: space-between; padding: 16px; box-sizing: border-box; backface-visibility: hidden">
${cover ? `<img class="tps-cover" src="${esc(cover)}" alt="" onerror="this.remove()">` : ''}
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 10px; font-weight: 800; letter-spacing: .16em; color: ${col}">${esc(g.genre)}</span><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></div>
<div style="font-family: Unbounded, sans-serif; font-weight: 900; font-size: ${fs}px; line-height: 1.02; color: #FFFFFF; text-shadow: 0 0 18px ${col}">${esc(name)}</div>
<div style="height: 4px; border-radius: 2px; background: ${col}"></div>
</div>`;
  }).join('\n');
}

function requirements(c) {
  return (c.rental?.requirements || []).map(r =>
    `<div style="display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: 14px; background: #11111A; border: 1px solid rgba(255,255,255,.1)">
${CHECK}
<div><div style="font-weight: 700; font-size: 15px; color: #FFFFFF">${esc(r.title)}</div>${r.note ? `<div style="font-size: 13px; color: #A3A3B5; margin-top: 2px">${esc(r.note)}</div>` : ''}</div>
</div>`).join('\n');
}

function gallery(c) {
  return (c.gallery || []).map((g, i) => {
    const cls = g.size === 'big' ? 'tps-b-big' : g.size === 'tall' ? 'tps-b-tall' : '';
    const src = safeUrl(g.img);
    if (!src) return '';
    return `<figure class="tps-gal tps-bento ${cls}" style="margin: 0; position: relative; overflow: hidden; border-radius: 22px; background: #11111A; border: 1px solid rgba(255,255,255,.1); animation-delay: ${(0.05 + i * 0.08).toFixed(2)}s">
<img src="${esc(src)}" alt="${esc([g.title, g.caption].filter(Boolean).join(' — '))}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; object-position: ${safePos(g.pos)}; display: block">
<figcaption style="position: absolute; left: 0; right: 0; bottom: 0; padding: 48px 18px 16px; background: linear-gradient(180deg, transparent, rgba(7,7,12,.92))">
${g.title ? `<div style="font-family: Unbounded, sans-serif; font-weight: 700; font-size: 16px; color: #FFFFFF">${esc(g.title)}</div>` : ''}
${g.caption ? `<div style="font-size: 13px; color: #C9C9D6; margin-top: 4px">${esc(g.caption)}</div>` : ''}
</figcaption>
</figure>`;
  }).join('\n');
}

function reviews(c) {
  return (c.reviews?.items || []).map((r, i) => {
    const name = String(r.name || '');
    const ini = name.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
    return `<figure class="tps-rev tps-rev-${(i % 3) + 1}" style="margin: 0; position: relative; padding: 28px; border-radius: 24px; background: #11111A; border: 1px solid rgba(255,255,255,.1); display: flex; flex-direction: column; gap: 18px">
<div aria-hidden="true" style="position: absolute; right: 22px; top: 6px; font-family: Unbounded, sans-serif; font-weight: 900; font-size: 80px; line-height: 1; color: rgba(255,43,43,.18)">“</div>
<div role="img" aria-label="5 üzerinden 5 yıldız" style="display: flex; gap: 3px">${STAR.repeat(5)}</div>
<blockquote style="margin: 0; font-size: 17px; line-height: 1.6; color: #EDEDF3; flex: 1">${esc(r.text)}</blockquote>
<figcaption style="display: flex; align-items: center; gap: 12px">
<span aria-hidden="true" style="width: 40px; height: 40px; border-radius: 50%; background: #FF2B2B; color: #07070C; font-weight: 800; display: flex; align-items: center; justify-content: center">${esc(ini)}</span>
<span><span style="display: block; font-weight: 700; color: #FFFFFF">${esc(name)}</span><span style="display: block; font-size: 13px; color: #A3A3B5">Google yorumu</span></span>
</figcaption>
</figure>`;
  }).join('\n');
}

const THEMES = {
  gray: { bg: '#11111A', border: 'rgba(255,255,255,.1)', label: '#A3A3B5', badge: '#FFFFFF', cls: '' },
  red: { bg: '#1A0909', border: '#FF2B2B', label: '#FFB8B8', badge: '#FF2B2B', cls: '' },
  green: { bg: '#08170E', border: '#2ECC71', label: '#A7F3C5', badge: '#2ECC71', cls: ' tps-card-sim' },
  blue: { bg: '#0A0F1E', border: '#5B82FF', label: '#C2D0FF', badge: '#5B82FF', cls: '' },
};
export const PRICE_THEMES = Object.keys(THEMES);

function prices(c) {
  return (c.prices || []).map(p => {
    const t = THEMES[p.theme] || THEMES.gray;
    return `<div class="tps-card${t.cls}" style="position: relative; padding: 30px; border-radius: 24px; background: ${t.bg}; border: 1px solid ${t.border}; display: flex; flex-direction: column; gap: 12px">
${p.badge ? `<div style="position: absolute; top: -13px; left: 30px; padding: 4px 12px; border-radius: 999px; background: ${t.badge}; color: #07070C; font-size: 12px; font-weight: 700">${esc(p.badge)}</div>` : ''}
<div style="font-size: 15px; font-weight: 600; color: ${t.label}">${esc(p.name)}</div>
<div style="font-family: Unbounded, sans-serif; font-weight: 700; font-size: 32px; color: #FFFFFF">${esc(p.price)} ₺</div>
<div style="font-size: 14px; color: ${t.label}">${esc(p.detail)}</div>
</div>`;
  }).join('\n');
}

function extra(c) {
  const e = c.extra || {};
  if (!e.show) return '';
  return `<div class="tps-extra" style="display: flex; flex-wrap: wrap; align-items: center; gap: 18px 28px; padding: 22px 28px; border-radius: 22px; background: #11111A; border: 1px solid rgba(255,43,43,.45)">
<div style="display: flex; align-items: center; gap: 16px">
<span class="tps-extra-ico" style="flex: none; width: 56px; height: 56px; border-radius: 16px; background: rgba(255,43,43,.14); display: flex; align-items: center; justify-content: center">${PAD_ICON}</span>
<span style="font-family: Unbounded, sans-serif; font-weight: 700; font-size: 20px; color: #FFFFFF">${esc(e.title)}</span>
</div>
<div style="font-family: Unbounded, sans-serif; font-weight: 900; font-size: 34px; line-height: 1; color: #FF2B2B">+${esc(e.price)} ₺<span style="font-family: Inter, sans-serif; font-weight: 600; font-size: 15px; color: #C9C9D6; margin-left: 8px">${esc(e.unit)}</span></div>
<div style="font-size: 15px; color: #A3A3B5">${esc(e.note)}</div>
</div>`;
}

function glowOf(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return 'rgba(255,255,255,.22)';
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},.3)`;
}

function zonesJson(c) {
  const z = (c.zones || []).map(z => ({
    id: String(z.id || '').replace(/[^a-z0-9_-]/gi, '') || Math.random().toString(36).slice(2, 7),
    tab: String(z.tab || ''), title: String(z.title || ''), jp: String(z.jp || ''),
    color: safeColor(z.color), glow: safeColor(z.glow, glowOf(z.color)),
    size: String(z.size || ''), screenLabel: String(z.screenLabel || ''),
    ratio: Math.max(20, Math.min(78, Number(z.ratio) || 55)), wide: !!z.wide,
    photo: safeUrl(z.photo), photoPos: safePos(z.photoPos), desc: String(z.desc || ''),
    specs: (z.specs || []).map(s => ({ k: String(s.k || ''), v: String(s.v || '') })),
  }));
  return JSON.stringify(z).replace(/</g, '\\u003c');
}

// ---------- Menü ikonları ----------
function steam(x1 = 26, x2 = 34, x3 = 42, y = 4) {
  return `<g class="mi-steam" stroke="rgba(255,255,255,.55)" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M${x1} ${y + 12}c-3-4 3-6 0-10"/><path d="M${x2} ${y + 12}c-3-4 3-6 0-10"/><path d="M${x3} ${y + 12}c-3-4 3-6 0-10"/></g>`;
}
function bubbles(cx = 32, y = 30) {
  return `<g class="mi-bub" fill="rgba(255,255,255,.75)"><circle cx="${cx - 4}" cy="${y}" r="1.6"/><circle cx="${cx + 3}" cy="${y + 6}" r="1.3"/><circle cx="${cx}" cy="${y + 12}" r="1.1"/></g>`;
}
const teaglass = c => steam(27, 32, 37, 2) + `<path d="M24 22c0 4 3 6 3 12s-4 8-4 14c0 3 4 6 9 6s9-3 9-6c0-6-4-8-4-14s3-8 3-12z" fill="rgba(255,255,255,.12)" stroke="#FFFFFF" stroke-width="2"/><path d="M26.5 32c.6 1 .6 1.5.6 2 0 5-3.6 7.5-3.6 14 0 2.5 3.8 4.5 8.5 4.5s8.5-2 8.5-4.5c0-6.5-3.6-9-3.6-14 0-.5 0-1 .6-2z" fill="${c}"/><ellipse cx="32" cy="57" rx="16" ry="3.5" fill="none" stroke="#FFFFFF" stroke-width="2"/>`;
const mug = c => steam(24, 31, 38, 4) + `<path d="M16 24h30v20a10 10 0 0 1-10 10h-10a10 10 0 0 1-10-10z" fill="#FFFFFF"/><path d="M46 29h4a6 6 0 0 1 0 12h-4" fill="none" stroke="#FFFFFF" stroke-width="4"/><rect x="19" y="27" width="24" height="5" rx="2" fill="${c}"/>`;
const cake = () => '<path d="M10 46l40-20 4 4v20H10z" fill="#F5D7A1"/><path d="M10 46l40-20 4 4-44 22z" fill="#FFFFFF"/><path d="M10 52h44v4H10z" fill="#8B5A2B"/><path d="M14 47c2 3 4 3 6 0s4 3 6 0 4 3 6 0" stroke="#FF2B2B" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle class="mi-pop" cx="48" cy="22" r="5" fill="#FF2B2B"/><path d="M48 17c1-4 4-6 7-6" stroke="#2E7D50" stroke-width="2" fill="none"/>';
const biscuit = () => '<circle cx="32" cy="34" r="20" fill="#D9A15B"/><circle cx="32" cy="34" r="20" fill="none" stroke="#B07A3B" stroke-width="3" stroke-dasharray="3 3"/><circle cx="25" cy="28" r="2.5" fill="#6B3E1E"/><circle cx="38" cy="30" r="2.5" fill="#6B3E1E"/><circle cx="30" cy="40" r="2.5" fill="#6B3E1E"/><circle cx="40" cy="41" r="2" fill="#6B3E1E"/>';
const bar = (c, s) => `<g class="mi-tilt"><path d="M8 24l4 3-4 3 4 3-4 3 4 3-4 3h48l-4-3 4-3-4-3 4-3-4-3 4-3-4-3z" fill="${c}"/><rect x="16" y="27" width="32" height="15" rx="3" fill="${s}"/><path d="M20 34.5h24" stroke="rgba(0,0,0,.25)" stroke-width="2" stroke-dasharray="4 3"/></g>`;
const icecream = () => '<path d="M22 32l10 26 10-26z" fill="#D9A15B"/><path d="M24 36l14 6M26 44l10 4M28 50l6 2" stroke="#B07A3B" stroke-width="1.5"/><circle class="mi-pop" cx="32" cy="24" r="12" fill="#FFB8C8"/><circle cx="25" cy="30" r="5" fill="#FFB8C8"/><circle cx="39" cy="30" r="5" fill="#FFB8C8"/><circle cx="32" cy="11" r="3" fill="#FF2B2B"/>';
const bottle = (c, cap) => `<path d="M27 6h10v8c0 3 6 6 6 12v28a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V26c0-6 6-9 6-12z" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><rect x="26" y="4" width="12" height="5" rx="1.5" fill="${cap}"/><rect x="21" y="32" width="22" height="12" fill="rgba(255,255,255,.85)"/>` + bubbles(32, 46);
const glass = (c, lemon) => `<path d="M18 16h28l-4 40H22z" fill="rgba(255,255,255,.12)" stroke="#FFFFFF" stroke-width="2"/><path d="M19.5 26h25l-3.1 29H22.6z" fill="${c}"/><rect x="24" y="28" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.55)"/><rect x="33" y="32" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.45)"/><path d="M36 6l-4 22" stroke="#FF2B2B" stroke-width="3" stroke-linecap="round"/>` + (lemon ? '<circle cx="40" cy="18" r="6" fill="#FFE066" stroke="#E9B800" stroke-width="1.5"/>' : '') + bubbles(30, 44);
const can = (c, band) => `<rect x="20" y="10" width="24" height="46" rx="5" fill="${c}"/><rect x="20" y="10" width="24" height="5" rx="2" fill="#C9CBD6"/><rect x="20" y="51" width="24" height="5" rx="2" fill="#C9CBD6"/><path d="M20 30l24-8v10l-24 8z" fill="${band}"/><path class="mi-bolt" d="M34 32l-6 9h5l-3 7 7-10h-5z" fill="#FFFFFF"/>`;
const carton = (c, label) => `<path d="M18 22l6-8h16l6 8v34H18z" fill="${c}"/><path d="M18 22h28" stroke="rgba(0,0,0,.2)" stroke-width="2"/><rect x="22" y="30" width="20" height="16" rx="3" fill="${label}"/><path d="M38 14l4-10" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="38" r="4" fill="rgba(255,255,255,.7)"/>`;
const pouch = () => '<path d="M16 14h32l-2 42H18z" fill="#5B82FF"/><path d="M16 14h32" stroke="#C9CBD6" stroke-width="4"/><path d="M38 14l4-10" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="36" r="9" fill="#FFC531"/><path d="M28 36h8M32 32v8" stroke="#F97316" stroke-width="2"/>';
function toast(kind) {
  const cheese = '<path d="M14 40h36v4c-3 0-3 6-6 6s-3-6-6-6-3 8-6 8-3-8-6-8-3 4-6 4-3-4-6-4z" fill="#FFC531"/>';
  let extra = '';
  if (kind === 'kasar') extra = cheese;
  if (kind === 'karisik') extra = cheese + '<circle cx="24" cy="41" r="3.5" fill="#B91C1C"/><circle cx="38" cy="41" r="3.5" fill="#B91C1C"/>';
  if (kind === 'pizza') extra = '<path d="M14 40h36v4c-3 0-3 6-6 6s-3-6-6-6-3 8-6 8-3-8-6-8-3 4-6 4-3-4-6-4z" fill="#FF2B2B"/><circle cx="22" cy="42" r="3" fill="#FFC531"/><circle cx="33" cy="43" r="3" fill="#FFFFFF"/><circle cx="43" cy="42" r="2.5" fill="#2E7D50"/>';
  return '<path d="M12 36c0-14 9-24 20-24s20 10 20 24v8H12z" fill="#E7B06A"/><path d="M15 36c0-12 7.5-21 17-21s17 9 17 21v6H15z" fill="#F7D9A3"/><path d="M20 24l24 14M18 32l20 12M28 18l18 10" stroke="#C98A3E" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>' + extra;
}
const fries = () => '<g class="mi-fries"><rect x="20" y="8" width="5" height="26" rx="2" fill="#FFC531" transform="rotate(-10 22 21)"/><rect x="27" y="5" width="5" height="28" rx="2" fill="#FFD95A"/><rect x="34" y="7" width="5" height="27" rx="2" fill="#FFC531" transform="rotate(8 36 20)"/><rect x="40" y="10" width="5" height="24" rx="2" fill="#FFD95A" transform="rotate(16 42 22)"/></g><path d="M14 28h36l-5 28H19z" fill="#FF2B2B"/><path d="M21 38c4 4 18 4 22 0" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
const plate = () => '<ellipse cx="32" cy="40" rx="24" ry="10" fill="#FFFFFF"/><ellipse cx="32" cy="38" rx="16" ry="6" fill="#E7B06A"/><path d="M22 34c4-6 16-6 20 0" stroke="#FF2B2B" stroke-width="3" fill="none" stroke-linecap="round"/>' + steam(26, 32, 38, 8);

export const MENU_ICONS = {
  'cay': ['Çay bardağı', () => teaglass('#C2410C')],
  'karadut': ['Çay bardağı (mor)', () => teaglass('#7E1D52')],
  'elma': ['Çay bardağı (sarı)', () => teaglass('#D9A441')],
  'oralet': ['Çay bardağı (turuncu)', () => teaglass('#F97316')],
  'kupa': ['Kupa (kahve)', () => mug('#6B3E1E')],
  'kupa-sut': ['Kupa (sütlü)', () => mug('#D9A15B')],
  'kek': ['Kek dilimi', cake],
  'biskuvi': ['Bisküvi', biscuit],
  'bar-kahve': ['Çikolata (kahverengi)', () => bar('#4A2511', '#7B3F1D')],
  'bar-kirmizi': ['Çikolata (kırmızı)', () => bar('#B91C1C', '#FFC531')],
  'bar-mor': ['Çikolata (mor)', () => bar('#7C3AED', '#F472B6')],
  'bar-mavi': ['Gofret (mavi)', () => bar('#1D4ED8', '#E7B06A')],
  'dondurma': ['Dondurma', icecream],
  'soda-sade': ['Şişe (sade soda)', () => bottle('rgba(160,220,200,.35)', '#2E7D50')],
  'soda-meyveli': ['Şişe (meyveli)', () => bottle('rgba(255,140,160,.55)', '#FF2B2B')],
  'gazoz': ['Şişe (gazoz)', () => bottle('rgba(255,255,255,.35)', '#5B82FF')],
  'kutu-turuncu': ['Kutu içecek (turuncu)', () => carton('#F97316', '#FFC531')],
  'kutu-sut': ['Kutu süt', () => carton('#6B3E1E', '#F5D7A1')],
  'ice-tea': ['Bardak (limonlu)', () => glass('#C27C2C', true)],
  'kola': ['Bardak (kola)', () => glass('#3B1F14', false)],
  'enerji': ['Kutu (enerji)', () => can('#1E293B', '#5B82FF')],
  'capri': ['Meyve suyu paketi', pouch],
  'tost-kasar': ['Tost (kaşarlı)', () => toast('kasar')],
  'tost-karisik': ['Tost (karışık)', () => toast('karisik')],
  'tost-pizza': ['Tost (pizza)', () => toast('pizza')],
  'patates': ['Patates kızartması', fries],
  'tabak': ['Yemek tabağı', plate],
};

function menuTabs(c) {
  return (c.menu || []).map((cat, i) =>
    `<a class="mt-tab" href="#kat-${i + 1}" style="flex: none; display: flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 999px; border: 1px solid rgba(255,255,255,.18); color: #FFFFFF; font-weight: 700; font-size: 15px; min-height: 44px; box-sizing: border-box"><span style="width: 10px; height: 10px; border-radius: 50%; background: ${safeColor(cat.color)}"></span>${esc(cat.name)}</a>`
  ).join('');
}

function menuSections(c) {
  return (c.menu || []).map((cat, ci) => {
    const col = safeColor(cat.color);
    const cards = (cat.items || []).map((it, ii) => {
      const ic = MENU_ICONS[it.icon] || MENU_ICONS.tabak;
      const photo = safeUrl(it.photo);
      const visual = photo
        ? `<img src="${esc(photo)}" alt="" loading="lazy" style="width: 72px; height: 72px; object-fit: cover; border-radius: 16px; display: block">`
        : `<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true" style="overflow: visible">${ic[1]()}</svg>`;
      return `<div class="mi-card" style="display: flex; align-items: center; gap: 16px; padding: 14px 18px 14px 14px; border-radius: 20px; background: #11111A; border: 1px solid rgba(255,255,255,.08); animation-delay: ${(ii * 0.06).toFixed(2)}s">
<div class="mi-icon" style="flex: none; width: 72px; height: 72px; border-radius: 16px; background: radial-gradient(circle at 50% 60%, ${col}33, #0C0C14 75%); display: flex; align-items: center; justify-content: center; overflow: hidden">${visual}</div>
<div style="flex: 1; min-width: 0"><div style="font-weight: 700; font-size: 17px; color: #FFFFFF">${esc(it.name)}</div>${it.note ? `<div style="font-size: 13px; color: #A3A3B5; margin-top: 3px">${esc(it.note)}</div>` : ''}</div>
<div style="flex: none; font-family: Unbounded, sans-serif; font-weight: 700; font-size: 18px; color: ${col}">${esc(it.price)} ₺</div>
</div>`;
    }).join('\n');
    return `<section id="kat-${ci + 1}" style="scroll-margin-top: 150px; display: flex; flex-direction: column; gap: 20px">
<div style="display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap">
<h2 style="margin: 0; font-family: Unbounded, sans-serif; font-weight: 700; font-size: clamp(26px, 3.5vw, 38px); color: #FFFFFF">${esc(cat.name)}</h2>
${cat.jp ? `<span style="font-family: 'Noto Sans JP', sans-serif; font-weight: 900; font-size: 16px; color: ${col}">${esc(cat.jp)}</span>` : ''}
<span aria-hidden="true" style="flex: 1; min-width: 40px; height: 2px; background: linear-gradient(90deg, ${col}, transparent)"></span>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px">${cards}
</div>
</section>`;
  }).join('\n');
}

// ---------- HTMLRewriter ile doldurma ----------
function common(rw, c) {
  const d = derived(c);
  const ct = c.contact || {};
  const hrefs = {
    wa: waLink(c),
    tel: `tel:${String(ct.phone || '').replace(/[^\d+]/g, '')}`,
    maps: safeUrl(ct.mapsUrl) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ct.mapsQuery || '')}`,
    mapsDir: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ct.mapsQuery || '')}`,
    instagram: `https://www.instagram.com/${encodeURIComponent(String(ct.instagram || '').replace(/^@/, ''))}`,
  };
  const logo = safeUrl(c.site?.logo) || 'images/tokyo-logo.webp';
  return rw
    .on('[data-k]', {
      element(el) {
        const k = el.getAttribute('data-k');
        const v = k in d ? d[k] : get(c, k);
        if (v !== undefined && v !== null) el.setInnerContent(String(v));
        el.removeAttribute('data-k');
      },
    })
    .on('[data-href]', {
      element(el) {
        const k = el.getAttribute('data-href');
        if (hrefs[k]) el.setAttribute('href', hrefs[k]);
        el.removeAttribute('data-href');
      },
    })
    .on('img[src="images/tokyo-logo.webp"]', { element(el) { el.setAttribute('src', logo); } })
    .on('[data-section]', {
      element(el) {
        const k = el.getAttribute('data-section');
        if (c.sections && c.sections[k] === false) el.remove();
        else el.removeAttribute('data-section');
      },
    })
    .on('nav.tps-nav a', {
      element(el) {
        const h = (el.getAttribute('href') || '').replace('#', '');
        if (c.sections && c.sections[h] === false) el.remove();
      },
    });
}

function setMeta(rw, c, titleSuffix) {
  const title = titleSuffix ? `${titleSuffix} | ${c.site?.name || ''}` : (c.site?.title || c.site?.name || '');
  return rw
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { if (!titleSuffix) el.setAttribute('content', c.site?.description || ''); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', c.site?.name || ''); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', c.site?.description || ''); } });
}

function ldJson(c, origin) {
  const ct = c.contact || {};
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': 'EntertainmentBusiness',
    name: c.site?.name, url: origin + '/', image: origin + '/images/og-image.jpg',
    telephone: ct.phone,
    address: { '@type': 'PostalAddress', streetAddress: ct.address, addressLocality: ct.city, addressCountry: 'TR' },
    openingHours: ct.openingHours,
    sameAs: ct.instagram ? [`https://www.instagram.com/${String(ct.instagram).replace(/^@/, '')}`] : [],
  }).replace(/</g, '\\u003c');
}

export function renderIndex(res, c, origin) {
  const lists = {
    heroStats: heroStats(c), games: games(c), requirements: requirements(c), gallery: gallery(c),
    reviews: reviews(c), prices: prices(c), extra: extra(c),
  };
  const ct = c.contact || {};
  const addrLines = [esc(ct.address), esc(ct.city)].filter(Boolean).join('<br>');
  const gameNames = (c.games || []).map(g => g.name).join(', ');
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(ct.mapsQuery || '')}&output=embed`;
  const logo = safeUrl(c.site?.logo) || 'images/tokyo-logo.webp';
  let rw = new HTMLRewriter();
  rw = setMeta(common(rw, c), c, null)
    .on('[data-list]', {
      element(el) {
        const k = el.getAttribute('data-list');
        el.setInnerContent(lists[k] ?? '', { html: true });
        el.removeAttribute('data-list');
      },
    })
    .on('[data-html="addressLines"]', { element(el) { el.setInnerContent(addrLines, { html: true }); el.removeAttribute('data-html'); } })
    .on('[data-aria="games"]', { element(el) { el.setAttribute('aria-label', `Oyunlarımız: ${gameNames}`); el.removeAttribute('data-aria'); } })
    .on('[data-aria="rating"]', { element(el) { el.setAttribute('aria-label', `Google'da ${c.reviews?.rating || ''} puan, ${c.reviews?.count || ''} yorum. Tüm yorumları gör`); el.removeAttribute('data-aria'); } })
    .on('iframe[data-src="mapsEmbed"]', { element(el) { el.setAttribute('src', embed); el.setAttribute('title', `${c.site?.name || ''} konumu - Google Maps`); el.removeAttribute('data-src'); } })
    .on('#zones-data', {
      element(el) {
        el.setInnerContent(zonesJson(c), { html: true });
        el.setAttribute('data-default', String(c.defaultZone || ''));
      },
    })
    .on('script[type="application/ld+json"]', { element(el) { el.setInnerContent(ldJson(c, origin), { html: true }); } })
    .on('.tps-shine', { element(el) { const u = esc(logo).replace(/[()]/g, ''); el.setAttribute('style', `position: absolute; inset: 0; -webkit-mask-image: url(${u}); mask-image: url(${u})`); } });
  return rw.transform(res);
}

export function renderMenu(res, c) {
  const lists = { menuTabs: menuTabs(c), menu: menuSections(c) };
  let rw = new HTMLRewriter();
  rw = setMeta(common(rw, c), c, 'Menü')
    .on('[data-list]', {
      element(el) {
        const k = el.getAttribute('data-list');
        el.setInnerContent(lists[k] ?? '', { html: true });
        el.removeAttribute('data-list');
      },
    });
  return rw.transform(res);
}
