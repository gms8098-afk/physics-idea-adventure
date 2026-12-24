/**
 * 주기율표 화학 원소 보스 엔진 (1번 수소 H ~ 10번 네온 Ne)
 * - 1페이즈(>50% HP) / 2페이즈(<=50% HP) 원소 테마 패턴
 * - 아준이도 읽고 피하거나 포고할 수 있는 선명한 0.65초 예고 동작
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Boss = (function () {
  var current = null;
  var projectiles = [];
  var hazardZones = [];

  function spawn(bossData, world) {
    current = {
      id: bossData.id,
      data: bossData,
      isBoss: true,
      x: world.width - 300,
      y: world.groundY - bossData.height,
      w: bossData.width,
      h: bossData.height,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: Math.round(bossData.hp * 0.85), // 아준이도 재미있게 클리어할 수 있는 난이도
      maxHp: Math.round(bossData.hp * 0.85),
      damage: Math.max(10, Math.round(bossData.damage * 0.78)),
      phase: 1,
      state: 'idle',        // idle | telegraph | attack | recover
      stateTimer: 1.0,
      patternIdx: 0,
      activePattern: 'charge',
      hitFlash: 0,
      slowTimer: 0,
      grounded: true,
      dead: false
    };
    projectiles = [];
    hazardZones = [];
    return current;
  }

  function clear() {
    current = null;
    projectiles = [];
    hazardZones = [];
  }

  function fireRadialOrbs(boss, count, speed, color) {
    var cx = boss.x + boss.w / 2;
    var cy = boss.y + boss.h / 2;
    for (var i = 0; i < count; i++) {
      var ang = Math.PI + ((i - (count - 1) / 2) * 0.42);
      var dir = boss.facing;
      var vx = dir > 0 ? Math.cos(ang + Math.PI) * speed : Math.cos(ang) * speed;
      var vy = Math.sin(ang) * speed;
      projectiles.push({
        x: cx, y: cy, vx: vx, vy: vy, radius: 13,
        color: color, damage: boss.damage, life: 3.0
      });
    }
  }

  function update(dt, world, player, camera, onDefeat) {
    if (!current || current.dead) {
      projectiles = [];
      hazardZones = [];
      return;
    }
    var b = current;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
    var slowMult = b.slowTimer > 0 ? 0.65 : 1.0;

    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      player.spawnPopup(b.x + b.w / 2, b.y - 28, '2페이즈 분노!', '#ffe066', 1.3);
      if (camera) camera.addShake(8, 0.2);
      if (AjunGame.Sound) AjunGame.Sound.bossIntro();
    }

    var dx = (player.x + player.w / 2) - (b.x + b.w / 2);
    if (b.state === 'idle' || b.state === 'recover') {
      b.facing = dx >= 0 ? 1 : -1;
    }

    b.stateTimer -= dt * slowMult;
    var atomic = b.data.atomicNumber || 1;
    var pSpeed = (b.data.speed || 175) * (b.phase === 2 ? 1.18 : 1.0) * slowMult;

    if (b.state === 'idle' || b.state === 'recover') {
      b.vx *= 0.88;
      if (b.stateTimer <= 0) {
        var patterns = ['charge', 'jump_slam', 'orb_burst'];
        b.activePattern = patterns[b.patternIdx % patterns.length];
        b.patternIdx += 1;
        b.state = 'telegraph';
        b.stateTimer = b.phase === 2 ? 0.58 : 0.72; // 읽기 쉬운 예고!
      }
    } else if (b.state === 'telegraph') {
      b.vx *= 0.82;
      if (b.stateTimer <= 0) {
        b.state = 'attack';
        if (b.activePattern === 'charge') {
          b.stateTimer = 0.65;
          b.vx = b.facing * pSpeed * 2.5;
          if (AjunGame.Sound) AjunGame.Sound.dash();
        } else if (b.activePattern === 'jump_slam') {
          b.stateTimer = 1.05;
          b.vx = b.facing * pSpeed * 1.15;
          b.vy = atomic === 2 ? -640 : -720;
          b.grounded = false;
        } else {
          b.stateTimer = 0.55;
          fireRadialOrbs(b, b.phase === 2 ? 5 : 3, 270 + atomic * 10, b.data.primaryColor || '#ff6b6b');
          if (AjunGame.Sound) AjunGame.Sound.spell();
        }
      }
    } else if (b.state === 'attack') {
      if (b.stateTimer <= 0 && b.grounded) {
        b.state = 'recover';
        b.stateTimer = b.phase === 2 ? 0.85 : 1.15;
      }
    }

    var grav = 1850 * ((world.theme && world.theme.gravityMultiplier) || 1);
    if (!b.grounded || b.vy !== 0) {
      b.vy += grav * dt;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    b.x = Math.max(40, Math.min(world.width - b.w - 40, b.x));
    if (b.y + b.h >= world.groundY) {
      var wasAir = !b.grounded && b.vy > 300;
      b.y = world.groundY - b.h;
      b.vy = 0;
      b.grounded = true;
      if (wasAir && b.activePattern === 'jump_slam') {
        if (camera) camera.addShake(7.5, 0.16);
        if (AjunGame.Sound) AjunGame.Sound.bossSlam();
        // 양옆으로 굴러가는 원소 충격파 구슬 2개
        projectiles.push({ x: b.x + b.w / 2, y: world.groundY - 22, vx: -310, vy: 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.2 });
        projectiles.push({ x: b.x + b.w / 2, y: world.groundY - 22, vx: 310, vy: 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.2 });
      }
    }

    // 접촉 피해
    if (
      player.x + 10 < b.x + b.w - 10 &&
      player.x + player.w - 10 > b.x + 10 &&
      player.y + 10 < b.y + b.h - 10 &&
      player.y + player.h - 8 > b.y + 8
    ) {
      player.takeDamage(b.damage, b.x + b.w / 2, camera);
    }

    // 보스 투사체
    projectiles = projectiles.filter(function (pr) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      if (Math.hypot(pcx - pr.x, pcy - pr.y) < pr.radius + 20) {
        player.takeDamage(pr.damage, pr.x, camera);
        return false;
      }
      return pr.life > 0 && pr.x > -40 && pr.x < world.width + 40 && pr.y < world.groundY + 20;
    });

    void onDefeat;
  }

  function damage(amount, knockDir, player, isCrit, label, onDefeat) {
    if (!current || current.dead) return;
    current.hp = Math.max(0, current.hp - amount);
    current.hitFlash = 0.14;
    current.vx += (knockDir || 1) * 45;
    player.spawnPopup(
      current.x + current.w / 2,
      current.y - 16,
      label || (amount + (isCrit ? ' 치명!' : '!')),
      isCrit ? '#ffe066' : '#fffdf4',
      isCrit ? 1.28 : 1.05
    );
    if (current.hp <= 0) {
      current.dead = true;
      projectiles = [];
      if (AjunGame.Sound) AjunGame.Sound.bossDefeat();
      if (onDefeat) onDefeat(current);
    }
  }

  return {
    getCurrent: function () { return current; },
    getProjectiles: function () { return projectiles; },
    spawn: spawn,
    update: update,
    damage: damage,
    clear: clear
  };
})();
