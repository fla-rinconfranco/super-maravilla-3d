'use strict';

// =========================================================================
// 6. MODELOS 3D: MARIO WONDER, ELEFANTE MARIO ARTICULADO, TOAD, FLOR
// =========================================================================
function buildMarioModel() {
  var root = new THREE.Group();
  var redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
  var denimMat = new THREE.MeshStandardMaterial({ map: TEX.denim, roughness: 0.55 });
  var skinMat = new THREE.MeshStandardMaterial({ color: 0xffcfa3, roughness: 0.45 });
  var blushMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
  var hairMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });
  var gloveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  var bootMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 });
  var soleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
  var goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });

  var normalGrp = new THREE.Group();
  var bodyPivot = new THREE.Group();
  normalGrp.add(bodyPivot);

  var torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), denimMat);
  torso.scale.set(0.95, 1.12, 0.88); torso.position.y = 0.68; torso.castShadow = true;
  bodyPivot.add(torso);

  var chest = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.32, 14), redMat);
  chest.position.y = 0.84;
  bodyPivot.add(chest);

  [-0.14, 0.14].forEach(function (bx) {
    var btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), goldMat);
    btn.position.set(bx, 0.74, 0.29);
    bodyPivot.add(btn);
  });

  var headGrp = new THREE.Group();
  headGrp.position.y = 1.24;
  bodyPivot.add(headGrp);

  var head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), skinMat);
  head.castShadow = true;
  headGrp.add(head);

  var nose = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), skinMat);
  nose.scale.set(1.15, 0.9, 1.0); nose.position.set(0, -0.02, 0.33);
  headGrp.add(nose);

  [-0.17, 0.17].forEach(function (cx) {
    var cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), blushMat);
    cheek.scale.set(1.2, 0.7, 0.5); cheek.position.set(cx, -0.08, 0.27);
    headGrp.add(cheek);
  });

  var eyeMat = new THREE.MeshBasicMaterial({ map: TEX.marioEye });
  [-0.11, 0.11].forEach(function (ex) {
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), eyeMat);
    eye.scale.set(0.75, 1.2, 0.45); eye.position.set(ex, 0.08, 0.28);
    headGrp.add(eye);
  });

  for (var m = -2; m <= 2; m++) {
    var ml = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), hairMat);
    ml.position.set(m * 0.068, -0.11 - Math.abs(m) * 0.012, 0.305 - Math.abs(m) * 0.02);
    headGrp.add(ml);
  }

  var capGrp = new THREE.Group();
  capGrp.position.set(0, 0.14, -0.02); capGrp.rotation.x = -0.18;
  var capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.365, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), redMat);
  capCrown.castShadow = true;
  var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.06, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84), redMat);
  brim.position.set(0, 0.02, 0.18);
  var emblem = new THREE.Mesh(new THREE.CircleGeometry(0.115, 16), new THREE.MeshBasicMaterial({ map: TEX.capEmblem }));
  emblem.position.set(0, 0.16, 0.345);
  capGrp.add(capCrown, brim, emblem);
  headGrp.add(capGrp);

  function makeArm(side) {
    var shoulder = new THREE.Group(); shoulder.position.set(side * 0.34, 0.92, 0);
    var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 10), redMat); sleeve.position.y = -0.15;
    var glove = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 12), gloveMat); glove.position.y = -0.34;
    shoulder.add(sleeve, glove); bodyPivot.add(shoulder);
    return { shoulder: shoulder };
  }
  var armL = makeArm(-1), armR = makeArm(1);

  function makeLeg(side) {
    var hip = new THREE.Group(); hip.position.set(side * 0.15, 0.44, 0);
    var pant = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.28, 10), denimMat); pant.position.y = -0.14;
    var boot = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), bootMat); boot.scale.set(0.95, 0.82, 1.38); boot.position.set(0, -0.32, 0.05);
    var sole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), soleMat); sole.scale.set(0.95, 1, 1.35); sole.position.set(0, -0.41, 0.05);
    hip.add(pant, boot, sole); bodyPivot.add(hip);
    return { hip: hip };
  }
  var legL = makeLeg(-1), legR = makeLeg(1);
  root.add(normalGrp);

  // --- ELEFANTE MARIO 3D ---
  var eleGrp = new THREE.Group(); eleGrp.visible = false;
  var eleSkin = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55 });
  var earPink = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
  var eleBodyPivot = new THREE.Group(); eleGrp.add(eleBodyPivot);

  var eleBelly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), denimMat);
  eleBelly.scale.set(1.05, 1.0, 0.98); eleBelly.position.y = 0.88; eleBelly.castShadow = true;
  eleBodyPivot.add(eleBelly);
  var eleShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.42, 16), redMat); eleShirt.position.y = 1.18;
  eleBodyPivot.add(eleShirt);

  [-0.22, 0.22].forEach(function (bx) {
    var b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), goldMat); b.position.set(bx, 1.0, 0.56);
    eleBodyPivot.add(b);
  });

  var eleHead = new THREE.Group(); eleHead.position.set(0, 1.58, 0.08); eleBodyPivot.add(eleHead);
  var eleCranium = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), eleSkin); eleCranium.castShadow = true;
  eleHead.add(eleCranium);
  var eleCap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), redMat); eleCap.position.y = 0.14;
  var eleEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), new THREE.MeshBasicMaterial({ map: TEX.capEmblem })); eleEmblem.position.set(0, 0.3, 0.41);
  eleHead.add(eleCap, eleEmblem);

  [-0.16, 0.16].forEach(function (ex) {
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), eyeMat); eye.scale.set(0.8, 1.15, 0.5); eye.position.set(ex, 0.06, 0.41);
    eleHead.add(eye);
  });

  function makeEar(side) {
    var piv = new THREE.Group(); piv.position.set(side * 0.42, 0.04, -0.04);
    var outer = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), eleSkin); outer.scale.set(0.95, 1.15, 0.22); outer.position.x = side * 0.24;
    var inner = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), earPink); inner.scale.set(0.9, 1.1, 0.14); inner.position.set(side * 0.24, 0, 0.07);
    piv.add(outer, inner); eleHead.add(piv); return piv;
  }
  var leftEarPivot = makeEar(-1), rightEarPivot = makeEar(1);

  var trunkBasePivot = new THREE.Group(); trunkBasePivot.position.set(0, -0.06, 0.40);
  var trunkBaseJoint = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), eleSkin);
  trunkBasePivot.add(trunkBaseJoint);

  var trunkSeg1Grp = new THREE.Group(); trunkSeg1Grp.rotation.x = Math.PI * 0.58;
  var seg1Geo = new THREE.CylinderGeometry(0.115, 0.145, 0.30, 14); seg1Geo.translate(0, 0.15, 0);
  var trunkSeg1 = new THREE.Mesh(seg1Geo, eleSkin); trunkSeg1.castShadow = true;
  var trunkMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), eleSkin); trunkMidJoint.position.set(0, 0.30, 0);
  trunkSeg1Grp.add(trunkSeg1, trunkMidJoint);

  var trunkTipPivot = new THREE.Group(); trunkTipPivot.position.set(0, 0.30, 0);
  var trunkSeg2Grp = new THREE.Group(); trunkSeg2Grp.rotation.x = -0.32;
  var seg2Geo = new THREE.CylinderGeometry(0.092, 0.115, 0.26, 14); seg2Geo.translate(0, 0.13, 0);
  var trunkSeg2 = new THREE.Mesh(seg2Geo, eleSkin); trunkSeg2.castShadow = true;
  var trunkTipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), eleSkin); trunkTipJoint.position.set(0, 0.26, 0);
  trunkSeg2Grp.add(trunkSeg2, trunkTipJoint);

  var trunkEndGrp = new THREE.Group(); trunkEndGrp.position.set(0, 0.26, 0); trunkEndGrp.rotation.x = -0.35;
  var seg3Geo = new THREE.CylinderGeometry(0.102, 0.090, 0.11, 14); seg3Geo.translate(0, 0.055, 0);
  var trunkTipFlare = new THREE.Mesh(seg3Geo, eleSkin); trunkTipFlare.castShadow = true;
  var nostrilMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  var nosL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), nostrilMat); nosL.position.set(-0.032, 0.105, 0.015);
  var nosR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), nostrilMat); nosR.position.set(0.032, 0.105, 0.015);
  trunkEndGrp.add(trunkTipFlare, nosL, nosR);

  trunkSeg2Grp.add(trunkEndGrp);
  trunkTipPivot.add(trunkSeg2Grp);
  trunkSeg1Grp.add(trunkTipPivot);
  trunkBasePivot.add(trunkSeg1Grp);
  eleHead.add(trunkBasePivot);

  function makeEleArm(side) {
    var piv = new THREE.Group(); piv.position.set(side * 0.56, 1.16, 0);
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.42, 10), redMat); arm.position.y = -0.2;
    var glove = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 12), gloveMat); glove.position.y = -0.44;
    piv.add(arm, glove); eleBodyPivot.add(piv); return piv;
  }
  var leftArmPivot = makeEleArm(-1), rightArmPivot = makeEleArm(1);

  function makeEleLeg(side) {
    var piv = new THREE.Group(); piv.position.set(side * 0.28, 0.52, 0);
    var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.34, 12), denimMat); leg.position.y = -0.16;
    var boot = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 12), bootMat); boot.scale.set(1.0, 0.78, 1.32); boot.position.set(0, -0.36, 0.05);
    var sole = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12), soleMat); sole.scale.set(1.0, 1, 1.3); sole.position.set(0, -0.47, 0.05);
    piv.add(leg, boot, sole); eleBodyPivot.add(piv); return piv;
  }
  var leftLegPivot = makeEleLeg(-1), rightLegPivot = makeEleLeg(1);

  var tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.72, -0.58);
  var tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.28, 8), eleSkin); tailMesh.rotation.x = -0.6; tailMesh.position.set(0, -0.08, -0.1);
  tailPivot.add(tailMesh); eleBodyPivot.add(tailPivot);

  root.add(eleGrp); scene.add(root);
  return {
    root: root, normalGrp: normalGrp, bodyPivot: bodyPivot, headGrp: headGrp,
    armL: armL, armR: armR, legL: legL, legR: legR, eleGrp: eleGrp,
    elephantRig: {
      bodyPivot: eleBodyPivot, head: eleHead,
      leftLegPivot: leftLegPivot, rightLegPivot: rightLegPivot,
      leftArmPivot: leftArmPivot, rightArmPivot: rightArmPivot,
      leftEarPivot: leftEarPivot, rightEarPivot: rightEarPivot,
      trunkBasePivot: trunkBasePivot, trunkTipPivot: trunkTipPivot, tailPivot: tailPivot
    }
  };
}

