/**
 * 몬스터 스폰 · 10종 고유 AI 행동 패턴 · 다층 지형/발판 스폰 · 2패스 X→Y 충돌(지형 관통 제로) · 벽 쿵 기절/점프 추적
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Monsters = (function () {
  var list = [];
  var projectiles = [];
  var waves = [];
  var nextId = 1;

  function getSurfaceYAt(solids, x, w, fallbackY) {
    if (AjunGame.ChamberBuilder && AjunGame.ChamberBuilder.getSurfaceYAt) {
      return AjunGame.ChamberBuilder.getSurfaceYAt(solids, x, w, fallbackY);
    }
    var topY = fallbackY;
    for (var i = 0; i < (solids || []).length; i++) {
      var s = solids[i];
      if (x + w > s.x + 2 && x < s.x + s.w - 2 && s.y < topY) topY = s.y;
    }
    return topY;
  }

  function pickSpecies(stageIndex, isNight, isElite, preferFlying) {
    var all = AjunGame.DATA.MONSTERS || [];
    var st = typeof stageIndex === 'number' ? stageIndex : 0;
    var pool = all.filter(function (m) {
      var nightAllowed = (m.minNightStage || 0) <= st;
      if (isElite && m.isRare && (!isNight || nightAllowed)) return true;
      if (isNight) return (m.timeOfDay === 'night' || m.timeOfDay === 'both') && nightAllowed;
      return m.timeOfDay === 'day' || m.timeOfDay === 'both';
    });
    if (!pool.length) {
      pool = all.filter(function (m) { return m.timeOfDay === 'both' || m.timeOfDay === 'day'; });
    }
    if (!pool.length) pool = all;
    if (preferFlying) {
      var flyers = pool.filter(function (m) { return m.behavior === 'swoop' || m.behavior === 'flutter'; });
      if (flyers.length) return flyers[Math.floor(Math.random() * flyers.length)];
    }
    if (!isElite) {
      var nonRare = pool.filter(function (m) { return !m.isRare; });
      if (nonRare.length) pool = nonRare;
    }
    if (st === 0 && !isNight) {
      var early = pool.filter(function (m) { return m.timeOfDay === 'day' || m.id === 'thorn_hedgehog'; });
      if (early.length) return early[Math.floor(Math.random() * early.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createMonsterInstance(data, world, sx, sy, scale, spawnDelay) {
    var flying = data.behavior === 'swoop' || data.behavior === 'flutter';
    var diffScale = (AjunGame.Save && AjunGame.Save.getEnemyScaleMult) ? AjunGame.Save.getEnemyScaleMult() : 1.0;
    return {
      id: 'mon_' + (nextId++),
      data: data,
      x: sx,
      y: sy,
      w: data.width,
      h: data.height,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: Math.max(10, Math.round(data.hp * scale * diffScale)),
      maxHp: Math.max(10, Math.round(data.hp * scale * diffScale)),
      damage: Math.max(4, Math.round(data.damage * (0.78 + world.stageIndex * 0.08) * diffScale)),
      flying: flying,
      grounded: !flying,
      standingPlatform: null,
      standingSurface: null,
      dropThroughTimer: 0,
      platformJumpCd: 0.4 + Math.random() * 0.6,
      hitWallSolid: null,
      spawnDelay: spawnDelay || 0,
      state: 'idle',
      aiTimer: 0.75 + Math.random() * 0.9,
      telegraphTimer: 0,
      telegraphMax: 0.56,
      telegraphKind: data.behavior,
      attackTimer: 0,
      subStep: 0,
      subTimer: 0,
      stunTimer: 0,
      guardTimer: 0,
      rollAngle: 0,
      tongueTimer: 0,
      tongueMaxLen: 170,
      tongueHitDone: false,
      diveStartX: sx,
      diveStartY: sy,
      diveTargetX: sx - 200,
      diveTargetY: world.groundY - 90,
      diveProgress: 0,
      shadowAlpha: 1,
      patternToggle: 0,
      hitFlash: 0,
      slowTimer: 0,
      animOffset: Math.random() * Math.PI * 2,
      dead: false
    };
  }

  function collectElevatedPerches(world) {
    var perches = [];
    var minX = Math.max(360, world.basecampEndX + 200);
    var maxX = world.width - 200;
    (world.platforms || []).forEach(function (p) {
      if (!p.moving && p.w >= 110 && p.x >= minX - 80 && p.x + p.w <= maxX + 80) {
        perches.push({ x: p.x, y: p.y, w: p.w, ref: p, isPlatform: true });
      }
    });
    (world.solids || []).forEach(function (s) {
      if (s.kind !== 'ground' && s.w >= 100 && s.x >= minX - 80 && s.x + s.w <= maxX + 80) {
        perches.push({ x: s.x, y: s.y, w: s.w, ref: s, isPlatform: false });
      }
    });
    // 셔플해서 매 웨이브마다 다양한 고지대 위치 활용
    for (var i = perches.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = perches[i];
      perches[i] = perches[j];
      perches[j] = tmp;
    }
    return perches;
  }

  function ensureNoSolidOverlap(m, world) {
    var solids = world.solids || [];
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (m.x < s.x + s.w && m.x + m.w > s.x && m.y < s.y + s.h && m.y + m.h > s.y) {
        m.y = Math.min(m.y, s.y - m.h);
      }
    }
  }

  function spawnWave(world, count, isNight, isElite) {
    var scale = 1 + world.stageIndex * 0.16 + (world.chamberIndex === 2 ? 0.15 : 0);
    var perches = collectElevatedPerches(world);
    var elevatedTarget = Math.min(perches.length, Math.max(1, Math.floor(count * 0.5)));
    var perchIdx = 0;
    var wantFlyer = (world.chamberIndex >= 1 || world.stageIndex >= 1 || isNight) && count >= 3;
    var spawnedFlyer = false;

    for (var i = 0; i < count; i++) {
      var makeFlyerNow = wantFlyer && !spawnedFlyer && (i === count - 1 || (i === 1 && isNight));
      var data = pickSpecies(world.stageIndex, isNight, isElite && i === 0, makeFlyerNow);
      var flying = data.behavior === 'swoop' || data.behavior === 'flutter';
      if (flying) spawnedFlyer = true;

      var sx, sy, inst;
      if (flying) {
        sx = 640 + Math.random() * Math.max(280, world.width - 1020);
        sy = Math.max(104, world.groundY - 255 - Math.random() * 80);
        inst = createMonsterInstance(data, world, sx, sy, scale, 0.45);
        ensureNoSolidOverlap(inst, world);
      } else if (perchIdx < elevatedTarget) {
        var perch = perches[perchIdx++];
        var margin = Math.max(8, (perch.w - data.width) * 0.25);
        sx = perch.x + margin + Math.random() * Math.max(0, perch.w - data.width - margin * 2);
        sx = Math.max(perch.x + 4, Math.min(perch.x + perch.w - data.width - 4, sx));
        sy = perch.y - data.height;
        inst = createMonsterInstance(data, world, sx, sy, scale, 0.45);
        inst.grounded = true;
        inst.standingSurface = perch.ref;
        if (perch.isPlatform) inst.standingPlatform = perch.ref;
        ensureNoSolidOverlap(inst, world);
      } else {
        sx = 560 + Math.random() * Math.max(300, world.width - 1040);
        var surfY = getSurfaceYAt(world.solids, sx, data.width, world.groundY);
        sy = surfY - data.height;
        inst = createMonsterInstance(data, world, sx, sy, scale, 0.45);
        inst.grounded = true;
        ensureNoSolidOverlap(inst, world);
      }
      list.push(inst);
    }
  }

  // QA 검증용: 특정 몬스터 ID 목록을 즉시(spawnDelay=0) 간격을 띄워 소환
  function spawnSpecificList(world, ids, xStart, spacing) {
    var all = AjunGame.DATA.MONSTERS || [];
    var scale = 1 + world.stageIndex * 0.1;
    ids.forEach(function (id, idx) {
      var data = all.find(function (m) { return m.id === id; });
      if (!data) return;
      var flying = data.behavior === 'swoop' || data.behavior === 'flutter';
      var sx = (xStart || 520) + idx * (spacing || 210);
      var sy = flying ? (world.groundY - 240) : (getSurfaceYAt(world.solids, sx, data.width, world.groundY) - data.height);
      var m = createMonsterInstance(data, world, sx, sy, scale, 0);
      m.aiTimer = 0.22 + idx * 0.12;
      ensureNoSolidOverlap(m, world);
      list.push(m);
    });
  }

  function spawnEnemyProjectile(opts) {
    projectiles.push({
      kind: opts.kind || 'leaf_blade',
      x: opts.x,
      y: opts.y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      gravity: opts.gravity || 0,
      radius: opts.radius || 12,
      damage: opts.damage || 8,
      color: opts.parryable ? '#ff66c4' : (opts.color || '#51cf66'),
      parryable: Boolean(opts.parryable),
      parried: false,
      life: opts.life || 2.4,
      maxLife: opts.life || 2.4,
      spin: 0
    });
  }

  function spawnCrystalWave(x, y, dir, damage) {
    waves.push({
      kind: 'crystal_wave',
      x: x,
      y: y,
      vx: dir * 270,
      w: 36,
      h: 34,
      damage: damage || 14,
      life: 1.25,
      maxLife: 1.25,
      hitPlayer: false
    });
  }

  function beginTelegraph(m, dur, kind) {
    m.state = 'telegraph';
    m.telegraphTimer = dur;
    m.telegraphMax = dur;
    m.telegraphKind = kind || m.data.behavior;
  }

  function hitsElevatedSolid(x, y, r, world) {
    var solids = world.solids || [];
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (s.kind === 'ground') continue;
      if (x + r > s.x && x - r < s.x + s.w && y + r > s.y && y - r < s.y + s.h) return true;
    }
    return false;
  }

  function updateProjectilesAndWaves(dt, world, player, camera) {
    projectiles = projectiles.filter(function (pr) {
      if (pr.parried) return false;
      pr.life -= dt;
      if (pr.life <= 0) return false;
      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.spin += dt * 11;

      if (pr.x < -60 || pr.x > world.width + 60 || pr.y > world.groundY + 20) return false;
      if (hitsElevatedSolid(pr.x, pr.y, Math.max(4, pr.radius * 0.65), world)) return false;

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
      return true;
    });

    waves = waves.filter(function (wv) {
      wv.life -= dt;
      if (wv.life <= 0) return false;
      wv.x += wv.vx * dt;
      if (wv.x < -40 || wv.x > world.width + 40) return false;
      if (hitsElevatedSolid(wv.x, wv.y - wv.h * 0.5, 10, world)) return false;

      if (!wv.hitPlayer) {
        var wx = wv.x - wv.w / 2;
        var wy = wv.y - wv.h;
        if (
          player.x + 8 < wx + wv.w &&
          player.x + player.w - 8 > wx &&
          player.y + 10 < wv.y &&
          player.y + player.h - 4 > wy
        ) {
          if (player.invulnTimer > 0) {
            player.tryPerfectDodge(wv.x, camera);
          } else {
            wv.hitPlayer = true;
            player.takeDamage(wv.damage, wv.x, camera);
          }
        }
      }
      return true;
    });
  }

  function resolveMonsterPhysics(m, dt, world, grav, player, camera) {
    var solids = world.solids || [];
    var platforms = world.platforms || [];
    var id = m.data.id;
    var minX = Math.max(40, world.basecampEndX + 20);
    var maxX = world.width - m.w - 40;
    var agile = id === 'forest_slime' || id === 'bouncy_frog' || id === 'leaf_fox' || id === 'shadow_wolf' || id === 'starlight_stag';

    m.hitWallSolid = null;

    // 움직이는 발판 위에 서 있는 몬스터 동반 이동
    if (m.grounded && m.standingPlatform && (m.standingPlatform.dx || m.standingPlatform.dy)) {
      m.x += m.standingPlatform.dx || 0;
      m.y += m.standingPlatform.dy || 0;
    }

    // 1패스: 가로(X) 이동 + 지형(solids) 벽 충돌 처리
    m.x += m.vx * dt;
    if (m.x < minX) { m.x = minX; m.vx = Math.abs(m.vx) * 0.4; }
    if (m.x > maxX) { m.x = maxX; m.vx = -Math.abs(m.vx) * 0.4; }

    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (s.kind === 'ground') continue;
      if (m.x < s.x + s.w && m.x + m.w > s.x && m.y < s.y + s.h && m.y + m.h > s.y) {
        if (m.flying) {
          var ox1 = (m.x + m.w) - s.x;
          var ox2 = (s.x + s.w) - m.x;
          var oy1 = (m.y + m.h) - s.y;
          var oy2 = (s.y + s.h) - m.y;
          var minOx = Math.min(ox1, ox2);
          var minOy = Math.min(oy1, oy2);
          if (minOy <= minOx) {
            m.y = oy1 < oy2 ? (s.y - m.h) : (s.y + s.h);
            m.vy = 0;
          } else {
            m.x = ox1 < ox2 ? (s.x - m.w) : (s.x + s.w);
            m.vx = -m.vx * 0.45;
          }
          m.hitWallSolid = s;
        } else {
          // 지형 턱 높이 차이(<= 12px)만 살짝 스침 보정, 그 외에는 측면 밀어내기
          if (m.y + m.h <= s.y + 12 && m.vy >= 0) {
            m.y = s.y - m.h;
          } else {
            if (m.vx > 0) m.x = s.x - m.w;
            else if (m.vx < 0) m.x = s.x + s.w;
            else {
              var centerM = m.x + m.w / 2;
              var centerS = s.x + s.w / 2;
              m.x = centerM < centerS ? (s.x - m.w) : (s.x + s.w);
            }
            m.hitWallSolid = s;

            if (id === 'acorn_boar' && m.state === 'attack' && m.attackTimer > 0) {
              // 도토리 멧돼지 벽 쿵 반동 & 코믹 기절
              m.vx = -m.facing * 95;
              m.vy = -190;
              m.grounded = false;
              m.attackTimer = 0;
              m.stunTimer = 0.55;
              m.state = 'stun';
              if (camera) camera.addShake(4.5, 0.12);
              if (player && player.spawnPopup) player.spawnPopup(m.x + m.w / 2, m.y - 14, '쿵!', '#ffe066', 1.0);
            } else if (agile && m.grounded && s.y >= m.y + m.h - 115 && m.platformJumpCd <= 0) {
              // 민첩 몬스터는 낮은 언덕을 훌쩍 뛰어올라감!
              m.vy = -560;
              m.grounded = false;
              m.standingPlatform = null;
              m.standingSurface = null;
              m.vx = m.facing * Math.max(125, m.data.speed);
              m.platformJumpCd = 0.85;
            } else {
              m.vx = -m.vx * 0.4;
            }
          }
        }
      }
    }

    // 2패스: 세로(Y) 이동 + 중력 + 단단한 지형 / 일방통행 발판 착지
    var prevBottom = m.y + m.h;
    if (!m.flying && m.data.behavior !== 'swoop') {
      m.vy = Math.min(920, m.vy + grav * dt);
    }
    m.y += m.vy * dt;

    if (m.flying) {
      m.y = Math.max(88, Math.min(world.groundY - m.h - 24, m.y));
      // 비행 중에도 Y 이동으로 언덕 안에 파묻히지 않도록 재보정
      for (var fi = 0; fi < solids.length; fi++) {
        var fs = solids[fi];
        if (fs.kind === 'ground') continue;
        if (m.x < fs.x + fs.w && m.x + m.w > fs.x && m.y < fs.y + fs.h && m.y + m.h > fs.y) {
          m.y = fs.y - m.h;
          if (m.vy > 0) m.vy = 0;
        }
      }
      return;
    }

    m.grounded = false;
    m.standingPlatform = null;
    m.standingSurface = null;

    for (var si = 0; si < solids.length; si++) {
      var sd = solids[si];
      if (m.x < sd.x + sd.w && m.x + m.w > sd.x && m.y < sd.y + sd.h && m.y + m.h > sd.y) {
        if (m.vy >= 0 && prevBottom <= sd.y + 18) {
          m.y = sd.y - m.h;
          m.vy = 0;
          m.grounded = true;
          m.standingSurface = sd;
        } else if (m.vy < 0) {
          m.y = sd.y + sd.h;
          m.vy = 0;
        } else {
          m.y = sd.y - m.h;
          m.vy = 0;
          m.grounded = true;
          m.standingSurface = sd;
        }
      }
    }

    if (m.vy >= 0 && m.dropThroughTimer <= 0) {
      for (var pi = 0; pi < platforms.length; pi++) {
        var p = platforms[pi];
        if (m.x + m.w - 6 > p.x && m.x + 6 < p.x + p.w) {
          if (prevBottom <= p.y + 16 && m.y + m.h >= p.y) {
            m.y = p.y - m.h;
            m.vy = 0;
            m.grounded = true;
            m.standingPlatform = p;
            m.standingSurface = p;
            break;
          }
        }
      }
    }

    // 최하단 안전 클램프
    if (m.y + m.h > world.groundY) {
      m.y = world.groundY - m.h;
      m.vy = 0;
      m.grounded = true;
    }
  }

  function update(dt, world, player, camera, onMonsterDeath) {
    var grav = ((window.GAME_CONFIG.PHYSICS && window.GAME_CONFIG.PHYSICS.gravity) || 2050) * ((world.theme && world.theme.gravityMultiplier) || 1);
    var nowSec = performance.now() * 0.001;

    list = list.filter(function (m) {
      if (m.dead) return false;

      if (m.spawnDelay > 0) {
        m.spawnDelay = Math.max(0, m.spawnDelay - dt);
        if (m.spawnDelay === 0) {
          player.spawnDust(m.x + m.w / 2, m.y + m.h / 2, 10, m.data.primaryColor || '#b197fc', 140);
          if (AjunGame.Vfx) AjunGame.Vfx.spawnRing(m.x + m.w / 2, m.y + m.h / 2, 56, m.data.primaryColor || '#b197fc', 4);
        }
        return true;
      }

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
      if (m.dropThroughTimer > 0) m.dropThroughTimer = Math.max(0, m.dropThroughTimer - dt);
      if (m.platformJumpCd > 0) m.platformJumpCd = Math.max(0, m.platformJumpCd - dt);
      var speedMult = m.slowTimer > 0 ? 0.5 : 1.0;

      var mcx = m.x + m.w / 2;
      var mcy = m.y + m.h / 2;
      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      var dx = pcx - mcx;
      var dist = Math.abs(dx);
      var id = m.data.id;
      var beh = m.data.behavior;

      if (m.tongueTimer > 0) {
        m.tongueTimer = Math.max(0, m.tongueTimer - dt);
        if (m.tongueTimer > 0.08 && !m.tongueHitDone) {
          var reach = m.tongueMaxLen;
          var tx0 = m.facing > 0 ? mcx : mcx - reach;
          var tx1 = m.facing > 0 ? mcx + reach : mcx;
          var ty0 = mcy - 18;
          var ty1 = mcy + 18;
          if (player.x + player.w - 6 > tx0 && player.x + 6 < tx1 && player.y + player.h - 4 > ty0 && player.y + 4 < ty1) {
            m.tongueHitDone = true;
            player.takeDamage(Math.max(5, Math.round(m.damage * 0.9)), mcx, camera);
          }
        }
      }

      if (m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - dt);
        m.vx *= 0.84;
        m.shadowAlpha = 1;
        m.rollAngle = 0;
        if (m.stunTimer === 0) {
          m.state = 'idle';
          m.aiTimer = 0.75 + Math.random() * 0.5;
        }
      } else if (m.guardTimer > 0) {
        m.guardTimer = Math.max(0, m.guardTimer - dt);
        m.state = 'guard';
        m.vx *= 0.82;
        if (m.guardTimer === 0) {
          m.facing = dx >= 0 ? 1 : -1;
          beginTelegraph(m, 0.45, 'roll');
        }
      } else if (m.telegraphTimer > 0) {
        m.telegraphTimer -= dt;
        m.vx *= 0.84;
        if (m.telegraphTimer <= 0) {
          m.state = 'attack';
          m.subStep = 0;
          m.subTimer = 0;

          if (id === 'forest_slime' || beh === 'hop') {
            m.subStep = 1;
            m.attackTimer = 1.6;
            m.vx = m.facing * m.data.speed * 1.45 * speedMult;
            m.vy = -360;
            m.grounded = false;
          } else if (id === 'acorn_boar') {
            m.attackTimer = 0.62;
            m.vx = m.facing * m.data.speed * 2.45 * speedMult;
          } else if (id === 'bouncy_frog' || beh === 'leap') {
            if (m.telegraphKind === 'tongue') {
              m.attackTimer = 0.42;
              m.tongueTimer = 0.30;
              m.tongueHitDone = false;
              m.vx = 0;
            } else {
              m.attackTimer = 0.82;
              m.vx = m.facing * m.data.speed * 1.75 * speedMult;
              m.vy = -660;
              m.grounded = false;
            }
          } else if (id === 'leaf_fox' || beh === 'patrol') {
            m.attackTimer = 0.56;
            m.subStep = 1;
            m.subTimer = 0.2;
            spawnEnemyProjectile({
              kind: 'leaf_blade',
              x: mcx + m.facing * 24,
              y: mcy - 4,
              vx: m.facing * 315 * speedMult,
              radius: 12,
              damage: Math.max(5, Math.round(m.damage * 0.85)),
              color: '#40c057',
              life: 2.1
            });
            m.vx = -m.facing * 120;
          } else if (id === 'thorn_hedgehog' || beh === 'guard') {
            m.attackTimer = 0.58;
            m.vx = m.facing * m.data.speed * 2.35 * speedMult;
            m.rollAngle = 0;
          } else if (id === 'moon_owl' || beh === 'swoop') {
            m.attackTimer = 0.72;
            m.diveStartX = mcx;
            m.diveStartY = mcy;
            m.diveTargetX = pcx + (dx >= 0 ? 110 : -110);
            m.diveTargetY = Math.min(world.groundY - 64, pcy + 8);
            m.diveProgress = 0;
          } else if (id === 'shadow_wolf') {
            m.attackTimer = 0.85;
            m.subStep = 1;
            m.subTimer = 0.26;
            m.vx = m.facing * m.data.speed * 2.25 * speedMult;
            m.shadowAlpha = 1;
          } else if (id === 'lantern_bat' || beh === 'flutter') {
            m.attackTimer = 0.55;
            for (var bi = 0; bi < 3; bi++) {
              spawnEnemyProjectile({
                kind: 'lantern_ember',
                x: mcx + (bi - 1) * 38,
                y: mcy + 14,
                vx: (bi - 1) * 65 + (Math.random() - 0.5) * 20,
                vy: -40,
                gravity: 240,
                radius: 12,
                damage: Math.max(5, Math.round(m.damage * 0.8)),
                color: '#ffb703',
                parryable: bi === 1,
                life: 3.0
              });
            }
          } else if (id === 'crystal_bear' || beh === 'stomp') {
            m.attackTimer = 0.95;
            m.subStep = 1;
            m.vx = m.facing * m.data.speed * 1.1 * speedMult;
            m.vy = -600;
            m.grounded = false;
          } else if (id === 'starlight_stag' || beh === 'boss_dash') {
            if (m.telegraphKind === 'star_fan') {
              m.attackTimer = 0.55;
              var angles = [-0.28, 0, 0.28];
              var baseAng = m.facing > 0 ? 0 : Math.PI;
              angles.forEach(function (offset, idx) {
                var a = baseAng + offset;
                spawnEnemyProjectile({
                  kind: 'star_orb',
                  x: mcx + m.facing * 30,
                  y: mcy - 18,
                  vx: Math.cos(a) * 290 * speedMult,
                  vy: Math.sin(a) * 290 * speedMult,
                  radius: 13,
                  damage: Math.max(6, Math.round(m.damage * 0.85)),
                  color: '#38bdf8',
                  parryable: idx === 1,
                  life: 2.8
                });
              });
            } else {
              m.attackTimer = 0.64;
              m.subTimer = 0.14;
              m.vx = m.facing * m.data.speed * 2.5 * speedMult;
            }
            m.patternToggle = 1 - m.patternToggle;
          }
        }
      } else if (m.attackTimer > 0) {
        m.attackTimer -= dt;

        if (id === 'forest_slime' || beh === 'hop') {
          if (m.grounded && m.vy === 0) {
            if (m.subStep === 1) {
              m.subStep = 2;
              m.vx = m.facing * m.data.speed * 1.55 * speedMult;
              m.vy = -440;
              m.grounded = false;
            } else if (m.subStep === 2) {
              m.subStep = 3;
              m.vx = m.facing * m.data.speed * 1.35 * speedMult;
              m.vy = -340;
              m.grounded = false;
            } else {
              m.attackTimer = 0;
              m.vx *= 0.4;
              m.aiTimer = 1.15;
            }
          }
        } else if (id === 'acorn_boar') {
          if (m.attackTimer <= 0) {
            m.stunTimer = 0.65;
            m.vx *= 0.35;
          }
        } else if (id === 'leaf_fox' || beh === 'patrol') {
          m.subTimer -= dt;
          if (m.subStep === 1 && m.subTimer <= 0) {
            m.subStep = 2;
            spawnEnemyProjectile({
              kind: 'leaf_blade',
              x: mcx + m.facing * 24,
              y: mcy + 6,
              vx: m.facing * 330 * speedMult,
              radius: 13,
              damage: Math.max(5, Math.round(m.damage * 0.85)),
              color: '#51cf66',
              parryable: true,
              life: 2.1
            });
          }
        } else if (id === 'thorn_hedgehog' || beh === 'guard') {
          m.rollAngle += m.facing * dt * 15;
          if (m.attackTimer <= 0) {
            m.rollAngle = 0;
            m.vx *= 0.3;
          }
        } else if (id === 'moon_owl' || beh === 'swoop') {
          m.diveProgress = Math.min(1, m.diveProgress + dt / 0.72);
          var t = m.diveProgress;
          var targetEndX = m.diveStartX + (m.diveTargetX - m.diveStartX) * 1.65;
          targetEndX = Math.max(world.basecampEndX + 80, Math.min(world.width - 80, targetEndX));
          var nx = m.diveStartX + (targetEndX - m.diveStartX) * t;
          var dip = Math.sin(t * Math.PI);
          var ny = m.diveStartY + (m.diveTargetY - m.diveStartY) * dip;
          m.vx = (nx - mcx) / Math.max(0.016, dt);
          m.vy = (ny - mcy) / Math.max(0.016, dt);
        } else if (id === 'shadow_wolf') {
          m.subTimer -= dt;
          if (m.subStep === 1 && m.subTimer <= 0) {
            m.subStep = 2;
            m.subTimer = 0.24;
            m.shadowAlpha = 0.32;
            m.facing = dx >= 0 ? 1 : -1;
            m.vx = m.facing * 260 * speedMult;
          } else if (m.subStep === 2 && m.subTimer <= 0) {
            m.subStep = 3;
            m.subTimer = 0.28;
            m.shadowAlpha = 1;
            m.facing = dx >= 0 ? 1 : -1;
            m.vx = m.facing * m.data.speed * 2.35 * speedMult;
          } else if (m.subStep === 3 && m.subTimer <= 0) {
            m.shadowAlpha = 1;
            m.attackTimer = 0;
          }
        } else if (id === 'crystal_bear' || beh === 'stomp') {
          if (m.subStep === 1 && m.grounded && m.vy === 0) {
            m.subStep = 2;
            m.attackTimer = 0.15;
            if (camera) camera.addShake(6, 0.16);
            var landY = m.y + m.h;
            spawnCrystalWave(mcx - 16, landY, -1, Math.max(6, Math.round(m.damage * 0.85)));
            spawnCrystalWave(mcx + 16, landY, 1, Math.max(6, Math.round(m.damage * 0.85)));
          }
        } else if (id === 'starlight_stag' && m.telegraphKind === 'aurora_dash') {
          m.subTimer -= dt;
          if (m.subTimer <= 0) {
            m.subTimer = 0.18;
            spawnEnemyProjectile({
              kind: 'star_orb',
              x: mcx - m.facing * 18,
              y: mcy - 10,
              vx: -m.facing * 35,
              vy: -60,
              gravity: 190,
              radius: 10,
              damage: Math.max(5, Math.round(m.damage * 0.72)),
              color: '#ffe066',
              life: 2.0
            });
          }
        }

        if (m.attackTimer <= 0 && m.stunTimer <= 0) {
          m.state = 'idle';
          m.shadowAlpha = 1;
          m.rollAngle = 0;
          m.aiTimer = 1.05 + Math.random() * 0.65;
        }
      } else {
        m.state = 'idle';
        m.shadowAlpha = 1;
        m.facing = dx >= 0 ? 1 : -1;
        m.aiTimer -= dt;

        if (m.flying) {
          var targetY = id === 'lantern_bat'
            ? (world.groundY - 220 + Math.sin(nowSec * 3.0 + m.animOffset) * 32)
            : (world.groundY - 255 + Math.sin(nowSec * 2.2 + m.animOffset) * 36);
          var hoverOffsetX = id === 'lantern_bat'
            ? Math.sin(nowSec * 1.9 + m.animOffset) * 90
            : Math.cos(nowSec * 1.3 + m.animOffset) * 140;
          var desiredX = pcx + hoverOffsetX;
          m.vx += (Math.max(-1, Math.min(1, (desiredX - mcx) / 80)) * m.data.speed * 0.85 * speedMult - m.vx) * 2.6 * dt;
          m.vy += (targetY - m.y) * 4.2 * dt;
          m.vy *= 0.92;
        } else {
          // 플랫폼/언덕 위 가장자리 보호 & 아래/위 추적 AI
          var surf = m.standingSurface;
          var onElevated = m.grounded && surf && surf.kind !== 'ground';
          var dropChaser = id === 'acorn_boar' || id === 'forest_slime' || id === 'shadow_wolf' || id === 'crystal_bear';
          var jumpChaser = id === 'forest_slime' || id === 'bouncy_frog' || id === 'leaf_fox' || id === 'shadow_wolf';

          if (onElevated && m.standingPlatform && dropChaser && pcy > mcy + 95 && dist < 320) {
            m.dropThroughTimer = 0.28;
            m.y += 4;
            m.grounded = false;
            m.standingPlatform = null;
            m.standingSurface = null;
          } else if (m.grounded && jumpChaser && pcy < mcy - 85 && dist < 340 && m.platformJumpCd <= 0) {
            m.vy = -610;
            m.grounded = false;
            m.standingPlatform = null;
            m.standingSurface = null;
            m.vx = m.facing * Math.max(120, m.data.speed * 0.9);
            m.platformJumpCd = 1.65;
          }

          if (id === 'leaf_fox') {
            if (dist < 155 && m.grounded) {
              m.vx = -m.facing * 240 * speedMult;
              m.vy = -290;
              m.grounded = false;
            } else if (dist > 340) {
              m.vx += (m.facing * m.data.speed * 0.9 * speedMult - m.vx) * 4.2 * dt;
            } else {
              m.vx *= 0.86;
            }
          } else if (id === 'thorn_hedgehog') {
            var slowSpd = dist > 140 ? m.data.speed * 0.65 * speedMult : 0;
            m.vx += (m.facing * slowSpd - m.vx) * 3.5 * dt;
          } else {
            var wantSpd = dist > 165 ? m.data.speed * 0.82 * speedMult : 0;
            m.vx += (m.facing * wantSpd - m.vx) * 3.8 * dt;
          }

          // 발판/언덕 위 순찰 중 낭떠러지 추락 방지
          if (onElevated && Math.abs(pcy - mcy) < 95) {
            var nextCenter = mcx + m.vx * 0.14;
            if ((m.vx < 0 && nextCenter < surf.x + 12) || (m.vx > 0 && nextCenter > surf.x + surf.w - 12)) {
              m.vx = 0;
            }
          }
        }

        if (m.aiTimer <= 0 && dist < 520) {
          if (id === 'forest_slime') beginTelegraph(m, 0.50, 'hop');
          else if (id === 'acorn_boar' && dist < 440) beginTelegraph(m, 0.65, 'charge');
          else if (id === 'bouncy_frog') {
            beginTelegraph(m, dist < 235 ? 0.54 : 0.58, dist < 235 ? 'tongue' : 'leap');
          } else if (id === 'leaf_fox') beginTelegraph(m, 0.54, 'leaf_shot');
          else if (id === 'thorn_hedgehog') {
            m.guardTimer = 1.65;
            m.state = 'guard';
          } else if (id === 'moon_owl') beginTelegraph(m, 0.60, 'swoop');
          else if (id === 'shadow_wolf' && dist < 460) beginTelegraph(m, 0.58, 'shadow_pounce');
          else if (id === 'lantern_bat') beginTelegraph(m, 0.55, 'bat_drop');
          else if (id === 'crystal_bear' && dist < 440) beginTelegraph(m, 0.65, 'stomp');
          else if (id === 'starlight_stag') {
            beginTelegraph(m, 0.62, m.patternToggle === 0 ? 'star_fan' : 'aurora_dash');
          }
        }
      }

      resolveMonsterPhysics(m, dt, world, grav, player, camera);

      if (m.shadowAlpha > 0.5 && m.stunTimer <= 0) {
        if (
          player.x + 8 < m.x + m.w - 6 &&
          player.x + player.w - 8 > m.x + 6 &&
          player.y + 8 < m.y + m.h - 6 &&
          player.y + player.h - 6 > m.y + 6
        ) {
          player.takeDamage(m.damage, m.x + m.w / 2, camera);
        }
      }

      return true;
    });

    updateProjectilesAndWaves(dt, world, player, camera);
    void onMonsterDeath;
  }

  function damage(m, amount, knockDir, player, isCrit, label, onDeath, attackDir, opts) {
    if (!m || m.dead || m.spawnDelay > 0) return;
    opts = opts || {};
    var finalDmg = amount;
    var popupLabel = label;
    var popupColor = isCrit ? '#ffe066' : '#fffdf4';

    if (m.data.id === 'thorn_hedgehog' && m.guardTimer > 0) {
      if (attackDir === 'down' || opts.armorPierce) {
        m.guardTimer = 0;
        m.stunTimer = 1.25;
        m.state = 'stun';
        finalDmg = Math.round(amount * 1.5);
        popupLabel = (opts.armorPierce ? '방어 관통! ' : '가시 격파! ') + finalDmg;
        popupColor = '#63e6be';
        if (AjunGame.Sound) AjunGame.Sound.crit();
      } else {
        finalDmg = Math.max(1, Math.round(amount * 0.4));
        popupLabel = '가시 반사 ' + finalDmg;
        popupColor = '#ced4da';
      }
    }

    var kbScale = m.data.id === 'crystal_bear' ? 0.35 : (m.guardTimer > 0 ? 0.3 : 1.0);
    m.hp -= finalDmg;
    m.hitFlash = 0.14;
    m.vx = (knockDir || 1) * 190 * kbScale;
    if (!m.flying && m.grounded && kbScale > 0.5) m.vy = -120;

    player.spawnPopup(
      m.x + m.w / 2,
      m.y - 10,
      popupLabel || (finalDmg + (isCrit ? ' 치명!' : '!')),
      popupColor,
      isCrit || attackDir === 'down' ? 1.22 : 1.0
    );
    if (m.hp <= 0) {
      m.dead = true;
      player.spawnDust(m.x + m.w / 2, m.y + m.h / 2, 12, m.data.primaryColor || '#ffd43b', 180);
      if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(m.x + m.w / 2, m.y + m.h / 2, m.data.primaryColor || '#ffd43b', 34, 8);
      if (AjunGame.Sound) AjunGame.Sound.monsterDie();
      if (onDeath) onDeath(m);
    }
  }

  function clear() {
    list = [];
    projectiles = [];
    waves = [];
  }

  return {
    getAll: function () { return list; },
    getProjectiles: function () { return projectiles; },
    getWaves: function () { return waves; },
    spawnWave: spawnWave,
    spawnSpecificList: spawnSpecificList,
    update: update,
    damage: damage,
    clear: clear
  };
})();
