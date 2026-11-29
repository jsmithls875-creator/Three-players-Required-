import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHARACTERS, createCharacterFigure } from './characters.js';
import './style.css';

// Surface startup failures instead of leaving players with an unexplained blank screen.
function showStartupError(message) {
  let panel = document.querySelector('#startupError');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'startupError';
    panel.setAttribute('role', 'alert');
    panel.innerHTML = '<strong>THE GAME COULD NOT START</strong><p id="startupErrorText"></p><small>Try updating your browser and enabling hardware acceleration. If this keeps happening, send the error text to support.</small>';
    document.body.appendChild(panel);
  }
  panel.querySelector('#startupErrorText').textContent = String(message || 'Unknown startup error');
}
window.addEventListener('error', event => showStartupError(event.message || 'A script error occurred'));
window.addEventListener('unhandledrejection', event => showStartupError(event.reason?.message || event.reason || 'A loading request failed'));

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080711);
scene.fog = new THREE.Fog(0x080711, 5, 19);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.65, 4.7);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
} catch (error) {
  showStartupError(error?.message || 'WebGL is unavailable in this browser.');
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = true;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
mount.appendChild(renderer.domElement);

// High-quality real-time lighting and restrained cinematic post-processing.
// The passes are ordered deliberately: render -> ambient occlusion -> bloom -> output/tone mapping.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const ambientOcclusion = new SSAOPass(scene, camera, innerWidth, innerHeight);
ambientOcclusion.kernelRadius = 8;
ambientOcclusion.minDistance = 0.004;
ambientOcclusion.maxDistance = 0.12;
composer.addPass(ambientOcclusion);

const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.42, // vivid bioluminescent accents
  0.48, // soft magical halo
  0.74  // let luminous plants and runes glow clearly
);
composer.addPass(bloom);
composer.addPass(new OutputPass());


const material = (color, roughness=.8, metalness=0, emissive=0x000000, intensity=0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity:intensity });
const room = new THREE.Group(); scene.add(room);
const wall = material(0x171522), floor = material(0x211b2a), wood = material(0x39283a), dark = material(0x090911,.35,.25);
// Small procedural surface textures add material breakup without external image files.
function grainTexture(base, variation, size=256) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'); const image=ctx.createImageData(size,size);
  const rgb=[(base>>16)&255,(base>>8)&255,base&255];
  for(let i=0;i<image.data.length;i+=4){
    const n=(Math.random()-.5)*variation;
    image.data[i]=THREE.MathUtils.clamp(rgb[0]+n,0,255);
    image.data[i+1]=THREE.MathUtils.clamp(rgb[1]+n,0,255);
    image.data[i+2]=THREE.MathUtils.clamp(rgb[2]+n,0,255);
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  return tex;
}
floor.map=grainTexture(0x211b2a,18); floor.roughness=.96; floor.map.repeat.set(5,5);
wall.map=grainTexture(0x171522,12); wall.roughness=.98; wall.map.repeat.set(3,2);
wood.map=grainTexture(0x39283a,24); wood.roughness=.82; wood.map.repeat.set(2,1);
floor.needsUpdate=wall.needsUpdate=wood.needsUpdate=true;
const purple = material(0x6b20a8,.3,.2,0x9b2bff,2.2);
function box(name,size,pos,mat,cast=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.name=name;m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;room.add(m);return m;
}
box('floor',[12,.2,12],[0,-.12,0],floor);
box('back wall',[12,4,.2],[0,2,-6],wall);box('left wall',[.2,4,12],[-6,2,0],wall);box('right wall',[.2,4,12],[6,2,0],wall);
box('ceiling',[12,.2,12],[0,4,0],material(0x100e19),false);
const trim=material(0x49394d,.72), panel=material(0x211b2a,.92);
box('back wall baseboard',[12,.16,.12],[0,.08,-5.86],trim,false);
box('left wall baseboard',[.12,.16,12],[-5.86,.08,0],trim,false);
box('right wall baseboard',[.12,.16,12],[5.86,.08,0],trim,false);
for(let x=-5.2;x<=5.2;x+=1.3){
  box('subtle wall panel',[.025,2.1,.035],[x,2,-5.86],panel,false);
}
box('rug',[4,.025,3],[0,.005,1.1],material(0x302239),false);
box('desk top',[2.6,.16,.9],[0,1.05,-3.65],wood);
for(const x of [-1.12,1.12])for(const z of [-3.98,-3.32])box('desk leg',[.12,1,.12],[x,.52,z],dark);
box('monitor body',[1.35,.88,.12],[0,1.62,-3.72],dark);
const screen=box('mysterious computer screen',[1.19,.69,.025],[0,1.65,-3.645],material(0x030207,.2,0,0x160b20,.45),false);
box('monitor stand',[.16,.28,.16],[0,1.13,-3.72],dark);box('monitor base',[.55,.06,.28],[0,1.08,-3.72],dark);
box('keyboard',[.8,.035,.24],[0,1.16,-3.05],material(0x17151e),false);
box('desk drawer',[1.05,.22,.72],[0,.82,-3.62],wood);
for(let x of [-.42,.42])box('drawer pull',[.12,.025,.025],[x,.84,-3.24],trim,false);
// Desk lamp, books and small everyday objects make the room feel inhabited.
const lampBase=material(0x282333,.38,.45), lampShade=material(0x57456a,.55,.2);
const deskLamp=new THREE.Group(); deskLamp.position.set(-1.02,1.14,-3.58); room.add(deskLamp);
const lampFoot=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.045,24),lampBase); lampFoot.position.y=.03; deskLamp.add(lampFoot);
const lampStem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.42,12),lampBase); lampStem.position.y=.25; deskLamp.add(lampStem);
const shade=new THREE.Mesh(new THREE.ConeGeometry(.22,.24,24,1,true),lampShade); shade.position.set(0,.54,0); shade.rotation.x=Math.PI; deskLamp.add(shade);
const warmLamp=new THREE.PointLight(0xffbd83,8,4,2); warmLamp.position.set(-1.02,1.72,-3.58); room.add(warmLamp);
for(let i=0;i<3;i++){
  const book=box('stacked book',[.42,.055,.58],[-4.65,.68+i*.06,-.1],material([0x57405f,0x6a5149,0x394a5c][i]),false);
  book.rotation.y=-.12;
}
const mug= new THREE.Mesh(new THREE.CylinderGeometry(.09,.075,.16,20),material(0x82748d,.45));
mug.position.set(.93,1.22,-3.4); room.add(mug);
box('bed frame',[2.5,.35,3.1],[-3.5,.2,.1],wood);box('mattress',[2.42,.25,3.02],[-3.5,.48,.1],material(0x62546d));
box('pillow',[1,.18,.6],[-3.5,.68,-.95],material(0xb6a9bd));box('blanket',[2.44,.12,1.75],[-3.5,.66,.55],material(0x29233a));
for(let i=0;i<5;i++)box('blanket stitching',[2.25,.008,.012],[-3.5,.728,.0+i*.28],material(0x6c5879),false);
box('bedside table',[.75,.8,.7],[-5.05,.4,-.9],wood);
box('bedside drawer',[.58,.2,.035],[-5.05,.5,-.53],trim,false);
box('wardrobe',[1.5,3,.8],[4.6,1.5,-5.45],material(0x241b2a));
for(const x of [4.25,4.95])box('wardrobe door',[.66,2.8,.045],[x,1.5,-5.02],wood);
const roomAmbient = new THREE.HemisphereLight(0xb6a3d4,0x17101d,.62); scene.add(roomAmbient);
const moon=new THREE.DirectionalLight(0xc2b7e8,1.05);moon.position.set(-4,7,4);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048); moon.shadow.camera.left=-9; moon.shadow.camera.right=9;
moon.shadow.camera.top=8; moon.shadow.camera.bottom=-8; moon.shadow.bias=-.00015; scene.add(moon);
const lamp=new THREE.PointLight(0x9c5bd7,12,8,2);lamp.position.set(0,2.9,-3.1);scene.add(lamp);
const portal=new THREE.Group();portal.position.set(0,1.65,-3.60);scene.add(portal);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.025,12,64),purple);portal.add(ring);
const core=new THREE.Mesh(new THREE.CircleGeometry(.34,48),new THREE.MeshBasicMaterial({color:0x10051d,transparent:true,opacity:.95}));portal.add(core);
const glow=new THREE.PointLight(0x9b38ff,0,3);glow.position.set(0,1.8,-3.2);scene.add(glow);
const particles=new THREE.Group();scene.add(particles);
for(let i=0;i<30;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.018,6,6),new THREE.MeshBasicMaterial({color:i%2?0xc68aff:0x7d32c7}));p.position.set((Math.random()-.5)*1.8,1.3+Math.random()*1.5,-3.4-Math.random()*.5);p.userData.phase=Math.random()*6.28;particles.add(p);}

