/**
 * 몬스터 스폰 · AI 행동(9종) · 피격/슬로우/사망/드랍 매니저
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Monsters = (function () {
  var list = [];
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
    // 후반 스테이지일수록 강한 개체 비중 증가
    if (stageIndex <= 1 && !isNight) {
      var early = pool.slice(0, 3);
      return early[Math.floor(Math.random() * early.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnWave(world, count, isNight, isElite) {
    var scale = 1 + world.stageIndex * 0.16 + (world.chamberIndex === 2 ? 0.15 : 0);
    for (var i = 0; i < count; i++) {
      var data = pickSpecies(world.stageIndex, isNight, isElite && i === 0);
      var flying = data.behavior === 'swoop' || data.behavior === 'flutter';
      var sx = 720 + Math.random() * Math.max(260, world.width - 1180);
      var sy = flying ? (world.groundY - 190 - Math.random() * 90) : (world.groundY - data.height);
      list.push({
        id: 'mon_' + (nextId++),
        data: data,
        x: sx,
        y: sy,
        w: data.width,
        h: data.height,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: Math.round(data.hp * scale),
        maxHp: Math.round(data.hp * scale),
        damage: Math.max(5, Math.round(data.damage * (0.78 + world.stageIndex * 0.08))), // 아준이 친화적 난이도!
        flying: flying,
        grounded: !flying,
        aiTimer: 0.9 + Math.random() * 1.1,
        telegraphTimer: 0,
        attackTimer: 0,
        hitFlash: 0,
        slowTimer: 0,
        animOffset: Math.random() * Math.PI * 2,
        dead: false
      });
    }
  }

  function update(dt, world, player, camera, onMonsterDeath) {
    var grav = ((window.GAME_CONFIG.PHYSICS && window.GAME_CONFIG.PHYSICS.gravity) || 2050) * ((world.theme && world.theme.gravityMultiplier) || 1);

    list = list.filter(function (m) {
      if (m.dead) return false;

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
      var speedMult = m.slowTimer > 0 ? 0.5 : 1.0;

      var dx = (player.x + player.w / 2) - (m.x + m.w / 2);
      var dy = (player.y + player.h / 2) - (m.y + m.h / 2);
      var dist = Math.abs(dx);
      if (m.attackTimer <= 0 && m.telegraphTimer <= 0) {
        m.facing = dx >= 0 ? 1 : -1;
      }

      if (m.telegraphTimer > 0) {
        m.telegraphTimer -= dt;
        m.vx *= 0.85;
        if (m.telegraphTimer <= 0) {
          m.attackTimer = 0.48;
          if (m.data.behavior === 'charge' || m.data.behavior === 'boss_dash') {
            m.vx = m.facing * m.data.speed * 2.15 * speedMult;
          } else if (m.data.behavior === 'leap' || m.data.behavior === 'hop') {
            m.vx = m.facing * m.data.speed * 1.5 * speedMult;
            m.vy = -520;
          } else if (m.data.behavior === 'stomp') {
            m.vx = m.facing * m.data.speed * 1.1 * speedMult;
            m.vy = -580;
          } else if (m.flying) {
            m.vx = (dx >= 0 ? 1 : -1) * m.data.speed * 1.65 * speedMult;
            m.vy = Math.max(-240, Math.min(260, dy * 2.1));
          }
        }
      } else if (m.attackTimer > 0) {
        m.attackTimer -= dt;
        if (m.attackTimer <= 0) {
          m.aiTimer = 1.15 + Math.random() * 0.7;
        }
      } else {
        m.aiTimer -= dt;
        if (m.flying) {
          var targetY = world.groundY - 190 + Math.sin(m.animOffset + performance.now() * 0.003) * 42;
          m.vy += (targetY - m.y) * 4.5 * dt;
          m.vy *= 0.92;
          m.vx += ((dx >= 0 ? 1 : -1) * m.data.speed * 0.75 * speedMult - m.vx) * 2.5 * dt;
        } else {
          var wantSpd = dist > 160 ? m.data.speed * 0.85 * speedMult : 0;
          m.vx += ((dx >= 0 ? 1 : -1) * wantSpd - m.vx) * 3.8 * dt;
        }

        if (m.aiTimer <= 0 && dist < 440) {
          m.telegraphTimer = 0.56; // 친절한 예고 동작!
        }
      }

      if (!m.flying) {
        m.vy = Math.min(920, m.vy + grav * dt);
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // 경계 제한 (베이스캠프/벽 침범 불가)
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
        m.y = Math.max(120, Math.min(world.groundY - m.h - 32, m.y));
      }

      // 플레이어 접촉 피해
      if (
        player.x + 8 < m.x + m.w - 6 &&
        player.x + player.w - 8 > m.x + 6 &&
        player.y + 8 < m.y + m.h - 6 &&
        player.y + player.h - 6 > m.y + 6
      ) {
        player.takeDamage(m.damage, m.x + m.w / 2, camera);
      }

      return true;
    });

    // 사망 처리 확인 (damage() 직후 callback 보장용)
    void onMonsterDeath;
  }

  function damage(m, amount, knockDir, player, isCrit, label, onDeath) {
    if (!m || m.dead) return;
    m.hp -= amount;
    m.hitFlash = 0.14;
    m.vx = (knockDir || 1) * 190;
    if (!m.flying && m.grounded) m.vy = -120;
    player.spawnPopup(
      m.x + m.w / 2,
      m.y - 10,
      label || (amount + (isCrit ? ' 치명!' : '!')),
      isCrit ? '#ffe066' : '#fffdf4',
      isCrit ? 1.24 : 1.0
    );
    if (m.hp <= 0) {
      m.dead = true;
      player.spawnDust(m.x + m.w / 2, m.y + m.h / 2, 12, m.data.primaryColor || '#ffd43b', 180);
      if (AjunGame.Sound) AjunGame.Sound.monsterDie();
      if (onDeath) onDeath(m);
    }
  }

  function clear() { list = []; }

  return {
    getAll: function () { return list; },
    spawnWave: spawnWave,
    update: update,
    damage: damage,
    clear: clear
  };
})();
