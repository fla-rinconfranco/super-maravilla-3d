'use strict';

// =========================================================================
// 12. CONTROLES DUALES (TECLADO + MULTITOUCH)
// =========================================================================
var input = { left: false, right: false, down: false, jump: false, jumpPressed: false, powerPressed: false };

window.addEventListener('keydown', function (e) {
  var k = e.code;
  if (state.mode === 'map') {
    if (state.mapView === 'stages') {
      if (k === 'ArrowRight' || k === 'KeyD') selectStageNode((state.selectedStageIdx + 1) % 6);
      else if (k === 'ArrowLeft' || k === 'KeyA') selectStageNode((state.selectedStageIdx + 5) % 6);
      else if (k === 'Enter' || k === 'Space') openStageLevelsView(state.selectedStageIdx);
    } else {
      if (k === 'ArrowRight' || k === 'KeyD') selectLevelNode((state.selectedLevelIdx + 1) % 10);
      else if (k === 'ArrowLeft' || k === 'KeyA') selectLevelNode((state.selectedLevelIdx + 9) % 10);
      else if (k === 'Escape' || k === 'Backspace') openWorldMap('stages');
      else if (k === 'Enter' || k === 'Space') startLevel(state.selectedStageIdx, state.selectedLevelIdx);
    }
    return;
  }
  if (k === 'ArrowLeft' || k === 'KeyA') input.left = true;
  if (k === 'ArrowRight' || k === 'KeyD') input.right = true;
  if (k === 'ArrowDown' || k === 'KeyS') input.down = true;
  if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') {
    if (!input.jump) input.jumpPressed = true;
    input.jump = true;
  }
  if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyE' || k === 'KeyX' || k === 'KeyF') input.powerPressed = true;
});

window.addEventListener('keyup', function (e) {
  var k = e.code;
  if (k === 'ArrowLeft' || k === 'KeyA') input.left = false;
  if (k === 'ArrowRight' || k === 'KeyD') input.right = false;
  if (k === 'ArrowDown' || k === 'KeyS') input.down = false;
  if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') input.jump = false;
});

var joyZone = document.getElementById('joy-zone');
var joyKnob = document.getElementById('joy-knob');
var joyTouchId = null;
function updateJoy(clientX, clientY) {
  var r = joyZone.getBoundingClientRect();
  var dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
  var dist = Math.hypot(dx, dy), maxR = 42;
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  input.left = dx < -12; input.right = dx > 12; input.down = dy > 22;
}
function resetJoy() { joyTouchId = null; joyKnob.style.transform = 'translate(0px,0px)'; input.left = false; input.right = false; input.down = false; }
joyZone.addEventListener('touchstart', function (e) { e.preventDefault(); AudioFX.unlock(); var t = e.changedTouches[0]; joyTouchId = t.identifier; updateJoy(t.clientX, t.clientY); }, { passive: false });
joyZone.addEventListener('touchmove', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === joyTouchId) updateJoy(e.changedTouches[i].clientX, e.changedTouches[i].clientY); }, { passive: false });
joyZone.addEventListener('touchend', function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === joyTouchId) resetJoy(); });

function bindHoldBtn(el, onDown, onUp) {
  el.addEventListener('touchstart', function (e) { e.preventDefault(); AudioFX.unlock(); el.classList.add('pressed'); onDown(); }, { passive: false });
  el.addEventListener('touchend', function (e) { e.preventDefault(); el.classList.remove('pressed'); if (onUp) onUp(); }, { passive: false });
  el.addEventListener('mousedown', function (e) { e.preventDefault(); AudioFX.unlock(); el.classList.add('pressed'); onDown(); });
  el.addEventListener('mouseup', function () { el.classList.remove('pressed'); if (onUp) onUp(); });
  el.addEventListener('mouseleave', function () { el.classList.remove('pressed'); if (onUp) onUp(); });
}
bindHoldBtn(document.getElementById('btn-jump'), function () { input.jump = true; input.jumpPressed = true; }, function () { input.jump = false; });
bindHoldBtn(document.getElementById('btn-power'), function () { input.powerPressed = true; });
bindHoldBtn(btnPipe, function () { input.down = true; }, function () { input.down = false; });

function bindTap(el, fn) {
  var last = 0;
  function fire(e) { if (e) e.preventDefault(); var now = Date.now(); if (now - last < 220) return; last = now; AudioFX.unlock(); fn(); }
  el.addEventListener('click', fire);
  el.addEventListener('touchend', fire, { passive: false });
}

