import * as THREE from 'three';
import { CHARACTERS, createCharacterFigure } from './characters.js';
import './style.css';

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080711);
scene.fog = new THREE.Fog(0x080711, 5, 19);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.65, 4.7);
const renderer = new THREE.WebGLRenderer({ antialias: true });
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
scene.add(new THREE.HemisphereLight(0x9a83bf,0x17101d,.45));
const moon=new THREE.DirectionalLight(0x9581c6,.7);moon.position.set(-4,7,4);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048); moon.shadow.camera.left=-9; moon.shadow.camera.right=9;
moon.shadow.camera.top=8; moon.shadow.camera.bottom=-8; moon.shadow.bias=-.00015; scene.add(moon);
const lamp=new THREE.PointLight(0x9c5bd7,18,8,2);lamp.position.set(0,2.9,-3.1);scene.add(lamp);
const portal=new THREE.Group();portal.position.set(0,1.65,-3.60);scene.add(portal);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.025,12,64),purple);portal.add(ring);
const core=new THREE.Mesh(new THREE.CircleGeometry(.34,48),new THREE.MeshBasicMaterial({color:0x10051d,transparent:true,opacity:.95}));portal.add(core);
const glow=new THREE.PointLight(0x9b38ff,0,3);glow.position.set(0,1.8,-3.2);scene.add(glow);
const particles=new THREE.Group();scene.add(particles);
for(let i=0;i<30;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.018,6,6),new THREE.MeshBasicMaterial({color:i%2?0xc68aff:0x7d32c7}));p.position.set((Math.random()-.5)*1.8,1.3+Math.random()*1.5,-3.4-Math.random()*.5);p.userData.phase=Math.random()*6.28;particles.add(p);}

