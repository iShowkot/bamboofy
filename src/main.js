// Bamboofy — app shell: state, tools, panels, analysis loop.
import { Viewer, stressColor } from './render.js';
import { emptyModel, addNode, addMember, removeMember, removeNode, clone, validate, FORMAT } from './model.js';
import { GENERATORS, PRESETS, defaultsFor, runGenerators } from './generators.js';
import { SPECIES, JOINTS, SUPPORTS, SKINS } from './materials.js';
import { analyse, breakIt, effectiveJoint, effectiveSupport } from './analysis.js';
import { defaultScenario } from './loads.js';
import { cutList, billOfMaterials, bomCSV, toCSV, download, kitHTML } from './exports.js';
import { terrainHeight } from './terrain.js';
import { PoleDrawer } from './draw.js';
import { ViewCube } from './viewcube.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Object3D as THREE_Object, BufferGeometry, Line, LineBasicMaterial, Vector3 } from 'three';
import { autoEnhance, enhance } from './ui.js';
import { initSchool } from './school/school.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const STORE = 'bamboofy.design.v1', STORE_SC = 'bamboofy.scenario.v1';

const app = {
  model: null,
  scenario: defaultScenario(),
  tool: 'select',
  sel: null,
  poleStart: null,
  result: null,
  history: [], future: [],
  breakRun: null,
  replayTimer: null
};

const lib = () => ({ ...structuredClone(SPECIES), ...(app.model?.library || {}) });

// ---------- persistence & history ----------
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(app.model)); localStorage.setItem(STORE_SC, JSON.stringify(app.scenario)); } catch {}
}
function snapshot() {
  app.history.push(JSON.stringify(app.model));
  if (app.history.length > 80) app.history.shift();
  app.future = [];
}
function commit({ regen = false, frame = false } = {}) {
  if (regen) runGenerators(app.model);
  clearBreak();
  save();
  analyseSoon();
  if (frame) setTimeout(() => viewer.frame(), 0);
}
function undo() {
  if (!app.history.length) return toast('Nothing to undo');
  app.future.push(JSON.stringify(app.model));
  app.model = JSON.parse(app.history.pop());
  afterLoad();
}
function redo() {
  if (!app.future.length) return;
  app.history.push(JSON.stringify(app.model));
  app.model = JSON.parse(app.future.pop());
  afterLoad();
}

// ---------- analysis loop ----------
let pending = false;
function analyseSoon() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    app.result = analyse(app.model, app.scenario, lib());
    render();
  });
}

function render() {
  const r = app.result;
  if (viewer.deformScale && r?.res?.maxDisp && !app.breakRun) viewer.deformScale = autoDeform(r.res.maxDisp);
  viewer.update(app.model, {
    lib: lib(),
    util: r?.chk,
    disp: r?.res?.disp,
    failed: app.breakRun?.failedShown,
    settleNode: app.scenario.settle.on ? app.scenario.settle.node : null
  });
  renderVerdict();
  renderInspector();
  renderStatus();
}

function autoDeform(maxDisp) {
  const b = viewer.bounds(); const size = b.getSize(new b.min.constructor()).length() || 10;
  return Math.max(1, Math.min(400, (size * 0.04) / Math.max(maxDisp, 1e-5)));
}

// ---------- verdict ----------
function verdictOf(u, mech) {
  if (mech) return { word: 'Collapses', color: 'var(--bad)', sub: 'It cannot stand as drawn — it moves like a mechanism. Add bracing or supports.' };
  if (u === 0) return { word: 'Empty lot', color: 'var(--text-3)', sub: 'Add a generator or draw your first pole.' };
  if (u < 0.5) return { word: 'Stands, calmly', color: '#5c9e5c', sub: 'Lots of reserve. You could push this form much further.' };
  if (u < 0.85) return { word: 'Stands', color: '#8fa04f', sub: 'Working, with healthy reserve.' };
  if (u <= 1) return { word: 'On the edge', color: 'var(--warn)', sub: 'Standing, but close to its limit under these forces.' };
  return { word: 'Fails', color: 'var(--bad)', sub: 'Something gives under these forces. Find it below, then fix it.' };
}

function describe(it) {
  if (!it) return '';
  if (it.kind === 'member') {
    const m = app.model.members.find(x => x.id === it.id);
    return `Pole #${it.id} (${m?.role || 'frame'}, ${lib()[m?.species]?.name || ''}${m?.bundle > 1 ? ` ×${m.bundle}` : ''}) — ${it.mode}`;
  }
  if (it.kind === 'joint') return `Joint @${it.id} — ${it.mode}`;
  return `Plinth @${it.id} — ${it.mode}`;
}

function renderVerdict() {
  const r = app.result; const el = $('#verdict');
  if (!r) return;
  const u = r.chk.maxU || 0;
  const v = verdictOf(u, r.res.mechanism);
  updateEdgeVerdict(u, v.color);
  const totals = r.loads.totals;
  const kN = x => (x / 1000).toFixed(x > 100000 ? 0 : 1);
  const span = (() => { const b = viewer.bounds(); const s = b.getSize(b.min.clone()); return Math.max(s.x, s.z); })();
  const defl = r.res.maxDisp || 0;
  el.innerHTML = `
    <div class="big"><span class="dot" style="background:${v.color}"></span><span class="word">${v.word}</span></div>
    <div class="sub">${v.sub}</div>
    <div class="meter" title="Highest utilisation in the structure"><i style="left:${Math.min(100, u / 1.2 * 100)}%"></i></div>
    <div class="meter-scale"><span>0</span><span>working</span><span>limit</span></div>
    <dl class="kv">
      <dt>Hardest-working part</dt><dd>${u > 9.99 ? '>999' : (u * 100).toFixed(0)}% of capacity</dd>
      <dt>Reserve to first failure</dt><dd>${u > 0 ? (1 / u).toFixed(2) + '×' : '—'}</dd>
      <dt>Largest movement</dt><dd>${(defl * 1000).toFixed(defl < 0.01 ? 1 : 0)} mm${span > 0 && defl > 5e-4 && span / defl < 20000 ? ` (span/${Math.round(span / defl)})` : ''}</dd>
      <dt>Self-weight + skins</dt><dd>${kN(totals.dead + totals.skin)} kN</dd>
      ${totals.live ? `<dt>People</dt><dd>${kN(totals.live)} kN</dd>` : ''}
      ${totals.wind ? `<dt>Wind</dt><dd>${kN(totals.wind)} kN</dd>` : ''}
      ${totals.seismic ? `<dt>Earthquake push</dt><dd>${kN(totals.seismic)} kN</dd>` : ''}
      ${totals.flood ? `<dt>Flood drag</dt><dd>${kN(totals.flood)} kN</dd>` : ''}
      ${totals.point ? `<dt>Hung loads</dt><dd>${kN(totals.point)} kN</dd>` : ''}
    </dl>
    ${r.chk.critical ? `<div class="critical" id="goCritical" title="Select it">Weakest link: ${describe(r.chk.critical)} · ${r.chk.critical.u > 9.99 ? '>999' : (r.chk.critical.u * 100).toFixed(0)}%</div>` : ''}
    ${u >= 1 ? `<button class="learn-why" id="learnWhy">${kuriMini()}<span><b>Why does it fail?</b> Learn it in 2 minutes in Bamboo School</span></button>` : ''}
    <div class="disclaimer">Indicative physics. A structural engineer must verify a design before it is built.</div>
  `;
  const lw = $('#learnWhy'); if (lw) lw.onclick = () => setMode('school', 'u4l1');
  const gc = $('#goCritical');
  if (gc) gc.onclick = () => { const c = r.chk.critical; select(c.kind === 'member' ? { kind: 'member', id: c.id } : { kind: 'node', id: c.id }); };
}

function renderStatus() {
  const r = app.result;
  const m = app.model;
  const culms = m.members.reduce((a, x) => a + (x.bundle || 1), 0);
  $('#status').innerHTML = `<span><b>${m.members.length}</b> poles · <b>${culms}</b> culms</span><span><b>${m.nodes.length}</b> joints</span><span><b>${m.panels.length}</b> skin panels</span>
  <span>solved in <b>${r ? r.ms.toFixed(0) : '–'} ms</b>${r?.res?.dof ? ` · ${r.res.dof} DOF` : ''}</span>
  ${m.noMetal ? '<span><b>no-metal mode</b></span>' : ''}`;
}

// ---------- inspector ----------
function select(sel) {
  app.sel = sel;
  viewer.highlight = sel;
  const genOf = sel?.kind === 'member' ? app.model.members.find(m => m.id === sel.id)?.gen : sel?.kind === 'node' ? app.model.nodes.find(n => n.id === sel.id)?.gen : null;
  if (genOf != null && app.model.generators.some(g => g.id === genOf)) {
    if (app.openGen !== genOf) { app.openGen = genOf; renderGenerators(); }
    attachFormGizmo(genOf);
    if (sel.kind === 'node') { /* generated joints move with their form */ }
    render(); return;
  }
  if (gizmoForm != null) { gizmoForm = null; gizmo?.detach(); }
  attachGizmo(sel?.kind === 'node' && app.tool === 'select' ? sel.id : null);
  render();
}

function bar(u) {
  const c = stressColor(u ?? 0);
  return `<div class="bar"><i style="width:${Math.min(100, (u || 0) * 100)}%;background:#${c.getHexString()}"></i></div>`;
}