// Hand-built 3D forest clearing, composed to match the supplied concept art.
const forestWorld=new THREE.Group(); scene.add(forestWorld); forestWorld.visible=false;

// Sculpted ground: gentle rolling terrain instead of a perfectly flat plane.
const groundGeo=new THREE.PlaneGeometry(48,48,100,100);
groundGeo.rotateX(-Math.PI/2);
const pos=groundGeo.attributes.position;
for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  const hill=Math.sin(x*.34+z*.17)*.13+Math.cos(z*.42-x*.12)*.09;
  const clearingDip=-.16*Math.exp(-((x*.24)**2+((z+4)*.22)**2));
  pos.setY(i,hill+clearingDip);
}
groundGeo.computeVertexNormals();
const groundMat=material(0x30358f,.96);
groundMat.map=grainTexture(0x3b43a8,28); groundMat.map.repeat.set(12,12);
const ground=new THREE.Mesh(groundGeo,groundMat); ground.receiveShadow=true; forestWorld.add(ground);

// A soft, irregular path winds through the clearing.
const pathMat=material(0x45458f,.96);
const path=new THREE.Mesh(new THREE.PlaneGeometry(3.8,32,1,20),pathMat);
path.rotation.x=-Math.PI/2; path.position.set(.1,.015,-9); path.receiveShadow=true; forestWorld.add(path);
for(let i=0;i<24;i++){
  const x=Math.sin(i*.28)*.65,z=-1-i*.78;
  const pebble=new THREE.Mesh(new THREE.SphereGeometry(.07+Math.random()*.07,7,5),material(i%3?0x55508b:0x8c6db5,.95));
  pebble.position.set(x,.045,z); pebble.scale.set(1,.18,.65); forestWorld.add(pebble);
}

// Cold moonlight, distant haze and restrained pools of bioluminescent color.
const forestAmbient=new THREE.HemisphereLight(0xb7c8ff,0x28205f,1.18); forestWorld.add(forestAmbient);
const forestMoon=new THREE.DirectionalLight(0xc8d5ff,3.15);
forestMoon.position.set(-5,12,-13); forestMoon.castShadow=true;
forestMoon.shadow.mapSize.set(2048,2048); forestMoon.shadow.camera.left=-18; forestMoon.shadow.camera.right=18;
forestMoon.shadow.camera.top=14; forestMoon.shadow.camera.bottom=-14; forestWorld.add(forestMoon);
const forestMoonDisc=new THREE.Mesh(new THREE.CircleGeometry(1.12,64),new THREE.MeshBasicMaterial({color:0xdce7ff}));
forestMoonDisc.position.set(0,7.8,-27); forestWorld.add(forestMoonDisc);
const moonGlow=new THREE.PointLight(0xb8c8ff,34,42,2); moonGlow.position.set(0,6.5,-24); forestWorld.add(moonGlow);
const bluePool=new THREE.PointLight(0x6878ff,18,27,2); bluePool.position.set(0,2.8,-9); forestWorld.add(bluePool);
const cyanPool=new THREE.PointLight(0x19eaff,11,12,2); cyanPool.position.set(-3,.7,-3); forestWorld.add(cyanPool);
const pinkPool=new THREE.PointLight(0xe35cff,9,10,2); pinkPool.position.set(4,.65,-5); forestWorld.add(pinkPool);

// Painterly dark trunks, broad silhouettes and crooked branches frame the clearing.
const bark=material(0x211d4b,.96), barkEdge=material(0x51447e,.88), barkHighlight=material(0x8974bd,.82);
const canopy=[material(0x252b82,.98),material(0x30318e,.96),material(0x402c91,.95),material(0x263f9a,.94)];
const cyanVine=material(0x00eaff,.34,0,0x00cfff,3.4);
const pinkVine=material(0xed36ff,.38,0,0xc400ff,2.2);
function tube(points,r,mat,parent=forestWorld,segments=32){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],p[1],p[2])));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,r,9,false),mat);
  mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function addForestTree(x,z,h,lean=0){
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.24,.62,h,12,5),bark);
  trunk.position.set(x+lean*.35,h/2-.1,z); trunk.rotation.z=lean*.12; trunk.castShadow=true; forestWorld.add(trunk);
  for(let k=0;k<4;k++){
    const side=k%2?1:-1, y=h*(.52+(k%3)*.1), reach=1.3+Math.random()*1.4;
    tube([[x,y,z],[x+side*.55,y+.35,z],[x+side*reach,y+.8,z-.25],[x+side*(reach+1),y+1.25,z-.5]],.12,bark);
  }
  for(let k=0;k<3;k++){
    const crown=new THREE.Mesh(new THREE.ConeGeometry(2.0+Math.random()*1.1,4.5,8),canopy[(k+Math.abs(Math.round(x)))%3]);
    crown.position.set(x+(Math.random()-.5)*.7,h*.68+k*.78,z); crown.rotation.z=(Math.random()-.5)*.22; crown.castShadow=true; forestWorld.add(crown);
  }
}
for(let i=0;i<30;i++){
  const side=i%2===0?-1:1, row=Math.floor(i/2);
  const z=-1-row*1.75+(Math.random()-.5)*1.1;
  const x=side*(5.3+Math.random()*5.2);
  addForestTree(x,z,6.2+Math.random()*4.5,(Math.random()-.5)*1.4);
}
// Close black branch silhouettes hang into the upper corners, like the reference.
tube([[-8,8,2],[-6.5,7.4,1.4],[-5.2,7.7,.8],[-3.7,7.1,.2],[-2.5,7.6,-.4]],.19,material(0x17153d,.98));
tube([[8,8,1],[6.6,7.5,.7],[5.2,7.7,.1],[3.8,7.1,-.4],[2.6,7.4,-1]],.2,material(0x17153d,.98));

// The fallen ancient tree is the dominant foreground landmark.
// Its long hollow trunk points toward the player, with a readable dark opening.
const log=new THREE.Group(); log.position.set(-.9,.82,-6.15); log.rotation.x=Math.PI/2; forestWorld.add(log);
const logOuter=new THREE.Mesh(new THREE.CylinderGeometry(.82,.94,6.4,24,5,true),barkEdge);
logOuter.castShadow=true; logOuter.receiveShadow=true; log.add(logOuter);
const logInner=new THREE.Mesh(new THREE.CylinderGeometry(.66,.72,6.38,24,2,true),material(0x08091f,1));
logInner.castShadow=false; log.add(logInner);
const logMouth=new THREE.Mesh(new THREE.CircleGeometry(.67,48),new THREE.MeshBasicMaterial({color:0x020318}));
logMouth.position.z=3.18; log.add(logMouth);
const rim=new THREE.Mesh(new THREE.TorusGeometry(.76,.18,16,64),barkHighlight);
rim.position.z=3.2; log.add(rim);
const innerRim=new THREE.Mesh(new THREE.TorusGeometry(.59,.055,12,48),material(0x17132f,.98));
innerRim.position.z=3.205; log.add(innerRim);
// Raised bark ridges along the length of the log.
for(let i=0;i<13;i++){
  const angle=i/13*Math.PI*2, r=.84;
  const points=[];
  for(let j=0;j<6;j++){
    const z=-3+j*1.2, wobble=Math.sin(j*1.2+i)*.045;
    points.push([Math.cos(angle)*(r+wobble),Math.sin(angle)*(r+wobble),z]);
  }
  tube(points,.035+(i%3)*.012,i%3===0?barkHighlight:bark,log,24);
}
// Exposed roots crawl out from the trunk and grip the ground.
for(let i=0;i<9;i++){
  const side=i%2?1:-1, spread=.6+Math.floor(i/2)*.48;
  tube([[-.9,.62,-5.8],[side*.1,.43,-5.1],[side*spread,.2,-4.5],[side*(spread+1.1),.12,-3.6],[side*(spread+1.5),.08,-2.8]],.055+(i%3)*.025,i%2?barkEdge:barkHighlight);
}
// A dead, antler-like tree rises from the fallen trunk and forks into the sky.
tube([[-1.2,1.15,-5.2],[-2.1,2.0,-5.3],[-2.8,3.0,-5.5],[-3.4,4.25,-5.4],[-4.2,5.15,-5.5],[-4.6,6.05,-5.6]],.18,barkHighlight);
tube([[-3.0,3.25,-5.45],[-3.8,3.55,-5.3],[-4.55,4.25,-5.2],[-5.15,4.8,-5.1]],.105,bark);
tube([[-3.5,3.9,-5.4],[-3.15,4.75,-5.3],[-3.45,5.55,-5.35],[-3.3,6.25,-5.5]],.09,barkEdge);
tube([[-2.1,2.25,-5.3],[-1.4,3.05,-5.2],[-.75,3.75,-5.15],[-.1,4.5,-5.2],[.55,4.8,-5.25]],.12,barkHighlight);
tube([[-.85,3.8,-5.15],[-.25,4.55,-5.05],[.2,5.3,-5.1],[.85,5.75,-5.2]],.085,bark);
tube([[-3.8,4.05,-5.3],[-4.3,4.6,-5.1],[-4.75,5.25,-5.0]],.035,cyanVine);
tube([[-2.4,2.6,-5.18],[-1.8,3.3,-5.12],[-1.0,3.9,-5.08],[-.3,4.7,-5.1]],.025,cyanVine);

