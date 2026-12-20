'use strict';

// =========================================================================
// 9. GENERADOR DETERMINISTA DE 60 NIVELES ÚNICOS + 6 ARENAS DE JEFE
// =========================================================================
function makeRNG(seed) {
  var s = (seed * 9301 + 49297) % 233280;
  return function () {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildBossModel(cfg) {
  var g = new THREE.Group();
  var mainMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.35, metalness: 0.2 });
  var accMat = new THREE.MeshStandardMaterial({ color: cfg.accent, emissive: cfg.accent, emissiveIntensity: 0.35, roughness: 0.3 });
  var body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 16), mainMat);
  body.position.y = 1.1; body.castShadow = true;
  g.add(body);

  // Corona de jefe
  var crown = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.45, 6), accMat);
  crown.position.y = 2.25;
  g.add(crown);

  // Ojos fieros
  var eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff });
  var eyeR = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  [-0.36, 0.36].forEach(function (ex) {
    var e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), eyeW);
    e.position.set(ex, 1.35, 0.88);
    var p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeR);
    p.position.set(ex, 1.35, 1.04);
    g.add(e, p);
  });

  if (cfg.kind === 'wonderEmperor') {
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2;
      var pet = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), accMat);
      pet.position.set(Math.cos(a) * 1.35, 1.15 + Math.sin(a) * 1.35, -0.2);
      g.add(pet);
    }
  }
  return g;
}

function buildBossArena(sIdx) {
  clearWorld();
  var st = STAGES[sIdx];
  var cfg = BOSS_CONFIGS[sIdx];
  updateSkyGradient(st.skyTop, st.skyBot);
  hemiLight.intensity = sIdx === 4 ? 0.55 : 0.82;
  addBiomeDecor(sIdx);

  // Arena cerrada (x = -1 a 23)
  addPlatform(11, -1, 26, 2, st.groundCol, st.dirtCol);
  addPlatform(-2.5, 6, 1.6, 14, '#334155', '#0f172a');
  addPlatform(24.5, 6, 1.6, 14, '#334155', '#0f172a');

  // Plataformas tácticas y bloques de power-up (Elefante y Champiñón)
  addPlatform(5.5, 2.6, 3.6, 0.8, st.groundCol, st.dirtCol);
  addPlatform(16.5, 2.6, 3.6, 0.8, st.groundCol, st.dirtCol);
  addBlock(3.0, 3.2, 'q', 'elephant');
  addBlock(11.0, 4.8, 'q', 'mushroom');
  addBlock(19.0, 3.2, 'q', 'elephant');

  // Spawn del Jefe
  var bMesh = buildBossModel(cfg);
  bMesh.position.set(17, 0.2, 0);
  worldGroup.add(bMesh);

  boss = {
    cfg: cfg,
    kind: cfg.kind,
    x: 17, y: 0.2, vx: -1.8, vy: 0,
    w: 2.0, h: 2.2,
    hp: cfg.hp, maxHp: cfg.hp,
    invuln: 0, timer: 0, attackCD: 2.4,
    phase: 1, defeated: false, mesh: bMesh
  };

  bossNameLabel.textContent = '👑 ' + cfg.name;
  updateBossHUD();
  bossHudEl.classList.add('show');
  AudioFX.bossRoar();
}

function updateBossHUD() {
  if (!boss) return;
  bossHpLabel.textContent = 'HP ' + Math.max(0, boss.hp) + ' / ' + boss.maxHp;
  bossBarFill.style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + '%';
}

