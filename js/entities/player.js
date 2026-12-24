/**
 * 플레이어 캐릭터 물리 · 할로우나이트 중심 4방향 전투(포고 포함) · 이데아 에너지(Soul)
 * 집중 회복 / 필살기 · 영구 강화 거울 · 14종 과학자의 축복 통합 엔진
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Player = function (world, spawnX, spawnY) {
  var base = window.GAME_CONFIG.PLAYER_BASE;
  this.world = world;
  this.x = spawnX;
  this.y = spawnY;
  this.w = base.width;
  this.h = base.height;
  this.vx = 0;
  this.vy = 0;
  this.facing = 1;
  this.grounded = false;

  this.character = AjunGame.DATA.CHARACTERS[0];
  this.maxHp = base.maxHp;
  this.hp = base.maxHp;
  this.soul = 0;

  // 점프 / 코요테 / 버퍼 / 2단 점프
  this.coyoteTimer = 0;
  this.jumpBufferTimer = 0;
  this.maxAirJumps = 0;
  this.airJumpsLeft = 0;
  this.dropThroughTimer = 0;
  this.standingOnPlatform = false;

  // 4방향 공격 상태 (side / up / down-pogo)
  this.attackTimer = 0;
  this.attackCooldown = 0;
  this.attackDir = 'side'; // 'side' | 'up' | 'down'
  this.comboStep = 0;
  this.comboResetTimer = 0;
  this.attackHitSet = {};
  this.slashVfx = null;

  // 집중 회복 (Hollow Knight Focus)
  this.focusTimer = 0;
  this.isFocusing = false;

  // 피격 무적 / 아토미 거대화 / 아인슈타인 회피 후 치명타 / 맥스웰 프리즘 보호막
  this.hurtInvulnTimer = 0;
  this.enlargeTimer = 0;
  this.postDashCritTimer = 0;
  this.prismShieldReady = false;
  this.prismShieldCooldown = 0;

  // 회피(대시)
  this.maxDashCharges = window.GAME_CONFIG.DASH.baseCharges;
  this.dashCharges = this.maxDashCharges;
  this.dashTimer = 0;
  this.dashDir = 1;
  this.dashRechargeTimer = 0;
  this.invulnTimer = 0;
  this.afterimageTimer = 0;
  this.afterimages = [];

  // 이펙트 목록
  this.projectiles = [];
  this.shockwaves = [];
  this.lightningArcs = [];
  this.particles = [];
  this.popups = [];

  // 애니메이션
  this.scaleX = 1;
  this.scaleY = 1;
  this.animTime = 0;
  this.animState = 'idle';
  this.wasGrounded = false;
  this.lastHitStop = 0;

  this.applyStats(true);
};

AjunGame.Player.prototype.getBonus = function () {
  return (this.character && this.character.bonus) || {};
};

AjunGame.Player.prototype.getBoon = function () {
  return AjunGame.Save ? AjunGame.Save.getBoonEffects() : {};
};

AjunGame.Player.prototype.getWeapon = function () {
  if (AjunGame.Save) {
    return AjunGame.Save.getWeapon(AjunGame.Save.getRun().equippedWeaponId);
  }
  return AjunGame.DATA.WEAPONS[0];
};

AjunGame.Player.prototype.applyStats = function (refill) {
  var base = window.GAME_CONFIG.PLAYER_BASE;
  var dCfg = window.GAME_CONFIG.DASH;
  var b = this.getBonus();
  var hpLv = AjunGame.Save ? AjunGame.Save.getUpgradeLevel('max_hp') : 0;
  var dashLv = AjunGame.Save ? AjunGame.Save.getUpgradeLevel('dash_mastery') : 0;

  this.maxHp = base.maxHp + (b.maxHp || 0) + hpLv * 20;
  if (refill || this.hp > this.maxHp) this.hp = this.maxHp;

  this.maxAirJumps = b.extraJumps || 0;
  this.airJumpsLeft = this.maxAirJumps;

  this.maxDashCharges = dCfg.baseCharges + (b.extraDashCharges || 0) + (dashLv >= 1 ? 1 : 0);
  if (refill || this.dashCharges > this.maxDashCharges) {
    this.dashCharges = this.maxDashCharges;
    this.dashRechargeTimer = 0;
  }

  var boon = this.getBoon();
  if (boon.shieldCooldown > 0 && !this.prismShieldReady && this.prismShieldCooldown <= 0) {
    this.prismShieldReady = true;
  }
};

AjunGame.Player.prototype.setCharacter = function (charData) {
  if (!charData) return;
  this.character = charData;
  this.enlargeTimer = 0;
  this.applyStats(true);
  this.spawnDust(this.x + this.w / 2, this.y + this.h / 2, 12, charData.primaryColor || '#5ec8f8', 150);
  this.spawnPopup(this.x + this.w / 2, this.y - 16, charData.name + ' 등장!', charData.accentColor || '#fff9db', 1.15);
  if (AjunGame.Sound) AjunGame.Sound.ui();
};

AjunGame.Player.prototype.gainSoul = function (amount) {
  var maxSoul = (window.GAME_CONFIG.SOUL && window.GAME_CONFIG.SOUL.max) || 100;
  this.soul = Math.min(maxSoul, this.soul + amount);
};

AjunGame.Player.prototype.getMoveSpeed = function () {
  var b = this.getBonus();
  var boon = this.getBoon();
  return window.GAME_CONFIG.PHYSICS.maxRunSpeed * (1 + (b.moveSpeedPct || 0) / 100) * (boon.moveSpeedMult || 1);
};

AjunGame.Player.prototype.getJumpSpeed = function () {
  var boon = this.getBoon();
  return window.GAME_CONFIG.PHYSICS.jumpSpeed * (boon.jumpForceMult || 1);
};

AjunGame.Player.prototype.getAttackDamageInfo = function (isFinisher, dir) {
  var b = this.getBonus();
  var w = this.getWeapon();
  var boon = this.getBoon();
  var atkLv = AjunGame.Save ? AjunGame.Save.getUpgradeLevel('attack_power') : 0;

  var dmg = window.GAME_CONFIG.COMBAT.baseDamage + (b.attack || 0) + (w.damageBonus || 0) + atkLv * 4 + (boon.attackDamageBonus || 0);
  if (isFinisher) dmg += 6;
  if (isFinisher && b.comboEnlarge) dmg += 12;
  if (!this.grounded && (boon.airAttackMult > 1 || boon.fallingBonusDamage > 0)) {
    dmg = dmg * (boon.airAttackMult || 1) + (this.vy > 40 ? (boon.fallingBonusDamage || 0) : 0);
  }
  dmg *= (boon.attackDamageMult || 1);
  if (dir === 'down') dmg *= 1.05;

  var critChance = (window.GAME_CONFIG.COMBAT.critChance || 0.1) + (boon.critChanceBonus || 0);
  var isCrit = this.postDashCritTimer > 0 || Math.random() < critChance;
  if (isCrit) {
    dmg *= (window.GAME_CONFIG.COMBAT.critMult || 1.65);
    this.postDashCritTimer = 0;
  }
  return { damage: Math.max(1, Math.round(dmg)), isCrit: isCrit };
};

AjunGame.Player.prototype.getAttackRange = function () {
  var b = this.getBonus();
  var w = this.getWeapon();
  var boon = this.getBoon();
  var enlargeBonus = this.enlargeTimer > 0 ? 32 : 0;
  var finBonus = (this.comboStep === 0 ? (boon.finisherRadiusBonus || 0) : 0);
  return window.GAME_CONFIG.COMBAT.attackRange + (b.rangeBonus || 0) + (w.rangeBonus || 0) + (boon.attackRangeBonus || 0) + enlargeBonus + finBonus;
};

AjunGame.Player.prototype.getAttackCooldownSec = function () {
  var b = this.getBonus();
  var w = this.getWeapon();
  var speedMult = 1 + (b.attackSpeedPct || 0) / 100;
  return (window.GAME_CONFIG.COMBAT.attackCooldownMs / 1000) * (w.cooldownMultiplier || 1) / speedMult;
};

AjunGame.Player.prototype.getDashCooldownSec = function () {
  var b = this.getBonus();
  var boon = this.getBoon();
  var reduction = Math.min(0.55, (b.dashCooldownPct || 0) / 100);
  return (window.GAME_CONFIG.DASH.cooldownMs / 1000) * (1 - reduction) * (boon.dashCooldownMult || 1);
};

AjunGame.Player.prototype.getDashInvulnSec = function () {
  var b = this.getBonus();
  var boon = this.getBoon();
  var dashLv = AjunGame.Save ? AjunGame.Save.getUpgradeLevel('dash_mastery') : 0;
  return (window.GAME_CONFIG.DASH.invulnMs / 1000) * (1 + (b.invulnBonusPct || 0) / 100) + dashLv * 0.06 + (boon.invulnBonusSec || 0);
};

AjunGame.Player.prototype.spawnDust = function (x, y, count, color, spreadY) {
  for (var i = 0; i < count; i++) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 28,
      y: y,
      vx: (Math.random() - 0.5) * 165,
      vy: -Math.random() * (spreadY || 110) - 20,
      size: 4 + Math.random() * 5.5,
      life: 0.25 + Math.random() * 0.22,
      maxLife: 0.47,
      color: color || '#f3ebd8'
    });
  }
};

AjunGame.Player.prototype.spawnPopup = function (x, y, text, color, scale) {
  this.popups.push({
    x: x, y: y, vy: -82, text: text,
    color: color || '#fff9db', life: 0.72, maxLife: 0.72, scale: scale || 1
  });
};

AjunGame.Player.prototype.spawnAttackSparks = function (cx, cy, dir, count, customColor) {
  var primary = customColor || (this.character && this.character.primaryColor) || '#ff922b';
  var accent = (this.character && this.character.accentColor) || '#fff3bf';
  for (var i = 0; i < count; i++) {
    var ang = (Math.random() - 0.5) * 2.0;
    var spd = 125 + Math.random() * 215;
    this.particles.push({
      kind: i % 2 === 0 ? 'star' : 'dot',
      x: cx + dir * (16 + Math.random() * 28),
      y: cy + (Math.random() - 0.5) * 38,
      vx: Math.cos(ang) * spd * dir,
      vy: Math.sin(ang) * spd - 35,
      size: i % 2 === 0 ? 5.5 + Math.random() * 4.5 : 3.2 + Math.random() * 3.5,
      life: 0.24 + Math.random() * 0.16,
      maxLife: 0.4,
      color: i % 3 === 0 ? '#fffdf4' : (i % 2 === 0 ? accent : primary)
    });
  }
};

AjunGame.Player.prototype.spawnDashStreaks = function (cx, cy, dir) {
  var primary = (this.character && this.character.primaryColor) || '#38bdf8';
  var accent = (this.character && this.character.accentColor) || '#e0f7ff';
  for (var i = 0; i < 8; i++) {
    this.particles.push({
      kind: 'streak',
      x: cx - dir * (4 + Math.random() * 18),
      y: cy + (Math.random() - 0.5) * 48,
      vx: -dir * (190 + Math.random() * 240),
      vy: (Math.random() - 0.5) * 26,
      size: 18 + Math.random() * 20,
      life: 0.22 + Math.random() * 0.12,
      maxLife: 0.34,
      color: i % 2 === 0 ? accent : primary
    });
  }
};

AjunGame.Player.prototype.spawnShockwave = function (cx, cy, maxRadius, color, label, damage, airborneForce) {
  this.shockwaves.push({
    x: cx, y: cy, radius: 14, maxRadius: maxRadius,
    life: 0.34, maxLife: 0.34,
    color: color || '#74c66b',
    damage: damage || 0,
    airborneForce: airborneForce || 0,
    hitSet: {}
  });
  if (label) this.spawnPopup(cx, cy - 28, label, color || '#fff9db', 1.0);
};

AjunGame.Player.prototype.spawnProjectile = function (kind, dmgOverride, colorOverride, vyOffset, radiusOverride) {
  var primary = colorOverride || (this.character && this.character.primaryColor) || '#339af0';
  var accent = (this.character && this.character.accentColor) || '#ffffff';
  var speed = kind === 'sound_wave' ? 680 : kind === 'flame_burst' ? 540 : kind === 'spell' ? 640 : 600;
  var radius = radiusOverride || (kind === 'spell' ? 28 : kind === 'energy_orb' ? 20 : 17);
  var dmg = dmgOverride || Math.round(this.getAttackDamageInfo(false, 'side').damage * 0.65);

  this.projectiles.push({
    kind: kind,
    x: this.x + this.w / 2 + this.facing * 32,
    y: this.y + this.h / 2 - 4,
    vx: this.facing * speed,
    vy: vyOffset || 0,
    facing: this.facing,
    radius: radius,
    damage: dmg,
    life: kind === 'sound_wave' || kind === 'spell' ? 0.72 : 0.78,
    maxLife: kind === 'sound_wave' || kind === 'spell' ? 0.72 : 0.78,
    primaryColor: primary,
    accentColor: accent,
    pierce: kind === 'sound_wave' || kind === 'spell' || kind === 'twin_wave',
    hitSet: {}
  });
};

AjunGame.Player.prototype.addLightningArc = function (x1, y1, x2, y2, color) {
  this.lightningArcs.push({
    x1: x1, y1: y1, x2: x2, y2: y2,
    color: color || '#ffe066', life: 0.22, maxLife: 0.22
  });
};

AjunGame.Player.prototype.takeDamage = function (amount, sourceX, camera) {
  if (this.invulnTimer > 0 || this.hurtInvulnTimer > 0 || this.hp <= 0) return false;

  // 집중 회복 취소
  this.isFocusing = false;
  this.focusTimer = 0;

  // 맥스웰 프리즘 빛 보호막 흡수
  if (this.prismShieldReady) {
    this.prismShieldReady = false;
    this.prismShieldCooldown = this.getBoon().shieldCooldown || 18;
    this.hurtInvulnTimer = 0.85;
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 96, '#74c0fc', '프리즘 방어!', 0, 0);
    if (camera) camera.addShake(5, 0.1);
    if (AjunGame.Sound) AjunGame.Sound.pogo();
    return false;
  }

  var dmg = Math.max(1, Math.round(amount));
  this.hp = Math.max(0, this.hp - dmg);
  this.hurtInvulnTimer = (window.GAME_CONFIG.PLAYER_BASE && window.GAME_CONFIG.PLAYER_BASE.hurtInvulnSec) || 1.15;
  var dir = (this.x + this.w / 2) >= sourceX ? 1 : -1;
  this.vx = dir * 280;
  this.vy = -310;
  this.grounded = false;
  this.spawnPopup(this.x + this.w / 2, this.y - 16, '-' + dmg, '#ff8787', 1.2);
  this.spawnDust(this.x + this.w / 2, this.y + this.h / 2, 10, '#ff8787', 160);
  if (camera) camera.addShake(7.5, 0.18);
  this.lastHitStop = 0.055;
  if (AjunGame.Sound) AjunGame.Sound.playerHurt();

  // 하데스식 죽음 거부 발동
  if (this.hp <= 0 && AjunGame.Save && AjunGame.Save.getRun().deathDefiancesLeft > 0) {
    AjunGame.Save.getRun().deathDefiancesLeft -= 1;
    var ratio = (window.GAME_CONFIG.ROGUELITE && window.GAME_CONFIG.ROGUELITE.deathDefianceHealRatio) || 0.5;
    this.hp = Math.round(this.maxHp * ratio);
    this.hurtInvulnTimer = 2.0;
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 180, '#ffd43b', '죽음 거부! 부활!', 22, 240);
    if (camera) camera.addShake(10, 0.25);
    if (AjunGame.Sound) AjunGame.Sound.deathDefiance();
    return false;
  }

  return true;
};

AjunGame.Player.prototype.startDash = function (input, camera) {
  var dCfg = window.GAME_CONFIG.DASH;
  if (this.dashCharges <= 0 || this.dashTimer > 0) return;

  this.isFocusing = false;
  this.focusTimer = 0;
  this.dashCharges -= 1;
  if (input.right.down && !input.left.down) this.dashDir = 1;
  else if (input.left.down && !input.right.down) this.dashDir = -1;
  else this.dashDir = this.facing;

  this.facing = this.dashDir;
  this.dashTimer = dCfg.durationMs / 1000;
  this.invulnTimer = this.getDashInvulnSec();
  if (this.getBoon().guaranteedCritAfterDash) {
    this.postDashCritTimer = 1.6;
  }
  this.afterimageTimer = 0;
  this.vx = this.dashDir * dCfg.speed;
  this.vy = 0;
  this.scaleX = 1.32;
  this.scaleY = 0.74;

  var dashColor = (this.character && this.character.primaryColor) || '#74c0fc';
  this.spawnDust(this.x + this.w / 2, this.y + this.h - 4, 8, dashColor, 85);
  this.spawnDashStreaks(this.x + this.w / 2, this.y + this.h / 2, this.dashDir);
  this.spawnPopup(this.x + this.w / 2, this.y - 12, this.getBonus().extraDashCharges ? '시간 도약!' : '무적!', dashColor, 0.92);
  if (camera) camera.addShake(3, 0.08);
  if (AjunGame.Sound) AjunGame.Sound.dash();
};

AjunGame.Player.prototype.castSoulSpell = function (camera, ctxHooks) {
  var cost = (window.GAME_CONFIG.SOUL && window.GAME_CONFIG.SOUL.spellCost) || 33;
  if (this.soul < cost) {
    this.spawnPopup(this.x + this.w / 2, this.y - 20, '에너지 부족!', '#74c0fc', 0.9);
    return false;
  }
  this.soul -= cost;
  this.isFocusing = false;
  this.focusTimer = 0;

  var id = this.character.id;
  var cx = this.x + this.w / 2;
  var cy = this.y + this.h / 2;
  var baseDmg = Math.round(this.getAttackDamageInfo(true, 'side').damage * 2.1);

  if (id === 'gramong') {
    this.spawnShockwave(cx, this.y + this.h, 240, '#74c66b', '만유인력 쿵!!', baseDmg, 360);
  } else if (id === 'tor') {
    var enemies = (ctxHooks && ctxHooks.getTargets) ? ctxHooks.getTargets() : [];
    var hitCount = 0;
    for (var i = 0; i < enemies.length && hitCount < 3; i++) {
      var t = enemies[i];
      if (!t.dead && Math.abs((t.x + t.w / 2) - cx) < 520) {
        this.addLightningArc(t.x + t.w / 2, Math.max(0, t.y - 260), t.x + t.w / 2, t.y + t.h / 2, '#ffe066');
        if (ctxHooks.damageTarget) ctxHooks.damageTarget(t, baseDmg, this.facing, true, '⚡ 번개폭풍!');
        hitCount += 1;
      }
    }
    this.spawnShockwave(cx, cy, 170, '#ffe066', '패러데이 낙뢰!', baseDmg * 0.7, 180);
  } else if (id === 'lug') {
    this.spawnProjectile('spell', baseDmg, '#ffd43b', 0, 34);
    this.spawnShockwave(cx, cy, 140, '#ffe066', '태양 프리즘!', Math.round(baseDmg * 0.6), 120);
  } else {
    // 키니 포함 기타 이데아: 초음속/특성 에너지 파동 발사!
    this.spawnProjectile('spell', baseDmg, this.character.primaryColor, 0, 30);
    this.spawnShockwave(cx, cy, 125, this.character.primaryColor, this.character.name + ' 필살기!', Math.round(baseDmg * 0.5), 140);
  }

  if (camera) camera.addShake(6.5, 0.16);
  if (AjunGame.Sound) AjunGame.Sound.spell();
  return true;
};

AjunGame.Player.prototype.startAttack = function (input) {
  var cCfg = window.GAME_CONFIG.COMBAT;
  var b = this.getBonus();
  var boon = this.getBoon();
  if (this.attackCooldown > 0) return;

  this.isFocusing = false;
  this.focusTimer = 0;

  if (!this.grounded && input.down && input.down.down) {
    this.attackDir = 'down';
  } else if (input.up && input.up.down) {
    this.attackDir = 'up';
  } else {
    this.attackDir = 'side';
  }

  this.attackTimer = cCfg.attackDurationMs / 1000;
  this.attackCooldown = this.getAttackCooldownSec();
  this.comboResetTimer = cCfg.comboWindowMs / 1000;
  this.attackHitSet = {};

  var currentCombo = this.comboStep;
  if (this.attackDir === 'side') {
    this.comboStep = (this.comboStep + 1) % 3;
  }

  if (currentCombo === 2 && b.comboEnlarge && this.attackDir === 'side') {
    this.enlargeTimer = 0.48;
    this.spawnPopup(this.x + this.w / 2, this.y - 26, '거대화!', '#fab005', 1.15);
  }

  this.slashVfx = {
    combo: currentCombo,
    dir: this.attackDir,
    duration: cCfg.attackDurationMs / 1000,
    timer: cCfg.attackDurationMs / 1000,
    facing: this.facing,
    radiusBonus: (b.rangeBonus || 0) * 0.4 + (this.enlargeTimer > 0 ? 18 : 0) + (boon.finisherRadiusBonus && currentCombo === 2 ? boon.finisherRadiusBonus * 0.5 : 0),
    color: this.getWeapon().slashColor || (this.character && this.character.primaryColor)
  };

  if (this.attackDir === 'side' && b.projectile) {
    this.spawnProjectile(b.projectile);
  }
  if (this.attackDir === 'side' && boon.twinWave) {
    var waveDmg = Math.round(this.getAttackDamageInfo(false, 'side').damage * (boon.waveDamageRatio || 0.55));
    this.spawnProjectile('twin_wave', waveDmg, '#339af0', 0, 18);
  }
  if (b.magnetRadius) {
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 118, '#9775fa', null, 0, 0);
  }

  this.spawnAttackSparks(this.x + this.w / 2, this.y + this.h / 2, this.facing, currentCombo === 2 ? 9 : 5);
  this.scaleX = this.attackDir === 'side' ? 1.14 : 0.9;
  this.scaleY = this.attackDir === 'side' ? 0.9 : 1.14;
  if (AjunGame.Sound) AjunGame.Sound.attack(currentCombo);
};

AjunGame.Player.prototype.getAttackHitbox = function () {
  var cCfg = window.GAME_CONFIG.COMBAT;
  var range = this.getAttackRange();
  if (this.attackDir === 'down') {
    return { x: this.x - 24, y: this.y + this.h - 14, w: this.w + 48, h: 78 };
  }
  if (this.attackDir === 'up') {
    return { x: this.x - 20, y: this.y - 72, w: this.w + 40, h: 86 };
  }
  var h = cCfg.attackHeight + (this.enlargeTimer > 0 ? 30 : 0);
  var rx = this.facing === 1 ? this.x + this.w - 10 : this.x + 10 - range;
  var ry = this.y + (this.h - h) / 2;
  return { x: rx, y: ry, w: range, h: h };
};

AjunGame.Player.prototype.update = function (dt, input, camera, combatHooks) {
  var pCfg = window.GAME_CONFIG.PHYSICS;
  var b = this.getBonus();
  var boon = this.getBoon();
  var gravMult = (this.world.theme && this.world.theme.gravityMultiplier) || 1.0;

  this.animTime += dt;
  this.wasGrounded = this.grounded;
  var prevVy = this.vy;

  this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 15);
  this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 15);

  if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
  if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
  if (this.comboResetTimer > 0) {
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer === 0) this.comboStep = 0;
  }
  if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
  if (this.hurtInvulnTimer > 0) this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
  if (this.enlargeTimer > 0) this.enlargeTimer = Math.max(0, this.enlargeTimer - dt);
  if (this.postDashCritTimer > 0) this.postDashCritTimer = Math.max(0, this.postDashCritTimer - dt);
  if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

  // 맥스웰 프리즘 보호막 재충전
  if (boon.shieldCooldown > 0 && !this.prismShieldReady) {
    this.prismShieldCooldown -= dt;
    if (this.prismShieldCooldown <= 0) {
      this.prismShieldReady = true;
      this.spawnPopup(this.x + this.w / 2, this.y - 24, '보호막 충전!', '#74c0fc', 0.9);
    }
  }

  // 회피 충전
  var dashCdSec = this.getDashCooldownSec();
  if (this.dashCharges < this.maxDashCharges) {
    this.dashRechargeTimer += dt;
    if (this.dashRechargeTimer >= dashCdSec) {
      this.dashRechargeTimer = 0;
      this.dashCharges += 1;
    }
  } else {
    this.dashRechargeTimer = 0;
  }

  // 할로우나이트풍 집중 회복 (Q/H 유지 또는 탭 -> 자동 0.5초 집중)
  var soulCfg = window.GAME_CONFIG.SOUL;
  if (input.focus && input.focus.pressed) {
    if (this.soul >= soulCfg.healCost && this.hp < this.maxHp && this.grounded && !this.isFocusing) {
      this.isFocusing = true;
      this.focusTimer = soulCfg.healChannelSec;
      this.vx = 0;
      if (AjunGame.Sound) AjunGame.Sound.focusStart();
    } else if (this.hp >= this.maxHp) {
      this.spawnPopup(this.x + this.w / 2, this.y - 18, '체력 가득!', '#69db7c', 0.85);
    } else if (this.soul < soulCfg.healCost) {
      this.spawnPopup(this.x + this.w / 2, this.y - 18, '에너지 부족!', '#74c0fc', 0.85);
    }
  }
  if (this.isFocusing) {
    this.vx *= 0.7;
    this.focusTimer -= dt;
    if (Math.abs(input.left.down ? -1 : (input.right.down ? 1 : 0)) > 0 || input.jump.pressed || input.dash.pressed) {
      this.isFocusing = false;
      this.focusTimer = 0;
    } else if (this.focusTimer <= 0) {
      this.isFocusing = false;
      if (this.soul >= soulCfg.healCost) {
        this.soul -= soulCfg.healCost;
        var healed = Math.min(this.maxHp - this.hp, soulCfg.healAmount);
        this.hp += healed;
        this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 92, '#ffe066', '+' + healed + ' 회복!', 0, 0);
        if (AjunGame.Sound) AjunGame.Sound.focusHeal();
      }
    }
  }

  // 필살기 / 회피 / 공격
  if (input.spell && input.spell.pressed) {
    this.castSoulSpell(camera, combatHooks);
  }
  if (input.dash.pressed) {
    this.startDash(input, camera);
  }
  if (input.attack.pressed) {
    this.startAttack(input);
  }

  // 점프 버퍼 + 코요테
  if (input.jump.pressed) this.jumpBufferTimer = pCfg.jumpBufferMs / 1000;
  else if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

  if (this.grounded) {
    this.coyoteTimer = pCfg.coyoteTimeMs / 1000;
    this.airJumpsLeft = this.maxAirJumps;
  } else if (this.coyoteTimer > 0) {
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
  }

  // 이동 / 회피 속도 계산
  if (this.dashTimer > 0) {
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.vx = this.dashDir * window.GAME_CONFIG.DASH.speed;
    this.vy = 0;
    this.afterimageTimer -= dt;
    if (this.afterimageTimer <= 0) {
      this.afterimageTimer = window.GAME_CONFIG.DASH.afterimageIntervalMs / 1000;
      this.afterimages.push({
        x: this.x, y: this.y, facing: this.facing,
        life: 0.28, maxLife: 0.28, hitSet: {}
      });
    }
    if (this.dashTimer === 0) this.vx *= 0.45;
  } else if (!this.isFocusing) {
    var moveDir = 0;
    if (input.left.down) moveDir -= 1;
    if (input.right.down) moveDir += 1;

    var maxSpeed = this.getMoveSpeed();
    var accel = this.grounded ? pCfg.moveAccel : pCfg.airAccel * (boon.airControlMult || 1);
    var friction = this.grounded ? pCfg.groundFriction : pCfg.airFriction;

    if (moveDir !== 0) {
      this.vx += moveDir * accel * dt;
      this.facing = moveDir;
      if (Math.abs(this.vx) > maxSpeed) this.vx = moveDir * maxSpeed;
    } else {
      if (this.vx > 0) this.vx = Math.max(0, this.vx - friction * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + friction * dt);
    }

    var jumpSpd = this.getJumpSpeed();
    if (input.down && input.down.down && this.grounded && this.standingOnPlatform && this.jumpBufferTimer > 0) {
      this.dropThroughTimer = 0.24;
      this.y += 4;
      this.grounded = false;
      this.standingOnPlatform = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.vy = 95;
    } else if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -jumpSpd;
      this.grounded = false;
      this.standingOnPlatform = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.scaleX = 0.78;
      this.scaleY = 1.24;
      this.spawnDust(this.x + this.w / 2, this.y + this.h - 2, 6, '#f1e7cf', 70);
      if (AjunGame.Sound) AjunGame.Sound.jump();
    } else if (this.jumpBufferTimer > 0 && !this.grounded && this.airJumpsLeft > 0) {
      this.airJumpsLeft -= 1;
      this.vy = -jumpSpd * 0.94;
      this.jumpBufferTimer = 0;
      this.scaleX = 0.8;
      this.scaleY = 1.22;
      this.spawnShockwave(this.x + this.w / 2, this.y + this.h, 58, '#5ec8f8', '2단 점프!', 0, 0);
      if (AjunGame.Sound) AjunGame.Sound.jump();
    }

    if (input.jump.released && this.vy < -180) {
      this.vy *= pCfg.variableJumpCut;
    }

    this.vy = Math.min(pCfg.maxFallSpeed, this.vy + pCfg.gravity * gravMult * dt);
  }

  // 가로 이동 및 단단한 지형 충돌
  this.x += this.vx * dt;
  this.x = Math.max(16, Math.min(this.world.width - this.w - 16, this.x));

  var i, s;
  for (i = 0; i < this.world.solids.length; i++) {
    s = this.world.solids[i];
    if (this.x < s.x + s.w && this.x + this.w > s.x && this.y < s.y + s.h && this.y + this.h > s.y) {
      if (this.vx > 0) { this.x = s.x - this.w; this.vx = 0; }
      else if (this.vx < 0) { this.x = s.x + s.w; this.vx = 0; }
    }
  }

  // 세로 이동 및 바닥 / 일방통행 발판
  var prevBottom = this.y + this.h;
  this.y += this.vy * dt;
  this.grounded = false;
  this.standingOnPlatform = false;

  for (i = 0; i < this.world.solids.length; i++) {
    s = this.world.solids[i];
    if (this.x < s.x + s.w && this.x + this.w > s.x && this.y < s.y + s.h && this.y + this.h > s.y) {
      if (this.vy >= 0 && prevBottom <= s.y + 18) {
        this.y = s.y - this.h; this.vy = 0; this.grounded = true;
      } else if (this.vy < 0) {
        this.y = s.y + s.h; this.vy = 0;
      }
    }
  }
  if (this.vy >= 0 && this.dropThroughTimer <= 0) {
    for (i = 0; i < this.world.platforms.length; i++) {
      var p = this.world.platforms[i];
      if (this.x + this.w - 8 > p.x && this.x + 8 < p.x + p.w) {
        if (prevBottom <= p.y + 12 && this.y + this.h >= p.y) {
          this.y = p.y - this.h; this.vy = 0; this.grounded = true; this.standingOnPlatform = true;
        }
      }
    }
  }

  // 착지 피드백 + 그라몽/뉴턴 착지 충격파
  if (!this.wasGrounded && this.grounded) {
    this.scaleX = 1.22;
    this.scaleY = 0.82;
    this.spawnDust(this.x + this.w / 2, this.y + this.h - 2, 6, '#f1e7cf', 55);
    if ((b.landingShockwave || boon.landingShockwave) && prevVy > 320) {
      var swDmg = (b.landingShockwave ? 14 : 0) + (boon.shockwaveDamage || 0);
      var swRad = Math.max(b.landingShockwave ? 138 : 0, boon.shockwaveRadius || 120);
      this.spawnShockwave(this.x + this.w / 2, this.y + this.h - 2, swRad, '#74c66b', '중력 쿵!', swDmg, boon.airborneForce || 240);
      if (camera) camera.addShake(5.5, 0.12);
    }
    if (AjunGame.Sound) AjunGame.Sound.land();
  }

  // 애니메이션 상태 판별 (4동작 스트립)
  if (this.attackTimer > 0) this.animState = 'attack';
  else if (!this.grounded) this.animState = 'jump';
  else if (Math.abs(this.vx) > 25 || this.dashTimer > 0) this.animState = 'run';
  else this.animState = 'idle';

  var self = this;

  // 근접 4방향 공격 판정 (허수아비 + 몬스터 + 보스)
  if (this.attackTimer > 0) {
    var box = this.getAttackHitbox();
    // 1) 연습 허수아비
    (this.world.dummies || []).forEach(function (d) {
      if (self.attackHitSet[d.id]) return;
      if (box.x < d.x + d.w && box.x + box.w > d.x && box.y < d.y + d.h && box.y + box.h > d.y) {
        self.attackHitSet[d.id] = true;
        AjunGame.ChamberBuilder.hitDummy(d, self.facing);
        var info = self.getAttackDamageInfo(self.comboStep === 0 && self.attackDir === 'side', self.attackDir);
        self.spawnAttackSparks(d.x + d.w / 2, d.y + 34, self.facing, info.isCrit ? 10 : 7, info.isCrit ? '#ffe066' : null);
        self.spawnPopup(d.x + d.w / 2, d.y - 12, info.damage + (info.isCrit ? ' 치명!' : '!'), info.isCrit ? '#ffe066' : '#fff3bf', info.isCrit ? 1.25 : 1.0);
        if (self.attackDir === 'down') {
          self.vy = -pCfg.pogoBounceSpeed;
          self.airJumpsLeft = Math.max(self.airJumpsLeft, self.maxAirJumps);
          self.spawnPopup(self.x + self.w / 2, self.y + self.h - 4, '포고!', '#63e6be', 1.0);
          self.gainSoul(soulCfg.gainPerPogo);
          if (AjunGame.Sound) AjunGame.Sound.pogo();
        } else {
          self.gainSoul(soulCfg.gainPerHit);
          if (AjunGame.Sound) info.isCrit ? AjunGame.Sound.crit() : AjunGame.Sound.hit();
        }
        if (camera) camera.addShake(info.isCrit ? 5.5 : 3.5, 0.08);
      }
    });

    // 2) 몬스터 & 보스 타격
    var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
    targets.forEach(function (t) {
      if (t.dead || self.attackHitSet[t.id]) return;
      if (box.x < t.x + t.w && box.x + box.w > t.x && box.y < t.y + t.h && box.y + box.h > t.y) {
        self.attackHitSet[t.id] = true;
        var isFin = self.comboStep === 0 && self.attackDir === 'side';
        var info = self.getAttackDamageInfo(isFin, self.attackDir);
        var kbMult = boon.knockbackMult || 1;
        combatHooks.damageTarget(t, info.damage, self.facing * kbMult, info.isCrit, null, self.attackDir);

        if (self.attackDir === 'down') {
          self.vy = -pCfg.pogoBounceSpeed;
          self.airJumpsLeft = Math.max(self.airJumpsLeft, self.maxAirJumps);
          self.spawnPopup(self.x + self.w / 2, self.y + self.h - 4, '포고!', '#63e6be', 1.02);
          self.gainSoul(soulCfg.gainPerPogo);
          if (AjunGame.Sound) AjunGame.Sound.pogo();
        } else {
          self.gainSoul(soulCfg.gainPerHit);
          if (AjunGame.Sound) info.isCrit ? AjunGame.Sound.crit() : AjunGame.Sound.hit();
        }

        self.lastHitStop = info.isCrit || isFin ? 0.042 : 0.025;
        self.spawnAttackSparks(t.x + t.w / 2, t.y + t.h / 2, self.facing, info.isCrit ? 11 : 7, info.isCrit ? '#ffe066' : null);

        // 또르 / 패러데이 연쇄 번개
        var boltDmg = (b.lightningBonus || 0) + (boon.chainLightning ? boon.lightningDamage : 0);
        if (boltDmg > 0) {
          var chains = boon.chainLightning ? boon.lightningChains : 1;
          var chained = 0;
          for (var ti = 0; ti < targets.length && chained < chains; ti++) {
            var nt = targets[ti];
            if (nt.dead || nt.id === t.id) continue;
            var dist = Math.hypot((nt.x + nt.w / 2) - (t.x + t.w / 2), (nt.y + nt.h / 2) - (t.y + t.h / 2));
            if (dist < (boon.lightningRange || 190)) {
              self.addLightningArc(t.x + t.w / 2, t.y + t.h / 2, nt.x + nt.w / 2, nt.y + nt.h / 2, '#ffe066');
              combatHooks.damageTarget(nt, boltDmg, self.facing * 0.4, false, '⚡ ' + boltDmg);
              chained += 1;
            }
          }
          if (chained === 0 && b.lightningBonus) {
            combatHooks.damageTarget(t, b.lightningBonus, 0, false, '⚡ +' + b.lightningBonus);
          }
        }

        // 줄 3타 불꽃 폭발
        if (isFin && boon.combo3FireBurst) {
          self.spawnShockwave(t.x + t.w / 2, t.y + t.h / 2, boon.burstRadius || 110, '#ff6b6b', '열 폭발!', boon.burstDamage || 20, 120);
        }

        // 러더퍼드 치명타 원자핵 산란
        if (info.isCrit && boon.critScatterCount > 0) {
          for (var si = 0; si < boon.critScatterCount; si++) {
            var ang = (si - 1) * 0.45;
            self.projectiles.push({
              kind: 'energy_orb',
              x: t.x + t.w / 2, y: t.y + t.h / 2,
              vx: Math.cos(ang) * 440 * self.facing,
              vy: Math.sin(ang) * 240 - 120,
              facing: self.facing, radius: 11, damage: boon.scatterDamage || 11,
              life: 0.48, maxLife: 0.48, primaryColor: '#e64980', accentColor: '#ffdeeb',
              pierce: false, hitSet: (function (id) { var o = {}; o[id] = true; return o; })(t.id)
            });
          }
        }
        if (camera) camera.addShake(info.isCrit || isFin ? 5.8 : 3.2, 0.09);
      }
    });
  }

  // 투사체 업데이트
  this.projectiles = this.projectiles.filter(function (pr) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;

    var alive = true;
    var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
    for (var ti = 0; ti < targets.length; ti++) {
      var t = targets[ti];
      if (t.dead || pr.hitSet[t.id]) continue;
      if (pr.x + pr.radius > t.x && pr.x - pr.radius < t.x + t.w && pr.y + pr.radius > t.y && pr.y - pr.radius < t.y + t.h) {
        pr.hitSet[t.id] = true;
        combatHooks.damageTarget(t, pr.damage, pr.facing * 0.7, pr.kind === 'spell');
        self.spawnAttackSparks(pr.x, pr.y, pr.facing, 6, pr.primaryColor);
        self.gainSoul(8);
        if (camera) camera.addShake(pr.kind === 'spell' ? 5 : 2.5, 0.06);
        if (AjunGame.Sound) AjunGame.Sound.hit();
        if (!pr.pierce) { alive = false; break; }
      }
    }
    return alive && pr.life > 0 && pr.x > -40 && pr.x < self.world.width + 40;
  });

  // 충격파 업데이트
  this.shockwaves = this.shockwaves.filter(function (sw) {
    sw.life -= dt;
    var prog = 1 - sw.life / sw.maxLife;
    sw.radius = 12 + (sw.maxRadius - 12) * Math.min(1, prog);
    if (sw.damage > 0 && combatHooks && combatHooks.getTargets) {
      combatHooks.getTargets().forEach(function (t) {
        if (t.dead || sw.hitSet[t.id]) return;
        var dist = Math.abs((t.x + t.w / 2) - sw.x);
        if (dist <= sw.radius && Math.abs((t.y + t.h) - sw.y) < 130) {
          sw.hitSet[t.id] = true;
          var dir = (t.x + t.w / 2) >= sw.x ? 1 : -1;
          combatHooks.damageTarget(t, sw.damage, dir * 0.9, false);
          if (sw.airborneForce && !t.isBoss) t.vy = -sw.airborneForce;
        }
      });
    }
    return sw.life > 0;
  });

  // 아인슈타인 잔상 피해 & 슬로우
  this.afterimages = this.afterimages.filter(function (a) {
    a.life -= dt;
    if (boon.dashAfterimageDamage > 0 && combatHooks && combatHooks.getTargets) {
      combatHooks.getTargets().forEach(function (t) {
        if (t.dead || a.hitSet[t.id]) return;
        if (a.x < t.x + t.w && a.x + self.w > t.x && a.y < t.y + t.h && a.y + self.h > t.y) {
          a.hitSet[t.id] = true;
          combatHooks.damageTarget(t, boon.dashAfterimageDamage, a.facing * 0.3, false, '시공간 ' + boon.dashAfterimageDamage);
          t.slowTimer = Math.max(t.slowTimer || 0, boon.slowDuration || 2.0);
        }
      });
    }
    return a.life > 0;
  });

  if (this.slashVfx) {
    this.slashVfx.timer -= dt;
    if (this.slashVfx.timer <= 0) this.slashVfx = null;
  }
  this.lightningArcs = this.lightningArcs.filter(function (l) { l.life -= dt; return l.life > 0; });
  this.particles = this.particles.filter(function (pt) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.kind !== 'streak') pt.vy += (pt.kind === 'star' ? 180 : 420) * dt;
    pt.life -= dt;
    return pt.life > 0;
  });
  this.popups = this.popups.filter(function (pop) {
    pop.y += pop.vy * dt; pop.vy *= 0.94; pop.life -= dt;
    return pop.life > 0;
  });
};

AjunGame.Player.prototype.getDashCooldownRatio = function () {
  if (this.dashCharges >= this.maxDashCharges) return 0;
  return 1 - Math.min(1, this.dashRechargeTimer / this.getDashCooldownSec());
};
