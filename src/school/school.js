// Bamboo School: free, bite-sized bamboo lessons inside Bamboofy.
// Progress lives on this device only (localStorage). No accounts, no server.
import { UNITS, ALL_LESSONS, SOURCES, DEEPER } from './content.js';
import { SPECIES } from '../materials.js';

const KEY = 'bamboofy.school';
const LANG_KEY = 'bamboofy.lang';
let L = 0; // 0 = English, 1 = Bangla
const t = s => (Array.isArray(s) ? s[L] ?? s[0] : s);
const UI = {
  school: ['Bamboo School', 'বাঁশ স্কুল'], lab: ['Workshop', 'কারখানা'], start: ['Start', 'শুরু'], review: ['Review', 'আবার দেখুন'],
  unit: ['Unit', 'ইউনিট'], check: ['Check', 'যাচাই করুন'], cont: ['Continue', 'এগিয়ে চলুন'], gotit: ['Got it', 'বুঝেছি'],
  right: ['Nice one!', 'দারুণ!'], wrong: ['Almost!', 'প্রায় হয়েছে!'], close: ['Close lesson', 'পাঠ বন্ধ করুন'],
  days: ['day streak', 'দিনের ধারা'], nodes: ['nodes', 'গিঁট'], sources: ['Sources', 'তথ্যসূত্র'],
  draft: ['Draft · under expert review', 'খসড়া · বিশেষজ্ঞ যাচাই চলছে'], lessonDone: ['Lesson complete!', 'পাঠ শেষ!'],
  earned: ['+10 nodes', '+১০ গিঁট'], again: ['We’ll see that one again at the end.', 'এটা শেষে আবার আসবে।'],
  matchHint: ['Tap a word, then its meaning.', 'একটা শব্দে ট্যাপ করুন, তারপর তার মানেতে।'],
  orderHint: ['Tap the steps in the right order.', 'ঠিক ক্রমে ধাপগুলোতে ট্যাপ করুন।'], reset: ['Start over', 'আবার সাজান'],
  correctOrder: ['The right order:', 'ঠিক ক্রম:'], tryLab: ['Build it in the Workshop', 'কারখানায় বানিয়ে দেখুন'],
  certTitle: ['You finished Bamboo Foundations!', 'আপনি বাঁশের ভিত্তি কোর্স শেষ করেছেন!'],
  certName: ['Your name for the certificate', 'সনদে আপনার নাম'], certGet: ['Download certificate', 'সনদ ডাউনলোড করুন'],
  certNote: ['A free learning certificate, not a professional or engineering qualification.', 'এটা বিনামূল্যের শিক্ষা সনদ, পেশাগত বা প্রকৌশল যোগ্যতা নয়।'],
  unitDone: ['Unit complete. Kuri grew a new node!', 'ইউনিট শেষ। কুড়ির নতুন গিঁট গজিয়েছে!'],
  kuriHi: ['Let’s learn bamboo together!', 'চলো, একসঙ্গে বাঁশ শিখি!'], kuriNext: ['Next up:', 'এরপর:'],
  kuriDone: ['You did it! Go build something.', 'তুমি পেরেছ! এবার কিছু বানাও।'], saved: ['Saved on this device', 'এই ডিভাইসে সংরক্ষিত'],
  pick: ['Pick a bamboo', 'একটা বাঁশ বেছে নিন'], bridgeQ: ['A 5 m bridge over the jhiri. Which bamboo carries one person?', 'ঝিরির ওপর ৫ মিটারের সাঁকো। কোন বাঁশ একজন মানুষের ভার সইবে?'],
  live: ['Live physics', 'সরাসরি পদার্থবিদ্যা'], sag: ['Sag', 'ঝুল'], stress: ['Working', 'চাপ'],
  holds: ['Holds', 'টিকে আছে'], bouncy: ['Holds, but too bouncy', 'টিকে আছে, তবে বেশি দোলে'], breaks: ['Breaks', 'ভেঙে যাচ্ছে'],
  waiting: ['Waiting for load', 'ভার দেওয়ার অপেক্ষা'], tryAll: ['Try another one, or continue.', 'আরেকটা চেষ্টা করুন, অথবা এগিয়ে চলুন।'],
  physicsNote: ['Real beam maths with Bamboofy’s species data: one person (80 kg) in the middle, safety factor 1.5. Sag is drawn 3× larger.', 'বাম্বুফাইয়ের প্রজাতির তথ্য দিয়ে আসল বিমের হিসাব: মাঝখানে একজন মানুষ (৮০ কেজি), নিরাপত্তা গুণক ১.৫। ঝুল ৩ গুণ বড় করে দেখানো।'],
  allDone: ['Every lesson done. You can review any time.', 'সব পাঠ শেষ। যেকোনো সময় আবার দেখতে পারেন।']
};
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const num = n => (L ? String(n).replace(/\d/g, d => BN_DIGITS[d]) : String(n));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- progress (on device) ----------
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} }
let P = { done: {}, nodes: 0, streak: 0, last: null, ...load() };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
function markDone(id) {
  const first = !P.done[id];
  P.done[id] = today();
  if (first) P.nodes = (P.nodes || 0) + 10;
  const d = today();
  if (P.last !== d) {
    const yd = new Date(); yd.setDate(yd.getDate() - 1); const y = ymd(yd);
    P.streak = P.last === y ? (P.streak || 0) + 1 : 1;
    P.last = d;
  }
  save(P);
}
const unitDone = u => u.lessons.every(l => P.done[l.id]);
const unitsDone = () => UNITS.filter(unitDone).length;
const nextLesson = () => ALL_LESSONS.find(l => !P.done[l.id]);