// Mushroom caps use domed meshes rather than simple spheres, with luminous gills below.
const mushroomStem=material(0x7c75bf,.82,0,0x342b9d,.55);
const cyanCap=material(0x00aee9,.36,0,0x00bfff,2.2);
const violetCap=material(0xd52cff,.4,0,0x9e00ff,2.0);
const gillMat=material(0x41dfff,.45,0,0x00bfff,1.2);
function makeMushroom(x,z,scale,colorMat){
  const g=new THREE.Group(); g.position.set(x,.035,z); g.scale.setScalar(scale); forestWorld.add(g);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.075,.48,12),mushroomStem); stem.position.y=.24; g.add(stem);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.29,24,14,0,Math.PI*2,0,Math.PI*.52),colorMat);
  cap.position.y=.49; cap.scale.y=.72; g.add(cap);
  const underside=new THREE.Mesh(new THREE.CircleGeometry(.26,24),gillMat); underside.rotation.x=Math.PI; underside.position.y=.465; g.add(underside);
  for(let k=0;k<12;k++){
    const a=k/12*Math.PI*2;
    const rib=new THREE.Mesh(new THREE.BoxGeometry(.012,.008,.23),gillMat);
    rib.position.set(Math.cos(a)*.11,.46,Math.sin(a)*.11); rib.rotation.y=-a; g.add(rib);
  }
  const light=new THREE.PointLight(colorMat.color,1.5,2.8,2); light.position.y=.38; g.add(light);
  return g;
}
// Deliberate mushroom groupings at the edges of the clearing and beside roots.
for(let i=0;i<13;i++){
  const side=i%2?1:-1, x=side*(3.2+Math.random()*4.2), z=-2-Math.random()*8;
  makeMushroom(x,z,.55+Math.random()*.75,i%3===0?violetCap:cyanCap);
}
for(let i=0;i<9;i++) makeMushroom(-5.2+i*.32,-1.8-Math.random()*1.1,.42+Math.random()*.35,i%2?violetCap:cyanCap);

// Glowing blue grasses, violet flowers and small bioluminescent plants.
const grassCyan=material(0x00a9e9,.48,0,0x007fff,1.4), grassPink=material(0xd82cff,.48,0,0x9e00ff,1.6);
for(let i=0;i<125;i++){
  const x=(Math.random()-.5)*17,z=-.5-Math.random()*19;
  const tuft=new THREE.Group(); tuft.position.set(x,.025,z); forestWorld.add(tuft);
  for(let j=0;j<5;j++){
    const blade=new THREE.Mesh(new THREE.ConeGeometry(.035,.28+Math.random()*.38,5),i%5===0?grassPink:grassCyan);
    blade.position.set((Math.random()-.5)*.18,.15,(Math.random()-.5)*.18);
    blade.rotation.z=(Math.random()-.5)*.8; tuft.add(blade);
  }
}
for(let i=0;i<40;i++){
  const x=(Math.random()-.5)*14,z=-1-Math.random()*17;
  const bloom=new THREE.Mesh(new THREE.SphereGeometry(.055+Math.random()*.045,10,8),new THREE.MeshBasicMaterial({color:i%2?0x00edff:0xf04dff}));
  bloom.position.set(x,.32,z); forestWorld.add(bloom);
}

// Dense blue-violet leaf clusters soften the tree silhouettes and add storybook depth.
const leafMats=[
  material(0x3444a8,.78,0,0x101b58,.35),
  material(0x4b3baf,.76,0,0x24106b,.45),
  material(0x245fba,.72,0,0x063d82,.5),
  material(0x673ca5,.76,0,0x35105e,.42)
];
for(let i=0;i<105;i++){
  const side=i%2?1:-1, row=Math.floor(i/2);
  const x=side*(4.8+Math.random()*6.8), z=-1-row*.46+(Math.random()-.5)*2.2;
  const cluster=new THREE.Group(); cluster.position.set(x,4.3+Math.random()*4.1,z);
  cluster.rotation.set((Math.random()-.5)*.7,Math.random()*Math.PI,(Math.random()-.5)*.8);
  const count=4+Math.floor(Math.random()*5);
  for(let j=0;j<count;j++){
    const leaf=new THREE.Mesh(new THREE.SphereGeometry(.42+Math.random()*.38,10,8),leafMats[Math.floor(Math.random()*leafMats.length)]);
    leaf.position.set((Math.random()-.5)*1.5,(Math.random()-.5)*1.1,(Math.random()-.5)*1.1);
    leaf.scale.set(1.25,.38,.72); leaf.rotation.z=(Math.random()-.5)*.9;
    cluster.add(leaf);
  }
  forestWorld.add(cluster);
}
// Cyan and violet living ribbons spiral around the nearest trunks.
for(const [x,z,h] of [[-6.2,-2,7.2],[6.4,-3,8.1],[-7.4,-8,8],[7.7,-10,7.5]]){
  const pts=[];
  for(let j=0;j<=30;j++){
    const t=j/30, a=t*Math.PI*5;
    pts.push([x+Math.cos(a)*(.43+t*.12),.35+t*h,z+Math.sin(a)*(.43+t*.12)]);
  }
  tube(pts,.035,cyanVine,forestWorld,80);
  const accent=pts.filter((_,i)=>i%3===0);
  tube(accent,.018,pinkVine,forestWorld,30);
}
// Fern-like luminous fronds along the path edges.
for(let i=0;i<34;i++){
  const x=(i%2?1:-1)*(2.4+Math.random()*5.5), z=-1-Math.random()*15;
  const fern=new THREE.Group(); fern.position.set(x,.04,z); forestWorld.add(fern);
  const stem=tube([[0,0,0],[0,.28,0],[0,.58,-.08],[0,.82,-.16]],.018,grassCyan,fern,18);
  for(let side of [-1,1]) for(let j=0;j<5;j++){
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(.085,.36,7),j%2?grassCyan:grassPink);
    leaf.position.set(side*(.12+j*.025),.2+j*.115,-.02-j*.025);
    leaf.rotation.z=side*(Math.PI/2-.28); fern.add(leaf);
  }
}
// Small five-petal flowers give the clearing bright, readable color accents.
const petalMats=[new THREE.MeshBasicMaterial({color:0xff69f5}),new THREE.MeshBasicMaterial({color:0x62f5ff}),new THREE.MeshBasicMaterial({color:0xc18aff})];
for(let i=0;i<52;i++){
  const x=(Math.random()-.5)*14,z=-.8-Math.random()*16;
  const flower=new THREE.Group(); flower.position.set(x,.08,z); forestWorld.add(flower);
  for(let p=0;p<5;p++){
    const a=p*Math.PI*2/5, petal=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),petalMats[i%3]);
    petal.position.set(Math.cos(a)*.105,.035,Math.sin(a)*.105); petal.scale.set(1,.48,1); flower.add(petal);
  }
  const heart=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),new THREE.MeshBasicMaterial({color:0xffe8a3}));
  heart.position.y=.055; flower.add(heart);
}

// A pale patch of mist catches moonbeams behind the clearing.
const mistMat=new THREE.MeshBasicMaterial({color:0x9bb5ff,transparent:true,opacity:.085,depthWrite:false,side:THREE.DoubleSide});
for(let i=0;i<8;i++){
  const mist=new THREE.Mesh(new THREE.PlaneGeometry(9+Math.random()*5,1.2+Math.random()*1.2),mistMat);
  mist.position.set((Math.random()-.5)*7,1.3+i*.42,-13-i*.8); forestWorld.add(mist);
}
const distantMarker=new THREE.Group(); distantMarker.position.set(0,2.4,-23); forestWorld.add(distantMarker);
const markerRing=new THREE.Mesh(new THREE.TorusGeometry(.8,.045,12,48),material(0x7d91ff,.25,0,0x536dff,2.4));
distantMarker.add(markerRing);
const markerLight=new THREE.PointLight(0x647dff,13,9,2); distantMarker.add(markerLight);
const forestFireflies=new THREE.Group(); forestWorld.add(forestFireflies);
for(let i=0;i<75;i++){
  const fly=new THREE.Mesh(new THREE.SphereGeometry(.018+Math.random()*.018,8,8),new THREE.MeshBasicMaterial({color:i%3===0?0xf04bff:0x00eaff}));
  fly.position.set((Math.random()-.5)*15,.25+Math.random()*4,-Math.random()*24);
  fly.userData.phase=Math.random()*Math.PI*2; fly.userData.baseY=fly.position.y; forestFireflies.add(fly);
}
let inForest=false, portalReady=false;