// Enchanted forest: blue-violet moonlight, bioluminescent flora and ancient twisted trees.
const forestWorld = new THREE.Group();
scene.add(forestWorld);
forestWorld.visible = false;
const forestGroundMat=material(0x10123d,1);
forestGroundMat.map=grainTexture(0x171b58,34); forestGroundMat.map.repeat.set(16,16);
const forestGround = new THREE.Mesh(new THREE.PlaneGeometry(90,90), forestGroundMat);
forestGround.rotation.x=-Math.PI/2; forestGround.position.y=-.13; forestGround.receiveShadow=true; forestWorld.add(forestGround);
const forestPath = new THREE.Mesh(new THREE.PlaneGeometry(3.5,38),material(0x171641,.98));
forestPath.rotation.x=-Math.PI/2; forestPath.position.set(0,-.112,-8); forestWorld.add(forestPath);
const moonLight=new THREE.HemisphereLight(0x536bff,0x080522,1.0); forestWorld.add(moonLight);
const moonKey=new THREE.DirectionalLight(0x879cff,1.65);
moonKey.position.set(-4,10,-12); moonKey.castShadow=true;
moonKey.shadow.mapSize.set(2048,2048); forestWorld.add(moonKey);
const moonDisc=new THREE.Mesh(new THREE.CircleGeometry(1.05,48),new THREE.MeshBasicMaterial({color:0xc8dcff}));
moonDisc.position.set(0,7,-25); forestWorld.add(moonDisc);
const moonHalo=new THREE.PointLight(0x6f8cff,38,32,2); moonHalo.position.set(0,6,-23); forestWorld.add(moonHalo);
const blueMist=new THREE.PointLight(0x3b42ff,34,30,2); blueMist.position.set(0,2.8,-8); forestWorld.add(blueMist);
const cyanGlow=new THREE.PointLight(0x00d9ff,16,13,2); cyanGlow.position.set(-3,.7,-4); forestWorld.add(cyanGlow);
const magentaGlow=new THREE.PointLight(0xe22bff,13,11,2); magentaGlow.position.set(4,1,-8); forestWorld.add(magentaGlow);
const barkMat=material(0x17132f,.98), barkLight=material(0x34265c,.92);
const canopyMats=[material(0x10134b,.98),material(0x17185e,.98),material(0x20185e,.98)];
const vineMat=material(0x00dfff,.35,.1,0x00cfff,2.8);
const plantMats=[material(0x00b9e9,.42,.05,0x007bff,1.8),material(0xe52bff,.4,0,0x9c00ff,2.1)];
const glowDots=material(0xb5faff,.3,0,0x67eaff,2.6);
// Silhouette trees: thick trunks, crooked limbs and layered dark canopies.
function addBranch(points,radius,mat){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const branch=new THREE.Mesh(new THREE.TubeGeometry(curve,28,radius,8,false),mat);
  branch.castShadow=true; forestWorld.add(branch); return branch;
}
for(let i=0;i<34;i++){
  const side=i%2===0?-1:1;
  const z=-2-Math.floor(i/2)*1.65+(Math.random()-.5)*1.4;
  const x=side*(4.1+Math.random()*5.7), h=5.5+Math.random()*4.2, lean=(Math.random()-.5)*1.1;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.48,h,9),barkMat);
  trunk.position.set(x+lean*.4,h/2-.1,z); trunk.rotation.z=lean*.11; trunk.castShadow=true; forestWorld.add(trunk);
  for(let k=0;k<3;k++){
    const dir=k%2===0?1:-1, y=h*(.48+k*.13);
    addBranch([[x,y,z],[x+dir*.8,y+.5,z],[x+dir*1.4,y+1.2,z-.15],[x+dir*2.1,y+1.4,z-.4]],.11,barkMat);
  }
  for(let k=0;k<3;k++){
    const crown=new THREE.Mesh(new THREE.ConeGeometry(1.7+Math.random()*.9,3.8,7),canopyMats[i%3]);
    crown.position.set(x+(Math.random()-.5),h*.65+k*.65,z); crown.rotation.z=(Math.random()-.5)*.2; crown.castShadow=true; forestWorld.add(crown);
  }
  // Cyan magical growth winds around selected trunks.
  if(i%2===0){
    const pts=[]; for(let k=0;k<9;k++){const ang=k*1.45;pts.push([x+Math.cos(ang)*(.27+k*.012),.35+k*.48,z+Math.sin(ang)*(.27+k*.012)]);}
    addBranch(pts,.025,vineMat);
  }
}
// A huge fallen hollow tree anchors the clearing, with exposed roots curling into the soil.
const fallenLog=new THREE.Group(); fallenLog.position.set(-1.15,.62,-6.25); fallenLog.rotation.x=Math.PI/2; forestWorld.add(fallenLog);
const logBody=new THREE.Mesh(new THREE.CylinderGeometry(.72,.88,5.8,16),barkLight);
logBody.castShadow=true; logBody.receiveShadow=true; fallenLog.add(logBody);
const hollowRim=new THREE.Mesh(new THREE.TorusGeometry(.59,.16,14,48),material(0x69528e,.82,0,0x342b86,.5));
hollowRim.position.set(0,2.91,0); hollowRim.rotation.x=Math.PI/2; fallenLog.add(hollowRim);
const hollowDark=new THREE.Mesh(new THREE.CircleGeometry(.54,40),new THREE.MeshBasicMaterial({color:0x03051d}));
hollowDark.position.set(0,2.88,0); hollowDark.rotation.x=Math.PI/2; fallenLog.add(hollowDark);
for(let i=0;i<7;i++){
  const side=i%2?1:-1, y=.12+(i%3)*.13;
  addBranch([[-1.2,y,-5.1],[-2.1*side,y-.1,-5.3],[-2.8*side,y+.15,-6.1],[-3.2*side,y+.3,-6.7]],.07,barkMat);
}
// Twisted dead tree rising from the fallen trunk.
addBranch([[-1.5,1,-5.2],[-2.6,2.1,-5.1],[-3.0,3.3,-5.4],[-3.8,4.3,-5.1],[-4.4,5.2,-5.5]],.13,barkLight);
addBranch([[-2.9,3.1,-5.35],[-3.8,3.4,-5.0],[-4.5,4.2,-4.8],[-5.1,4.7,-4.7]],.075,barkMat);
addBranch([[-3.5,3.9,-5.2],[-3.2,4.8,-5.1],[-3.5,5.5,-5.3]],.065,barkMat);
addBranch([[-2.4,2.5,-5.1],[-1.7,3.2,-5.0],[-1.3,4.2,-4.8],[-.8,4.8,-4.7]],.08,barkLight);
addBranch([[-1.7,3.2,-5.0],[-.8,3.5,-4.9],[-.2,4.2,-4.8],[.3,4.5,-4.7]],.06,barkMat);
addBranch([[-3.3,3.8,-5.1],[-4.0,4.1,-5.0],[-4.5,4.8,-4.9]],.025,vineMat);
addBranch([[-1.8,3.0,-4.95],[-1.3,3.7,-4.9],[-.5,4.0,-4.8],[.2,4.7,-4.8]],.022,vineMat);
// Glowing mushrooms in clusters, with luminous caps and delicate stems.
function mushroom(x,z,scale,colorMat){
  const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(scale); forestWorld.add(g);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,.34,10),material(0x6871bd,.85,0,0x263a9b,.4)); stem.position.y=.17; g.add(stem);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.19,16,10,0,Math.PI*2,0,Math.PI*.62),colorMat);
  cap.position.y=.35; cap.scale.y=.55; g.add(cap);
  const light=new THREE.PointLight(colorMat.color,1.2,2.4,2); light.position.y=.32; g.add(light);
}
for(let i=0;i<42;i++){
  const x=(Math.random()-.5)*15,z=-1-Math.random()*22;
  mushroom(x,z,.55+Math.random()*.9,plantMats[i%2]);
}
// Bioluminescent flowers and broad fantasy leaves.
for(let i=0;i<100;i++){
  const x=(Math.random()-.5)*17,z=-Math.random()*24;
  const g=new THREE.Group(); g.position.set(x,.02,z); forestWorld.add(g);
  const count=3+Math.floor(Math.random()*4);
  for(let j=0;j<count;j++){
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(.075,.55+Math.random()*.45,6),plantMats[(i+j)%2]);
    leaf.position.set((Math.random()-.5)*.25,.22,(Math.random()-.5)*.25);
    leaf.rotation.z=(Math.random()-.5)*.85; g.add(leaf);
  }
  if(i%4===0){
    const bloom=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),glowDots); bloom.position.y=.58; g.add(bloom);
  }
}
// Stones catch the moonlight along the winding trail.
const stoneMat=material(0x28265d,.8,.08,0x151c70,.3);
for(let i=0;i<24;i++){
  const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+Math.random()*.42,0),stoneMat);
  stone.position.set((Math.random()-.5)*10,.08,-2-Math.random()*20); stone.scale.y=.5; stone.castShadow=true; forestWorld.add(stone);
}
// Distant glowing arch marks the direction of travel beyond the clearing.
const distantMarker=new THREE.Group(); distantMarker.position.set(0,2.1,-22); forestWorld.add(distantMarker);
const markerRing=new THREE.Mesh(new THREE.TorusGeometry(1.05,.06,12,56),material(0x5b9fff,.25,.1,0x3e7dff,3));
distantMarker.add(markerRing);
const markerCore=new THREE.Mesh(new THREE.CircleGeometry(.96,48),new THREE.MeshBasicMaterial({color:0x101039,transparent:true,opacity:.78}));
distantMarker.add(markerCore);
const markerLight=new THREE.PointLight(0x5b76ff,20,11,2); distantMarker.add(markerLight);
const forestFireflies=new THREE.Group(); forestWorld.add(forestFireflies);
for(let i=0;i<65;i++){
  const fly=new THREE.Mesh(new THREE.SphereGeometry(.018+Math.random()*.025,8,8),new THREE.MeshBasicMaterial({color:i%3===0?0xf04bff:0x00eaff}));
  fly.position.set((Math.random()-.5)*17,.25+Math.random()*4,-Math.random()*25);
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
for (const character of CHARACTERS) {
  const figure = createCharacterFigure(character);
  figure.position.set(0,.2,-1.45);
  figure.visible = character.id === 'cletus';
  castStage.add(figure);
  characterFigures.set(character.id, figure);
  characterMotion.set(character.id,{baseY:figure.position.y,phase:Math.random()*Math.PI*2,nextBlink:Math.random()*3+2,blink:0});
}


const keys=new Set(), touchMove=new Set();let yaw=0,pitch=0,started=false,locked=false,activated=false,dialogIndex=0,lookPointer=null,lastX=0,lastY=0;
const clock=new THREE.Clock(), raycaster=new THREE.Raycaster(), interactables=[screen];
const objective=document.querySelector('#objective'), start=document.querySelector('#start'), dialogue=document.querySelector('#dialogue'), dialogueText=document.querySelector('#dialogueText'), interactButton=document.querySelector('#interact');
const lines=['The monitor flickers. A line of text appears: THREE PLAYERS REQUIRED.','A low hum vibrates through the room. The screen turns completely black.','Something moves behind the glass. A violet light spills across the desk.','A voice whispers from somewhere you cannot see: “You have been invited.”','The invitation is open. The story has only just begun.'];
function say(text){dialogueText.textContent=text;dialogue.classList.remove('hidden');}
function nextLine(){dialogIndex++;if(dialogIndex<lines.length)say(lines[dialogIndex]);else{dialogue.classList.add('hidden');portalReady=true;objective.textContent='OBJECTIVE: The portal is open · Press E to enter';}}
document.querySelector('#continue').addEventListener('click',nextLine);

const castPanel=document.querySelector('#castPanel');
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
  castPanel.classList.add('hidden'); start.classList.remove('hidden');
  castStage.visible=false; room.visible=true; portal.visible=true; particles.visible=true;
  camera.position.set(0,1.65,4.7); yaw=0; pitch=0; camera.rotation.set(0,0,0);
}
function enterStory(){
  started=true; document.body.classList.add('playing');
  start.classList.add('hidden'); castPanel.classList.add('hidden');
  castStage.visible=false; room.visible=true; portal.visible=true; particles.visible=true;
  camera.position.set(0,1.65,4.7); yaw=0; pitch=0; camera.rotation.set(0,0,0);
  objective.textContent='OBJECTIVE: Find the computer · '+selectedCharacter.name.toUpperCase();
  if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();
}
document.querySelector('#startButton').addEventListener('click',enterStory);
document.querySelector('#meetCastButton').addEventListener('click',openCharacterGallery);
document.querySelector('#backToTitle').addEventListener('click',returnToTitle);
document.querySelector('#enterStoryFromCast').addEventListener('click',enterStory);
document.querySelectorAll('.character-choice').forEach(button=>button.addEventListener('click',()=>chooseCharacter(button.dataset.character)));
chooseCharacter(selectedCharacter.id);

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
function enterForest(){inForest=true;room.visible=false;portal.visible=false;particles.visible=false;forestWorld.visible=true;scene.background=new THREE.Color(0x080a48);scene.fog=new THREE.Fog(0x080a48,9,34);camera.position.set(0,1.65,3.5);yaw=0;pitch=0;camera.rotation.set(0,0,0);objective.textContent='OBJECTIVE: Explore the world beyond the screen';dialogue.classList.add('hidden');}
function interact(){if(!started)return;if(inForest){say('The trees shift in the mist. The distant light is the only landmark you can make out.');return;}if(portalReady){enterForest();return;}if(activated)return;const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);raycaster.set(camera.position,dir);const hits=raycaster.intersectObjects(interactables,false);if(hits.length&&hits[0].distance<3.2){activated=true;objective.textContent='OBJECTIVE: The signal has answered';screen.material=material(0x08020d,.2,0,0x5b168a,1.8);glow.intensity=22;ring.scale.setScalar(1.35);say(lines[0]);}else say('Move toward the computer and try again.');}
let walkPhase=0;
function update(dt,t){if(!started)return;const f=(keys.has('w')||keys.has('arrowup')||touchMove.has('forward')?1:0)-(keys.has('s')||keys.has('arrowdown')||touchMove.has('back')?1:0);const s=(keys.has('d')||keys.has('arrowright')||touchMove.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||touchMove.has('left')?1:0);const move=new THREE.Vector3(s,0,-f);if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(move,2.65*dt);walkPhase+=dt*10;camera.position.x=THREE.MathUtils.clamp(camera.position.x,inForest?-18:-5.35,inForest?18:5.35);camera.position.z=THREE.MathUtils.clamp(camera.position.z,inForest?-24:-5.35,inForest?5.5:5.35);}camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
camera.position.y=1.65+(move.lengthSq()?Math.sin(walkPhase)*.018:0);const d=camera.position.distanceTo(new THREE.Vector3(0,1.65,-3.65));interactButton.style.display=(!inForest&&((!activated&&d<3.3)||(portalReady&&d<4.5)))?'block':'none';if(inForest){markerRing.rotation.z=Math.sin(t*.55)*.08; markerRing.scale.setScalar(1+Math.sin(t*1.2)*.035);forestFireflies.children.forEach(p=>p.position.y=p.userData.baseY+Math.sin(t*1.4+p.userData.phase)*.16);}if(activated){ring.rotation.z=Math.sin(t*1.5)*.12;ring.scale.setScalar(1.2+Math.sin(t*3)*.08);glow.intensity=18+Math.sin(t*4)*5;}particles.children.forEach(p=>p.position.y+=Math.sin(t*1.5+p.userData.phase)*.0008);}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  update(dt,t);
  // Subtle idle breathing, weight shifts and occasional blinks make the cast feel present.
  for(const [id,figure] of characterFigures){
    const motion=characterMotion.get(id);
    const active=castStage.visible&&figure.visible;
    if(active){
      figure.position.y=motion.baseY+Math.sin(t*1.45+motion.phase)*.018;
      figure.rotation.y=Math.sin(t*.72+motion.phase)*.045;
      figure.rotation.z=Math.sin(t*.95+motion.phase)*.008;
      if(motion.blink<=0&&t>motion.nextBlink){
        motion.blink=.16;
        motion.nextBlink=t+2.8+Math.random()*3.5;
      }
      if(motion.blink>0)motion.blink=Math.max(0,motion.blink-dt);
      const blinkScale=motion.blink>0?Math.max(.08,Math.abs(motion.blink-.08)/.08):1;
      for(const eye of (figure.userData.blinkParts||[]))eye.scale.y=.82*.55+(.82*.45)*blinkScale;
    } else {
      figure.position.y=motion.baseY;
      figure.rotation.set(0,0,0);
      for(const eye of (figure.userData.blinkParts||[]))eye.scale.y=.82;
    }
  }
  renderer.render(scene,camera);
}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});