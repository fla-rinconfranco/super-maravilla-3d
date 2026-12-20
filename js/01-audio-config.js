'use strict';

// =========================================================================
// 1. AUDIO SYNTH (WEB AUDIO API) PROTEGIDO CON TRY/CATCH
// =========================================================================
var AudioFX = (function () {
  var ctx = null;
  function ensure() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch (e) {}
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    try {
      var c = ensure();
      if (!c) return;
      var now = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(vol || 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }
  return {
    unlock: ensure,
    jump: function () { tone(260, 0.16, 'square', 0.11, 620); },
    coin: function () { tone(987, 0.08, 'square', 0.11); tone(1318, 0.22, 'square', 0.11, null, 0.07); },
    stomp: function () { tone(220, 0.12, 'triangle', 0.18, 90); },
    bossHit: function () { tone(160, 0.18, 'sawtooth', 0.2, 55); tone(420, 0.12, 'square', 0.14, 180, 0.04); },
    bossRoar: function () { tone(130, 0.35, 'sawtooth', 0.18, 52); },
    shoot: function () { tone(520, 0.12, 'square', 0.1, 210); },
    bump: function () { tone(140, 0.1, 'square', 0.12, 85); },
    breakBlock: function () { tone(180, 0.14, 'sawtooth', 0.14, 65); },
    thump: function () { tone(95, 0.11, 'sine', 0.18, 42); },
    trunk: function () { tone(320, 0.16, 'sawtooth', 0.14, 150); tone(180, 0.14, 'triangle', 0.14, 90, 0.05); },
    pipe: function () { tone(300, 0.14, 'square', 0.12, 140); tone(220, 0.18, 'square', 0.12, 100, 0.12); },
    pop: function () { tone(260, 0.09, 'sine', 0.18, 680); },
    powerUp: function () {
      var notes = [330, 392, 523, 659, 784];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.11, 'triangle', 0.13, null, i * 0.065);
    },
    wonder: function () {
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.18, 'sine', 0.15, null, i * 0.08);
    },
    flagpole: function () {
      var notes = [523, 659, 784, 1046, 784, 1046];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.16, 'triangle', 0.15, null, i * 0.1);
    },
    death: function () {
      var notes = [494, 466, 440, 392, 349, 311, 261];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.16, 'sawtooth', 0.13, null, i * 0.11);
    }
  };
})();

// =========================================================================
// 2. 6 ETAPAS x 10 NIVELES ÚNICOS (60 NIVELES) + DIFICULTAD VARIABLE
// =========================================================================
var DIFF_META = {
  normal:  { icon: '⭐', label: 'Normal',  color: '#4ade80' },
  hard:    { icon: '🔥', label: 'Difícil', color: '#f97316' },
  extreme: { icon: '💀', label: 'EXTREMO', color: '#f43f5e' },
  boss:    { icon: '👑', label: 'JEFE',    color: '#facc15' }
};

// Patrones de dificultad NO LINEAL (varían cuáles niveles son más fuertes en cada etapa)
var STAGE_DIFF_PATTERNS = [
  ['normal', 'normal', 'hard', 'extreme', 'normal', 'hard', 'normal', 'extreme', 'hard', 'boss'],
  ['normal', 'extreme', 'normal', 'hard', 'hard', 'extreme', 'normal', 'hard', 'extreme', 'boss'],
  ['hard', 'normal', 'extreme', 'normal', 'hard', 'normal', 'extreme', 'hard', 'normal', 'boss'],
  ['normal', 'hard', 'normal', 'extreme', 'hard', 'extreme', 'normal', 'extreme', 'hard', 'boss'],
  ['extreme', 'normal', 'hard', 'normal', 'extreme', 'hard', 'normal', 'hard', 'extreme', 'boss'],
  ['hard', 'extreme', 'normal', 'hard', 'extreme', 'normal', 'extreme', 'hard', 'extreme', 'boss']
];