const castStage = new THREE.Group();
scene.add(castStage);
castStage.visible = false;
const stageFloor = new THREE.Mesh(new THREE.BoxGeometry(12,.2,10), material(0x171321));
stageFloor.position.set(0,-.12,-.2); stageFloor.receiveShadow = true; castStage.add(stageFloor);
const stageWall = new THREE.Mesh(new THREE.BoxGeometry(12,4,.2), material(0x100d1b));
stageWall.position.set(0,2,-5.15); castStage.add(stageWall);
const stageGlow = new THREE.PointLight(0x8d55c8,16,12,2);
stageGlow.position.set(0,3.2,-1.8); castStage.add(stageGlow);
const stageRim = new THREE.PointLight(0x526b9c,9,10,2);
stageRim.position.set(-3,2.3,1); castStage.add(stageRim);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(.78,.9,.28,48), material(0x30243d,.45,.35));
pedestal.position.set(0,.02,-1.45); pedestal.castShadow=true; castStage.add(pedestal);
const pedestalTop = new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.035,48), material(0x80619e,.3,.45,0x3d1c55,.5));
pedestalTop.position.set(0,.18,-1.45); castStage.add(pedestalTop);
const characterFigures = new Map();
const characterMotion = new Map();

// Optional authored GLB models replace procedural stand-ins when assets exist.
const characterLoader = new GLTFLoader();
const characterInstances = new Map();
const characterMixers = [];
const characterAssets = new Map();