// ---------- Kuri ----------
let kuriN = 0;
export function kuri(mood = 'happy', size = 96, nodes = null) {
  const id = 'k' + (kuriN++);
  const M = {
    happy: { leaf: '', mouth: 'M53 85 Q60 92 67 85', open: 1, fill: 'none', blush: .65 },
    cheer: { leaf: 'rotate(-14 60 50) translate(0 -4)', mouth: 'M52 84 Q60 96 68 84 Z', open: 0, fill: '#2a241e', blush: .9, spark: 1 },
    oops: { leaf: 'rotate(18 60 50)', mouth: 'M54 89 Q60 84 66 89', open: 1, fill: 'none', blush: .4 },
    think: { leaf: '', mouth: 'M56 87 H64', open: 1, fill: 'none', blush: .65, up: 1, think: 1 },
    rest: { leaf: 'rotate(10 60 50)', mouth: 'M55 86 Q60 89 65 86', open: 0, fill: 'none', blush: .65, zz: 1 }
  }[mood] || {};
  const ey = M.up ? 72 : 76;
  const bands = nodes == null ? '<path d="M38 110 Q60 116 82 110" stroke="#3f541c" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    : Array.from({ length: nodes }, (_, i) => `<path d="M38 ${130 - i * 9} Q60 ${135 - i * 9} 82 ${130 - i * 9}" stroke="#3f541c" stroke-opacity=".35" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join('');
  return `<svg class="kuri kuri-${mood}" viewBox="0 0 120 150" width="${size}" height="${size * 1.25}" aria-hidden="true">
<defs><radialGradient id="${id}b" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#8cab3f"/><stop offset=".6" stop-color="#5d7a2b"/><stop offset="1" stop-color="#48611f"/></radialGradient>
<linearGradient id="${id}g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#b9862a"/><stop offset="1" stop-color="#e2b955"/></linearGradient>
<linearGradient id="${id}l" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7c9a35"/><stop offset="1" stop-color="#a9c062"/></linearGradient></defs>
<ellipse cx="60" cy="142" rx="30" ry="5" fill="#2a241e" opacity=".09"/>
<g class="kuri-body">
<g transform="${M.leaf}"><path d="M60 50 C 64 28, 86 16, 104 20 C 96 38, 76 50, 60 50 Z" fill="url(#${id}g)"/><path d="M62 48 C 72 36, 86 27, 100 22" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M58 52 C 50 38, 34 34, 22 38 C 30 50, 46 54, 58 52 Z" fill="url(#${id}l)"/></g>
<rect x="36" y="48" width="48" height="90" rx="24" fill="url(#${id}b)"/>
<ellipse cx="60" cy="122" rx="15" ry="12" fill="#c8d98c" opacity=".35"/>
<rect x="43" y="57" width="7" height="32" rx="3.5" fill="#fff" opacity=".22"/>${bands}
<ellipse cx="43" cy="88" rx="5.5" ry="3.5" fill="#f2a07b" opacity="${M.blush}"/><ellipse cx="77" cy="88" rx="5.5" ry="3.5" fill="#f2a07b" opacity="${M.blush}"/>
${M.open ? `<ellipse cx="50" cy="${ey}" rx="5.5" ry="6.2" fill="#2a241e"/><ellipse cx="70" cy="${ey}" rx="5.5" ry="6.2" fill="#2a241e"/><circle cx="52" cy="${ey - 2}" r="2" fill="#fff"/><circle cx="72" cy="${ey - 2}" r="2" fill="#fff"/><circle cx="48.4" cy="${ey + 2.4}" r=".9" fill="#fff"/><circle cx="68.4" cy="${ey + 2.4}" r=".9" fill="#fff"/>`
    : '<path d="M45 75 Q50 71 55 75 M65 75 Q70 71 75 75" stroke="#2a241e" stroke-width="3" fill="none" stroke-linecap="round"/>'}
<path d="${M.mouth}" stroke="#2a241e" stroke-width="3" fill="${M.fill}" stroke-linecap="round" stroke-linejoin="round"/></g>
${M.spark ? '<path d="M16 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z M100 58 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#e0b04a"/>' : ''}
${M.think ? '<circle cx="96" cy="40" r="4" fill="#cfc3ab"/><circle cx="104" cy="28" r="6" fill="#cfc3ab"/>' : ''}
${M.zz ? '<path d="M90 30 h10 l-10 10 h10 M104 14 h7 l-7 7 h7" stroke="#a39580" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
</svg>`;
}