function buildMainLevel(sIdx, lIdx) {
  var meta = getLevelMeta(sIdx, lIdx);
  if (meta.isBoss) { buildBossArena(sIdx); return; }

  clearWorld();
  var st = STAGES[sIdx];
  updateSkyGradient(st.skyTop, st.skyBot);
  hemiLight.intensity = sIdx === 4 ? 0.55 : 0.82;
  addBiomeDecor(sIdx);

  var rng = makeRNG((sIdx + 1) * 100 + (lIdx + 1) * 17);
  var diff = meta.diffKey;
  var speedMult = diff === 'extreme' ? 1.45 : (diff === 'hard' ? 1.2 : 1.0);
  var segCount = diff === 'extreme' ? 7 : (diff === 'hard' ? 6 : 5);

  // Zona inicial segura
  addPlatform(4, -1, 14, 2, st.groundCol, st.dirtCol);
  addBlock(4, 3.2, 'q', 'elephant');
  addBlock(5, 3.2, 'brick', 'coin');
  addBlock(6, 3.2, 'q', 'mushroom');
  addCoin(3, 2.2); addCoin(4, 4.6); addCoin(6, 4.6);

  var curX = 11.5;
  var curY = 0;
  var pipePlaced = false;
  var flowerPlaced = false;
  var enemyKinds = ['goomba', 'koopa', 'hopKoopa', 'giantGoomba'];

  for (var seg = 0; seg < segCount; seg++) {
    var gap = (diff === 'extreme' ? 2.4 : 1.7) + rng() * 1.1;
    var style = Math.floor(rng() * 5); // 0: sólida, 1: móvil X, 2: móvil Y, 3: doble ruta, 4: escalera/pilares

    if (style === 0) {
      var w = 8 + Math.floor(rng() * 5);
      curX += gap + w * 0.5;
      addPlatform(curX, curY - 1, w, 2, st.groundCol, st.dirtCol);
      if (!pipePlaced && seg >= 1) {
        addPipe(curX + 1.5, curY, 2.2, st.pipeCol, true, false);
        pipePlaced = true;
      }
      addEnemy(curX - 1.5, curY + 0.2, enemyKinds[Math.floor(rng() * enemyKinds.length)], speedMult);
      if (diff !== 'normal') addEnemy(curX + 2.2, curY + 0.2, 'koopa', speedMult);
      addCoin(curX - 1, curY + 2.5); addCoin(curX, curY + 2.5); addCoin(curX + 1, curY + 2.5);
      curX += w * 0.5;
    } else if (style === 1) {
      curX += gap + 4.5;
      addPlatform(curX, curY + 0.6, 4.8, 1.2, st.groundCol, st.dirtCol, true, 'x', 2.4, 1.3 * speedMult);
      addCoin(curX, curY + 2.4);
      curX += 5.2;
    } else if (style === 2) {
      curX += gap + 3.2;
      addPlatform(curX, curY + 1.0, 4.5, 1.2, st.groundCol, st.dirtCol, true, 'y', 1.9, 1.4 * speedMult);
      addCoin(curX, curY + 3.4);
      curX += 3.2;
    } else if (style === 3) {
      var w3 = 11;
      curX += gap + w3 * 0.5;
      addPlatform(curX, curY - 1, w3, 2, st.groundCol, st.dirtCol);
      addPlatform(curX, curY + 3.1, 6.5, 0.9, '#fef08a', '#ca8a04');
      addEnemy(curX, curY + 0.2, 'giantGoomba', speedMult);
      if (!flowerPlaced && seg >= 2) {
        addWonderFlower(curX, curY + 4.6, 0);
        flowerPlaced = true;
      } else {
        addCoin(curX - 1.5, curY + 4.4); addCoin(curX, curY + 4.4); addCoin(curX + 1.5, curY + 4.4);
      }
      curX += w3 * 0.5;
    } else {
      // Escalera de pilares rápidos
      for (var p = 0; p < 3; p++) {
        curX += 2.2 + 2.6;
        var py = curY + p * 0.75;
        addPlatform(curX, py - 1, 3.2, 2, st.groundCol, st.dirtCol);
        addCoin(curX, py + 1.6);
        if (p === 1) addEnemy(curX, py + 0.2, 'hopKoopa', speedMult);
      }
      curX += 1.8;
    }

    if (!flowerPlaced && seg === Math.floor(segCount / 2)) {
      addWonderFlower(curX - 2, curY + 3.6, 0);
      flowerPlaced = true;
    }
  }

  // Si por azar no salió tubería warp, poner una antes de la meta
  if (!pipePlaced) {
    curX += 2.0 + 4.5;
    addPlatform(curX, curY - 1, 9, 2, st.groundCol, st.dirtCol);
    addPipe(curX, curY, 2.2, st.pipeCol, true, false);
    curX += 4.5;
  }
  if (!flowerPlaced) addWonderFlower(curX - 3, curY + 3.5, 0);

  // Plataforma de Meta + Bandera + Casita 3D
  curX += 2.2 + 9;
  addPlatform(curX, curY - 1, 18, 2, st.groundCol, st.dirtCol);
  addGoalArea(curX - 2, curY);
}