var marioObj = buildMarioModel();

function createWonderFlowerMesh() {
  var g = new THREE.Group();
  var center = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x0284c7, emissiveIntensity: 0.75 }));
  g.add(center);
  var pMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
  for (var i = 0; i < 6; i++) {
    var a = (i / 6) * Math.PI * 2;
    var pet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), pMat);
    pet.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
    g.add(pet);
  }
  var eyeBlack = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  var eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.09, 0.09].forEach(function (ex) {
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeBlack);
    eye.scale.set(0.75, 1.35, 0.5); eye.position.set(ex, 0.04, 0.25);
    var glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeWhite);
    glint.position.set(ex - 0.015, 0.08, 0.275);
    g.add(eye, glint);
  });
  return g;
}

function createToadModel() {
  var g = new THREE.Group();
  var skin = new THREE.MeshStandardMaterial({ color: 0xffd7b5, roughness: 0.5 });
  var vest = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
  var pants = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  var shoe = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });

  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 12), vest); body.position.y = 0.42;
  var diaper = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), pants); diaper.position.y = 0.22;
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skin); head.position.y = 0.78;
  var cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshStandardMaterial({ map: TEX.mushroomCap, roughness: 0.35 }));
  cap.scale.set(1.05, 0.85, 1.05); cap.position.y = 1.06;

  var eyeM = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.08, 0.08].forEach(function (ex) {
    var e = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeM);
    e.scale.set(0.7, 1.3, 0.5); e.position.set(ex, 0.79, 0.22); g.add(e);
  });

  var armL = new THREE.Group(); armL.position.set(-0.24, 0.54, 0);
  var alM = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), skin); alM.position.y = -0.1; armL.add(alM);
  var armR = new THREE.Group(); armR.position.set(0.24, 0.54, 0);
  var arM = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), skin); arM.position.y = -0.1; armR.add(arM);

  [-0.1, 0.1].forEach(function (fx) {
    var f = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), shoe); f.position.set(fx, 0.09, 0.04); g.add(f);
  });

  g.add(body, diaper, head, cap, armL, armR);
  g.rotation.y = -Math.PI / 2;
  g.userData.armL = armL; g.userData.armR = armR;
  return g;
}

