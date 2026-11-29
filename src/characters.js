import * as THREE from 'three';

// The three players are human. Their specific canonical likenesses remain
// provisional until their descriptions from the book are supplied.
// Pip is intentionally a non-human, dessert-inspired cat wizard/guardian.
export const CHARACTERS = [
  { id: 'cletus', name: 'Cletus', role: 'Player character', note: 'Human character · appearance can be refined to match the book', skin: 0xb77f65, hair: 0x17151a, outfit: 0x536b91, pants: 0x29364d, style: 'short' },
  { id: 'maddie', name: 'Maddie', role: 'Player character', note: 'Human character · appearance can be refined to match the book', skin: 0xe0ad8c, hair: 0xd8bd83, outfit: 0x9b607d, pants: 0x443047, style: 'long' },
  { id: 'scott', name: 'Scott', role: 'Player character', note: 'Human character · appearance can be refined to match the book', skin: 0xd39a78, hair: 0x17151a, outfit: 0x343b50, pants: 0x252b39, style: 'swept' },
  { id: 'pip', name: 'Pip', role: 'Dessert cat wizard · Guardian healer', note: 'A sweet little feline spellcaster with a healing glow', skin: 0xf0c7a4, hair: 0x8b5cba, outfit: 0x70439a, pants: 0x39244f, style: 'cat' }
];

const mat = (color, roughness = .78, metalness = 0, emissive = 0x000000, emissiveIntensity = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });

