'use strict';

// =========================================================================
// 14. FÍSICA AABB CON SUB-STEPS Y RESOLUCIÓN SEPARADA POR EJES
// =========================================================================
function aabb(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) < (aw + bw) * 0.5 && Math.abs(ay - by) < (ah + bh) * 0.5;
}

function hitBlock(b) {
  if (b.broken) return;
  b.bumpY = 0.34;
  if (b.type === 'q' && !b.used) {
    b.used = true;
    b.mesh.material = new THREE.MeshStandardMaterial({ map: TEX.usedBlock, roughness: 0.5 });
    if (b.content === 'elephant') { AudioFX.powerUp(); spawnPowerUp(b.x, b.y + 0.9, 'elephant'); }
    else if (b.content === 'mushroom') { AudioFX.powerUp(); spawnPowerUp(b.x, b.y + 0.9, 'mushroom'); }
    else { AudioFX.coin(); state.coins++; state.score += 100; spawnPopup(b.x, b.y + 1.0, '+100', '#fef08a'); updateHUD(); }
  } else if (b.type === 'brick') {
    if (state.power !== 'small') {
      b.broken = true; worldGroup.remove(b.mesh); AudioFX.breakBlock();
      spawnParticles(b.x, b.y, 0, 0xd97706, 10); state.score += 50; updateHUD();
    } else AudioFX.bump();
  } else AudioFX.bump();
}

function movePlayerWithSubsteps(dt) {
  var totalDx = player.vx * dt, totalDy = player.vy * dt;
  var steps = Math.max(1, Math.ceil(Math.max(Math.abs(totalDx), Math.abs(totalDy)) / 0.15));
  var sdx = totalDx / steps, sdy = totalDy / steps;
  player.grounded = false;

  for (var s = 0; s < steps; s++) {
    player.x += sdx;
    var pcY = player.y + player.h * 0.5;
    for (var i = 0; i < solids.length; i++) {
      var sol = solids[i]; if (sol.broken) continue;
      if (aabb(player.x, pcY, player.w, player.h - 0.14, sol.x, sol.y, sol.w, sol.h)) {
        if (sdx > 0) player.x = sol.x - (sol.w + player.w) * 0.5 - 0.001;
        else if (sdx < 0) player.x = sol.x + (sol.w + player.w) * 0.5 + 0.001;
        player.vx = 0;
      }
    }
    player.y += sdy;
    pcY = player.y + player.h * 0.5;
    for (var j = 0; j < solids.length; j++) {
      var solY = solids[j]; if (solY.broken) continue;
      if (aabb(player.x, pcY, player.w - 0.12, player.h, solY.x, solY.y, solY.w, solY.h)) {
        if (sdy <= 0) {
          player.y = solY.y + solY.h * 0.5; player.vy = 0; player.grounded = true;
          if (solY.isMoving) { player.x += solY.dx / steps; player.y += solY.dy / steps; }
        } else {
          var edgeDist = Math.abs(player.x - solY.x) - (solY.w * 0.5);
          if (edgeDist > 0.12 && solY.isBlock) player.x += (player.x > solY.x ? 0.16 : -0.16);
          else { player.y = solY.y - solY.h * 0.5 - player.h - 0.001; player.vy = -1.2; if (solY.isBlock) hitBlock(solY); }
        }
      }
    }
  }
}

