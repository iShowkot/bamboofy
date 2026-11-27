// Procedural textures for Presence: drawn on canvas, so no downloads and no licence questions.
import * as THREE from 'three';

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat = false, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// A spray of narrow bamboo leaves on a twig.
export function bambooLeafTexture() {
  const [c, g] = canvas(256, 256); const r = rng(7);
  g.strokeStyle = hsl(70, 30, 32); g.lineWidth = 2;
  g.beginPath(); g.moveTo(10, 246); g.quadraticCurveTo(110, 150, 246, 120); g.stroke();
  for (let i = 0; i < 26; i++) {
    const t = 0.08 + i / 26 * 0.9;
    const bx = 10 + (246 - 10) * t, by = 246 - 126 * t - Math.sin(t * Math.PI) * 30;
    const ang = -0.6 + (i % 2 ? 1 : -1) * (0.55 + r() * 0.5) + r() * 0.3;
    const len = 46 + r() * 40, w = 5 + r() * 4;
    g.save(); g.translate(bx, by); g.rotate(ang);
    const grd = g.createLinearGradient(0, 0, len, 0);
    const hue = 82 + r() * 18, li = 30 + r() * 14;
    grd.addColorStop(0, hsl(hue, 45, li - 4)); grd.addColorStop(1, hsl(hue - 6, 40, li + 8));
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.35, -w, len, 0); g.quadraticCurveTo(len * 0.35, w, 0, 0); g.fill();
    g.strokeStyle = hsl(hue, 30, li + 14, 0.5); g.lineWidth = 0.8; g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.9, 0); g.stroke();
    g.restore();
  }
  return tex(c);
}

// A big banana leaf with a midrib and the wind tears it always has.
export function bananaLeafTexture() {
  const [c, g] = canvas(128, 512); const r = rng(11);
  const grd = g.createLinearGradient(0, 0, 128, 0);
  grd.addColorStop(0, hsl(88, 48, 30)); grd.addColorStop(0.5, hsl(86, 52, 40)); grd.addColorStop(1, hsl(90, 46, 33));
  g.fillStyle = grd;
  g.beginPath(); g.moveTo(64, 0); g.bezierCurveTo(140, 60, 128, 420, 64, 512); g.bezierCurveTo(0, 420, -12, 60, 64, 0); g.fill();
  // veins
  g.strokeStyle = hsl(80, 35, 48, 0.35); g.lineWidth = 1;
  for (let y = 10; y < 500; y += 5) { g.beginPath(); g.moveTo(64, y); g.lineTo(6, y + 16); g.moveTo(64, y); g.lineTo(122, y + 16); g.stroke(); }
  // tears: cut transparent slits from the edge towards the midrib
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 9; i++) {
    const y = 60 + r() * 420, side = r() < 0.5 ? -1 : 1, depth = 30 + r() * 26;
    g.lineWidth = 1.6 + r() * 1.5; g.beginPath(); g.moveTo(64 + side * 70, y + 18); g.lineTo(64 + side * (64 - depth), y); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  // dry brown edges
  g.strokeStyle = hsl(36, 40, 40, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.bezierCurveTo(140, 60, 128, 420, 64, 512); g.stroke();
  g.strokeStyle = hsl(60, 30, 70, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
  return tex(c);
}

// A fern frond: a midrib with alternating pinnae.
export function fernTexture() {
  const [c, g] = canvas(128, 512); const r = rng(5);
  g.strokeStyle = hsl(80, 30, 28); g.lineWidth = 2.5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 4); g.stroke();
  for (let y = 500; y > 10; y -= 9) {
    const t = 1 - y / 512; const len = 56 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 4;
    for (const side of [-1, 1]) {
      g.save(); g.translate(64, y); g.rotate(side * (1.15 - t * 0.4));
      g.fillStyle = hsl(95 + r() * 15, 45, 26 + r() * 14);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -5, len, 0); g.quadraticCurveTo(len * 0.5, 5, 0, 0); g.fill();
      g.restore();
    }
  }
  return tex(c);
}

