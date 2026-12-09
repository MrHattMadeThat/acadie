import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { STOPS as islandStops, CHAPTERS, OPENING } from './content.js';
import { loadWorldData, buildWorld, heightAt } from './world.js';
import { loadManifest, makeModel } from './models.js';
import { buildScene, VIEWS } from './scene.js';
import { marshStops } from './upheaval-content.js';
import { buildMarsh, marshViews } from './marsh.js';
import { buildCalendar } from './calendar.js';
import { buildExplore } from './explore.js';
import { renderTask, clearTask } from './tasks.js';
import { openSources, openLibrary, close as closeSources } from './source-viewer.js';
import { EXCERPTS } from './sources.js';
import { buildScoreCsv, downloadCsv } from './scores.js';
import { buildJeopardy } from './jeopardy.js';
import './jeopardy.css';
import '@fontsource-variable/fraunces';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './style.css';
import './marsh-mission.css'; // chapter 2 dike mission (marsh.js)

const params = new URLSearchParams(location.search);
const low = params.get('q') === 'low';
const free = params.has('free'); // a teacher can jump to any stop
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const V = (a) => new THREE.Vector3(...a);

// ------------------------------------------------------------------ renderer

const host = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: params.has('capture'), logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = !low;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const labels = new CSS2DRenderer();
Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
host.appendChild(labels.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 30000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.rotateSpeed = 0.6;
controls.enabled = false;

// Keep the stop centred in the space between the panels (the question panel on the right, the calendar on the left).
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  const panel = $('panel'), cal = $('calendar');
  const b = document.body.classList;
  const open = !b.contains('roaming') && !b.contains('collapsed') && !b.contains('titled') && !b.contains('intro') && !b.contains('jeopardy');
  const wide = innerWidth > 820;
  const right = wide && open ? panel.offsetWidth + 24 : 0;
  const maps = $('maps');
  const left = wide && open ? Math.max(!cal.hidden ? cal.offsetWidth + 16 : 0, !maps.hidden ? maps.offsetWidth + 16 : 0) : 0;
  const below = !wide && open ? Math.round(h * 0.56) : 0; // phones: the panel is a bottom sheet
  renderer.setSize(w, h);
  labels.setSize(w, h);
  const cx = (left + (w - right)) / 2, shift = cx - w / 2;
  const W = w + 2 * Math.abs(shift), H = h + below;
  camera.aspect = W / H;
  if (shift || below) camera.setViewOffset(W, H, W / 2 - cx, below, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ------------------------------------------------------------------ world and story

const data = await loadWorldData();
const world = buildWorld(scene, { trees: data.trees, low });
await loadManifest();
const story = await buildScene(scene, makeModel);
world.setPaths(story.paths.segs, story.paths.square);

const pose = (v) => {
  const eye = V(v.eye), look = V(v.look);
  eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + 2, 2);
  return { eye, look };
};
let STOPS = islandStops;
let poses = islandStops.map(s => pose(VIEWS[s.id]));
let marsh;
const inMarsh = () => STOPS === marshStops;
function selectChapter(second) {
  STOPS = second ? marshStops : islandStops;
  if (second && !marsh) marsh = buildMarsh(scene, world.waterMaterial, makeModel('people'));
  if (marsh) marsh.root.visible = second;
  world.terrain.visible = story.explore.root.visible = !second;
  poses = STOPS.map(s => second ? { eye: V(marshViews[s.id].eye), look: V(marshViews[s.id].look) } : pose(VIEWS[s.id]));
  save = loadSave() || { reached: 0, marks: {}, first: {} };
  current = 0;
  const chapter = CHAPTERS[second ? 1 : 0];
  document.title = 'Acadie · ' + chapter.title;
  setInitialHeading($('finish-title'), chapter.title);
  $('finish-idea').textContent = chapter.question;
  $('finish-chapter').textContent = second ? 'The end of chapter 2' : 'The end of chapter 1';
  $('finish-none').textContent = second ? 'Every stop is done. Next: the Loyalists. In 1783, a ship full of them landed right here at St. George.' : 'Every stop is done. Next: who were the Acadians, and how did they live?';
  $('continue-upheaval').hidden = second;
}
function enterMarsh(resume) {
  clearTask();
  selectChapter(true);
  $('finish').hidden = $('title-screen').hidden = true;
  document.body.classList.remove('titled', 'collapsed');
  $('collapse').setAttribute('aria-expanded', 'true');
  world.setEvening(0);
  camera.position.set(55, 34, 75);
  controls.target.set(2, 2, -18);
  camera.lookAt(controls.target);
  goTo(resume ? save.reached : 0);
}

// The calendar card, for stops that show it. Moving the slider turns the whole river through the year.
const calendar = buildCalendar($('calendar'), (m) => { world.setMonth(m); story.setMonth(m); });
function setMonth(m) { world.setMonth(m); story.setMonth(m); calendar.set(m); }
// free roam's clickable buildings, scenes and seasons
const explore = buildExplore({ story, camera, controls, renderer, setMonth, onFocus: (v) => world.setFocus(v) });

// ------------------------------------------------------------------ progress

// chapter 2 was rebuilt on 2026-12-06 with new stops, so it keeps its progress under a new key
const saveKey = () => inMarsh() ? 'acadie-upheaval-v2' : 'acadie-v1';
function loadSave() {
  try { return JSON.parse(localStorage.getItem(saveKey())) || null; } catch { return null; }
}
function store() {
  try { localStorage.setItem(saveKey(), JSON.stringify(save)); } catch { /* private window: progress lasts this visit only */ }
}
let save = loadSave() || { reached: 0, marks: {}, first: {} };
const marksFor = (id) => (save.marks[id] ||= []);
const firstFor = (id) => ((save.first ||= {})[id] ||= []);

function drawChapterIndex() {
  $('chapter-index').replaceChildren(...STOPS.map((stop, i) => {
    const marks = marksFor(stop.id);
    const total = stop.tasks.length;
    const answered = marks.filter(Boolean).length;
    const gold = marks.filter(mark => mark === 'gold').length;
    const tab = document.createElement('button');
    tab.className = 'stop-tab';
    tab.type = 'button';
    tab.textContent = String(i + 1);
    tab.title = `${stop.title} · ${answered}/${total} answered · ${gold} gold`;
    tab.setAttribute('aria-label', `Stop ${i + 1}. ${tab.title}`);
    if (current === i) tab.setAttribute('aria-current', 'step');
    tab.style.setProperty('--answered', `${100 * answered / total}%`);
    tab.style.setProperty('--gold-marks', `${100 * gold / total}%`);
    tab.disabled = !(free || i <= save.reached) || travel != null;
    tab.onclick = () => goTo(i);
    return tab;
  }));
}

function setInitialHeading(heading, title) {
  heading.textContent = title;
  const index = title.charCodeAt(0) - 65;
  if (!(index >= 0 && index < 26)) return;
  const initial = document.createElement('span');
  initial.className = 'initial-tile';
  initial.style.backgroundPosition = `${(index % 7) * 100 / 6}% ${Math.floor(index / 7) * 100 / 3}%`;
  initial.textContent = title[0];
  heading.replaceChildren(initial, title.slice(1));
  heading.setAttribute('aria-label', title);
}

// ------------------------------------------------------------------ the panel

let current = 0, controller = null, arriveAt = null;

// ------------------------------------------------------------------ chapter 2: the stop's own control

// Every source chapter 2 cites, in stop order, for its Sources button and each stop's own.
const sourcesOf = (stops) => [...new Set(stops.flatMap((s) => s.tasks.flatMap((t) => t.sources || [])))];
const marshSourceIds = () => sourcesOf(marshStops);
function marshTools(s, tools) {
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  if (s.tool === 'tide') {
    const label = make('label'), slider = make('input'), status = make('output');
    Object.assign(slider, { type: 'range', min: 0, max: 100, value: s.id === 'farm' ? 20 : 85 });
    slider.setAttribute('aria-label', 'Bay of Fundy tide level');
    const update = () => {
      marsh.setTide(Number(slider.value));
      const high = slider.value >= 48;
      status.textContent = marsh.breach ? (slider.value > 70 ? 'High tide · the sea pours in' : high ? 'The tide is rising' : 'Low tide')
        : high ? 'Higher sea · flap shut' : 'Lower sea · flap opens';
      slider.setAttribute('aria-valuetext', status.textContent);
    };
    slider.oninput = update;
    update();
    label.append('Tide ', slider, status);
    tools.append(label);
  } else if (s.tool === 'years') {
    const row = make('div', 'year-switch'), status = make('output');
    row.append(make('span', null, 'Click a year:'));
    const pick = (y) => {
      marsh.setYear(y);
      row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.year === y)));
      status.textContent = y < 1713 ? 'Ruled by France' : 'Ruled by Britain';
    };
    for (const y of [1700, 1713]) {
      const b = make('button', 'paint-button small', String(y));
      b.type = 'button';
      b.dataset.year = y;
      b.onclick = () => pick(y);
      row.append(b);
    }
    row.append(status);
    tools.append(row);
    pick(1700);
  } else if (s.tool === 'tintamarre') {
    const b = make('button', 'paint-button small', 'Hear the noise 🔊');
    b.type = 'button';
    b.onclick = () => marsh.tintamarre();
    tools.append(b);
  }
  const ids = sourcesOf([s]);
  if (ids.length) {
    const b = make('button', 'paint-button small', ids.length > 1 ? 'Sources for this stop' : 'Source for this stop');
    b.type = 'button';
    b.onclick = () => openSources(ids);
    tools.append(b);
  }
}
// the dike mission (marsh.js) has the camera while it runs; the stop's view comes back after
function marshMissionBegin() {
  glide = null;
  controls.enabled = false;
  $('caption').hidden = true;
  document.body.classList.add('in-mission');
}
function marshMissionEnd() {
  document.body.classList.remove('in-mission');
  $('caption').hidden = !!travel || document.body.classList.contains('titled');
  if (!travel && !document.body.classList.contains('titled')) glideTo(poses[current].eye, poses[current].look);
}