function mesh(group, geometry, material, position, scale) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  if (scale) object.scale.set(...scale);
  object.castShadow = true;
  object.receiveShadow = true;
  group.add(object);
  return object;
}
function limb(group, a, b, radiusA, radiusB, material) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const delta = new THREE.Vector3().subVectors(end, start);
  const object = mesh(group, new THREE.CylinderGeometry(radiusB, radiusA, delta.length(), 16), material, [0,0,0]);
  object.position.copy(start).add(end).multiplyScalar(.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
  return object;
}
function makeHuman(character) {
  const group = new THREE.Group();
  group.userData.blinkParts = [];
  const skin = mat(character.skin, .88), hair = mat(character.hair), shirt = mat(character.outfit), trousers = mat(character.pants), shoes = mat(0x24232a, .55);
  const eyeWhite = mat(0xf2e9df, .38), iris = mat(0x4b352c, .35), pupil = mat(0x17131a, .2), feature = mat(0x704b40);
  // Natural human proportions: head, neck, shoulders, torso, articulated limbs.
  mesh(group, new THREE.CapsuleGeometry(.235, .49, 8, 16), shirt, [0,1.05,0]);
  mesh(group, new THREE.CylinderGeometry(.075,.085,.16,16), skin, [0,1.43,0]);
  mesh(group, new THREE.SphereGeometry(.205,32,24), skin, [0,1.68,0], [1,.99,.9]);
  // Ears, nose, eyes and brows make the face read as human rather than a blank mannequin.
  for (const side of [-1,1]) {
    mesh(group, new THREE.SphereGeometry(.052,16,12), skin, [side*.205,1.68,0], [.7,1, .7]);
    const eyePart=mesh(group, new THREE.SphereGeometry(.038,16,12), eyeWhite, [side*.078,1.705,.174], [1,.82,.55]);
    group.userData.blinkParts.push(eyePart);
    mesh(group, new THREE.SphereGeometry(.019,12,10), iris, [side*.078,1.704,.196]);
    mesh(group, new THREE.SphereGeometry(.009,10,8), pupil, [side*.078,1.704,.211]);
    const brow = mesh(group, new THREE.CapsuleGeometry(.012,.065,3,8), hair, [side*.078,1.77,.177]);
    brow.rotation.z = side*.12;
  }
  mesh(group, new THREE.SphereGeometry(.035,12,10), skin, [0,1.65,.195], [.75,.8,.8]);
  mesh(group, new THREE.CapsuleGeometry(.009,.052,3,8), feature, [0,1.57,.184], [1,.6,1]);
  // Hair cap and distinct silhouette per person.
  mesh(group, new THREE.SphereGeometry(.214,24,16,0,Math.PI*2,0,Math.PI*.56), hair, [0,1.77,-.005], [1.03,1,.98]);
  if (character.style === 'long') {
    mesh(group, new THREE.CapsuleGeometry(.075,.38,5,12), hair, [-.18,1.48,-.035], [1,1,.8]);
    mesh(group, new THREE.CapsuleGeometry(.075,.38,5,12), hair, [.18,1.48,-.035], [1,1,.8]);
    mesh(group, new THREE.SphereGeometry(.12,16,12), hair, [0,1.78,.11], [1.5,.5,.8]);
  } else if (character.style === 'swept') {
    const sweep = mesh(group, new THREE.SphereGeometry(.15,18,12), hair, [.08,1.81,.025], [1.3,.55,1]);
    sweep.rotation.z = -.22;
  } else {
    mesh(group, new THREE.SphereGeometry(.13,18,12), hair, [0,1.79,.1], [1.2,.55,.8]);
  }
  // Scott's black over-ear headphones.
  if (character.id === 'scott') {
    const blackHeadphones = mat(0x101116, .38, .18);
    for (const side of [-1, 1]) {
      mesh(group,new THREE.SphereGeometry(.057,20,16),blackHeadphones,[side*.235,1.69,.005],[.72,1,1]);
    }
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.235,1.7,.005),
      new THREE.Vector3(-.22,1.88,.005),
      new THREE.Vector3(0,1.96,.005),
      new THREE.Vector3(.22,1.88,.005),
      new THREE.Vector3(.235,1.7,.005)
    ]);
    mesh(group,new THREE.TubeGeometry(bandCurve,32,.025,10,false),blackHeadphones,[0,0,0]);
  }
  // Maddie's signature accessories and makeup, based on the author's description.
  if (character.id === 'maddie') {
    const glasses = mat(0x302633, .35, .25);
    const pinkHeadphones = mat(0xf18fbd, .42, .08);
    const makeup = mat(0xb85d83, .45);
    // Round glasses frames, bridge, and short temples.
    for (const side of [-1, 1]) {
      const lens = mesh(group, new THREE.TorusGeometry(.064,.008,8,32), glasses, [side*.078,1.705,.216]);
      lens.scale.set(1,1,1);
      limb(group,[side*.14,1.705,.205],[side*.25,1.72,.02],.008,.006,glasses);
      // Subtle eyeshadow and lipstick make the makeup visible without exaggeration.
      mesh(group,new THREE.SphereGeometry(.044,16,10),makeup,[side*.078,1.748,.18],[1,.24,.25]);
    }
    limb(group,[-.014,1.705,.22],[.014,1.705,.22],.008,.008,glasses);
    mesh(group,new THREE.SphereGeometry(.032,16,10),makeup,[0,1.565,.19],[1.4,.55,.45]);
    // Pink over-ear headphones: padded ear cups and an arched headband.
    for (const side of [-1,1]) {
      mesh(group,new THREE.CylinderGeometry(.052,.052,.045,24),pinkHeadphones,[side*.235,1.69,.005],[1,1,1]);
      mesh(group,new THREE.SphereGeometry(.057,20,16),pinkHeadphones,[side*.235,1.69,.005],[.72,1,1]);
    }
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.235,1.7,.005),
      new THREE.Vector3(-.22,1.88,.005),
      new THREE.Vector3(0,1.96,.005),
      new THREE.Vector3(.22,1.88,.005),
      new THREE.Vector3(.235,1.7,.005)
    ]);
    mesh(group,new THREE.TubeGeometry(bandCurve,32,.025,10,false),pinkHeadphones,[0,0,0]);
  }
  // Arms with elbows and hands.
  for (const side of [-1,1]) {
    limb(group,[side*.22,1.25,0],[side*.34,.91,.015],.075,.06,shirt);
    limb(group,[side*.34,.91,.015],[side*.39,.62,.07],.06,.045,skin);
    mesh(group,new THREE.SphereGeometry(.055,14,12),skin,[side*.39,.59,.075]);
    // Legs, knees and shoes.
    limb(group,[side*.115,.78,0],[side*.13,.42,.015],.105,.085,trousers);
    limb(group,[side*.13,.42,.015],[side*.14,.12,.035],.08,.065,trousers);
    mesh(group,new THREE.SphereGeometry(.09,16,12),shoes,[side*.14,.085,.11],[1,.55,1.55]);
  }
  // Cozy, fashionable knitwear details for Scott's polished casual look.
  if (character.id === 'scott') {
    const trim = mat(0xb8a783,.72);
    const knit = mat(0x59647b,.92);
    mesh(group,new THREE.TorusGeometry(.105,.022,8,24),knit,[0,1.34,.015],[1,.7,1]);
    // Soft scarf draped over the sweater, with a short hanging end.
    mesh(group,new THREE.TorusGeometry(.13,.035,10,28,Math.PI*1.65),trim,[0,1.34,.08],[1,.8,1]);
    mesh(group,new THREE.CapsuleGeometry(.035,.2,5,10),trim,[.09,1.18,.18],[1,1,1]).rotation.z=-.12;
    // Subtle sweater cuffs and hem give the outfit a layered, comfortable finish.
    mesh(group,new THREE.TorusGeometry(.205,.018,8,28),knit,[0,.82,0],[1,.55,.8]);
  } else {
    mesh(group,new THREE.TorusGeometry(.105,.018,8,24),mat(0xd7c4b2,.7),[0,1.34,.015],[1,.7,1]);
  }
  // Cletus is tall and thin, with dark hair, per the author's description.
  if (character.id === 'cletus') group.scale.set(.84, 1.13, .84);
  if (character.id === 'maddie') group.scale.set(.88, 1.02, .88);
  // Scott is shorter than Cletus but taller than Maddie, and slim.
  if (character.id === 'scott') group.scale.set(.86, .96, .86);
  return group;
}
function makePip() {
  const group = new THREE.Group();
  group.userData.blinkParts = [];
  const fur = mat(0xf1d3ad,.9), cream = mat(0xffe7c9,.92), chocolate = mat(0x87533e), robe = mat(0x75469d,.72), robeTrim = mat(0xe5b6fa,.5,.15), hat = mat(0x553078,.65), pink = mat(0xd889a5);
  const eye = mat(0x25182e,.2), glowMat = mat(0xffd98a,.2,.1,0xffa83d,2.2);
  // Cat body, paws, tail and large expressive feline head.
  mesh(group,new THREE.SphereGeometry(.28,24,18),fur,[0,.68,0],[1,.92,.85]);
  mesh(group,new THREE.SphereGeometry(.31,28,22),fur,[0,1.18,.02],[1.08,.94,.86]);
  for (const side of [-1,1]) {
    const ear=mesh(group,new THREE.ConeGeometry(.15,.48,20),fur,[side*.205,1.52,-.005]);
    ear.rotation.z=side*-.2;
    mesh(group,new THREE.ConeGeometry(.082,.34,16),pink,[side*.205,1.54,.045]);
    const eyePart=mesh(group,new THREE.SphereGeometry(.035,12,10),eye,[side*.12,1.22,.275],[1,.8,.5]);
    group.userData.blinkParts.push(eyePart);
    mesh(group,new THREE.SphereGeometry(.023,12,10),mat(0xfff4dc,.3),[side*.12,1.22,.294]);
    // Short arms hang naturally at Pip's sides like a tiny upright person.
    limb(group,[side*.2,.96,.02],[side*.34,.72,.12],.075,.06,fur);
    mesh(group,new THREE.SphereGeometry(.075,16,12),cream,[side*.34,.69,.13],[1,.7,1.1]);
    // Whiskers.
    for(let i=0;i<2;i++){
      const whisker=limb(group,[side*.12,1.1,.25],[side*.34,1.12-i*.055,.26],.006,.003,cream);
    }
  }
  mesh(group,new THREE.SphereGeometry(.075,16,12),cream,[0,1.1,.245],[1.3,.7,.6]);
  mesh(group,new THREE.SphereGeometry(.027,12,10),pink,[0,1.15,.293]);
  const tail=mesh(group,new THREE.TorusGeometry(.22,.055,10,24,Math.PI*1.35),fur,[.22,.55,-.08]);
  tail.rotation.set(Math.PI/2,.2,-.7);
  // Bipedal stance: Pip walks upright on two short legs, like a tiny person.
  // Little wizard robe and collar.
  mesh(group,new THREE.ConeGeometry(.39,.72,32),robe,[0,.72,0],[1,1,.88]);
  for (const side of [-1,1]) {
    limb(group,[side*.12,.48,.015],[side*.13,.17,.035],.075,.065,fur);
    mesh(group,new THREE.SphereGeometry(.095,16,12),cream,[side*.13,.105,.12],[1,.58,1.5]);
  }
  mesh(group,new THREE.TorusGeometry(.29,.035,10,32),robeTrim,[0,1.04,.01],[1,1,.9]);
  for(const side of [-1,1]) limb(group,[side*.2,.93,.03],[side*.38,.7,.1],.075,.06,fur);
  // Tall, floppy wizard hat with a dessert-like swirl and star accents.
  const brim=mesh(group,new THREE.CylinderGeometry(.34,.34,.055,32),hat,[0,1.55,0]);
  mesh(group,new THREE.ConeGeometry(.22,.62,32),hat,[0,1.87,0]);
  mesh(group,new THREE.TorusGeometry(.12,.055,12,24),mat(0xf5b5d1,.4),[0,2.2,0],[1,1,.8]);
  mesh(group,new THREE.SphereGeometry(.07,16,12),mat(0xffe7a6,.25,0,0xffc65c,1.2),[0,2.29,0]);
  // Healing wand/orb: Pip's guardian-healer signature.
  limb(group,[.37,.72,.08],[.54,1.14,.08],.025,.018,chocolate);
  mesh(group,new THREE.SphereGeometry(.105,20,16),glowMat,[.55,1.2,.08]);
  const aura=new THREE.PointLight(0xffb95f,2.4,3);aura.position.set(.55,1.2,.08);group.add(aura);
  // A few candy-like buttons on the robe.
  for(let i=0;i<3;i++)mesh(group,new THREE.SphereGeometry(.035,12,10),i%2?pink:glowMat,[0,.82-i*.15,.32]);
  // Pip is deliberately much shorter than the human cast.
  group.scale.set(.78,.72,.78);
  return group;
}
export function createCharacterFigure(character) {
  const figure = character.id === 'pip' ? makePip() : makeHuman(character);
  figure.traverse(object => {
    if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; }
  });
  return figure;
}