var LEVEL_TITLES = [
  ['Sendero Brotante', 'Colinas Risueñas', 'Puente de Girasoles', 'Barranco Goomba', 'Prado Dorado', 'Escaleras Verdes', 'Jardín de Koopas', 'Abismo de Raíces', 'Cima Floral', 'Rey Goomba Gigante'],
  ['Nubes Algodón', 'Viento Cortante', 'Arcoíris Suave', 'Cumbres Flotantes', 'Torre de Vapor', 'Tempestad Alta', 'Brisa Serena', 'Saltos Celestes', 'Estratosfera', 'Barón Nube-Tormenta'],
  ['Salto del Río', 'Laguna Clara', 'Torrente Dorado', 'Puentes de Agua', 'Rápidos Bravos', 'Orilla Tranquila', 'Abismo Acuático', 'Cascada Doble', 'Muelle de Oro', 'Capitán Koopa Dorado'],
  ['Dunas Cálidas', 'Cañón de Arena', 'Oasis Perdido', 'Pirámide Ardiente', 'Rocas Solares', 'Tormenta de Polvo', 'Valle del Espejismo', 'Templo del Sol', 'Dunas Gemelas', 'Faraón Sol-Arena'],
  ['Gruta Neón', 'Hongos Suaves', 'Pasaje Cristal', 'Lago Subterráneo', 'Fosa Bioluminiscente', 'Estalactitas', 'Caverna Eco', 'Mina de Cuarzo', 'Abismo Violeta', 'Espectro Cristal-Hongo'],
  ['Pétalos al Viento', 'Islas del Trueno', 'Jardín Celeste', 'Caminos de Rosa', 'Fortaleza Pétalo', 'Brisa del Reino', 'Salto Supremo', 'Corona de Flores', 'Último Ascenso', 'Emperador Flor Maravilla']
];

var BOSS_CONFIGS = [
  { name: 'Rey Goomba Gigante',    hp: 4, color: 0x92400e, accent: 0xfacc15, kind: 'kingGoomba' },
  { name: 'Barón Nube-Tormenta',   hp: 4, color: 0x38bdf8, accent: 0xfef08a, kind: 'cloudBaron' },
  { name: 'Capitán Koopa Dorado',  hp: 5, color: 0xeab308, accent: 0x16a34a, kind: 'goldKoopa' },
  { name: 'Faraón Sol-Arena',      hp: 5, color: 0xea580c, accent: 0xfde047, kind: 'sunPharaoh' },
  { name: 'Espectro Cristal-Hongo',hp: 5, color: 0xa855f7, accent: 0x38e8ff, kind: 'crystalGhost' },
  { name: 'Emperador Flor Maravilla', hp: 6, color: 0xec4899, accent: 0x38e8ff, kind: 'wonderEmperor' }
];

var STAGES = [
  { id: 0, name: '1. Pradera Flor',          short: 'PRADERA', icon: '🌼', color: '#4ade80', skyTop: '#2563eb', skyBot: '#bae6fd', groundCol: '#22c55e', dirtCol: '#a16207', pipeCol: 0x22c55e, subName: '🌿 BÓVEDA DE RAÍCES' },
  { id: 1, name: '2. Cumbres Nube-Esponja',  short: 'NUBES',   icon: '☁️', color: '#38bdf8', skyTop: '#0284c7', skyBot: '#e0f2fe', groundCol: '#f8fafc', dirtCol: '#7dd3fc', pipeCol: 0x38bdf8, subName: '💎 GRUTA DE NUBES AZULES' },
  { id: 2, name: '3. Cascadas Doradas',      short: 'AGUA',    icon: '🌊', color: '#06b6d4', skyTop: '#0e7490', skyBot: '#a5f3fc', groundCol: '#14b8a6', dirtCol: '#0f766e', pipeCol: 0xfacc15, subName: '🌊 CAVERNA CASCADAS' },
  { id: 3, name: '4. Desierto de los Soles', short: 'ARENA',   icon: '☀️', color: '#f59e0b', skyTop: '#ea580c', skyBot: '#fef08a', groundCol: '#f59e0b', dirtCol: '#b45309', pipeCol: 0xea580c, subName: '🏺 CATACUMBAS PIRÁMIDE' },
  { id: 4, name: '5. Caverna Luminosa',      short: 'CAVERNA', icon: '🍄', color: '#a855f7', skyTop: '#1e1b4b', skyBot: '#4c1d95', groundCol: '#9333ea', dirtCol: '#3b0764', pipeCol: 0xc084fc, subName: '🍄 SANTUARIO NEÓN' },
  { id: 5, name: '6. Islas Pétalo',          short: 'FINAL',   icon: '🌸', color: '#ec4899', skyTop: '#be185d', skyBot: '#fde047', groundCol: '#f43f5e', dirtCol: '#881337', pipeCol: 0xf43f5e, subName: '👑 CÁMARA PÉTALO' }
];

function getLevelMeta(sIdx, lIdx) {
  var diffKey = STAGE_DIFF_PATTERNS[sIdx][lIdx];
  return {
    stageIdx: sIdx,
    levelIdx: lIdx,
    code: (sIdx + 1) + '-' + (lIdx + 1),
    title: LEVEL_TITLES[sIdx][lIdx],
    diffKey: diffKey,
    diff: DIFF_META[diffKey],
    isBoss: lIdx === 9
  };
}