bindTap(document.getElementById('btn-play'), function () { openWorldMap('stages'); });
bindTap(document.getElementById('btn-hud-map'), function () { openWorldMap('levels'); });
bindTap(document.getElementById('btn-vic-map'), function () { openWorldMap('levels'); });
bindTap(document.getElementById('btn-go-map'), function () { openWorldMap('levels'); });
bindTap(document.getElementById('btn-go-menu'), openMainMenu);
bindTap(btnMapBack, function () { openWorldMap('stages'); });
bindTap(btnMapEnter, function () {
  if (state.mapView === 'stages') openStageLevelsView(state.selectedStageIdx);
  else startLevel(state.selectedStageIdx, state.selectedLevelIdx);
});
bindTap(document.getElementById('btn-next-lvl'), function () {
  var nextL = state.levelIndex + 1, nextS = state.stageIndex;
  if (nextL >= 10) { nextL = 0; nextS = (nextS + 1) % 6; }
  startLevel(nextS, nextL);
});
bindTap(document.getElementById('btn-retry-flowers'), function () { startLevel(state.stageIndex, state.levelIndex); });
bindTap(document.getElementById('btn-go-retry'), function () { state.lives = 5; startLevel(state.stageIndex, state.levelIndex); });

// =========================================================================
// 13. MAPA INTERACTIVO EN 2 NIVELES (6 ETAPAS -> 10 NIVELES SERPENTINA)
// =========================================================================
var mapAvatar = { x: 0, y: 0, initialized: false };
var mapNodeCoords = [];
var lastMapTapIdx = -1, lastMapTapTime = 0;

function openWorldMap(viewMode) {
  state.mode = 'map';
  state.mapView = viewMode || 'stages';
  state.selectedStageIdx = state.stageIndex;
  state.selectedLevelIdx = state.levelIndex;
  screenMenu.classList.add('hidden');
  screenVictory.classList.add('hidden');
  screenGameOver.classList.add('hidden');
  hudEl.style.display = 'none';
  touchEl.style.display = 'none';
  bossHudEl.classList.remove('show');
  screenMap.classList.remove('hidden');
  mapAvatar.initialized = false;
  resizeMapCanvas();
  if (state.mapView === 'stages') selectStageNode(state.selectedStageIdx);
  else openStageLevelsView(state.selectedStageIdx);
}

function openStageLevelsView(sIdx) {
  if (!isStageUnlocked(sIdx)) { AudioFX.bump(); return; }
  state.mapView = 'levels';
  state.selectedStageIdx = sIdx;
  mapAvatar.initialized = false;
  var targetLvl = isLevelUnlocked(sIdx, state.selectedLevelIdx) ? state.selectedLevelIdx : getHighestUnlockedLevel(sIdx);
  selectLevelNode(targetLvl);
}

function resizeMapCanvas() {
  mapCanvas.width = window.innerWidth;
  mapCanvas.height = window.innerHeight;
}

function selectStageNode(sIdx) {
  state.selectedStageIdx = sIdx;
  var st = STAGES[sIdx];
  var unlocked = isStageUnlocked(sIdx);
  var stFlowers = countStageFlowers(state.bestFlowers, sIdx);
  mapHeaderTitle.textContent = '🗺️ REINO FLOR · 6 ETAPAS';
  btnMapBack.classList.remove('show');
  mapTotalFlowers.textContent = '🌸 ' + countTotalFlowers(state.bestFlowers) + ' / 180';
  mapStageLabel.textContent = 'ETAPA ' + (sIdx + 1) + ' · ' + st.short + (unlocked ? ' (10 NIVELES)' : ' · 🔒 BLOQUEADA');
  mapLevelName.textContent = st.name;
  if (unlocked) {
    mapLevelFlowers.textContent = '🌸 ' + stFlowers + ' / 30 Flores · Jefe: 👑 ' + BOSS_CONFIGS[sIdx].name;
    btnMapEnter.textContent = '▶ VER 10 NIVELES';
    btnMapEnter.classList.remove('locked');
  } else {
    mapLevelFlowers.textContent = '🔒 Derrota al Jefe de la Etapa ' + sIdx + ' para desbloquear';
    btnMapEnter.textContent = '🔒 BLOQUEADA';
    btnMapEnter.classList.add('locked');
  }
}