function renderInspector() {
  const el = $('#inspector');
  const s = app.sel;
  if (!s) { el.innerHTML = ''; return; }
  const L = lib();
  if (s.kind === 'member') {
    const m = app.model.members.find(x => x.id === s.id);
    if (!m) { el.innerHTML = ''; return; }
    const f = app.result?.res?.forces?.get(m.id);
    const u = app.result?.chk?.memberU?.get(m.id);
    const sp = L[m.species];
    const len = f?.L ?? 0;
    el.innerHTML = `<h3>Selected pole</h3>
      <div class="title">Pole #${m.id} · ${m.role || 'frame'}${m.gen ? ' <small style="color:var(--text-3)">(generated)</small>' : ''}</div>
      ${bar(u)}<div class="note">${u !== undefined ? (u * 100).toFixed(0) + '% of capacity' : ''}${f ? ` · ${f.N < 0 ? 'compression' : 'tension'} ${(Math.abs(f.N) / 1000).toFixed(2)} kN · bending ${(f.M / 1000).toFixed(2)} kN·m · length ${len.toFixed(2)} m` : ''}</div>
      <div class="field"><label>Species</label><select id="iSpecies">${Object.entries(L).map(([k, v]) => `<option value="${k}" ${k === m.species ? 'selected' : ''}>${v.name} — ${v.latin}</option>`).join('')}</select></div>
      <div class="row"><div class="field" style="flex:1"><label>Ø mm</label><input type="number" id="iD" value="${m.D ?? sp.D}"></div>
      <div class="field" style="flex:1"><label>Wall mm</label><input type="number" id="iT" value="${m.t ?? sp.t}"></div>
      <div class="field" style="flex:1"><label>Culms</label><input type="number" id="iB" min="1" max="9" value="${m.bundle || 1}"></div></div>
      <label class="check"><input type="checkbox" id="iBent" ${m.bent ? 'checked' : ''}> Heat-bent culm</label>
      <p class="hint">To move an end, click its joint: coloured arrows appear. Drag one to move along that axis.</p>
      ${m.gen ? '<p class="hint">Edits to generated poles are replaced when its generator changes. Bake the generator to keep them.</p>' : ''}
      <button class="btn" id="iDel">Delete pole</button>`;
    const upd = fn => { snapshot(); fn(); commit(); };
    $('#iSpecies').onchange = e => upd(() => { m.species = e.target.value; delete m.D; delete m.t; });
    $('#iD').onchange = e => upd(() => { m.D = +e.target.value; });
    $('#iT').onchange = e => upd(() => { m.t = +e.target.value; });
    $('#iB').onchange = e => upd(() => { m.bundle = Math.max(1, Math.min(9, +e.target.value)); });
    $('#iBent').onchange = e => upd(() => { m.bent = e.target.checked; });
    $('#iDel').onclick = () => { snapshot(); removeMember(app.model, m.id); app.sel = null; viewer.highlight = null; commit(); };
  } else {
    const n = app.model.nodes.find(x => x.id === s.id);
    if (!n) { el.innerHTML = ''; return; }
    const ju = app.result?.chk?.jointU?.get(n.id), su = app.result?.chk?.supportU?.get(n.id);
    const jt = effectiveJoint(n.joint, app.model.noMetal);
    const st = n.support ? effectiveSupport(n.support, app.model.noMetal) : null;
    const pl = app.model.pointLoads.find(p => p.node === n.id);
    const rx = app.result?.res?.reactions?.get(n.id);
    el.innerHTML = `<h3>Selected joint</h3>
      <div class="title">Node @${n.id}</div>
      <div class="note">x ${n.x.toFixed(2)} · y ${n.y.toFixed(2)} · z ${n.z.toFixed(2)} m</div>
      ${ju !== undefined ? `${bar(ju)}<div class="note">Joint at ${(ju * 100).toFixed(0)}% of capacity</div>` : ''}
      ${su !== undefined ? `${bar(su)}<div class="note">Plinth at ${(su * 100).toFixed(0)}% · reaction ${rx ? (Math.hypot(...rx) / 1000).toFixed(1) : '–'} kN</div>` : ''}
      <div class="field"><label>Joint type</label><select id="iJoint">${Object.entries(JOINTS).map(([k, v]) => `<option value="${k}" ${k === n.joint ? 'selected' : ''} ${app.model.noMetal && v.metal ? 'disabled' : ''}>${v.name} (${v.cap} kN)</option>`).join('')}</select></div>
      <div class="note">${JOINTS[jt].build}</div>
      <div class="field"><label>Foundation</label><select id="iSup"><option value="">None — free joint</option>${Object.entries(SUPPORTS).map(([k, v]) => `<option value="${k}" ${k === n.support ? 'selected' : ''}>${v.name}</option>`).join('')}</select></div>
      ${st ? `<div class="note">${SUPPORTS[st].build}</div>` : ''}
      <div class="field"><label>Hung load (kN) — e.g. a water tank ≈ 10, 20 people ≈ 15</label><input type="number" id="iLoad" step="0.5" value="${pl?.kN ?? 0}"></div>
      <div class="row"><button class="btn" id="iGround">Drop to ground</button><button class="btn" id="iDelN">Delete joint</button></div>`;
    const upd = fn => { snapshot(); fn(); commit(); };
    $('#iJoint').onchange = e => upd(() => { n.joint = e.target.value; });
    $('#iSup').onchange = e => upd(() => { n.support = e.target.value || null; });
    $('#iLoad').onchange = e => upd(() => {
      const v = +e.target.value;
      app.model.pointLoads = app.model.pointLoads.filter(p => p.node !== n.id);
      if (v) app.model.pointLoads.push({ node: n.id, kN: v });
    });
    $('#iGround').onclick = () => upd(() => { n.y = terrainHeight(app.model.terrain, n.x, n.z) + 0.45; n.support ||= 'plinth'; });
    $('#iDelN').onclick = () => { snapshot(); removeNode(app.model, n.id); app.sel = null; viewer.highlight = null; commit(); };
  }
}

