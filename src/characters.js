import * as THREE from 'three';

// The three players are human. Their specific canonical likenesses remain
// provisional until their descriptions from the book are supplied.
// Pip is intentionally a non-human, dessert-inspired cat wizard/guardian.
export const CHARACTERS = [
  { id: 'cletus', name: 'Cletus', role: 'Player character', note: 'Human character · appearance can be refined to match the book', skin: 0xb77f65, hair: 0x17151a, outfit: 0x536b91, pants: 0x29364d, style: 'short' },
  { id: 'maddie', name: 'Maddie', role: 'Player character', note: 'Stylized 3D heroine with a dark bob, blue eyes and a violet jacket', skin: 0xe0ad8c, hair: 0x17131a, outfit: 0x30205f, pants: 0x28223d, eye: 0x72b9ed, style: 'bob' },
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
  const skin = mat(character.skin, .9), hair = mat(character.hair, .82), shirt = mat(character.outfit, .88), trousers = mat(character.pants, .9), shoes = mat(0x24232a, .62);
  const eyeWhite = mat(0xf8f4ef, .32), iris = mat(character.eye || 0x514039, .28), pupil = mat(0x10121a, .2), feature = mat(0x80594c);
  const seam = mat(0xffffff, .92);
  const add = (geometry, material, position, scale) => mesh(group, geometry, material, position, scale);
  const smoothLimb = (a,b,r1,r2,material) => {
    const p1=new THREE.Vector3(...a), p2=new THREE.Vector3(...b), d=p2.clone().sub(p1);
    const part=mesh(group,new THREE.CylinderGeometry(r2,r1,d.length(),24,2),material,[0,0,0]);
    part.position.copy(p1).add(p2).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    return part;
  };
  // More natural adult proportions: smaller head, longer legs, shaped shoulders and waist.
  const torsoProfile = [
    new THREE.Vector2(.145,-.47), new THREE.Vector2(.19,-.39), new THREE.Vector2(.205,-.18),
    new THREE.Vector2(.235,.12), new THREE.Vector2(.29,.31), new THREE.Vector2(.255,.43),
    new THREE.Vector2(.12,.48), new THREE.Vector2(0,.48)
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile,32),shirt);
  torso.position.set(0,1.03,0); torso.castShadow=true; torso.receiveShadow=true; group.add(torso);
  // Neck and softly shaped head, with ears and a subtle jaw.
  add(new THREE.CylinderGeometry(.065,.075,.16,24),skin,[0,1.49,0]);
  add(new THREE.SphereGeometry(.174,48,40),skin,[0,1.69,0],[.91,1.12,.88]);
  // Soft cheek volume and a gentle chin create the polished, animated-film face shape.
  add(new THREE.SphereGeometry(.073,28,20),skin,[-.105,1.635,.09],[1,.62,.42]);
  add(new THREE.SphereGeometry(.073,28,20),skin,[.105,1.635,.09],[1,.62,.42]);
  add(new THREE.SphereGeometry(.125,28,20),skin,[0,1.605,.015],[.9,.62,.82]);
  for (const side of [-1,1]) {
    add(new THREE.SphereGeometry(.038,20,16),skin,[side*.166,1.68,0],[.72,1,.72]);
    const eyePart=add(new THREE.SphereGeometry(.039,32,24),eyeWhite,[side*.064,1.704,.148],[1.12,.82,.5]);
    group.userData.blinkParts.push(eyePart);
    add(new THREE.SphereGeometry(.025,28,20),iris,[side*.064,1.704,.164],[1,1,.56]);
    add(new THREE.SphereGeometry(.012,20,16),pupil,[side*.064,1.704,.176]);
    add(new THREE.SphereGeometry(.006,12,10),seam,[side*.055,1.718,.181]);
    const brow=add(new THREE.CapsuleGeometry(.008,.047,3,8),hair,[side*.064,1.75,.148]);
    brow.rotation.z=side*.1;
  }
  add(new THREE.SphereGeometry(.031,24,18),skin,[0,1.655,.16],[.72,.9,.76]);
  add(new THREE.SphereGeometry(.023,20,14),feature,[0,1.565,.15],[1.45,.48,.5]);
  // Subtle sculpted lips and a tiny lower-lip highlight.
  add(new THREE.SphereGeometry(.031,20,14),mat(0xb96f70,.48),[0,1.535,.151],[1.25,.42,.34]);
  add(new THREE.SphereGeometry(.018,16,12),mat(0xd58b89,.42),[0,1.523,.153],[1.1,.3,.28]);
  // Hairline and layered locks create a less toy-like silhouette.
  add(new THREE.SphereGeometry(.179,32,20,0,Math.PI*2,0,Math.PI*.53),hair,[0,1.79,-.012],[1.02,.92,.98]);
  if (character.style === 'bob') {
    // Layered chin-length bob with side-swept fringe, matching the supplied stylized reference.
    add(new THREE.SphereGeometry(.188,40,28),hair,[0,1.765,-.018],[1.08,1.02,1.04]);
    const fringe=add(new THREE.SphereGeometry(.145,32,22),hair,[-.055,1.815,.095],[1.34,.48,.86]);
    fringe.rotation.z=.22;
    for(const side of [-1,1]) {
      const lock=add(new THREE.CapsuleGeometry(.052,.31,10,20),hair,[side*.157,1.56,.005],[1,.98,.9]);
      lock.rotation.z=side*.08;
      add(new THREE.ConeGeometry(.045,.15,16),hair,[side*.16,1.39,.025]);
    }
    // Fine curved fringe strands add definition without a plastic helmet silhouette.
    for(let i=0;i<5;i++) {
      const strand=add(new THREE.CapsuleGeometry(.009,.11,5,10),hair,[-.11+i*.045,1.79,.145]);
      strand.rotation.z=-.32+i*.11;
    }
  } else if (character.style === 'long') {
    for(const side of [-1,1]) {
      const lock=add(new THREE.CapsuleGeometry(.052,.42,8,16),hair,[side*.145,1.48,-.035],[1,1,.92]);
      lock.rotation.z=side*-.035;
    }
    add(new THREE.SphereGeometry(.105,24,16),hair,[0,1.79,.09],[1.45,.48,.82]);
    // A few tapered strands break up the smooth hair curtain.
    for(const side of [-1,1]) for(let i=0;i<3;i++)
      add(new THREE.ConeGeometry(.018,.19,10),hair,[side*(.15+i*.012),1.34-i*.035,-.015]);
  } else if (character.style === 'swept') {
    const fringe=add(new THREE.SphereGeometry(.145,28,18),hair,[.045,1.815,.065],[1.35,.48,.9]);
    fringe.rotation.z=-.28;
    add(new THREE.SphereGeometry(.12,24,16),hair,[-.09,1.79,-.07],[1,.62,.9]);
  } else {
    const fringe=add(new THREE.SphereGeometry(.14,24,16),hair,[-.075,1.79,.075],[1.22,.48,.88]);
    fringe.rotation.z=.2;
  }
  // Shoulder caps, shaped sleeves, forearms and articulated hands.
  for (const side of [-1,1]) {
    add(new THREE.SphereGeometry(.105,24,18),shirt,[side*.245,1.31,0],[1,.9,.92]);
    smoothLimb([side*.25,1.31,0],[side*.33,.98,.012],.085,.062,shirt);
    add(new THREE.SphereGeometry(.062,18,14),shirt,[side*.33,.98,.012]);
    smoothLimb([side*.33,.98,.012],[side*.365,.69,.045],.06,.039,skin);
    add(new THREE.SphereGeometry(.047,18,14),skin,[side*.365,.68,.045],[.9,1,.82]);
    // Individual fingers and thumb give the hands a human silhouette.
    for(let finger=0;finger<4;finger++){
      const x=side*(.34+(finger-1.5)*.018);
      smoothLimb([x,.66,.055],[x+side*(finger-1.5)*.008,.595,.07],.009,.006,skin);
    }
    smoothLimb([side*.33,.665,.06],[side*.30,.615,.09],.012,.008,skin);
    // Hip, thigh, knee, calf and shoe.
    add(new THREE.SphereGeometry(.09,20,16),trousers,[side*.105,.77,0],[1,.85,.92]);
    smoothLimb([side*.105,.78,0],[side*.115,.43,.008],.092,.071,trousers);
    add(new THREE.SphereGeometry(.071,18,14),trousers,[side*.115,.42,.008]);
    smoothLimb([side*.115,.42,.008],[side*.12,.13,.018],.067,.047,trousers);
    add(new THREE.SphereGeometry(.075,20,14),shoes,[side*.12,.075,.075],[1,.55,1.55]);
    // Fine cuff seams at the wrist and ankle.
    const cuff=mat(character.outfit,.9);
    const wrist=add(new THREE.TorusGeometry(.044,.008,8,20),cuff,[side*.36,.72,.045]);
    wrist.rotation.x=Math.PI/2;
  }
  // Clothing construction details: collar, placket, seams and subtle fabric folds.
  add(new THREE.TorusGeometry(.09,.012,10,28),mat(0x292735,.9),[0,1.43,.012],[1,.72,.85]);
  add(new THREE.CylinderGeometry(.008,.008,.27,8),mat(0x292735,.9),[0,1.13,.205]);
  for(let i=0;i<3;i++) add(new THREE.SphereGeometry(.012,10,8),mat(0xc7b7a8,.65),[0,1.19-i*.075,.207]);
  if (character.id === 'scott') {
    const blackHeadphones=mat(0x101116,.42,.12);
    for(const side of [-1,1]) add(new THREE.SphereGeometry(.045,24,18),blackHeadphones,[side*.195,1.68,0],[.75,1,1]);
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.195,1.69,0),new THREE.Vector3(-.18,1.86,0),new THREE.Vector3(0,1.93,0),new THREE.Vector3(.18,1.86,0),new THREE.Vector3(.195,1.69,0)]);
    const band=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.018,12,false),blackHeadphones); group.add(band);
    const trim=mat(0xb8a783,.72);
    add(new THREE.TorusGeometry(.12,.024,10,28,Math.PI*1.65),trim,[0,1.37,.06],[1,.8,1]);
    add(new THREE.CapsuleGeometry(.027,.17,6,12),trim,[.075,1.19,.15]).rotation.z=-.12;
  }
  if (character.id === 'maddie') {
    // Violet tailored lapels and an ornate silver choker echo the visual reference.
    const violet=mat(0x24164f,.62), silver=mat(0xc8cbd8,.28,.72), emblem=mat(0xd9dbe5,.3,.65);
    for(const side of [-1,1]) {
      const lapel=add(new THREE.BufferGeometry(),violet,[0,0,0]);
      const vertices=new Float32Array([side*.075,1.39,.205,side*.22,1.31,.12,side*.145,1.12,.205]);
      lapel.geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
      lapel.geometry.setIndex([0,1,2]); lapel.geometry.computeVertexNormals();
      lapel.material.side=THREE.DoubleSide;
    }
    const choker=add(new THREE.TorusGeometry(.083,.012,10,36),silver,[0,1.445,.025]);
    choker.rotation.x=Math.PI/2;
    add(new THREE.CircleGeometry(.047,32),silver,[0,1.435,.105]);
    add(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(0,1.46);s.quadraticCurveTo(-.035,1.43,0,1.405);s.quadraticCurveTo(.035,1.43,0,1.46);return s;})()),emblem,[0,0,.112]);
  }
  // Individual stature: Cletus tallest, Scott in the middle, Maddie slightly shorter.
  if (character.id === 'cletus') group.scale.set(.86,1.12,.86);
  if (character.id === 'maddie') group.scale.set(.92,1,.92);
  if (character.id === 'scott') group.scale.set(.9,1.06,.9);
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
}using System.Collections;
using UnityEngine;

