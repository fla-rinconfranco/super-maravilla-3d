'use strict';

// =========================================================================
// 8. CONSTRUCTORES DE ELEMENTOS DEL MUNDO
// =========================================================================
function addPlatform(x, y, w, h, topCol, dirtCol, isMoving, moveAxis, moveRange, moveSpeed) {
  var grp = new THREE.Group();
  var body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 2.6),
    new THREE.MeshStandardMaterial({ map: TEX.dirt, color: dirtCol || 0xa16207, roughness: 0.85 })
  );
  body.castShadow = true; body.receiveShadow = true;
  grp.add(body);

  var cap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, 0.34, 2.74),
    new THREE.MeshStandardMaterial({ map: TEX.grassTop, color: topCol || 0x4ade80, roughness: 0.55 })
  );
  cap.position.y = h / 2 - 0.12; cap.receiveShadow = true;
  grp.add(cap);

  grp.position.set(x, y, 0);
  worldGroup.add(grp);

  var obj = {
    x: x, y: y, w: w, h: h, mesh: grp, baseX: x, baseY: y,
    isMoving: !!isMoving, axis: moveAxis || 'x', range: moveRange || 2, speed: moveSpeed || 1.5,
    dx: 0, dy: 0, t: 0
  };
  solids.push(obj);
  if (isMoving) movingPlats.push(obj);
  return obj;
}

function addBlock(x, y, type, content) {
  var mat = type === 'q'
    ? new THREE.MeshStandardMaterial({ map: TEX.qBlock, roughness: 0.32, metalness: 0.2 })
    : new THREE.MeshStandardMaterial({ map: TEX.brick, bumpMap: TEX.brickBump, bumpScale: 0.04, roughness: 0.72 });
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.position.set(x, y, 0); mesh.castShadow = true; mesh.receiveShadow = true;
  worldGroup.add(mesh);

  var b = { x: x, y: y, w: 1, h: 1, type: type, content: content || 'coin', used: false, broken: false, bumpY: 0, mesh: mesh, isBlock: true };
  blocks.push(b); solids.push(b);
  return b;
}

function addPipe(x, baseY, h, colorHex, isWarp, isExit) {
  var grp = new THREE.Group();
  var mat = new THREE.MeshStandardMaterial({ color: colorHex || 0x22c55e, roughness: 0.22, metalness: 0.25 });
  var rimH = 0.45, bodyH = Math.max(0.6, h - rimH);
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, bodyH, 20), mat);
  body.position.y = bodyH / 2; body.castShadow = true; body.receiveShadow = true;
  var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, rimH, 20), mat);
  rim.position.y = bodyH + rimH / 2; rim.castShadow = true;
  var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 18), new THREE.MeshBasicMaterial({ color: 0x020617 }));
  hole.position.y = h + 0.01;
  grp.add(body, rim, hole);

  var arrow = null;
  if (isWarp || isExit) {
    arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.85 }));
    arrow.rotation.x = isExit ? 0 : Math.PI; arrow.position.y = h + 1.05;
    grp.add(arrow);
  }
  if (isExit) {
    var aura = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 10, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 }));
    aura.rotation.x = Math.PI / 2; aura.position.y = h + 0.08;
    grp.add(aura);

    var signC = document.createElement('canvas'); signC.width = 256; signC.height = 96;
    var sCtx = signC.getContext('2d');
    sCtx.fillStyle = 'rgba(15, 23, 42, 0.88)'; sCtx.fillRect(8, 8, 240, 80);
    sCtx.strokeStyle = '#facc15'; sCtx.lineWidth = 8; sCtx.strokeRect(8, 8, 240, 80);
    sCtx.fillStyle = '#fef08a'; sCtx.font = 'bold 42px Fredoka, sans-serif';
    sCtx.textAlign = 'center'; sCtx.textBaseline = 'middle'; sCtx.fillText('⬆ SALIR', 128, 50);
    var signSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(signC), transparent: true }));
    signSprite.scale.set(2.3, 0.86, 1); signSprite.position.set(0, h + 2.05, 0);
    grp.add(signSprite);
  }

  grp.position.set(x, baseY, 0); worldGroup.add(grp);
  var p = { x: x, y: baseY + h / 2, baseY: baseY, topY: baseY + h, w: 1.62, h: h, isWarp: !!isWarp, isExit: !!isExit, mesh: grp, arrow: arrow, isPipe: true };
  pipes.push(p); solids.push(p);
  return p;
}