// ---------- illustrations ----------
const C = { moss: '#5d7a2b', moss2: '#86a83d', gold: '#b9862a', culm: '#c9b27a', culmIn: '#f4ecd8', ink: '#554a3e', sky: '#e8eef4', earth: '#cdbb95', water: '#9fc0d8', red: '#b5532f' };
const ART = {
  grow: `<path d="M10 128 H230" stroke="${C.earth}" stroke-width="4" stroke-linecap="round"/>
<path d="M40 128 l8 -22 l8 22 z" fill="${C.moss2}"/><text x="48" y="140" font-size="9" text-anchor="middle" fill="${C.ink}">1</text>
<rect x="88" y="66" width="14" height="62" rx="7" fill="${C.moss2}"/><path d="M88 90h14M88 110h14" stroke="#fff" stroke-opacity=".5"/><text x="95" y="140" font-size="9" text-anchor="middle" fill="${C.ink}">2</text>
<rect x="134" y="20" width="16" height="108" rx="8" fill="${C.moss}"/><path d="M134 46h16M134 72h16M134 98h16" stroke="#fff" stroke-opacity=".5"/><path d="M150 30c14-10 28-10 36-6-10 10-24 12-36 6z" fill="${C.gold}"/><text x="142" y="140" font-size="9" text-anchor="middle" fill="${C.ink}">3</text>
<rect x="186" y="20" width="16" height="108" rx="8" fill="#7d6a3a"/><path d="M186 46h16M186 72h16M186 98h16" stroke="#fff" stroke-opacity=".4"/><text x="194" y="140" font-size="9" text-anchor="middle" fill="${C.ink}">4</text>`,
  culm: `<rect x="40" y="40" width="160" height="60" rx="10" fill="${C.culm}"/><rect x="40" y="50" width="160" height="40" fill="${C.culmIn}"/>
<rect x="104" y="36" width="12" height="68" rx="4" fill="${C.moss}"/><rect x="168" y="36" width="12" height="68" rx="4" fill="${C.moss}"/>
<path d="M110 30 V18 M62 34 V18 M140 112 V124" stroke="${C.ink}" stroke-width="1.5"/>
<text x="110" y="14" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">node</text>
<text x="62" y="14" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">wall</text>
<text x="140" y="136" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">internode</text>`,
  fibres: `<rect x="20" y="40" width="200" height="60" rx="10" fill="${C.culm}"/>${Array.from({ length: 14 }, (_, i) => { const y = 44 + i * 4 + (i > 6 ? 3 : 0); const o = Math.abs(i - 6.5) / 6.5; return `<path d="M24 ${y} H216" stroke="#7d6a3a" stroke-width="${0.6 + o * 1.6}" opacity="${0.35 + o * 0.6}"/>`; }).join('')}
<path d="M120 20 V36 M112 28 L120 36 L128 28" stroke="${C.moss}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M20 120 H220 M28 114 L20 120 L28 126 M212 114 L220 120 L212 126" stroke="${C.moss}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  quake: `<path d="M10 120 q 15 -8 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0" stroke="${C.earth}" stroke-width="4" fill="none"/>
<path d="M40 116 V64 L80 40 L120 64 V116" fill="none" stroke="${C.moss}" stroke-width="6" stroke-linejoin="round"/><path d="M40 64 L120 116 M120 64 L40 116" stroke="${C.moss}" stroke-width="3" opacity=".6"/>
<rect x="150" y="56" width="70" height="60" fill="#b8b1a5"/><path d="M150 56 H220" stroke="#8f8572" stroke-width="6"/><path d="M178 60 l6 14 -8 10 6 14" stroke="${C.red}" stroke-width="2.5" fill="none"/>
<path d="M30 30 l-10 0 M30 36 l-14 0" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>`,
  clump: `<path d="M10 120 H230" stroke="${C.earth}" stroke-width="4"/>${[44, 52, 60, 68, 76].map((x, i) => `<rect x="${x}" y="${30 + (i % 2) * 14}" width="7" height="${90 - (i % 2) * 14}" rx="3.5" fill="${C.moss}"/>`).join('')}
<text x="62" y="136" font-size="10" text-anchor="middle" fill="${C.ink}" font-weight="700">clumping</text>
<path d="M140 124 H226" stroke="#a08a52" stroke-width="2" stroke-dasharray="3 3"/>${[146, 176, 206].map(x => `<rect x="${x}" y="50" width="7" height="70" rx="3.5" fill="${C.moss2}"/>`).join('')}
<text x="182" y="136" font-size="10" text-anchor="middle" fill="${C.ink}" font-weight="700">running</text>`,
  sizes: `${[[40, 6, 'Muli'], [100, 14, 'Borak'], [168, 22, 'Petung']].map(([x, r, n]) => `<circle cx="${x}" cy="70" r="${r * 2}" fill="${C.culm}"/><circle cx="${x}" cy="70" r="${r * 2 - Math.max(3, r * 0.45)}" fill="${C.culmIn}"/><text x="${x}" y="130" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">${n}</text>`).join('')}`,
  beetle: `<rect x="20" y="50" width="200" height="40" rx="8" fill="${C.culm}"/>${[[60, 62], [74, 76], [92, 60], [130, 72], [150, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#5c4a2a"/>`).join('')}
<path d="M70 92 q 6 8 14 10 M140 92 q 4 6 10 8" stroke="#c4b28a" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 3"/><ellipse cx="190" cy="40" rx="10" ry="6" fill="#4a3a22"/><path d="M182 36 l-6 -4 M182 44 l-6 4 M198 36 l6 -4 M198 44 l6 4" stroke="#4a3a22" stroke-width="1.5"/>`,
  age: `<path d="M10 128 H230" stroke="${C.earth}" stroke-width="4"/>${[[40, '2025', C.moss2], [90, '2023', C.moss], [140, '2022', C.moss], [190, '2016', '#8f7a48']].map(([x, y, c], i) => `<rect x="${x - 9}" y="${20 + i * 2}" width="18" height="${108 - i * 2}" rx="9" fill="${c}"/><rect x="${x - 12}" y="88" width="24" height="14" rx="3" fill="#fff"/><text x="${x}" y="98" font-size="8" text-anchor="middle" fill="${C.ink}" font-weight="700">${y}</text>`).join('')}
<path d="M80 10 H150" stroke="${C.moss}" stroke-width="3"/><text x="115" y="8" font-size="0">ready</text>`,
  cut: `<path d="M10 126 H230" stroke="${C.earth}" stroke-width="4"/><rect x="60" y="40" width="22" height="86" rx="4" fill="${C.culm}"/><rect x="57" y="96" width="28" height="7" rx="3" fill="${C.moss}"/><path d="M52 92 L92 88" stroke="${C.moss}" stroke-width="3" stroke-dasharray="4 3"/>
<text x="72" y="30" font-size="16" text-anchor="middle" fill="${C.moss}" font-weight="800">✓</text>
<rect x="150" y="40" width="22" height="86" rx="4" fill="${C.culm}"/><rect x="147" y="110" width="28" height="7" rx="3" fill="${C.moss}"/><path d="M142 78 L182 74" stroke="${C.red}" stroke-width="3" stroke-dasharray="4 3"/><rect x="153" y="80" width="16" height="28" fill="${C.water}" opacity=".8"/>
<text x="162" y="30" font-size="16" text-anchor="middle" fill="${C.red}" font-weight="800">✗</text>`,
  tank: `<rect x="30" y="60" width="180" height="60" rx="6" fill="${C.water}" opacity=".6"/><rect x="30" y="60" width="180" height="60" rx="6" fill="none" stroke="#8f8572" stroke-width="3"/>${[48, 66, 84, 102].map(y => `<rect x="44" y="${y - 30 + 34}" width="152" height="10" rx="5" fill="${C.culm}"/>`).join('')}
<path d="M120 30 v18 M112 40 l8 8 8 -8" stroke="${C.moss}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  safety: `<circle cx="70" cy="64" r="26" fill="#f0d9c0"/><rect x="50" y="64" width="40" height="18" rx="6" fill="#fff" stroke="#cfc3ab"/><path d="M50 50 q20 -14 40 0" stroke="#8f8572" stroke-width="4" fill="none"/>
<path d="M140 50 q10 -16 24 -6 v34 h-28 z" fill="#3d6fa8"/><path d="M134 78 h34 v20 h-34z" fill="#3d6fa8"/><text x="120" y="130" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">gloves · mask</text>`,
  split: `<rect x="20" y="50" width="200" height="40" rx="8" fill="${C.culm}"/><path d="M100 40 V58" stroke="#8f8572" stroke-width="6" stroke-linecap="round"/><path d="M100 60 L110 66 L96 72 L120 78 L104 84 L200 70" stroke="${C.red}" stroke-width="2.5" fill="none"/><path d="M90 30 l10 8 10 -8" stroke="${C.ink}" stroke-width="2" fill="none"/>`,
  enemies: `<circle cx="50" cy="44" r="18" fill="#e0b04a"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${50 + Math.cos(a) * 24} ${44 + Math.sin(a) * 24} L${50 + Math.cos(a) * 32} ${44 + Math.sin(a) * 32}" stroke="#e0b04a" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
<path d="M120 30 c -8 14 -12 22 -12 28 a12 12 0 0 0 24 0 c 0 -6 -4 -14 -12 -28z" fill="${C.water}"/><ellipse cx="190" cy="52" rx="14" ry="9" fill="#4a3a22"/><path d="M178 46 l-8 -6 M178 58 l-8 6 M202 46 l8 -6 M202 58 l8 6" stroke="#4a3a22" stroke-width="2"/>
<text x="50" y="100" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">sun</text><text x="120" y="100" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">water</text><text x="190" y="100" font-size="11" text-anchor="middle" fill="${C.ink}" font-weight="700">insects</text>`,
  boots: `<path d="M10 126 H230" stroke="${C.earth}" stroke-width="4"/><path d="M30 56 L120 18 L210 56" fill="none" stroke="${C.gold}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="64" y="50" width="10" height="58" rx="5" fill="${C.moss}"/><rect x="166" y="50" width="10" height="58" rx="5" fill="${C.moss}"/><rect x="56" y="108" width="26" height="18" rx="3" fill="#8f8572"/><rect x="158" y="108" width="26" height="18" rx="3" fill="#8f8572"/>
<text x="120" y="12" font-size="0">hat</text>`,
  joint: `<rect x="20" y="70" width="200" height="26" rx="8" fill="${C.culm}"/><rect x="110" y="20" width="26" height="54" rx="6" fill="${C.culm}"/><rect x="104" y="64" width="38" height="7" rx="3" fill="${C.moss}"/><rect x="113" y="30" width="20" height="30" fill="#b8b1a5"/><circle cx="123" cy="83" r="4" fill="#8f8572"/>`
};
const art = k => (ART[k] ? `<svg class="s-art" viewBox="0 0 240 145" role="img" aria-hidden="true">${ART[k]}</svg>` : '');

// ---------- bridge physics: a real simply-supported beam ----------
const BRIDGE = ['muli', 'borak', 'asper'];
function beam(key) {
  const s = SPECIES[key]; const D = s.D, d = D - 2 * s.t, Lm = 5000, P = 800, g = 1.5;
  const I = Math.PI / 64 * (D ** 4 - d ** 4), A = Math.PI / 4 * (D * D - d * d);
  const w = s.rho * 9.81 * A * 1e-9; // N/mm
  const M = P * Lm / 4 + w * Lm * Lm / 8;
  const stress = M * (D / 2) / I; const u = g * stress / s.fm;
  const E = s.E * 1000; const sag = P * Lm ** 3 / (48 * E * I) + 5 * w * Lm ** 4 / (384 * E * I);
  return { s, u, sag, broken: u >= 1, bouncy: u < 1 && sag > Lm / 200 };
}

// ---------- the view ----------
let root, main, opts = {}, lesson = null, queue = [], idx = 0, st = {};
const $ = s => root.querySelector(s);

export function initSchool(o) {
  opts = o;
  root = document.getElementById('school');
  main = root.querySelector('#sMain');
  let saved = null; try { saved = localStorage.getItem(LANG_KEY); } catch {}
  L = saved ? +(saved === 'bn') : +(/^bn/.test(navigator.language || ''));
  root.querySelector('#sLang').onclick = () => { L = 1 - L; try { localStorage.setItem(LANG_KEY, L ? 'bn' : 'en'); } catch {} paint(); };
  root.querySelector('#sToLab').onclick = () => opts.onLab?.();
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lesson) { e.stopPropagation(); showPath(); }
    if (e.key === 'Enter' && lesson && !e.target.closest('input,button,a,textarea')) { const b = root.querySelector('.s-foot .s-primary:not([disabled])'); b?.click(); }
  });
  return { open, close: () => { root.hidden = true; }, get isOpen() { return !root.hidden; } };
}
function open(lessonId) {
  root.hidden = false;
  paintHead();
  if (lessonId) startLesson(lessonId); else showPath();
  main.focus?.({ preventScroll: true });
}
function paint() { paintHead(); if (lesson) renderCard(); else showPath(); }
function paintHead() {
  root.classList.toggle('bn', !!L);
  document.documentElement.lang = L ? 'bn' : 'en';
  $('#sLang').textContent = L ? 'EN' : 'বাং';
  $('#sLang').setAttribute('aria-label', L ? 'Switch to English' : 'বাংলায় দেখুন');
  $('#sTitle').textContent = t(UI.school);
  $('#sToLab span').textContent = t(UI.lab);
  $('#sStreak').innerHTML = `<b>${num(P.streak || 0)}</b> ${t(UI.days)}`;
  $('#sNodes').innerHTML = `<b>${num(P.nodes || 0)}</b> ${t(UI.nodes)}`;
}

