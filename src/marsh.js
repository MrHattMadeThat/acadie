import * as THREE from 'three';
import { Crowd } from './people.js';
import { house, chapel, garden, squareTree, barrel, woodpile, codFlake, ship, shallop } from './french.js';

// Chapter 2's world: one illustrative Fundy marsh village, seen through the years (docs/UPHEAVAL_PLAN.md), and a
// New Brunswick coast cove for the return. Nothing here is mapped from a real place: the camera views and the
// buildings are a teaching landscape, the events are the class reading's.
//
// setStop(id, year) decides what shows. The years: ~1700 the village at work; 1713+ a Boston trading ship;
// 1755.7 soldiers at the church; 1755.8 the fleet in the basin and the houses burning; 1756 ruins;
// 1759 New England houses, the storm breach, Acadian prisoners mending it; 1764+ the coast; today flags and tintamarre.
// Positions are metres: east +x, the sea to the south (+z), the marsh behind the dike, the village on a low terrace.

export const marshViews = {
  tide: { eye: [6, 5, 11], look: [0, 1.7, 0] },
  forest: { eye: [60, 6.5, -38], look: [70, 3.5, -64] },
  village: { eye: [-30, 12, 12], look: [-54, 2, -16] },
  born: { eye: [-42, 4.6, -17], look: [-48, 2.8, -28] },
  rulers: { eye: [-62, 20, 62], look: [0, 2, -22] },
  middle: { eye: [12, 9, -12], look: [-20, 3, -34] },
  church: { eye: [-3, 5, -29], look: [-16, 6.5, -51] },
  ships: { eye: [34, 16, 118], look: [-10, 3, -24] },
  howknow: { eye: [-2, 7, -17], look: [-22, 2.5, -36] },
  farm: { eye: [-38, 11, 14], look: [-58, 1.5, -12] },
  home: { eye: [458, 8, 16], look: [482, 3, -16] },
  still: { eye: [502, 7, 14], look: [488, 3.5, -20] },
};

// ------------------------------------------------------------------ the ground

const GX = -58;                      // the gap in the dike: the mission builds it, the 1759 storm breaks it
const COAST = 380;                   // east of this is the New Brunswick cove
const ridge = (x) => -3 + 2 * Math.sin(x * 0.04);
const shore = (x) => -2 + 5 * Math.sin(x * 0.031);
const sm = (a, b, v) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let breach = 0;                      // 0 the dike is whole, 1 the gap is open

function marshGround(x, z) {
  const d = z - ridge(x);
  const flat = 1.1 + 0.12 * Math.sin(x * 0.12) * Math.cos(z * 0.17);
  const ditch = Math.max(0, 1 - Math.abs(x) / 2) * sm(-30, -25, z);
  const hill = Math.max(0, -z - 55) * (0.16 + 0.09 * Math.sin(x * 0.025) + 0.05 * Math.cos(z * 0.041));
  const terrace = 1.05 * sm(-21, -29, z) * (1 - sm(95, 130, x)); // the village sits above the marsh fields
  const gap = breach * (1 - sm(3, 6, Math.abs(x - GX)));
  if (d > 3) return Math.max(-3.5, 0.15 - (d - 3) * 0.26) - ditch * 0.5 - gap * 0.4;
  const dike = Math.max(0, 2.7 - Math.abs(d) * 0.68) * (1 - gap);
  return flat + dike + hill + terrace - ditch * (d < -4 ? 1.15 : 0.1) - gap * 0.6 * sm(-6, -2, d);
}
function coastGround(x, z) {
  const d = z - shore(x);
  if (d > 4) return Math.max(-3.5, 0.2 - (d - 4) * 0.3);
  const bump = 0.3 * Math.sin(x * 0.1) * Math.cos(z * 0.13);
  return THREE.MathUtils.lerp(1.9 + bump + Math.max(0, -d) * 0.04 + Math.max(0, -d - 40) * 0.12, 0.2, sm(-1, 4, d));
}
export function ground(x, z) {
  const k = sm(COAST - 80, COAST - 20, x);
  return k <= 0 ? marshGround(x, z) : k >= 1 ? coastGround(x, z) : THREE.MathUtils.lerp(marshGround(x, z), coastGround(x, z), k);
}