function installCharacterModel(character, fallback, gltf) {
  const parent = fallback.parent;
  if (!parent) return;
  const model = cloneSkeleton(gltf.scene);
  model.position.copy(fallback.position);
  model.quaternion.copy(fallback.quaternion);
  model.scale.copy(fallback.scale);
  model.visible = fallback.visible;
  model.name = `glb-${character.id}`;
  model.traverse(node => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  parent.add(model);
  parent.remove(fallback);

  const mixer = new THREE.AnimationMixer(model);
  characterMixers.push(mixer);
  const clips = gltf.animations || [];
  const idle = clips.find(clip => /idle|stand|breath/i.test(clip.name)) || clips[0];
  if (idle) mixer.clipAction(idle).play();

  const instances = characterInstances.get(character.id) || [];
  const index = instances.indexOf(fallback);
  if (index >= 0) instances[index] = model;
  if (characterFigures.get(character.id) === fallback) characterFigures.set(character.id, model);
  if (introActors.get(character.id) === fallback) introActors.set(character.id, model);
  if (forestArrivalActors.get(character.id) === fallback) forestArrivalActors.set(character.id, model);
}

function createCharacterInstance(character) {
  const figure = createCharacterFigure(character);
  if (!characterInstances.has(character.id)) characterInstances.set(character.id, []);
  characterInstances.get(character.id).push(figure);
  const asset = characterAssets.get(character.id);
  if (asset?.gltf) installCharacterModel(character, figure, asset.gltf);
  return figure;
}

function loadCharacterAsset(character) {
  if (characterAssets.has(character.id)) return;
  characterAssets.set(character.id, { loading: true, gltf: null });
  characterLoader.load(`./models/${character.id}.glb`, gltf => {
    characterAssets.set(character.id, { loading: false, gltf });
    for (const fallback of [...(characterInstances.get(character.id) || [])]) {
      if (fallback.parent) installCharacterModel(character, fallback, gltf);
    }
  }, undefined, error => {
    characterAssets.set(character.id, { loading: false, gltf: null, failed: true });
    console.info(`Using the built-in ${character.name} model until public/models/${character.id}.glb is added.`, error?.message || '');
  });
}
for (const character of CHARACTERS) {
  const figure = createCharacterInstance(character);
  figure.position.set(0,.2,-1.45);
  figure.visible = character.id === 'cletus';
  castStage.add(figure);
  characterFigures.set(character.id, figure);
  characterMotion.set(character.id,{
    baseY:figure.position.y,
    phase:Math.random()*Math.PI*2,
    nextBlink:2.5+Math.random()*3.5,
    blinkPhase:'idle',
    blinkElapsed:0,
    blinkWeight:0,
    blinksRemaining:0,
    breathParts:(figure.userData.breathParts||[]).map(part=>({part,baseScaleY:part.scale.y}))
  });
}



// Cinematic opening: each player begins in a separate home, at their own computer.
const homeWorld = new THREE.Group();
scene.add(homeWorld);
homeWorld.visible = false;
const introGroup = new THREE.Group();
homeWorld.add(introGroup);
const introActors = new Map();
const introStarts = {
  cletus: new THREE.Vector3(-8.2,0,.55),
  maddie: new THREE.Vector3(0,0,.55),
  scott: new THREE.Vector3(8.2,0,.55)
};
const homeScreens = new Map();
const homeVortices = new Map();
const homeLights = new Map();
const homeIds = ['cletus','maddie','scott'];

const discordOverlay=document.createElement('div');
discordOverlay.id='discordScene';
discordOverlay.style.cssText='position:fixed;z-index:55;left:50%;bottom:17%;transform:translateX(-50%);width:min(620px,calc(100% - 28px));padding:16px 18px;background:linear-gradient(145deg,rgba(26,28,42,.97),rgba(13,15,27,.97));border:1px solid rgba(133,151,208,.65);border-radius:10px;box-shadow:0 18px 65px #000b;color:#eef0ff;font:13px/1.5 Inter,system-ui,sans-serif;display:none;backdrop-filter:blur(12px);';
discordOverlay.innerHTML='<div style="display:flex;align-items:center;gap:9px;padding-bottom:10px;border-bottom:1px solid #ffffff20"><span style="font-size:18px;color:#9daeff">◉</span><div><strong style="letter-spacing:.08em">THE INVITATION</strong><div style="font-size:10px;color:#aab2d0">VOICE CHANNEL · 3 PLAYERS REQUIRED</div></div><span id="discordCount" style="margin-left:auto;color:#aab2d0;font-size:11px">1 online</span></div><div id="discordMessages" style="padding-top:10px;display:grid;gap:9px"></div>';
document.body.appendChild(discordOverlay);
const discordMessages=discordOverlay.querySelector('#discordMessages');
const discordCount=discordOverlay.querySelector('#discordCount');
function showDiscordChat(count,messages){
  discordOverlay.style.display='block';
  discordCount.textContent=count+' online';
  discordMessages.replaceChildren();
  for(const item of messages){
    const row=document.createElement('div');
    row.style.cssText='display:grid;grid-template-columns:30px 1fr;gap:9px;align-items:start';
    const avatar=document.createElement('div');
    avatar.textContent=item.name[0];
    avatar.style.cssText='width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:'+item.color+';font-weight:700;color:white';
    const body=document.createElement('div');
    const name=document.createElement('strong'); name.textContent=item.name; name.style.cssText='font-size:12px;color:'+item.color+';margin-right:8px';
    const time=document.createElement('span'); time.textContent=item.time||'now'; time.style.cssText='font-size:9px;color:#8790ad';
    const message=document.createElement('div'); message.textContent=item.text; message.style.cssText='color:#e0e4f7;margin-top:2px';
    body.append(name,time,message); row.append(avatar,body); discordMessages.append(row);
  }
}
function hideDiscordChat(){discordOverlay.style.display='none';}

const gameInvite=document.createElement('div');
gameInvite.id='threePlayerInvite';
gameInvite.style.cssText='display:none;position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));padding:24px;background:linear-gradient(145deg,#17152c,#090b18);border:1px solid #a56cff;border-radius:14px;box-shadow:0 0 0 100vmax rgba(2,3,12,.64),0 0 45px #813dff88;color:#f5f0ff;text-align:center;font:14px/1.5 Inter,system-ui,sans-serif';
gameInvite.innerHTML='<div style="font-size:11px;letter-spacing:.22em;color:#c49aff">INCOMING INVITATION</div><div style="font-size:30px;font-weight:800;margin:9px 0">THREE PLAYERS<br>REQUIRED</div><div style="color:#c9c5df">This session cannot be closed or dismissed.</div><div style="margin:17px 0;padding:12px;background:#ffffff0c;border:1px solid #ffffff20;border-radius:8px"><div style="font-size:11px;color:#aeb3d3">PLAYERS REQUIRED</div><strong id="inviteStatus" style="font-size:16px">1 / 3 CONNECTED</strong></div><div id="inviteInstruction" style="color:#e6ddff">Invite exactly two other players to continue.</div><div style="margin-top:18px;padding:11px;border-radius:7px;background:#6d39c5;color:white;font-weight:800;letter-spacing:.08em">INVITE TWO PLAYERS</div>';
document.body.appendChild(gameInvite);
const inviteStatus=gameInvite.querySelector('#inviteStatus');
const inviteInstruction=gameInvite.querySelector('#inviteInstruction');
function showGameInvite(status,instruction){gameInvite.style.display='block';inviteStatus.textContent=status;inviteInstruction.textContent=instruction;}
function hideGameInvite(){gameInvite.style.display='none';}

const storyPopup=document.createElement('div');
storyPopup.id='storyWelcomePopup';
storyPopup.style.cssText='display:none;position:fixed;z-index:75;left:50%;top:18%;transform:translateX(-50%);width:min(520px,calc(100% - 36px));padding:22px 26px;background:linear-gradient(135deg,rgba(12,10,28,.97),rgba(35,18,62,.97));border:1px solid #b58aff;border-radius:12px;box-shadow:0 0 35px #9b55ff88;color:#fff;text-align:center;font:800 clamp(22px,4vw,34px)/1.2 Inter,system-ui,sans-serif;letter-spacing:.12em;text-shadow:0 0 16px #b58aff';
storyPopup.innerHTML='<div id="storyPopupTitle"></div><div id="storyPopupSubtitle" style="margin-top:10px;font:500 12px/1.5 Inter,system-ui,sans-serif;letter-spacing:.16em;color:#c9b9e8"></div>';
document.body.appendChild(storyPopup);
const storyPopupTitle=storyPopup.querySelector('#storyPopupTitle');
const storyPopupSubtitle=storyPopup.querySelector('#storyPopupSubtitle');
function showStoryPopup(title,subtitle=''){storyPopupTitle.textContent=title;storyPopupSubtitle.textContent=subtitle;storyPopup.style.display='block';}
function hideStoryPopup(){storyPopup.style.display='none';}

const discordScript=[
  {name:'Cletus',color:'#d6a879',time:'8:41 PM',text:'Anybody else getting this weird invitation on their screen?'},
  {name:'Maddie',color:'#c49aff',time:'8:42 PM',text:'I just joined. And yes — mine says “Three Players Required.”'},
  {name:'Cletus',color:'#d6a879',time:'8:42 PM',text:'Okay, good. I thought my computer was messing with me.'},
  {name:'Scott',color:'#79c9ed',time:'8:43 PM',text:'Sorry, I’m late. You two seeing this too?'},
  {name:'Maddie',color:'#c49aff',time:'8:43 PM',text:'Yep. It’s like it was waiting for all three of us.'},
  {name:'Cletus',color:'#d6a879',time:'8:43 PM',text:'Well… we’re all here now. What happens next?'}
];

function homeBox(parent,name,size,position,materialRef,cast=true){
  const object=new THREE.Mesh(new THREE.BoxGeometry(...size),materialRef);
  object.name=name; object.position.set(...position);
  object.castShadow=cast; object.receiveShadow=true; parent.add(object); return object;
}

function actorHeadset(parent,id){
  const bandMat=material(0x171925,.38,.18), cushionMat=material(0x090c16,.72), accentMat=material(id==='maddie'?0xb58aff:id==='scott'?0x67c9ee:0xd5a36f,.34,.25,0x34204d,.35);
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.205,1.77,-.01),new THREE.Vector3(-.19,1.99,-.015),new THREE.Vector3(0,2.075,-.02),new THREE.Vector3(.19,1.99,-.015),new THREE.Vector3(.205,1.77,-.01)]);
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve,32,.035,10,false),bandMat));
  for(const side of [-1,1]){
    const cup=new THREE.Mesh(new THREE.BoxGeometry(.115,.22,.14),cushionMat);
    cup.position.set(side*.205,1.72,.015); parent.add(cup);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(.12,.14,.025),accentMat);
    plate.position.set(side*.205,1.72,.09); parent.add(plate);
  }
}
for(let i=0;i<homeIds.length;i++){
  const id=homeIds[i], x=introStarts[id].x;
  const home=new THREE.Group(); home.position.x=x; homeWorld.add(home);
  const wallMat=material(i===1?0x21172c:i===2?0x18202d:0x25202b,.95);
  const floorMat=material(i===1?0x30233a:i===2?0x27303a:0x3a2c2b,.95);
  const woodMat=material(i===1?0x49334a:i===2?0x39404b:0x594334,.82);
  homeBox(home,id+' bedroom floor',[6,.16,7],[0,-.12,-.4],floorMat);
  homeBox(home,id+' bedroom back wall',[6,3.6,.16],[0,1.8,-3.9],wallMat,false);
  homeBox(home,id+' bedroom side wall',[.16,3.6,7],[-2.92,1.8,-.4],wallMat,false);
  homeBox(home,id+' bedroom side wall',[.16,3.6,7],[2.92,1.8,-.4],wallMat,false);
  // A bed and bedside lamp establish that this is each character's own home.
  homeBox(home,id+' bed frame',[2.15,.32,2.75],[-1.85,.12,-.1],woodMat);
  homeBox(home,id+' mattress',[2.08,.2,2.65],[-1.85,.38,-.1],material(0x777080,.95));
  homeBox(home,id+' blanket',[2.1,.09,1.45],[-1.85,.52,.48],material(i===1?0x49335f:i===2?0x354b5a:0x675047,.95),false);
  homeBox(home,id+' desk',[2.35,.14,.82],[.35,1.03,-1.85],woodMat);
  for(const dx of [-.65,1.35]) homeBox(home,id+' desk leg',[.1,1,.1],[dx,.5,-1.85],dark);
  homeBox(home,id+' monitor',[1.22,.82,.12],[.35,1.58,-2.02],dark);
  const monitorScreen=homeBox(home,id+' computer display',[1.1,.69,.025],[.35,1.59,-1.948],material(0x05030b,.18,0,0x160a25,.55),false);
  homeBox(home,id+' monitor stand',[.14,.27,.14],[.35,1.12,-2.02],dark,false);
  homeBox(home,id+' monitor base',[.5,.055,.25],[.35,1.0,-2.02],dark,false);
  homeBox(home,id+' keyboard',[.78,.035,.22],[.35,1.13,-1.25],material(0x17151e),false);
  // A luminous ring is dormant inside the monitor until the invitation wakes up.
  const vortex=new THREE.Group(); vortex.position.set(.35,1.59,-1.925); home.add(vortex);
  const vortexMat=new THREE.MeshBasicMaterial({color:0xa84cff,transparent:true,opacity:0});
  const outer=new THREE.Mesh(new THREE.TorusGeometry(.27,.018,10,56),vortexMat); vortex.add(outer);
  const inner=new THREE.Mesh(new THREE.TorusGeometry(.18,.009,8,48),new THREE.MeshBasicMaterial({color:0x70eaff,transparent:true,opacity:0})); vortex.add(inner);
  const coreGlow=new THREE.PointLight(0x9c35ff,0,4,2); coreGlow.position.set(.35,1.7,-1.6); home.add(coreGlow);
  const deskLamp=new THREE.PointLight(i===1?0xb68aff:0xffc58a,2.2,4,2); deskLamp.position.set(-1.65,1.8,-1.2); home.add(deskLamp);
  homeScreens.set(id,monitorScreen);
  homeVortices.set(id,{group:vortex,outer,inner,coreGlow,home});
  homeLights.set(id,{deskLamp,monitor:coreGlow});

  const character=CHARACTERS.find(item=>item.id===id);
  const actor=createCharacterInstance(character);
  // Over-ear gaming headphones: padded cups and a curved headband, worn in every home.
  const headset=new THREE.Group(); actorHeadset(headset,id);
  actor.add(headset);
  actor.position.copy(introStarts[id]);
  actor.rotation.y=Math.PI;
  actor.scale.multiplyScalar(.78);
  introGroup.add(actor);
  introActors.set(id,actor);
}
let cinematic = false, cinematicTime = 0, cinematicPhase = 'off';
let forestArrivalActors = new Map();
const cinematicCaption = document.createElement('div');
cinematicCaption.id='cinematicCaption';
cinematicCaption.className='cinematic-caption hidden';
document.body.appendChild(cinematicCaption);
const cinematicFade = document.createElement('div');
cinematicFade.id='cinematicFade';
document.body.appendChild(cinematicFade);
function caption(text){cinematicCaption.textContent=text;cinematicCaption.classList.remove('hidden');}
function startCinematic(){
  start.classList.add('hidden'); castPanel.classList.add('hidden'); lobbyPanel.classList.add('hidden');
  document.body.classList.add('playing');
  cinematic=true; cinematicTime=0; cinematicPhase='discord'; hideDiscordChat(); hideGameInvite(); hideStoryPopup();
  started=false; inForest=false; room.visible=false; homeWorld.visible=true; forestWorld.visible=false;
  introGroup.visible=true; castStage.visible=false; portal.visible=false; particles.visible=false;
  for(const id of homeIds){
    const actor=introActors.get(id);
    actor.position.copy(introStarts[id]); actor.rotation.set(0,Math.PI,0); actor.scale.setScalar(.78);
    const display=homeScreens.get(id);
    display.material.emissive.setHex(0x160a25); display.material.emissiveIntensity=.55;
    const vortex=homeVortices.get(id);
    vortex.outer.material.opacity=0; vortex.inner.material.opacity=0;
    vortex.group.scale.setScalar(1); vortex.group.rotation.z=0; vortex.coreGlow.intensity=0;
  }
  camera.position.set(-8.2,1.85,5.1); camera.lookAt(-8.2,1.15,-1.1);
  yaw=0; pitch=0; cinematicFade.style.opacity='0';
  caption('Cletus settles into his chair, adjusts his headphones, and opens the voice channel.');
  objective.textContent='A STRANGE INVITATION';
}
function placeArrival(){
  homeWorld.visible=false; introGroup.visible=false; room.visible=false; portal.visible=false; particles.visible=false;
  forestWorld.visible=true; scene.background=new THREE.Color(0x26368f); scene.fog=new THREE.Fog(0x26368f,13,42);
  const arrival = new THREE.Group(); forestWorld.add(arrival);
  for(const id of ['cletus','maddie','scott']){
    const actor=createCharacterInstance(CHARACTERS.find(item=>item.id===id));
    actor.position.set(id==='cletus'?-0.85:id==='maddie'?0:0.85,0,1.0+(id==='maddie'?.25:0));
    actor.rotation.y=Math.PI;
    arrival.add(actor); forestArrivalActors.set(id,actor);
    const asset=characterAssets.get(id);
    if(asset?.gltf) installCharacterModel(CHARACTERS.find(item=>item.id===id),actor,asset.gltf);
  }
  camera.position.set(0,2.25,5.8); camera.lookAt(0,1.1,-1.5);
  caption('Together, they emerge into Asteria.');
  objective.textContent='OBJECTIVE: Explore Asteria together';
}
function updateCinematic(dt){
  if(!cinematic)return;
  cinematicTime+=dt;
  const t=cinematicTime;

  if(cinematicPhase==='discord'){
    // The strange welcome messages arrive separately, then address all three together.
    const cletus=introActors.get('cletus');
    const maddie=introActors.get('maddie');
    const scott=introActors.get('scott');
    cletus.rotation.y=Math.PI+Math.sin(t*1.15)*.025;
    maddie.rotation.y=Math.PI+Math.sin(t*.9)*.02;
    scott.rotation.y=Math.PI+Math.sin(t*1.05)*.02;
    if(t<2.8){
      camera.position.lerp(new THREE.Vector3(-8.2,1.9,4.65),Math.min(1,dt*2.8));
      camera.lookAt(-8.2,1.18,-1.45);
      showDiscordChat(1,[discordScript[0]]);
      showStoryPopup('WELCOME CLETUS','NEW PLAYER DETECTED');
      caption('Cletus joins the channel. A message appears on his monitor.');
    }else if(t<5.5){
      camera.position.lerp(new THREE.Vector3(-8.2,1.9,4.65),Math.min(1,dt*2.2));
      camera.lookAt(-8.2,1.18,-1.45);
      hideStoryPopup();
      showDiscordChat(1,discordScript.slice(0,1));
      caption('A few minutes pass. The welcome message disappears, but the screen keeps watching.');
    }else if(t<8.2){
      camera.position.lerp(new THREE.Vector3(0,1.9,4.65),Math.min(1,dt*2.5));
      camera.lookAt(0,1.18,-1.45);
      showDiscordChat(2,discordScript.slice(0,2));
      showStoryPopup('WELCOME MADDIE','NEW PLAYER DETECTED');
      caption('Maddie joins. Her computer lights up with the same strange welcome.');
    }else if(t<11.5){
      camera.position.lerp(new THREE.Vector3(0,2.8,7.4),Math.min(1,dt*1.8));
      camera.lookAt(0,1.15,-1.2);
      hideStoryPopup();
      showDiscordChat(3,discordScript.slice(0,5));
      caption('Some time later, Scott joins them. All three are finally connected.');
    }else if(t<14.8){
      camera.position.lerp(new THREE.Vector3(0,2.8,7.4),Math.min(1,dt*1.8));
      camera.lookAt(0,1.15,-1.2);
      showDiscordChat(3,discordScript);
      showStoryPopup('WE HAVE BEEN WAITING','CLETUS  ·  MADDIE  ·  SCOTT');
      caption('The same message appears on all three screens at exactly the same moment.');
    }else{
      hideStoryPopup();
      cinematicPhase='invite'; cinematicTime=0;
      camera.position.set(8.2,1.85,4.55); camera.lookAt(8.2,1.58,-1.95);
      caption('Then Scott’s screen changes again. This time, the invitation will not let him leave.');
    }
  }else if(cinematicPhase==='invite'){
    camera.position.lerp(new THREE.Vector3(8.2,1.85,4.55),Math.min(1,dt*2.4));
    camera.lookAt(8.2,1.58,-1.95);
    if(t<1.8){
      showDiscordChat(3,[...discordScript,{name:'SYSTEM',color:'#c49aff',text:'Scott has received a private invitation.'}]);
      showGameInvite('1 / 3 CONNECTED','Scott cannot close this screen. His only option is to invite two players.');
    }else if(t<4.3){
      showDiscordChat(3,[...discordScript,{name:'Scott',color:'#79c9ed',text:'Guys, something just popped up. I can’t close it.'},{name:'Scott',color:'#79c9ed',text:'It says Three Players Required. It only lets me invite two people.'}]);
      showGameInvite('1 / 3 CONNECTED','Waiting for Scott to invite Cletus and Maddie…');
    }else if(t<6.4){
      showDiscordChat(3,[...discordScript,{name:'Scott',color:'#79c9ed',text:'Can you both enter with me? It says all three have to enter together.'},{name:'Cletus',color:'#d6a879',text:'You want us to click it too?'},{name:'Scott',color:'#79c9ed',text:'Yes. Both of you. Please.'}]);
      showGameInvite('INVITES SENT: 2','Cletus and Maddie have been invited. The session is waiting for both.');
    }else if(t<8.5){
      showDiscordChat(3,[...discordScript,{name:'Maddie',color:'#c49aff',text:'I got it. I’m not leaving you alone in there.'},{name:'Cletus',color:'#d6a879',text:'Neither am I. We go in together.'},{name:'SYSTEM',color:'#c49aff',text:'Cletus accepted. Maddie accepted. All players ready.'}]);
      showGameInvite('3 / 3 CONNECTED','Cletus ✓   Maddie ✓   Scott ✓ — All three must enter together.');
    }else{
      showDiscordChat(3,[...discordScript,{name:'Scott',color:'#79c9ed',text:'Ready? On three.'},{name:'Maddie',color:'#c49aff',text:'Together.'},{name:'Cletus',color:'#d6a879',text:'One… two… three.'}]);
      showGameInvite('ALL THREE PLAYERS READY','The invitation opens only when all three enter together.');
      if(t>10.2){
        hideGameInvite(); hideDiscordChat();
        cinematicPhase='signal'; cinematicTime=0;
        camera.position.set(0,7.2,20.5); camera.lookAt(0,1.1,-1.1);
        caption('Three confirmations. Three screens. One invitation. Their computers awaken together.');
        objective.textContent='THREE PLAYERS REQUIRED';
      }
    }
  }else if(cinematicPhase==='homeCuts'){
    const shot=Math.min(2,Math.floor(t/2.35));
    const id=homeIds[shot], homeX=introStarts[id].x;
    const target=new THREE.Vector3(homeX,1.82,5.05);
    camera.position.lerp(target,Math.min(1,dt*2.2));
    camera.lookAt(homeX,1.2,-1.2);
    const actor=introActors.get(id);
    actor.rotation.y=Math.PI+Math.sin(t*1.4)*.035;
    if(t>7.05){
      cinematicPhase='signal'; cinematicTime=0;
      camera.position.set(0,7.2,20.5); camera.lookAt(0,1.1,-1.1);
      caption('One by one, the monitors wake. A message appears on every screen: THREE PLAYERS REQUIRED.');
      objective.textContent='THREE PLAYERS REQUIRED';
    }else if(t>4.7&&t<4.85){
      caption('Across town, Scott sees the exact same message.');
    }else if(t>2.35&&t<2.5){
      caption('Maddie’s screen flickers. The room falls silent.');
    }
  }else if(cinematicPhase==='signal'){
    const pulse=.5+.5*Math.sin(t*5.2);
    for(const id of homeIds){
      const display=homeScreens.get(id);
      display.material.emissive.setHex(pulse>.68?0x9e38ff:0x2b1554);
      display.material.emissiveIntensity=.8+pulse*3.2;
      const vortex=homeVortices.get(id);
      vortex.outer.material.opacity=.25+pulse*.55;
      vortex.inner.material.opacity=.18+pulse*.62;
      vortex.group.rotation.z+=dt*(pulse>.5?2.6:-1.8);
      vortex.group.scale.setScalar(.8+pulse*.34);
      vortex.coreGlow.intensity=4+pulse*22;
      homeLights.get(id).deskLamp.intensity=1.4+pulse*2.4;
    }
    // Slow, irregular light surges create a supernatural electrical failure.
    const surge=Math.max(0,Math.sin(t*8.5))**10;
    lamp.intensity=12+surge*34;
    glow.intensity=surge*18;
    if(t>3.2){
      cinematicPhase='pull'; cinematicTime=0;
      caption('The screens turn into spinning gateways. Something reaches out and pulls them toward the light.');
      camera.position.set(0,6.5,18); camera.lookAt(0,1.1,-1.3);
    }
  }else if(cinematicPhase==='pull'){
    const progress=Math.min(1,t/3.9);
    const eased=progress*progress*(3-2*progress);
    for(const id of homeIds){
      const actor=introActors.get(id), startPos=introStarts[id], vortex=homeVortices.get(id);
      const targetX=startPos.x+.35;
      actor.position.set(
        THREE.MathUtils.lerp(startPos.x,targetX,eased),
        THREE.MathUtils.lerp(0,1.58,eased)+Math.sin(progress*Math.PI)*.36,
        THREE.MathUtils.lerp(startPos.z,-1.78,eased)
      );
      actor.rotation.y=Math.PI+progress*Math.PI*3.2;
      actor.rotation.z=Math.sin(progress*Math.PI*4+(id==='maddie'?1:id==='scott'?2:0))*(.18+progress*.3);
      actor.rotation.x=Math.sin(progress*Math.PI*3)*.16;
      actor.scale.setScalar(.78*(1-eased*.9));
      vortex.group.rotation.z+=dt*(8+progress*16);
      vortex.group.scale.setScalar(1.15+progress*2.7);
      vortex.outer.material.opacity=.8;
      vortex.inner.material.opacity=.9;
      vortex.coreGlow.intensity=24+progress*50;
      homeScreens.get(id).material.emissiveIntensity=3.5+Math.sin(t*18)*1.2;
    }
    const shake=(1-progress)*.045;
    camera.position.set(Math.sin(t*27)*shake,6.2+Math.sin(t*19)*shake,18-progress*2.5);
    camera.lookAt(0,1.25,-1.4);
    const flash=Math.max(0,Math.sin(t*13))**14;
    cinematicFade.style.opacity=String(Math.min(.94,Math.max(0,(progress-.68)/.32)*.82+flash*.18));
    if(progress>=1){
      cinematicPhase='arrival'; cinematicTime=0; placeArrival(); cinematicFade.style.opacity='1';
    }
  }else if(cinematicPhase==='arrival'){
    cinematicFade.style.opacity=String(Math.max(0,1-t/1.25));
    camera.position.lerp(new THREE.Vector3(0,2.25,5.8),Math.min(1,dt*.85));
    camera.lookAt(0,1.05,-1.5);
    if(t>1.55){
      cinematic=false; cinematicPhase='off'; cinematicFade.style.opacity='0';
      started=true; inForest=true; portalReady=false; activated=true;
      caption('The three strangers land together in Asteria. Their separate worlds are gone.');
      objective.textContent='OBJECTIVE: Find a way through Asteria';
      setTimeout(()=>cinematicCaption.classList.add('hidden'),4800);
    }
  }
}