// ---------- path ----------
function showPath() {
  lesson = null;
  root.classList.remove('in-lesson');
  const nxt = nextLesson();
  const ud = unitsDone();
  main.innerHTML = `
  <div class="s-hero">
    <div class="s-kuri-wrap">${kuri(ud === 4 ? 'cheer' : 'happy', 84, ud)}</div>
    <div class="s-bubble">${nxt ? `${t(UI.kuriNext)} <b>${esc(t(nxt.title))}</b>` : t(UI.kuriDone)}</div>
  </div>
  ${UNITS.map((u, ui) => {
    const n = u.lessons.filter(l => P.done[l.id]).length;
    return `<section class="s-unit" aria-labelledby="h-${u.id}">
      <div class="s-unit-head">
        <div><div class="s-kicker">${t(UI.unit)} ${num(ui + 1)}</div><h2 id="h-${u.id}">${esc(t(u.title))}</h2></div>
        <div class="s-prog" role="img" aria-label="${n} / ${u.lessons.length}"><i style="width:${n / u.lessons.length * 100}%"></i></div>
      </div>
      <ol class="s-trail">${u.lessons.map((l, li) => {
        const done = !!P.done[l.id], cur = nxt && nxt.id === l.id;
        return `<li class="s-step ${done ? 'done' : ''} ${cur ? 'cur' : ''}" style="--x:${[0, 1, 0, -1][li % 4]}">
          ${cur ? `<span class="s-start">${t(UI.start)}</span>` : ''}
          <button class="s-node" data-l="${l.id}" aria-label="${esc(t(l.title))}${done ? ' ✓' : ''}">${done ? '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="8" y="2" width="8" height="20" rx="4" fill="currentColor"/><path d="M8 9h8M8 15h8" stroke="var(--s-node-bg)" stroke-width="1.8"/></svg>'}</button>
          <span class="s-step-label">${esc(t(l.title))}</span></li>`;
      }).join('')}</ol>
      <details class="s-src"><summary>${t(UI.sources)} · <span class="s-draft">${t(UI.draft)}</span></summary>
        <ul>${u.sources.map(k => `<li>${esc(SOURCES[k])}</li>`).join('')}</ul>
        <a href="${DEEPER.url}" target="_blank" rel="noopener">${t(DEEPER.label)} ↗</a></details>
    </section>`;
  }).join('')}
  ${ud === 4 ? `<div class="s-finale">${kuri('cheer', 64, 4)}<div><b>${t(UI.allDone)}</b><div class="s-row"><button class="s-btn s-primary" id="sCertAgain">${t(UI.certGet)}</button><button class="s-btn" id="sLabGo">${t(UI.tryLab)}</button></div></div></div>` : ''}
  <p class="s-saved">${t(UI.saved)}</p>`;
  for (const b of main.querySelectorAll('.s-node')) b.onclick = () => startLesson(b.dataset.l);
  const ca = main.querySelector('#sCertAgain'); if (ca) ca.onclick = () => { lesson = { id: 'cert', cards: [{ type: 'finish' }], title: ['', ''] }; queue = lesson.cards.slice(); idx = 0; st = {}; root.classList.add('in-lesson'); renderCard(); };
  const lg = main.querySelector('#sLabGo'); if (lg) lg.onclick = () => opts.onLab?.('starter');
  main.scrollTop = 0;
}