function addCeilingPipe(x, ceilingY, h, colorHex) {
  var grp = new THREE.Group();
  var mat = new THREE.MeshStandardMaterial({ color: colorHex || 0x22c55e, roughness: 0.22, metalness: 0.25 });
  var rimH = 0.45, bodyH = Math.max(0.6, h - rimH);
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, bodyH, 20), mat); body.position.y = -bodyH / 2;
  var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, rimH, 20), mat); rim.position.y = -bodyH - rimH / 2;
  var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 18), new THREE.MeshBasicMaterial({ color: 0x020617 })); hole.position.y = -h - 0.01;
  grp.add(body, rim, hole); grp.position.set(x, ceilingY, 0); worldGroup.add(grp);
  return grp;
}

function addCoin(x, y, giant) {
  var r = giant ? 0.52 : 0.3;
  var mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2, emissive: 0xb45309, emissiveIntensity: 0.25 })
  );
  mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, 0); worldGroup.add(mesh);
  coins.push({ x: x, y: y, r: r, giant: !!giant, collected: false, mesh: mesh });
}

function addWonderFlower(x, y, slotIdx) {
  if (state.levelFlowers[slotIdx]) return null;
  var g = createWonderFlowerMesh(); g.position.set(x, y, 0); worldGroup.add(g);
  var wf = { x: x, y: y, slotIdx: slotIdx, collected: false, mesh: g };
  wonderFlowers.push(wf);
  return wf;
}

// Enemigos variados: 'goomba', 'koopa', 'hopKoopa' (saltarín), 'giantGoomba'
function addEnemy(x, y, kind, speedMult) {
  var g = new THREE.Group();
  var isGiant = (kind === 'giantGoomba');
  var isHop = (kind === 'hopKoopa');
  var scale = isGiant ? 1.55 : 1.0;

  if (kind === 'goomba' || isGiant) {
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), new THREE.MeshStandardMaterial({ color: isGiant ? 0x7c2d12 : 0x92400e, roughness: 0.6 }));
    cap.scale.set(1.1, 0.9, 1.0); cap.position.y = 0.52; cap.castShadow = true;
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 }));
    stem.position.y = 0.22;
    var footM = new THREE.MeshStandardMaterial({ color: 0x451a03 });
    var fL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), footM); fL.position.set(-0.18, 0.1, 0);
    var fR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), footM); fR.position.set(0.18, 0.1, 0);
    g.add(cap, stem, fL, fR);
  } else {
    var shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 14, 12),
      new THREE.MeshStandardMaterial({ map: TEX.koopaShell, color: isHop ? 0xf87171 : 0xffffff, roughness: 0.3, metalness: 0.15 })
    );
    shell.scale.set(0.95, 1.1, 0.95); shell.position.y = 0.52; shell.castShadow = true;
    var kHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 }));
    kHead.position.set(0.32, 0.85, 0);
    g.add(shell, kHead);
    g.userData.head = kHead;
  }
  g.scale.set(scale, scale, scale);
  g.position.set(x, y, 0);
  worldGroup.add(g);
  enemies.push({
    x: x, y: y, vx: -1.9 * (speedMult || 1), vy: 0,
    w: 0.78 * scale, h: 0.88 * scale,
    kind: kind, state: 'walk', hopTimer: 1.0,
    deadTimer: 0, mesh: g
  });
}

function spawnPowerUp(x, y, kind) {
  var g = new THREE.Group();
  if (kind === 'elephant') {
    var fruit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 14), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
    var earL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6 }));
    earL.scale.set(0.9, 1.1, 0.3); earL.position.set(-0.36, 0.05, 0);
    var earR = earL.clone(); earR.position.x = 0.36;
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0xf87171 }));
    trunk.rotation.x = 1.45; trunk.position.set(0, -0.04, 0.34);
    g.add(fruit, earL, earR, trunk);
  } else {
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), new THREE.MeshStandardMaterial({ map: TEX.mushroomCap, roughness: 0.3 }));
    cap.position.y = 0.22;
    var st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
    st.position.y = -0.05;
    g.add(cap, st);
  }
  g.position.set(x, y, 0); worldGroup.add(g);
  powerups.push({ x: x, y: y, vx: 2.2, vy: 3.5, w: 0.7, h: 0.7, kind: kind, collected: false, mesh: g });
}

