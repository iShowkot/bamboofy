// Presence: the Bandarban hills around your design. Sky, light, mist, grass, bamboo groves, banana,
// ferns, kash, hill forest, stones in the jhiri, birds, fireflies, rain and wind.
// Everything is generated here (no downloads), sized to what the device can carry.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { terrainHeight, normalWaterLevel, streamBed } from '../terrain.js';
import { rng, bambooLeafTexture, bananaLeafTexture, fernTexture, kashTexture, canopyTexture, rippleNormalTexture, glowTexture, matTexture, tinTexture, thatchTexture, puffTexture } from './textures.js';
import { LEVELS, detectLevel, storedLevel, storeLevel, FrameWatch } from './quality.js';
import { Ambience } from './sound.js';

const NOISE = `
float nh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(nh21(i), nh21(i + vec2(1.0, 0.0)), u.x), mix(nh21(i + vec2(0.0, 1.0)), nh21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const PROJECT_WIND = `
vec4 wp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
wp = instanceMatrix * wp;
#endif
wp = modelMatrix * wp;
float ph = uTime * 1.6 + aPhase + wp.x * 0.21 + wp.z * 0.17;
float gust = 0.55 + 0.45 * sin(uTime * 0.45 + wp.x * 0.035 - wp.z * 0.02);
float amp = aSway * uWind;
wp.x += amp * (0.10 * sin(ph) + 0.16 * gust);
wp.z += amp * (0.07 * cos(ph * 1.27) + 0.05 * gust);
vec4 mvPosition = viewMatrix * wp;
gl_Position = projectionMatrix * mvPosition;
`;

// JS noise for placement and far hills
function h2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Merges many small pieces into one mesh, carrying wind weights.
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.s = []; this.ph = []; this.idx = []; this.v = 0; }
  add(geo, m, { color = new THREE.Color(1, 1, 1), sway = () => 0, phase = 0, normal = null } = {}) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, col = geo.attributes.color;
    const nm = new THREE.Matrix3().getNormalMatrix(m); const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); const sw = sway(v); v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      if (normal) { const q = normal(v); this.n.push(q.x, q.y, q.z); }
      else if (nor) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(n.x, n.y, n.z); } else this.n.push(0, 1, 0);
      if (uv) this.uv.push(uv.getX(i), uv.getY(i)); else this.uv.push(0, 0);
      let r = color.r, g = color.g, b = color.b; if (col) { r *= col.getX(i); g *= col.getY(i); b *= col.getZ(i); }
      this.c.push(r, g, b); this.s.push(sw); this.ph.push(phase);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(geo.index.getX(i) + this.v);
    else for (let i = 0; i < pos.count; i++) this.idx.push(i + this.v);
    this.v += pos.count;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.s, 1));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.ph, 1));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}

export class Nature {
  constructor(viewer) {
    this.v = viewer;
    this.root = new THREE.Group(); this.root.visible = false; viewer.scene.add(this.root);
    this.U = { uTime: { value: 0 }, uWind: { value: 0.35 }, uWet: { value: 0 }, uCover: { value: 0.42 }, uDark: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uMist: { value: 0.45 },
      uDusk: { value: 0 }, uFogCol: { value: new THREE.Color(0xcfd3c8) }, uBright: { value: 1 }, uRainbow: { value: 0 }, uHaze: { value: new THREE.Color(0x9fb6c4) } };
    this.rainbowT = 0;
    this.weather = { rain: false, wind: 0, flood: false };
    this.time = 9.5; this.mist = 0.45; this.wetTarget = 0;
    this.choice = storedLevel();
    this.level = this.choice === 'auto' ? detectLevel(viewer.renderer) : this.choice;
    this.watch = new FrameWatch(lv => { if (this.choice === 'auto') { this.setLevel(lv); this.onAutoDrop?.(lv); } });
    this.sound = new Ambience();
    this.fog = new THREE.FogExp2(0xcfd3c8, 0.0025);

    this.sky = new Sky(); this.sky.scale.setScalar(650); this.sky.material.depthWrite = false; this.sky.renderOrder = -10;
    this.root.add(this.sky);
    this.clouds = this.makeClouds(); this.root.add(this.clouds);
    this.envScene = new THREE.Scene(); this.envSky = new Sky(); this.envSky.scale.setScalar(100); this.envScene.add(this.envSky);
    this.pmrem = new THREE.PMREMGenerator(viewer.renderer);

    this.far = new THREE.Group(); this.veg = new THREE.Group(); this.dyn = new THREE.Group();
    this.root.add(this.far, this.veg, this.dyn);
    this.keepOut = null;
  }

  // ---------- materials ----------
  get tex() {
    if (!this._tex) this._tex = { bamboo: bambooLeafTexture(), banana: bananaLeafTexture(), fern: fernTexture(), kash: kashTexture(), canopy: canopyTexture(), ripple: rippleNormalTexture(), glow: glowTexture(), mat: matTexture(), tin: tinTexture(), thatch: thatchTexture(), puff: puffTexture() };
    return this._tex;
  }
  windMat(key, opts) {
    const U = this.U;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...opts });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTime: U.uTime, uWind: U.uWind, uWet: U.uWet });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSway; attribute float aPhase; uniform float uTime; uniform float uWind;')
        .replace('#include <project_vertex>', PROJECT_WIND);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.22 * uWet;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1.0 - 0.45 * uWet;');
    };
    m.customProgramCacheKey = () => 'bf-wind-' + key;
    return m;
  }
  groundMaterial() {
    const U = this.U;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uWet: U.uWet });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uWet;\n' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 p = vWp.xz;
          float big = fbm(p * 0.035), mid = fbm(p * 0.21 + 3.0), fine = vnoise(p * 2.7) * 0.5 + vnoise(p * 7.0) * 0.5;
          vec3 lush = vec3(0.20, 0.36, 0.08), dry = vec3(0.45, 0.42, 0.18), moss = vec3(0.13, 0.25, 0.07), earth = vec3(0.38, 0.27, 0.16);
          vec3 rock = mix(vec3(0.36, 0.32, 0.26), vec3(0.22, 0.28, 0.14), smoothstep(0.45, 0.7, fbm(p * 0.6 + 11.0)));
          float steep = clamp((vColor.r - vColor.g + 0.12) * 4.0, 0.0, 1.0);
          vec3 g = mix(lush, moss, smoothstep(0.45, 0.7, mid));
          g = mix(g, dry, smoothstep(0.58, 0.8, big) * 0.65);
          g = mix(g, earth, smoothstep(0.62, 0.78, mid * 0.6 + fine * 0.4) * 0.45);
          g = mix(g, rock * (0.8 + 0.4 * fine), steep);
          g *= 0.82 + 0.3 * fine;
          diffuseColor.rgb = g * (1.0 - 0.3 * uWet);
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(1.0, 0.55, uWet);');
    };
    m.customProgramCacheKey = () => 'bf-ground';
    return m;
  }
  waterMaterial(muddy) {
    const m = new THREE.MeshStandardMaterial({ color: muddy ? 0x6b5a3e : 0x2f6b62, roughness: muddy ? 0.35 : 0.05, metalness: 0.05, transparent: true, opacity: muddy ? 0.97 : 0.82, normalMap: this.tex.ripple, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.3 });
    this.tex.ripple.repeat.set(26, 3);
    return m;
  }

  // ---------- sky, light, weather ----------
  makeClouds() {
    const U = this.U;
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: U.uTime, uCover: U.uCover, uDark: U.uDark, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uWind: U.uWind, uBright: U.uBright },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uTime, uCover, uDark, uWind, uBright; uniform vec3 uSunDir, uSunCol; varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        if (d.y < 0.0) discard;
        vec2 uv = d.xz / (d.y + 0.11) * 0.75 + vec2(uTime * 0.006, uTime * 0.0022) * (0.6 + uWind);
        float n = fbm(uv * 1.7), n2 = fbm(uv * 4.3 + 7.0);
        float c = n * 0.72 + n2 * 0.28;
        float a = smoothstep(1.0 - uCover, 1.0 - uCover + 0.26, c) * smoothstep(0.0, 0.14, d.y);
        float sunAmt = pow(max(dot(d, uSunDir), 0.0), 5.0);
        vec3 lit = mix(vec3(1.0), uSunCol, 0.45) * (0.8 + 0.2 * n2) + sunAmt * 0.35 * uSunCol;
        vec3 shade = mix(vec3(0.66, 0.68, 0.72), vec3(0.30, 0.32, 0.35), uDark);
        vec3 col = mix(lit, shade, smoothstep(0.3, 0.95, c) * (0.5 + 0.45 * uDark)) * uBright;
        gl_FragColor = vec4(col, a * (0.88 + 0.12 * uDark));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), mat); m.renderOrder = -9; return m;
  }
  setTime(h) { this.time = h; this.applyLighting(); this.queueEnv(); }
  setMist(x) { this.mist = x; this.U.uMist.value = x; this.applyLighting(); }
  sunState() {
    const h = this.time, az = Math.PI * (h - 6) / 12;
    const elev = Math.sin(Math.PI * (h - 6) / 12) * 72 * Math.PI / 180;
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), 0.55 * Math.cos(elev) * Math.sin(az) + 0.25).normalize();
    return { dir, s: Math.max(0, Math.sin(elev)) };
  }
  applyLighting() {
    const v = this.v, w = this.weather, rain = w.rain ? 1 : 0;
    const { dir, s } = this.sunState();
    const day = smooth(0.0, 0.3, s);
    const warm = new THREE.Color(0xffa65c), noon = new THREE.Color(0xfff2dc);
    const sunCol = warm.clone().lerp(noon, smooth(0.08, 0.5, s));
    this.U.uSunDir.value.copy(dir); this.U.uSunCol.value.copy(sunCol);
    this.U.uDusk.value = this.time > 14 ? 1 - smooth(0.02, 0.3, s) : 0;
    for (const sk of [this.sky, this.envSky]) {
      const u = sk.material.uniforms;
      u.sunPosition.value.copy(dir).multiplyScalar(400);
      u.turbidity.value = 6 + rain * 10 + this.mist * 4; u.rayleigh.value = 1.6 + (1 - s) * 1.6 - rain;
      u.mieCoefficient.value = 0.005 + rain * 0.012; u.mieDirectionalG.value = 0.8;
    }
    v.sunDir = dir.clone();
    v.sun.color.copy(sunCol);
    v.sun.intensity = 3.0 * day * (1 - 0.7 * rain);
    v.hemi.color.set(rain ? 0xaab4bc : 0xbcd2ea); v.hemi.groundColor.set(0x5d5238);
    v.hemi.intensity = (0.22 + 0.3 * day) * (rain ? 1.4 : 1);
    v.scene.environmentIntensity = (0.16 + 0.14 * day) * (rain ? 0.8 : 1);
    v.renderer.toneMappingExposure = (0.5 + 0.35 * (1 - day)) * (rain ? 1.45 : 1);
    this.U.uBright.value = 1.55 * (0.4 + 0.6 * day);
    const fogC = new THREE.Color(0xcdb9a6).lerp(new THREE.Color(0xbfcdd3), smooth(0.1, 0.55, s));
    if (rain) fogC.lerp(new THREE.Color(0x9aa4a8), 0.75);
    fogC.multiplyScalar(0.45 + 0.55 * day);
    this.fog.color.copy(fogC); this.U.uFogCol.value.copy(fogC);
    const haze = new THREE.Color(0xc9bcae).lerp(new THREE.Color(0xa9c3cf), smooth(0.1, 0.5, s));
    if (rain) haze.lerp(new THREE.Color(0x9aa4a8), 0.7);
    this.U.uHaze.value.copy(haze.multiplyScalar(0.62 + 0.38 * day));
    this.fog.density = (0.0009 + this.mist * 0.0042) * (1 + rain * 0.9);
    v.fitSun?.();
    this.sound.set({ dusk: this.U.uDusk.value });
  }
  queueEnv() {
    clearTimeout(this.envT);
    this.envT = setTimeout(() => {
      const old = this.envMap;
      this.envMap = this.pmrem.fromScene(this.envScene, 0.03).texture;
      if (this.root.visible) this.v.scene.environment = this.envMap;
      old?.dispose();
    }, 120);
  }
  setWeather(w) {
    const wasRain = this.weather.rain;
    Object.assign(this.weather, w);
    if (wasRain && !this.weather.rain) this.rainbowT = 150;
    const r = this.weather.rain;
    this.wetTarget = r ? 1 : 0;
    this.U.uCover.value = r ? 0.9 : 0.38 + Math.min(0.15, (this.weather.wind || 0) / 300);
    this.U.uDark.value = r ? 1 : 0;
    this.U.uWind.value = 0.35 + Math.min(1.7, (this.weather.wind || 0) / 28) + (r ? 0.3 : 0);
    this.v.memberMat.roughness = r ? 0.22 : 0.45;
    this.sound.set({ rain: r ? 1 : 0, wind: Math.min(1, this.U.uWind.value / 1.6) });
    if (this.root.visible) { this.makeRain(); this.applyLighting(); this.queueEnv(); }
  }

  // ---------- activation and quality ----------
  setActive(on) {
    const v = this.v;
    this.root.visible = on;
    if (on) {
      v.scene.fog = this.fog;
      this.applyLighting();
      if (!this.envMap) { this.envMap = this.pmrem.fromScene(this.envScene, 0.03).texture; }
      v.scene.environment = this.envMap;
      this.applyLevel();
      this.watch.reset();
      this.makeRain();
    } else {
      v.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); v.resize();
      if (this.sound.on) this.sound.stop();
    }
  }
  setChoice(c) {
    this.choice = c; storeLevel(c);
    this.setLevel(c === 'auto' ? detectLevel(this.v.renderer) : c);
  }
  setLevel(lv) { if (lv === this.level) return; this.level = lv; this.applyLevel(); this.key = null; if (this.terrain) this.build(this.terrain); this.watch.reset(); }
  applyLevel() {
    const L = LEVELS[this.level], v = this.v;
    v.renderer.setPixelRatio(Math.min(window.devicePixelRatio, L.pr)); v.resize();
    if (v.sun.shadow.mapSize.x !== L.shadow) { v.sun.shadow.mapSize.set(L.shadow, L.shadow); v.sun.shadow.map?.dispose(); v.sun.shadow.map = null; }
  }

  // ---------- the landscape ----------
  setKeepOut(box) {
    const k = [box.min.x, box.min.z, box.max.x, box.max.z].map(x => Math.round(x / 1.5)).join(',');
    if (k === this.koKey) return;
    const first = !this.koKey;
    this.koKey = k; this.keepOut = { x0: box.min.x, z0: box.min.z, x1: box.max.x, z1: box.max.z };
    clearTimeout(this.koT);
    if (first) { this.key = null; if (this.terrain) this.build(this.terrain); }
    else this.koT = setTimeout(() => { this.key = null; if (this.terrain && this.root.visible) this.build(this.terrain); }, 700);
  }
  inKeep(x, z, m) { const k = this.keepOut; return k && x > k.x0 - m && x < k.x1 + m && z > k.z0 - m && z < k.z1 + m; }
  build(t) {
    this.terrain = t;
    const key = JSON.stringify(t) + this.level + this.koKey;
    if (key === this.key) return;
    this.key = key;
    for (const g of [this.far, this.veg]) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); g.clear(); }
    const L = LEVELS[this.level];
    const R = rng(1234 + Math.round((t.slope || 0) * 10));
    this.wl = t.jhiri ? normalWaterLevel(t) : -999;
    this.ground = (x, z) => terrainHeight(t, x, z);
    this.isWet = (x, z) => t.jhiri && this.ground(x, z) < this.wl + 0.25;
    this.buildHills(t);
    if (t.jhiri) this.buildStones(t, L, R);
    this.buildGrass(L, R);
    this.buildGroves(t, L, R);
    this.buildBananas(L, R); this.buildFerns(L, R); this.buildKash(t, L, R);
    this.buildTrees(L, R);
    this.buildHouses(t, L, R); this.buildPalms(L, R); this.buildCloudBanks(t, L, R);
    if (!this.rainbow) { this.rainbow = this.makeRainbow(); this.root.add(this.rainbow); }
    if (!this.birds) this.buildBirds();
    this.buildFireflies(t, L, R);
  }
  // a random spot on the site that is dry, outside the design, between r0 and r1 from the centre
  spot(R, r0, r1, margin, tries = 30) {
    for (let i = 0; i < tries; i++) {
      const a = R() * Math.PI * 2, r = r0 + Math.sqrt(R()) * (r1 - r0);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) > 124 || Math.abs(z) > 124) continue;
      if (this.inKeep(x, z, margin) || this.isWet(x, z)) continue;
      return [x, this.ground(x, z), z];
    }
    return null;
  }
  hillHeight(t, x, z) {
    const r0 = 120, r = Math.hypot(x, z), a = Math.atan2(z, x);
    const edge = terrainHeight(t, Math.cos(a) * r0, Math.sin(a) * r0) - 0.4;
    const valley = t.jhiri ? 1 - 0.65 * Math.exp(-Math.pow((z - (t.jhiriZ || 0)) / 80, 2)) : 1;
    const ridge = 18 + 120 * smooth(150, 430, r) * fbm(x * 0.0055 + 3, z * 0.0055, 5) * valley + 28 * fbm(x * 0.02, z * 0.02, 3) * smooth(130, 240, r) * valley;
    return edge + (ridge - edge + edge * 0.2) * smooth(r0, r0 + 50, r);
  }
  buildHills(t) {
    const N = 240, M = 44, r0 = 120, r1 = 560;
    const pos = [], col = [], idx = [];
    const c = new THREE.Color();
    for (let j = 0; j <= M; j++) {
      const r = r0 + (r1 - r0) * Math.pow(j / M, 1.7);
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        const edge = terrainHeight(t, Math.cos(a) * r0, Math.sin(a) * r0) - 0.4;
        const valley = t.jhiri ? 1 - 0.65 * Math.exp(-Math.pow((z - (t.jhiriZ || 0)) / 80, 2)) : 1;
        const ridge = 18 + 120 * smooth(150, 430, r) * fbm(x * 0.0055 + 3, z * 0.0055, 5) * valley + 28 * fbm(x * 0.02, z * 0.02, 3) * smooth(130, 240, r) * valley;
        const crowns = 2.4 * vn(x * 0.25, z * 0.25);
        const y = edge + (ridge + crowns - edge + edge * 0.2) * smooth(r0, r0 + 50, r);
        pos.push(x, y, z);
        const f = fbm(x * 0.03 + 9, z * 0.03, 4), jhum = smooth(0.66, 0.74, fbm(x * 0.012 + 40, z * 0.012, 3)) * smooth(150, 260, r);
        c.setRGB(0.09 + 0.08 * f, 0.22 + 0.14 * f, 0.05 + 0.04 * f).lerp(new THREE.Color(0.48, 0.44, 0.22), jhum * 0.8);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
    const U = this.U, wl = this.wl > -900 ? this.wl : 0;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uMist: U.uMist, uFogCol: U.uFogCol, uTime: U.uTime, uWl: { value: wl }, uHaze: U.uHaze });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uMist, uTime, uWl; uniform vec3 uFogCol, uHaze;\n' + NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ float k = fbm(vWp.xz * 0.12); float k2 = vnoise(vWp.xz * 0.6); diffuseColor.rgb *= 0.62 + 0.55 * k + 0.18 * k2; }')
        .replace('#include <fog_fragment>', `#include <fog_fragment>
        { float d = length(vWp - cameraPosition);
          float air = 1.0 - exp(-d * (0.0016 + uMist * 0.0016));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, clamp(air, 0.0, 0.82));
          d = length(vWp.xz); float drift = fbm(vWp.xz * 0.01 + vec2(uTime * 0.003, 0.0));
          float valley = 1.0 - smoothstep(uWl + 2.0, uWl + 10.0 + 22.0 * drift, vWp.y);
          float a = uMist * valley * smoothstep(150.0, 260.0, d) * smoothstep(0.35, 0.75, drift);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogCol * 1.15, clamp(a, 0.0, 0.7)); }`);
    };
    m.customProgramCacheKey = () => 'bf-hills';
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = false;
    this.far.add(mesh);
  }
  buildMist(L) {
    const U = this.U;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: U.uTime, uMist: U.uMist, uCol: U.uFogCol },
      vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uMist; uniform vec3 uCol; varying vec3 vWp; ${NOISE}
        void main(){ float d = length(vWp.xz); float n = fbm(vWp.xz * 0.008 + vec2(uTime * 0.004, 0.0));
          float a = smoothstep(0.38, 0.75, n) * smoothstep(70.0, 220.0, d) * (1.0 - smoothstep(420.0, 560.0, d)) * (0.15 + 0.85 * uMist);
          gl_FragColor = vec4(uCol * 1.08, a * 0.85);
          #include <colorspace_fragment>
        }`
    });
    const hs = [this.wl > -900 ? this.wl + 6 : 6, 22, 40].slice(0, L.mist);
    for (const h of hs) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), mat); p.rotation.x = -Math.PI / 2; p.position.y = h; p.renderOrder = 2; this.far.add(p); }
  }
  buildStones(t, L, R) {
    const b = new Builder(); const base = new THREE.IcosahedronGeometry(1, 1);
    const p = base.attributes.position;
    const zJ = t.jhiriZ || 0, w = (t.jhiriWidth || 3);
    for (let i = 0; i < L.stones; i++) {
      const x = (R() - 0.5) * 220, z = zJ + (R() - 0.5) * w * (R() < 0.7 ? 1.6 : 3.2);
      if (this.inKeep(x, z, 0.5)) continue;
      const s = 0.25 + Math.pow(R(), 2.2) * 1.9;
      const g = base.clone(); const q = g.attributes.position;
      for (let k = 0; k < q.count; k++) { const f = 0.8 + 0.35 * vn(q.getX(k) * 1.6 + i, q.getZ(k) * 1.6 + q.getY(k)); q.setXYZ(k, q.getX(k) * f, q.getY(k) * f * 0.85, q.getZ(k) * f); }
      g.computeVertexNormals();
      const cols = [], nn = g.attributes.normal, mossy = R() * 0.8;
      for (let k = 0; k < q.count; k++) { const up = Math.max(0, nn.getY(k)); const mo = Math.min(1, Math.max(0, (up - 0.45) * 2.2)) * mossy; cols.push(1 - mo * 0.55, 1 - mo * 0.2, 1 - mo * 0.7); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, this.ground(x, z) + s * 0.25, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 0.4, R() * 6.28, R() * 0.4)), new THREE.Vector3(s * (1 + R() * 0.6), s, s));
      const tone = 0.34 + R() * 0.18;
      b.add(g, m, { color: new THREE.Color(tone * 1.05, tone * 0.92, tone * 0.76) });
    }
    void p;
    const mesh = new THREE.Mesh(b.build(), this.windMat('stone', { roughness: 0.8 }));
    mesh.castShadow = this.level !== 'low'; mesh.receiveShadow = true;
    this.veg.add(mesh);
  }
  buildGrass(L, R) {
    const seg = 4, pos = [], nor = [], col = [], sw = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const h = i / seg, w = 0.02 * Math.pow(1 - h, 0.8) + 0.0015, bend = h * h * 0.16;
      pos.push(-w, h, bend, w, h, bend); nor.push(0, 1, 0.25, 0, 1, 0.25);
      const c = 0.45 + 0.55 * h; col.push(c, c, c, c, c, c); sw.push(h * h, h * h);
      if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(sw, 1));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(new Array(sw.length).fill(0), 1));
    g.setIndex(idx);
    const mat = this.windMat('grass', { side: THREE.DoubleSide, roughness: 0.9 });
    const mesh = new THREE.InstancedMesh(g, mat, L.grass);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const greens = [0x4f7a24, 0x5d8a2a, 0x6b9431, 0x48701f, 0x7b8f34], dry = new THREE.Color(0xa59a52);
    let n = 0;
    for (let i = 0; i < L.grass * 2.2 && n < L.grass; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * L.grassR;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.isWet(x, z) || this.inKeep(x, z, -0.6)) continue;
      const patch = fbm(x * 0.07 + 5, z * 0.07, 3);
      if (patch < 0.36 && R() < 0.65) continue;
      const y = this.ground(x, z);
      const hgt = (0.22 + 0.55 * patch + R() * 0.25) * (r > L.grassR * 0.8 ? 0.9 : 1);
      e.set((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5); q.setFromEuler(e);
      s.set(0.7 + R() * 0.7, hgt, 1); p.set(x, y - 0.02, z);
      m.compose(p, q, s); mesh.setMatrixAt(n, m);
      c.set(greens[(R() * greens.length) | 0]).lerp(dry, smooth(0.55, 0.75, fbm(x * 0.03, z * 0.03 + 9, 3)) * 0.7);
      mesh.setColorAt(n, c); n++;
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.receiveShadow = this.level !== 'low'; mesh.frustumCulled = false;
    this.veg.add(mesh);
  }
  buildGroves(t, L, R) {
    const stem = new Builder(), leaf = new Builder();
    const cardG = new THREE.PlaneGeometry(1.7, 1.1); cardG.translate(0.85, 0, 0);
    const zJ = t.jhiriZ || 0, wJ = t.jhiriWidth || 3;
    for (let gi = 0; gi < L.groves; gi++) {
      let s = null;
      if (t.jhiri && gi % 3 !== 2) { for (let k = 0; k < 30 && !s; k++) { const x = (R() - 0.5) * 140, side = R() < 0.5 ? -1 : 1, z = zJ + side * (wJ * 0.9 + 2 + R() * 14); if (!this.inKeep(x, z, 4) && !this.isWet(x, z) && Math.abs(x) > 6) s = [x, this.ground(x, z), z]; } }
      if (!s) s = this.spot(R, 16, 85, 4);
      if (!s) continue;
      const [cx, , cz] = s;
      const n = Math.round(L.culms * (0.6 + R() * 0.6));
      for (let ci = 0; ci < n; ci++) {
        const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 1.5;
        const bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d, by = this.ground(bx, bz) - 0.1;
        const H = 8 + R() * 8, r = 0.04 + R() * 0.035, lean = 0.05 + (d / 1.5) * 0.22 + R() * 0.06, bendK = 0.08 + R() * 0.14;
        const yaw = -a + (R() - 0.5) * 0.4;
        const g = new THREE.CylinderGeometry(r * 0.55, r, H, 6, 10, true); g.translate(0, H / 2, 0);
        const q = g.attributes.position;
        for (let k = 0; k < q.count; k++) { const yy = q.getY(k) / H; q.setX(k, q.getX(k) + yy * yy * H * bendK); }
        g.computeVertexNormals();
        const M = new THREE.Matrix4().makeTranslation(bx, by, bz).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationZ(-lean));
        const age = R();
        const cc = new THREE.Color(0x58782a).lerp(new THREE.Color(0x9a9446), age * 0.7);
        const phase = R() * 6.28;
        stem.add(g, M, { color: cc, sway: v => Math.pow(v.y / H, 2) * H * 0.2, phase });
        const nl = Math.round(L.leavesPerCulm * 1.6);
        for (let li = 0; li < nl; li++) {
          const yy = H * (0.42 + 0.58 * R()), lp = new THREE.Vector3((yy / H) ** 2 * H * bendK, yy, 0).applyMatrix4(M);
          const lm = new THREE.Matrix4().makeTranslation(lp.x, lp.y, lp.z)
            .multiply(new THREE.Matrix4().makeRotationY(R() * 6.28)).multiply(new THREE.Matrix4().makeRotationZ(-0.25 - R() * 0.7)).multiply(new THREE.Matrix4().makeRotationX((R() - 0.5) * 1.2));
          const lc = new THREE.Color().setHSL(0.22 + R() * 0.05, 0.35 + R() * 0.2, 0.75 + R() * 0.25);
          const swy = (yy / H) ** 2 * H * 0.2 + 0.3;
          leaf.add(cardG, lm, { color: lc, sway: () => swy, phase: phase + R() * 0.6, normal: () => new THREE.Vector3(0, 1, 0) });
        }
      }
    }
    const sm = new THREE.Mesh(stem.build(), this.windMat('culm', { roughness: 0.5 })); sm.castShadow = true; sm.receiveShadow = true;
    const lm = new THREE.Mesh(leaf.build(), this.windMat('bleaf', { map: this.tex.bamboo, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }));
    lm.castShadow = this.level !== 'low'; lm.receiveShadow = true;
    this.veg.add(sm, lm);
  }
  // a long leaf curving up and out, drooping at the tip
  leafGeo(len, width, upAngle, droop, segs = 10) {
    const g = new THREE.PlaneGeometry(width, len, 2, segs); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), s = p.getY(i) + len / 2;
      const X = Math.sin(upAngle) * s, Y = Math.cos(upAngle) * s - droop * s * s - Math.abs(x) * 0.25;
      p.setXYZ(i, X, Y, x);
    }
    g.computeVertexNormals(); return g;
  }
  buildBananas(L, R) {
    const stem = new Builder(), leaf = new Builder();
    for (let i = 0; i < L.bananas; i++) {
      const s = this.spot(R, 9, 55, 2.5); if (!s) continue;
      const clump = 1 + Math.floor(R() * 3);
      for (let k = 0; k < clump; k++) {
        const x = s[0] + (R() - 0.5) * 2.2, z = s[2] + (R() - 0.5) * 2.2, y = this.ground(x, z);
        const h = 1.6 + R() * 1.8, ph = R() * 6.28;
        const g = new THREE.CylinderGeometry(0.09, 0.15, h, 8, 3, true); g.translate(0, h / 2, 0);
        stem.add(g, new THREE.Matrix4().makeTranslation(x, y, z), { color: new THREE.Color(0x6b7d3c).lerp(new THREE.Color(0x7a6a3a), R() * 0.5), sway: v => (v.y / h) * 0.15, phase: ph });
        const nl = 6 + Math.floor(R() * 4);
        for (let j = 0; j < nl; j++) {
          const len = 1.5 + R() * 1.1, up = 0.35 + R() * 0.9;
          const lg = this.leafGeo(len, 0.62, up, 0.12 + R() * 0.18);
          const m = new THREE.Matrix4().makeTranslation(x, y + h * 0.96, z).multiply(new THREE.Matrix4().makeRotationY(j / nl * 6.28 + R() * 0.5));
          const tone = new THREE.Color().setHSL(0.22 + R() * 0.03, 0.3, 0.8 + R() * 0.2);
          if (R() < 0.18) tone.setRGB(0.75, 0.62, 0.38);
          leaf.add(lg, m, { color: tone, sway: v => 0.15 + Math.hypot(v.x, v.z) * 0.35, phase: ph + R() });
        }
      }
    }
    const a = new THREE.Mesh(stem.build(), this.windMat('banana-stem', { roughness: 0.7 })); a.castShadow = true;
    const b = new THREE.Mesh(leaf.build(), this.windMat('banana', { map: this.tex.banana, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 })); b.castShadow = this.level !== 'low'; b.receiveShadow = true;
    this.veg.add(a, b);
  }
  buildFerns(L, R) {
    const leaf = new Builder(), trunk = new Builder();
    for (let i = 0; i < L.ferns; i++) {
      const s = this.spot(R, 5, 60, 1.5); if (!s) continue;
      const tree = R() < 0.18, th = tree ? 1.2 + R() * 2.2 : 0;
      if (tree) { const g = new THREE.CylinderGeometry(0.1, 0.14, th, 7, 2, true); g.translate(0, th / 2, 0); trunk.add(g, new THREE.Matrix4().makeTranslation(s[0], s[1], s[2]), { color: new THREE.Color(0x4a3b2a) }); }
      const n = 8 + Math.floor(R() * 6), sc = tree ? 1.6 : 0.6 + R() * 0.6, ph = R() * 6.28;
      for (let j = 0; j < n; j++) {
        const lg = this.leafGeo(sc * (0.9 + R() * 0.4), sc * 0.42, 0.7 + R() * 0.7, 0.35 / sc, 8);
        const m = new THREE.Matrix4().makeTranslation(s[0], s[1] + th, s[2]).multiply(new THREE.Matrix4().makeRotationY(j / n * 6.28 + R() * 0.4));
        leaf.add(lg, m, { color: new THREE.Color().setHSL(0.24 + R() * 0.04, 0.35, 0.8 + R() * 0.2), sway: v => Math.hypot(v.x, v.z) * 0.3, phase: ph });
      }
    }
    if (trunk.v) { const tm = new THREE.Mesh(trunk.build(), this.windMat('fern-trunk', { roughness: 0.95 })); tm.castShadow = true; this.veg.add(tm); }
    const fm = new THREE.Mesh(leaf.build(), this.windMat('fern', { map: this.tex.fern, alphaTest: 0.45, side: THREE.DoubleSide })); fm.receiveShadow = true; fm.castShadow = this.level === 'high';
    this.veg.add(fm);
  }
  buildKash(t, L, R) {
    const b = new Builder(); const card = new THREE.PlaneGeometry(0.38, 2.2); card.translate(0, 1.1, 0);
    const zJ = t.jhiriZ || 0, wJ = t.jhiriWidth || 3;
    for (let i = 0; i < L.kash; i++) {
      let x, z;
      if (t.jhiri) { x = (R() - 0.5) * 180; z = zJ + (R() < 0.5 ? -1 : 1) * (wJ * 0.55 + R() * 5); }
      else { const s = this.spot(R, 12, 70, 2); if (!s) continue; [x, , z] = s; }
      if (this.inKeep(x, z, 1.5) || this.isWet(x, z) || Math.abs(x) > 124) continue;
      const y = this.ground(x, z), n = 6 + Math.floor(R() * 8), ph = R() * 6.28, hs = 0.7 + R() * 0.6;
      for (let j = 0; j < n; j++) {
        const m = new THREE.Matrix4().makeTranslation(x + (R() - 0.5) * 0.5, y, z + (R() - 0.5) * 0.5)
          .multiply(new THREE.Matrix4().makeRotationY(R() * 6.28)).multiply(new THREE.Matrix4().makeRotationZ((R() - 0.5) * 0.5)).multiply(new THREE.Matrix4().makeScale(1, hs * (0.8 + R() * 0.4), 1));
        b.add(card, m, { color: new THREE.Color(1, 1, 1), sway: v => (v.y / 2.2) ** 2 * 0.8, phase: ph + R() * 0.5, normal: () => new THREE.Vector3(0, 1, 0) });
      }
    }
    if (!b.v) return;
    const mesh = new THREE.Mesh(b.build(), this.windMat('kash', { map: this.tex.kash, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
    mesh.receiveShadow = true; this.veg.add(mesh);
  }
  buildTrees(L, R) {
    const trunks = new Builder(), crowns = new Builder();
    const card = new THREE.PlaneGeometry(2.8, 2.8);
    for (let i = 0; i < L.trees; i++) {
      const far = i > L.trees * 0.35;
      let s = null;
      for (let k = 0; k < 12 && !s; k++) { const c = this.spot(R, far ? 50 : 22, 124, 5); if (c && fbm(c[0] * 0.018 + 4, c[2] * 0.018, 3) + smooth(40, 120, Math.hypot(c[0], c[2])) * 0.25 > 0.5) s = c; }
      if (!s) continue;
      const [x, y, z] = s;
      const emergent = R() < 0.14, h = emergent ? 14 + R() * 8 : 6 + R() * 6, cr = emergent ? 4.5 + R() * 2.5 : 2.8 + R() * 2, ph = R() * 6.28;
      const tg = new THREE.CylinderGeometry(0.12 + h * 0.01, 0.22 + h * 0.022, h, 6, 2, true); tg.translate(0, h / 2, 0);
      trunks.add(tg, new THREE.Matrix4().makeTranslation(x, y - 0.2, z), { color: new THREE.Color(0x5a4a38).lerp(new THREE.Color(0x8a8070), R() * 0.4) });
      const top = new THREE.Vector3(x, y + h - cr * 0.35, z);
      const n = Math.round(L.cards * (emergent ? 1.4 : 1) * (far ? 0.7 : 1));
      const hue = 0.2 + R() * 0.08, sat = 0.3 + R() * 0.2;
      for (let j = 0; j < n; j++) {
        const u = R() * 2 - 1, th = R() * 6.28, rr = Math.cbrt(R()) * cr;
        const off = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(th) * rr, u * rr * 0.75, Math.sqrt(1 - u * u) * Math.sin(th) * rr);
        const p = top.clone().add(off);
        const m = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28))).multiply(new THREE.Matrix4().makeScale(cr * 0.5, cr * 0.5, 1));
        const lc = new THREE.Color().setHSL(hue + (R() - 0.5) * 0.04, sat, 0.45 + R() * 0.3 + off.y / cr * 0.15);
        crowns.add(card, m, { color: lc, sway: () => 0.12 + h * 0.012, phase: ph, normal: v => v.clone().sub(top).normalize().add(new THREE.Vector3(0, 0.5, 0)).normalize() });
      }
    }
    const tm = new THREE.Mesh(trunks.build(), this.windMat('trunk', { roughness: 0.95 })); tm.castShadow = true;
    const cm = new THREE.Mesh(crowns.build(), this.windMat('crown', { map: this.tex.canopy, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
    cm.castShadow = this.level !== 'low'; cm.receiveShadow = this.level === 'high';
    this.veg.add(tm, cm);
  }

  // Marma / Tripura style stilt houses (machang ghor): woven bera walls, tin or thatch, veranda and ladder.
  buildHouses(t, L, R) {
    const n = this.level === 'high' ? 4 : this.level === 'medium' ? 3 : 2;
    const posts = new Builder(), walls = new Builder(), tin = new Builder(), thatch = new Builder();
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const culm = new THREE.Color(0xb19a63);
    let placed = 0, anchor = null; const homes = [];
    for (let i = 0; i < 80 && placed < n; i++) {
      const s = anchor ? [anchor[0] + (R() - 0.5) * 30, 0, anchor[2] + (R() - 0.5) * 30] : this.spot(R, 34, 70, 8);
      if (!s) continue;
      const x = s[0], z = s[2];
      if (Math.abs(x) > 115 || Math.abs(z) > 115 || this.inKeep(x, z, 8) || this.isWet(x, z) || homes.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 10)) continue;
      homes.push([x, z]);
      if (!anchor) anchor = [x, 0, z];
      const W = 5 + R() * 2.5, D = 3.6 + R() * 1.2, Hs = 1.6 + R() * 0.6, Hw = 2.2, yaw = R() * 6.28;
      const gy = Math.min(...[[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].map(([a, b]) => this.ground(x + a, z + b)));
      const base = new THREE.Matrix4().makeTranslation(x, gy, z).multiply(new THREE.Matrix4().makeRotationY(yaw));
      const at = (px, py, pz, extra) => { const m = base.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz)); return extra ? m.multiply(extra) : m; };
      const deckD = 1.8, floor = Hs + 0.5;
      // stilts on the slope: each post runs down to the real ground
      for (const px of [-W / 2, -W / 6, W / 6, W / 2]) for (const pz of [-D / 2, D / 2, D / 2 + deckD]) {
        const wpos = new THREE.Vector3(px, 0, pz).applyMatrix4(base); const gh = this.ground(wpos.x, wpos.z) - gy;
        const len = floor - gh + 0.1; const c = new THREE.CylinderGeometry(0.06, 0.07, len, 6); c.translate(0, len / 2, 0);
        posts.add(c, at(px, gh - 0.05, pz), { color: culm });
      }
      // floor and veranda deck
      posts.add(box(W + 0.3, 0.12, D + deckD + 0.2), at(0, floor, deckD / 2), { color: new THREE.Color(0xa58c58) });
      // braces
      for (const px of [-W / 2, W / 2]) { const c = new THREE.CylinderGeometry(0.035, 0.035, Math.hypot(D, floor), 5); posts.add(c, at(px, floor / 2, 0, new THREE.Matrix4().makeRotationX(Math.atan2(D, floor))), { color: culm }); }
      // room walls of woven mat
      walls.add(box(W, Hw, D), at(0, floor + Hw / 2 + 0.06, 0), { color: new THREE.Color(1, 1, 1) });
      // veranda rail
      for (const [rx, rz, rw, rd] of [[0, D / 2 + deckD, W, 0.05], [-W / 2, D / 2 + deckD / 2, 0.05, deckD], [W / 2, D / 2 + deckD / 2, 0.05, deckD]]) posts.add(box(rw, 0.05, rd), at(rx, floor + 0.85, rz), { color: culm });
      for (let k = 0; k <= 6; k++) { const c = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5); c.translate(0, 0.45, 0); posts.add(c, at(-W / 2 + k * W / 6, floor, D / 2 + deckD), { color: culm }); }
      // ladder
      const lad = new THREE.Matrix4().makeRotationX(-0.45);
      for (const lx of [-0.3, 0.3]) { const c = new THREE.CylinderGeometry(0.035, 0.035, floor * 1.15, 5); c.translate(0, floor * 0.575, 0); posts.add(c, at(W * 0.25 + lx, 0, D / 2 + deckD + 0.05, lad), { color: culm }); }
      for (let k = 1; k < 6; k++) { const c = new THREE.CylinderGeometry(0.025, 0.025, 0.66, 5); c.rotateZ(Math.PI / 2); c.translate(0, k * floor * 0.19, 0); posts.add(c, at(W * 0.25, 0, D / 2 + deckD + 0.05, lad), { color: culm }); }
      // gable roof over room and veranda
      const useTin = R() < 0.6, roof = useTin ? tin : thatch, rl = W + 0.8, span = (D + deckD) / 2 + 0.5, pitch = useTin ? 0.32 : 0.6;
      const slopeLen = span / Math.cos(pitch), ridgeY = floor + Hw + span * Math.tan(pitch) + 0.1;
      for (const sd of [-1, 1]) {
        const pg = new THREE.PlaneGeometry(rl, slopeLen); pg.rotateX(-Math.PI / 2);
        const m = at(0, ridgeY - Math.sin(pitch) * slopeLen / 2, deckD / 2 + sd * Math.cos(pitch) * slopeLen / 2, new THREE.Matrix4().makeRotationX(sd * pitch));
        const tone = useTin ? 0.9 + R() * 0.1 : 1;
        roof.add(pg, m, { color: new THREE.Color(tone, tone, tone) });
        if (sd < 0) { const p2 = pg.clone(); p2.rotateX(Math.PI); roof.add(p2, m, { color: new THREE.Color(tone * 0.8, tone * 0.8, tone * 0.8) }); } else { const p2 = pg.clone(); p2.rotateX(Math.PI); roof.add(p2, m, { color: new THREE.Color(tone * 0.8, tone * 0.8, tone * 0.8) }); }
      }
      placed++;
    }
    if (!placed) return;
    this.tex.mat.repeat.set(2, 1); this.tex.tin.repeat.set(3, 1); this.tex.thatch.repeat.set(3, 2);
    const mk = (b, key, opts) => { if (!b.v) return; const m = new THREE.Mesh(b.build(), this.windMat(key, opts)); m.castShadow = true; m.receiveShadow = true; this.veg.add(m); };
    mk(posts, 'house-posts', { roughness: 0.7 });
    mk(walls, 'house-walls', { map: this.tex.mat, roughness: 0.9 });
    mk(tin, 'house-tin', { map: this.tex.tin, roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide });
    mk(thatch, 'house-thatch', { map: this.tex.thatch, roughness: 1, side: THREE.DoubleSide });
    this.houseAt = anchor;
  }
  // Areca (betel-nut) palms: tall thin trunks with a small crown, around homesteads and slopes.
  buildPalms(L, R) {
    const trunk = new Builder(), crown = new Builder();
    const n = Math.round(L.bananas * 0.9);
    for (let i = 0; i < n; i++) {
      const s = this.houseAt && i < n * 0.6 ? [this.houseAt[0] + (R() - 0.5) * 30, 0, this.houseAt[2] + (R() - 0.5) * 30] : this.spot(R, 25, 100, 5);
      if (!s) continue; const [x, , z] = s;
      if (this.inKeep(x, z, 4) || this.isWet(x, z) || Math.abs(x) > 120 || Math.abs(z) > 120) continue;
      const y = this.ground(x, z), h = 9 + R() * 7, ph = R() * 6.28, lean = (R() - 0.5) * 0.12;
      const c = new THREE.CylinderGeometry(0.08, 0.11, h, 6, 4, true); c.translate(0, h / 2, 0);
      const M = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(lean));
      trunk.add(c, M, { color: new THREE.Color(0x8d8a7a), sway: v => (v.y / h) ** 2 * 1.2, phase: ph });
      const top = new THREE.Vector3(0, h, 0).applyMatrix4(M);
      for (let j = 0; j < 9; j++) {
        const lg = this.leafGeo(2.2 + R() * 0.6, 0.7, 0.9 + R() * 0.6, 0.18, 8);
        crown.add(lg, new THREE.Matrix4().makeTranslation(top.x, top.y, top.z).multiply(new THREE.Matrix4().makeRotationY(j / 9 * 6.28 + R() * 0.3)),
          { color: new THREE.Color().setHSL(0.25, 0.4, 0.75 + R() * 0.2), sway: v => 1.2 + Math.hypot(v.x, v.z) * 0.3, phase: ph });
      }
    }
    if (!trunk.v) return;
    const a = new THREE.Mesh(trunk.build(), this.windMat('palm', { roughness: 0.8 })); a.castShadow = true;
    const b = new THREE.Mesh(crown.build(), this.windMat('palm-crown', { map: this.tex.fern, alphaTest: 0.45, side: THREE.DoubleSide })); b.castShadow = this.level !== 'low';
    this.veg.add(a, b);
  }
  // Soft white clouds resting in the far valleys, like the hills after rain.
  buildCloudBanks(t, L, R) {
    const n = this.level === 'high' ? 40 : this.level === 'medium' ? 24 : 12;
    const mat = new THREE.SpriteMaterial({ map: this.tex.puff, transparent: true, depthWrite: false, fog: false, color: 0xffffff });
    this.puffMat = mat;
    const wl = this.wl > -900 ? this.wl : 0;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, r = 180 + R() * 280;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const sp = new THREE.Sprite(mat); const s = 28 + R() * 46;
      sp.scale.set(s * 1.9, s * 0.5, 1); sp.position.set(x, this.hillHeight(t, x, z) + 2 + R() * 10, z);
      sp.userData.drift = (R() - 0.5) * 0.6;
      this.far.add(sp);
    }
  }
  makeRainbow() {
    const U = this.U;
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { uSunDir: U.uSunDir, uRainbow: U.uRainbow },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uSunDir; uniform float uRainbow; varying vec3 vDir;
        vec3 spec(float t){ return clamp(vec3(abs(t * 6.0 - 3.0) - 1.0, 2.0 - abs(t * 6.0 - 2.0), 2.0 - abs(t * 6.0 - 4.0)), 0.0, 1.0); }
        void main(){
          vec3 d = normalize(vDir); if (d.y < -0.02) discard;
          float ang = degrees(acos(dot(d, -normalize(uSunDir))));
          float p = (ang - 40.4) / 2.3, s2 = (53.5 - ang) / 3.4;
          vec3 c = vec3(0.0);
          if (p > 0.0 && p < 1.0) c += spec(1.0 - p * 0.95) * sin(p * 3.14159) * 0.42;
          if (s2 > 0.0 && s2 < 1.0) c += spec(1.0 - s2 * 0.95) * sin(s2 * 3.14159) * 0.18;
          float fade = smoothstep(-0.02, 0.12, d.y) * uRainbow;
          gl_FragColor = vec4(c * fade, 1.0);
        }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(560, 64, 32), mat); m.renderOrder = -8; return m;
  }

  // ---------- life ----------
  bird(span, color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.ConeGeometry(span * 0.06, span * 0.42, 5), mat); body.rotation.x = Math.PI / 2; g.add(body);
    const tail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -span * 0.15), new THREE.Vector3(-span * 0.09, 0, -span * 0.32), new THREE.Vector3(span * 0.09, 0, -span * 0.32)]), mat); g.add(tail);
    const wingG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, span * 0.1), new THREE.Vector3(0, 0, -span * 0.09), new THREE.Vector3(span * 0.3, 0, -span * 0.06), new THREE.Vector3(0, 0, span * 0.1), new THREE.Vector3(span * 0.3, 0, -span * 0.06), new THREE.Vector3(span * 0.5, 0, -span * 0.12)]);
    const L = new THREE.Mesh(wingG, mat), Rw = new THREE.Mesh(wingG, mat); Rw.scale.x = -1;
    g.add(L, Rw); g.userData = { L, R: Rw };
    return g;
  }
  buildBirds() {
    this.birds = { kites: [], flock: [], flockT: 8 + Math.random() * 10, flockOn: false };
    for (let i = 0; i < 4; i++) {
      const b = this.bird(1.6, 0x3a2e24);
      b.userData.path = { cx: (Math.random() - 0.5) * 80, cz: (Math.random() - 0.5) * 80, r: 30 + Math.random() * 40, h: 40 + Math.random() * 35, w: (0.12 + Math.random() * 0.08) * (Math.random() < 0.5 ? -1 : 1), a: Math.random() * 6.28 };
      this.birds.kites.push(b); this.dyn.add(b);
    }
    for (let i = 0; i < 12; i++) { const b = this.bird(0.38, 0x1e1a17); b.visible = false; b.userData.off = new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 9); b.userData.ph = Math.random() * 6.28; this.birds.flock.push(b); this.dyn.add(b); }
  }
  updateBirds(dt, t) {
    const B = this.birds; if (!B) return;
    const show = !this.weather.rain && this.U.uDusk.value < 0.85 && LEVELS[this.level].birds;
    for (const k of B.kites) {
      k.visible = show; if (!show) continue;
      const p = k.userData.path; p.a += p.w * dt;
      const pos = new THREE.Vector3(p.cx + Math.cos(p.a) * p.r, p.h + Math.sin(t * 0.3 + p.cx) * 2, p.cz + Math.sin(p.a) * p.r);
      const ahead = new THREE.Vector3(p.cx + Math.cos(p.a + Math.sign(p.w) * 0.1) * p.r, pos.y, p.cz + Math.sin(p.a + Math.sign(p.w) * 0.1) * p.r);
      k.position.copy(pos); k.lookAt(ahead); k.rotateZ(Math.sign(p.w) * 0.35);
      const flap = Math.sin(t * 5 + p.cx) > 0.92 ? Math.sin(t * 22) * 0.5 : 0.08 * Math.sin(t * 1.5 + p.cz);
      k.userData.L.rotation.z = flap; k.userData.R.rotation.z = -flap;
    }
    B.flockT -= dt;
    if (!B.flockOn && B.flockT <= 0 && show) {
      const a = Math.random() * 6.28; B.dir = new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a));
      B.pos = new THREE.Vector3(Math.cos(a) * 140, 18 + Math.random() * 14, Math.sin(a) * 140).add(new THREE.Vector3(-B.dir.z, 0, B.dir.x).multiplyScalar((Math.random() - 0.5) * 60));
      B.flockOn = true; B.life = 280 / 12;
    }
    if (B.flockOn) {
      B.life -= dt; B.pos.addScaledVector(B.dir, 12 * dt);
      for (const b of B.flock) {
        b.visible = show; const o = b.userData.off;
        b.position.copy(B.pos).add(o).add(new THREE.Vector3(Math.sin(t * 2 + b.userData.ph) * 0.8, Math.sin(t * 3 + b.userData.ph) * 0.5, 0));
        b.lookAt(b.position.clone().add(B.dir));
        const fl = Math.sin(t * 9 + b.userData.ph) > -0.2 ? Math.sin(t * 28 + b.userData.ph) * 0.9 : 0.1;
        b.userData.L.rotation.z = fl; b.userData.R.rotation.z = -fl;
      }
      if (B.life <= 0) { B.flockOn = false; B.flockT = 25 + Math.random() * 30; for (const b of B.flock) b.visible = false; }
    }
  }
  buildFireflies(t, L, R) {
    if (this.fireflies) { this.dyn.remove(this.fireflies); this.fireflies.geometry.dispose(); }
    const n = this.level === 'high' ? 120 : this.level === 'medium' ? 70 : 35;
    const pos = [], ph = [];
    for (let i = 0; i < n; i++) {
      const s = t.jhiri && R() < 0.6 ? [(R() - 0.5) * 60, 0, (t.jhiriZ || 0) + (R() - 0.5) * 12] : this.spot(R, 4, 35, 0.5);
      if (!s) continue;
      pos.push(s[0], this.ground(s[0], s[2]) + 0.3 + R() * 1.6, s[2]); ph.push(R() * 100);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
    const U = this.U;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.uTime, uDusk: U.uDusk, map: { value: this.tex.glow } },
      vertexShader: `attribute float aPhase; uniform float uTime; varying float vA; uniform float uDusk;
        void main(){ vec3 p = position + vec3(sin(uTime * 0.4 + aPhase) * 0.6, sin(uTime * 0.7 + aPhase * 1.3) * 0.3, cos(uTime * 0.35 + aPhase) * 0.6);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          vA = uDusk * pow(0.5 + 0.5 * sin(uTime * 2.3 + aPhase * 7.0), 6.0); gl_PointSize = 70.0 / -mv.z; }`,
      fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(c.rgb, c.a * vA); }'
    });
    this.fireflies = new THREE.Points(g, mat); this.fireflies.frustumCulled = false; this.dyn.add(this.fireflies);
  }
  makeRain() {
    if (this.rain) { this.dyn.remove(this.rain); this.rain.geometry.dispose(); this.rain = null; }
    if (!this.weather.rain || !this.root.visible) return;
    const n = LEVELS[this.level].rain, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 70, y = Math.random() * 36, z = (Math.random() - 0.5) * 70; p.set([x, y, z, x, y + 0.6, z], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc4ced4, transparent: true, opacity: 0.32, fog: true }));
    this.rain.frustumCulled = false; this.dyn.add(this.rain);
  }

  update(dt) {
    if (!this.root.visible) return;
    const U = this.U; U.uTime.value += dt;
    const t = U.uTime.value;
    U.uWet.value += (this.wetTarget - U.uWet.value) * Math.min(1, dt * 0.25);
    if (this._tex) { this._tex.ripple.offset.x = t * 0.035; this._tex.ripple.offset.y = Math.sin(t * 0.2) * 0.02; }
    this.updateBirds(dt, t);
    if (this.rainbowT > 0) this.rainbowT -= dt;
    const sunLow = 1 - smooth(0.55, 0.75, this.sunState().s);
    const rbTarget = this.rainbowT > 0 && !this.weather.rain ? Math.min(1, this.rainbowT / 20) * sunLow : 0;
    U.uRainbow.value += (rbTarget - U.uRainbow.value) * Math.min(1, dt * 0.5);
    if (this.puffMat) {
      this.puffMat.color.copy(this.U.uFogCol.value).lerp(new THREE.Color(1, 1, 1), 0.55);
      this.puffMat.opacity = 0.2 + this.mist * 0.55 + (this.weather.rain ? 0.2 : 0);
      for (const o of this.far.children) if (o.isSprite) o.position.x += o.userData.drift * dt;
    }
    if (this.rain) {
      const cam = this.v.camera.position; this.rain.position.set(Math.round(cam.x), cam.y - 14, Math.round(cam.z));
      const a = this.rain.geometry.attributes.position.array, drift = (U.uWind.value - 0.35) * 0.25;
      for (let i = 0; i < a.length; i += 6) { let y = a[i + 1] - 24 * dt; if (y < 0) y += 36; a[i + 1] = y; a[i + 4] = y + 0.6; a[i + 3] = a[i] + drift; }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    this.watch.tick(dt, this.level);
  }

  toggleSound() {
    if (this.sound.on) this.sound.stop();
    else { this.sound.set({ stream: this.terrain?.jhiri ? 1 : 0, rain: this.weather.rain ? 1 : 0, wind: Math.min(1, this.U.uWind.value / 1.6), dusk: this.U.uDusk.value }); this.sound.start(); }
    return this.sound.on;
  }
}