// =========================================================================
// 15. ANIMACIÓN DE MARIO Y ELEFANTE MARIO 3D
// =========================================================================
function animateCharacter(dt, speedRatio, isGrounded) {
  marioObj.root.position.set(player.x, player.y, 0);
  marioObj.root.rotation.y = player.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  marioObj.root.visible = !(player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0);

  if (state.power === 'elephant') {
    var er = marioObj.elephantRig;
    er.leftArmPivot.rotation.z = 0; er.rightArmPivot.rotation.z = 0;
    if (isGrounded && speedRatio > 0.05) {
      player.walkCycle += dt * (7.5 + speedRatio * 5.5);
      var sw = Math.sin(player.walkCycle);
      er.leftLegPivot.rotation.x = sw * 0.72; er.rightLegPivot.rotation.x = -sw * 0.72;
      er.leftArmPivot.rotation.x = -sw * 0.65; er.rightArmPivot.rotation.x = sw * 0.65;
      er.bodyPivot.rotation.z = sw * 0.09; er.bodyPivot.position.y = Math.abs(Math.cos(player.walkCycle)) * 0.09;
      er.leftEarPivot.rotation.y = -0.25 + Math.sin(player.walkCycle - 0.6) * 0.25;
      er.rightEarPivot.rotation.y = 0.25 - Math.sin(player.walkCycle - 0.6) * 0.25;
      er.tailPivot.rotation.y = sw * 0.35;
      player.stepSoundCD -= dt;
      if (player.stepSoundCD <= 0) { player.stepSoundCD = 0.34; AudioFX.thump(); spawnParticles(player.x - player.facing * 0.25, player.y + 0.08, 0, 0xe2e8f0, 2); }
    } else if (!isGrounded) {
      er.leftLegPivot.rotation.x = 0.45; er.rightLegPivot.rotation.x = -0.35;
      er.leftArmPivot.rotation.x = -0.8; er.rightArmPivot.rotation.x = -0.8;
      er.leftEarPivot.rotation.y = -0.55; er.rightEarPivot.rotation.y = 0.55;
      er.bodyPivot.rotation.z = 0; er.bodyPivot.position.y = 0;
    } else {
      var breath = Math.sin(performance.now() * 0.004);
      er.leftLegPivot.rotation.x = 0; er.rightLegPivot.rotation.x = 0;
      er.leftArmPivot.rotation.x = 0; er.rightArmPivot.rotation.x = 0;
      er.bodyPivot.rotation.z = 0; er.bodyPivot.position.y = breath * 0.03;
    }
    if (player.trunkTimer > 0) {
      player.trunkTimer -= dt;
      var tp = Math.sin((player.trunkTimer / 0.28) * Math.PI);
      er.trunkBasePivot.rotation.x = -tp * 0.55;
      er.trunkBasePivot.rotation.y = Math.sin((player.trunkTimer / 0.28) * Math.PI * 2) * 0.35;
      er.trunkTipPivot.rotation.x = -tp * 0.35;
    } else {
      er.trunkBasePivot.rotation.x = Math.sin(player.walkCycle) * 0.08;
      er.trunkBasePivot.rotation.y = 0;
      er.trunkTipPivot.rotation.x = Math.cos(player.walkCycle) * 0.06;
    }
  } else {
    marioObj.armL.shoulder.rotation.z = 0; marioObj.armR.shoulder.rotation.z = 0;
    if (!isGrounded) {
      marioObj.armR.shoulder.rotation.x = -2.85; marioObj.armL.shoulder.rotation.x = 0.65;
      marioObj.legR.hip.rotation.x = -1.05; marioObj.legL.hip.rotation.x = 0.75; marioObj.bodyPivot.position.y = 0;
    } else if (speedRatio > 0.05) {
      player.walkCycle += dt * (10 + speedRatio * 6);
      var s = Math.sin(player.walkCycle);
      marioObj.legL.hip.rotation.x = s * 0.85; marioObj.legR.hip.rotation.x = -s * 0.85;
      marioObj.armL.shoulder.rotation.x = -s * 0.75; marioObj.armR.shoulder.rotation.x = s * 0.75;
      marioObj.bodyPivot.position.y = Math.abs(Math.cos(player.walkCycle)) * 0.08;
    } else {
      marioObj.legL.hip.rotation.x = 0; marioObj.legR.hip.rotation.x = 0;
      marioObj.armL.shoulder.rotation.x = 0; marioObj.armR.shoulder.rotation.x = 0;
      marioObj.bodyPivot.position.y = Math.sin(performance.now() * 0.005) * 0.025;
    }
  }
}

// =========================================================================
// 16. IA DE LOS 6 JEFES FINALES ÚNICOS
// =========================================================================
function damageBoss(dmg, source) {
  if (!boss || boss.defeated || boss.invuln > 0) return;
  boss.hp -= dmg;
  boss.invuln = 0.75;
  state.shakeTimer = 0.25;
  AudioFX.bossHit();
  spawnParticles(boss.x, boss.y + 1.2, 0, boss.cfg.accent, 14);
  spawnPopup(boss.x, boss.y + 2.4, '-' + dmg + ' 💥', '#facc15');
  updateBossHUD();

  if (boss.hp <= 0) {
    boss.defeated = true;
    markLevelCompleted(state.stageIndex, state.levelIndex);
    worldGroup.remove(boss.mesh);
    bossHudEl.classList.remove('show');
    AudioFX.flagpole();
    spawnParticles(boss.x, boss.y + 1.2, 0, 0xfef08a, 30);
    state.score += 3000;
    // Al derrotar al jefe se otorgan las 3 Flores Maravilla de la batalla
    collectWonderFlower(0, boss.x - 1, boss.y + 1.8, false);
    collectWonderFlower(1, boss.x, boss.y + 2.2, false);
    collectWonderFlower(2, boss.x + 1, boss.y + 1.8, false);
    showBanner('👑 ¡' + boss.cfg.name.toUpperCase() + ' DERROTADO! 👑');
    setTimeout(function () { if (state.mode === 'play') showVictoryScreen(); }, 1800);
  }
}