function openStop(i) {
  const s = STOPS[i];
  $('place').textContent = s.place;
  $('intro').textContent = s.intro;
  const tools = $('marsh-tools');
  tools.replaceChildren();
  tools.hidden = !inMarsh();
  if (inMarsh()) marshTools(s, tools);
  $('caption').hidden = false;
  setInitialHeading($('title'), s.title);
  $('step').textContent = `Stop ${i + 1} of ${STOPS.length}`;
  const got = marksFor(s.id);
  let first = s.tasks.findIndex((_, k) => !got[k]);
  if (arriveAt === 'last') first = s.tasks.length - 1;
  arriveAt = null;
  drawChapterIndex();
  tellIntro(s, i, s.tasks.some((_, k) => got[k]), () => {
    if (first < 0) showStopDone(i);
    else showTask(i, first);
    $('task').scrollTop = 0;
  });
}

// The story box reads out a sentence or two at a time, and the question waits until the last one (the user,
// 2026-12-06: students skipped the box and clicked at answers). A stop already read, or already started, shows
// it whole. Stops with a calendar hide the box, so they don't wait.
const readIntros = new Set();
let introToken = 0;
function splitIntro(text) {
  const parts = [];
  for (const piece of text.split(/(?<=[.!?”])\s+(?=[A-Z0-9‘“À-Ý])/)) {
    const prev = parts[parts.length - 1];
    if (prev && /(?:\b[A-Z]|\bSt|\bMr|\bMrs|\bDr|\bp)\.$/.test(prev)) parts[parts.length - 1] = `${prev} ${piece}`;
    else parts.push(piece);
  }
  const pages = [];
  for (const p of parts) {
    const last = pages[pages.length - 1];
    if (last && last.length < 60 && last.length + p.length < 150) pages[pages.length - 1] = `${last} ${p}`;
    else pages.push(p);
  }
  return pages;
}
function tellIntro(s, i, started, start) {
  const token = ++introToken;
  const text = $('intro'), tools = $('marsh-tools'), pages = splitIntro(s.intro);
  document.getElementById('caption-next')?.remove();
  const whole = () => { text.textContent = s.intro; tools.hidden = !inMarsh(); start(); };
  if (s.calendar || started || readIntros.has(s.id) || pages.length < 2) return whole();
  tools.hidden = true;
  clearTask();
  clearItemTags();
  $('count').textContent = '';
  $('next').hidden = true;
  $('source-btn').hidden = true;
  drawNav(i, 0);
  $('fwd').disabled = true;
  $('qdots').querySelectorAll('button').forEach((d) => { d.disabled = true; });
  const wait = document.createElement('p');
  wait.className = 'explain read-first';
  wait.textContent = 'First, read the story in the box. Click Next in the box to keep reading. The question comes after.';
  $('task').replaceChildren(wait);
  const row = document.createElement('div'), n = document.createElement('span'), b = document.createElement('button');
  row.id = 'caption-next';
  row.className = 'caption-next';
  b.type = 'button';
  b.className = 'paint-button small';
  row.append(n, b);
  text.after(row);
  let k = 0;
  const show = () => {
    text.textContent = pages[k];
    n.textContent = `${k + 1} of ${pages.length}`;
    b.textContent = k === pages.length - 1 ? 'To the question ▸' : 'Next ▸';
  };
  b.onclick = () => {
    if (token !== introToken) return;
    if (k < pages.length - 1) { k++; show(); return; }
    readIntros.add(s.id);
    row.remove();
    whole();
  };
  show();
  b.focus({ preventScroll: true });
}

