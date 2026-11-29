import * as THREE from 'three';

// These are deliberately neutral prototype designs. Canonical appearances for
// Cletus, Maddie, and Scott can replace the placeholders when book references
// are available. Pip's guardian/healer role is represented by a healing light.
export const CHARACTERS = [
  { id: 'cletus', name: 'Cletus', role: 'Player character', note: 'Prototype appearance — book details to be added', color: 0x5476a8, secondary: 0x202c48 },
  { id: 'maddie', name: 'Maddie', role: 'Player character', note: 'Prototype appearance — book details to be added', color: 0xb66b91, secondary: 0x43243c },
  { id: 'scott', name: 'Scott', role: 'Player character', note: 'Prototype appearance — book details to be added', color: 0x668c70, secondary: 0x243b31 },
  { id: 'pip', name: 'Pip', role: 'Guardian healer', note: 'A guardian healer from the story', color: 0xb58be8, secondary: 0x453064 }
];

const standard = (color, roughness = .78, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function addLimb(group, start, end, radius, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * .82, radius, direction.length(), 10), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

export function createCharacterFigure(character) {
  const group = new THREE.Group();
  const main = standard(character.color);
  const dark = standard(character.secondary);
  const skin = standard(0xb98f7d);
  const boot = standard(0x17151f);
  const isPip = character.id === 'pip';
  const scale = isPip ? .78 : 1;
  group.scale.setScalar(scale);

  // Simple stylized body silhouette; deliberately not a final canonical likeness.
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(.25, .48, 4, 8),
    main
  );
  torso.position.y = .91;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(.19, 16, 12), skin);
  head.position.y = 1.48;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(.195, 16, 10, 0, Math.PI * 2, 0, Math.PI * .56),
    dark
  );
  hair.position.y = 1.53;
  hair.castShadow = true;
  group.add(hair);

  addLimb(group, [-.18, 1.12, 0], [-.31, .63, 0], .095, main);
  addLimb(group, [.18, 1.12, 0], [.31, .63, 0], .095, main);
  addLimb(group, [-.11, .62, 0], [-.13, .13, 0], .105, dark);
  addLimb(group, [.11, .62, 0], [.13, .13, 0], .105, dark);

  for (const x of [-.13, .13]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.19, .1, .3), boot);
    foot.position.set(x, .07, .055);
    foot.castShadow = true;
    group.add(foot);
  }

  if (isPip) {
    const orbMaterial = new THREE.MeshStandardMaterial({
      color: 0xd9c2ff,
      emissive: 0xa85cff,
      emissiveIntensity: 2.5,
      roughness: .2
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.105, 16, 12), orbMaterial);
    orb.position.set(.48, 1.05, .05);
    group.add(orb);
    const aura = new THREE.PointLight(0xa96cff, 2.5, 2.5);
    aura.position.copy(orb.position);
    group.add(aura);
  }

  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return group;
}