function selectLevelNode(lIdx) {
  state.selectedLevelIdx = lIdx;
  var st = STAGES[state.selectedStageIdx];
  var meta = getLevelMeta(state.selectedStageIdx, lIdx);
  var unlocked = isLevelUnlocked(state.selectedStageIdx, lIdx);
  var done = !!(state.completedLevels[state.selectedStageIdx] && state.completedLevels[state.selectedStageIdx][lIdx]);
  var best = state.bestFlowers[state.selectedStageIdx][lIdx] || 0;
  mapHeaderTitle.textContent = st.icon + ' ' + st.name;
  btnMapBack.classList.add('show');
  mapTotalFlowers.textContent = '🌸 ' + countStageFlowers(state.bestFlowers, state.selectedStageIdx) + ' / 30';
  mapStageLabel.textContent = 'NIVEL ' + meta.code + ' · DIFICULTAD: ' + meta.diff.icon + ' ' + meta.diff.label + (done ? ' · ✅ COMPLETADO' : '');
  mapLevelName.textContent = meta.title;
  if (unlocked) {
    mapLevelFlowers.textContent = '🌸 ' + best + ' / 3 Flores Maravilla';
    btnMapEnter.textContent = meta.isBoss ? '👑 PELEAR JEFE' : '▶ JUGAR NIVEL';
    btnMapEnter.classList.remove('locked');
  } else {
    mapLevelFlowers.textContent = '🔒 Completa el nivel ' + (state.selectedStageIdx + 1) + '-' + lIdx + ' para desbloquear';
    btnMapEnter.textContent = '🔒 BLOQUEADO';
    btnMapEnter.classList.add('locked');
  }
}

function handleMapPointer(clientX, clientY) {
  for (var i = 0; i < mapNodeCoords.length; i++) {
    var n = mapNodeCoords[i];
    if (Math.hypot(clientX - n.x, clientY - n.y) < 38) {
      var now = Date.now();
      if (lastMapTapIdx === i && now - lastMapTapTime < 450) {
        if (state.mapView === 'stages') openStageLevelsView(i);
        else startLevel(state.selectedStageIdx, i);
      } else {
        if (state.mapView === 'stages') selectStageNode(i);
        else selectLevelNode(i);
      }
      lastMapTapIdx = i; lastMapTapTime = now;
      return;
    }
  }
}
mapCanvas.addEventListener('click', function (e) { handleMapPointer(e.clientX, e.clientY); });
mapCanvas.addEventListener('touchend', function (e) { if (e.changedTouches.length) handleMapPointer(e.changedTouches[0].clientX, e.changedTouches[0].clientY); });