// =========================================================================
// 7. ESTADO DEL JUEGO Y ENTIDADES
// =========================================================================
var state = {
  mode: 'menu',
  mapView: 'stages', // 'stages' (6 etapas) o 'levels' (10 niveles de etapa)
  stageIndex: 0,
  levelIndex: 0,
  selectedStageIdx: 0,
  selectedLevelIdx: 0,
  inBonus: false,
  bonusReturnX: 0,
  bonusReturnY: 0,
  lives: 5,
  coins: 0,
  score: 0,
  power: 'small',
  wonderTimer: 0,
  wonderRainTimer: 0,
  levelFlowers: [false, false, false],
  bestFlowers: loadSavedProgress(),
  completedLevels: loadCompletedLevels(),
  activePipe: null,
  goalAnim: null,
  deathAnim: null,
  shakeTimer: 0
};

var player = {
  x: 0, y: 2, vx: 0, vy: 0, w: 0.72, h: 1.35,
  facing: 1, grounded: false, coyote: 0, jumpBuf: 0,
  invuln: 0, walkCycle: 0, stepSoundCD: 0, trunkTimer: 0
};

var solids = [], movingPlats = [], blocks = [], pipes = [];
var coins = [], enemies = [], powerups = [], wonderFlowers = [];
var particles = [], projectiles = [];
var flagpole = null, goalHouse = null, boss = null;

function clearWorld() {
  while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);
  solids = []; movingPlats = []; blocks = []; pipes = [];
  coins = []; enemies = []; powerups = []; wonderFlowers = [];
  particles = []; projectiles = [];
  flagpole = null; goalHouse = null; boss = null;
  bossHudEl.classList.remove('show');
}