// ---------- lesson player ----------
function startLesson(id) {
  lesson = ALL_LESSONS.find(l => l.id === id); if (!lesson) return showPath();
  queue = lesson.cards.slice(); idx = 0; st = {};
  root.classList.add('in-lesson');
  renderCard();
}
function progressPct() { return Math.round(idx / queue.length * 100); }
function frame(body, foot) {
  main.innerHTML = `<div class="s-lesson">
    <div class="s-lhead"><button class="s-x" id="sClose" aria-label="${t(UI.close)}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="s-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progressPct()}"><i style="width:${progressPct()}%"></i></div></div>
    <div class="s-card">${body}</div>
    <div class="s-foot" id="sFoot">${foot}</div></div>`;
  $('#sClose').onclick = showPath;
}
function feedback(ok, why, onNext, extra = '') {
  const f = $('#sFoot');
  f.className = 's-foot ' + (ok ? 'ok' : 'no');
  f.innerHTML = `<div class="s-fb" role="status">${kuri(ok ? 'cheer' : 'oops', 54)}<div><div class="s-fb-title">${t(ok ? UI.right : UI.wrong)}</div><div class="s-fb-text">${esc(t(why) || '')}${extra}</div></div></div>
  <button class="s-btn s-primary" id="sNext">${t(ok ? UI.cont : UI.gotit)}</button>`;
  $('#sNext').onclick = onNext; $('#sNext').focus();
}
function next() { idx++; st = {}; if (idx >= queue.length) lessonComplete(); else renderCard(); }
function requeue(card) { if (!st.requeued) { queue.push(card); st.requeued = true; } }