// One label above each 3D part a match question links to.
let itemTags = [];
function clearItemTags() {
  itemTags.forEach(({ tag }) => tag.removeFromParent());
  itemTags = [];
}
function addItemTags(task) {
  clearItemTags();
  if (task.type !== 'match') return;
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3(), top = new THREE.Vector3();
  task.items.forEach((item, k) => {
    const obj = item.pick && story.pickable(item.pick);
    if (!obj) return;
    box.setFromObject(obj, true);
    top.set((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'tag item';
    d.dataset.pick = item.pick;
    d.innerHTML = '<b></b><span></span>';
    d.firstChild.textContent = String(k + 1);
    d.lastChild.textContent = item.label;
    // the name stays readable while the card shows only its number
    d.setAttribute('aria-label', `${k + 1}. ${item.label}`);
    d.title = item.label;
    d.onclick = () => controller?.pick(item.pick);
    const tag = new CSS2DObject(d);
    tag.center.set(0.5, 1.15);
    tag.position.copy(obj.worldToLocal(top.clone()));
    obj.add(tag);
    itemTags.push({ tag, pick: item.pick, el: d });
  });
}
function tagsReact(e) {
  if (e.type === 'select') itemTags.forEach((t) => t.el.classList.toggle('current', t.pick === e.pick));
  if (e.type === 'item-correct') {
    const t = itemTags.find((x) => x.pick === e.pick);
    if (t) { t.el.classList.remove('current'); t.el.classList.add('done'); t.el.lastChild.textContent = e.answer;
      t.el.setAttribute('aria-label', `${t.el.firstChild.textContent}. ${t.el.title}: ${e.answer}`);
      t.el.title += ` · ${e.answer}`;
    }
  }
}
function dropTarget(x, y) {
  const tag = document.elementsFromPoint(x, y).find((e) => e.classList?.contains('item') && e.dataset.pick);
  if (tag) return tag.dataset.pick;
  return pickAt({ clientX: x, clientY: y });
}

function showTask(i, k) {
  const s = STOPS[i];
  $('count').textContent = s.tasks.length > 1 ? `${s.tasks[k].type === 'play' ? 'On the marsh:' : 'Question'} ${k + 1} of ${s.tasks.length}` : '';
  story.react({ type: 'task-start', index: k });
  const next = $('next');
  next.hidden = true;
  const task = s.tasks[k];
  const srcBtn = $('source-btn');
  srcBtn.hidden = true;
  addItemTags(s.tasks[k]);
  drawNav(i, k);
  $('task').scrollTop = 0;
  controller = renderTask($('task'), s.tasks[k], {
    // chapter 2's dike mission (marsh.js) takes the panel for a `play` task
    play(body, fb, t) {
      const h = this;
      return marsh.mission.start(t, { body, fb, camera, done: (r) => h.done(r), onBegin: marshMissionBegin, onEnd: marshMissionEnd });
    },
    emit: (e) => { story.react(e); tagsReact(e); },
    dropTarget,
    month: () => calendar.month,
    done: ({ firstTry, wrong }) => {
      const got = marksFor(s.id);
      if (!got[k]) got[k] = firstTry ? 'gold' : 'white';
      const firstRun = firstFor(s.id);
      if (!firstRun[k]) firstRun[k] = { firstTry: !!firstTry, wrong: typeof wrong === 'number' ? wrong : null };
      store();
      drawChapterIndex();
      story.react({ type: 'task-done', index: k });
      controller = null;
      drawNav(i, k);
      const last = k === s.tasks.length - 1;
      next.textContent = last ? (i === STOPS.length - 1 ? 'Finish the chapter' : 'Next stop →') : 'Next question →';
      next.onclick = () => (last ? leave(i) : showTask(i, k + 1));
      next.hidden = false;
      // the sources behind this answer (sources.js), once it is answered
      const ids = (task.sources || []).filter((id) => EXCERPTS[id]);
      srcBtn.hidden = !ids.length;
      srcBtn.textContent = ids.length > 1 ? '📜 Sources' : '📜 Source';
      srcBtn.onclick = () => openSources(ids);
      next.focus({ preventScroll: true });
    },
  });
}

function showStopDone(i) {
  clearTask();
  clearItemTags();
  $('count').textContent = '';
  const box = $('task');
  box.replaceChildren();
  const p = document.createElement('p');
  p.className = 'explain';
  p.textContent = 'You have finished this stop.';
  const again = document.createElement('button');
  again.className = 'secondary';
  again.type = 'button';
  again.textContent = 'Try these questions again';
  again.onclick = () => showTask(i, 0);
  box.append(p, again);
  $('source-btn').hidden = true;
  const next = $('next');
  next.hidden = false;
  next.textContent = i === STOPS.length - 1 ? 'Finish the chapter' : 'Next stop →';
  next.onclick = () => leave(i);
  controller = null;
  drawNav(i, -1);
}

function drawNav(i, k) {
  const s = STOPS[i], got = marksFor(s.id), n = s.tasks.length;
  const prev = $('prev'), fwd = $('fwd');
  prev.disabled = k === 0 && i === 0;
  prev.onclick = () => {
    if (k === -1) showTask(i, n - 1);
    else if (k > 0) showTask(i, k - 1);
    else { arriveAt = 'last'; goTo(i - 1); }
  };
  const answered = k === -1 || !!got[k];
  fwd.disabled = !answered || (k === -1 && i === STOPS.length - 1);
  fwd.onclick = () => (k >= 0 && k < n - 1 ? showTask(i, k + 1) : leave(i));
  fwd.title = k >= 0 && k < n - 1 ? 'Next question' : 'Next stop';
  $('qdots').replaceChildren(...s.tasks.map((_, j) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = `qdot ${got[j] || ''}${j === k ? ' here' : ''}`;
    d.setAttribute('aria-label', `Question ${j + 1}${got[j] ? ', answered' : ''}`);
    d.onclick = () => showTask(i, j);
    return d;
  }));
}

function leave(i) {
  if (i === STOPS.length - 1) return finish();
  save.reached = Math.max(save.reached, i + 1);
  store();
  goTo(i + 1);
}

// ------------------------------------------------------------------ travel

let travel = null;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function goTo(i, instant = false) {
  if (travel) return;
  clearTask();
  clearItemTags();
  $('caption').hidden = true;
  $('calendar').hidden = true;
  closeMaps();
  closeSources();
  $('source-btn').hidden = true;
  glide = null;
  $('maps-btn').hidden = true;
  const from = { eye: camera.position.clone(), look: controls.target.clone() };
  const to = poses[i];
  const dist = from.eye.distanceTo(to.eye);
  const dur = instant ? 0 : reducedMotion ? 0.6 : Math.min(7, 2.4 + dist / 160);
  travel = { from, to, i, t: 0, dur, dist, monthFrom: world.month, monthTo: STOPS[i].month };
  controls.enabled = false;
  document.body.classList.add('travelling');
  if (!inMarsh()) story.setStop(STOPS[i].id, STOPS[i].month);
  else { marsh.mission.stop(); marsh.setStop(STOPS[i].id, STOPS[i].year); }
  drawChapterIndex();
}

const tmpEye = new THREE.Vector3(), tmpLook = new THREE.Vector3();
function stepTravel(dt) {
  const tr = travel;
  tr.t = tr.dur ? Math.min(1, tr.t + dt / tr.dur) : 1;
  const k = ease(tr.t);
  tmpEye.lerpVectors(tr.from.eye, tr.to.eye, k);
  tmpEye.y += Math.sin(Math.PI * k) * Math.min(220, 6 + tr.dist * 0.12); // rise up and glide over
  if (!inMarsh()) tmpEye.y = Math.max(tmpEye.y, heightAt(tmpEye.x, tmpEye.z) + 4);
  tmpLook.lerpVectors(tr.from.look, tr.to.look, k);
  camera.position.copy(tmpEye);
  controls.target.copy(tmpLook);
  camera.lookAt(tmpLook);
  // the year turns on the way (whole months only, so the scene doesn't flicker)
  const m = Math.round(THREE.MathUtils.lerp(tr.monthFrom, tr.monthTo, k));
  if (m !== world.month) setMonth(m);
  world.setFocus(tmpLook);
  if (tr.t >= 1) arrive(tr.i);
}

function arrive(i) {
  travel = null;
  current = i;
  const s = STOPS[i];
  if (inMarsh()) marsh.setStop(s.id, s.year);
  $('maps-btn').hidden = inMarsh() || s.id === 'acadie';
  setMonth(s.month);
  $('calendar').hidden = !s.calendar;
  document.body.classList.toggle('with-calendar', !!s.calendar);
  resize();
  const { eye, look } = poses[i];
  camera.position.copy(eye);
  controls.target.copy(look);
  const d = eye.distanceTo(look);
  controls.minDistance = d * 0.4;
  controls.maxDistance = d * 1.8;
  // turn all the way round, as many times as you like (2026-11-18, the user: no wall at the sides)
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.update();
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 1.45;
  controls.enabled = true;
  document.body.classList.remove('travelling');
  world.setFocus(look);
  openStop(i);
}

// ------------------------------------------------------------------ clicking things in the scene

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downAt = null;
function pickAt(ev) {
  if (travel || inMarsh()) return null;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = story.picks.map((n) => story.pickable(n)).filter((o) => o && o.visible);
  for (const hit of ray.intersectObjects(objs, true)) {
    for (let o = hit.object; o; o = o.parent) if (story.picks.includes(o.name)) return o.name;
  }
  return null;
}
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const name = pickAt(e);
  if (name && controller && !explore.on) controller.pick(name);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) return;
  if (explore.on) return; // free roam sets its own cursor
  renderer.domElement.style.cursor = controller && pickAt(e) ? 'pointer' : '';
});