function spawnProjectile(x, y, vx, vy, colorHex, radius) {
  var r = radius || 0.28;
  var m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 10, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.85 })
  );
  m.position.set(x, y, 0);
  worldGroup.add(m);
  projectiles.push({ x: x, y: y, vx: vx, vy: vy, r: r, life: 4.0, mesh: m });
}

function addGoalArea(x, y) {
  var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.5, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.25 }));
  pole.position.set(x, y + 3.75, 0);
  var topBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 }));
  topBall.position.set(x, y + 7.6, 0);
  var flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), new THREE.MeshStandardMaterial({ map: TEX.checkerFlag }));
  flag.position.set(x + 0.72, y + 6.9, 0);
  worldGroup.add(pole, topBall, flag);
  flagpole = { x: x, y: y, h: 7.5, flagMesh: flag, touched: false };

  var hx = x + 5.8;
  var house = new THREE.Group(); house.position.set(hx, y, -0.35);
  var wall = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, 2.5, 18), new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.6 }));
  wall.position.y = 1.25; wall.castShadow = true; wall.receiveShadow = true;
  var roof = new THREE.Mesh(new THREE.SphereGeometry(2.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ map: TEX.mushroomCap, roughness: 0.3 }));
  roof.position.y = 2.2; roof.castShadow = true;
  var doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.62, 1.04), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.9 }));
  doorFrame.position.set(-1.82, 0.81, 0);

  var doorPivot = new THREE.Group(); doorPivot.position.set(-1.88, 0.8, -0.48);
  var door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 0.96), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 }));
  door.position.set(0, 0, 0.48);
  var knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 }));
  knob.position.set(-0.1, -0.05, 0.82);
  doorPivot.add(door, knob);

  house.add(wall, roof, doorFrame, doorPivot);
  worldGroup.add(house);

  var toadNpc = createToadModel();
  toadNpc.position.set(hx - 1.1, y, 0); toadNpc.visible = false;
  worldGroup.add(toadNpc);

  goalHouse = { x: hx, y: y, doorPivot: doorPivot, toadNpc: toadNpc, group: house };
}

function addBiomeDecor(idx) {
  if (idx === 0) {
    for (var i = 0; i < 8; i++) {
      var hill = new THREE.Group();
      var m = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.7 }));
      m.scale.set(1.1, 1.5, 0.6); hill.add(m);
      [-0.45, 0.45].forEach(function (ex) {
        var e = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        e.scale.set(0.65, 1.4, 0.4); e.position.set(ex, 1.5, 1.8); hill.add(e);
      });
      hill.position.set(8 + i * 16, -0.8, -6.5); worldGroup.add(hill);
    }
  } else if (idx === 1) {
    for (var c = 0; c < 12; c++) {
      var cl = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
      cl.scale.set(1.6, 0.85, 0.7); cl.position.set(4 + c * 10, 6 + (c % 3) * 2.5, -7 - (c % 2) * 3); worldGroup.add(cl);
    }
  } else if (idx === 2) {
    for (var w = 0; w < 6; w++) {
      var wf = new THREE.Mesh(new THREE.BoxGeometry(3.5, 18, 0.5), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.75 }));
      wf.position.set(14 + w * 18, 4, -8); worldGroup.add(wf);
    }
  } else if (idx === 3) {
    for (var p = 0; p < 5; p++) {
      var pyr = new THREE.Mesh(new THREE.ConeGeometry(5.5, 7, 4), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }));
      pyr.position.set(12 + p * 22, 2.5, -9); worldGroup.add(pyr);
    }
  } else if (idx === 4) {
    for (var cr = 0; cr < 10; cr++) {
      var cry = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshStandardMaterial({ color: cr % 2 === 0 ? 0x38e8ff : 0xe879f9, emissive: 0x7e22ce, emissiveIntensity: 0.7 }));
      cry.position.set(8 + cr * 12, 3 + (cr % 3) * 2, -6); worldGroup.add(cry);
    }
  } else {
    for (var fl = 0; fl < 14; fl++) {
      var pet = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.4 }));
      pet.scale.set(1.5, 0.4, 0.8); pet.position.set(6 + fl * 8, 5 + (fl % 4) * 1.8, -5); worldGroup.add(pet);
    }
  }
}