function updateBoss(dt) {
  if (!boss || boss.defeated) return;
  boss.timer += dt;
  if (boss.invuln > 0) {
    boss.invuln -= dt;
    boss.mesh.visible = (Math.floor(boss.invuln * 18) % 2 === 0);
  } else boss.mesh.visible = true;

  var dirToPlayer = player.x < boss.x ? -1 : 1;
  boss.attackCD -= dt;

  if (boss.kind === 'kingGoomba') {
    // Saltos sísmicos y embestidas moderadas
    boss.vy -= 22 * dt;
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;
    if (boss.y <= 0) { boss.y = 0; boss.vy = 0; boss.vx *= 0.90; }
    if (boss.attackCD <= 0) {
      boss.attackCD = 2.7;
      boss.vx = dirToPlayer * 4.5;
      boss.vy = 9.5;
      AudioFX.thump();
    }
  } else if (boss.kind === 'cloudBaron') {
    // Vuelo ondulante más bajo y proyectiles eléctricos más lentos
    boss.x += dirToPlayer * 1.9 * dt;
    boss.y = 2.4 + Math.sin(boss.timer * 2.0) * 1.0;
    if (boss.attackCD <= 0) {
      boss.attackCD = 2.6;
      AudioFX.shoot();
      spawnProjectile(boss.x, boss.y + 0.5, dirToPlayer * 4.5, -2.5, 0xfef08a, 0.3);
    }
  } else if (boss.kind === 'goldKoopa') {
    // Giro en caparazón a velocidad controlable
    boss.vy -= 24 * dt; boss.y += boss.vy * dt;
    if (boss.y <= 0) { boss.y = 0; boss.vy = 0; }
    boss.x += boss.vx * dt;
    boss.mesh.rotation.y += dt * 9;
    if (boss.attackCD <= 0) {
      boss.attackCD = 2.8;
      boss.vx = dirToPlayer * 6.2;
      boss.vy = 6.0;
      AudioFX.shoot();
    }
  } else if (boss.kind === 'sunPharaoh') {
    // Bolas de fuego solares + saltos moderados
    boss.vy -= 22 * dt; boss.x += boss.vx * dt; boss.y += boss.vy * dt;
    if (boss.y <= 0) { boss.y = 0; boss.vy = 0; boss.vx *= 0.88; }
    if (boss.attackCD <= 0) {
      boss.attackCD = 2.5;
      boss.vy = 8.5; boss.vx = dirToPlayer * 3.2;
      AudioFX.shoot();
      spawnProjectile(boss.x, boss.y + 1.4, dirToPlayer * 5.0, 1.2, 0xf97316, 0.34);
    }
  } else if (boss.kind === 'crystalGhost') {
    // Teletransporte + disparo doble de esporas neón
    boss.y = 1.8 + Math.sin(boss.timer * 2.2) * 0.7;
    if (boss.attackCD <= 0) {
      boss.attackCD = 3.0;
      boss.x = player.x > 11 ? 3.5 : 18.5;
      spawnParticles(boss.x, boss.y + 1, 0, 0xc084fc, 10);
      AudioFX.shoot();
      var spDir = player.x < boss.x ? -1 : 1;
      spawnProjectile(boss.x, boss.y + 1, spDir * 4.0, 1.5, 0x38e8ff, 0.28);
      spawnProjectile(boss.x, boss.y + 1, spDir * 4.0, -1.5, 0x38e8ff, 0.28);
    }
  } else {
    // Emperador Flor Maravilla (multifase balanceada: bajo 50% HP acelera ligeramente)
    var enraged = boss.hp <= boss.maxHp * 0.5;
    boss.y = 1.5 + Math.sin(boss.timer * (enraged ? 3.0 : 2.0)) * 1.0;
    boss.x += dirToPlayer * (enraged ? 2.6 : 1.7) * dt;
    boss.mesh.rotation.z = Math.sin(boss.timer * 3) * 0.12;
    if (boss.attackCD <= 0) {
      boss.attackCD = enraged ? 2.1 : 2.7;
      AudioFX.shoot();
      var cnt = enraged ? 3 : 2;
      for (var k = 0; k < cnt; k++) {
        var ang = (k / cnt) * Math.PI * 2 + boss.timer;
        spawnProjectile(boss.x, boss.y + 1.2, Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, 0xec4899, 0.3);
      }
    }
  }

  // Límites de arena
  if (boss.x < 1.2) { boss.x = 1.2; boss.vx = Math.abs(boss.vx); }
  if (boss.x > 21.0) { boss.x = 21.0; boss.vx = -Math.abs(boss.vx); }
  boss.mesh.position.set(boss.x, boss.y, 0);

  // Colisión Jugador vs Jefe (pisotón más permisivo y sin daño mientras el jefe está aturdido)
  if (aabb(player.x, player.y + player.h * 0.5, player.w, player.h, boss.x, boss.y + boss.h * 0.5, boss.w, boss.h)) {
    if (player.vy <= 0.5 && player.y > boss.y + boss.h * 0.35) {
      player.vy = 12.2;
      damageBoss(1, 'stomp');
    } else if (boss.invuln <= 0) {
      hurtPlayer(false);
    }
  }
}

