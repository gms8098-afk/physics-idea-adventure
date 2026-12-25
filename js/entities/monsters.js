/**
 * 몬스터 스폰 · 10종 고유 AI 행동 패턴 · 소환 포탈 예고 · 핑크 패리 투사체 · 관통 피격 매니저
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Monsters = (function () {
  var list = [];
  var projectiles = [];
  var waves = [];
  var nextId = 1;

  function pickSpecies(stageIndex, isNight, isElite) {
    var all = AjunGame.DATA.MONSTERS || [];
    var pool = all.filter(function (m) {
      if (isElite && m.isRare) return true;
      if (isNight) return m.timeOfDay === 'night' || m.timeOfDay === 'both';
      return m.timeOfDay === 'day' || m.timeOfDay === 'both';
    });
    if (!pool.length) pool = all;
    if (!isElite) {
      var nonRare = pool.filter(function (m) { return !m.isRare; });
      if (nonRare.length) pool = nonRare;
    }
    if (stageIndex <= 1 && !isNight) {
      var early = pool.slice(0, 4);
      return early[Math.floor(Math.random() * early.length)];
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

  function spawnWave(world, count, isNight, isElite) {
    var scale = 1 + world.stageIndex * 0.16 + (world.chamberIndex === 2 ? 0.15 : 0);
    for (var i = 0; i < count; i++) {
      var data = pickSpecies(world.stageIndex, isNight, isElite && i === 0);
      var flying = data.behavior === 'swoop' || data.behavior === 'flutter';
      var sx = 720 + Math.random() * Math.max(260, world.width - 1180);
      var sy = flying ? (world.groundY - 210 - Math.random() * 70) : (world.groundY - data.height);
      list.push(createMonsterInstance(data, world, sx, sy, scale, 0.45));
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
      var sy = flying ? (world.groundY - 220) : (world.groundY - data.height);
      var m = createMonsterInstance(data, world, sx, sy, scale, 0);
      m.aiTimer = 0.22 + idx * 0.12;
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

  function update(dt, world, player, camera, onMonsterDeath) {
    var grav = ((window.GAME_CONFIG.PHYSICS && window.GAME_CONFIG.PHYSICS.gravity) || 2050) * ((world.theme && world.theme.gravityMultiplier) || 1);
    var nowSec = performance.now() * 0.001;

    list = list.filter(function (m) {
      if (m.dead) return false;

      // 소환 포탈 예고 중 (타격 불가, 완료 시 펑! 등장)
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
            m.diveTargetY = Math.min(world.groundY - 56, pcy + 8);
            m.diveProgress = 0;
          } else if (id === 'shadow_wolf') {
            m.attackTimer = 0.85;
            m.subStep = 1;
            m.subTimer = 0.26;
            m.vx = m.facing * m.data.speed * 2.25 * speedMult;
            m.shadowAlpha = 1;
          } else if (id === 'lantern_bat' || beh === 'flutter') {
            m.attackTimer = 0.55;
            var dropCount = 3;
            for (var bi = 0; bi < dropCount; bi++) {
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
            spawnCrystalWave(mcx - 16, world.groundY, -1, Math.max(6, Math.round(m.damage * 0.85)));
            spawnCrystalWave(mcx + 16, world.groundY, 1, Math.max(6, Math.round(m.damage * 0.85)));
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
            ? (world.groundY - 215 + Math.sin(nowSec * 3.0 + m.animOffset) * 32)
            : (world.groundY - 235 + Math.sin(nowSec * 2.2 + m.animOffset) * 36);
          var hoverOffsetX = id === 'lantern_bat'
            ? Math.sin(nowSec * 1.9 + m.animOffset) * 90
            : Math.cos(nowSec * 1.3 + m.animOffset) * 140;
          var desiredX = pcx + hoverOffsetX;
          m.vx += (Math.max(-1, Math.min(1, (desiredX - mcx) / 80)) * m.data.speed * 0.85 * speedMult - m.vx) * 2.6 * dt;
          m.vy += (targetY - m.y) * 4.2 * dt;
          m.vy *= 0.92;
        } else if (id === 'leaf_fox') {
          if (dist < 155 && m.grounded) {
            m.vx = -m.facing * 260 * speedMult;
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

      if (!m.flying && beh !== 'swoop') {
        m.vy = Math.min(920, m.vy + grav * dt);
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      var minX = Math.max(40, world.basecampEndX + 20);
      var maxX = world.width - m.w - 40;
      if (m.x < minX) { m.x = minX; m.vx = Math.abs(m.vx) * 0.4; }
      if (m.x > maxX) { m.x = maxX; m.vx = -Math.abs(m.vx) * 0.4; }

      if (!m.flying) {
        if (m.y + m.h >= world.groundY) {
          m.y = world.groundY - m.h;
          m.vy = 0;
          m.grounded = true;
        }
      } else {
        m.y = Math.max(96, Math.min(world.groundY - m.h - 24, m.y));
      }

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

    // 가시 고슴도치 방어: 포고 또는 관통 무기(도토리 창)는 방어 격파 + 기절 + 1.5배!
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