// ---------- generators panel ----------
const ICONS = {
  archHall: '<path d="M4 20c0-9 5-14 10-14s10 5 10 14"/><path d="M8 20c0-6 3-10 6-10s6 4 6 10"/><path d="M2 21h24"/>',
  dome: '<path d="M4 20a10 10 0 0 1 20 0"/><path d="M9 20c0-6 2-9.5 5-10 3 .5 5 4 5 10"/><path d="M14 10v10"/><path d="M2 21h24"/>',
  hypar: '<path d="M3 17 14 5l11 12-11-4z"/><path d="M8.5 11 14 13M19.5 11 14 13"/>',
  tower: '<path d="M9 22 19 5M19 22 9 5"/><path d="M8 5h12M10 13.5h8"/><path d="M5 22h18"/>',
  cantilever: '<path d="M3 20V12h17"/><path d="M3 15h20"/><path d="M6 12l3 3 3-3 3 3 3-3"/><path d="M3 20h5"/>',
  pole: '<path d="M7 21 21 7"/><circle cx="7" cy="21" r="2"/><circle cx="21" cy="7" r="2"/>',
  table: '<path d="M3 11h22"/><path d="M5 11v11M23 11v11M7 11v11M21 11v11" opacity=".5"/><path d="M5 18h18"/>',
  chair: '<path d="M8 4v18M20 14v8M8 14h12"/><path d="M8 7h-0M8 9h0"/><path d="M8 18h12" opacity=".5"/><path d="M8 5l-1 0"/>',
  bench: '<path d="M2 13h24"/><path d="M4 13v8M14 13v8M24 13v8"/><path d="M4 17h20" opacity=".5"/>',
  daybed: '<path d="M3 15h22"/><path d="M3 15v6M14 15v6M25 15v6"/><path d="M25 15V9M3 11h22" opacity=".7"/>'
};
const SHORT = { archHall: 'Arch vault', dome: 'Dome', hypar: 'Hypar', tower: 'Tower', cantilever: 'Cantilever', pole: 'Pole', table: 'Table', chair: 'Chair', bench: 'Bench', daybed: 'Machang' };
const icon = (k, sz = 26) => `<svg viewBox="0 0 28 28" width="${sz}" height="${sz}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;

function renderPalette() {
  const pal = $('#palette');
  const forms = [...Object.keys(GENERATORS).filter(k => GENERATORS[k].group !== 'furniture'), 'pole'];
  const furn = Object.keys(GENERATORS).filter(k => GENERATORS[k].group === 'furniture');
  const tile = k => `<button class="tile" role="listitem" data-k="${k}" title="${k === 'pole' ? 'Draw single poles in 3D (P)' : GENERATORS[k].blurb}">${icon(k)}<span>${SHORT[k] || GENERATORS[k].name}</span></button>`;
  pal.innerHTML = forms.map(tile).join('') + `<div class="pal-h">Furnish it</div>` + furn.map(tile).join('');
  for (const t of $$('#palette .tile')) bindTile(t);
  return;
  pal.innerHTML = [...Object.keys(GENERATORS), 'pole'].map(k => `<button class="tile" role="listitem" data-k="${k}" title="${k === 'pole' ? 'Draw single poles in 3D (P)' : GENERATORS[k].blurb}">${icon(k)}<span>${SHORT[k] || GENERATORS[k].name}</span></button>`).join('');
  for (const t of $$('#palette .tile')) bindTile(t);
}

// ---- drag a form from the palette onto the hillside
let footprint = null;
function footprintPts(type, params) {
  const p = params, pts = [];
  const circle = r => { for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } };
  const rect = (w, d) => pts.push([-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]);
  if (type === 'archHall') rect(p.length, p.span);
  else if (type === 'dome') circle(p.radius);
  else if (type === 'tower') circle(p.rBase);
  else if (type === 'hypar') rect(p.size, p.size);
  else if (type === 'cantilever') { pts.push([-p.width / 2, -p.back], [p.width / 2, -p.back], [p.width / 2, p.reach], [-p.width / 2, p.reach], [-p.width / 2, -p.back]); }
  else if (type === 'table' || type === 'daybed') rect(p.length, p.width);
  else if (type === 'bench') rect(p.length, p.depth);
  else if (type === 'chair') rect(p.width, p.width);
  return pts;
}
function showFootprint(type, at) {
  if (!footprint) {
    footprint = new Line(new BufferGeometry(), new LineBasicMaterial({ color: 0xb5532f, depthTest: false, transparent: true }));
    footprint.renderOrder = 20; viewer.scene.add(footprint);
  }
  if (!at) { footprint.visible = false; return; }
  const pts = footprintPts(type, defaultsFor(type).params).map(([x, z]) => new Vector3(at.x + x, terrainHeight(app.model.terrain, at.x + x, at.z + z) + 0.08, at.z + z));
  footprint.geometry.dispose(); footprint.geometry = new BufferGeometry().setFromPoints(pts);
  footprint.visible = true;
}
function bindTile(tile) {
  const k = tile.dataset.k;
  let st = null, ghost = null;
  tile.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    st = { x: e.clientX, y: e.clientY, drag: false };
    tile.setPointerCapture(e.pointerId);
  });
  tile.addEventListener('pointermove', e => {
    if (!st || k === 'pole') return;
    if (!st.drag && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 6) return;
    if (!st.drag) {
      st.drag = true;
      ghost = document.createElement('div'); ghost.className = 'drag-ghost'; ghost.innerHTML = tile.innerHTML; document.body.appendChild(ghost);
      if (innerWidth <= 900) document.body.classList.remove('show-left');
    }
    ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
    const hit = overCanvas(e) ? viewer.pick(e, ['ground']) : null;
    st.at = hit ? { x: round(hit.point.x), z: round(hit.point.z) } : null;
    ghost.classList.toggle('over', !!st.at);
    showFootprint(k, st.at);
  });
  const end = e => {
    if (!st) return;
    const s0 = st; st = null;
    ghost?.remove(); ghost = null; showFootprint(k, null);
    if (!s0.drag) { if (k === 'pole') { setTool('pole'); if (innerWidth <= 900) document.body.classList.remove('show-left'); } else addForm(k); return; }
    if (s0.at) addForm(k, s0.at);
  };
  tile.addEventListener('pointerup', end);
  tile.addEventListener('pointercancel', () => { st = null; ghost?.remove(); ghost = null; showFootprint(k, null); });
  tile.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); k === 'pole' ? setTool('pole') : addForm(k); } });
}
function overCanvas(e) {
  const inside = (el, pad = 0) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad; };
  const panelOpen = id => { const el = $(id); const r = el.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth && inside(el); };
  return inside($('#viewport')) && !panelOpen('#left') && !panelOpen('#right') && !inside($('.dock'));
}
function addForm(type, at) {
  snapshot();
  const g = { id: app.model.nextId++, type, ...defaultsFor(type), at: at || { x: 0, z: 0 }, rot: 0 };
  if (!at && app.model.nodes.length) {
    const b = viewer.bounds();
    if (GENERATORS[type].group === 'furniture') { const k = app.model.generators.filter(x => GENERATORS[x.type]?.group === 'furniture').length; g.at = { x: Math.round(((b.min.x + b.max.x) / 2 + (k % 4) * 1.6 - 2.4) * 2) / 2, z: Math.round(((b.min.z + b.max.z) / 2 + 3 + Math.floor(k / 4) * 1.6) * 2) / 2 }; }
    else g.at = { x: Math.round(b.max.x + 8), z: Math.round((b.min.z + b.max.z) / 2) };
  }
  const n = app.model.generators.filter(x => x.type === type).length + 1;
  g.name = (SHORT[type] || GENERATORS[type].name) + (n > 1 ? ' ' + n : '');
  app.model.generators.push(g);
  openGen(g.id, false);
  commit({ regen: true, frame: !at });
  toast(`${g.name} added. Shape it in the panel, or drag its arrows to move it`);
}

// ---- cards: one open at a time, synced with the canvas
function openGen(id, render = true) {
  app.openGen = id;
  attachFormGizmo(id);
  if (render) renderGenerators();
}
function renderGenerators() {
  const list = $('#genList');
  list.innerHTML = '';
  const L = lib();
  $('#genCount').textContent = app.model.generators.length ? `· ${app.model.generators.length}` : '';
  if (app.openGen != null && !app.model.generators.some(g => g.id === app.openGen)) app.openGen = null;
  for (const g of app.model.generators) {
    const def = GENERATORS[g.type];
    const open = app.openGen === g.id;
    g.name ??= def.name;
    const card = document.createElement('div');
    card.className = 'gen' + (open ? ' open' : '');
    card.dataset.g = g.id;
    const optKeys = Object.keys(def.options);
    const optLabel = { species: 'Bamboo', purlin: 'Purlins', ruling: 'Rulings', ring: 'Rings', web: 'Web poles', skin: 'Skin' };
    card.innerHTML = `<header>
        <button class="gen-head" data-a="open" aria-expanded="${open}">${icon(g.type, 20)}<b></b><svg class="chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m5 6 3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="menu"><button class="icon gen-more" data-a="menu" aria-label="More actions for ${g.name}" title="More">⋯</button>
          <div class="menu-list" hidden><button data-a="rename">Rename</button><button data-a="dup">Duplicate</button><button data-a="bake">Bake into poles</button><hr><button data-a="del" class="danger-text">Delete</button></div></div>
      </header>
      ${open ? `<div class="body"><div class="blurb">${def.blurb}</div>
        ${def.params.filter(p => p.key !== 'axis' && p.key !== 'rotate').map(p => `<div class="field"><label>${p.label} <output>${fmt(g.params[p.key], p)}</output></label><input type="range" data-p="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${g.params[p.key]}"></div>`).join('')}
        ${optKeys.map(k => `<div class="field"><label>${optLabel[k] || k}</label><select data-o="${k}">${k === 'skin'
          ? Object.entries(SKINS).map(([sk, sv]) => `<option value="${sk}" ${sk === g.options[k] ? 'selected' : ''}>${sv.name}</option>`).join('')
          : Object.entries(L).map(([sk, sv]) => `<option value="${sk}" ${sk === g.options[k] ? 'selected' : ''}>${sv.name}</option>`).join('')}</select></div>`).join('')}
        <div class="sub-h">Placement</div>
        <div class="field"><label>X <output>${(g.at?.x || 0).toFixed(1)} m</output></label><input type="range" data-at="x" min="-40" max="40" step="0.5" value="${g.at?.x || 0}"></div>
        <div class="field"><label>Y <output>${(g.at?.z || 0).toFixed(1)} m</output></label><input type="range" data-at="z" min="-40" max="40" step="0.5" value="${g.at?.z || 0}"></div>
        <div class="field"><label>Rotate <output>${(g.rot || 0).toFixed(0)}°</output></label><input type="range" data-rot="1" min="-180" max="180" step="5" value="${g.rot || 0}"></div>
      </div>` : ''}`;
    card.querySelector('.gen-head b').textContent = g.name;
    card.querySelector('[data-a=open]').onclick = () => openGen(open ? null : g.id);
    card.addEventListener('mouseenter', () => { viewer.highlightGen = g.id; render(); });
    card.addEventListener('mouseleave', () => { viewer.highlightGen = null; render(); });
    const menu = card.querySelector('.gen .menu-list');
    card.querySelector('[data-a=menu]').onclick = e => { e.stopPropagation(); $$('.gen .menu-list').forEach(m => m !== menu && (m.hidden = true)); menu.hidden = !menu.hidden; };
    menu.querySelector('[data-a=rename]').onclick = () => {
      const b = card.querySelector('.gen-head b');
      const inp = document.createElement('input'); inp.className = 'gen-rename'; inp.value = g.name; b.replaceWith(inp); inp.focus(); inp.select();
      const done = ok => { if (ok && inp.value.trim()) { g.name = inp.value.trim(); save(); } renderGenerators(); };
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
      inp.onblur = () => done(true);
      inp.onclick = e => e.stopPropagation();
    };
    menu.querySelector('[data-a=dup]').onclick = () => {
      snapshot();
      const c = JSON.parse(JSON.stringify(g)); c.id = app.model.nextId++; c.name = g.name + ' copy';
      c.at = { x: (g.at?.x || 0) + 6, z: (g.at?.z || 0) + 6 };
      app.model.generators.push(c); app.openGen = c.id; commit({ regen: true }); renderGenerators(); attachFormGizmo(c.id);
    };
    menu.querySelector('[data-a=del]').onclick = () => {
      snapshot(); app.model.generators = app.model.generators.filter(x => x !== g); runGenerators(app.model); renderGenerators(); commit();
      attachFormGizmo(null);
      toast(`${g.name} deleted · Ctrl+Z to undo`);
    };
    menu.querySelector('[data-a=bake]').onclick = () => {
      snapshot();
      for (const arr of [app.model.nodes, app.model.members, app.model.panels]) for (const it of arr) if (it.gen === g.id) delete it.gen;
      app.model.generators = app.model.generators.filter(x => x !== g);
      renderGenerators(); commit(); attachFormGizmo(null); toast(`${g.name} baked: every pole is now yours to edit`);
    };
    let dragging = false;
    for (const inp of card.querySelectorAll('input[type=range]')) {
      inp.addEventListener('pointerdown', () => { if (!dragging) { snapshot(); dragging = true; } });
      inp.addEventListener('change', () => { dragging = false; save(); });
      inp.addEventListener('input', () => {
        const outEl = inp.closest('.field').querySelector('output');
        if (inp.dataset.p) {
          const p = def.params.find(x => x.key === inp.dataset.p);
          g.params[p.key] = +inp.value; outEl.textContent = fmt(+inp.value, p);
        } else if (inp.dataset.at) {
          g.at = { ...(g.at || {}), [inp.dataset.at]: +inp.value }; outEl.textContent = (+inp.value).toFixed(1) + ' m';
          attachFormGizmo(g.id);
        } else {
          g.rot = +inp.value; outEl.textContent = (+inp.value).toFixed(0) + '°';
        }
        runGenerators(app.model);
        clearBreak();
        analyseSoon();
      });
    }
    for (const sel of card.querySelectorAll('select[data-o]')) sel.onchange = () => { snapshot(); g.options[sel.dataset.o] = sel.value; commit({ regen: true }); };
    list.appendChild(card);
  }
  if (!app.model.generators.length) list.innerHTML = '<p class="hint empty">Nothing here yet. Drag a form from above onto the site.</p>';
}
const fmt = (v, p) => `${(+v).toFixed(p.step < 1 ? (p.step < 0.1 ? 2 : 1) : 0)}${p.unit ? ' ' + p.unit : ''}`;

// ---------- site & library panels ----------
function renderSite() {
  const t = app.model.terrain;
  $('#tSlope').value = t.slope; $('#slopeOut').textContent = t.slope + '°';
  $('#tJhiri').checked = !!t.jhiri;
  $('#tJw').value = t.jhiriWidth; $('#jwOut').textContent = t.jhiriWidth + ' m';
  $('#tJd').value = t.jhiriDepth; $('#jdOut').textContent = t.jhiriDepth + ' m';
  $('#siteName').value = app.model.site?.name || '';
}
function bindSite() {
  const live = (id, key, out, unit) => {
    $(id).addEventListener('pointerdown', snapshot);
    $(id).addEventListener('input', e => { app.model.terrain[key] = +e.target.value; $(out).textContent = e.target.value + unit; runGenerators(app.model); clearBreak(); analyseSoon(); });
    $(id).addEventListener('change', save);
  };
  live('#tSlope', 'slope', '#slopeOut', '°');
  live('#tJw', 'jhiriWidth', '#jwOut', ' m');
  live('#tJd', 'jhiriDepth', '#jdOut', ' m');
  $('#tJhiri').onchange = e => { snapshot(); app.model.terrain.jhiri = e.target.checked; commit({ regen: true }); };
  $('#siteName').onchange = e => { app.model.site.name = e.target.value; save(); };
}

function renderLibrary() {
  const L = lib();
  const cols = [['D', 'Ø mm'], ['t', 'wall'], ['E', 'E GPa'], ['fc', 'fc'], ['fm', 'fm'], ['rho', 'ρ'], ['stock', 'stock m']];
  $('#libTable').innerHTML = `<table class="lib"><tr><th>Species</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>
  ${Object.entries(L).map(([k, s]) => `<tr><td class="sp" title="${s.note}"><b>${s.name}</b><i>${s.latin}</i></td>${cols.map(([ck]) => `<td><input type="number" step="any" data-sp="${k}" data-k="${ck}" value="${s[ck]}"></td>`).join('')}</tr>`).join('')}</table>
  <p class="hint">fc = crushing strength, fm = bending strength (MPa), ρ = density (kg/m³), stock = typical culm length sold.</p>`;
  for (const inp of $$('#libTable input')) inp.onchange = () => {
    snapshot();
    app.model.library ??= {};
    app.model.library[inp.dataset.sp] = { ...lib()[inp.dataset.sp], [inp.dataset.k]: +inp.value };
    commit();
  };
}

// ---------- scenario panel ----------
function bindScenario() {
  const sc = app.scenario;
  const chk = (id, get, set) => { $(id).checked = get(); $(id).onchange = e => { set(e.target.checked); afterScenario(); }; };
  const rng = (id, out, get, set, f) => { $(id).value = get(); $(out).textContent = f(get()); $(id).oninput = e => { set(+e.target.value); $(out).textContent = f(+e.target.value); afterScenario(); }; };
  chk('#lPeople', () => sc.people, v => sc.people = v);
  chk('#lMonsoon', () => sc.monsoon, v => sc.monsoon = v);
  chk('#lWind', () => sc.wind.on, v => sc.wind.on = v);
  chk('#lCrest', () => sc.wind.crest, v => sc.wind.crest = v);
  chk('#lQuake', () => sc.seismic.on, v => sc.seismic.on = v);
  chk('#lFlood', () => sc.flood.on, v => sc.flood.on = v);
  chk('#lDebris', () => sc.flood.debris, v => sc.flood.debris = v);
  chk('#lSettle', () => sc.settle.on, v => { sc.settle.on = v; if (v && sc.settle.node == null) { setTool('settle'); } });
  chk('#lNoMetal', () => !!app.model.noMetal, v => { app.model.noMetal = v; save(); });
  rng('#lWs', '#wsOut', () => sc.wind.speed, v => sc.wind.speed = v, v => `${v} m/s · ${Math.round(v * 3.6)} km/h`);
  rng('#lEq', '#eqOut', () => sc.seismic.coef, v => sc.seismic.coef = v, v => `${v.toFixed(2)} g`);
  rng('#lFr', '#frOut', () => sc.flood.rise, v => sc.flood.rise = v, v => `${v.toFixed(1)} m`);
  rng('#lFv', '#fvOut', () => sc.flood.velocity, v => sc.flood.velocity = v, v => `${v.toFixed(1)} m/s`);
  rng('#lSd', '#sdOut', () => sc.settle.drop, v => sc.settle.drop = v, v => `${(v * 100).toFixed(1)} cm`);
  $('#lSm').value = sc.settle.mode || 'washout';
  $('#lSm').onchange = e => { sc.settle.mode = e.target.value; afterScenario(); };
  rng('#lGamma', '#gOut', () => sc.gamma, v => sc.gamma = v, v => `${v.toFixed(1)}×`);
  // compass
  const comp = $('#compass');
  const setNeedle = () => { $('#needle').style.transform = `rotate(${sc.wind.dir + 180}deg)`; };
  setNeedle();
  let drag = false;
  const fromEv = e => { const r = comp.getBoundingClientRect(); const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))); sc.wind.dir = Math.round(((a * 180 / Math.PI) + 360) % 360 / 5) * 5; setNeedle(); afterScenario(); };
  comp.onpointerdown = e => { drag = true; comp.setPointerCapture(e.pointerId); fromEv(e); };
  comp.onpointermove = e => { if (drag) fromEv(e); };
  comp.onpointerup = () => { drag = false; };
  syncGroups();
}
function syncGroups() {
  const sc = app.scenario;
  $('#lWind').closest('.lgroup').classList.toggle('open', sc.wind.on);
  $('#lQuake').closest('.lgroup').classList.toggle('open', sc.seismic.on);
  $('#lFlood').closest('.lgroup').classList.toggle('open', sc.flood.on);
  $('#lSettle').closest('.lgroup').classList.toggle('open', sc.settle.on);
  $('#sinkField').style.display = sc.settle.on && sc.settle.mode === 'sink' ? '' : 'none';
  $('#settleHint').textContent = sc.settle.node != null ? `Landslide under plinth @${sc.settle.node}. Pick another with the Landslide tool.` : 'Pick the plinth with the Landslide tool.';
}
function syncWeather() {
  const sc = app.scenario;
  viewer.setWeather({ rain: !!sc.monsoon, wind: sc.wind.on ? sc.wind.speed : 0, flood: !!sc.flood.on });
}
function afterScenario() {
  syncGroups();
  syncWeather();
  viewer.waterRise = app.scenario.flood.on ? app.scenario.flood.rise : 0;
  clearBreak();
  save();
  analyseSoon();
}

// ---------- break it ----------
function clearBreak() {
  if (app.replayTimer) { clearInterval(app.replayTimer); app.replayTimer = null; }
  if (app.breakRun) {
    app.breakRun = null;
    viewer.hidden = new Set(); viewer.failedNodes = new Set(); viewer.onFrame = null;
    viewer.deformScale = $('#tDeform').classList.contains('on') && app.result?.res?.maxDisp ? autoDeform(app.result.res.maxDisp) : 0;
    $('#breakOut').innerHTML = '';
    $('#hud').textContent = '';
  }
}
function runBreak() {
  clearBreak();
  if (app.scenario.seismic.on) viewer.shake(1.4);
  const t0 = performance.now();
  const run = breakIt(app.model, app.scenario, lib());
  run.ms = performance.now() - t0;
  app.breakRun = run;
  const first = run.events.find(e => e.kind !== 'survives' && e.kind !== 'collapse');
  const end = run.events[run.events.length - 1];
  const lam = first?.lambda;
  let headline;
  if (!first && end?.kind === 'survives') headline = `Unbreakable at ${end.lambda}× these forces. Make it bolder.`;
  else if (!first && end?.kind === 'collapse') headline = 'It collapses straight away — it is a mechanism.';
  else headline = lam < 1 ? `Fails at ${(lam * 100).toFixed(0)}% of today's forces.` : `First thing gives at ${lam.toFixed(2)}× today's forces.`;
  $('#breakOut').innerHTML = `<div class="breakline">${headline}</div>
    <ol class="events">${run.events.map((e, i) => `<li data-i="${i}"><span>${e.label}</span><b>${e.lambda.toFixed(2)}×</b></li>`).join('')}</ol>
    <div class="row" style="margin-top:8px"><button class="btn" id="bReplay">Replay failure</button><button class="btn" id="bClearBreak">Restore</button></div>`;
  $('#bReplay').onclick = replayBreak;
  $('#bClearBreak').onclick = () => { clearBreak(); render(); };
  for (const li of $$('#breakOut li')) li.onclick = () => showBreakStep(+li.dataset.i);
  replayBreak();
}
function showBreakStep(i) {
  const run = app.breakRun; if (!run) return;
  const hidden = new Set(), fn = new Set();
  for (let k = 0; k <= i; k++) {
    const e = run.events[k];
    if (e.kind === 'member') hidden.add(e.id);
    if (e.kind === 'joint') { hidden.add(e.member); fn.add(e.id); }
    if (e.kind === 'support') fn.add(e.id);
  }
  const e = run.events[i];
  viewer.hidden = hidden; viewer.failedNodes = fn;
  $$('#breakOut li').forEach(li => li.classList.toggle('now', +li.dataset.i === i));
  $('#hud').textContent = `${e.lambda.toFixed(2)}× · ${e.label}`;
  if (e.kind === 'collapse') { startCollapse(); return; }
  viewer.onFrame = null;
  let mx = 0;
  for (const d of e.disp.values()) mx = Math.max(mx, Math.hypot(d[0], d[1], d[2]));
  viewer.deformScale = mx ? Math.min(autoDeform(mx), 60) : 0;
  viewer.update(app.model, { lib: lib(), util: app.result?.chk, disp: e.disp, settleNode: null });
}
function startCollapse() {
  let t = 0;
  const nodes = app.model.nodes;
  const drift = new Map(nodes.map(n => [n.id, [(Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6]]));
  viewer.deformScale = 1;
  viewer.onFrame = dt => {
    t += dt * (app.film ? 0.5 : 1);
    if (t > 2.2) { viewer.onFrame = null; return; }
    const disp = new Map();
    for (const n of nodes) {
      if (n.support && !viewer.failedNodes.has(n.id) && n.id !== app.scenario.settle.node) { disp.set(n.id, [0, 0, 0]); continue; }
      const g = terrainHeight(app.model.terrain, n.x, n.z);
      const fall = Math.min(n.y - g, 4.9 * t * t * (0.6 + 0.4 * Math.sin(n.id)));
      const d = drift.get(n.id);
      disp.set(n.id, [d[0] * t, -fall, d[2] * t]);
    }
    viewer.update(app.model, { lib: lib(), disp });
  };
}
function replayBreak() {
  if (!app.breakRun) return;
  if (app.replayTimer) clearInterval(app.replayTimer);
  let i = 0;
  const n = app.breakRun.events.length;
  showBreakStep(0);
  app.replayTimer = setInterval(() => {
    i++;
    if (i >= n || i > 14) { clearInterval(app.replayTimer); app.replayTimer = null; return; }
    showBreakStep(i);
  }, app.film ? 1700 : 900);
}

// ---------- tools ----------
function setTool(t) {
  app.tool = t;
  drawer.reset();
  $$('.tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  $('#polebar').hidden = t !== 'pole';
  if (t !== 'select') { attachFormGizmo(null); attachGizmo(null); }
  else if (app.openGen != null) attachFormGizmo(app.openGen);
  else if (app.sel?.kind === 'node') attachGizmo(app.sel.id);
  const hints = {
    select: '', pole: 'Click the ground to plant a pole · move up to raise it (Z) · for an angle, type a Tilt (e.g. 30) in the bar and swing the mouse · type a length + Enter · Esc to finish.',
    support: 'Click a joint to add or remove a stone plinth.', load: 'Click a joint to hang 5 kN on it (edit in the inspector).',
    settle: 'Click the plinth the hillside slips away from.', delete: 'Click a pole or joint to delete it.'
  };
  $('#hud').textContent = hints[t];
}

// ---------- pole drawing ----------
const poleOpts = { species: 'borak', bundle: 1, joint: 'fishmouth' };
function splitMemberAt(memberId, p) {
  const m = app.model.members.find(x => x.id === memberId);
  if (!m) return null;
  const n = addNode(app.model, round(p.x), round(p.y), round(p.z), { joint: poleOpts.joint });
  const { a, b, id, ...props } = m;
  app.model.members = app.model.members.filter(x => x.id !== memberId);
  addMember(app.model, a, n, props); addMember(app.model, n, b, props);
  return n;
}
function poleCommit(start, c) {
  snapshot();
  const make = (spec, ground) => addNode(app.model, round(spec.x), round(spec.y), round(spec.z), { joint: poleOpts.joint, support: ground ? 'plinth' : null });
  const a = start.node ?? make(start.p, start.ground);
  let b;
  if (c.kind === 'joint') b = c.node;
  else if (c.kind === 'mid') b = splitMemberAt(c.member, c.p);
  else b = make(c.p, c.kind === 'ground');
  const id = addMember(app.model, a, b, { species: poleOpts.species, bundle: poleOpts.bundle });
  commit();
  if (id) { app.sel = { kind: 'member', id }; viewer.highlight = app.sel; }
  return b;
}

// ---------- move arrows for a selected joint ----------
let gizmo, gizmoProxy, gizmoNode = null, gizmoForm = null, gizmoDragging = false;
function setupGizmo() {
  gizmo = new TransformControls(viewer.camera, viewer.renderer.domElement);
  gizmo.setTranslationSnap(0.05);
  gizmo.setSize(0.85);
  gizmoProxy = new THREE_Object();
  viewer.scene.add(gizmoProxy);
  const helper = gizmo.getHelper();
  viewer.scene.add(helper);
  // match Bamboofy's convention: blue = up, green = across (three's Y is up)
  const seen = new Set();
  helper.traverse(o => {
    const m = o.material; if (!m || seen.has(m) || !m.color) return; seen.add(m);
    const hex = m.color.getHex();
    if (hex === 0x00ff00) m.color.setHex(0x2f6fd8); else if (hex === 0x0000ff) m.color.setHex(0x3f9b46); else if (hex === 0xff0000) m.color.setHex(0xd2412f);
  });
  gizmo.addEventListener('dragging-changed', e => {
    viewer.controls.enabled = !e.value;
    gizmoDragging = e.value;
    if (e.value) snapshot();
    else { save(); clearBreak(); analyseSoon(); }
  });
  gizmo.addEventListener('objectChange', () => {
    if (gizmoForm != null) {
      const g = app.model.generators.find(x => x.id === gizmoForm); if (!g) return;
      g.at = { x: Math.round(gizmoProxy.position.x * 2) / 2, z: Math.round(gizmoProxy.position.z * 2) / 2 };
      runGenerators(app.model); analyseSoon();
      const card = $(`.gen[data-g="${g.id}"]`);
      if (card) for (const [k, v] of [['x', g.at.x], ['z', g.at.z]]) { const i = card.querySelector(`[data-at="${k}"]`); if (i) { i.value = v; i.closest('.field').querySelector('output').textContent = v.toFixed(1) + ' m'; } }
      return;
    }
    const n = app.model.nodes.find(x => x.id === gizmoNode);
    if (!n) return;
    n.x = round(gizmoProxy.position.x); n.y = round(gizmoProxy.position.y); n.z = round(gizmoProxy.position.z);
    analyseSoon();
  });
}
function attachFormGizmo(gid) {
  if (!gizmo) return;
  const g = gid != null && app.model.generators.find(x => x.id === gid);
  if (!g || app.tool !== 'select') { if (gizmoForm != null) { gizmoForm = null; gizmo.detach(); } return; }
  gizmoNode = null; gizmoForm = gid;
  gizmo.showY = false; gizmo.setTranslationSnap(0.5);
  gizmoProxy.position.set(g.at?.x || 0, terrainHeight(app.model.terrain, g.at?.x || 0, g.at?.z || 0) + 0.5, g.at?.z || 0);
  gizmo.attach(gizmoProxy);
}
function attachGizmo(nodeId) {
  if (!gizmo) return;
  const n = nodeId != null && app.model.nodes.find(x => x.id === nodeId);
  if (!n && gizmoForm != null) return;
  gizmoForm = null; gizmo.showY = true; gizmo.setTranslationSnap(0.05);
  gizmoNode = n ? nodeId : null;
  if (n) { gizmoProxy.position.set(n.x, n.y, n.z); gizmo.attach(gizmoProxy); }
  else gizmo.detach();
}

function pointFromPick(hit) {
  if (!hit) return null;
  if (hit.kind === 'node') return { node: hit.id, p: hit.point };
  return { p: hit.point };
}

function bindViewport() {
  const el = viewer.renderer.domElement;
  let down = null;
  el.addEventListener('pointerdown', e => { down = gizmo?.axis ? null : { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', e => {
    if (viewer.walk) return;
    if (app.tool === 'pole' && !(e.buttons & 1)) drawer.move(e);
  });
  el.addEventListener('pointerleave', () => { if (app.tool === 'pole') { drawer.clear(); drawer.label.hidden = true; } });
  el.addEventListener('dblclick', e => {
    if (viewer.walk) return;
    if (app.tool === 'pole') { drawer.key({ key: 'Escape', type: 'keydown' }); return; }
    const hit = viewer.pick(e, ['node', 'member', 'ground']);
    if (hit?.point) viewcube.centerOn(hit.point.clone ? hit.point.clone() : hit.point);
  });
  el.addEventListener('pointerup', e => {
    if (!down || viewer.walk) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5;
    down = null;
    if (moved) return;
    const t = app.tool;
    if (t === 'select') {
      const hit = viewer.pick(e, ['node', 'member']);
      select(hit ? { kind: hit.kind, id: hit.id } : null);
    } else if (t === 'pole') {
      drawer.click(e);
    } else if (t === 'support' || t === 'load' || t === 'settle') {
      const hit = viewer.pick(e, ['node']);
      if (!hit) return;
      const n = app.model.nodes.find(x => x.id === hit.id);
      if (t === 'support') { snapshot(); n.support = n.support ? null : 'plinth'; commit(); }
      if (t === 'load') {
        snapshot();
        const pl = app.model.pointLoads.find(p => p.node === n.id);
        if (pl) pl.kN += 5; else app.model.pointLoads.push({ node: n.id, kN: 5 });
        select({ kind: 'node', id: n.id }); commit();
      }
      if (t === 'settle') {
        if (!n.support) return toast('Pick a joint that sits on a plinth');
        app.scenario.settle.node = n.id; app.scenario.settle.on = true; $('#lSettle').checked = true;
        afterScenario(); setTool('select');
      }
    } else if (t === 'delete') {
      const hit = viewer.pick(e, ['node', 'member']);
      if (!hit) return;
      snapshot();
      if (hit.kind === 'member') removeMember(app.model, hit.id); else removeNode(app.model, hit.id);
      app.sel = null; viewer.highlight = null;
      commit();
    }
  });
}
const round = v => Math.round(v * 100) / 100;

// ---------- walk ----------
function toggleWalk(on = !viewer.walk) {
  if (on) {
    viewer.startWalk();
    $('#walkpad').hidden = false;
    $('#hud').textContent = 'W A S D or arrows to walk · drag to look · Esc to exit';
    $('#bWalk').classList.add('primary');
  } else {
    viewer.stopWalk();
    $('#walkpad').hidden = true;
    $('#hud').textContent = '';
    $('#bWalk').classList.remove('primary');
  }
}

// ---------- presets gallery ----------
function presetIcon(key) {
  const icons = {
    jhiriPavilion: '<path d="M10 95 Q 60 10 110 95 M30 95 Q 75 20 130 95 M50 95 Q 95 30 150 95" stroke="#2b2520" fill="none" stroke-width="2.4"/><path d="M0 100 Q 80 80 200 108" stroke="#5f8a8f" stroke-width="5" fill="none"/>',
    calibration: '<path d="M50 100 Q 100 25 150 100 M60 100 Q 110 30 160 100 M40 100 Q 90 20 140 100" stroke="#2b2520" fill="none" stroke-width="2.4"/><path d="M10 102 H190" stroke="#8a7d6a"/>',
    tower: '<path d="M70 105 L130 20 M90 105 L150 20 M110 105 L170 20 M130 105 L70 20 M150 105 L90 20 M110 105 L50 20" stroke="#2b2520" stroke-width="1.6"/><path d="M60 20 H160" stroke="#2b2520" stroke-width="2.4"/>',
    hypar: '<path d="M30 90 L100 20 L170 90 L100 60 Z" stroke="#2b2520" fill="#c8a25a55" stroke-width="2"/><path d="M50 82 L100 30 M70 74 L100 40 M100 50 L150 82" stroke="#2b2520" stroke-width="1"/>',
    dome: '<path d="M30 100 Q 100 0 170 100" stroke="#2b2520" fill="none" stroke-width="2.4"/><path d="M55 100 Q 80 40 115 25 M145 100 Q 120 40 85 25 M100 100 V 23" stroke="#2b2520" fill="none" stroke-width="1.2"/>',
    blank: '<path d="M60 100 L140 30" stroke="#2b2520" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="100" r="4"/><circle cx="140" cy="30" r="4"/>'
  };
  return `<svg viewBox="0 0 200 120">${icons[key] || ''}</svg>`;
}
function openGallery() {
  $('#presetCards').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button class="card" data-p="${k}">${presetIcon(k)}<div><b>${p.name}</b><small>${p.sub}</small></div></button>`).join('');
  for (const b of $$('#presetCards .card')) b.onclick = () => { loadPreset(b.dataset.p); $('#gallery').hidden = true; maybeTour(); };
  $('#gallery').hidden = false;
}
function loadPreset(key) {
  if (app.model) snapshot();
  const m = emptyModel();
  PRESETS[key].build(m);
  runGenerators(m);
  app.model = m;
  app.sel = null;
  afterLoad(true);
}
function afterLoad(frame = false) {
  viewer.highlight = null;
  const st = app.scenario.settle;
  if (st.node != null && !app.model.nodes.some(n => n.id === st.node && n.support)) { st.node = null; st.on = false; $('#lSettle').checked = false; syncGroups(); }
  $('#designName').value = app.model.name;
  $('#lNoMetal').checked = !!app.model.noMetal;
  renderGenerators(); renderSite(); renderLibrary();
  clearBreak();
  save();
  analyseSoon();
  if (frame) setTimeout(() => viewer.frame(), 30);
}