// =========================================================================
// 17. DAÑO, MUERTE EN 3 FASES, TUBERÍAS Y CINEMÁTICA DE META EN 5 FASES
// =========================================================================
function hurtPlayer(instantFall) {
  if (state.deathAnim || state.goalAnim) return;
  if (!instantFall && player.invuln > 0) return;

  if (!instantFall && state.power !== 'small') {
    setPower(state.power === 'elephant' ? 'big' : 'small');
    player.invuln = 1.8; AudioFX.pipe();
    spawnPopup(player.x, player.y + 1.5, '¡CUIDADO!', '#fb923c');
    return;
  }
  AudioFX.death(); state.shakeTimer = 0.45; state.wonderTimer = 0;
  spawnParticles(player.x, player.y + 1, 0, 0xfef08a, 14);
  spawnPopup(player.x, player.y + 1.8, Math.random() < 0.5 ? '¡OH NO!' : '¡MAMMA MIA!', '#f43f5e');
  state.deathAnim = { phase: 1, timer: 0, vy: 11.5 };
}

function updateDeathAnim(dt) {
  var da = state.deathAnim; da.timer += dt;
  if (da.phase === 1) {
    marioObj.root.rotation.y = 0;
    marioObj.root.position.set(player.x + Math.sin(da.timer * 45) * 0.08, player.y, 0);
    if (da.timer >= 0.65) { da.phase = 2; da.timer = 0; }
  } else if (da.phase === 2) {
    da.vy -= 26 * dt; player.y += da.vy * dt;
    marioObj.root.position.set(player.x, player.y, 0); marioObj.root.rotation.z += dt * 4;
    if (da.timer >= 1.35) { da.phase = 3; da.timer = 0; setIris(true); }
  } else if (da.phase === 3) {
    if (da.timer >= 0.55) {
      marioObj.root.rotation.z = 0; state.deathAnim = null; state.lives--; updateHUD();
      if (state.lives <= 0) {
        setIris(false); state.mode = 'gameover';
        hudEl.style.display = 'none'; touchEl.style.display = 'none'; bossHudEl.classList.remove('show');
        screenGameOver.classList.remove('hidden');
      } else {
        loadLevel(state.stageIndex, state.levelIndex, false);
        setIris(false); showBanner('❤️ VIDAS: ' + state.lives);
      }
    }
  }
}