const keys=new Set(), touchMove=new Set();let yaw=0,pitch=0,started=false,locked=false,activated=false,dialogIndex=0,lookPointer=null,lastX=0,lastY=0;
const clock=new THREE.Clock(), raycaster=new THREE.Raycaster(), interactables=[screen];
const objective=document.querySelector('#objective'), start=document.querySelector('#start'), dialogue=document.querySelector('#dialogue'), dialogueText=document.querySelector('#dialogueText'), interactButton=document.querySelector('#interact');
const lines=['The monitor flickers. A line of text appears: THREE PLAYERS REQUIRED.','A low hum vibrates through the room. The screen turns completely black.','Something moves behind the glass. A violet light spills across the desk.','A voice whispers from somewhere you cannot see: “You have been invited.”','The invitation is open. The story has only just begun.'];
function say(text){dialogueText.textContent=text;dialogue.classList.remove('hidden');}
function nextLine(){dialogIndex++;if(dialogIndex<lines.length)say(lines[dialogIndex]);else{dialogue.classList.add('hidden');portalReady=true;objective.textContent='OBJECTIVE: The portal is open · Press E to enter';}}
document.querySelector('#continue').addEventListener('click',nextLine);

const castPanel=document.querySelector('#castPanel');
const lobbyPanel=document.querySelector('#lobbyPanel');
const lobbyStatus=document.querySelector('#lobbyStatus');
const lobbyReady={cletus:false,maddie:false,scott:false};
let lobbyStartQueued=false;
let lobbyStartTimer=null;
function resetLobby(){
  if(lobbyStartTimer!==null){clearTimeout(lobbyStartTimer);lobbyStartTimer=null;}
  lobbyStartQueued=false;
  Object.keys(lobbyReady).forEach(id=>{
    lobbyReady[id]=false;
    const card=document.querySelector(`#lobbyCard-${id}`);
    const button=document.querySelector(`[data-ready="${id}"]`);
    card.classList.remove('ready');
    button.textContent='READY UP';
    button.disabled=false;
  });
  lobbyStatus.textContent='LOBBY STATUS: 0 / 3 PLAYERS READY';
}
function refreshLobby(){
  const count=Object.values(lobbyReady).filter(Boolean).length;
  lobbyStatus.textContent=count===3?'ALL THREE PLAYERS READY · TRANSFER INITIALIZING...':`LOBBY STATUS: ${count} / 3 PLAYERS READY`;
  if(count===3&&!lobbyStartQueued){
    lobbyStartQueued=true;
    lobbyStartTimer=setTimeout(()=>{
      lobbyStartTimer=null;
      if(!lobbyPanel.classList.contains('hidden')&&Object.values(lobbyReady).every(Boolean)){
        startCinematic();
      }else{
        lobbyStartQueued=false;
      }
    },900);
  }
}
function readyPlayer(id){
  if(!Object.prototype.hasOwnProperty.call(lobbyReady,id)||lobbyReady[id])return;
  lobbyReady[id]=true;
  const card=document.querySelector(`#lobbyCard-${id}`);
  const button=document.querySelector(`[data-ready="${id}"]`);
  card.classList.add('ready');
  button.textContent='READY ✓';
  button.disabled=true;
  refreshLobby();
}
function openLobby(){
  resetLobby();
  document.body.classList.remove('playing');
  start.classList.add('hidden'); castPanel.classList.add('hidden'); lobbyPanel.classList.remove('hidden');
  room.visible=true; portal.visible=true; particles.visible=true; castStage.visible=false;
  camera.position.set(0,1.65,4.7); yaw=0; pitch=0; camera.rotation.set(0,0,0);
  refreshLobby();
}
document.querySelectorAll('[data-ready]').forEach(button=>button.addEventListener('click',()=>readyPlayer(button.dataset.ready)));
document.querySelector('#lobbyBackButton').addEventListener('click',()=>{
  resetLobby();
  lobbyPanel.classList.add('hidden');
  start.classList.remove('hidden');
});
const characterStageLabel=document.querySelector('#characterStageLabel');
const characterRole=document.querySelector('#characterRole');
const characterNote=document.querySelector('#characterNote');
let selectedCharacter=CHARACTERS[0];
function chooseCharacter(id){
  const character=CHARACTERS.find(item=>item.id===id);
  if(!character)return;
  selectedCharacter=character;
  characterFigures.forEach((figure,key)=>figure.visible=key===id);
  characterStageLabel.textContent=character.name.toUpperCase();
  characterRole.textContent=character.role;
  characterNote.textContent=character.note;
  document.querySelectorAll('.character-choice').forEach(button=>button.classList.toggle('selected',button.dataset.character===id));
}
function openCharacterGallery(){
  document.body.classList.remove('playing');
  start.classList.add('hidden'); castPanel.classList.remove('hidden');
  room.visible=false; portal.visible=false; particles.visible=false; castStage.visible=true;
  camera.position.set(0,1.7,5.2); yaw=0; pitch=0; camera.rotation.set(0,0,0);
  chooseCharacter(selectedCharacter.id);
}
function returnToTitle(){
  document.body.classList.remove('playing');
  castPanel.classList.add('hidden'); lobbyPanel.classList.add('hidden'); start.classList.remove('hidden');
  castStage.visible=false; room.visible=true; portal.visible=true; particles.visible=true;
  camera.position.set(0,1.65,4.7); yaw=0; pitch=0; camera.rotation.set(0,0,0);
}
function enterStory(){ openLobby(); }
document.querySelector('#startButton').addEventListener('click',enterStory);
document.querySelector('#meetCastButton').addEventListener('click',openCharacterGallery);
document.querySelector('#backToTitle').addEventListener('click',returnToTitle);
document.querySelector('#enterStoryFromCast').addEventListener('click',enterStory);
document.querySelectorAll('.character-choice').forEach(button=>button.addEventListener('click',()=>chooseCharacter(button.dataset.character)));
chooseCharacter(selectedCharacter.id);
// Load authored models when available; procedural figures remain as fallbacks.
for (const character of CHARACTERS.filter(item => item.id !== 'pip')) loadCharacterAsset(character);

