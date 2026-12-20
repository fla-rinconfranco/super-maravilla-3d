'use strict';

// =========================================================================
// 5. TEXTURAS PROCEDURALES HD 512x512 CON BUMPMAP Y ANISOTROPÍA
// =========================================================================
function makeCanvasTex(size, drawFn) {
  var c = document.createElement('canvas');
  c.width = size; c.height = size;
  var ctx = c.getContext('2d');
  drawFn(ctx, size);
  var tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

var TEX = (function () {
  var qBlock = makeCanvasTex(512, function (ctx, s) {
    var g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#fde047'); g.addColorStop(0.5, '#f59e0b'); g.addColorStop(1, '#d97706');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 22; ctx.strokeRect(11, 11, s - 22, s - 22);
    ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 8; ctx.strokeRect(26, 26, s - 52, s - 52);
    ctx.fillStyle = '#78350f';
    [[52, 52], [s - 52, 52], [52, s - 52], [s - 52, s - 52]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(p[0] - 4, p[1] - 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
    });
    ctx.font = 'bold 300px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#78350f'; ctx.fillText('?', s / 2 + 10, s / 2 + 22);
    ctx.fillStyle = '#fffbeb'; ctx.fillText('?', s / 2, s / 2 + 12);
  });

  var usedBlock = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 22; ctx.strokeRect(11, 11, s - 22, s - 22);
    ctx.fillStyle = '#475569';
    [[54, 54], [s - 54, 54], [54, s - 54], [s - 54, s - 54]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 14, 0, Math.PI * 2); ctx.fill();
    });
  });

  var brick = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#b45309'; ctx.fillRect(0, 0, s, s);
    var rows = 4, cols = 2, rh = s / rows, cw = s / cols;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cw / 2);
      for (var c = -1; c <= cols; c++) {
        var x = c * cw + off, y = r * rh;
        ctx.fillStyle = '#d97706'; ctx.fillRect(x + 8, y + 8, cw - 16, rh - 16);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(x + 8, y + 8, cw - 16, 10);
        ctx.fillStyle = '#78350f'; ctx.fillRect(x + 8, y + rh - 18, cw - 16, 10);
      }
    }
  });

  var brickBump = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#222'; ctx.fillRect(0, 0, s, s);
    var rows = 4, cols = 2, rh = s / rows, cw = s / cols;
    ctx.fillStyle = '#eee';
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cw / 2);
      for (var c = -1; c <= cols; c++) ctx.fillRect(c * cw + off + 10, r * rh + 10, cw - 20, rh - 20);
    }
  });

  var dirt = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#92400e'; ctx.fillRect(0, 0, s, s);
    for (var i = 0; i < 220; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120,53,15,0.45)' : 'rgba(217,119,6,0.32)';
      ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 18, 0, Math.PI * 2); ctx.fill();
    }
  });

  var grassTop = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#22c55e'; ctx.fillRect(0, 0, s, s);
    for (var i = 0; i < 150; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#16a34a';
      ctx.fillRect(Math.random() * s, Math.random() * s, 14, 24);
    }
    var fCols = ['#fef08a', '#f472b6', '#ffffff', '#38bdf8'];
    for (var f = 0; f < 20; f++) {
      ctx.fillStyle = fCols[f % fCols.length];
      ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 9, 0, Math.PI * 2); ctx.fill();
    }
  });

  var koopaShell = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#16a34a'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 14;
    for (var y = 0; y <= s; y += 128) {
      for (var x = 0; x <= s; x += 128) {
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var a = (k / 6) * Math.PI * 2;
          var px = x + Math.cos(a) * 56, py = y + Math.sin(a) * 56;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
  });

  var denim = makeCanvasTex(256, function (ctx, s) {
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(147,197,253,0.22)'; ctx.lineWidth = 2;
    for (var i = -s; i < s * 2; i += 8) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke();
    }
  });

  var marioEye = makeCanvasTex(256, function (ctx, s) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#2563eb'; ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.52, s * 0.34, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.52, s * 0.2, s * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s * 0.38, s * 0.36, s * 0.1, 0, Math.PI * 2); ctx.fill();
  });

  var capEmblem = makeCanvasTex(256, function (ctx, s) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.font = 'bold 165px Fredoka, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M', s / 2, s / 2 + 12);
  });

  var mushroomCap = makeCanvasTex(512, function (ctx, s) {
    ctx.fillStyle = '#ef4444'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#ffffff';
    [[100, 120, 62], [320, 100, 68], [210, 290, 74], [430, 310, 58], [80, 390, 52]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2); ctx.fill();
    });
  });

  var checkerFlag = makeCanvasTex(256, function (ctx, s) {
    var step = 32;
    for (var y = 0; y < s; y += step) {
      for (var x = 0; x < s; x += step) {
        ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? '#ffffff' : '#0f172a';
        ctx.fillRect(x, y, step, step);
      }
    }
  });

  return {
    qBlock: qBlock, usedBlock: usedBlock, brick: brick, brickBump: brickBump,
    dirt: dirt, grassTop: grassTop, koopaShell: koopaShell, denim: denim,
    marioEye: marioEye, capEmblem: capEmblem, mushroomCap: mushroomCap, checkerFlag: checkerFlag
  };
})();

function updateSkyGradient(topHex, botHex) {
  var c = document.createElement('canvas');
  c.width = 32; c.height = 256;
  var ctx = c.getContext('2d');
  var g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex); g.addColorStop(0.65, botHex); g.addColorStop(1, botHex);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
  if (skyMat.map) skyMat.map.dispose();
  skyMat.map = new THREE.CanvasTexture(c);
  skyMat.needsUpdate = true;
}