function updatePipeAnim(dt) {
  var ap = state.activePipe; ap.timer += dt;
  if (ap.phase === 'entering') {
    if (state.power === 'elephant' && ap.timer < 0.45) {
      marioObj.root.position.set(ap.pipe.x + Math.sin(ap.timer * 55) * 0.1, ap.pipe.topY - 0.15, 0);
      return;
    }
    if (state.power === 'elephant' && !ap.popped) {
      ap.popped = true; AudioFX.pop();
      spawnPopup(ap.pipe.x, ap.pipe.topY + 1.4, '¡POP!', '#fef08a');
      spawnParticles(ap.pipe.x, ap.pipe.topY + 0.3, 0, 0xffffff, 10);
    }
    var p = Math.min(1, (ap.timer - (state.power === 'elephant' ? 0.45 : 0)) / 0.45);
    marioObj.root.position.set(ap.pipe.x, ap.pipe.topY - p * 1.6, 0);
    if (p >= 1) { ap.phase = 'irisClose'; ap.timer = 0; setIris(true); }
  } else if (ap.phase === 'irisClose') {
    if (ap.timer >= 0.48) {
      if (!state.inBonus) {
        state.inBonus = true; state.bonusReturnX = ap.pipe.x; state.bonusReturnY = ap.pipe.topY + 0.2;
        buildUndergroundRoom(state.stageIndex, state.levelIndex);
        player.x = 2.0; player.y = 6.2; player.vx = 0; player.vy = 0;
        camera.position.set(5.5, 5.2, 14.2);
      } else {
        state.inBonus = false;
        buildMainLevel(state.stageIndex, state.levelIndex);
        player.x = state.bonusReturnX; player.y = state.bonusReturnY; player.vx = 0; player.vy = 0;
        camera.position.set(player.x + 2, 4.2, 13.5);
      }
      updateHUD(); setIris(false); state.activePipe = null;
    }
  }
}

function showVictoryScreen() {
  markLevelCompleted(state.stageIndex, state.levelIndex);
  state.mode = 'victory';
  hudEl.style.display = 'none'; touchEl.style.display = 'none'; bossHudEl.classList.remove('show');
  var gotCount = state.levelFlowers.filter(Boolean).length;
  victoryTitle.textContent = gotCount === 3 ? '🌟 ¡3/3 FLORES MARAVILLA!' : '⭐ ¡NIVEL SUPERADO!';
  victorySub.textContent = 'Monedas: ' + state.coins + ' · Puntos: ' + state.score;
  var labels = ['Ruta Principal', 'Sala Secreta', 'Premio Meta'];
  victoryFlowersEl.innerHTML = '';
  for (var i = 0; i < 3; i++) {
    var card = document.createElement('div');
    card.className = 'v-wf-card' + (state.levelFlowers[i] ? ' got' : '');
    card.innerHTML = '<span class="big-flower">🌸</span>' + labels[i];
    victoryFlowersEl.appendChild(card);
  }
  screenVictory.classList.remove('hidden');
}