// ------------------------------------------------------------------ the opening: up the river from the bay

const LINES = OPENING.map((text, k) => ({ text, at: 0.8 + k * 3.6, hold: 3.0 }));
const FLIGHT = reducedMotion ? 2 : 16;
let intro = null;
function startIntro() {
  intro = { t: 0 };
  document.body.classList.add('intro');
  $('skip').hidden = false;
  story.setStop(STOPS[0].id, STOPS[0].month);
  setMonth(STOPS[0].month);
}
function stepIntro(dt) {
  const t = (intro.t += dt);
  const k = ease(Math.min(1, t / FLIGHT));
  const o = VIEWS.opening;
  tmpEye.lerpVectors(V(o.eye), poses[0].eye, k);
  tmpLook.lerpVectors(V(o.look), poses[0].look, Math.min(1, k * 1.3));
  camera.position.copy(tmpEye);
  controls.target.copy(tmpLook);
  camera.lookAt(tmpLook);
  world.setEvening(Math.max(0, 0.7 - t / 6));
  world.setFocus(tmpLook);
  const line = LINES.findLast((l) => t >= l.at);
  const el = $('opening-line');
  if (line) {
    if (el.textContent !== line.text) el.textContent = line.text;
    const fade = (x) => Math.min(1, Math.max(0, x / 0.8));
    el.style.opacity = String(fade(t - line.at) * fade(line.at + line.hold - t));
  }
  if (t >= Math.max(FLIGHT, LINES.at(-1).at + LINES.at(-1).hold) + 0.2) endIntro();
}
function endIntro() {
  intro = null;
  $('opening-line').style.opacity = '0';
  $('skip').hidden = true;
  document.body.classList.remove('intro');
  world.setEvening(0);
  arrive(0);
}

