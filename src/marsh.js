import * as THREE from 'three';
import { Crowd } from './people.js';
import { house, chapel, shallop, garden, squareTree, barrel, woodpile, codFlake } from './french.js';

// A teaching landscape of a Fundy marsh. Camera positions and building locations are illustrative.
export const marshViews = {
  tide: { eye: [6, 5, 11], look: [0, 1.7, 0] },
  book: { eye: [24, 13, 8], look: [11, 1, -19] },
  rule: { eye: [-17, 8, -12], look: [-30, 4, -29] },
  oath: { eye: [-3, 10, -12], look: [-21, 4, -37] },
  dates: { eye: [-2, 8, -26], look: [-16, 6, -47] },
  witness: { eye: [36, 9, -4], look: [34, 1, 16] },
  map: { eye: [55, 46, 37], look: [0, 1, -24] },
  return: { eye: [69, 10, 5], look: [61, 5, -21] },
};

const ridge = x => -3 + 2 * Math.sin(x * .04);
const distance = (x,z) => z - ridge(x);
function ground(x,z) {
  const d = distance(x,z);
  const flat = 1.1 + .12 * Math.sin(x*.12) * Math.cos(z*.17);
  const ditch = Math.max(0, 1 - Math.abs(x)/2) * Math.max(0, Math.min(1,(z+30)/5));
  const hill = Math.max(0,-z-55) * (.16 + .09*Math.sin(x*.025) + .05*Math.cos(z*.041));
  if (d > 3) return Math.max(-3.5, .15 - (d-3)*.26) - ditch*.5;
  return flat + Math.max(0, 2.7 - Math.abs(d)*.68) + hill - ditch*(d < -4 ? 1.15 : .1);
}
export function buildMarsh(scene, waterMaterial, peopleModel) {
  const root = new THREE.Group();
  root.name = 'Fundy marsh';
  scene.add(root);
  const material = color => new THREE.MeshStandardMaterial({color, roughness: .95});
  const put = (object,x,y,z) => { object.position.set(x,y,z); root.add(object); return object; };
  const place = (object,x,z,angle=0) => { object.rotation.y = angle; return put(object,x,ground(x,z),z); };
  function box(w,h,d,color,x,y,z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));
    mesh.castShadow = mesh.receiveShadow = true;
    return put(mesh,x,y,z);
  }
  // Fine spacing across the ditch and dike, coarser triangles towards the wooded horizon.
  const xs = [-1900,-650,-260,...Array.from({length:201},(_,i)=>i-100),260,650,1900];
  const zs = [-1100,-650,-330,-210,-145,-100,-80,...Array.from({length:112},(_,i)=>i-68),100,500];
  const positions=[], colors=[], indices=[];
  const c=new THREE.Color();
  for (const [j,z] of zs.entries()) for (const [i,x] of xs.entries()) {
    const d=distance(x,z), y=ground(x,z);
    positions.push(x,y,z);
    c.set(d>2 ? '#957c61' : d>-4 ? '#84904d' : z<-70 ? '#536e4c' : '#97a85c');
    if (z < -8 && Math.abs(z + 25 + 1.8*Math.sin(x*.085)) < 1.5) c.set('#ad946b');
    c.multiplyScalar(.95+.04*Math.sin(x*.63+z*1.8)+.06*Math.cos(x*.14-z*.19));
    colors.push(c.r,c.g,c.b);
    const a=j*xs.length+i;
    if(i && j) indices.push(a-xs.length-1,a-1,a,a-xs.length-1,a,a-xs.length);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})); land.receiveShadow=true; root.add(land);
  const sea = put(new THREE.Mesh(new THREE.PlaneGeometry(4000,3000).rotateX(-Math.PI/2),waterMaterial),0,1,1498);
  sea.renderOrder=1;
  box(1.3,.08,24,'#5d9296',0,.26,-17);
  // A framed timber outlet on the seaward face, with a top-hinged gate.
  box(1.72,.22,2.7,'#62503b',0,.37,.95);
  for(const x of [-.78,.78]) box(.18,1.55,2.7,'#685039',x,1.05,.95);
  box(1.8,.23,2.7,'#7c6040',0,1.88,.95);
  const hinge=put(new THREE.Group(),0,1.76,2.33);
  for(let i=0;i<5;i++){
    const plank=new THREE.Mesh(new THREE.BoxGeometry(.275,1.22,.13),material(i%2?'#806745':'#977650'));
    plank.position.set((i-2)*.28,-.61,0); hinge.add(plank);
  }
  for(const y of [-.23,-1]) {
    const brace=new THREE.Mesh(new THREE.BoxGeometry(1.47,.12,.12),material('#443a30')); brace.position.set(0,y,.11); hinge.add(brace);
  }
  for(let i=0;i<6;i++) {
    const x=-48+i*16;
    const home=place(house({w:6+i%3,d:4,h:2.5,roof:.62}),x,-30-(i%2)*8,.15*Math.cos(i));
    place(woodpile(1),x+4,home.position.z+1);
    place(barrel(),x-3,home.position.z+3);
  }
  place(chapel(),-16,-47,.25);
  for (const x of [-37,-18,13,31]) place(garden(10,14,5,(dx,dz)=>ground(x+dx,-15+dz)-ground(x,-15)),x,-15);
  // Slender blades share one draw call across the grassy bank and the grain field.
  const blades = [], shades = [];
  for (let i=1; i<=9000; i++) {
    const rand = k => THREE.MathUtils.euclideanModulo(Math.sin(i*127.1+k*311.7)*43758.5453,1);
    const wheat = i < 4500;
    const x = wheat ? 4 + rand(1)*10 : (rand(1)-.5)*130;
    const z = wheat ? -41 + rand(2)*12 : ridge(x)+(rand(2)-.5)*4.2;
    const y = ground(x,z)-.045, h=(wheat?.65:.22)+rand(3)*.24, w=.04+rand(4)*.035;
    blades.push(x-w,y,z,x+w,y,z,x+.09,y+h,z+.05);
    const shade = new THREE.Color(wheat?'#d4b46a':'#788641').multiplyScalar(.75+rand(5)*.4);
    for(let k=0;k<3;k++) shades.push(shade.r,shade.g,shade.b);
  }
  const grasses = new THREE.BufferGeometry();
  grasses.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
  grasses.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  root.add(new THREE.Mesh(grasses,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  const tree=squareTree();
  // Share geometry and materials across the orchard and distant woodland.
  for(let i=0;i<160;i++){
    const orchard=i<12, x=orchard ? -49+(i%4)*5 : 225*Math.sin(i*18.53), z=orchard ? -18-Math.floor(i/4)*5 : -65-(i%11)*8+5*Math.cos(i*2.17);
    const t=place(tree.clone(),x,z,i*2.4);t.scale.setScalar(orchard?.58:.9+(i%7)*.11);
  }
  const boat=put(shallop(),33,0,16);boat.rotation.y=1.2;
  place(house({w:6,d:4,roof:.65}),60,-24,.3);
  place(house({w:7,d:4.5,roof:.65}),73,-29,-.3);
  place(codFlake(),58,-16);
  const stream = box(.95,.035,2.8,'#a8c6bf',0,.47,3.74);
  stream.rotation.x = .18;
  let crowd, currentStop = 'tide';
  function setStop(id) {
    currentStop = id;
    if (crowd) crowd.group.visible = ['tide','book','rule','oath','return'].includes(id);
  }
  peopleModel.then(model => {
    crowd = new Crowd(9,model);
    root.add(crowd.group);
    const villagers = [
      [4,-3,'man','idle'],[12,-13,'woman','hoe'],[-25,-27,'boy','idle'],
      [-29,-26,'woman','chat'],[-27,-25,'man','chat'],[18,-20,'man','hoe'],
      [59,-17,'man','reach'],[62,-20,'girl','idle'],[61,-21,'woman','chat'],
    ];
    villagers.forEach(([x,z,kind,action],i) => crowd.add({ x,z,kind,action,heading:i*1.7,
      tool: action==='hoe'?'hoe':undefined, hat:kind==='man'?'felt':null,
      colors:{coat:i%2?'#885340':'#596b75',dress:'#766250',legs:'#514332',skin:'#d5a47d',hair:'#563b2b',hat:'#554736'} }));
    setStop(currentStop);
  });
  let tide=0;
  function setTide(value) {
    tide=-.85+value*.027;
    sea.position.y=tide;
    stream.visible = tide < .46;
    hinge.rotation.x=-1.18*THREE.MathUtils.clamp((.46-tide)/.8,0,1);
    boat.position.y=Math.max(-.4,tide);
  }
  setTide(85);
  return { root, setTide, setStop, update(dt,t,camera) {
    if (crowd?.group.visible) crowd.update(dt,t,{camera,groundY:ground});
    boat.rotation.z = Math.sin(t*.75)*.014;
  } };
}