function updateGoalCinematic(dt) {
  var ga = state.goalAnim; if (!ga || !goalHouse || !flagpole) return;
  ga.timer += dt;
  var groundY = goalHouse.y, houseX = goalHouse.x, toad = goalHouse.toadNpc;

  if (ga.phase === 'slide') {
    var pSlide = Math.min(1, ga.timer / 0.85);
    player.facing = 1;
    player.x += (flagpole.x - 0.35 - player.x) * Math.min(1, dt * 10);
    player.y = ga.startY + (groundY - ga.startY) * pSlide;
    flagpole.flagMesh.position.y = (groundY + 6.9) + ((groundY + 1.1) - (groundY + 6.9)) * pSlide;
    animateCharacter(dt, 0, false);
    camera.position.x += ((flagpole.x + 2.4) - camera.position.x) * Math.min(1, dt * 4.5);
    camera.position.y += ((groundY + 3.0) - camera.position.y) * Math.min(1, dt * 4.5);
    camera.position.z += (11.2 - camera.position.z) * Math.min(1, dt * 3.5);
    camera.lookAt(camera.position.x, groundY + 1.6, 0);
    if (pSlide >= 1) { player.y = groundY; ga.phase = 'walkToHouse'; ga.timer = 0; }
  } else if (ga.phase === 'walkToHouse') {
    var targetX = houseX - 2.3; player.facing = 1; player.y = groundY;
    if (player.x < targetX) { player.x = Math.min(targetX, player.x + 3.4 * dt); animateCharacter(dt, 0.72, true); }
    else animateCharacter(dt, 0, true);
    var camX2 = (player.x + houseX) * 0.5 - 0.2;
    camera.position.x += (camX2 - camera.position.x) * Math.min(1, dt * 4.5);
    camera.position.y += ((groundY + 2.6) - camera.position.y) * Math.min(1, dt * 4.5);
    camera.position.z += (10.2 - camera.position.z) * Math.min(1, dt * 3.5);
    camera.lookAt(camX2, groundY + 1.4, 0);
    if (player.x >= targetX - 0.02 && ga.timer >= 1.1) {
      ga.phase = 'toadExit'; ga.timer = 0; toad.visible = true; toad.position.set(houseX - 1.5, groundY, 0);
      AudioFX.powerUp(); spawnPopup(houseX - 1.2, groundY + 2.2, '¡BIEN HECHO!', '#fef08a');
    }
  } else if (ga.phase === 'toadExit') {
    var pExit = Math.min(1, ga.timer / 1.2); animateCharacter(dt, 0, true);
    goalHouse.doorPivot.rotation.y = -1.75 * Math.min(1, pExit * 1.6);
    toad.position.x = (houseX - 1.5) + 0.65 * pExit;
    toad.position.y = groundY + Math.abs(Math.sin(pExit * Math.PI * 3)) * 0.52;
    toad.userData.armL.rotation.z = 2.35; toad.userData.armR.rotation.z = -2.35;
    if (pExit >= 1) {
      toad.position.y = groundY; ga.phase = 'giveFlower'; ga.timer = 0; ga.flowerGiven = false;
      ga.flowerMesh = createWonderFlowerMesh(); ga.flowerMesh.position.set(toad.position.x - 0.25, groundY + 1.3, 0);
      worldGroup.add(ga.flowerMesh); AudioFX.wonder();
    }
  } else if (ga.phase === 'giveFlower') {
    var pFly = Math.min(1, ga.timer / 1.1);
    if (ga.flowerMesh) {
      var sx = toad.position.x - 0.25, ex = player.x + 0.35;
      var sy = groundY + 1.3, ey = groundY + (state.power === 'elephant' ? 1.7 : 1.35);
      ga.flowerMesh.position.x = sx + (ex - sx) * pFly;
      ga.flowerMesh.position.y = sy + (ey - sy) * pFly + Math.sin(pFly * Math.PI) * 1.45;
      ga.flowerMesh.rotation.z += dt * 4.5;
    }
    if (pFly >= 1 && !ga.flowerGiven) {
      ga.flowerGiven = true;
      if (ga.flowerMesh) { worldGroup.remove(ga.flowerMesh); ga.flowerMesh = null; }
      collectWonderFlower(2, player.x + 0.3, groundY + 1.6, false);
      showBanner('🌸 ¡FLOR MARAVILLA #3 CONSEGUIDA! 🌸'); AudioFX.flagpole();
      var cols = [0xff4d8d, 0xfef08a, 0x38e8ff, 0x4ade80, 0xc084fc];
      for (var ci = 0; ci < 5; ci++) spawnParticles(player.x + (ci - 2) * 0.7, groundY + 2.4, 0, cols[ci], 8);
    }
    if (ga.flowerGiven) {
      var hop = Math.abs(Math.sin((ga.timer - 1.1) * 9)) * 0.55;
      player.y = groundY + hop; toad.position.y = groundY + hop * 0.85; animateCharacter(dt, 0, false);
    } else animateCharacter(dt, 0, true);
    if (ga.timer >= 1.8) { player.y = groundY; toad.position.y = groundY; ga.phase = 'celebrate'; ga.timer = 0; }
  } else if (ga.phase === 'celebrate') {
    marioObj.root.position.set(player.x, groundY + Math.abs(Math.sin(ga.timer * 7)) * 0.25, 0);
    marioObj.root.rotation.y = 0;
    if (state.power === 'elephant') {
      marioObj.elephantRig.leftArmPivot.rotation.z = 2.3; marioObj.elephantRig.rightArmPivot.rotation.z = -2.3;
      marioObj.elephantRig.trunkBasePivot.rotation.x = -0.55;
      marioObj.elephantRig.trunkBasePivot.rotation.y = 0;
      marioObj.elephantRig.trunkTipPivot.rotation.x = -0.35;
    } else { marioObj.armL.shoulder.rotation.z = 2.75; marioObj.armR.shoulder.rotation.z = -2.75; }
    if (ga.timer >= 1.1) { state.goalAnim = null; showVictoryScreen(); }
  }
  skyDome.position.copy(camera.position);
  dirLight.position.set(camera.position.x + 12, 24, 18);
  dirLight.target.position.set(camera.position.x, 0, 0);
}