// ------------------------------------------------------------------ title and finish

function start(fresh) {
  if (fresh) { save = { reached: 0, marks: {}, first: {} }; store(); }
  $('title-screen').hidden = true;
  document.body.classList.remove('titled');
  world.setEvening(0);
  const i = Math.min(save.reached, STOPS.length - 1);
  if (!inMarsh() && i === 0 && !marksFor(STOPS[0].id).some(Boolean)) startIntro();
  else goTo(i);
}

function finish() {
  clearTask();
  const all = STOPS.flatMap((s) => marksFor(s.id));
  const gold = all.filter((b) => b === 'gold').length;
  const total = STOPS.reduce((n, s) => n + s.tasks.length, 0);
  $('finish-count').textContent = `${all.filter(Boolean).length} of ${total} questions answered. ${gold} right on the first try.`;
  const list = $('finish-review');
  list.replaceChildren();
  STOPS.forEach((s, i) => {
    const whites = marksFor(s.id).filter((b) => b === 'white').length;
    if (!whites) return;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'linkish';
    b.textContent = s.title;
    b.onclick = () => { $('finish').hidden = true; save.marks[s.id] = []; store(); goTo(i); };
    li.append(b, document.createTextNode(` · ${whites} to try again`));
    list.append(li);
  });
  $('finish-none').hidden = list.children.length > 0;
  $('student-name').value = '';
  $('score-status').textContent = '';
  $('score-status').className = 'score-status';
  $('finish').hidden = false;
}

function exportScores() {
  const input = $('student-name');
  const status = $('score-status');
  const name = input.value.trim();
  if (!name) {
    status.textContent = 'Type your name first so your teacher knows whose file it is.';
    status.className = 'score-status bad';
    input.focus();
    return;
  }
  const second = inMarsh();
  const { filename, csv } = buildScoreCsv({
    studentName: name,
    chapter: CHAPTERS[second ? 1 : 0],
    chapterNumber: second ? 2 : 1,
    stops: STOPS,
    save,
  });
  downloadCsv(filename, csv);
  status.textContent = `Saved ${filename}. Upload it to your Teams assignment.`;
  status.className = 'score-status good';
}