function buildUndergroundRoom(sIdx, lIdx) {
  clearWorld();
  var st = STAGES[sIdx];
  updateSkyGradient('#020617', '#1e1b4b');
  hemiLight.intensity = 0.65;

  addPlatform(13, -1, 32, 2, '#475569', '#1e293b');
  addPlatform(13, 11.8, 32, 1.4, '#334155', '#0f172a');
  addPlatform(-2.5, 5.4, 1.5, 12, '#334155', '#0f172a');
  addPlatform(28.5, 5.4, 1.5, 12, '#334155', '#0f172a');

  // Tubería 3D de entrada en techo
  addCeilingPipe(2.0, 11.1, 2.8, st.pipeCol);

  var variant = (sIdx + lIdx) % 3;
  if (variant === 0) {
    addPlatform(7.2, 0.8, 3.2, 1.6, st.groundCol, st.dirtCol);
    addPlatform(12.2, 2.6, 5.2, 1.2, st.groundCol, st.dirtCol);
    addPlatform(17.2, 0.8, 3.2, 1.6, st.groundCol, st.dirtCol);
    addWonderFlower(12.2, 4.3, 1);
    addCoin(7.2, 2.4); addCoin(17.2, 2.4);
    addEnemy(12.2, 0.2, 'goomba', 1.0);
  } else if (variant === 1) {
    addPlatform(8.5, 1.8, 4.0, 1.0, st.groundCol, st.dirtCol, true, 'x', 2.0, 1.5);
    addPlatform(14.5, 3.0, 4.2, 1.0, st.groundCol, st.dirtCol);
    addWonderFlower(14.5, 4.4, 1);
    addCoin(8.5, 3.2, true); addCoin(17.5, 2.2, true);
  } else {
    addPlatform(12, 0.8, 9, 1.6, st.groundCol, st.dirtCol);
    addPlatform(12, 2.2, 5, 1.2, '#fbbf24', '#b45309');
    addWonderFlower(12, 3.8, 1);
    addEnemy(8, 0.2, 'koopa', 1.1);
    addEnemy(16, 0.2, 'hopKoopa', 1.1);
  }

  // Escalón cómodo y Tubería Warp de salida 3D ('⬆ SALIR')
  addPlatform(22.4, 0.6, 2.2, 1.2, '#94a3b8', '#475569');
  addPipe(25.0, 0, 2.4, st.pipeCol, false, true);
  showBanner(st.subName);
}

// =========================================================================
// 10. PARTÍCULAS Y POPUPS 2D
// =========================================================================
function spawnParticles(x, y, z, colorHex, count) {
  var mat = new THREE.MeshBasicMaterial({ color: colorHex });
  var geo = new THREE.SphereGeometry(0.11, 6, 6);
  for (var i = 0; i < count; i++) {
    var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z || 0); worldGroup.add(m);
    particles.push({ mesh: m, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 3, life: 0.45 + Math.random() * 0.35 });
  }
}

function spawnPopup(wx, wy, text, color) {
  var v = new THREE.Vector3(wx, wy, 0); v.project(camera);
  var el = document.createElement('div');
  el.className = 'popup-txt'; el.textContent = text;
  el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  el.style.color = color || '#fef08a';
  popupsEl.appendChild(el);
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
}

