// Ambient sound of the hills, synthesised live with Web Audio: no audio files to download.
// Wind in the bamboo, the jhiri, rain on leaves, birds by day and crickets at dusk. Off until the user turns it on.
export class Ambience {
  constructor() { this.ctx = null; this.on = false; this.state = { wind: 0.25, rain: 0, stream: 1, dusk: 0 }; }
  start() {
    if (!this.ctx) this.build();
    this.ctx.resume(); this.on = true;
    this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.6);
    this.apply();
    this.birdLoop();
  }
  stop() {
    if (!this.ctx) return; this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
    clearTimeout(this.birdT);
    setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 900);
  }
  set(s) { Object.assign(this.state, s); if (this.on) this.apply(); }
  noise(kind = 'white') {
    const ctx = this.ctx, len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5; } else d[i] = w; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.start(); return src;
  }
  chain(src, ...nodes) { let n = src; for (const x of nodes) { n.connect(x); n = x; } return n; }
  build() {
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    const bq = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    // wind: brown noise, low-passed, slowly gusting
    this.windG = ctx.createGain(); this.windG.gain.value = 0;
    const wlp = bq('lowpass', 500);
    this.chain(this.noise('brown'), wlp, this.windG, this.master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lfoG = ctx.createGain(); lfoG.gain.value = 260; lfo.connect(lfoG).connect(wlp.frequency); lfo.start();
    // leaves rustle: band of white noise riding the wind
    this.rustleG = ctx.createGain(); this.rustleG.gain.value = 0;
    this.chain(this.noise(), bq('bandpass', 3200, 0.6), this.rustleG, this.master);
    // the jhiri: two bands of water noise
    this.streamG = ctx.createGain(); this.streamG.gain.value = 0;
    this.chain(this.noise(), bq('bandpass', 750, 0.5), this.streamG, this.master);
    this.chain(this.noise(), bq('bandpass', 2400, 1.2), this.streamG);
    // rain on leaves and roof
    this.rainG = ctx.createGain(); this.rainG.gain.value = 0;
    this.chain(this.noise(), bq('highpass', 900), bq('lowpass', 7000), this.rainG, this.master);
    // crickets at dusk: a pulsed high tone
    this.crickG = ctx.createGain(); this.crickG.gain.value = 0;
    const co = ctx.createOscillator(); co.frequency.value = 4600; const am = ctx.createGain(); am.gain.value = 0;
    const pulse = ctx.createOscillator(); pulse.type = 'square'; pulse.frequency.value = 28; const pg = ctx.createGain(); pg.gain.value = 0.5;
    pulse.connect(pg).connect(am.gain); co.connect(am).connect(this.crickG).connect(this.master); co.start(); pulse.start();
  }
  apply() {
    const t = this.ctx.currentTime, s = this.state;
    this.windG.gain.setTargetAtTime(0.10 + s.wind * 0.35, t, 0.8);
    this.rustleG.gain.setTargetAtTime(0.012 + s.wind * 0.05, t, 0.8);
    this.streamG.gain.setTargetAtTime(s.stream ? 0.05 : 0, t, 0.8);
    this.rainG.gain.setTargetAtTime(s.rain * 0.22, t, 1.2);
    this.crickG.gain.setTargetAtTime(s.dusk * 0.012 * (1 - s.rain), t, 1.5);
  }
  // Short, varied phrases of song. Fewer in rain, none after dark.
  birdLoop() {
    clearTimeout(this.birdT);
    if (!this.on) return;
    const s = this.state;
    if (s.rain < 0.5 && s.dusk < 0.8) this.song();
    this.birdT = setTimeout(() => this.birdLoop(), 2500 + Math.random() * 7000 * (1 + s.rain * 2));
  }
  song() {
    const ctx = this.ctx, t0 = ctx.currentTime + 0.05;
    const kind = Math.random();
    const out = ctx.createGain(); out.gain.value = 0.05 + Math.random() * 0.05;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; out.connect(pan).connect(this.master); } else out.connect(this.master);
    const notes = kind < 0.4 ? 3 + Math.floor(Math.random() * 4) : kind < 0.75 ? 2 : 6 + Math.floor(Math.random() * 6);
    const base = 2200 + Math.random() * 2200;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const st = t0 + i * (kind < 0.75 ? 0.16 + Math.random() * 0.1 : 0.07), du = kind < 0.75 ? 0.09 + Math.random() * 0.08 : 0.04;
      const f = base * (1 + (Math.random() - 0.4) * 0.35);
      o.frequency.setValueAtTime(f, st);
      o.frequency.exponentialRampToValueAtTime(f * (kind < 0.4 ? 1.35 : kind < 0.75 ? 0.7 : 1.1), st + du);
      g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(1, st + 0.012); g.gain.exponentialRampToValueAtTime(0.001, st + du);
      o.connect(g).connect(out); o.start(st); o.stop(st + du + 0.02);
    }
  }
}