// the Acadian flag (1884): blue, white and red, with the gold star in the blue
function flagTexture() {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 64;
  const g = c.getContext('2d');
  [['#1d3f94', 0], ['#ffffff', 32], ['#d0202f', 64]].forEach(([col, x]) => { g.fillStyle = col; g.fillRect(x, 0, 32, 64); });
  g.fillStyle = '#f3c614';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 4.5 : 11, a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(16 + r * Math.cos(a), 17 + r * Math.sin(a));
  }
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildMarsh(scene, waterMaterial, peopleModel) {
  const root = new THREE.Group();
  root.name = 'Fundy marsh';
  scene.add(root);
  const material = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });
  const put = (object, x, y, z) => { object.position.set(x, y, z); root.add(object); return object; };
  const place = (object, x, z, angle = 0) => { object.rotation.y = angle; return put(object, x, ground(x, z), z); };
  function box(w, h, d, color, x, y, z, parent = root) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? material(color) : color);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // ---------------------------------------------------------------- land and sea

  const range = (a, b, step) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
  const xs = [-1900, -650, -260, -140, ...range(-110, 110, 1), 150, 220, 290, 340, ...range(370, 610, 1.5), 700, 1100, 1900];
  const zs = [-1100, -650, -330, -210, -145, -110, -90, ...range(-75, 45, 1), 70, 140, 500];
  const positions = new Float32Array(xs.length * zs.length * 3), colors = [], indices = [];
  const c = new THREE.Color();
  for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
    const coast = x > COAST - 50;
    const d = coast ? z - shore(x) : z - ridge(x);
    if (coast) c.set(d > 1.5 ? '#a99472' : d > -1 ? '#8d8a5c' : '#5f7a48');
    else c.set(d > 2 ? '#957c61' : d > -4 ? '#84904d' : z < -70 ? '#536e4c' : z < -22 ? '#8a9b58' : '#97a85c');
    if (!coast && z < -24 && z > -40 && Math.abs(z + 27 + 1.8 * Math.sin(x * 0.085)) < 1.3) c.set('#ad946b'); // the village lane
    c.multiplyScalar(0.95 + 0.04 * Math.sin(x * 0.63 + z * 1.8) + 0.06 * Math.cos(x * 0.14 - z * 0.19));
    colors.push(c.r, c.g, c.b);
    const a = j * xs.length + i;
    if (i && j) indices.push(a - xs.length - 1, a - 1, a, a - xs.length - 1, a, a - xs.length);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  function shapeLand() {
    let n = 0;
    for (const z of zs) for (const x of xs) { positions[n++] = x; positions[n++] = ground(x, z); positions[n++] = z; }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  shapeLand();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  land.receiveShadow = true;
  root.add(land);
  function setBreach(v) {
    if (v === breach) return;
    breach = v;
    shapeLand();
  }

  const sea = put(new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000).rotateX(-Math.PI / 2), waterMaterial), 0, 1, 1498);
  sea.renderOrder = 1;
  // the sea in the field, through the 1759 breach
  const flood = put(new THREE.Mesh(new THREE.PlaneGeometry(200, 22).rotateX(-Math.PI / 2), waterMaterial), -10, 1, -14);
  flood.visible = false;
  flood.renderOrder = 1;

  // ---------------------------------------------------------------- the aboiteau (stop 1)

  box(1.3, 0.08, 24, '#5d9296', 0, 0.26, -17);
  box(1.72, 0.22, 2.7, '#62503b', 0, 0.37, 0.95);
  for (const x of [-0.78, 0.78]) box(0.18, 1.55, 2.7, '#685039', x, 1.05, 0.95);
  box(1.8, 0.23, 2.7, '#7c6040', 0, 1.88, 0.95);
  const hinge = put(new THREE.Group(), 0, 1.76, 2.33);
  for (let i = 0; i < 5; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.275, 1.22, 0.13), material(i % 2 ? '#806745' : '#977650'));
    plank.position.set((i - 2) * 0.28, -0.61, 0);
    hinge.add(plank);
  }
  for (const y of [-0.23, -1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.47, 0.12, 0.12), material('#443a30'));
    brace.position.set(0, y, 0.11);
    hinge.add(brace);
  }
  const stream = box(0.95, 0.035, 2.8, '#a8c6bf', 0, 0.47, 3.74);
  stream.rotation.x = 0.18;

  // ---------------------------------------------------------------- the dike the mission builds (GX)

  // Sod courses filling the gap, from the creek bed to the top of the dike.
  const COURSES = 7;
  const sodMat = material('#6f6a3c'), sodTop = material('#7c8c46');
  const wall = new THREE.Group();
  wall.name = 'new dike';
  root.add(wall);
  const zr = ridge(GX);
  const courses = [];
  for (let k = 0; k < COURSES; k++) {
    const y0 = 0.45 + k * 0.5, y1 = y0 + 0.5;
    const half = Math.max(0.6, (2.7 - (y1 - 1.1)) / 0.68 + 0.6);
    const m = box(12, 0.5, half * 2, k === COURSES - 1 ? sodTop : sodMat, GX, (y0 + y1) / 2, zr, wall);
    m.visible = false;
    courses.push(m);
  }
  // the aboiteau for the new dike: a long timber pipe with its flap at the sea end
  const pipe = new THREE.Group();
  pipe.name = 'aboiteau timber';
  box(0.8, 0.8, 9, '#6b5238', 0, 0.4, 0, pipe);
  box(0.9, 0.9, 0.12, '#8a6c47', 0, 0.45, 4.56, pipe);
  root.add(pipe);
  const PIPE_FROM = new THREE.Vector3(GX + 9, 0, zr - 13), PIPE_TO = new THREE.Vector3(GX, 0.35, zr);
  const sodPile = new THREE.Group();
  sodPile.name = 'sod pile';
  for (let i = 0; i < 9; i++) box(0.9, 0.35, 0.6, i % 3 ? sodMat : sodTop, (i % 3) * 0.95 - 0.95, 0.18 + Math.floor(i / 3) * 0.36, (i % 2) * 0.2, sodPile);
  const PILE = [GX - 8, zr - 14];
  place(sodPile, PILE[0], PILE[1], 0.3);

  // ---------------------------------------------------------------- the village

  const village = new THREE.Group();
  root.add(village);
  const lots = [];
  for (let i = 0; i < 6; i++) {
    const x = -48 + i * 16, z = -31 - (i % 2) * 8;
    const h = house({ w: 6 + (i % 3), d: 4, h: 2.5, roof: 0.62 });
    h.rotation.y = 0.15 * Math.cos(i);
    h.position.set(x, ground(x, z), z);
    village.add(h);
    const props = [woodpile(1), barrel()];
    props[0].position.set(x + 4, ground(x + 4, z + 1), z + 1);
    props[1].position.set(x - 3, ground(x - 3, z + 3), z + 3);
    village.add(...props);
    lots.push({ x, z, house: h, props });
  }
  // keep each house's own materials, so a burnt one can darken without touching the rest
  for (const lot of lots) lot.house.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.userData.color = o.material.color.clone(); } });

  // the church: bigger than the chapel, with a belfry
  const church = chapel();
  church.scale.set(1.5, 1.35, 1.4);
  const CHURCH = [-16, -51];
  place(church, CHURCH[0], CHURCH[1], 0.05);
  const belfry = new THREE.Group();
  box(1.6, 2.4, 1.6, '#efe6d4', 0, 1.2, 0, belfry);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 4).rotateY(Math.PI / 4), material('#5d4c3c'));
  spire.position.y = 3.7;
  belfry.add(spire);
  belfry.position.set(-2.4, 6.3, 0);
  church.add(belfry);

  // fields on the marsh: peas (the garden rows) and wheat
  for (const x of [-40, -22]) place(garden(12, 12, 6, (dx, dz) => ground(x + dx, -14 + dz) - ground(x, -14)), x, -14);
  const blades = [], shades = [];
  const rand = (i, k) => THREE.MathUtils.euclideanModulo(Math.sin(i * 127.1 + k * 311.7) * 43758.5453, 1);
  for (let i = 1; i <= 9000; i++) {
    const wheat = i < 5000;
    const x = wheat ? 5 + rand(i, 1) * 26 : (rand(i, 1) - 0.5) * 200;
    const z = wheat ? -21 + rand(i, 2) * 12 : ridge(x) + (rand(i, 2) - 0.5) * 4.2;
    const y = ground(x, z) - 0.045, h = (wheat ? 0.65 : 0.22) + rand(i, 3) * 0.24, w = 0.04 + rand(i, 4) * 0.035;
    blades.push(x - w, y, z, x + w, y, z, x + 0.09, y + h, z + 0.05);
    const shade = new THREE.Color(wheat ? '#d4b46a' : '#788641').multiplyScalar(0.75 + rand(i, 5) * 0.4);
    for (let k = 0; k < 3; k++) shades.push(shade.r, shade.g, shade.b);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  const grass = new THREE.Mesh(grassGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  root.add(grass);

  // cows on the marsh (the reading: they kept cows)
  const cows = new THREE.Group();
  root.add(cows);
  for (let i = 0; i < 8; i++) {
    const cow = new THREE.Group();
    const hide = material(['#5b3a26', '#2d2925', '#8a5a36', '#ece6da'][i % 4]);
    box(1.5, 0.75, 0.62, hide, 0, 1.0, 0, cow);
    box(0.42, 0.42, 0.36, hide, 0.92, 1.18, 0, cow).rotation.z = -0.5;
    for (const [lx, lz] of [[0.55, 0.22], [0.55, -0.22], [-0.55, 0.22], [-0.55, -0.22]]) box(0.14, 0.66, 0.14, hide, lx, 0.33, lz, cow);
    const x = -104 + (i % 4) * 6 + rand(i, 7) * 3, z = -9 - Math.floor(i / 4) * 6 - rand(i, 8) * 3;
    place(cow, x, z, rand(i, 9) * 6);
    cows.add(cow);
  }

  // trees: one instanced mesh per part of the tree, for the woods, the orchard and the coast
  const treeModel = squareTree();
  const treeParts = [];
  treeModel.traverse((o) => { if (o.isMesh) treeParts.push(o); });
  function forest(spots, name) {
    const group = new THREE.Group();
    group.name = name;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const part of treeParts) {
      const inst = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
      inst.castShadow = true;
      spots.forEach(([x, z, scale, turn], k) => inst.setMatrixAt(k, m4.compose(p.set(x, ground(x, z) - 0.1, z), q.setFromAxisAngle(up, turn), s.setScalar(scale))));
      group.add(inst);
    }
    root.add(group);
    return group;
  }
  const clearing = (x, z) => Math.hypot(x - 70, z + 64) < 16 || (x > 45 && x < 90 && z > -62); // the forest stop's clearing
  const woods = [];
  for (let i = 0; i < 260; i++) {
    const x = 330 * Math.sin(i * 18.53) - 60, z = -60 - (i % 13) * 7 + 5 * Math.cos(i * 2.17);
    if (x < COAST - 80 && !clearing(x, z)) woods.push([x, z, 0.9 + (i % 7) * 0.11, i * 2.4]);
  }
  forest(woods, 'woods');
  const orchardSpots = [];
  for (let i = 0; i < 12; i++) orchardSpots.push([-82 + (i % 4) * 5, -27 - Math.floor(i / 4) * 5, 0.58, i * 2.4]);
  forest(orchardSpots, 'orchard');
  // apples in the fall
  const apples = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), material('#b3261e', { roughness: 0.6 }), orchardSpots.length * 14);
  {
    const m4 = new THREE.Matrix4();
    let n = 0;
    for (const [x, z] of orchardSpots) for (let k = 0; k < 14; k++) {
      const a = k * 2.4, r = 0.9 + rand(n, 3) * 1.1;
      apples.setMatrixAt(n++, m4.makeTranslation(x + Math.cos(a) * r, ground(x, z) + 2.6 + rand(n, 4) * 1.6, z + Math.sin(a) * r));
    }
  }
  root.add(apples);

  // stumps: the forest stop's clearing (stumps take years to rot), and the coast clearing after 1764
  function stumps(spots) {
    const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.38, 0.5, 7), material('#7a5e42'), spots.length);
    const m4 = new THREE.Matrix4();
    spots.forEach(([x, z], k) => inst.setMatrixAt(k, m4.makeTranslation(x, ground(x, z) + 0.2, z)));
    inst.castShadow = true;
    root.add(inst);
    return inst;
  }
  const forestStumps = [];
  for (let i = 0; i < 14; i++) forestStumps.push([70 + 9 * Math.sin(i * 2.1) * (0.4 + (i % 3) * 0.3), -64 + 7 * Math.cos(i * 1.7) * (0.4 + (i % 4) * 0.2)]);
  stumps(forestStumps);
  const fallen = box(0.5, 0.5, 9, '#6e553b', 64, ground(64, -60) + 0.3, -60);
  fallen.rotation.y = 1.1;

  // ---------------------------------------------------------------- 1713 to 1755: the Boston trader

  const trader = ship({ length: 18 });
  trader.scale.setScalar(0.8);
  trader.userData.flag.visible = false; // Champlain's French flag: not on a Boston ship
  put(trader, -26, 0, 30).rotation.y = -0.4;

  // ---------------------------------------------------------------- 1755: the fleet, the fires

  const fleet = new THREE.Group();
  root.add(fleet);
  [[-70, 70, 0.3], [-20, 84, -0.2], [30, 74, 0.5], [72, 96, 0.1], [-48, 118, -0.4]].forEach(([x, z, r]) => {
    const s = ship({ length: 22 });
    s.position.set(x, 0, z);
    s.rotation.y = r;
    s.userData.flag.visible = false; // the stern flag is Champlain's, as he drew it in 1613
    fleet.add(s);
  });
  // fire in the burning houses, and smoke from every one of them
  const fireMat = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85 });
  const fires = lots.map((lot) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 6), fireMat);
    f.position.set(lot.x, lot.house.position.y + 1.3, lot.z);
    f.visible = false;
    root.add(f);
    return f;
  });
  const PUFFS = 26;
  const smokeGeo = new THREE.IcosahedronGeometry(1, 1);
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#4a4744', transparent: true, opacity: 0.55, roughness: 1, depthWrite: false });
  const smoke = new THREE.InstancedMesh(smokeGeo, smokeMat, lots.length * PUFFS);
  smoke.visible = false;
  smoke.frustumCulled = false;
  root.add(smoke);

  // ---------------------------------------------------------------- 1759: the newcomers' houses

  const newcomers = new THREE.Group();
  root.add(newcomers);
  [0, 2, 5].forEach((k) => {
    const lot = lots[k];
    lot.replaced = true;
    const h = house({ w: 7.5, d: 5, h: 4.6, roof: 0.75, tint: '#d9d2c4' });
    h.position.set(lot.x + 1, ground(lot.x + 1, lot.z - 3), lot.z - 3);
    newcomers.add(h);
  });

  // ---------------------------------------------------------------- the New Brunswick coast

  const coast = new THREE.Group();
  root.add(coast);
  const HOME = [482, -18];
  const coastSpots = [];
  for (let x = COAST + 10; x < 600; x += 7) for (let z = -130; z < 10; z += 7) {
    const jx = x + 3 * Math.sin(z * 1.3 + x), jz = z + 3 * Math.cos(x * 0.7 + z);
    if (jz > shore(jx) - 7) continue;
    if (Math.hypot(jx - HOME[0], (jz - HOME[1]) * 1.3) < 30) continue;
    coastSpots.push([jx, jz, 0.85 + rand(x, z) * 0.4, x * z]);
  }
  forest(coastSpots, 'coast woods');
  const coastStumps = [];
  for (let i = 0; i < 18; i++) coastStumps.push([HOME[0] - 14 + (i % 6) * 5 + 1.5 * Math.sin(i), HOME[1] - 6 - Math.floor(i / 6) * 6 + Math.cos(i * 3)]);
  stumps(coastStumps);
  // 1764 on: a new log house, a small field, a fish flake, a boat on the beach
  const logHouse = house({ w: 6, d: 4.2, h: 2.3, roof: 0.6, tint: '#9c7a58' });
  place(logHouse, HOME[0], HOME[1], 0.1);
  coast.add(logHouse);
  const flake = codFlake(5);
  place(flake, HOME[0] + 12, shore(HOME[0] + 12) - 6, 0.2);
  coast.add(flake);
  const boat = shallop();
  boat.position.set(HOME[0] + 20, 0, shore(HOME[0] + 20) + 5);
  boat.rotation.y = 1.3;
  coast.add(boat);
  const smallField = garden(10, 8, 5, (dx, dz) => ground(HOME[0] - 12 + dx, HOME[1] + 4 + dz) - ground(HOME[0] - 12, HOME[1] + 4));
  place(smallField, HOME[0] - 12, HOME[1] + 4);
  coast.add(smallField);
  // today: painted houses, flags on poles and on the houses
  const today = new THREE.Group();
  root.add(today);
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 });
  const flags = [];
  function flag(x, z, height) {
    const g = new THREE.Group();
    box(0.08, height, 0.08, '#e9e6df', 0, height / 2, 0, g);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1, 6, 1).translate(0.78, 0, 0), flagMat);
    cloth.position.y = height - 0.55;
    g.add(cloth);
    flags.push(cloth);
    place(g, x, z, 0.4);
    today.add(g);
  }
  [['#3f74b8', 474, -22], ['#e0c33c', 491, -24], ['#c9473d', 506, -18], ['#f1efe8', 462, -14]].forEach(([tint, x, z], k) => {
    const h = house({ w: 7, d: 5, h: 2.8, roof: 0.7, tint });
    place(h, x, z, -0.1 + k * 0.08);
    today.add(h);
    flag(x - 2.5 + k, z + 4, 5.5);
  });
  box(26, 0.06, 4, '#6b6a66', 488, ground(488, -9) + 0.05, -9, today); // the street the noise goes down

  // ---------------------------------------------------------------- people

  let crowd = null, currentStop = 'tide', currentYear = 1700;
  const groups = {};
  const skin = ['#e2b48c', '#d5a47d', '#c99a74', '#efc7a4'];
  const coats = ['#885340', '#596b75', '#6e6449', '#7a4e3a', '#4f5d4b', '#8a7a5a'];
  function person(group, spec, i) {
    const kind = spec.kind ?? 'man';
    const f = crowd.add({
      kind, action: 'idle', heading: 0, hat: kind === 'man' ? 'felt' : kind === 'woman' ? 'bonnet' : null, ...spec,
      colors: { coat: coats[i % coats.length], dress: '#766250', legs: '#514332', skin: skin[i % skin.length], hair: '#563b2b', hat: '#554736', ...spec.colors },
    });
    if (!f) return null;
    f.base = { x: f.x, z: f.z, action: f.action, heading: f.heading };
    (groups[group] ||= []).push(f);
    return f;
  }
  peopleModel.then((model) => {
    crowd = new Crowd(64, model);
    root.add(crowd.group);
    let n = 0;
    const add = (group, list) => list.forEach((spec) => person(group, spec, n++));
    // 1700: work on the marsh and in the village
    add('farmers', [
      { x: 9, z: -10, action: 'idle', heading: 2.6 }, { x: 14, z: -15, kind: 'woman', action: 'hoe', tool: 'hoe' },
      { x: 22, z: -12, action: 'mow', tool: 'scythe', heading: 1.2 }, { x: -38, z: -12, kind: 'woman', action: 'hoe', tool: 'hoe', heading: 3 },
      { x: -25, z: -27, kind: 'boy', action: 'idle' }, { x: -29, z: -26, kind: 'woman', action: 'chat', heading: 1.4 },
      { x: -27, z: -25, action: 'chat', heading: -1.6 }, { x: -92, z: -12, kind: 'girl', action: 'idle', heading: 2 },
    ]);
    // the forest stop: one man and his axe, against a whole forest
    add('axe', [{ x: 66, z: -61, action: 'chop', tool: 'axe', heading: -0.9 }, { x: 73, z: -66, kind: 'boy', action: 'idle', heading: -2 }]);
    // the village stop: apples in the fall
    add('pickers', [
      { x: -80.5, z: -26, kind: 'woman', action: 'reach', tool: 'basket', heading: 3 }, { x: -71.5, z: -31.5, action: 'reach', heading: 0.4 },
      { x: -76, z: -29.5, kind: 'girl', action: 'idle', tool: 'basket', heading: -1 },
    ]);
    // three generations at one house (stop "born")
    add('family', [
      { x: -50.5, z: -27.3, action: 'idle', heading: 0.6, colors: { hair: '#cfcac2' } },
      { x: -49.2, z: -26.6, kind: 'woman', action: 'chat', heading: 0.3, colors: { hair: '#d6d1ca' } },
      { x: -47.5, z: -26.8, action: 'chat', heading: -0.3 }, { x: -46.3, z: -27.5, kind: 'woman', action: 'idle', heading: -0.6 },
      { x: -48.4, z: -25.2, kind: 'boy', action: 'idle', heading: 0.2 }, { x: -46.9, z: -25.4, kind: 'girl', action: 'wave', heading: 0.4 },
    ]);
    // 5 September 1755: soldiers at the church doors (no one is shown being forced: the reading tells it)
    const red = { coat: '#9b2a24', legs: '#e8e2d2', hat: '#1f1d1b' };
    add('soldiers', [-3, -1.5, 0, 1.5, 3].map((dx, k) => ({ x: CHURCH[0] + dx, z: CHURCH[1] + 5.2, heading: k === 2 ? 0 : (dx < 0 ? 0.4 : -0.4), hat: 'top', colors: red })));
    // 1759: Acadian prisoners mend the breach, with a guard; a newcomer looks on from the field edge
    add('mending', [
      { x: GX - 4, z: zr - 3, action: 'carry', tool: 'crate', heading: 1.6 }, { x: GX + 4.5, z: zr - 2, action: 'hoe', tool: 'hoe', heading: -1.6 },
      { x: GX + 6, z: zr - 6, action: 'shoulder', tool: 'sack', heading: 3 },
      { x: GX - 7, z: zr - 9, heading: 0.6, hat: 'top', colors: red }, { x: GX + 14, z: -24, action: 'point', heading: -2.5, hat: 'monmouth', colors: { coat: '#3b3f46' } },
    ]);
    // after 1764: starting over on the coast
    add('settlers', [
      { x: HOME[0] - 12, z: HOME[1] - 12, action: 'chop', tool: 'axe', heading: -0.5 }, { x: HOME[0] + 12, z: shore(HOME[0] + 12) - 7.5, action: 'reach', heading: 0.2 },
      { x: HOME[0] - 11, z: HOME[1] + 4, kind: 'woman', action: 'hoe', tool: 'hoe', heading: 1 }, { x: HOME[0] + 2, z: HOME[1] + 4, kind: 'girl', action: 'idle', heading: 0.5 },
      { x: HOME[0] + 4, z: HOME[1] + 3, kind: 'boy', action: 'carry', tool: 'logs', heading: -1.5 },
    ]);
    // today, 15 August: the tintamarre, with pots and horns, in the flag's colours
    const bright = ['#1d3f94', '#ffffff', '#d0202f', '#f3c614'];
    add('tintamarre', Array.from({ length: 16 }, (_, k) => ({
      x: 478 + (k % 8) * 2.6 + Math.sin(k) * 0.6, z: -9.6 + Math.floor(k / 8) * 1.4 + Math.cos(k * 2) * 0.4,
      kind: ['man', 'woman', 'girl', 'boy'][k % 4], action: k % 3 ? 'shake' : 'wave', tool: k % 3 ? 'bucket' : null, hat: null,
      heading: 1.57 + Math.sin(k) * 0.5,
      colors: { coat: bright[k % 4], dress: bright[(k + 1) % 4], legs: '#33404f', hair: ['#563b2b', '#2a2320', '#a37a4a', '#cfcac2'][k % 4] },
    })));
    // the mission's people: you and three neighbours
    add('dike', [
      { x: PILE[0] + 2, z: PILE[1] + 2, action: 'idle', heading: 2.6, hat: 'cap', colors: { coat: '#9a3b2b' } },
      { x: PILE[0] - 2, z: PILE[1] + 1, action: 'idle' }, { x: PILE[0], z: PILE[1] - 2, kind: 'woman', action: 'idle' }, { x: PILE[0] + 4, z: PILE[1] - 1, action: 'idle' },
    ]);
    apply();
  });

  // ---------------------------------------------------------------- what shows when

  let tide = 0, missionOn = false, burning = false;
  function show(name, on) { for (const f of groups[name] || []) f.hidden = !on; }
  function apply() {
    const id = currentStop, y = currentYear;
    const acadian = y < 1755.5, fire = id === 'ships', ruins = y >= 1755.75 && y < 1764;
    village.visible = y < 1764;
    for (const lot of lots) {
      // a burnt house: blackened walls, half their height, no roof, no chimney; gone where a newcomer built
      lot.house.visible = !(lot.replaced && y >= 1759);
      lot.house.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name.endsWith('_roof') || o.name.endsWith('_chimney') || !o.name) o.visible = !ruins;
        else o.material.color.copy(o.userData.color).multiplyScalar(ruins ? 0.22 : 1);
        if (o.name.endsWith('_walls')) o.scale.y = ruins ? 0.5 : 1;
      });
      lot.props.forEach((p) => { p.visible = !ruins; });
    }
    burning = fire;
    fires.forEach((f) => { f.visible = fire; });
    smoke.visible = fire;
    fleet.visible = id === 'ships';
    trader.visible = y >= 1713 && y < 1755;
    newcomers.visible = y >= 1759 && y < 1764;
    cows.visible = grass.visible = acadian;
    apples.visible = id === 'village';
    setBreach(id === 'farm' || missionOn ? 1 : 0);
    courses.forEach((m) => { m.visible = false; });
    pipe.visible = missionOn;
    if (missionOn) mission.place();
    flood.visible = false;
    coast.visible = y >= 1764;
    logHouse.visible = y < 2000;
    today.visible = y >= 2000;
    if (!crowd) return;
    show('farmers', acadian && !['born', 'forest'].includes(id) && !missionOn);
    show('axe', id === 'forest');
    show('pickers', id === 'village');
    show('family', id === 'born');
    show('soldiers', id === 'church');
    show('mending', id === 'farm');
    show('settlers', id === 'home');
    show('tintamarre', id === 'still');
    show('dike', missionOn);
    for (const f of groups.dike || []) Object.assign(f, f.base, { dest: null });
  }
  function setStop(id, year) {
    currentStop = id;
    currentYear = year ?? currentYear;
    if (id !== 'tide' && id !== 'farm') setTide(id === 'ships' || id === 'home' || id === 'still' ? 70 : 60);
    apply();
  }
  function setYear(year) { currentYear = year; apply(); }

  function setTide(value) {
    tide = -0.85 + value * 0.027;
    sea.position.y = tide;
    stream.visible = tide < 0.46;
    hinge.rotation.x = -1.18 * THREE.MathUtils.clamp((0.46 - tide) / 0.8, 0, 1);
    trader.position.y = fleet.position.y = tide - 0.2;
    boat.position.y = Math.max(-0.4, tide);
    // through the breach the sea runs into the field, and only drains as far as the gap's floor
    const open = breach && !courses[COURSES - 1].visible;
    flood.visible = open && tide > 0.8;
    flood.position.y = Math.max(0.8, tide);
  }
  setTide(85);

  // ---------------------------------------------------------------- the dike mission

  const mission = buildDikeMission();
  function buildDikeMission() {
    const STEPS = [
      { id: 'pipe', label: 'Help roll the aboiteau into the gap' },
      { id: 'sod', label: 'Carry sod to the wall' },
      { id: 'tide', label: 'Watch the tide come in' },
    ];
    // Words are made up; the facts are the reading's and Dièreville's (pages 77-78: shared work, days repaid).
    const LINES = {
      start: [['A neighbour', 'Every family sends someone. A dike is too big a job for one family.']],
      pipe: [['A neighbour', 'The flap faces the sea. It only opens one way.']],
      sod: [['A neighbour', 'Cut the sod from the marsh and stack it tight.'], ['A neighbour', 'Alone, this would take all summer.'],
        ['A neighbour', 'You help me today, and I help you next week.']],
      done: [['A neighbour', 'Now the rain washes the salt out. In a few years, this is a field.']],
    };
    const TRIPS = 4, LOADS = COURSES * 2;
    let m = null;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const caption = el('div', 'mission-caption');
    caption.hidden = true;
    document.getElementById('stage')?.append(caption);

    function say(list) {
      if (!m) return;
      m.lines.push(...list);
    }
    function drawSteps() {
      m.ui.steps.replaceChildren(...STEPS.map((s, k) => {
        const li = el('li', k < m.step ? 'done' : k === m.step && m.live ? 'now' : '');
        const label = s.id === 'sod' && k === m.step ? `${s.label} (${m.trips} of ${TRIPS})` : s.label;
        li.append(el('span', 'mark', k < m.step ? '✓' : String(k + 1)), el('span', null, label));
        return li;
      }));
    }
    function go(f, x, z, then, action = 'walk') {
      f.dest = { x, z, then };
      f.action = action;
    }
    function walk(f, dt, speed) {
      if (!f.dest) return;
      const dx = f.dest.x - f.x, dz = f.dest.z - f.z, d = Math.hypot(dx, dz), step = speed * dt;
      if (d <= step) {
        f.x = f.dest.x; f.z = f.dest.z;
        const then = f.dest.then;
        f.dest = null;
        f.action = 'idle';
        then?.();
        return;
      }
      f.x += (dx / d) * step; f.z += (dz / d) * step;
      f.heading = Math.atan2(dx, dz);
    }
    const wallSpot = (k) => [GX - 4 + (k % 4) * 2.6, zr - 3.2];
    function deliver() {
      // your last load closes the wall: the neighbours' blocks are in by then, whatever the count
      m.loads = m.trips >= TRIPS ? LOADS : Math.min(LOADS, m.loads + 1);
      // the top course waits for your last load: the wall is done when your part is done
      const cap = m.trips >= TRIPS ? COURSES : COURSES - 1;
      courses.forEach((c, k) => { c.visible = k < Math.min(cap, Math.floor(m.loads / 2)); });
    }
    function neighbourLoop(f, k) {
      if (!m || m.step !== 1) return;
      go(f, PILE[0] + (k - 1) * 1.2, PILE[1] + 1, () => {
        crowd.setTool(f, 'crate');
        setTimeout(() => {
          if (!m || m.step !== 1) return;
          go(f, ...wallSpot(k + 1), () => { crowd.setTool(f, null); deliver(); setTimeout(() => neighbourLoop(f, k), 400 + k * 300); }, 'carry');
        }, 300);
      });
    }
    function trip() {
      if (m.busy || m.step !== 1 || m.trips >= TRIPS) return;
      m.busy = true;
      const you = groups.dike[0];
      go(you, PILE[0] + 1.6, PILE[1] + 1.2, () => {
        crowd.setTool(you, 'crate');
        go(you, ...wallSpot(0), () => {
          crowd.setTool(you, null);
          m.trips++;
          deliver();
          m.busy = false;
          if (m.trips === 2) say([LINES.sod[1]]);
          if (m.trips === 3) say([LINES.sod[2]]);
          if (m.trips >= TRIPS) next();
          drawSteps();
        }, 'carry');
      });
    }
    function next() {
      m.step++;
      drawSteps();
      if (m.step === 1) {
        say([LINES.pipe[0], LINES.sod[0]]);
        m.ui.hint.textContent = 'Click the sod pile to fetch a block. Your neighbours carry too.';
        groups.dike.slice(1).forEach((f, k) => neighbourLoop(f, k));
      } else if (m.step === 2) {
        m.ui.hint.textContent = 'The tide is coming in. Watch the wall and the flap.';
        groups.dike.slice(1).forEach((f) => { crowd.setTool(f, null); go(f, f.base.x, f.base.z); });
        m.tideT = 0;
      } else if (m.step === 3) finish();
    }
    function finish() {
      m.live = false;
      say(LINES.done);
      m.ui.hint.textContent = '';
      m.ui.watch.remove();
      m.fb.solved(m.watched ? 'Watched.' : 'Done.', 'The whole village built the dikes together, one sod block at a time. The flap on the aboiteau keeps the sea out.');
      m.done({ firstTry: !m.watched });
      const mine = m;
      setTimeout(() => { if (m === mine) stop(); }, 4200);
    }
    function start(task, { body, fb, done, onBegin, onEnd, camera }) {
      stop();
      const ui = { steps: el('ol', 'mission-steps'), hint: el('p', 'mission-keys'), row: el('div', 'mission-actions') };
      ui.go = document.createElement('button');
      ui.go.type = 'button';
      ui.go.className = 'paint-button primary';
      ui.go.textContent = 'Start';
      ui.watch = document.createElement('button');
      ui.watch.type = 'button';
      ui.watch.className = 'paint-button small mission-watch';
      ui.watch.textContent = 'Watch it';
      ui.row.append(ui.go, ui.watch);
      ui.hint.textContent = 'You will click to work. Played: gold. Watched: white.';
      body.append(ui.steps, ui.hint, ui.row);
      m = { ui, fb, done, onEnd, camera, step: 0, trips: 0, loads: 0, live: false, watched: false, busy: false, lines: [], line: null, lineT: 0, auto: 0, tideT: -1, pipeT: -1 };
      drawSteps();
      const begin = (watch) => {
        m.live = true;
        m.watched = m.watching = watch;
        ui.go.remove();
        if (watch) { ui.watch.textContent = 'Let me play'; fb.say('Watching. Click the sod pile any time to take over.'); }
        onBegin();
        missionOn = true;
        apply();
        setTide(30);
        say(LINES.start);
        m.ui.hint.textContent = 'Click the aboiteau timber lying on the marsh.';
        drawSteps();
      };
      ui.go.onclick = () => begin(false);
      ui.watch.onclick = () => {
        if (!m.live) return begin(true);
        m.auto = 0;
        m.watching = !m.watching;
        m.watched ||= m.watching;
        ui.watch.textContent = m.watching ? 'Let me play' : 'Watch it';
      };
      const mine = m;
      return { stop: () => { if (m === mine) stop(); } };
    }
    function stop() {
      if (!m) return;
      const was = m;
      m = null;
      caption.hidden = true;
      if (missionOn) {
        missionOn = false;
        apply();
        setTide(60);
        for (const f of groups.dike || []) crowd.setTool(f, null);
        was.onEnd?.();
      }
    }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function click(ev, camera, canvas) {
      if (!m?.live) return false;
      const r = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (m.watching) { m.watching = false; m.ui.watch.textContent = 'Watch it'; }
      if (m.step === 0 && ray.intersectObject(pipe, true).length) { roll(); return true; }
      if (m.step === 1 && ray.intersectObject(sodPile, true).length) { trip(); return true; }
      return false;
    }
    function roll() {
      if (m.pipeT >= 0) return;
      const [you, helper] = groups.dike;
      go(you, PIPE_FROM.x - 1.5, PIPE_FROM.z, () => { m.pipeT = 0; });
      go(helper, PIPE_FROM.x + 1.5, PIPE_FROM.z);
    }
    const eyeWant = new THREE.Vector3(GX + 16, 11, zr - 22), lookWant = new THREE.Vector3(GX - 2, 1.5, zr - 5);
    function update(dt, t) {
      if (!m) return;
      const speed = m.watching ? 2.4 : 1;
      const step = dt * speed;
      if (m.live && m.camera) {
        const k = 1 - Math.exp(-dt * 1.6);
        m.camera.position.lerp(eyeWant, k);
        m.lookAt = (m.lookAt || lookWant.clone()).lerp(lookWant, k);
        m.camera.lookAt(m.lookAt);
      }
      for (const f of groups.dike || []) walk(f, step, 2.3);
      // the timber slides into the creek bed
      if (m.pipeT >= 0 && m.step === 0) {
        m.pipeT = Math.min(1, m.pipeT + step / 3);
        pipe.position.lerpVectors(PIPE_FROM, PIPE_TO, sm(0, 1, m.pipeT));
        pipe.position.y = THREE.MathUtils.lerp(ground(PIPE_FROM.x, PIPE_FROM.z), PIPE_TO.y, sm(0, 1, m.pipeT));
        pipe.rotation.y = THREE.MathUtils.lerp(-0.9, 0, sm(0, 1, m.pipeT));
        const [you, helper] = groups.dike;
        you.x = pipe.position.x - 1.4; you.z = pipe.position.z - 2; you.action = 'push'; you.heading = Math.PI * 0.2;
        helper.x = pipe.position.x + 1.4; helper.z = pipe.position.z - 2; helper.action = 'push'; helper.heading = Math.PI * 0.2;
        if (m.pipeT >= 1) { you.action = helper.action = 'idle'; m.pipeT = 2; next(); }
      }
      // the tide rises against the finished wall
      if (m.step === 2 && m.tideT >= 0) {
        m.tideT = Math.min(1, m.tideT + step / 7);
        setTide(30 + 68 * sm(0, 1, m.tideT));
        if (m.tideT >= 1) { m.tideT = -1; next(); }
      }
      // Watch it: the autopilot clicks for you, a beat after each thing is ready
      if (m.watching && m.live) {
        m.auto += step;
        if (m.auto > 1) {
          m.auto = 0;
          if (m.step === 0) roll();
          else if (m.step === 1) trip();
        }
      }
      // one line at a time, in the caption strip
      if (m.line) { m.lineT -= dt; if (m.lineT <= 0) { m.line = null; caption.hidden = true; } }
      if (!m.line && m.lines.length) {
        m.line = m.lines.shift();
        m.lineT = Math.min(5.5, 2.4 + m.line[1].length * 0.05);
        caption.replaceChildren(el('b', null, `${m.line[0]}: `), document.createTextNode(m.line[1]));
        caption.hidden = false;
      }
    }
    return {
      start, stop, update, click,
      place() { pipe.position.copy(PIPE_FROM); pipe.position.y = ground(PIPE_FROM.x, PIPE_FROM.z); pipe.rotation.y = -0.9; },
      get active() { return !!m?.live; },
      get state() { return m && { step: STEPS[m.step]?.id ?? 'done', trips: m.trips, loads: m.loads, watching: !!m.watching }; },
      auto() { if (m?.live) { m.watching = m.watched = true; } },
    };
  }

  // ---------------------------------------------------------------- tintamarre: pots and horns, a few seconds

  let audio = null;
  function tintamarre() {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const ac = audio, now = ac.currentTime, out = ac.createGain();
    out.gain.value = 0.22;
    out.connect(ac.destination);
    const noise = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.05));
    for (let i = 0; i < 26; i++) { // pots: a noisy hit through a ringing band
      const t0 = now + i * 0.16 + Math.random() * 0.07;
      const src = ac.createBufferSource(), band = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noise;
      band.type = 'bandpass'; band.frequency.value = 900 + Math.random() * 2600; band.Q.value = 9;
      g.gain.value = 0.8;
      src.connect(band).connect(g).connect(out);
      src.start(t0);
    }
    for (let i = 0; i < 5; i++) { // horns
      const t0 = now + 0.3 + i * 0.75, o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = [311, 370, 277, 415, 330][i];
      lp.type = 'lowpass'; lp.frequency.value = 1400;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.25, t0 + 0.04); g.gain.setValueAtTime(0.25, t0 + 0.42); g.gain.linearRampToValueAtTime(0, t0 + 0.5);
      o.connect(lp).connect(g).connect(out);
      o.start(t0); o.stop(t0 + 0.55);
    }
  }

  // ---------------------------------------------------------------- every frame

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  function update(dt, t, camera) {
    mission.update(dt, t);
    if (crowd) crowd.update(dt, t, { camera, groundY: ground });
    trader.rotation.z = fleet.rotation.z = Math.sin(t * 0.6) * 0.01;
    boat.rotation.z = Math.sin(t * 0.75) * 0.014;
    if (today.visible) flags.forEach((f, k) => { f.rotation.y = Math.sin(t * 2.1 + k) * 0.25; });
    if (burning) {
      fires.forEach((f, k) => { f.scale.set(1, 0.8 + 0.25 * Math.sin(t * 9 + k * 2), 1); });
      let n = 0;
      lots.forEach((lot, k) => {
        for (let i = 0; i < PUFFS; i++) {
          const u = (t * 0.07 + i / PUFFS + k * 0.13) % 1;
          const drift = u * 26;
          pv.set(lot.x + drift * 0.7 + Math.sin(i * 3 + k) * u * 3, lot.house.position.y + 2 + u * 30, lot.z + drift * 0.25);
          smoke.setMatrixAt(n++, m4.compose(pv, q, sv.setScalar(0.8 + u * 5)));
        }
      });
      smoke.instanceMatrix.needsUpdate = true;
    }
  }

  return { root, setTide, setStop, setYear, update, mission, tintamarre, get breach() { return breach; }, get year() { return currentYear; } };
}
