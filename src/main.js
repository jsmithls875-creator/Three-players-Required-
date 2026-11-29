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
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
mount.appendChild(renderer.domElement);

const material = (color, roughness=.8, metalness=0, emissive=0x000000, intensity=0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity:intensity });
const room = new THREE.Group(); scene.add(room);
const wall = material(0x171522), floor = material(0x211b2a), wood = material(0x39283a), dark = material(0x090911,.35,.25);
const purple = material(0x6b20a8,.3,.2,0x9b2bff,2.2);
function box(name,size,pos,mat,cast=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.name=name;m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;room.add(m);return m;
}
box('floor',[12,.2,12],[0,-.12,0],floor);
box('back wall',[12,4,.2],[0,2,-6],wall);box('left wall',[.2,4,12],[-6,2,0],wall);box('right wall',[.2,4,12],[6,2,0],wall);
box('ceiling',[12,.2,12],[0,4,0],material(0x100e19),false);
box('rug',[4,.025,3],[0,.005,1.1],material(0x302239),false);
box('desk top',[2.6,.16,.9],[0,1.05,-3.65],wood);
for(const x of [-1.12,1.12])for(const z of [-3.98,-3.32])box('desk leg',[.12,1,.12],[x,.52,z],dark);
box('monitor body',[1.35,.88,.12],[0,1.62,-3.72],dark);
const screen=box('mysterious computer screen',[1.19,.69,.025],[0,1.65,-3.645],material(0x030207,.2,0,0x160b20,.45),false);
box('monitor stand',[.16,.28,.16],[0,1.13,-3.72],dark);box('monitor base',[.55,.06,.28],[0,1.08,-3.72],dark);
box('keyboard',[.8,.035,.24],[0,1.16,-3.05],material(0x17151e),false);
box('bed frame',[2.5,.35,3.1],[-3.5,.2,.1],wood);box('mattress',[2.42,.25,3.02],[-3.5,.48,.1],material(0x62546d));
box('pillow',[1,.18,.6],[-3.5,.68,-.95],material(0xb6a9bd));box('blanket',[2.44,.12,1.75],[-3.5,.66,.55],material(0x29233a));
box('wardrobe',[1.5,3,.8],[4.6,1.5,-5.45],material(0x241b2a));
for(const x of [4.25,4.95])box('wardrobe door',[.66,2.8,.045],[x,1.5,-5.02],wood);
scene.add(new THREE.HemisphereLight(0x9a83bf,0x17101d,.45));
const moon=new THREE.DirectionalLight(0x9581c6,.7);moon.position.set(-4,7,4);moon.castShadow=true;scene.add(moon);
const lamp=new THREE.PointLight(0x9c5bd7,18,8,2);lamp.position.set(0,2.9,-3.1);scene.add(lamp);
const portal=new THREE.Group();portal.position.set(0,1.65,-3.60);scene.add(portal);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.025,12,64),purple);portal.add(ring);
const core=new THREE.Mesh(new THREE.CircleGeometry(.34,48),new THREE.MeshBasicMaterial({color:0x10051d,transparent:true,opacity:.95}));portal.add(core);
const glow=new THREE.PointLight(0x9b38ff,0,3);glow.position.set(0,1.8,-3.2);scene.add(glow);
const particles=new THREE.Group();scene.add(particles);
for(let i=0;i<30;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.018,6,6),new THREE.MeshBasicMaterial({color:i%2?0xc68aff:0x7d32c7}));p.position.set((Math.random()-.5)*1.8,1.3+Math.random()*1.5,-3.4-Math.random()*.5);p.userData.phase=Math.random()*6.28;particles.add(p);}