function drawWorldMap(t) {
  var ctx = mapCanvas.getContext('2d');
  var w = mapCanvas.width, h = mapCanvas.height;
  var isStages = (state.mapView === 'stages');
  var st = STAGES[state.selectedStageIdx];

  var g = ctx.createLinearGradient(0, 0, w, h);
  if (isStages) { g.addColorStop(0, '#0284c7'); g.addColorStop(0.5, '#0ea5e9'); g.addColorStop(1, '#1e1b4b'); }
  else { g.addColorStop(0, st.skyTop); g.addColorStop(1, st.skyBot); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  if (isStages) {
    var bandW = w / 6;
    for (var b = 0; b < 6; b++) { ctx.fillStyle = STAGES[b].color; ctx.globalAlpha = 0.22; ctx.fillRect(b * bandW, 0, bandW + 1, h); }
    ctx.globalAlpha = 1;
  }

  // Nubes suaves
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (var c = 0; c < 6; c++) {
    var cx = ((c * 240 + t * 18) % (w + 180)) - 90;
    ctx.beginPath(); ctx.ellipse(cx, 80 + (c % 3) * 55, 52, 22, 0, 0, Math.PI * 2); ctx.fill();
  }

  mapNodeCoords = [];
  var marginX = Math.max(46, w * 0.09);
  var usableW = w - marginX * 2;

  if (isStages) {
    var baseY = h * 0.48;
    for (var i = 0; i < 6; i++) {
      mapNodeCoords.push({ x: marginX + (usableW / 5) * i, y: baseY + Math.sin(i * 1.15) * Math.min(72, h * 0.12) });
    }
  } else {
    // 10 niveles en camino serpentina (fila 1: 0..4 izq->der, fila 2: 5..9 der->izq)
    var row1Y = h * 0.34, row2Y = h * 0.58;
    for (var r1 = 0; r1 < 5; r1++) {
      mapNodeCoords.push({ x: marginX + (usableW / 4) * r1, y: row1Y + Math.sin(r1 * 1.2) * 18 });
    }
    for (var r2 = 0; r2 < 5; r2++) {
      mapNodeCoords.push({ x: marginX + (usableW / 4) * (4 - r2), y: row2Y + Math.sin(r2 * 1.2) * 18 });
    }
  }

  // Camino punteado (segmentos desbloqueados vs bloqueados)
  ctx.lineWidth = 6; ctx.setLineDash([12, 10]);
  for (var j = 1; j < mapNodeCoords.length; j++) {
    var segUnlocked = isStages ? isStageUnlocked(j) : isLevelUnlocked(state.selectedStageIdx, j);
    ctx.strokeStyle = segUnlocked ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.45)';
    ctx.beginPath();
    ctx.moveTo(mapNodeCoords[j - 1].x, mapNodeCoords[j - 1].y);
    ctx.lineTo(mapNodeCoords[j].x, mapNodeCoords[j].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Dibujo de circulitos
  for (var k = 0; k < mapNodeCoords.length; k++) {
    var n = mapNodeCoords[k];
    var sel = isStages ? (k === state.selectedStageIdx) : (k === state.selectedLevelIdx);
    var rad = (isStages ? 28 : 24) + (sel ? 5 + Math.sin(t * 6) * 2 : 0);

    if (isStages) {
      var sObj = STAGES[k];
      var stUnlocked = isStageUnlocked(k);
      var stDone = !!(state.completedLevels[k] && state.completedLevels[k][9]);
      var sf = countStageFlowers(state.bestFlowers, k);
      ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = stUnlocked ? sObj.color : '#334155'; ctx.fill();
      ctx.lineWidth = sel ? 5 : 3;
      ctx.strokeStyle = !stUnlocked ? '#94a3b8' : (stDone ? '#4ade80' : (sf === 30 ? '#facc15' : '#ffffff'));
      ctx.stroke();

      ctx.font = (sel ? '24px' : '20px') + ' Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.fillText(stUnlocked ? sObj.icon : '🔒', n.x, n.y - 1);

      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(n.x + rad * 0.72, n.y - rad * 0.72, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = stDone ? '#4ade80' : '#fff'; ctx.font = 'bold 12px Fredoka, sans-serif';
      ctx.fillText(stDone ? '✓' : String(k + 1), n.x + rad * 0.72, n.y - rad * 0.7);
      ctx.fillStyle = stUnlocked ? '#fef08a' : '#cbd5e1'; ctx.font = 'bold 12px Fredoka, sans-serif';
      ctx.fillText(stUnlocked ? ('🌸' + sf + '/30') : 'BLOQUEADA', n.x, n.y + rad + 15);
    } else {
      var meta = getLevelMeta(state.selectedStageIdx, k);
      var lvUnlocked = isLevelUnlocked(state.selectedStageIdx, k);
      var lvDone = !!(state.completedLevels[state.selectedStageIdx] && state.completedLevels[state.selectedStageIdx][k]);
      var lf = state.bestFlowers[state.selectedStageIdx][k] || 0;
      ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = lvUnlocked ? meta.diff.color : '#334155'; ctx.fill();
      ctx.lineWidth = sel ? 5 : 3;
      ctx.strokeStyle = !lvUnlocked ? '#94a3b8' : (lvDone ? '#4ade80' : (lf === 3 ? '#facc15' : '#ffffff'));
      ctx.stroke();

      ctx.font = 'bold ' + (sel ? '17px' : '15px') + ' Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = lvUnlocked ? '#0f172a' : '#e2e8f0';
      ctx.fillText(!lvUnlocked ? '🔒' : (meta.isBoss ? '👑' : String(k + 1)), n.x, n.y + 1);

      // Insignia arriba (check si completado, dificultad si desbloqueado)
      if (lvDone) {
        ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(n.x + rad * 0.75, n.y - rad * 0.72, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Fredoka, sans-serif';
        ctx.fillText('✓', n.x + rad * 0.75, n.y - rad * 0.71);
      } else if (lvUnlocked) {
        ctx.font = '14px sans-serif';
        ctx.fillText(meta.diff.icon, n.x + rad * 0.75, n.y - rad * 0.72);
      }

      // 3 Mini flores debajo
      ctx.font = '11px sans-serif';
      for (var f = 0; f < 3; f++) {
        ctx.globalAlpha = lvUnlocked && f < lf ? 1 : 0.2;
        ctx.fillText('🌸', n.x + (f - 1) * 13, n.y + rad + 13);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Avatar de Mario saltando sobre el nodo seleccionado
  var target = mapNodeCoords[isStages ? state.selectedStageIdx : state.selectedLevelIdx];
  if (!mapAvatar.initialized) { mapAvatar.x = target.x; mapAvatar.y = target.y; mapAvatar.initialized = true; }
  mapAvatar.x += (target.x - mapAvatar.x) * 0.16;
  mapAvatar.y += (target.y - mapAvatar.y) * 0.16;

  var hop = Math.abs(Math.sin(t * 7)) * 7;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(mapAvatar.x, mapAvatar.y - 40 - hop, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('M', mapAvatar.x, mapAvatar.y - 39 - hop);
}
