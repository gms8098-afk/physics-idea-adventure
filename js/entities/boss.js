/**
 * 주기율표 화학 원소 보스 엔진 — 10종 전원 고유 패턴 · 그로기(Stagger) · 2페이즈 각성 · 핑크 패리 · 위험 구역/네온 레이저
 * 1 H / 2 He / 3 Li / 4 Be / 5 B / 6 C / 7 N / 8 O / 9 F / 10 Ne
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Boss = (function () {
  var current = null;
  var projectiles = [];
  var hazards = [];
  var lasers = [];

  function spawn(bossData, world) {
    var diffScale = (AjunGame.Save && AjunGame.Save.getEnemyScaleMult) ? AjunGame.Save.getEnemyScaleMult() : 1.0;
    var maxHp = Math.round(bossData.hp * 0.85 * diffScale);
    current = {
      id: bossData.id,
      data: bossData,
      isBoss: true,
      x: world.width - 310,
      y: world.groundY - bossData.height,
      w: bossData.width,
      h: bossData.height,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: maxHp,
      maxHp: maxHp,
      stagger: 0,
      maxStagger: Math.max(80, Math.round(maxHp * 0.38)),
      staggerTimer: 0,
      damage: Math.max(8, Math.round(bossData.damage * 0.78 * diffScale)),
      phase: 1,
      phaseTransitionTimer: 0,
      state: 'idle', // idle | telegraph | attack | recover | stagger
      stateTimer: 1.0,
      patternIdx: 0,
      activePattern: 'charge',
      subTimer: 0,
      shieldActive: false,
      shieldTimer: 0,
      diamondArmor: false,
      vortexActive: false,
      hitFlash: 0,
      slowTimer: 0,
      grounded: true,
      dead: false
    };
    projectiles = [];
    hazards = [];
    lasers = [];
    return current;
  }

  function clear() {
    current = null;
    projectiles = [];
    hazards = [];
    lasers = [];
  }

  function getPatternsForAtomic(atomic) {
    switch (atomic) {
      case 1: return ['h_bubbles', 'h_ignite_dash', 'h_hop_slam'];
      case 2: return ['he_float_drop', 'he_sine_wave', 'he_sky_bounce'];
      case 3: return ['li_crimson_dash', 'li_battery_slam', 'li_spark_fan'];
      case 4: return ['be_crystal_pillars', 'be_gem_barrage', 'be_guardian_charge'];
      case 5: return ['b_hex_shield', 'b_prism_burst', 'b_golem_slam'];
      case 6: return ['c_graphite_barrage', 'c_diamond_rain', 'c_diamond_charge'];
      case 7: return ['n_cryo_mist', 'n_frost_dash', 'n_icicle_fan'];
      case 8: return ['o_gale_vortex', 'o_fire_amp', 'o_cyclone_slam'];
      case 9: return ['f_acid_bounce', 'f_floor_arcs', 'f_reactive_zigzag'];
      case 10: return ['ne_neon_laser', 'ne_festival_fireworks', 'ne_neon_dash'];
      default: return ['h_ignite_dash', 'h_hop_slam', 'h_bubbles'];
    }
  }

  function addProj(opts) {
    projectiles.push({
      x: opts.x,
      y: opts.y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      baseY: opts.y,
      waveAmp: opts.waveAmp || 0,
      waveFreq: opts.waveFreq || 0,
      gravity: opts.gravity || 0,
      bounce: opts.bounce || 0,
      radius: opts.radius || 13,
      color: opts.parryable ? '#ff66c4' : (opts.color || '#ff6b6b'),
      parryable: Boolean(opts.parryable),
      parried: false,
      damage: opts.damage || (current ? current.damage : 12),
      life: opts.life || 3.2,
      age: 0
    });
  }

  function addHazard(opts) {
    hazards.push({
      kind: opts.kind || 'crystal_pillar', // crystal_pillar | cryo_mist | floor_arc | diamond_drop | ember_patch
      x: opts.x,
      y: opts.y,
      w: opts.w || 62,
      h: opts.h || 140,
      color: opts.color || '#0ca678',
      damage: opts.damage || (current ? current.damage : 12),
      telegraphTimer: opts.telegraphTimer != null ? opts.telegraphTimer : 0.65,
      activeTimer: opts.activeTimer != null ? opts.activeTimer : 0.9,
      hitPlayer: false
    });
  }

  function addLaser(opts) {
    lasers.push({
      x1: opts.x1,
      y1: opts.y1,
      x2: opts.x2,
      y2: opts.y2,
      width: opts.width || 30,
      color: opts.color || '#ff922b',
      telegraphTimer: opts.telegraphTimer != null ? opts.telegraphTimer : 1.0,
      activeTimer: opts.activeTimer != null ? opts.activeTimer : 0.65,
      damage: opts.damage || (current ? current.damage : 18),
      hitCooldown: 0
    });
  }

  function triggerStagger(player, camera) {
    if (!current || current.dead) return;
    current.stagger = 0;
    current.staggerTimer = 2.6;
    current.state = 'stagger';
    current.vx = 0;
    current.shieldActive = false;
    current.diamondArmor = false;
    current.vortexActive = false;
    lasers = [];
    if (AjunGame.Vfx) {
      AjunGame.Vfx.triggerSlowMo(0.35, 0.25);
      AjunGame.Vfx.spawnBurst(current.x + current.w / 2, current.y + current.h / 2, '#ffe066', 64, 10);
      AjunGame.Vfx.triggerFlash('#fff9db', 0.26, 0.2);
    }
    if (camera) {
      camera.addShake(9, 0.25);
      camera.addZoom(0.04, 0.25);
    }
    if (AjunGame.Sound) AjunGame.Sound.bossStagger();
    if (player && player.spawnPopup) {
      player.spawnPopup(current.x + current.w / 2, current.y - 34, '그로기!! 지금 공격!', '#ffe066', 1.35);
    }
  }

  function addStagger(amount, player, camera) {
    if (!current || current.dead || current.state === 'stagger') return;
    current.stagger = Math.min(current.maxStagger, current.stagger + (amount || 0));
    if (current.stagger >= current.maxStagger) {
      triggerStagger(player, camera);
    }
  }

  function firePattern(b, world, player) {
    var cx = b.x + b.w / 2;
    var cy = b.y + b.h / 2;
    var p2 = b.phase === 2;
    var pSpeed = (b.data.speed || 175) * (p2 ? 1.18 : 1.0);
    var col = b.data.primaryColor || '#ff6b6b';
    var acc = b.data.accentColor || '#ffe066';
    var pcx = player.x + player.w / 2;
    var baseAng = b.facing > 0 ? 0 : Math.PI;

    switch (b.activePattern) {
      // 1. 수소 (H)
      case 'h_bubbles':
        b.stateTimer = 0.7;
        for (var hi = 0; hi < (p2 ? 5 : 3); hi++) {
          addProj({ x: cx + b.facing * 30, y: cy, vx: b.facing * (210 + hi * 35), vy: -120 - (hi % 2) * 55, gravity: 110, bounce: 0.68, radius: 14, color: hi === 1 ? '#ff66c4' : col, parryable: hi === 1, life: 3.4 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'h_ignite_dash':
        b.stateTimer = 0.62;
        b.subTimer = 0.16;
        b.vx = b.facing * pSpeed * 2.4;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'h_hop_slam':
        b.stateTimer = 1.0;
        b.vx = b.facing * pSpeed * 1.15;
        b.vy = -700;
        b.grounded = false;
        break;

      // 2. 헬륨 (He)
      case 'he_float_drop':
        b.stateTimer = 1.05;
        b.subTimer = 0.25;
        b.vy = -620;
        b.vx = b.facing * 120;
        b.grounded = false;
        break;
      case 'he_sine_wave':
        b.stateTimer = 0.75;
        for (var hei = 0; hei < (p2 ? 4 : 3); hei++) {
          addProj({ x: cx + b.facing * 26, y: cy - 10 + (hei - 1) * 28, vx: b.facing * (250 + hei * 22), vy: 0, waveAmp: 46, waveFreq: 6, radius: 14, color: hei === 1 ? '#ff66c4' : col, parryable: hei === 1, life: 3.6 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'he_sky_bounce':
        b.stateTimer = 1.15;
        b.vx = b.facing * pSpeed * 1.25;
        b.vy = -740;
        b.grounded = false;
        break;

      // 3. 리튬 (Li)
      case 'li_crimson_dash':
        b.stateTimer = 0.6;
        b.vx = b.facing * pSpeed * 2.65;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'li_battery_slam':
        b.stateTimer = 0.98;
        b.vx = b.facing * pSpeed * 1.0;
        b.vy = -720;
        b.grounded = false;
        break;
      case 'li_spark_fan':
        b.stateTimer = 0.6;
        var lCnt = p2 ? 5 : 3;
        for (var li = 0; li < lCnt; li++) {
          var la = baseAng + (li - (lCnt - 1) / 2) * 0.28;
          addProj({ x: cx, y: cy, vx: Math.cos(la) * 320, vy: Math.sin(la) * 320, radius: 13, color: li === Math.floor(lCnt / 2) ? '#ff66c4' : col, parryable: li === Math.floor(lCnt / 2), life: 2.8 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;

      // 4. 베릴륨 (Be)
      case 'be_crystal_pillars':
        b.stateTimer = 1.05;
        for (var bi = -1; bi <= (p2 ? 1 : 0); bi++) {
          var px = Math.max(90, Math.min(world.width - 90, pcx + bi * 145));
          addHazard({ kind: 'crystal_pillar', x: px - 30, y: world.groundY - 175, w: 60, h: 175, color: '#0ca678', telegraphTimer: 0.68, activeTimer: 0.72 });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'be_gem_barrage':
        b.stateTimer = 0.7;
        for (var bg = 0; bg < (p2 ? 5 : 3); bg++) {
          var bga = baseAng + (bg - (p2 ? 2 : 1)) * 0.24;
          addProj({ x: cx, y: cy, vx: Math.cos(bga) * 290, vy: Math.sin(bga) * 290, radius: 13, color: bg === 0 ? '#ff66c4' : '#20c997', parryable: bg === 0, life: 3.0 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'be_guardian_charge':
        b.stateTimer = 0.68;
        b.vx = b.facing * pSpeed * 2.2;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 5. 붕소 (B)
      case 'b_hex_shield':
        b.stateTimer = 2.6;
        b.shieldActive = true;
        b.shieldTimer = 3.0;
        if (player && player.spawnPopup) player.spawnPopup(cx, b.y - 24, '유리 방패! 포고·뒤치기!', '#99e9f2', 1.1);
        break;
      case 'b_prism_burst':
        b.stateTimer = 0.7;
        for (var bp = 0; bp < (p2 ? 4 : 3); bp++) {
          var bpa = baseAng + (bp - 1) * 0.32;
          addProj({ x: cx, y: cy, vx: Math.cos(bpa) * 300, vy: Math.sin(bpa) * 300, bounce: 0.72, radius: 14, color: bp === 1 ? '#ff66c4' : '#3bc9db', parryable: bp === 1, life: 3.6 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'b_golem_slam':
        b.stateTimer = 0.96;
        b.vx = b.facing * pSpeed * 1.1;
        b.vy = -680;
        b.grounded = false;
        break;

      // 6. 탄소 (C)
      case 'c_graphite_barrage':
        b.stateTimer = 0.68;
        for (var ci = 0; ci < (p2 ? 5 : 4); ci++) {
          addProj({ x: cx, y: cy - 10, vx: b.facing * (210 + ci * 42), vy: -190 - ci * 28, gravity: 520, radius: 12, color: ci === 2 ? '#ff66c4' : '#495057', parryable: ci === 2, life: 3.0 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'c_diamond_rain':
        b.stateTimer = 1.2;
        var dropCols = p2 ? 5 : 3;
        for (var dr = 0; dr < dropCols; dr++) {
          var dx = 180 + ((world.width - 360) / Math.max(1, dropCols - 1)) * dr + (Math.random() - 0.5) * 60;
          addHazard({ kind: 'diamond_drop', x: dx - 28, y: world.groundY - 420, w: 56, h: 420, color: '#74c0fc', telegraphTimer: 0.78, activeTimer: 0.45 });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'c_diamond_charge':
        b.stateTimer = 0.7;
        b.diamondArmor = true;
        b.vx = b.facing * pSpeed * 2.4;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 7. 질소 (N)
      case 'n_cryo_mist':
        b.stateTimer = 1.05;
        addHazard({ kind: 'cryo_mist', x: Math.max(80, Math.min(world.width - 280, pcx - 100)), y: world.groundY - 48, w: 200, h: 48, color: '#a5d8ff', telegraphTimer: 0.55, activeTimer: 2.2 });
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'n_frost_dash':
        b.stateTimer = 0.72;
        b.subTimer = 0.18;
        b.vx = b.facing * pSpeed * 2.5;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'n_icicle_fan':
        b.stateTimer = 0.65;
        var nCnt = p2 ? 5 : 4;
        for (var ni = 0; ni < nCnt; ni++) {
          var na = baseAng + (ni - (nCnt - 1) / 2) * 0.22;
          addProj({ x: cx, y: cy, vx: Math.cos(na) * 340, vy: Math.sin(na) * 340, radius: 12, color: ni === Math.floor(nCnt / 2) ? '#ff66c4' : '#339af0', parryable: ni === Math.floor(nCnt / 2), life: 2.8 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;

      // 8. 산소 (O)
      case 'o_gale_vortex':
        b.stateTimer = 1.65;
        b.vortexActive = true;
        b.subTimer = 0.35;
        if (player && player.spawnPopup) player.spawnPopup(cx, b.y - 24, '바람 회오리! 핑크 구체 패리!', '#74c0fc', 1.1);
        break;
      case 'o_fire_amp':
        b.stateTimer = 0.8;
        for (var oi = 0; oi < (p2 ? 3 : 2); oi++) {
          addProj({ x: cx + b.facing * 24, y: cy - 10 + (oi - 0.5) * 44, vx: b.facing * 235, vy: 0, radius: 22, color: oi === 0 ? '#ff66c4' : '#ff922b', parryable: oi === 0, life: 3.4 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'o_cyclone_slam':
        b.stateTimer = 1.0;
        b.vx = b.facing * pSpeed * 1.2;
        b.vy = -720;
        b.grounded = false;
        break;

      // 9. 플루오린 (F)
      case 'f_acid_bounce':
        b.stateTimer = 0.72;
        for (var fi = 0; fi < (p2 ? 4 : 3); fi++) {
          addProj({ x: cx + b.facing * 24, y: cy, vx: b.facing * (210 + fi * 55), vy: -260 - fi * 35, gravity: 780, bounce: 0.78, radius: 14, color: fi === 1 ? '#ff66c4' : '#94d82d', parryable: fi === 1, life: 3.8 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'f_floor_arcs':
        b.stateTimer = 1.1;
        for (var fa = 0; fa < 3; fa++) {
          var ax = Math.max(90, Math.min(world.width - 170, pcx + (fa - 1) * 160));
          addHazard({ kind: 'floor_arc', x: ax, y: world.groundY - 36, w: 96, h: 36, color: '#94d82d', telegraphTimer: 0.52 + fa * 0.16, activeTimer: 0.65 });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'f_reactive_zigzag':
        b.stateTimer = 0.9;
        b.subTimer = 0.38;
        b.vx = b.facing * pSpeed * 2.55;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 10. 네온 (Ne)
      case 'ne_neon_laser':
        b.stateTimer = 1.8;
        var ly = cy + (Math.random() < 0.45 ? 18 : -16);
        addLaser({
          x1: cx,
          y1: ly,
          x2: b.facing > 0 ? world.width : 0,
          y2: p2 ? Math.max(120, Math.min(world.groundY - 40, player.y + player.h / 2)) : ly,
          width: 34,
          color: '#ff922b',
          telegraphTimer: 1.0,
          activeTimer: 0.68
        });
        if (player && player.spawnPopup) player.spawnPopup(cx, b.y - 26, '네온 레이저 예고!', '#ffdeeb', 1.18);
        if (AjunGame.Sound) AjunGame.Sound.bossIntro();
        break;
      case 'ne_festival_fireworks':
        b.stateTimer = 0.95;
        for (var ne = 0; ne < (p2 ? 6 : 4); ne++) {
          var ang = -Math.PI + (ne / Math.max(1, (p2 ? 5 : 3))) * Math.PI;
          addProj({ x: cx, y: Math.max(120, b.y - 160), vx: Math.cos(ang) * 240, vy: Math.sin(ang) * 190 - 40, gravity: 320, radius: 13, color: ne % 2 === 1 ? '#ff66c4' : acc, parryable: ne === 1, life: 3.4 });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'ne_neon_dash':
      default:
        b.stateTimer = 0.65;
        b.vx = b.facing * pSpeed * 2.55;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
    }
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function update(dt, world, player, camera, onDefeat) {
    if (!current || current.dead) {
      projectiles = [];
      hazards = [];
      lasers = [];
      return;
    }
    var b = current;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
    var slowMult = b.slowTimer > 0 ? 0.25 : 1.0;

    if (b.phaseTransitionTimer > 0) {
      b.phaseTransitionTimer = Math.max(0, b.phaseTransitionTimer - dt);
      b.vx *= 0.85;
      return;
    }

    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      b.phaseTransitionTimer = 0.65;
      b.shieldActive = false;
      b.diamondArmor = false;
      b.vortexActive = false;
      hazards = [];
      lasers = [];
      player.spawnPopup(b.x + b.w / 2, b.y - 28, '2페이즈 각성!!', '#ffe066', 1.38);
      if (AjunGame.Vfx) {
        AjunGame.Vfx.triggerFlash('#ffe066', 0.26, 0.24);
        AjunGame.Vfx.triggerSpeedlines('#ff6b6b', 0.35);
      }
      if (camera) {
        camera.addShake(9, 0.24);
        camera.addZoom(0.045, 0.25);
      }
      if (AjunGame.Sound) {
        AjunGame.Sound.bossRoar();
        AjunGame.Sound.setMusicMode('boss_p2');
      }
      return;
    }

    var dx = (player.x + player.w / 2) - (b.x + b.w / 2);
    if (b.state === 'idle' || b.state === 'recover') {
      b.facing = dx >= 0 ? 1 : -1;
    }

    if (b.shieldTimer > 0) {
      b.shieldTimer = Math.max(0, b.shieldTimer - dt);
      if (b.shieldTimer === 0) b.shieldActive = false;
    }

    // 그로기(Stagger) 상태
    if (b.state === 'stagger') {
      b.staggerTimer -= dt;
      b.vx *= 0.84;
      if (b.staggerTimer <= 0) {
        b.state = 'recover';
        b.stateTimer = 0.5;
      }
    } else {
      b.stateTimer -= dt * slowMult;
      var atomic = b.data.atomicNumber || 1;
      var patterns = getPatternsForAtomic(atomic);

      if (b.state === 'idle' || b.state === 'recover') {
        b.vx *= 0.88;
        b.diamondArmor = false;
        b.vortexActive = false;
        if (b.stateTimer <= 0) {
          b.activePattern = patterns[b.patternIdx % patterns.length];
          b.patternIdx += 1;
          b.state = 'telegraph';
          b.stateTimer = b.phase === 2 ? 0.58 : 0.72;
        }
      } else if (b.state === 'telegraph') {
        b.vx *= 0.82;
        if (b.stateTimer <= 0) {
          b.state = 'attack';
          firePattern(b, world, player);
        }
      } else if (b.state === 'attack') {
        b.subTimer -= dt * slowMult;
        if (b.activePattern === 'h_ignite_dash' && b.subTimer <= 0) {
          b.subTimer = 0.18;
          addHazard({ kind: 'ember_patch', x: b.x + b.w / 2 - 22, y: world.groundY - 22, w: 44, h: 22, color: '#ff6b6b', telegraphTimer: 0.12, activeTimer: 1.4 });
        } else if (b.activePattern === 'he_float_drop' && b.subTimer <= 0 && !b.grounded) {
          b.subTimer = 0.34;
          addProj({ x: b.x + b.w / 2, y: b.y + b.h, vx: (Math.random() - 0.5) * 80, vy: 80, gravity: 240, bounce: 0.65, radius: 14, color: Math.random() < 0.4 ? '#ff66c4' : '#74c0fc', parryable: Math.random() < 0.4, life: 3.0 });
        } else if (b.activePattern === 'n_frost_dash' && b.subTimer <= 0) {
          b.subTimer = 0.22;
          addHazard({ kind: 'crystal_pillar', x: b.x + b.w / 2 - 18, y: world.groundY - 72, w: 36, h: 72, color: '#74c0fc', telegraphTimer: 0.25, activeTimer: 1.1 });
        } else if (b.activePattern === 'o_gale_vortex') {
          player.vx += (b.facing * 240) * dt;
          if (b.subTimer <= 0) {
            b.subTimer = 0.52;
            addProj({ x: b.x + b.w / 2 + b.facing * 20, y: b.y + b.h / 2, vx: b.facing * 255, vy: (Math.random() - 0.5) * 50, radius: 14, color: '#ff66c4', parryable: true, life: 3.0 });
          }
        } else if (b.activePattern === 'f_reactive_zigzag' && b.subTimer <= 0) {
          b.subTimer = 10;
          b.facing = dx >= 0 ? 1 : -1;
          b.vx = b.facing * (b.data.speed || 220) * 2.6;
        }

        if (b.stateTimer <= 0 && b.grounded) {
          b.state = 'recover';
          b.shieldActive = false;
          b.diamondArmor = false;
          b.vortexActive = false;
          b.stateTimer = b.phase === 2 ? 0.85 : 1.15;
        }
      }
    }

    var grav = 1850 * ((world.theme && world.theme.gravityMultiplier) || 1);
    if (!b.grounded || b.vy !== 0) b.vy += grav * dt;
    b.x += b.vx * dt * slowMult;
    b.y += b.vy * dt * slowMult;

    b.x = Math.max(40, Math.min(world.width - b.w - 40, b.x));
    if (b.y + b.h >= world.groundY) {
      var wasAir = !b.grounded && b.vy > 300;
      b.y = world.groundY - b.h;
      b.vy = 0;
      b.grounded = true;
      if (wasAir && (b.activePattern === 'h_hop_slam' || b.activePattern === 'he_sky_bounce' || b.activePattern === 'li_battery_slam' || b.activePattern === 'b_golem_slam' || b.activePattern === 'o_cyclone_slam')) {
        if (camera) camera.addShake(7.5, 0.16);
        if (AjunGame.Sound) AjunGame.Sound.bossSlam();
        addProj({ x: b.x + b.w / 2, y: world.groundY - 22, vx: -310, vy: 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.2 });
        addProj({ x: b.x + b.w / 2, y: world.groundY - 22, vx: 310, vy: 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.2 });
        if (b.activePattern === 'li_battery_slam') {
          addHazard({ kind: 'floor_arc', x: Math.max(60, b.x - 140), y: world.groundY - 34, w: 94, h: 34, color: '#ff8787', telegraphTimer: 0.35, activeTimer: 0.9 });
          addHazard({ kind: 'floor_arc', x: Math.min(world.width - 150, b.x + b.w + 46), y: world.groundY - 34, w: 94, h: 34, color: '#ff8787', telegraphTimer: 0.35, activeTimer: 0.9 });
        }
      }
    }

    // 접촉 피해 (그로기 중에는 접촉 피해 없음!)
    if (b.state !== 'stagger') {
      if (
        player.x + 10 < b.x + b.w - 10 &&
        player.x + player.w - 10 > b.x + 10 &&
        player.y + 10 < b.y + b.h - 10 &&
        player.y + player.h - 8 > b.y + 8
      ) {
        player.takeDamage(b.damage, b.x + b.w / 2, camera);
      }
    }

    // 보스 투사체
    projectiles = projectiles.filter(function (pr) {
      if (pr.parried) return false;
      pr.age += dt;
      pr.life -= dt;
      if (pr.gravity) pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      if (pr.waveAmp) pr.y = pr.baseY + Math.sin(pr.age * pr.waveFreq) * pr.waveAmp;
      else pr.y += pr.vy * dt;

      if (pr.bounce && pr.y > world.groundY - pr.radius) {
        pr.y = world.groundY - pr.radius;
        pr.vy = -Math.abs(pr.vy) * pr.bounce;
      }

      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      if (Math.hypot(pcx - pr.x, pcy - pr.y) < pr.radius + 18) {
        if (player.invulnTimer > 0) {
          player.tryPerfectDodge(pr.x, camera);
          return true;
        }
        player.takeDamage(pr.damage, pr.x, camera);
        return false;
      }
      return pr.life > 0 && pr.x > -60 && pr.x < world.width + 60 && pr.y < world.groundY + 40;
    });

    // 보스 바닥/낙하 위험 구역
    hazards = hazards.filter(function (hz) {
      if (hz.telegraphTimer > 0) {
        hz.telegraphTimer = Math.max(0, hz.telegraphTimer - dt);
        return true;
      }
      hz.activeTimer -= dt;
      if (!hz.hitPlayer && player.x + 10 < hz.x + hz.w - 6 && player.x + player.w - 10 > hz.x + 6 && player.y + 8 < hz.y + hz.h && player.y + player.h - 4 > hz.y) {
        if (player.invulnTimer > 0) {
          player.tryPerfectDodge(hz.x + hz.w / 2, camera);
        } else {
          hz.hitPlayer = true;
          player.takeDamage(Math.max(6, Math.round(hz.damage * 0.85)), hz.x + hz.w / 2, camera);
        }
      }
      return hz.activeTimer > 0;
    });

    // 네온 레이저 빔
    lasers = lasers.filter(function (ls) {
      if (ls.telegraphTimer > 0) {
        ls.telegraphTimer = Math.max(0, ls.telegraphTimer - dt);
        if (ls.telegraphTimer === 0 && AjunGame.Sound) AjunGame.Sound.chargeSlash();
        return true;
      }
      ls.activeTimer -= dt;
      if (ls.hitCooldown > 0) ls.hitCooldown = Math.max(0, ls.hitCooldown - dt);
      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      if (ls.hitCooldown <= 0 && distPointToSeg(pcx, pcy, ls.x1, ls.y1, ls.x2, ls.y2) < ls.width * 0.55 + 14) {
        if (player.invulnTimer > 0) {
          player.tryPerfectDodge(ls.x1, camera);
        } else {
          ls.hitCooldown = 0.45;
          player.takeDamage(ls.damage, ls.x1, camera);
        }
      }
      return ls.activeTimer > 0;
    });

    void onDefeat;
  }

  function damage(amount, knockDir, player, isCrit, label, onDefeat, attackDir, opts) {
    if (!current || current.dead) return;
    opts = opts || {};
    var finalDmg = amount;
    var popupLabel = label;
    var popupColor = isCrit ? '#ffe066' : '#fffdf4';

    // 붕소(B) 유리 방패: 정면 공격 35%, 포고/뒤치기/관통으로 격파 시 큰 그로기!
    if (current.shieldActive) {
      var fromFront = (knockDir || 1) === -current.facing;
      if (attackDir === 'down' || opts.armorPierce || !fromFront) {
        current.shieldActive = false;
        current.shieldTimer = 0;
        finalDmg = Math.round(amount * 1.35);
        popupLabel = '방패 격파! ' + finalDmg;
        popupColor = '#63e6be';
        addStagger(current.maxStagger * 0.55, player, null);
        if (AjunGame.Sound) AjunGame.Sound.crit();
      } else {
        finalDmg = Math.max(1, Math.round(amount * 0.35));
        popupLabel = '유리 반사 ' + finalDmg;
        popupColor = '#99e9f2';
      }
    } else if (current.diamondArmor && !opts.armorPierce) {
      finalDmg = Math.max(1, Math.round(amount * 0.4));
      popupLabel = '다이아 방어 ' + finalDmg;
      popupColor = '#a5d8ff';
    } else if (current.state === 'stagger') {
      finalDmg = Math.round(amount * 1.35);
      popupColor = '#ffe066';
    }

    current.hp = Math.max(0, current.hp - finalDmg);
    current.hitFlash = 0.14;
    current.vx += (knockDir || 1) * (current.state === 'stagger' ? 20 : 45);
    player.spawnPopup(
      current.x + current.w / 2,
      current.y - 16,
      popupLabel || (finalDmg + (isCrit ? ' 치명!' : '!')),
      popupColor,
      isCrit ? 1.28 : 1.05
    );

    if (current.hp > 0 && current.state !== 'stagger') {
      var stagGain = finalDmg * (opts.staggerMult || 1);
      addStagger(stagGain, player, null);
    }

    if (current.hp <= 0) {
      current.dead = true;
      projectiles = [];
      hazards = [];
      lasers = [];
      if (AjunGame.Vfx) {
        AjunGame.Vfx.triggerSlowMo(0.3, 0.35);
        AjunGame.Vfx.triggerFlash('#ffe066', 0.38, 0.3);
        AjunGame.Vfx.spawnBurst(current.x + current.w / 2, current.y + current.h / 2, '#ffe066', 90, 12);
      }
      if (AjunGame.Sound) AjunGame.Sound.bossDefeat();
      if (onDefeat) onDefeat(current);
    }
  }

  return {
    getCurrent: function () { return current; },
    getProjectiles: function () { return projectiles; },
    getHazards: function () { return hazards; },
    getLasers: function () { return lasers; },
    spawn: spawn,
    update: update,
    damage: damage,
    addStagger: addStagger,
    clear: clear
  };
})();
