'use strict';

// =========================================================================
// 18. ACTUALIZACIÓN PRINCIPAL (UPDATE)
// =========================================================================
function update(dt) {
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) bannerEl.classList.remove('show'); }

  for (var pi = particles.length - 1; pi >= 0; pi--) {
    var p = particles[pi]; p.life -= dt; p.vy -= 14 * dt;
    p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
    if (p.life <= 0) { worldGroup.remove(p.mesh); particles.splice(pi, 1); }
  }

  if (state.mode !== 'play') return;
  if (state.deathAnim) { updateDeathAnim(dt); return; }
  if (state.activePipe) { updatePipeAnim(dt); return; }
  if (state.goalAnim) { updateGoalCinematic(dt); return; }

  for (var m = 0; m < movingPlats.length; m++) {
    var mp = movingPlats[m]; mp.t += dt * mp.speed;
    var oldX = mp.x, oldY = mp.y;
    if (mp.axis === 'x') mp.x = mp.baseX + Math.sin(mp.t) * mp.range;
    else mp.y = mp.baseY + Math.sin(mp.t) * mp.range;
    mp.dx = mp.x - oldX; mp.dy = mp.y - oldY; mp.mesh.position.set(mp.x, mp.y, 0);
  }

  if (state.wonderTimer > 0) {
    state.wonderTimer -= dt;
    wonderLight.intensity = 1.6;
    wonderLight.color.setHSL((performance.now() * 0.0005) % 1, 0.9, 0.6);
    wonderLight.position.set(player.x, player.y + 3, 4);
    if (state.inBonus) {
      state.wonderRainTimer -= dt;
      if (state.wonderRainTimer <= 0) { state.wonderRainTimer = 0.55; addCoin(player.x + (Math.random() - 0.5) * 10, 9.2, true); }
    }
  } else wonderLight.intensity = 0;

  var maxSpd = state.power === 'elephant' ? 6.4 : 7.4;
  var accel = player.grounded ? 34 : 20;
  if (input.left) { player.vx = Math.max(-maxSpd, player.vx - accel * dt); player.facing = -1; }
  else if (input.right) { player.vx = Math.min(maxSpd, player.vx + accel * dt); player.facing = 1; }
  else { player.vx *= Math.pow(0.001, dt); if (Math.abs(player.vx) < 0.08) player.vx = 0; }

  if (player.grounded) player.coyote = 0.12; else player.coyote -= dt;
  if (input.jumpPressed) { player.jumpBuf = 0.14; input.jumpPressed = false; } else player.jumpBuf -= dt;

  var grav = state.wonderTimer > 0 ? 18 : 28;
  if (player.jumpBuf > 0 && player.coyote > 0) {
    player.vy = state.wonderTimer > 0 ? 12.2 : 12.8;
    player.grounded = false; player.coyote = 0; player.jumpBuf = 0; AudioFX.jump();
  }
  if (!input.jump && player.vy > 4.5) player.vy -= grav * 0.9 * dt;
  player.vy = Math.max(-22, player.vy - grav * dt);

  // Poder Elefante (trompazo contra bloques, enemigos y JEFE)
  if (input.powerPressed) {
    input.powerPressed = false;
    if (state.power === 'elephant' && player.trunkTimer <= 0) {
      player.trunkTimer = 0.28; AudioFX.trunk();
      var hitX = player.x + player.facing * 1.25, hitY = player.y + 1.0;
      spawnParticles(hitX, hitY, 0, 0xffffff, 6);
      for (var bi = 0; bi < blocks.length; bi++) {
        var bk = blocks[bi]; if (!bk.broken && aabb(hitX, hitY, 1.3, 1.4, bk.x, bk.y, bk.w, bk.h)) hitBlock(bk);
      }
      for (var ei = 0; ei < enemies.length; ei++) {
        var en = enemies[ei];
        if (en.state !== 'dead' && aabb(hitX, hitY, 1.5, 1.5, en.x, en.y + en.h * 0.5, en.w, en.h)) {
          en.state = 'dead'; en.deadTimer = 0.5; en.mesh.scale.y = 0.2;
          AudioFX.stomp(); state.score += 200; spawnPopup(en.x, en.y + 1, '+200', '#38bdf8'); updateHUD();
        }
      }
      if (boss && !boss.defeated && aabb(hitX, hitY, 1.8, 1.8, boss.x, boss.y + boss.h * 0.5, boss.w, boss.h)) {
        damageBoss(2, 'trunk');
      }
    }
  }

  movePlayerWithSubsteps(dt);
  if (player.invuln > 0) player.invuln -= dt;
  if (player.y < -8) { hurtPlayer(true); return; }

  for (var bIdx = 0; bIdx < blocks.length; bIdx++) {
    var bl = blocks[bIdx];
    if (bl.bumpY > 0) { bl.bumpY = Math.max(0, bl.bumpY - dt * 2.2); bl.mesh.position.y = bl.y + bl.bumpY; }
  }

  // Tuberías Warp
  var nearPipe = null;
  for (var pIdx = 0; pIdx < pipes.length; pIdx++) {
    var pp = pipes[pIdx];
    if (pp.arrow) pp.arrow.position.y = pp.h + 1.05 + Math.sin(performance.now() * 0.006) * 0.18;
    var onTop = player.grounded && Math.abs(player.x - pp.x) < 0.85 && Math.abs(player.y - pp.topY) < 0.35;
    var closeExit = pp.isExit && Math.abs(player.x - pp.x) < 1.55 && player.y < pp.topY + 0.6;
    if ((pp.isWarp && onTop) || (pp.isExit && (onTop || closeExit))) nearPipe = pp;
  }
  if (nearPipe) btnPipe.textContent = nearPipe.isExit ? '🚪 SALIR TUBERÍA' : '⬇ ENTRAR';
  btnPipe.classList.toggle('show', !!nearPipe);
  if (nearPipe && input.down) { AudioFX.pipe(); state.activePipe = { pipe: nearPipe, phase: 'entering', timer: 0, popped: false }; return; }

  // Monedas
  for (var ci = 0; ci < coins.length; ci++) {
    var co = coins[ci]; if (co.collected) continue;
    co.mesh.rotation.z += dt * 3.5;
    if (state.inBonus && state.wonderTimer > 0 && co.giant && co.y > 0.6) { co.y -= 3.2 * dt; co.mesh.position.y = co.y; }
    if (aabb(player.x, player.y + player.h * 0.5, player.w + 0.2, player.h + 0.2, co.x, co.y, co.r * 2, co.r * 2)) {
      co.collected = true; worldGroup.remove(co.mesh); AudioFX.coin();
      var val = co.giant ? 3 : 1; state.coins += val; state.score += val * 100;
      spawnPopup(co.x, co.y + 0.6, co.giant ? '+3 🪙' : '+1', '#fef08a'); updateHUD();
    }
  }

  // Flores Maravilla
  for (var wi = 0; wi < wonderFlowers.length; wi++) {
    var wf = wonderFlowers[wi]; if (wf.collected) continue;
    wf.mesh.rotation.y += dt * 1.8; wf.mesh.position.y = wf.y + Math.sin(performance.now() * 0.004) * 0.18;
    if (aabb(player.x, player.y + player.h * 0.5, player.w + 0.3, player.h + 0.3, wf.x, wf.y, 0.9, 0.9)) {
      wf.collected = true; worldGroup.remove(wf.mesh); collectWonderFlower(wf.slotIdx, wf.x, wf.y, true);
    }
  }

  // Power-Ups
  for (var ui = 0; ui < powerups.length; ui++) {
    var pu = powerups[ui]; if (pu.collected) continue;
    pu.vy -= 22 * dt; pu.x += pu.vx * dt; pu.y += pu.vy * dt;
    for (var si = 0; si < solids.length; si++) {
      var sl = solids[si]; if (sl.broken) continue;
      if (aabb(pu.x, pu.y, pu.w, pu.h, sl.x, sl.y, sl.w, sl.h)) {
        if (pu.vy <= 0 && pu.y > sl.y) { pu.y = sl.y + sl.h * 0.5 + pu.h * 0.5; pu.vy = 0; } else pu.vx = -pu.vx;
      }
    }
    pu.mesh.position.set(pu.x, pu.y, 0); pu.mesh.rotation.y += dt * 2.5;
    if (aabb(player.x, player.y + player.h * 0.5, player.w, player.h, pu.x, pu.y, pu.w, pu.h)) {
      pu.collected = true; worldGroup.remove(pu.mesh); AudioFX.powerUp();
      if (pu.kind === 'elephant') { setPower('elephant'); showBanner('🐘 ¡ELEFANTE MARIO!'); }
      else if (state.power === 'small') { setPower('big'); showBanner('🍄 ¡SUPER MARIO!'); }
      state.score += 300; updateHUD();
    }
  }

  // Proyectiles de Jefes
  for (var prI = projectiles.length - 1; prI >= 0; prI--) {
    var pr = projectiles[prI]; pr.life -= dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    pr.mesh.position.set(pr.x, pr.y, 0);
    if (aabb(player.x, player.y + player.h * 0.5, player.w, player.h, pr.x, pr.y, pr.r * 2, pr.r * 2)) {
      worldGroup.remove(pr.mesh); projectiles.splice(prI, 1); hurtPlayer(false); continue;
    }
    if (pr.life <= 0 || pr.y < -3) { worldGroup.remove(pr.mesh); projectiles.splice(prI, 1); }
  }

  // Jefe Final
  if (boss) updateBoss(dt);

  // Enemigos
  for (var eIdx = 0; eIdx < enemies.length; eIdx++) {
    var e = enemies[eIdx];
    if (e.state === 'dead') { e.deadTimer -= dt; if (e.deadTimer <= 0) worldGroup.remove(e.mesh); continue; }
    e.vy = Math.max(-18, e.vy - 24 * dt);
    var eSteps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx * dt), Math.abs(e.vy * dt)) / 0.14));
    var edx = (e.vx * dt) / eSteps, edy = (e.vy * dt) / eSteps;
    var eGrounded = false, eGroundSolid = null;

    for (var es = 0; es < eSteps; es++) {
      e.x += edx;
      for (var s1 = 0; s1 < solids.length; s1++) {
        var sol1 = solids[s1]; if (sol1.broken) continue;
        if (aabb(e.x, e.y + e.h * 0.5, e.w, e.h - 0.14, sol1.x, sol1.y, sol1.w, sol1.h)) {
          if (edx > 0) e.x = sol1.x - (sol1.w + e.w) * 0.5 - 0.002;
          else if (edx < 0) e.x = sol1.x + (sol1.w + e.w) * 0.5 + 0.002;
          e.vx = -e.vx; edx = -edx;
        }
      }
      e.y += edy;
      for (var s2 = 0; s2 < solids.length; s2++) {
        var sol2 = solids[s2]; if (sol2.broken) continue;
        if (aabb(e.x, e.y + e.h * 0.5, e.w - 0.1, e.h, sol2.x, sol2.y, sol2.w, sol2.h)) {
          if (edy <= 0) { e.y = sol2.y + sol2.h * 0.5; e.vy = 0; eGrounded = true; eGroundSolid = sol2; }
        }
      }
    }

    if (eGrounded && e.kind === 'hopKoopa' && e.state === 'walk') {
      e.hopTimer -= dt;
      if (e.hopTimer <= 0) { e.vy = 8.5; e.hopTimer = 1.4; }
    }
    if (eGrounded && eGroundSolid && e.state === 'walk') {
      var leftEdge = eGroundSolid.x - eGroundSolid.w * 0.5 + 0.35;
      var rightEdge = eGroundSolid.x + eGroundSolid.w * 0.5 - 0.35;
      if ((e.vx < 0 && e.x < leftEdge) || (e.vx > 0 && e.x > rightEdge)) e.vx = -e.vx;
    }

    e.mesh.position.set(e.x, e.y, 0);
    if (e.state === 'kick') e.mesh.rotation.y += dt * 16;
    else e.mesh.rotation.y = e.vx > 0 ? 0 : Math.PI;

    if (e.state === 'kick') {
      for (var o = 0; o < enemies.length; o++) {
        var oe = enemies[o];
        if (o !== eIdx && oe.state !== 'dead' && aabb(e.x, e.y + 0.4, e.w, e.h, oe.x, oe.y + 0.4, oe.w, oe.h)) {
          oe.state = 'dead'; oe.deadTimer = 0.4; oe.mesh.scale.y = 0.2; AudioFX.stomp(); state.score += 200; updateHUD();
        }
      }
    }

    if (aabb(player.x, player.y + player.h * 0.5, player.w, player.h, e.x, e.y + e.h * 0.5, e.w, e.h)) {
      if (player.vy < -1.0 && player.y > e.y + 0.35) {
        player.vy = 9.5; AudioFX.stomp();
        if (e.kind === 'goomba' || e.kind === 'giantGoomba') {
          e.state = 'dead'; e.deadTimer = 0.35; e.mesh.scale.y = 0.2;
          state.score += 100; spawnPopup(e.x, e.y + 1, '+100', '#4ade80'); updateHUD();
        } else if (e.state === 'walk') {
          e.state = 'shell'; e.vx = 0; if (e.mesh.userData.head) e.mesh.userData.head.visible = false;
          spawnPopup(e.x, e.y + 1, '¡CAPARAZÓN!', '#4ade80');
        } else { e.state = 'kick'; e.vx = player.x < e.x ? 9.5 : -9.5; }
      } else if (e.state === 'shell') {
        e.state = 'kick'; e.vx = player.x < e.x ? 9.5 : -9.5; AudioFX.stomp();
      } else hurtPlayer(false);
    }
  }

  // Banderín de Meta -> Cinemática en 5 fases
  if (flagpole && !flagpole.touched && player.x >= flagpole.x - 0.85 && player.x <= flagpole.x + 1.2 && player.y < flagpole.y + flagpole.h + 1.5) {
    flagpole.touched = true; AudioFX.flagpole(); state.score += 1000; state.wonderTimer = 0;
    showBanner('🚩 ¡META ALCANZADA!');
    state.goalAnim = { phase: 'slide', timer: 0, startY: Math.max(goalHouse.y, player.y), flowerMesh: null, flowerGiven: false };
    updateHUD(); return;
  }

  animateCharacter(dt, Math.abs(player.vx) / maxSpd, player.grounded);

  // Cámara suave
  var targetCamX = boss ? 11.0 : (state.inBonus ? Math.max(4.5, Math.min(23.5, player.x + 1.2)) : Math.max(2, player.x + 2.2));
  var targetCamY = boss ? 4.6 : (state.inBonus ? 4.8 : Math.max(3.6, player.y + 2.4));
  var targetCamZ = boss ? 16.5 : 13.5;
  camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 5.5);
  camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 4.5);
  camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 4);
  if (state.shakeTimer > 0) {
    state.shakeTimer -= dt;
    camera.position.x += (Math.random() - 0.5) * 0.4;
    camera.position.y += (Math.random() - 0.5) * 0.4;
  }
  camera.lookAt(camera.position.x, camera.position.y - 1.1, 0);
  skyDome.position.copy(camera.position);
  dirLight.position.set(camera.position.x + 12, 24, 18);
  dirLight.target.position.set(camera.position.x, 0, 0);
}

// =========================================================================
// 19. BUCLE PRINCIPAL Y ARRANQUE PROTEGIDO
// =========================================================================
window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (state.mode === 'map') resizeMapCanvas();
});

var lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  try {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (state.mode === 'map') drawWorldMap(now * 0.001);
    else { update(dt); renderer.render(scene, camera); }
  } catch (err) { console.error('Loop error:', err); }
}

window.onload = function () {
  try {
    loadLevel(0, 0, false);
    animateCharacter(0.016, 0, true);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  } catch (e) { console.error('Init error:', e); }
};