document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
renderer.domElement.addEventListener('click',()=>{if(started&&!locked&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();});
document.addEventListener('mousemove',e=>{if(!started||!locked)return;yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0018,-1.1,1.1);});
document.addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e')interact();});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('pointerdown',e=>{if(!started||e.pointerType==='mouse')return;lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.1,1.1);});
renderer.domElement.addEventListener('pointerup',e=>{if(e.pointerId===lookPointer)lookPointer=null;});
const mobileLook=document.querySelector('#mobileLook');
mobileLook.addEventListener('pointerdown',e=>{if(!started)return;e.preventDefault();lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;mobileLook.setPointerCapture(e.pointerId);});
mobileLook.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.1,1.1);});
mobileLook.addEventListener('pointerup',e=>{if(e.pointerId===lookPointer)lookPointer=null;});
mobileLook.addEventListener('pointercancel',e=>{if(e.pointerId===lookPointer)lookPointer=null;});
document.querySelectorAll('[data-move]').forEach(btn=>{const key=btn.dataset.move;btn.addEventListener('pointerdown',e=>{e.preventDefault();touchMove.add(key);});['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>touchMove.delete(key)));});
interactButton.addEventListener('click',interact);
function enterForest(){inForest=true;room.visible=false;portal.visible=false;particles.visible=false;forestWorld.visible=true;scene.background=new THREE.Color(0x080a48);scene.fog=new THREE.Fog(0x080a48,9,34);camera.position.set(0,1.65,3.5);yaw=0;pitch=0;camera.rotation.set(0,0,0);objective.textContent='OBJECTIVE: Explore Asteria together';dialogue.classList.add('hidden');}
function interact(){if(!started)return;if(inForest){say('The trees shift in the mist. The distant light is the only landmark you can make out.');return;}if(portalReady){enterForest();return;}if(activated)return;const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);raycaster.set(camera.position,dir);const hits=raycaster.intersectObjects(interactables,false);if(hits.length&&hits[0].distance<3.2){activated=true;objective.textContent='OBJECTIVE: The signal has answered';screen.material=material(0x08020d,.2,0,0x5b168a,1.8);glow.intensity=22;ring.scale.setScalar(1.35);say(lines[0]);}else say('Move toward the computer and try again.');}
let walkPhase=0;
function update(dt,t){if(!started||cinematic)return;const f=(keys.has('w')||keys.has('arrowup')||touchMove.has('forward')?1:0)-(keys.has('s')||keys.has('arrowdown')||touchMove.has('back')?1:0);const s=(keys.has('d')||keys.has('arrowright')||touchMove.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||touchMove.has('left')?1:0);const move=new THREE.Vector3(s,0,-f);if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(move,2.65*dt);walkPhase+=dt*10;camera.position.x=THREE.MathUtils.clamp(camera.position.x,inForest?-18:-5.35,inForest?18:5.35);camera.position.z=THREE.MathUtils.clamp(camera.position.z,inForest?-24:-5.35,inForest?5.5:5.35);}camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
camera.position.y=1.65+(move.lengthSq()?Math.sin(walkPhase)*.018:0);const d=camera.position.distanceTo(new THREE.Vector3(0,1.65,-3.65));interactButton.style.display=(!inForest&&((!activated&&d<3.3)||(portalReady&&d<4.5)))?'block':'none';if(inForest){markerRing.rotation.z=Math.sin(t*.55)*.08; markerRing.scale.setScalar(1+Math.sin(t*1.2)*.035);forestFireflies.children.forEach(p=>p.position.y=p.userData.baseY+Math.sin(t*1.4+p.userData.phase)*.16);}if(activated){ring.rotation.z=Math.sin(t*1.5)*.12;ring.scale.setScalar(1.2+Math.sin(t*3)*.08);glow.intensity=18+Math.sin(t*4)*5;}particles.children.forEach(p=>p.position.y+=Math.sin(t*1.5+p.userData.phase)*.0008);}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  updateCinematic(dt);
  update(dt,t);
  for (const mixer of characterMixers) mixer.update(dt);
  // Natural idle motion: gentle chest breathing and smooth single/double blinks.
  for(const [id,figure] of characterFigures){
    const motion=characterMotion.get(id);
    const active=castStage.visible&&figure.visible;
    if(active){
      const breathWave=Math.sin(t*1.6+motion.phase);
      figure.position.y=motion.baseY+Math.sin(t*1.45+motion.phase)*.018;
      figure.rotation.y=Math.sin(t*.72+motion.phase)*.045;
      figure.rotation.z=Math.sin(t*.95+motion.phase)*.008;
      for(const item of motion.breathParts){
        item.part.scale.y=item.baseScaleY*(1+breathWave*.006);
      }

      if(motion.blinkPhase==='idle'&&t>=motion.nextBlink){
        motion.blinksRemaining=Math.random()<.15?2:1;
        motion.blinkPhase='closing';
        motion.blinkElapsed=0;
      }
      if(motion.blinkPhase==='closing'){
        motion.blinkElapsed+=dt;
        const p=THREE.MathUtils.clamp(motion.blinkElapsed/(.14*.45),0,1);
        motion.blinkWeight=p*p*(3-2*p);
        if(p>=1){motion.blinkPhase='opening';motion.blinkElapsed=0;}
      }else if(motion.blinkPhase==='opening'){
        motion.blinkElapsed+=dt;
        const p=THREE.MathUtils.clamp(motion.blinkElapsed/(.14*.55),0,1);
        const eased=p*p*(3-2*p);
        motion.blinkWeight=1-eased;
        if(p>=1){
          motion.blinkWeight=0;
          motion.blinksRemaining--;
          if(motion.blinksRemaining>0){motion.blinkPhase='pause';motion.blinkElapsed=0;}
          else {motion.blinkPhase='idle';motion.nextBlink=t+2.5+Math.random()*3.5;}
        }
      }else if(motion.blinkPhase==='pause'){
        motion.blinkElapsed+=dt;
        if(motion.blinkElapsed>=.06){motion.blinkPhase='closing';motion.blinkElapsed=0;}
      }
      for(const eye of (figure.userData.blinkParts||[])){
        const openScaleY=eye.userData.openScaleY??.82;
        eye.scale.y=openScaleY*(1-motion.blinkWeight*.96);
      }
    }else{
      figure.position.y=motion.baseY;
      figure.rotation.set(0,0,0);
      motion.blinkPhase='idle';
      motion.blinkWeight=0;
      for(const item of motion.breathParts)item.part.scale.y=item.baseScaleY;
      for(const eye of (figure.userData.blinkParts||[]))eye.scale.y=eye.userData.openScaleY??.82;
    }
  }
  composer.render();
}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);ambientOcclusion.setSize(innerWidth,innerHeight);bloom.setSize(innerWidth,innerHeight);});