// First world beyond the computer: a quiet, unsettling forest clearing.
const forestWorld = new THREE.Group();
scene.add(forestWorld);
forestWorld.visible = false;
const forestGround = new THREE.Mesh(new THREE.PlaneGeometry(90,90), material(0x101a19,1));
forestGround.rotation.x = -Math.PI/2;
forestGround.position.y = -.13;
forestGround.receiveShadow = true;
forestWorld.add(forestGround);
const forestPath = new THREE.Mesh(new THREE.PlaneGeometry(3.2,34), material(0x29232a,1));
forestPath.rotation.x = -Math.PI/2;
forestPath.position.set(0,-.115,-7);
forestWorld.add(forestPath);
const forestMoon = new THREE.HemisphereLight(0x8ba6c0,0x10100f,.72);
forestWorld.add(forestMoon);
const forestKey = new THREE.DirectionalLight(0x9bb5d0,.85);
forestKey.position.set(-5,9,3);
forestKey.castShadow = true;
forestWorld.add(forestKey);
const forestMist = new THREE.PointLight(0x536d83,18,24,2);
forestMist.position.set(0,3,-7);
forestWorld.add(forestMist);
const trunkMat = material(0x302a2b), leafMats = [material(0x182b2a),material(0x203331),material(0x26372f)];
for (let i=0;i<26;i++) {
  const side = i%2===0 ? -1 : 1;
  const z = -15 + Math.floor(i/2)*2.35 + (Math.random()-.5)*1.2;
  const x = side*(4.2+Math.random()*5.5);
  const height = 3.2+Math.random()*2.8;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16,.28,height,8),trunkMat);
  trunk.position.set(x,height/2-.12,z); trunk.castShadow=true; forestWorld.add(trunk);
  for(let crown=0;crown<3;crown++){
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(1.05+Math.random()*.45,2.2,8),leafMats[i%leafMats.length]);
    foliage.position.set(x,height*.58+crown*.72,z);
    foliage.castShadow=true; forestWorld.add(foliage);
  }
}
const stoneMat = material(0x34323c,.9);
for(let i=0;i<13;i++){
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(.25+Math.random()*.35,0),stoneMat);
  stone.position.set((Math.random()-.5)*9,.08,-2-Math.random()*17);
  stone.scale.y=.55; stone.castShadow=true; forestWorld.add(stone);
}
// A distant, softly glowing landmark gives the player a point to explore toward.
const distantMarker = new THREE.Group();
distantMarker.position.set(0,1.7,-20);
forestWorld.add(distantMarker);
const markerRing = new THREE.Mesh(new THREE.TorusGeometry(.8,.045,12,48),material(0x8c64c8,.3,.1,0x7d45c8,2));
distantMarker.add(markerRing);
const markerCore = new THREE.Mesh(new THREE.CircleGeometry(.74,40),new THREE.MeshBasicMaterial({color:0x171021,transparent:true,opacity:.82}));
distantMarker.add(markerCore);
const markerLight = new THREE.PointLight(0x8d6bc9,9,8,2);
distantMarker.add(markerLight);
const forestFireflies = new THREE.Group();
forestWorld.add(forestFireflies);
for(let i=0;i<36;i++){
  const fly = new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),new THREE.MeshBasicMaterial({color:i%2?0x9ed7c3:0xbca2ed}));
  fly.position.set((Math.random()-.5)*14,.4+Math.random()*3,-Math.random()*22);
  fly.userData.phase=Math.random()*Math.PI*2;
  forestFireflies.add(fly);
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
for (const character of CHARACTERS) {
  const figure = createCharacterFigure(character);
  figure.position.set(0,.2,-1.45);
  figure.visible = character.id === 'cletus';
  castStage.add(figure);
  characterFigures.set(character.id, figure);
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
function enterForest(){inForest=true;room.visible=false;portal.visible=false;particles.visible=false;forestWorld.visible=true;scene.background=new THREE.Color(0x10191d);scene.fog=new THREE.Fog(0x10191d,7,34);camera.position.set(0,1.65,3.5);yaw=0;pitch=0;camera.rotation.set(0,0,0);objective.textContent='OBJECTIVE: Explore the world beyond the screen';dialogue.classList.add('hidden');}\nfunction interact(){if(!started)return;if(inForest){say('The trees shift in the mist. The distant light is the only landmark you can make out.');return;}if(portalReady){enterForest();return;}if(activated)return;const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);raycaster.set(camera.position,dir);const hits=raycaster.intersectObjects(interactables,false);if(hits.length&&hits[0].distance<3.2){activated=true;objective.textContent='OBJECTIVE: The signal has answered';screen.material=material(0x08020d,.2,0,0x5b168a,1.8);glow.intensity=22;ring.scale.setScalar(1.35);say(lines[0]);}else say('Move toward the computer and try again.');}
function update(dt,t){if(!started)return;const f=(keys.has('w')||keys.has('arrowup')||touchMove.has('forward')?1:0)-(keys.has('s')||keys.has('arrowdown')||touchMove.has('back')?1:0);const s=(keys.has('d')||keys.has('arrowright')||touchMove.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||touchMove.has('left')?1:0);const move=new THREE.Vector3(s,0,-f);if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(move,3.1*dt);camera.position.x=THREE.MathUtils.clamp(camera.position.x,inForest?-18:-5.35,inForest?18:5.35);camera.position.z=THREE.MathUtils.clamp(camera.position.z,inForest?-24:-5.35,inForest?5.5:5.35);}camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;const d=camera.position.distanceTo(new THREE.Vector3(0,1.65,-3.65));interactButton.style.display=(!inForest&&((!activated&&d<3.3)||(portalReady&&d<4.5)))?'block':'none';if(inForest){markerRing.rotation.z=Math.sin(t*.55)*.08;forestFireflies.children.forEach(p=>p.position.y+=Math.sin(t*1.8+p.userData.phase)*.0015);}if(activated){ring.rotation.z=Math.sin(t*1.5)*.12;ring.scale.setScalar(1.2+Math.sin(t*3)*.08);glow.intensity=18+Math.sin(t*4)*5;}particles.children.forEach(p=>p.position.y+=Math.sin(t*1.5+p.userData.phase)*.0008);}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;update(dt,t);renderer.render(scene,camera);}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});