// ---------- io ----------
function exportAction(x) {
  const m = app.model, L = lib();
  const base = (m.name || 'bamboofy').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'bamboofy';
  if (x === 'json') download(`${base}.bamboo.json`, JSON.stringify(m, null, 1), 'application/json');
  if (x === 'cut') download(`${base}-cut-list.csv`, toCSV(cutList(m, L)), 'text/csv');
  if (x === 'bom') download(`${base}-materials.csv`, toCSV(bomCSV(billOfMaterials(m, L))), 'text/csv');
  if (x === 'png') { const a = viewer.screenshot(); fetch(a).then(r => r.blob()).then(b => download(`${base}.png`, b)); }
  if (x === 'kit') $('#kitModal').hidden = false;
}
function openKit() {
  const scale = +$('#kitScale').value;
  const html = kitHTML(app.model, lib(), scale);
  const w = window.open('', '_blank');
  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
  else download(`${(app.model.name || 'bamboofy').replace(/\s+/g, '-')}-kit-1-${scale}.html`, html, 'text/html');
  $('#kitModal').hidden = true;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- collapsible panels ----------
function setPanel(side, collapsed) {
  document.body.classList.toggle('collapse-' + side, collapsed);
  try { localStorage.setItem('bamboofy.panels', JSON.stringify({ left: document.body.classList.contains('collapse-left'), right: document.body.classList.contains('collapse-right') })); } catch {}
}
function togglePanel(side) {
  if (innerWidth <= 900) { document.body.classList.toggle('show-' + side); document.body.classList.remove('show-' + (side === 'left' ? 'right' : 'left')); return; }
  setPanel(side, !document.body.classList.contains('collapse-' + side));
}
function updateEdgeVerdict(u, color) {
  $('#eDot').style.background = color;
  $('#eVerdict').textContent = u ? `Test · ${u > 9.99 ? '>999' : Math.round(u * 100)}%` : 'Test';
}

// ---------- film mode ----------
function setFilm(on = !app.film) {
  if (on && viewer.walk) toggleWalk(false);
  app.film = on;
  document.body.classList.toggle('film', on);
  document.body.classList.remove('show-left', 'show-right');
  viewer.controls.autoRotate = on && $('#fOrbit').classList.contains('on');
  viewer.controls.autoRotateSpeed = 0.45;
  $('#filmName').textContent = app.model.name;
  if (on) { app.sel = null; viewer.highlight = null; setTool('select'); render(); toast('Film mode: H or Esc to exit · B to break it · O to orbit'); }
  setTimeout(() => viewer.resize(), 30);
}

// ---------- guided tour ----------
const TOUR = [
  { sel: '#viewport', title: 'Welcome to Bamboofy', text: 'This is the Jhiri Pavilion: bundled bamboo arches leaping a hill stream. Drag to orbit, scroll to zoom. Every pole is a real culm, with its nodes.' },
  { sel: '#palette', side: 'left', title: 'Shape it', text: 'Drag a form onto the hillside, or click to add it. Its card opens below: drag any row (span, twist, culms per bundle) and the physics re-solves instantly.' },
  { sel: '#verdict', side: 'right', title: 'Read it', text: 'How hard is it working? Green is calm, amber is working hard, red is failing. Click the weakest link to find it in 3D.' },
  { sel: '#lMonsoon', up: '.panel section', side: 'right', title: 'Throw the hills at it', text: 'Turn on a waterlogged monsoon roof, wind, an earthquake, a flash flood, or a landslide under one plinth.' },
  { sel: '#bBreak', side: 'right', title: 'Break it', text: 'Ramp every force until something gives, then watch the failure unfold, step by step, until collapse.' },
  { sel: '#bExport', title: 'Make it', text: 'Print a bamboo-stick scale-model kit with drawings, a site cut list and a bill of materials. Then build it for real.' },
  { sel: '.seg', title: 'See it', text: 'Switch to Presence for light, mist and real bamboo. Walk in at eye height, or press Film to record a clean fly-around.' }
];
let tourI = -1;
function tourTarget(st) { let el = $(st.sel); if (el && st.up) el = el.closest(st.up) || el; return el; }
function showTour(i) {
  $$('.tour-target').forEach(e => e.classList.remove('tour-target'));
  tourI = i;
  if (i < 0 || i >= TOUR.length) {
    $('#tour').hidden = true; document.body.classList.remove('show-left', 'show-right');
    try { localStorage.setItem('bamboofy.toured', '1'); } catch {}
    return;
  }
  const st = TOUR[i];
  const small = innerWidth <= 900;
  if (!small && st.side) setPanel(st.side, false);
  document.body.classList.toggle('show-left', small && st.side === 'left');
  document.body.classList.toggle('show-right', small && st.side === 'right');
  const el = tourTarget(st);
  el?.scrollIntoView?.({ block: 'nearest' });
  el?.classList.add('tour-target');
  $('#tourStep').textContent = `${i + 1} of ${TOUR.length}`;
  $('#tourTitle').textContent = st.title;
  $('#tourText').textContent = st.text;
  $('#tourBack').disabled = i === 0;
  $('#tourNext').textContent = i === TOUR.length - 1 ? 'Start designing' : 'Next';
  const box = $('#tour'); box.hidden = false;
  requestAnimationFrame(() => {
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2, width: 0, height: 0 };
    const w = box.offsetWidth, h = box.offsetHeight, pad = 12;
    let x, y;
    if (el?.id === 'viewport') { x = r.left + r.width / 2 - w / 2; y = r.top + r.height * 0.62; }
    else if (r.left > innerWidth / 2) { x = r.left - w - pad; y = r.top; }
    else if (r.right < innerWidth / 2) { x = r.right + pad; y = r.top; }
    else { x = r.left + r.width / 2 - w / 2; y = r.bottom + pad; }
    if (small) { x = (innerWidth - w) / 2; y = innerHeight - h - 70; }
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px';
    box.style.top = Math.max(60, Math.min(innerHeight - h - 8, y)) + 'px';
  });
}
function startTour() { if (app.film) setFilm(false); $('#gallery').hidden = true; showTour(0); }
function maybeTour() { let seen = false; try { seen = !!localStorage.getItem('bamboofy.toured'); } catch {} if (!seen) setTimeout(startTour, 500); }