function renderCard() {
  const c = queue[idx];
  if (!c) return lessonComplete();
  const check = `<button class="s-btn s-primary" id="sCheck" disabled>${t(UI.check)}</button>`;
  if (c.type === 'learn') {
    frame(`<div class="s-learn">${art(c.art)}<div class="s-say">${kuri('happy', 46)}<p>${esc(t(c.text))}</p></div></div>`, `<button class="s-btn s-primary" id="sNext">${t(UI.cont)}</button>`);
    $('#sNext').onclick = next; $('#sNext').focus();
  } else if (c.type === 'choice') {
    frame(`${c.art ? art(c.art) : ''}<h2 class="s-q">${esc(t(c.q))}</h2><div class="s-opts" role="radiogroup" aria-label="${esc(t(c.q))}">${c.opts.map((o, i) => `<button class="s-opt" role="radio" aria-checked="false" data-i="${i}"><span class="s-key">${num(i + 1)}</span>${esc(t(o))}</button>`).join('')}</div>`, check);
    const btns = [...main.querySelectorAll('.s-opt')];
    btns.forEach(b => b.onclick = () => { if (st.done) return; st.pick = +b.dataset.i; btns.forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); }); $('#sCheck').disabled = false; });
    $('#sCheck').onclick = () => {
      st.done = true; const ok = st.pick === c.a;
      btns.forEach((x, i) => { x.classList.toggle('right', i === c.a); x.classList.toggle('wrong', i === st.pick && !ok); x.disabled = true; });
      if (!ok) requeue(c);
      feedback(ok, c.why, next, ok ? '' : ` <i>${t(UI.again)}</i>`);
    };
  } else if (c.type === 'match') {
    const right = c.pairs.map((p, i) => ({ i, txt: p[1] })).sort(() => Math.random() - .5);
    frame(`<h2 class="s-q">${esc(t(c.q))}</h2><p class="s-hint">${t(UI.matchHint)}</p><div class="s-match"><div>${c.pairs.map((p, i) => `<button class="s-opt s-m" data-side="l" data-i="${i}">${esc(t(p[0]))}</button>`).join('')}</div><div>${right.map(r => `<button class="s-opt s-m" data-side="r" data-i="${r.i}">${esc(t(r.txt))}</button>`).join('')}</div></div>`, check);
    let sel = null, made = 0, miss = 0;
    for (const b of main.querySelectorAll('.s-m')) b.onclick = () => {
      if (b.classList.contains('right')) return;
      if (!sel || sel.dataset.side === b.dataset.side) { main.querySelectorAll('.s-m').forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); return; }
      if (sel.dataset.i === b.dataset.i) { [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('right'); x.disabled = true; }); made++; }
      else { miss++; [sel, b].forEach(x => { x.classList.add('shake'); setTimeout(() => x.classList.remove('shake', 'sel'), 420); }); }
      sel = null;
      if (made === c.pairs.length) feedback(true, ['Matched them all.', 'সব মিলেছে।'], next);
    };
    $('#sCheck').remove();
  } else if (c.type === 'order') {
    const shuffled = c.steps.map((s, i) => ({ s, i })).sort(() => Math.random() - .5);
    st.seq = [];
    const draw = () => {
      frame(`<h2 class="s-q">${esc(t(c.q))}</h2><p class="s-hint">${t(UI.orderHint)}</p>
      <ol class="s-seq">${st.seq.map(i => `<li>${esc(t(c.steps[i]))}</li>`).join('') || '<li class="empty">…</li>'}</ol>
      <div class="s-opts">${shuffled.filter(x => !st.seq.includes(x.i)).map(x => `<button class="s-opt" data-i="${x.i}">${esc(t(x.s))}</button>`).join('')}</div>
      ${st.seq.length ? `<button class="s-link" id="sReset">${t(UI.reset)}</button>` : ''}`, check);
      for (const b of main.querySelectorAll('.s-opts .s-opt')) b.onclick = () => { st.seq.push(+b.dataset.i); draw(); };
      const r = $('#sReset'); if (r) r.onclick = () => { st.seq = []; draw(); };
      $('#sCheck').disabled = st.seq.length !== c.steps.length;
      $('#sCheck').onclick = () => {
        const ok = st.seq.every((v, i) => v === i);
        if (!ok) requeue(c);
        feedback(ok, c.why, next, ok ? '' : `<ol class="s-correct"><b>${t(UI.correctOrder)}</b>${c.steps.map(s => `<li>${esc(t(s))}</li>`).join('')}</ol>`);
      };
    };
    draw();
  } else if (c.type === 'bridge') {
    renderBridge();
  } else if (c.type === 'finish') {
    renderFinish();
  }
}