// Guardado de 180 Flores Maravilla (6 etapas x 10 niveles)
var STORAGE_KEY = 'super_maravilla_3d_60lvls_v1';
function loadSavedProgress() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 6 && Array.isArray(arr[0]) && arr[0].length === 10) return arr;
    }
  } catch (e) {}
  var fresh = [];
  for (var s = 0; s < 6; s++) fresh.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  return fresh;
}
function saveProgress(arr) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (e) {}
}
var COMPLETED_STORAGE_KEY = 'super_maravilla_3d_completed_v1';
function loadCompletedLevels() {
  try {
    var raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (raw) {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 6 && Array.isArray(arr[0]) && arr[0].length === 10) return arr;
    }
  } catch (e) {}
  var fresh = [];
  for (var s = 0; s < 6; s++) fresh.push([false, false, false, false, false, false, false, false, false, false]);
  return fresh;
}
function saveCompletedLevels(arr) {
  try { localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(arr)); } catch (e) {}
}
function isStageUnlocked(sIdx) {
  if (sIdx <= 0) return true;
  return !!(state.completedLevels && state.completedLevels[sIdx - 1] && state.completedLevels[sIdx - 1][9]);
}
function isLevelUnlocked(sIdx, lIdx) {
  if (!isStageUnlocked(sIdx)) return false;
  if (lIdx <= 0) return true;
  return !!(state.completedLevels && state.completedLevels[sIdx] && state.completedLevels[sIdx][lIdx - 1]);
}
function getHighestUnlockedLevel(sIdx) {
  var highest = 0;
  for (var i = 0; i < 10; i++) {
    if (isLevelUnlocked(sIdx, i)) highest = i;
  }
  return highest;
}
function markLevelCompleted(sIdx, lIdx) {
  if (!state.completedLevels[sIdx][lIdx]) {
    state.completedLevels[sIdx][lIdx] = true;
    saveCompletedLevels(state.completedLevels);
  }
}
function countStageFlowers(arr, sIdx) {
  var sum = 0;
  for (var i = 0; i < 10; i++) sum += (arr[sIdx][i] || 0);
  return sum;
}
function countTotalFlowers(arr) {
  var sum = 0;
  for (var s = 0; s < 6; s++) sum += countStageFlowers(arr, s);
  return sum;
}

// =========================================================================
// 3. REFERENCIAS DOM
// =========================================================================
var gameCanvas = document.getElementById('game-canvas');
var hudEl = document.getElementById('hud');
var touchEl = document.getElementById('touch-controls');
var hudLives = document.getElementById('hud-lives');
var hudCoins = document.getElementById('hud-coins');
var hudScore = document.getElementById('hud-score');
var hudLvl = document.getElementById('hud-lvl');
var wfSlots = [document.getElementById('wf-0'), document.getElementById('wf-1'), document.getElementById('wf-2')];
var bossHudEl = document.getElementById('boss-hud');
var bossNameLabel = document.getElementById('boss-name-label');
var bossHpLabel = document.getElementById('boss-hp-label');
var bossBarFill = document.getElementById('boss-bar-fill');
var bannerEl = document.getElementById('banner');
var popupsEl = document.getElementById('popups');
var irisEl = document.getElementById('iris');

var screenMenu = document.getElementById('screen-menu');
var screenMap = document.getElementById('screen-map');
var screenVictory = document.getElementById('screen-victory');
var screenGameOver = document.getElementById('screen-gameover');

var mapCanvas = document.getElementById('map-canvas');
var mapHeaderTitle = document.getElementById('map-header-title');
var btnMapBack = document.getElementById('btn-map-back');
var mapTotalFlowers = document.getElementById('map-total-flowers');
var mapStageLabel = document.getElementById('map-stage-label');
var mapLevelName = document.getElementById('map-level-name');
var mapLevelFlowers = document.getElementById('map-level-flowers');
var btnMapEnter = document.getElementById('btn-map-enter');

var victoryTitle = document.getElementById('victory-title');
var victorySub = document.getElementById('victory-sub');
var victoryFlowersEl = document.getElementById('victory-flowers');
var btnPipe = document.getElementById('btn-pipe');

var bannerTimer = 0;
function showBanner(msg) {
  bannerEl.textContent = msg;
  bannerEl.classList.add('show');
  bannerTimer = 2.4;
}

// =========================================================================
// 4. INICIALIZACIÓN THREE.JS r128 HD + PBR
// =========================================================================
var renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

var maxAniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;

var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 4.5, 13.5);

var hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.78);
scene.add(hemiLight);

var dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
dirLight.position.set(14, 24, 18);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 75;
dirLight.shadow.camera.left = -26;
dirLight.shadow.camera.right = 26;
dirLight.shadow.camera.top = 24;
dirLight.shadow.camera.bottom = -16;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);
scene.add(dirLight.target);

var wonderLight = new THREE.PointLight(0x38e8ff, 0, 26);
scene.add(wonderLight);

var worldGroup = new THREE.Group();
scene.add(worldGroup);

var skyGeo = new THREE.SphereGeometry(110, 24, 16);
var skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false });
var skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);