// ------------------------------------------------------------------ Champlain's maps

// Two maps from Champlain's Voyages (1613), beside the scene. While one is open, its letters show on the 3D island.
const MAPS = {
  map: {
    src: 'maps/champlain-island-1613.webp',
    alt: 'Champlain’s 1613 map of St. Croix Island, with a class grid of columns A to F and rows 1 to 4',
    note: 'Champlain, Les Voyages (1613). North is to the right (the fleur-de-lis on the compass), so west is at the top. ' +
      'His river is drawn much narrower than it really is. P is the Rivière des Etechemins: the French name for the people ' +
      'of this river. Source gallica.bnf.fr / BnF.',
  },
  plan: {
    src: 'maps/champlain-habitation-1613.jpg',
    alt: 'Champlain’s 1613 plan of the habitation on St. Croix Island, with lettered buildings and gardens',
    note: 'Champlain, Les Voyages (1613). His plan of the habitation, drawn here with its top to the west. ' +
      'A is the house of the Sieur de Mons; P is where Champlain lodged. The real buildings were probably plainer.',
  },
};
let mapShown = null;
// While a map is open the camera looks down on the island turned the way Champlain drew it: west at the top. On his
// island map his north is about 27 degrees off true north (scripts/champlain-fit.mjs), so that view turns with it.
const MAP_VIEWS = {
  map: { look: [5, 0, -40], up: [-0.889, -0.459], dist: 400, height: 560 },
  plan: { look: [-23.5, 9, -111.5], up: [-0.974, 0.226], dist: 40, height: 185 }, // the middle of the habitation (plan() in scene.js)
};
let mapReturn = null, glide = null;
function glideTo(eye, look) {
  glide = { t: 0, fromEye: camera.position.clone(), fromLook: controls.target.clone(), eye: eye.clone(), look: look.clone() };
  controls.enabled = false;
}
function stepGlide(dt) {
  glide.t = Math.min(1, glide.t + dt / (reducedMotion ? 0.2 : 1.2));
  const k = ease(glide.t);
  camera.position.lerpVectors(glide.fromEye, glide.eye, k);
  controls.target.lerpVectors(glide.fromLook, glide.look, k);
  camera.lookAt(controls.target);
  if (glide.t >= 1) {
    glide = null;
    controls.enabled = true;
    const d = camera.position.distanceTo(controls.target);
    controls.minDistance = Math.min(controls.minDistance, d * 0.4);
    controls.maxDistance = Math.max(controls.maxDistance, d * 1.8);
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0;
    controls.update();
  }
}
function mapView(which) {
  const v = MAP_VIEWS[which];
  const look = V(v.look);
  return { eye: new THREE.Vector3(look.x - v.up[0] * v.dist, look.y + v.height, look.z - v.up[1] * v.dist), look };
}
function showMap(which) {
  if (travel) return;
  if (!mapShown) mapReturn = { eye: camera.position.clone(), look: controls.target.clone() };
  const view = mapView(which);
  glideTo(view.eye, view.look);
  mapShown = which;
  const m = MAPS[which];
  $('maps-img').src = m.src;
  $('maps-img').alt = m.alt;
  $('maps-note').textContent = m.note;
  document.querySelectorAll('.maps-tabs [data-map]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.map === which)));
  $('maps').hidden = false;
  document.body.classList.add('with-maps');
  $('maps-btn').setAttribute('aria-expanded', 'true');
  story.setLetters(which);
  resize();
}
function closeMaps() {
  if (!mapShown) return;
  mapShown = null;
  if (mapReturn && !travel) glideTo(mapReturn.eye, mapReturn.look);
  mapReturn = null;
  if (travel) glide = null;
  $('maps').hidden = true;
  document.body.classList.remove('with-maps');
  $('maps-btn').setAttribute('aria-expanded', 'false');
  story.setLetters(null);
  resize();
}
$('maps-btn').onclick = () => (mapShown ? closeMaps() : showMap('map'));
$('maps-close').onclick = closeMaps;
$('sources-btn').onclick = () => inMarsh() ? openSources(marshSourceIds()) : openLibrary();
$('enter-upheaval').onclick = () => enterMarsh(true);
$('continue-upheaval').onclick = () => enterMarsh(false);
$('roam-sources').onclick = openLibrary;
document.querySelectorAll('.maps-tabs [data-map]').forEach((b) => { b.onclick = () => showMap(b.dataset.map); });

// Explore the live island without entering a lesson or touching the chapter save.
const roamBack = $('roam-back');
const orbitSurface = renderer.domElement;
$('roam').onclick = () => {
  $('title-screen').hidden = true;
  document.body.classList.replace('titled', 'roaming');
  $('roam-tools').hidden = false;
  const island = STOPS.find(s => s.id === 'island');
  story.setStop(island.id, island.month);
  explore.start(); // summer 1604, and the season switch
  world.setEvening(0);
  const view = pose(VIEWS.island);
  camera.position.copy(view.eye);
  controls.target.copy(view.look);
  controls.enabled = controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.minDistance = 6;
  controls.maxDistance = 1800;
  controls.maxPolarAngle = Math.PI * .47;
  controls.minAzimuthAngle = -Infinity; // no limit on turning round (a stop's limits don't carry over)
  controls.maxAzimuthAngle = Infinity;
  controls.minPolarAngle = 0;
  // the move keys are handled below (roamKeys), anywhere on the page, so OrbitControls doesn't listen for them too
  orbitSurface.tabIndex = 0;
  orbitSurface.setAttribute('aria-label', 'Explore the island. W A S D or the arrow keys move, Q and E turn.');
  controls.update();
  resize();
  orbitSurface.focus();
};
controls.addEventListener('change', () => {
  if (controls.enablePan) world.setFocus(controls.target);
});
roamBack.onclick = () => {
  explore.stop();
  held.clear();
  keyVel.set(0, 0, 0);
  orbitSurface.removeAttribute('tabindex');
  orbitSurface.removeAttribute('aria-label');
  controls.enabled = controls.enablePan = false;
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  $('roam-tools').hidden = true;
  document.body.classList.remove('roaming');
  showTitle();
  $('roam').focus();
};

// The title screen, with the river at dusk behind it. Progress stays saved: Carry on picks up at the furthest stop,
// and Start over shows once there is anything to start over from.
function showTitle() {
  selectChapter(false);
  controls.target.copy(tv.look);
  camera.position.copy(tv.eye);
  camera.lookAt(tv.look);
  world.setFocus(tv.look);
  story.setStop('trade', 0);
  setMonth(0);
  world.setEvening(.75);
  $('title-screen').hidden = false;
  document.body.classList.add('titled');
  $('restart').hidden = !loadSave();
  $('start').textContent = save.reached > 0 ? 'Carry on' : 'Sail up the river';
  resize();
}

// Menu (top bar): leave the questions for the title screen, even mid-flight (the opening, a glide between stops, or
// the glide to a map), so nothing is left half done.
function backToTitle() {
  if (intro) {
    intro = null;
    $('opening-line').style.opacity = '0';
    $('skip').hidden = true;
    document.body.classList.remove('intro');
  }
  closeMaps();
  closeSources();
  travel = null;
  glide = null;
  document.body.classList.remove('travelling', 'with-calendar');
  clearTask();
  clearItemTags();
  controller = null;
  for (const id of ['caption', 'calendar', 'maps-btn', 'source-btn', 'next', 'finish']) $(id).hidden = true;
  controls.enabled = false;
  showTitle();
  drawChapterIndex();
  $('start').focus();
}
$('title-btn').onclick = backToTitle;

// ------------------------------------------------------------------ Class Jeopardy (jeopardy.js)

// The board sits over the chapter's world; a picture clue flies the camera to one of the chapter's stops.
const JP_BACKDROP = { island: 'plan', upheaval: 'village' };
function jpWorld(id, stopId, when) {
  const second = id === 'upheaval';
  if (inMarsh() !== second) selectChapter(second);
  const i = STOPS.findIndex((s) => s.id === stopId);
  const s = STOPS[i];
  if (second) { marsh.mission.stop(); marsh.setStop(s.id, when ?? s.year); }
  else { story.setStop(s.id, when ?? s.month); setMonth(when ?? s.month); }
  world.setEvening(0);
  glideTo(poses[i].eye, poses[i].look);
}
const jeopardy = buildJeopardy($('jeopardy'), {
  setChapter: (id) => jpWorld(id, JP_BACKDROP[id]),
  showScene: (id, sc) => jpWorld(id, sc.stop, id === 'upheaval' ? sc.year : sc.month),
  exit: () => {
    jeopardy.close();
    glide = null;
    controls.enabled = false;
    document.body.classList.remove('jeopardy');
    showTitle();
    $('jeopardy-btn').focus();
  },
});
$('jeopardy-btn').onclick = () => {
  $('title-screen').hidden = true;
  document.body.classList.replace('titled', 'jeopardy');
  resize();
  jeopardy.open();
};

// ------------------------------------------------------------------ free roam: keys to move over the island

// W A S D or the arrow keys slide the view over the ground the way the camera faces; Q and E turn round the spot
// being looked at; Shift goes faster. Speed grows with the distance to that spot, so close up is slow and a view from
// high up crosses the river quickly. The view stays over the board and the camera above the ground.
const MOVE = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyD: [0, 1], ArrowRight: [0, 1], KeyA: [0, -1], ArrowLeft: [0, -1] };
const TURN = { KeyQ: 1, KeyE: -1 };
const BOARD = 600; // metres each way from the island that the look-at spot may go
const held = new Set();
let fast = false;
const typing = (el) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
addEventListener('keydown', (e) => {
  fast = e.shiftKey;
  if (!(e.code in MOVE || e.code in TURN) || !document.body.classList.contains('roaming')) return;
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  if (document.querySelector('.sv-backdrop:not([hidden])')) return; // the source viewer is open over the scene
  // inside the building card the arrow keys still scroll it
  if (e.code.startsWith('Arrow') && e.target instanceof Element && e.target.closest('#explore')) return;
  held.add(e.code);
  e.preventDefault();
});
addEventListener('keyup', (e) => { fast = e.shiftKey; held.delete(e.code); });
addEventListener('blur', () => held.clear()); // a key let go in another window would otherwise stick