// Kash phool (Saccharum spontaneum): tall grass with a silky white plume.
export function kashTexture() {
  const [c, g] = canvas(64, 256); const r = rng(3);
  g.strokeStyle = hsl(60, 25, 48); g.lineWidth = 2; g.beginPath(); g.moveTo(32, 256); g.quadraticCurveTo(30, 150, 34, 90); g.stroke();
  for (let i = 0; i < 160; i++) {
    const y = 8 + r() * 100, x = 34 + (r() - 0.5) * 26 * (1 - (y - 8) / 140);
    g.strokeStyle = `rgba(245,240,228,${0.35 + r() * 0.5})`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(34, y + 18); g.lineTo(x, y); g.stroke();
  }
  return tex(c);
}

// A clump of mixed broadleaf foliage, used for tree crowns.
export function canopyTexture() {
  const [c, g] = canvas(256, 256); const r = rng(21);
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 108;
    const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.9;
    const s = 6 + r() * 10, hue = 85 + r() * 40, li = 16 + r() * 22 + (y < 110 ? 6 : 0);
    g.fillStyle = hsl(hue, 40 + r() * 20, li);
    g.save(); g.translate(x, y); g.rotate(r() * 6.28);
    g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  return tex(c);
}

// Tileable ripple normals for the jhiri.
export function rippleNormalTexture() {
  const N = 128, [c, g] = canvas(N, N); const img = g.createImageData(N, N); const r = rng(9);
  const waves = Array.from({ length: 7 }, () => ({ kx: Math.round((r() - 0.5) * 10), ky: Math.round((r() - 0.5) * 10) || 1, ph: r() * 6.28, a: 0.4 + r() * 0.6 }));
  const h = (x, y) => waves.reduce((s, w) => s + w.a * Math.sin((w.kx * x + w.ky * y) / N * Math.PI * 2 + w.ph), 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
    const n = new THREE.Vector3(-dx * 0.6, -dy * 0.6, 1).normalize();
    const i = (y * N + x) * 4; img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.y * 0.5 + 0.5) * 255; img.data[i + 2] = (n.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, { repeat: true, srgb: false });
}

export function glowTexture() {
  const [c, g] = canvas(32, 32);
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,250,200,1)'); grd.addColorStop(0.3, 'rgba(220,255,140,.6)'); grd.addColorStop(1, 'rgba(200,255,120,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  return tex(c);
}

// Woven bamboo mat (bera) for hill-house walls: a diagonal twill.
export function matTexture() {
  const [c, g] = canvas(128, 128); const r = rng(13);
  g.fillStyle = hsl(40, 38, 52); g.fillRect(0, 0, 128, 128);
  const s = 8;
  for (let y = 0; y < 128; y += s) for (let x = 0; x < 128; x += s) {
    const over = ((x / s + y / s) % 4) < 2;
    const l = 46 + r() * 16;
    g.fillStyle = hsl(38 + r() * 6, 34, over ? l + 6 : l - 6);
    if (over) g.fillRect(x, y + 1, s, s - 2); else g.fillRect(x + 1, y, s - 2, s);
    g.fillStyle = 'rgba(60,40,20,.18)'; g.fillRect(x, y, s, 1); g.fillRect(x, y, 1, s);
  }
  return tex(c, { repeat: true });
}
// Corrugated tin roof sheet, a little weathered.
export function tinTexture() {
  const [c, g] = canvas(128, 128); const r = rng(17);
  for (let x = 0; x < 128; x++) { const v = 150 + 50 * Math.sin(x / 128 * Math.PI * 16); g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x, 0, 1, 128); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,80,50,${r() * 0.18})`; g.fillRect(r() * 128, r() * 128, 2 + r() * 10, 1 + r() * 4); }
  return tex(c, { repeat: true });
}
// Straw thatch.
export function thatchTexture() {
  const [c, g] = canvas(128, 128); const r = rng(19);
  g.fillStyle = hsl(38, 35, 38); g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const x = r() * 128, y = r() * 128; g.strokeStyle = hsl(36 + r() * 12, 40, 30 + r() * 30, 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 6 + r() * 8); g.stroke(); }
  return tex(c, { repeat: true });
}
// Soft cloud puff for valley cloud banks.
export function puffTexture() {
  const [c, g] = canvas(128, 128); const r = rng(23);
  for (let i = 0; i < 40; i++) {
    const x = 64 + (r() - 0.5) * 60, y = 70 + (r() - 0.5) * 30, rad = 14 + r() * 26;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(255,255,255,.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  }
  return tex(c);
}
