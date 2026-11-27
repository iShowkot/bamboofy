// Picks how much of the landscape a device can carry, then keeps watching the frame rate.
export const LEVELS = {
  high:   { grass: 140000, grassR: 48, groves: 16, culms: 26, leavesPerCulm: 9, bananas: 26, ferns: 60, kash: 70, trees: 380, cards: 26, stones: 90, rain: 9000, birds: true, mist: 3, shadow: 4096, pr: 2 },
  medium: { grass: 55000, grassR: 36, groves: 10, culms: 20, leavesPerCulm: 6, bananas: 14, ferns: 30, kash: 40, trees: 180, cards: 18, stones: 50, rain: 5000, birds: true, mist: 2, shadow: 2048, pr: 1.5 },
  low:    { grass: 16000, grassR: 24, groves: 6, culms: 14, leavesPerCulm: 4, bananas: 8, ferns: 14, kash: 18, trees: 70, cards: 12, stones: 24, rain: 2500, birds: true, mist: 1, shadow: 1024, pr: 1 }
};
const ORDER = ['low', 'medium', 'high'];

export function detectLevel(renderer) {
  let gpu = '';
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  } catch {}
  const mobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low';
  if (mobile) return /apple gpu|adreno \(tm\) 7[3-9]\d|adreno 7[3-9]\d|mali-g7[1-9]|mali-g[89]\d|immortalis/.test(gpu) && mem >= 6 ? 'medium' : 'low';
  if (/nvidia|geforce|rtx|gtx|radeon rx|apple m\d|apple gpu|arc a/.test(gpu)) return 'high';
  if (mem <= 4 || cores <= 4) return 'low';
  return 'medium';
}

export function storedLevel() { try { return localStorage.getItem('bamboofy.quality') || 'auto'; } catch { return 'auto'; } }
export function storeLevel(v) { try { localStorage.setItem('bamboofy.quality', v); } catch {} }

// Rolling frame-rate watcher: steps down once if the scene struggles. Never steps up on its own.
export class FrameWatch {
  constructor(onDrop) { this.onDrop = onDrop; this.reset(); }
  reset() { this.acc = 0; this.n = 0; this.grace = 2.5; }
  tick(dt, level) {
    if (this.grace > 0) { this.grace -= dt; return; }
    this.acc += dt; this.n++;
    if (this.acc >= 3) {
      const fps = this.n / this.acc; this.acc = 0; this.n = 0;
      if (fps < 30 && level !== 'low') { this.onDrop(ORDER[ORDER.indexOf(level) - 1], fps); this.grace = 4; }
    }
  }
}