const keyVel = new THREE.Vector3(), ahead = new THREE.Vector3(), aside = new THREE.Vector3(), want = new THREE.Vector3();
const lastTarget = new THREE.Vector3(), nudge = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function roamKeys(dt) {
  lastTarget.copy(controls.target);
  if (explore.gliding) { keyVel.set(0, 0, 0); return; }
  let f = 0, s = 0, turn = 0;
  for (const code of held) { if (MOVE[code]) { f += MOVE[code][0]; s += MOVE[code][1]; } turn += TURN[code] || 0; }
  // ahead = the way the camera faces, flat on the ground (looking straight down, the top of the screen)
  camera.getWorldDirection(ahead).setY(0);
  if (ahead.lengthSq() < 1e-4) ahead.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
  ahead.normalize();
  aside.set(-ahead.z, 0, ahead.x); // to the right
  const dist = camera.position.distanceTo(controls.target);
  const speed = THREE.MathUtils.clamp(dist * 0.5, 3, 400) * (fast ? 2.5 : 1);
  want.copy(ahead).multiplyScalar(f).addScaledVector(aside, s);
  if (want.lengthSq() > 0) want.setLength(speed);
  keyVel.lerp(want, 1 - Math.exp(-dt * 8)); // ease in and out
  if (keyVel.lengthSq() < 0.01 && !want.lengthSq()) keyVel.set(0, 0, 0);
  controls.target.addScaledVector(keyVel, dt);
  camera.position.addScaledVector(keyVel, dt);
  if (turn) {
    nudge.subVectors(camera.position, controls.target).applyAxisAngle(UP, turn * 1.3 * dt);
    camera.position.addVectors(controls.target, nudge);
  }
}
function keepOnBoard(dt) {
  const t = controls.target, c = camera.position;
  nudge.set(THREE.MathUtils.clamp(t.x, -BOARD, BOARD) - t.x, 0, THREE.MathUtils.clamp(t.z, -BOARD, BOARD) - t.z);
  // once the spot slides over the map (keys or right-drag), it rides the ground: up hills, down to the water
  if (Math.hypot(t.x - lastTarget.x, t.z - lastTarget.z) > 1e-3) {
    const goal = Math.max(heightAt(t.x, t.z), 0.5) + 1;
    nudge.y = (goal - t.y) * (1 - Math.exp(-dt * 3));
  }
  t.add(nudge);
  c.add(nudge);
  const floor = Math.max(heightAt(c.x, c.z), 3) + 2; // above the ground, and above high water (+2.9 m)
  if (c.y < floor) c.y = floor;
}