// ---------- splash ----------
// Shown on every open while the app loads; quick for returning visitors, skippable with a tap or key.
const splashStart = performance.now();
const SPLASH_LINES = ['Soaking the culms…', 'Curing in the shade…', 'Bending the arches…', 'Lashing the joints…', 'Setting the stone plinths…', 'Listening for the monsoon…', 'Asking the hills…'];
function setMsg(t) {
  const m = document.getElementById('splashMsg'); if (!m) return;
  m.classList.add('swap'); setTimeout(() => { m.textContent = t; m.classList.remove('swap'); }, 220);
}
let splashI = 0;
const splashTicker = 0;
function splashDone() {
  const el = $('#splash'); if (!el || el.classList.contains('out')) return;
  let seen = false; try { seen = !!localStorage.getItem('bamboofy.seen'); } catch {}
  const film = /(^|[?&#])film\b/.test(location.search + location.hash);
  const minMs = matchMedia('(prefers-reduced-motion: reduce)').matches ? 800 : film ? 1200 : seen ? 3500 : 4200;
  const left = minMs - (performance.now() - splashStart);
  const finish = () => { el.classList.add('ready'); setTimeout(splashNext, 450); };
  if (left <= 650) finish(); else setTimeout(finish, left - 650);
}
// First visit: ask School or Lab. After that: go straight back to the last one (the hash wins).
function wantedMode() {
  const h = location.hash;
  if (/^#school/.test(h)) return 'school';
  if (/^#(tool|lab|workshop)/.test(h) || /film/.test(location.search + h)) return 'tool';
  try { return localStorage.getItem('bamboofy.mode'); } catch { return null; }
}
function splashNext() {
  const el = $('#splash'); if (!el || el.classList.contains('out') || el.classList.contains('choosing')) return;
  const m = wantedMode();
  if (m) { setMode(m); closeSplash(); return; }
  el.classList.add('choosing');
  const ch = $('#splashChoice'); ch.hidden = false;
  ch.querySelector('button')?.focus();
  for (const b of ch.querySelectorAll('[data-go]')) b.onclick = e => { e.stopPropagation(); setMode(b.dataset.go); closeSplash(); };
}
function closeSplash() {
  const el = $('#splash'); if (!el) return;
  el.classList.add('out'); try { localStorage.setItem('bamboofy.seen', '1'); } catch {}
  setTimeout(() => el.remove(), 600);
}
{
  const el = document.getElementById('splash');
  const skip = e => { if (!el || el.classList.contains('out') || el.classList.contains('choosing') || e?.target?.closest?.('#splashChoice')) return; el.classList.add('ready'); splashNext(); };
  el?.addEventListener('click', skip);
  window.addEventListener('keydown', skip, { once: true });
}

// ---------- School / Lab ----------
function kuriMini() { return '<svg viewBox="0 0 120 150" width="22" height="28" aria-hidden="true"><path d="M60 50 C 64 28, 86 16, 104 20 C 96 38, 76 50, 60 50 Z" fill="#b9862a"/><path d="M58 52 C 50 38, 34 34, 22 38 C 30 50, 46 54, 58 52 Z" fill="#8aa53f"/><rect x="36" y="48" width="48" height="90" rx="24" fill="#5d7a2b"/><ellipse cx="50" cy="76" rx="5.5" ry="6.2" fill="#2a241e"/><ellipse cx="70" cy="76" rx="5.5" ry="6.2" fill="#2a241e"/><path d="M53 85 Q60 92 67 85" stroke="#2a241e" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'; }
const school = initSchool({ onLab: why => setMode('tool', why) });
function setMode(mode, arg) {
  try { localStorage.setItem('bamboofy.mode', mode); } catch {}
  const hash = mode === 'school' ? '#school' : '#workshop';
  if (location.hash !== hash && !/film/.test(location.search + location.hash)) history.replaceState(null, '', location.pathname + location.search + hash);
  document.body.classList.toggle('mode-school', mode === 'school');
  if (mode === 'school') {
    if (typeof viewer !== 'undefined') viewer.paused = true;
    school.open(arg);
  } else {
    school.close();
    document.documentElement.lang = 'en';
    if (typeof viewer !== 'undefined') viewer.paused = false;
    if (arg === 'starter' || app.firstRun) { app.firstRun = false; setTimeout(openGallery, 300); }
  }
}
window.addEventListener('hashchange', () => { const m = /^#school/.test(location.hash) ? 'school' : /^#(tool|lab|workshop)/.test(location.hash) ? 'tool' : null; if (m) setMode(m); });

// ---------- boot ----------
const viewer = new Viewer($('#viewport'));
const drawer = new PoleDrawer(viewer, {
  commit: poleCommit,
  stockLength: () => lib()[poleOpts.species]?.stock,
  onLength: len => { const el = $('#pbLen'); if (document.activeElement !== el) el.placeholder = len ? len.toFixed(2) : '—'; },
  onLock: ax => $$('#pbAxis button').forEach(b => b.classList.toggle('on', (b.dataset.ax || null) === ax)),
  onAngles: (tilt, heading) => {
    for (const [id, v] of [['#pbTilt', tilt], ['#pbHead', heading]]) { const el = $(id); if (document.activeElement !== el && !el.classList.contains('locked')) el.placeholder = Math.round(v) % (id === '#pbHead' ? 360 : 361); }
  },
  onAngleLocks: () => { for (const id of ['#pbTilt', '#pbHead']) { $(id).value = ''; $(id).classList.remove('locked'); } }
});
const viewcube = new ViewCube(viewer, $('#stage'));
viewer.tickers = [() => viewcube.sync(), () => { if (gizmoForm != null && !gizmoDragging) { const g = app.model?.generators.find(x => x.id === gizmoForm); if (!g) attachFormGizmo(null); } if (gizmoNode != null && !gizmoDragging) { const n = app.model?.nodes.find(x => x.id === gizmoNode); if (n) gizmoProxy.position.set(n.x, n.y, n.z); else attachGizmo(null); } }];
window.bamboofy = { app, viewer, school, setMode, runBreak, showBreakStep, setPanel, select };

function boot() {
  // selects
  const fillSpecies = () => { $('#pbSpecies').innerHTML = Object.entries(lib()).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join(''); };
  $('#pbJoint').innerHTML = Object.entries(JOINTS).map(([k, j]) => `<option value="${k}">${j.name}</option>`).join('');
  $('#pbJoint').value = 'fishmouth';
  $('#pbSpecies').onchange = e => { poleOpts.species = e.target.value; };
  $('#pbJoint').onchange = e => { poleOpts.joint = e.target.value; };
  for (const b of $$('#pbCulms button')) b.onclick = () => { poleOpts.bundle = +b.dataset.c; $$('#pbCulms button').forEach(x => x.classList.toggle('on', x === b)); };
  for (const b of $$('#pbAxis button')) b.onclick = () => drawer.setLock(b.dataset.ax || null);
  $('#pbSnap').onclick = () => { drawer.snap = !drawer.snap; $('#pbSnap').classList.toggle('on', drawer.snap); };
  $('#pbLen').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { if (!drawer.commitLength(e.target.value)) toast('Click a start point first'); e.target.value = ''; e.target.blur(); }
    if (e.key === 'Escape') { e.target.value = ''; e.target.blur(); }
  });
  const angleInput = id => {
    const el = $(id);
    const apply = () => {
      const t = $('#pbTilt').value.trim(), h = $('#pbHead').value.trim();
      const tv = t === '' ? null : Math.max(0, Math.min(180, parseFloat(t)));
      const hv = h === '' ? null : ((parseFloat(h) % 360) + 360) % 360;
      $('#pbTilt').classList.toggle('locked', tv != null && !isNaN(tv));
      $('#pbHead').classList.toggle('locked', hv != null && !isNaN(hv));
      drawer.setAngles(isNaN(tv) ? null : tv, isNaN(hv) ? null : hv);
    };
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { apply(); el.blur(); } if (e.key === 'Escape') { el.value = ''; apply(); el.blur(); } });
    el.addEventListener('change', apply);
  };
  angleInput('#pbTilt'); angleInput('#pbHead');
  setupGizmo();

  try {
    const s = localStorage.getItem(STORE);
    if (s) app.model = validate(JSON.parse(s));
    const sc = localStorage.getItem(STORE_SC);
    if (sc) app.scenario = { ...defaultScenario(), ...JSON.parse(sc) };
  } catch { app.model = null; }
  const first = !app.model;
  if (first) { app.model = emptyModel(); PRESETS.jhiriPavilion.build(app.model); runGenerators(app.model); }
  fillSpecies();
  $('#pbSpecies').value = 'borak';
  bindScenario(); bindSite(); bindViewport();
  afterLoad(true);
  viewer.waterRise = app.scenario.flood.on ? app.scenario.flood.rise : 0;
  app.firstRun = first;

  $('#bSchool').onclick = () => setMode('school');
  // header
  $$('.seg button').forEach(b => b.onclick = () => {
    $$('.seg button').forEach(x => x.classList.toggle('on', x === b));
    viewer.setMode(b.dataset.mode);
    syncWeather();
    const pres = b.dataset.mode === 'presence';
    $('#skybar').hidden = !pres; document.body.classList.toggle('presence', pres);
    syncSound();
    render();
  });
  // ---- Presence: sky, mist, quality, sound
  const N = viewer.nature;
  const fmtTime = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  let sky = { t: 9.5, m: 0.45 }; try { sky = { ...sky, ...JSON.parse(localStorage.getItem('bamboofy.sky') || '{}') }; } catch {}
  $('#skTime').value = sky.t; $('#skMist').value = sky.m; $('#skTimeOut').textContent = fmtTime(sky.t); $('#skMistOut').textContent = Math.round(sky.m * 100) + '%';
  N.time = sky.t; N.mist = sky.m; N.U.uMist.value = sky.m;
  const saveSky = () => { try { localStorage.setItem('bamboofy.sky', JSON.stringify({ t: +$('#skTime').value, m: +$('#skMist').value })); } catch {} };
  $('#skyPillTime').textContent = fmtTime(sky.t);
  $('#skTime').oninput = e => { $('#skTimeOut').textContent = $('#skyPillTime').textContent = fmtTime(+e.target.value); N.setTime(+e.target.value); };
  const skyOpen = on => { $('#skyPop').hidden = !on; $('#skyPill').setAttribute('aria-expanded', on); };
  $('#skyPill').onclick = e => { e.stopPropagation(); skyOpen($('#skyPop').hidden); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#skybar')) skyOpen(false); });
  $('#skyPop').addEventListener('keydown', e => { if (e.key === 'Escape') { skyOpen(false); $('#skyPill').focus(); } });
  $('#skTime').onchange = saveSky;
  $('#skMist').oninput = e => { $('#skMistOut').textContent = Math.round(+e.target.value * 100) + '%'; N.setMist(+e.target.value); };
  $('#skMist').onchange = saveSky;
  const qLabel = () => { const o = $('#skQ').querySelector('option[value=auto]'); o.textContent = `Auto · ${N.level[0].toUpperCase() + N.level.slice(1)}`; };
  $('#skQ').value = N.choice; qLabel();
  $('#skQ').onchange = e => { N.setChoice(e.target.value); qLabel(); };
  N.onAutoDrop = lv => { qLabel(); toast(`Lightened the scenery to ${lv} to keep it smooth`); };
  const syncSound = () => { $('#skSound').checked = N.sound.on; };
  $('#skSound').onchange = e => { if (e.target.checked !== N.sound.on) N.toggleSound(); syncSound(); };
  enhance($('#skybar'));
  syncWeather();
  const chip = (id, fn) => $(id).onclick = () => { const on = $(id).classList.toggle('on'); $(id).setAttribute('aria-pressed', on); fn(on); render(); };
  chip('#tStress', on => { viewer.overlay = on; viewer.applyMode(); $('#legend').hidden = !on; });
  chip('#tDeform', on => { viewer.deformScale = on && app.result?.res?.maxDisp ? autoDeform(app.result.res.maxDisp) : 0; toast(on ? `Movement exaggerated ×${viewer.deformScale.toFixed(0)}` : 'True shape'); });
  chip('#tSkins', on => { viewer.hideSkins = !on; });
  $('#bWalk').onclick = () => toggleWalk();
  $('#bWalkExit').onclick = () => toggleWalk(false);
  for (const b of $$('#walkpad [data-w]')) {
    const v = { f: [1, 0], b: [-1, 0], l: [0, -1], r: [0, 1] }[b.dataset.w];
    b.onpointerdown = () => viewer.walkMove(...v);
    b.onpointerup = b.onpointerleave = () => viewer.walkMove(0, 0);
  }
  $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
  const closeApp = () => { $('#appMenu').hidden = true; $('#bApp').setAttribute('aria-expanded', 'false'); };
  $('#bApp').onclick = e => { e.stopPropagation(); const open = $('#appMenu').hidden; $('#exportMenu').hidden = true; $('#appMenu').hidden = !open; $('#bApp').setAttribute('aria-expanded', String(open)); };
  document.addEventListener('click', closeApp);
  for (const b of $$('#appMenu button')) b.addEventListener('click', closeApp);
  const applyTheme = t => {
    document.documentElement.dataset.theme = t;
    $('#bTheme').textContent = t === 'dark' ? 'Light theme' : 'Dark theme';
    document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#23201c' : '#f7f3ea';
    viewer.setTheme(t);
    try { localStorage.setItem('bamboofy.theme', t); } catch {}
  };
  let theme = 'light'; try { theme = localStorage.getItem('bamboofy.theme') || 'light'; } catch {}
  applyTheme(theme);
  $('#bTheme').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('#bNew').onclick = openGallery;
  $('#bOpen').onclick = () => $('#fileIn').click();
  $('#fileIn').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { snapshot(); app.model = validate(JSON.parse(await f.text())); afterLoad(true); toast(`Opened ${app.model.name}`); }
    catch (err) { toast('Could not open: ' + err.message); }
    e.target.value = '';
  };
  $('#bSave').onclick = () => exportAction('json');
  $('#bExport').onclick = e => { e.stopPropagation(); $('#appMenu').hidden = true; $('#exportMenu').hidden = !$('#exportMenu').hidden; };
  document.addEventListener('click', () => { $('#exportMenu').hidden = true; });
  for (const b of $$('#exportMenu button')) b.onclick = () => exportAction(b.dataset.x);
  $('#bKitGo').onclick = openKit;
  for (const b of $$('[data-close]')) b.onclick = () => { const m = b.closest('.modal'); m.hidden = true; if (m.id === 'gallery') maybeTour(); };
  try { const ps = JSON.parse(localStorage.getItem('bamboofy.panels') || '{}'); if (ps.left) setPanel('left', true); if (ps.right) setPanel('right', true); } catch {}
  $('#cLeft').onclick = () => setPanel('left', true);
  $('#cRight').onclick = () => setPanel('right', true);
  $('#eLeft').onclick = () => setPanel('left', false);
  $('#eRight').onclick = () => setPanel('right', false);
  $('#bLeft').onclick = () => togglePanel('left');
  $('#bRight').onclick = () => togglePanel('right');
  $('#bFilm').onclick = () => setFilm(true);
  $('#fExit').onclick = () => setFilm(false);
  $('#fOrbit').onclick = () => { $('#fOrbit').classList.toggle('on'); viewer.controls.autoRotate = $('#fOrbit').classList.contains('on'); };
  $('#fBreak').onclick = runBreak;
  $('#bTour').onclick = startTour;
  $('#tourNext').onclick = () => showTour(tourI + 1);
  $('#tourBack').onclick = () => showTour(tourI - 1);
  $('#tourSkip').onclick = () => showTour(-1);
  window.addEventListener('resize', () => { if (tourI >= 0 && !$('#tour').hidden) showTour(tourI); });
  $('#designName').onchange = e => { app.model.name = e.target.value; save(); };
  renderPalette();
  autoEnhance([$('#left'), $('#right')]);
  document.addEventListener('click', () => $$('.gen .menu-list').forEach(m => m.hidden = true));
  $('#bResetLib').onclick = () => { snapshot(); delete app.model.library; renderLibrary(); commit(); };
  $$('.tabs button[data-tab]').forEach(b => b.onclick = () => {
    $$('.tabs button[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    $$('#left [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  });
  $$('.tools button').forEach(b => b.onclick = () => setTool(b.dataset.tool));
  $('#bBreak').onclick = runBreak;

  window.addEventListener('keyup', e => { if (!school.isOpen && app.tool === 'pole') drawer.key(e); });
  window.addEventListener('keydown', e => {
    if (school.isOpen) return;
    if (e.target.matches('input, select, textarea')) return;
    if (app.tool === 'pole' && $('#tour').hidden && !app.film && drawer.key(e)) { e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); exportAction('json'); return; }
    if (!$('#tour').hidden) { if (k === 'escape') showTour(-1); if (k === 'arrowright' || k === 'enter') showTour(tourI + 1); if (k === 'arrowleft') showTour(tourI - 1); return; }
    if (app.film) { if (k === 'escape' || k === 'h') setFilm(false); if (k === 'b') runBreak(); if (k === 'o') $('#fOrbit').click(); if (k === 'r') { clearBreak(); render(); } return; }
    if (k === 'h') { setFilm(true); return; }
    if (e.key === '[') { togglePanel('left'); return; }
    if (e.key === ']') { togglePanel('right'); return; }
    if (viewer.walk) { if (k === 'escape') toggleWalk(false); return; }
    if (k === 'escape') setTool('select');
    const toolKeys = { v: 'select', p: 'pole', f: 'support', l: 'load', g: 'settle', x: 'delete' };
    if (toolKeys[k]) setTool(toolKeys[k]);
    if (k === '1') $('.seg [data-mode=drafting]').click();
    if (k === '2') $('.seg [data-mode=presence]').click();
    if (k === 's') $('#tStress').click();
    if (k === 'd') $('#tDeform').click();
    if (k === 'k') $('#tSkins').click();
    if (k === 'w') toggleWalk(true);
    if (k === 'b') runBreak();
    if ((k === 'delete' || k === 'backspace') && app.sel) {
      snapshot();
      if (app.sel.kind === 'member') removeMember(app.model, app.sel.id); else removeNode(app.model, app.sel.id);
      app.sel = null; viewer.highlight = null; commit();
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
requestAnimationFrame(() => requestAnimationFrame(splashDone));