public class LifelikeCharacterMotion : MonoBehaviour
{
    [Header("Blink Settings")]
    public SkinnedMeshRenderer faceMesh;
    public int blinkBlendShapeIndex = 0;
    public float minBlinkInterval = 2.5f;
    public float maxBlinkInterval = 6.0f;
    public float blinkDuration = 0.14f;

    [Header("Subtle Breathing")]
    public Transform chestBone;
    public float breathSpeed = 1.6f;
    public float breathAmount = 0.008f;

    private Vector3 chestBaseLocalPos;

    private void Start()
    {
        if (chestBone != null)
            chestBaseLocalPos = chestBone.localPosition;

        StartCoroutine(BlinkRoutine());
    }

    private void Update()
    {
        if (chestBone != null)
        {
            float wave = Mathf.Sin(Time.time * breathSpeed);
            chestBone.localPosition = chestBaseLocalPos + Vector3.up * (wave * breathAmount);
        }
    }

    private IEnumerator BlinkRoutine()
    {
        while (true)
        {
            yield return new WaitForSeconds(Random.Range(minBlinkInterval, maxBlinkInterval));

            // Occasional double-blink for realism
            int blinks = Random.value < 0.15f ? 2 : 1;
            for (int b = 0; b < blinks; b++)
            {
                yield return AnimateBlink(0f, 100f, blinkDuration * 0.45f);
                yield return AnimateBlink(100f, 0f, blinkDuration * 0.55f);
                if (b < blinks - 1)
                    yield return new WaitForSeconds(0.06f);
            }
        }
    }

    private IEnumerator AnimateBlink(float from, float to, float duration)
    {
        if (faceMesh == null || blinkBlendShapeIndex < 0) yield break;

        float elapsed = 0f;
        while (elapsed < duration)
        {
            elapsed += Time.deltaTime;
            float t = Mathf.Clamp01(elapsed / duration);
            // Smooth ease-in-out curve
            float smoothT = t * t * (3f - 2f * t);
            float weight = Mathf.Lerp(from, to, smoothT);
            faceMesh.SetBlendShapeWeight(blinkBlendShapeIndex, weight);
            yield return null;
        }
        faceMesh.SetBlendShapeWeight(blinkBlendShapeIndex, to);
    }
}