const chapter = CHAPTERS[0];
setInitialHeading($('chapter-title'), chapter.title);
setInitialHeading($('finish-title'), chapter.title);
$('big-idea').textContent = chapter.question;
$('finish-idea').textContent = chapter.question;
$('start').onclick = () => start(false);
$('restart').onclick = () => start(true);
$('restart').hidden = !loadSave();
$('start').textContent = save.reached > 0 ? 'Carry on' : 'Sail up the river';
$('skip').onclick = () => { if (intro) endIntro(); };
$('again').onclick = () => { $('student-name').value = ''; $('finish').hidden = true; start(true); };
$('download-scores').onclick = exportScores;
$('student-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); exportScores(); } });
$('collapse').onclick = () => {
  document.body.classList.toggle('collapsed');
  $('collapse').setAttribute('aria-expanded', String(!document.body.classList.contains('collapsed')));
  resize();
};

// ------------------------------------------------------------------ loop

const clock = new THREE.Clock();
let t = 0;
resize();
const tv = pose(VIEWS.title);
camera.position.copy(tv.eye);
controls.target.copy(tv.look);
camera.lookAt(tv.look);
story.setStop('trade', 0);
setMonth(0);
world.setEvening(0.75);
world.setFocus(tv.look);
drawChapterIndex();
document.body.classList.remove('loading');

if (params.get('chapter') === 'upheaval') selectChapter(true);
const jump = STOPS.findIndex((s) => s.id === params.get('stop'));
if (jump < 0 && inMarsh()) enterMarsh(true);
if (jump >= 0) { $('title-screen').hidden = true; document.body.classList.remove('titled'); world.setEvening(0); if (!inMarsh()) story.setStop(STOPS[jump].id, STOPS[jump].month); arrive(jump); }

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  if (intro) stepIntro(dt);
  else if (travel) stepTravel(dt);
  else if (inMarsh() && marsh.mission.active) { /* the dike mission has the camera (marsh.update) */ }
  else if (glide) stepGlide(dt);
  else if (document.body.classList.contains('titled')) {
    camera.position.copy(tv.eye).add(new THREE.Vector3(Math.sin(t * 0.05) * 30, 0, 0));
    camera.lookAt(tv.look);
  } else if (document.body.classList.contains('roaming')) {
    roamKeys(dt);
    controls.update();
    keepOnBoard(dt);
  } else controls.update();
  // the tide runs faster on the calendar, so the ice can be seen moving
  // (only at that stop: not on the title screen or in free roam after leaving it by Menu)
  const atStop = !document.body.classList.contains('titled') && !document.body.classList.contains('roaming') && !document.body.classList.contains('jeopardy');
  world.tick(t, dt, camera, atStop && STOPS[current]?.calendar && !travel ? 4 : 1);
  if (!inMarsh()) {
    explore.update(dt, t);
    story.update(dt, t, world.tide(), camera);
  } else marsh.update(dt, t, camera);
  renderer.render(scene, camera);
  labels.render(scene, camera);
});

// for checks in the browser console
window.acadie = { jeopardy, get marsh() { return marsh; }, renderer, scene, explore, goTo, arrive, setMonth, story, world, poses, camera, controls, render: () => renderer.render(scene, camera), get current() { return current; }, get save() { return save; } };