function renderBridge() {
  const k = st.sp; const r = k ? beam(k) : null;
  const sagPx = r ? (r.broken ? 60 : Math.min(60, r.sag / 1000 * 3 * 40)) : 1;
  const col = !r ? '#a08a52' : r.broken ? '#b5532f' : r.bouncy ? '#c9921e' : '#5d7a2b';
  const verdict = !r ? t(UI.waiting) : r.broken ? t(UI.breaks) : r.bouncy ? t(UI.bouncy) : t(UI.holds);
  const bw = r ? Math.max(4, r.s.D / 10) : 6;
  const path = r && r.broken ? `M67 150 L168 ${150 + sagPx} M176 ${150 + sagPx} L283 150` : `M67 150 Q175 ${150 + sagPx * 2} 283 150`;
  const tips = { muli: ['Muli is slim with thin walls: perfect for weaving and walls, not for a bridge.', 'মুলি সরু, দেয়াল পাতলা। বুনন আর বেড়ার জন্য দারুণ, সাঁকোর জন্য না।'],
    borak: ['Borak is strong enough, but it bends more than span/200. Lash two culms together and it gets much stiffer.', 'বরাক যথেষ্ট শক্ত, কিন্তু অনেক বেশি ঝোলে। দুটো বাঁশ একসঙ্গে বাঁধলে অনেক শক্ত হয়।'],
    asper: ['Petung is wide and thick-walled. It takes the load with barely a bend.', 'পেটুং মোটা, দেয়াল পুরু। অল্প ঝুলে সহজেই ভার নেয়।'] };
  frame(`<div class="s-kick3d"><span>${t(UI.live)}</span></div><h2 class="s-q">${t(UI.bridgeQ)}</h2>
  <div class="s-scene"><svg viewBox="0 0 350 250" role="img" aria-label="${esc(verdict)}">
    <path d="M0 180 L70 158 L70 250 L0 250Z" fill="#cdbb95"/><path d="M350 180 L280 158 L280 250 L350 250Z" fill="#cdbb95"/>
    <path d="M70 205 C 120 228, 230 228, 280 205 L280 250 L70 250Z" fill="#9fc0d8"/>
    <rect x="56" y="150" width="22" height="14" rx="3" fill="#8f8572"/><rect x="272" y="150" width="22" height="14" rx="3" fill="#8f8572"/>
    <path class="s-beam" d="${path}" stroke="${col}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>
    <g transform="translate(166 ${148 + sagPx * (r && r.broken ? 1 : 1)})"><circle cx="9" cy="-46" r="7" fill="#554a3e"/><path d="M9 -38 V-16 M9 -16 L2 0 M9 -16 L16 0 M9 -32 L0 -22 M9 -32 L18 -22" stroke="#554a3e" stroke-width="4" stroke-linecap="round"/></g>
  </svg>
  <div class="s-tag l"><i style="background:${col}"></i>${verdict}</div>
  <div class="s-tag r">${t(UI.sag)} ${r ? (r.broken ? '—' : num(Math.round(r.sag)) + ' mm') : '0 mm'} · ${t(UI.stress)} ${r ? num(Math.min(999, Math.round(r.u * 100))) + '%' : '0%'}</div></div>
  <div class="s-hint">${t(UI.pick)}</div>
  <div class="s-sp">${BRIDGE.map(key => { const s = SPECIES[key]; return `<button class="s-opt ${k === key ? 'sel' : ''}" data-k="${key}" aria-pressed="${k === key}"><svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true"><rect x="0" y="${8 - s.D / 20}" width="40" height="${s.D / 10}" rx="${s.D / 20}" fill="#c9b27a"/></svg><b>${L && key === 'muli' ? 'মুলি' : L && key === 'borak' ? 'বরাক' : L && key === 'asper' ? 'পেটুং' : s.name}</b><small>Ø ${num(s.D / 10)} cm</small></button>`; }).join('')}</div>
  <p class="s-note">${t(UI.physicsNote)}</p>`,
  r ? `<div class="s-fb" role="status">${kuri(r.broken ? 'oops' : r.bouncy ? 'think' : 'cheer', 46)}<div class="s-fb-text">${esc(t(tips[k]))}</div></div><button class="s-btn s-primary" id="sNext">${t(UI.cont)}</button>` : `<button class="s-btn s-primary" disabled>${t(UI.cont)}</button>`);
  for (const b of main.querySelectorAll('.s-sp .s-opt')) b.onclick = () => { st.sp = b.dataset.k; renderBridge(); main.querySelector(`.s-sp [data-k="${st.sp}"]`)?.focus(); };
  const n = $('#sNext'); if (n) { n.onclick = next; $('#sFoot').className = 's-foot ' + (r.broken ? 'no' : 'ok'); }
}

function lessonComplete() {
  const id = lesson.id;
  const unit = UNITS.find(u => u.lessons.some(l => l.id === id));
  const was = unit ? unitDone(unit) : false;
  if (id !== 'cert') markDone(id);
  const nowUnit = unit && !was && unitDone(unit);
  $('#sStreak').innerHTML = `<b>${num(P.streak || 0)}</b> ${t(UI.days)}`;
  $('#sNodes').innerHTML = `<b>${num(P.nodes || 0)}</b> ${t(UI.nodes)}`;
  main.innerHTML = `<div class="s-done">${kuri('cheer', 120, nowUnit ? unitsDone() : null)}
  <h2>${t(UI.lessonDone)}</h2>
  <div class="s-pills"><span>${t(UI.earned)}</span><span>${num(P.streak || 1)} ${t(UI.days)}</span></div>
  ${nowUnit ? `<p class="s-unitdone">${t(UI.unitDone)}</p>` : ''}
  <button class="s-btn s-primary" id="sNext">${t(UI.cont)}</button></div>`;
  $('#sNext').onclick = () => { if (unitsDone() === 4 && nowUnit && unit.id === 'u4') { lesson = { id: 'cert', title: ['', ''] }; queue = [{ type: 'finish' }]; idx = 0; renderCard(); } else showPath(); };
  $('#sNext').focus();
  lesson = null;
}

// ---------- certificate ----------
function code(name, date) {
  let h = 0x811c9dc5; const s = `${name.trim().toLowerCase()}|${date}|bamboofy-foundations`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  let h2 = h ^ 0x5bd1e995; h2 = Math.imul(h2, 2654435761) >>> 0;
  const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const enc = n => Array.from({ length: 4 }, (_, i) => A[(n >>> (i * 5)) & 31]).join('');
  return `BF-${enc(h)}-${enc(h2)}`;
}
function renderFinish() {
  if (unitsDone() < 4) { frame(`<div class="s-done">${kuri('happy', 100)}<h2>${t(UI.lessonDone)}</h2></div>`, `<button class="s-btn s-primary" id="sNext">${t(UI.cont)}</button>`); $('#sNext').onclick = next; return; }
  frame(`<div class="s-cert">${kuri('cheer', 90, 4)}<h2>${t(UI.certTitle)}</h2>
  <label class="s-field"><span>${t(UI.certName)}</span><input id="sName" maxlength="60" autocomplete="name" value="${esc(P.name || '')}"></label>
  <p class="s-note">${t(UI.certNote)}</p></div>`,
  `<button class="s-btn" id="sLab2">${t(UI.tryLab)}</button><button class="s-btn s-primary" id="sCert" ${P.name ? '' : 'disabled'}>${t(UI.certGet)}</button>`);
  const inp = $('#sName'); inp.oninput = () => { $('#sCert').disabled = !inp.value.trim(); };
  $('#sCert').onclick = () => { P.name = inp.value.trim(); save(P); drawCert(P.name); };
  $('#sLab2').onclick = () => opts.onLab?.('starter');
  inp.focus();
}
async function drawCert(name) {
  const date = Object.values(P.done).sort().pop() || today();
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130; const g = c.getContext('2d');
  try { await document.fonts.load('800 40px Manrope'); } catch {}
  g.fillStyle = '#faf7f1'; g.fillRect(0, 0, 1600, 1130);
  g.fillStyle = '#fffdf8'; g.strokeStyle = '#5d7a2b'; g.lineWidth = 3;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  rr(48, 48, 1504, 1034, 36); g.fill(); g.stroke();
  g.save(); rr(48, 48, 1504, 1034, 36); g.clip(); g.fillStyle = 'rgba(93,122,43,.12)'; g.fillRect(1380, 48, 56, 1034); g.restore();
  const F = (w, s) => `${w} ${s}px Manrope, system-ui, sans-serif`;
  g.fillStyle = '#5d7a2b'; g.font = F(800, 30); g.fillText('bamboofy school', 140, 150);
  g.font = F(800, 20); g.fillText('CERTIFICATE OF LEARNING', 140, 250);
  g.fillStyle = '#554a3e'; g.font = F(500, 26); g.fillText('This is to celebrate that', 140, 310);
  g.fillStyle = '#2a241e'; g.font = F(800, 84); let fs = 84; while (g.measureText(name).width > 1100 && fs > 40) { fs -= 4; g.font = F(800, fs); } g.fillText(name, 140, 410);
  g.strokeStyle = '#e3d9c6'; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 440); g.lineTo(1240, 440); g.stroke();
  g.font = F(500, 26); g.fillStyle = '#2a241e'; g.fillText('has completed Bamboo Foundations: four units of free, hands-on lessons', 140, 500); g.fillText('on knowing, processing and testing bamboo.', 140, 538);
  UNITS.forEach((u, i) => { const x = 140 + i * 280; g.fillStyle = '#eef2df'; rr(x, 590, 260, 96, 18); g.fill(); g.fillStyle = '#5d7a2b'; g.font = F(800, 16); g.fillText('UNIT ' + (i + 1), x + 20, 625); g.fillStyle = '#2a241e'; g.font = F(700, 22); g.fillText(u.title[0], x + 20, 660); });
  const kv = (x, k, v) => { g.fillStyle = '#766a59'; g.font = F(700, 16); g.fillText(k, x, 870); g.fillStyle = '#2a241e'; g.font = F(700, 24); g.fillText(v, x, 905); };
  kv(140, 'COMPLETED', date); kv(460, 'CHECK CODE', code(name, date)); kv(820, 'GUIDED BY', 'Showkot Shawon · Bamboofy');
  g.fillStyle = '#766a59'; g.font = F(500, 17); g.fillText(t(['A free learning certificate, not a professional or engineering qualification.', 'A free learning certificate, not a professional or engineering qualification.']), 140, 990);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(kuri('cheer', 160, 4).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  await new Promise(r => { img.onload = r; img.onerror = r; });
  try { g.drawImage(img, 1210, 760, 150, 188); } catch {}
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `bamboofy-certificate-${name.replace(/[^\w]+/g, '-').toLowerCase()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
}

export function lessonFor(reason) { return reason === 'fail' ? 'u4l1' : null; }
export function paintSchool() { paint(); }