// =========================================================================
// 11. GESTIÓN DE HUD, FLORES, PODERES Y TRANSICIONES
// =========================================================================
function updateHUD() {
  var meta = getLevelMeta(state.stageIndex, state.levelIndex);
  hudLives.textContent = state.lives;
  hudCoins.textContent = state.coins;
  hudScore.textContent = state.score;
  hudLvl.textContent = state.inBonus
    ? STAGES[state.stageIndex].subName
    : (meta.diff.icon + ' ' + meta.code + ' · ' + meta.title);
  for (var i = 0; i < 3; i++) wfSlots[i].classList.toggle('got', !!state.levelFlowers[i]);
}

function setPower(p) {
  state.power = p;
  marioObj.normalGrp.visible = (p !== 'elephant');
  marioObj.eleGrp.visible = (p === 'elephant');
  if (p === 'small') { marioObj.normalGrp.scale.set(0.84, 0.84, 0.84); player.w = 0.68; player.h = 1.25; }
  else if (p === 'big') { marioObj.normalGrp.scale.set(1.06, 1.06, 1.06); player.w = 0.78; player.h = 1.52; }
  else { player.w = 1.1; player.h = 1.95; }
}

function collectWonderFlower(slotIdx, x, y, triggerEffect) {
  if (!state.levelFlowers[slotIdx]) {
    state.levelFlowers[slotIdx] = true;
    var cnt = state.levelFlowers.filter(Boolean).length;
    if (cnt > state.bestFlowers[state.stageIndex][state.levelIndex]) {
      state.bestFlowers[state.stageIndex][state.levelIndex] = cnt;
      saveProgress(state.bestFlowers);
    }
  }
  state.score += 500;
  spawnParticles(x, y, 0, 0x38e8ff, 16);
  spawnPopup(x, y + 0.8, '🌸 +FLOR MARAVILLA', '#38e8ff');
  if (triggerEffect) {
    state.wonderTimer = 11; state.wonderRainTimer = 0.25;
    AudioFX.wonder();
    showBanner(state.inBonus ? '✨ ¡MARAVILLA SUBTERRÁNEA! ✨' : '🌸 ¡EFECTO MARAVILLA ACTIVADO! 🌸');
  }
  updateHUD();
}

function setIris(closed) {
  irisEl.classList.add('active');
  irisEl.style.clipPath = closed ? 'circle(0% at 50% 50%)' : 'circle(150% at 50% 50%)';
  if (!closed) setTimeout(function () { irisEl.classList.remove('active'); }, 460);
}

function loadLevel(sIdx, lIdx, keepPower) {
  state.stageIndex = Math.max(0, Math.min(5, sIdx));
  state.levelIndex = Math.max(0, Math.min(9, lIdx));
  state.inBonus = false;
  state.wonderTimer = 0;
  state.activePipe = null;
  state.goalAnim = null;
  state.deathAnim = null;
  state.levelFlowers = [false, false, false];
  buildMainLevel(state.stageIndex, state.levelIndex);
  player.x = 1.5; player.y = 0.2; player.vx = 0; player.vy = 0;
  player.facing = 1; player.grounded = false; player.invuln = 0;
  setPower(keepPower ? state.power : 'small');
  camera.position.set(boss ? 11 : 2.5, 4.2, boss ? 15.5 : 13.5);
  updateHUD();
}

function startLevel(sIdx, lIdx) {
  if (!isLevelUnlocked(sIdx, lIdx)) { AudioFX.bump(); return; }
  AudioFX.unlock();
  screenMenu.classList.add('hidden');
  screenMap.classList.add('hidden');
  screenVictory.classList.add('hidden');
  screenGameOver.classList.add('hidden');
  hudEl.style.display = 'flex';
  touchEl.style.display = 'block';
  state.mode = 'play';
  loadLevel(sIdx, lIdx, false);
  var meta = getLevelMeta(sIdx, lIdx);
  showBanner(meta.diff.icon + ' ' + meta.code + ' · ' + meta.title);
}

function openMainMenu() {
  state.mode = 'menu';
  screenMap.classList.add('hidden');
  screenVictory.classList.add('hidden');
  screenGameOver.classList.add('hidden');
  hudEl.style.display = 'none';
  touchEl.style.display = 'none';
  bossHudEl.classList.remove('show');
  screenMenu.classList.remove('hidden');
  loadLevel(0, 0, false);
}
