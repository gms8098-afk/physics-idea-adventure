/**
 * 플레이어 캐릭터 물리 · 할로우나이트 4방향 전투(포고) · 컵헤드 핑크 패리 · 하데스 완벽 회피
 * - 공격/회피 선입력 버퍼, 차지 강타, 대시 베기, 콤보 카운터, 10종 캐릭터 고유 필살기
 * - 8종 무기 고유 퍽(관통·부메랑·초승달 검기·그로기) + 4종 듀오 시너지 축복 + 스테이지 기믹 상호작용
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
  this.standingPlatformRef = null;

  // 4방향 공격 · 버퍼 · 차지 · 대시 베기 · 콤보
  this.attackTimer = 0;
  this.attackCooldown = 0;
  this.attackDir = 'side'; // 'side' | 'up' | 'down'
  this.attackBufferTimer = 0;
  this.dashBufferTimer = 0;
  this.dashStrikeWindow = 0;
  this.activeAttackIsDash = false;
  this.activeAttackIsCharge = false;
  this.chargeTimer = 0;
  this.chargeReady = false;
  this.comboStep = 0;
  this.comboResetTimer = 0;
  this.comboCount = 0;
  this.comboTimer = 0;
  this.pogoStreak = 0;
  this.attackHitSet = {};
  this.slashVfx = null;

  // 집중 회복 (Hollow Knight Focus)
  this.focusTimer = 0;
  this.isFocusing = false;

  // 피격 무적 / 완벽 회피 / 아토미 거대화 / 아인슈타인 치명타 / 맥스웰 보호막 / 시간차 메아리
  this.hurtInvulnTimer = 0;
  this.perfectDodgeCooldown = 0;
  this.enlargeTimer = 0;
  this.atomScaleBonus = 1.0;
  this.activeAttackCombo = 0;
  this.timeEchoes = [];
  this.postDashCritTimer = 0;
  this.prismShieldReady = false;
  this.prismShieldCooldown = 0;

  // 회피(대시) · 2인 교대 태그 · 초유체 가속 · 공전 위성
  this.maxDashCharges = window.GAME_CONFIG.DASH.baseCharges;
  this.dashCharges = this.maxDashCharges;
  this.dashTimer = 0;
  this.dashDir = 1;
  this.dashRechargeTimer = 0;
  this.invulnTimer = 0;
  this.afterimageTimer = 0;
  this.afterimages = [];
  this.tagCooldown = 0;
  this.superfluidTimer = 0;
  this.orbitAngle = 0;
  this.orbitHitTimers = {};

  // 이펙트 목록
  this.projectiles = [];
  this.shockwaves = [];
  this.lightningArcs = [];
  this.particles = [];
  this.popups = [];

  // 애니메이션 (4×4 16프레임 멀티 애니메이터 + 1×4 하위 호환)
  this.scaleX = 1;
  this.scaleY = 1;
  this.animTime = 0;
  this.stepDustTimer = 0;
  this.animState = 'idle';
  this.animFrameIndex = 0;
  this.animator = (AjunGame.Animator && AjunGame.Animator.createController) ? AjunGame.Animator.createController() : null;
  this.landAnimTimer = 0;
  this.skidTimer = 0;
  this.castAnimTimer = 0;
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

AjunGame.Player.prototype.getWeaponPerk = function () {
  var w = this.getWeapon();
  return (w && w.perk) || {};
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
  this.atomScaleBonus = 1.0;
  this.timeEchoes = [];
  this.applyStats(true);
  this.spawnDust(this.x + this.w / 2, this.y + this.h / 2, 12, charData.primaryColor || '#5ec8f8', 150);
  this.spawnPopup(this.x + this.w / 2, this.y - 16, charData.name + ' 등장!', charData.accentColor || '#fff9db', 1.15);
  if (AjunGame.Sound) AjunGame.Sound.ui();
};

AjunGame.Player.prototype.gainSoul = function (amount) {
  var maxSoul = (window.GAME_CONFIG.SOUL && window.GAME_CONFIG.SOUL.max) || 100;
  var mult = (this.getWeaponPerk().soulMult || 1) * (this.character && this.character.id === 'enos' ? 1.5 : 1);
  this.soul = Math.min(maxSoul, this.soul + amount * mult);
};

AjunGame.Player.prototype.addComboHit = function (hits) {
  var n = hits || 1;
  var decay = (window.GAME_CONFIG.COMBAT && window.GAME_CONFIG.COMBAT.comboDecaySec) || 3.2;
  this.comboCount += n;
  this.comboTimer = decay;
  if (AjunGame.Save && AjunGame.Save.recordCombo) AjunGame.Save.recordCombo(this.comboCount);
  if (this.comboCount >= 25) return 1.3;
  if (this.comboCount >= 12) return 1.2;
  if (this.comboCount >= 5) return 1.1;
  return 1.0;
};

AjunGame.Player.prototype.getComboMultiplier = function () {
  if (this.comboCount >= 25) return 1.3;
  if (this.comboCount >= 12) return 1.2;
  if (this.comboCount >= 5) return 1.1;
  return 1.0;
};

AjunGame.Player.prototype.getMoveSpeed = function () {
  var b = this.getBonus();
  var boon = this.getBoon();
  var sf = this.superfluidTimer > 0 ? 1.25 : 1.0;
  return window.GAME_CONFIG.PHYSICS.maxRunSpeed * (1 + (b.moveSpeedPct || 0) / 100) * (boon.moveSpeedMult || 1) * sf;
};

AjunGame.Player.prototype.getJumpSpeed = function () {
  var boon = this.getBoon();
  return window.GAME_CONFIG.PHYSICS.jumpSpeed * (boon.jumpForceMult || 1);
};

AjunGame.Player.prototype.getChargeRatio = function () {
  var th = (window.GAME_CONFIG.COMBAT && window.GAME_CONFIG.COMBAT.chargeThresholdSec) || 0.42;
  return Math.min(1, this.chargeTimer / Math.max(0.05, th));
};

AjunGame.Player.prototype.getAttackDamageInfo = function (isFinisher, dir) {
  var b = this.getBonus();
  var w = this.getWeapon();
  var wp = this.getWeaponPerk();
  var boon = this.getBoon();
  var charId = (this.character && this.character.id) || 'kini';
  var atkLv = AjunGame.Save ? AjunGame.Save.getUpgradeLevel('attack_power') : 0;

  var dmg = window.GAME_CONFIG.COMBAT.baseDamage + (b.attack || 0) + (w.damageBonus || 0) + atkLv * 4 + (boon.attackDamageBonus || 0);
  if (isFinisher) dmg += 6;
  if (isFinisher && b.comboEnlarge) dmg += 12;
  if (charId === 'kini') {
    var speedRatio = Math.min(1, Math.abs(this.vx) / 420);
    dmg *= (1 + speedRatio * 0.3);
  }
  if (this.activeAttackIsCharge) dmg *= 2.1;
  else if (this.activeAttackIsDash) dmg *= (1.35 + (wp.dashStrikeBonus || 0));

  if (!this.grounded && (boon.airAttackMult > 1 || boon.fallingBonusDamage > 0)) {
    dmg = dmg * (boon.airAttackMult || 1) + (this.vy > 40 ? (boon.fallingBonusDamage || 0) : 0);
  }
  dmg *= (boon.attackDamageMult || 1) * this.getComboMultiplier();
  if (dir === 'down') dmg *= 1.05;

  var critChance = (window.GAME_CONFIG.COMBAT.critChance || 0.1) + (boon.critChanceBonus || 0) + (wp.critChanceBonus || 0);
  var isCrit = this.postDashCritTimer > 0 || this.activeAttackIsCharge || Math.random() < critChance;
  if (isCrit) {
    var cMult = (window.GAME_CONFIG.COMBAT.critMult || 1.65) + ((this.postDashCritTimer > 0 && wp.dashStrikeBonus) ? wp.dashStrikeBonus : 0);
    dmg *= cMult;
    if (this.postDashCritTimer > 0) this.postDashCritTimer = 0;
  }
  return { damage: Math.max(1, Math.round(dmg)), isCrit: isCrit };
};

AjunGame.Player.prototype.getAttackRange = function () {
  var b = this.getBonus();
  var w = this.getWeapon();
  var boon = this.getBoon();
  var charId = (this.character && this.character.id) || 'kini';
  var enlargeBonus = this.enlargeTimer > 0 ? Math.max(32, Math.round((this.atomScaleBonus - 1) * 105)) : 0;
  var lugBeamBonus = (charId === 'lug' && this.attackDir === 'side') ? 135 : 0;
  var finBonus = (this.comboStep === 0 ? (boon.finisherRadiusBonus || 0) : 0);
  var chargeBonus = this.activeAttackIsCharge ? 48 : (this.activeAttackIsDash ? 36 : 0);
  return window.GAME_CONFIG.COMBAT.attackRange + (b.rangeBonus || 0) + (w.rangeBonus || 0) + (boon.attackRangeBonus || 0) + enlargeBonus + lugBeamBonus + finBonus + chargeBonus;
};

AjunGame.Player.prototype.getAttackCooldownSec = function () {
  var b = this.getBonus();
  var w = this.getWeapon();
  var sf = this.superfluidTimer > 0 ? 1.25 : 1.0;
  var speedMult = (1 + (b.attackSpeedPct || 0) / 100) * sf;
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

AjunGame.Player.prototype.triggerPhysicsReaction = function (target, physicsTags, baseDamage, camera, combatHooks, overrideElementTag) {
  if (!target || target.dead || !AjunGame.Reactions) return null;
  if ((target.reactionCooldown || 0) > 0) return null;

  var elTag = overrideElementTag || AjunGame.Reactions.getTargetElementTag(target, this.world && this.world.bossData);
  var rx = AjunGame.Reactions.evaluate(physicsTags, elTag);
  if (!rx) return null;

  target.reactionCooldown = 1.2;
  var boon = this.getBoon();
  var rxMult = boon.reactionBonusMult || 1.0;
  var cx = target.x + target.w / 2;
  var cy = target.y + target.h / 2;
  var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
  var wp = this.getWeaponPerk();

  if (rx.id === 'ignition') {
    var igDmg = Math.round((Math.round(baseDamage * (rx.bonusMult || 0.6)) + 18) * rxMult);
    this.spawnShockwave(cx, cy, rx.radius || 170, rx.color, '폭명기 점화!!', igDmg, 200, 'flame');
    target.burnTimer = Math.max(target.burnTimer || 0, 3.2);
    target.burnTick = target.burnTick > 0 ? target.burnTick : 0.45;
    target.burnDmg = Math.max(target.burnDmg || 0, 8);
    if (combatHooks && combatHooks.damageTarget) {
      combatHooks.damageTarget(target, igDmg, this.facing * 0.8, true, '폭명기 +' + igDmg);
    }
    if (camera) camera.addShake(7.5, 0.16);
  } else if (rx.id === 'overload') {
    var ovDmg = Math.round((Math.round(baseDamage * (rx.bonusMult || 0.45)) + 12) * rxMult);
    var chains = (rx.chains || 3) + (wp.chainBonus || 0);
    var done = 0;
    for (var oi = 0; oi < targets.length && done < chains; oi++) {
      var nt = targets[oi];
      if (!nt || nt.dead || nt.spawnDelay > 0) continue;
      if (Math.hypot((nt.x + nt.w / 2) - cx, (nt.y + nt.h / 2) - cy) <= 280) {
        this.addLightningArc(cx, cy, nt.x + nt.w / 2, nt.y + nt.h / 2, rx.color);
        if (combatHooks && combatHooks.damageTarget) {
          combatHooks.damageTarget(nt, ovDmg, this.facing * 0.4, false, '과부하 ' + ovDmg);
        }
        if (!nt.isBoss) nt.stunTimer = Math.max(nt.stunTimer || 0, rx.stunSec || 0.7);
        done += 1;
      }
    }
    if (target.isBoss && AjunGame.Boss && AjunGame.Boss.addStagger) {
      AjunGame.Boss.addStagger((target.maxStagger || 100) * 0.2, this, null);
    }
    if (camera) camera.addShake(5.5, 0.12);
  } else if (rx.id === 'resonance') {
    var rsDmg = Math.round((Math.round(baseDamage * (rx.bonusMult || 0.55)) + 14) * rxMult);
    this.spawnShockwave(cx, cy, 165, rx.color, '공진 파쇄!!', rsDmg, 180, 'sonic');
    if (target.isBoss) {
      target.shieldActive = false;
      target.shieldTimer = 0;
      target.diamondArmor = false;
      if (AjunGame.Boss && AjunGame.Boss.addStagger) {
        AjunGame.Boss.addStagger((target.maxStagger || 100) * (rx.staggerBonus || 0.45), this, null);
      }
    }
    if (combatHooks && combatHooks.damageTarget) {
      combatHooks.damageTarget(target, rsDmg, this.facing * 0.6, true, '공진 +' + rsDmg, 'side', { shatterShield: true, armorPierce: true });
    }
    if (camera) camera.addShake(7, 0.15);
  } else if (rx.id === 'refract') {
    var rfDmg = Math.round((Math.round(baseDamage * (rx.bonusMult || 0.42)) + 10) * rxMult);
    var cnt = (rx.splitCount || 3) + (wp.refractBonus || 0);
    for (var ri = 0; ri < cnt; ri++) {
      var ang = ((ri - (cnt - 1) / 2) * 0.65) + (this.facing > 0 ? 0 : Math.PI);
      this.spawnProjectile('prism_lance', rfDmg, rx.color, 0, 14, {
        x: cx, y: cy,
        vx: Math.cos(ang) * 560,
        vy: Math.sin(ang) * 320 - 120,
        facing: Math.cos(ang) >= 0 ? 1 : -1,
        homing: true,
        life: 0.9,
        pierce: true
      });
    }
    this.spawnPopup(cx, target.y - 26, '프리즘 굴절!!', rx.color, 1.32);
  } else if (rx.id === 'magnet_lock') {
    var mlDmg = Math.round((Math.round(baseDamage * (rx.bonusMult || 0.45)) + 12) * rxMult);
    var rad = rx.pullRadius || 240;
    targets.forEach(function (et) {
      if (!et || et.dead || et.isBoss) return;
      var ex = et.x + et.w / 2;
      if (Math.hypot(ex - cx, (et.y + et.h / 2) - cy) <= rad) {
        et.x += (cx - ex) * 0.48;
        et.stunTimer = Math.max(et.stunTimer || 0, 0.45);
      }
    });
    if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) {
      AjunGame.Monsters.getProjectiles().forEach(function (pr) {
        if (Math.hypot(pr.x - cx, pr.y - cy) <= 160) pr.parried = true;
      });
    }
    if (AjunGame.Boss && AjunGame.Boss.getProjectiles) {
      AjunGame.Boss.getProjectiles().forEach(function (pr) {
        if (Math.hypot(pr.x - cx, pr.y - cy) <= 160) pr.parried = true;
      });
    }
    this.spawnShockwave(cx, cy, 175, rx.color, '금속 인력 봉쇄!!', mlDmg, 80, 'magnet');
  } else if (rx.id === 'superfluid') {
    this.superfluidTimer = Math.max(this.superfluidTimer, rx.speedBuffSec || 4.0);
    this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + 1);
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 130, rx.color, '초유체 가속!!', 0, 0, 'wind');
  }

  this.spawnPopup(cx, Math.max(40, target.y - 42), rx.name + '!!', rx.color, 1.32);
  if (AjunGame.Vfx) {
    AjunGame.Vfx.spawnBurst(cx, cy, rx.color, 46, 10);
    AjunGame.Vfx.spawnRing(cx, cy, 110, rx.color, 5);
  }
  if (AjunGame.Sound) AjunGame.Sound.crit();
  if (AjunGame.Save && AjunGame.Save.recordDiscovery) {
    AjunGame.Save.recordDiscovery('reaction', rx.id);
  }
  return rx;
};

AjunGame.Player.prototype.performTagSwitch = function (camera, combatHooks) {
  if (!AjunGame.Save || !AjunGame.Save.swapActiveAndPartner) return { ok: false, reason: 'no_save' };
  if (this.tagCooldown > 0) {
    this.spawnPopup(this.x + this.w / 2, this.y - 22, '교대 준비 ' + Math.ceil(this.tagCooldown) + '초', '#ffd43b', 0.9);
    return { ok: false, reason: 'cooldown', remaining: this.tagCooldown };
  }
  var partner = AjunGame.Save.getPartnerCharacter && AjunGame.Save.getPartnerCharacter();
  if (!partner) {
    this.spawnPopup(this.x + this.w / 2, this.y - 22, '파트너 없음!', '#adb5bd', 0.9);
    return { ok: false, reason: 'no_partner' };
  }

  var hpRatio = this.hp / Math.max(1, this.maxHp);
  var savedCombo = this.comboCount;
  var savedComboTimer = this.comboTimer;
  var res = AjunGame.Save.swapActiveAndPartner();
  if (!res || !res.active) return { ok: false, reason: 'swap_failed' };

  this.setCharacter(res.active);
  this.hp = Math.max(1, Math.min(this.maxHp, Math.round(hpRatio * this.maxHp)));
  this.comboCount = savedCombo;
  this.comboTimer = savedComboTimer;
  this.tagCooldown = (window.GAME_CONFIG.ROGUELITE && window.GAME_CONFIG.ROGUELITE.tagCooldownSec) || 6.0;
  this.invulnTimer = Math.max(this.invulnTimer, 0.45);

  var cx = this.x + this.w / 2;
  var cy = this.y + this.h / 2;
  var entryDmg = Math.max(12, Math.round(this.getAttackDamageInfo(false, 'side').damage * 0.9));
  var col = res.active.primaryColor || '#ffd43b';
  this.spawnShockwave(cx, cy, 175, col, res.active.name + ' 교대 등장!', 0, 0, 'nova');
  if (AjunGame.Vfx) {
    AjunGame.Vfx.spawnBurst(cx, cy, col, 48, 10);
    AjunGame.Vfx.triggerFlash(col, 0.18, 0.16);
  }
  if (camera) camera.addShake(5.5, 0.12);
  if (AjunGame.Sound) AjunGame.Sound.spell();

  var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
  var self = this;
  var wPhys = (this.getWeapon() && this.getWeapon().physicsTag) || null;
  targets.forEach(function (t) {
    if (!t || t.dead || t.spawnDelay > 0) return;
    if (Math.hypot((t.x + t.w / 2) - cx, (t.y + t.h / 2) - cy) <= 185) {
      if (combatHooks && combatHooks.damageTarget) {
        combatHooks.damageTarget(t, entryDmg, (t.x + t.w / 2 >= cx ? 1 : -1), false, '교대 ' + entryDmg);
      }
      self.triggerPhysicsReaction(t, [res.active.physicsTag, wPhys], entryDmg, camera, combatHooks);
    }
  });
  return { ok: true, active: res.active, partner: res.partner };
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
  var charId = (this.character && this.character.id) || 'kini';
  var cfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig(charId) : null;
  var primary = customColor || (cfg && cfg.primary) || (this.character && this.character.primaryColor) || '#ff922b';
  var secondary = (cfg && cfg.secondary) || (this.character && this.character.vfxSecondary) || '#ffe066';
  var accent = (cfg && cfg.accent) || (this.character && this.character.accentColor) || '#fff3bf';
  var pKind = (cfg && cfg.particleKind) || 'star';
  for (var i = 0; i < count; i++) {
    var ang = (Math.random() - 0.5) * 2.0;
    var spd = 125 + Math.random() * 215;
    var kind = i % 4 === 3 ? 'star' : (i % 5 === 4 ? 'dot' : pKind);
    var col = i % 3 === 0 ? accent : (i % 2 === 0 ? secondary : primary);
    this.particles.push({
      kind: kind,
      x: cx + dir * (16 + Math.random() * 28),
      y: cy + (Math.random() - 0.5) * 38,
      vx: Math.cos(ang) * spd * dir,
      vy: Math.sin(ang) * spd - (kind === 'flame_drop' ? 110 : kind === 'music_note' ? 80 : 35),
      size: kind === 'dot' ? 3.4 + Math.random() * 3 : (kind === 'apple' || kind === 'music_note' || kind === 'clock_gear' ? 6.5 + Math.random() * 3.5 : 5.5 + Math.random() * 4.5),
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      life: 0.28 + Math.random() * 0.22,
      maxLife: 0.5,
      color: col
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

AjunGame.Player.prototype.spawnShockwave = function (cx, cy, maxRadius, color, label, damage, airborneForce, style) {
  var swStyle = style || 'default';
  this.shockwaves.push({
    x: cx, y: cy, radius: 14, maxRadius: maxRadius,
    life: 0.34, maxLife: 0.34,
    color: color || '#74c66b',
    style: swStyle,
    damage: damage || 0,
    airborneForce: airborneForce || 0,
    hitSet: {}
  });
  if (AjunGame.Vfx) AjunGame.Vfx.spawnRing(cx, cy, maxRadius * 0.85, color || '#74c66b', 4);
  if (label) this.spawnPopup(cx, cy - 28, label, color || '#fff9db', 1.0);
};

AjunGame.Player.prototype.spawnProjectile = function (kind, dmgOverride, colorOverride, vyOffset, radiusOverride, opts) {
  opts = opts || {};
  var primary = colorOverride || (this.character && this.character.primaryColor) || '#339af0';
  var accent = (this.character && this.character.accentColor) || '#ffffff';
  var speed = opts.speed || (kind === 'sound_wave' ? 680 : kind === 'flame_burst' ? 540 : kind === 'spell' ? 640 : kind === 'boomerang' ? 560 : 600);
  var radius = radiusOverride || (kind === 'spell' ? 28 : kind === 'energy_orb' ? 20 : kind === 'parry_reflect' ? 20 : 17);
  var dmg = dmgOverride || Math.round(this.getAttackDamageInfo(false, 'side').damage * 0.65);

  var startX = opts.x != null ? opts.x : (this.x + this.w / 2 + this.facing * 32);
  var pr = {
    kind: kind,
    x: startX,
    y: opts.y != null ? opts.y : (this.y + this.h / 2 - 4),
    vx: opts.vx != null ? opts.vx : (this.facing * speed),
    vy: opts.vy != null ? opts.vy : (vyOffset || 0),
    facing: opts.facing || this.facing,
    radius: radius,
    damage: dmg,
    life: opts.life || (kind === 'sound_wave' || kind === 'spell' ? 0.72 : kind === 'boomerang' ? 1.15 : kind === 'parry_reflect' ? 1.4 : 0.78),
    maxLife: opts.life || (kind === 'sound_wave' || kind === 'spell' ? 0.72 : kind === 'boomerang' ? 1.15 : kind === 'parry_reflect' ? 1.4 : 0.78),
    primaryColor: primary,
    accentColor: accent,
    pierce: opts.pierce != null ? opts.pierce : (kind === 'sound_wave' || kind === 'spell' || kind === 'twin_wave' || kind === 'boomerang' || kind === 'crescent'),
    returning: kind === 'boomerang',
    originDir: opts.facing || this.facing,
    originX: opts.originX != null ? opts.originX : startX,
    echoBounces: opts.echoBounces || 0,
    teslaPulseTimer: opts.teslaPulseTimer != null ? opts.teslaPulseTimer : null,
    homing: Boolean(opts.homing),
    bouncesLeft: opts.bouncesLeft || 0,
    knockbackMult: opts.knockbackMult || 1,
    staggerBonus: opts.staggerBonus || 0,
    gravity: opts.gravity || 0,
    hitSet: opts.hitSet || {}
  };
  this.projectiles.push(pr);
  return pr;
};

AjunGame.Player.prototype.spawnOrbitalMeteors = function (cx, combatHooks) {
  var dmg = Math.max(18, Math.round(this.getAttackDamageInfo(true, 'side').damage * 1.1));
  for (var mi = -1; mi <= 1; mi++) {
    var mx = cx + mi * 110;
    this.spawnProjectile('orbital_meteor', dmg, '#ffd43b', 0, 20, {
      x: mx - 40,
      y: Math.max(40, this.world.groundY - 460 - Math.abs(mi) * 60),
      vx: 70,
      vy: 660,
      life: 1.0,
      pierce: false
    });
  }
  this.spawnPopup(cx, this.y - 38, '궤도 대폭격!', '#ffe066', 1.18);
  void combatHooks;
};

AjunGame.Player.prototype.addLightningArc = function (x1, y1, x2, y2, color) {
  this.lightningArcs.push({
    x1: x1, y1: y1, x2: x2, y2: y2,
    color: color || '#ffe066', life: 0.22, maxLife: 0.22
  });
};

AjunGame.Player.prototype.zapNearestEnemy = function (combatHooks, dmg, label) {
  if (!combatHooks || !combatHooks.getTargets) return;
  var cx = this.x + this.w / 2;
  var cy = this.y + this.h / 2;
  var targets = combatHooks.getTargets();
  var best = null;
  var bestDist = 420;
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.dead) continue;
    var d = Math.hypot((t.x + t.w / 2) - cx, (t.y + t.h / 2) - cy);
    if (d < bestDist) { bestDist = d; best = t; }
  }
  if (best) {
    this.addLightningArc(cx, cy, best.x + best.w / 2, best.y + best.h / 2, '#b197fc');
    if (combatHooks.damageTarget) combatHooks.damageTarget(best, dmg, this.facing * 0.5, true, label || ('번개 ' + dmg));
    if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(best.x + best.w / 2, best.y + best.h / 2, '#ffe066', 28, 7);
  }
};

AjunGame.Player.prototype.tryPerfectDodge = function (sourceX, camera, combatHooks) {
  if (this.invulnTimer <= 0 || this.perfectDodgeCooldown > 0 || this.hp <= 0) return false;
  var cCfg = window.GAME_CONFIG.COMBAT || {};
  this.perfectDodgeCooldown = cCfg.perfectDodgeCooldownSec || 0.65;
  this.postDashCritTimer = 1.8;
  this.gainSoul(cCfg.perfectDodgeEnergyGain || 18);
  if (AjunGame.Save && AjunGame.Save.recordPerfectDodge) AjunGame.Save.recordPerfectDodge();
  if (AjunGame.Vfx) {
    AjunGame.Vfx.triggerSlowMo(0.42, 0.22);
    AjunGame.Vfx.triggerFlash('#d0bfff', 0.22, 0.18);
    AjunGame.Vfx.triggerSpeedlines('#9775fa', 0.26);
    AjunGame.Vfx.spawnRing(this.x + this.w / 2, this.y + this.h / 2, 95, '#b197fc', 5);
  }
  if (camera) camera.addZoom(0.03, 0.16);
  if (AjunGame.Sound) AjunGame.Sound.perfectDodge();
  if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.22, 0.4, 90);
  this.spawnPopup(this.x + this.w / 2, this.y - 30, '완벽 회피!', '#e5dbff', 1.18);

  if (this.getBoon().duoQuantumFlash && combatHooks) {
    this.zapNearestEnemy(combatHooks, 28, '광속 번개 28');
  }
  void sourceX;
  return true;
};

AjunGame.Player.prototype.takeDamage = function (amount, sourceX, camera) {
  if (this.invulnTimer > 0) {
    this.tryPerfectDodge(sourceX, camera);
    return false;
  }
  if (this.hurtInvulnTimer > 0 || this.hp <= 0) return false;

  // 집중 회복 취소 및 콤보 초기화
  this.isFocusing = false;
  this.focusTimer = 0;
  this.comboCount = 0;
  this.comboTimer = 0;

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

  var diffMult = (AjunGame.Save && AjunGame.Save.getDamageTakenMult) ? AjunGame.Save.getDamageTakenMult() : 1.0;
  var dmg = Math.max(1, Math.round(amount * diffMult));
  this.hp = Math.max(0, this.hp - dmg);
  if (this.world && this.world.mode === 'boss' && AjunGame.Save) {
    AjunGame.Save.getRun().bossTookDamage = true;
  }
  this.hurtInvulnTimer = (window.GAME_CONFIG.PLAYER_BASE && window.GAME_CONFIG.PLAYER_BASE.hurtInvulnSec) || 1.15;
  var dir = (this.x + this.w / 2) >= sourceX ? 1 : -1;
  this.vx = dir * 280;
  this.vy = -310;
  this.grounded = false;
  this.spawnPopup(this.x + this.w / 2, this.y - 16, '-' + dmg, '#ff8787', 1.2);
  this.spawnDust(this.x + this.w / 2, this.y + this.h / 2, 10, '#ff8787', 160);
  if (AjunGame.Vfx) {
    AjunGame.Vfx.triggerFlash('#ff6b6b', 0.24, 0.16);
    AjunGame.Vfx.spawnBurst(this.x + this.w / 2, this.y + this.h / 2, '#ff6b6b', 36, 7);
  }
  if (camera) {
    camera.addShake(7.5, 0.18);
    camera.addPunch(dir * 8, -4);
  }
  this.lastHitStop = 0.055;
  if (AjunGame.Sound) AjunGame.Sound.playerHurt();
  if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.55, 0.35, 130);

  // 하데스식 죽음 거부 발동
  if (this.hp <= 0 && AjunGame.Save && AjunGame.Save.getRun().deathDefiancesLeft > 0) {
    AjunGame.Save.getRun().deathDefiancesLeft -= 1;
    AjunGame.Save.getRun().usedDeathDefianceThisRoom = true;
    var ratio = (window.GAME_CONFIG.ROGUELITE && window.GAME_CONFIG.ROGUELITE.deathDefianceHealRatio) || 0.5;
    this.hp = Math.round(this.maxHp * ratio);
    this.hurtInvulnTimer = 2.0;
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 180, '#ffd43b', '죽음 거부! 부활!', 22, 240);
    if (AjunGame.Vfx) {
      AjunGame.Vfx.triggerFlash('#ffe066', 0.35, 0.28);
      AjunGame.Vfx.triggerSpeedlines('#ffd43b', 0.32);
    }
    if (camera) {
      camera.addShake(10, 0.25);
      camera.addZoom(0.05, 0.24);
    }
    if (AjunGame.Sound) AjunGame.Sound.deathDefiance();
    if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.8, 0.5, 220);
    return false;
  }

  return true;
};

AjunGame.Player.prototype.startDash = function (input, camera, combatHooks) {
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
  this.dashStrikeWindow = (window.GAME_CONFIG.COMBAT && window.GAME_CONFIG.COMBAT.dashStrikeWindowSec) || 0.2;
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
  var dashBoon = this.getBoon();
  if (dashBoon.duoQuantumFlash && combatHooks) {
    this.zapNearestEnemy(combatHooks, 20, '번개 도약 20');
  }
  if (dashBoon.dashShockwave > 0) {
    this.spawnShockwave(this.x + this.w / 2, this.y + this.h / 2, 130, dashColor, '돌파 충격!', dashBoon.dashShockwave, 200);
  }
  if (dashBoon.dashLightning > 0 && combatHooks) {
    this.zapNearestEnemy(combatHooks, dashBoon.dashLightning, '잔상 번개 ' + dashBoon.dashLightning);
  }
  if (dashBoon.dashFlameTrail > 0) {
    this.spawnProjectile('flame_burst', dashBoon.dashFlameTrail, '#ff6b6b', 0, 18, {
      x: this.x + this.w / 2, y: this.y + this.h - 22,
      vx: -this.dashDir * 60, vy: 0, life: 0.9, pierce: true
    });
  }
  if (dashBoon.prismLaserOnDash > 0) {
    this.spawnProjectile('prism_lance', dashBoon.prismLaserOnDash, '#74c0fc', 0, 15, {
      x: this.x + this.w / 2, y: this.y + this.h / 2,
      speed: 780, life: 0.65, pierce: true
    });
  }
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
  var cfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig(id) : null;
  var spBoon = this.getBoon();
  var cx = this.x + this.w / 2;
  var cy = this.y + this.h / 2;
  var baseDmg = Math.round(this.getAttackDamageInfo(true, 'side').damage * 2.1 * (spBoon.spellMult || 1));
  var enemies = (ctxHooks && ctxHooks.getTargets) ? ctxHooks.getTargets() : [];

  if (spBoon.spellHeal > 0 && this.hp < this.maxHp) {
    var healed = Math.min(this.maxHp - this.hp, spBoon.spellHeal);
    this.hp += healed;
    this.spawnPopup(cx, this.y - 28, '+' + healed + ' 초신성 회복!', '#69db7c', 1.0);
  }
  if (spBoon.spellNova) {
    this.spawnShockwave(cx, cy, 240, '#ffe066', 'E=mc²!', Math.round(baseDmg * 0.45), 180, 'nova');
  }
  if (spBoon.blackHoleField) {
    enemies.forEach(function (et) {
      if (!et.dead && !et.isBoss && Math.hypot((et.x + et.w / 2) - cx, (et.y + et.h / 2) - cy) < 420) {
        et.x += (cx - (et.x + et.w / 2)) * 0.58;
        et.slowTimer = Math.max(et.slowTimer || 0, 2.8);
      }
    });
    if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) {
      AjunGame.Monsters.getProjectiles().forEach(function (pr) {
        if (Math.hypot(pr.x - cx, pr.y - cy) < 300) pr.parried = true;
      });
    }
    this.spawnShockwave(cx, cy, 280, '#5f3dc4', '시공간 블랙홀!', Math.round(baseDmg * 0.5), 60, 'time');
  }

  if (id === 'kini') {
    // 운동 이데아: 초속 돌풍 돌진 관통파 + 짧은 무적
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    this.vx = this.facing * 720;
    this.spawnProjectile('wind_cyclone', baseDmg, '#5ec8f8', 0, 32);
    this.spawnShockwave(cx, cy, 135, '#5ec8f8', '관성 질주파!', Math.round(baseDmg * 0.65), 160, 'wind');
  } else if (id === 'gramong') {
    // 중력 이데아: 만유인력 충격파 + 적 높이 띄우기
    this.spawnShockwave(cx, this.y + this.h, 255, '#74c66b', '만유인력 쿵!!', baseDmg, 380, 'gravity');
  } else if (id === 'lug') {
    // 빛 이데아: 태양 프리즘 광선
    this.spawnProjectile('prism_lance', Math.round(baseDmg * 1.15), '#ffd43b', 0, 36, { speed: 780, life: 0.9, pierce: true });
    this.spawnShockwave(cx, cy, 145, '#ffe066', '태양 프리즘!', Math.round(baseDmg * 0.6), 120, 'prism');
  } else if (id === 'tor') {
    // 전기 이데아: 패러데이 연쇄 낙뢰
    var hitCount = 0;
    for (var i = 0; i < enemies.length && hitCount < 4; i++) {
      var t = enemies[i];
      if (!t.dead && Math.abs((t.x + t.w / 2) - cx) < 560) {
        this.addLightningArc(t.x + t.w / 2, Math.max(0, t.y - 260), t.x + t.w / 2, t.y + t.h / 2, '#ffe066');
        if (ctxHooks && ctxHooks.damageTarget) ctxHooks.damageTarget(t, baseDmg, this.facing, true, '번개폭풍!');
        hitCount += 1;
      }
    }
    this.spawnShockwave(cx, cy, 175, '#ffe066', '패러데이 낙뢰!', Math.round(baseDmg * 0.7), 180, 'lightning');
  } else if (id === 'hani') {
    // 소리 이데아: 적 투사체 소거 초음속 파동!
    if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) {
      AjunGame.Monsters.getProjectiles().forEach(function (pr) {
        if (Math.hypot(pr.x - cx, pr.y - cy) < 340) pr.parried = true;
      });
    }
    if (AjunGame.Boss && AjunGame.Boss.getProjectiles) {
      AjunGame.Boss.getProjectiles().forEach(function (pr) {
        if (Math.hypot(pr.x - cx, pr.y - cy) < 340) pr.parried = true;
      });
    }
    this.spawnProjectile('sound_wave', baseDmg, '#339af0', 0, 34, { speed: 740 });
    this.spawnShockwave(cx, cy, 240, '#74c0fc', '초음속 파동 소거!', Math.round(baseDmg * 0.75), 180, 'sonic');
  } else if (id === 'atomy') {
    // 원자 이데아: 거대화 핵분열 강타
    this.enlargeTimer = 1.6;
    this.spawnShockwave(cx, cy, 220, '#fab005', '거대화 강타!', Math.round(baseDmg * 1.1), 280, 'atom');
    for (var ai = -1; ai <= 1; ai++) {
      this.spawnProjectile('atom_cluster', Math.round(baseDmg * 0.45), '#ff922b', ai * 120, 18, { speed: 520 });
    }
  } else if (id === 'heatraptor') {
    // 열 이데아: 3갈래 화염구 폭발
    [-140, 0, 140].forEach(function (vy) {
      this.spawnProjectile('flame_burst', Math.round(baseDmg * 0.75), '#ff6b6b', vy, 24, { speed: 600 });
    }, this);
    this.spawnShockwave(cx, cy, 150, '#ff8787', '치솟는 화염 폭발!', Math.round(baseDmg * 0.55), 140, 'flame');
  } else if (id === 'timos') {
    // 시간 이데아: 시간 정지(0.2x 슬로우) 장막!
    enemies.forEach(function (et) {
      if (!et.dead) et.slowTimer = Math.max(et.slowTimer || 0, 3.6);
    });
    if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) {
      AjunGame.Monsters.getProjectiles().forEach(function (pr) { pr.vx *= 0.28; pr.vy *= 0.28; });
    }
    if (AjunGame.Boss && AjunGame.Boss.getProjectiles) {
      AjunGame.Boss.getProjectiles().forEach(function (pr) { pr.vx *= 0.28; pr.vy *= 0.28; });
    }
    this.spawnShockwave(cx, cy, 320, '#b197fc', '시간 감속 장막!', Math.round(baseDmg * 0.65), 100, 'time');
  } else if (id === 'makeobi') {
    // 자기 이데아: 주변 몬스터 & 보물 끌어당긴 뒤 자기장 폭발!
    enemies.forEach(function (et) {
      if (!et.dead && !et.isBoss && Math.abs((et.x + et.w / 2) - cx) < 380) {
        et.x = et.x + (cx - (et.x + et.w / 2)) * 0.55;
      }
    });
    if (AjunGame.Loot && AjunGame.Loot.pullAllToward) AjunGame.Loot.pullAllToward(cx, cy, 760);
    this.spawnShockwave(cx, cy, 240, '#9775fa', '자기장 블랙홀!', Math.round(baseDmg * 0.9), 200, 'magnet');
  } else {
    // 에노스 (에너지 이데아): 트리플 황금 에너지 노바
    [-110, 0, 110].forEach(function (vy) {
      this.spawnProjectile('energy_orb', Math.round(baseDmg * 0.85), '#ffd43b', vy, 28, { speed: 680, pierce: true });
    }, this);
    this.spawnShockwave(cx, cy, 165, '#f59f00', '황금 에너지 노바!', Math.round(baseDmg * 0.6), 160, 'nova');
  }

  if (AjunGame.Vfx) {
    AjunGame.Vfx.triggerSpeedlines((cfg && cfg.primary) || this.character.primaryColor || '#ffe066', 0.26);
    AjunGame.Vfx.spawnBurst(cx, cy, (cfg && cfg.primary) || this.character.primaryColor || '#ffe066', 54, (cfg && cfg.burstSpikes) || 10);
  }
  if (camera) {
    camera.addShake(6.5, 0.16);
    camera.addZoom(0.035, 0.2);
  }
  if (AjunGame.Sound) AjunGame.Sound.spell();
  return true;
};

AjunGame.Player.prototype.startAttack = function (input, isChargeRelease, camera, combatHooks) {
  var cCfg = window.GAME_CONFIG.COMBAT;
  var b = this.getBonus();
  var wp = this.getWeaponPerk();
  var boon = this.getBoon();
  var charId = (this.character && this.character.id) || 'kini';
  var cfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig(charId) : null;
  if (!isChargeRelease && this.attackCooldown > 0) return false;

  this.isFocusing = false;
  this.focusTimer = 0;

  if (!this.grounded && input.down && input.down.down) {
    this.attackDir = 'down';
  } else if (input.up && input.up.down) {
    this.attackDir = 'up';
  } else {
    this.attackDir = 'side';
  }

  this.activeAttackIsCharge = Boolean(isChargeRelease);
  this.activeAttackIsDash = !isChargeRelease && (this.dashTimer > 0 || this.dashStrikeWindow > 0);

  if (this.activeAttackIsDash) {
    this.vx = this.facing * 420;
    this.dashStrikeWindow = 0;
    if (AjunGame.Vfx) AjunGame.Vfx.triggerSpeedlines((cfg && cfg.primary) || this.character.primaryColor || '#74c0fc', 0.16);
  }

  this.attackTimer = cCfg.attackDurationMs / 1000 * (isChargeRelease ? 1.25 : 1.0);
  this.attackCooldown = this.getAttackCooldownSec() * (isChargeRelease ? 1.1 : 1.0);
  this.comboResetTimer = cCfg.comboWindowMs / 1000;
  this.attackHitSet = {};

  var currentCombo = isChargeRelease ? 2 : this.comboStep;
  this.activeAttackCombo = currentCombo;
  if (this.attackDir === 'side' && !isChargeRelease) {
    this.comboStep = (this.comboStep + 1) % 3;
  }

  var pcx = this.x + this.w / 2;
  var pcy = this.y + this.h / 2;
  var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];

  // 1) 키니 (운동·관성): 공격 시 전진 추진!
  if (charId === 'kini' && this.attackDir === 'side' && !this.activeAttackIsDash) {
    var lunge = this.grounded ? 310 : 250;
    this.vx = this.facing * Math.max(Math.abs(this.vx), lunge);
  }

  // 6) 아토미 (원자): 1→2→3타 단계적 거대화
  if (charId === 'atomy' && this.attackDir === 'side') {
    if (currentCombo === 0) {
      this.atomScaleBonus = 1.0;
    } else if (currentCombo === 1) {
      this.atomScaleBonus = 1.16;
      this.enlargeTimer = Math.max(this.enlargeTimer, 0.35);
    } else {
      this.atomScaleBonus = 1.38;
      this.enlargeTimer = Math.max(this.enlargeTimer, 0.65);
      this.spawnPopup(pcx, this.y - 26, '거대화 강타!', '#fab005', 1.18);
    }
  } else if (currentCombo === 2 && b.comboEnlarge && this.attackDir === 'side') {
    this.atomScaleBonus = 1.28;
    this.enlargeTimer = 0.48;
    this.spawnPopup(pcx, this.y - 26, '거대화!', '#fab005', 1.15);
  }

  // 2) 그라몽 (중력): 1·2타 만유인력 끌어당김 + 공중 적 바닥 추락!
  if (charId === 'gramong' && this.attackDir === 'side' && currentCombo < 2) {
    var pullX = pcx + this.facing * 64;
    var pulledAny = false;
    targets.forEach(function (et) {
      if (et.dead || et.isBoss) return;
      var dx = (et.x + et.w / 2) - pcx;
      if (dx * this.facing > -20 && Math.abs(dx) <= 240) {
        et.x += (pullX - (et.x + et.w / 2)) * 0.28;
        if (!et.grounded) et.vy += 420;
        pulledAny = true;
      }
    }, this);
    if (pulledAny) this.spawnDust(pullX, pcy + 12, 5, '#74c66b', 90);
  }

  // 9) 마꺼비 (자기): 1타 N극 끌어당김 ↔ 2타 S극 밀쳐냄 ↔ 3타 쌍극 폭발
  if (charId === 'makeobi' && this.attackDir === 'side') {
    if (currentCombo === 0) {
      var mPullX = pcx + this.facing * 56;
      var mPulled = false;
      targets.forEach(function (et) {
        if (et.dead || et.isBoss) return;
        var dx = (et.x + et.w / 2) - pcx;
        if (dx * this.facing > -10 && Math.abs(dx) <= 250) {
          et.x += (mPullX - (et.x + et.w / 2)) * 0.34;
          mPulled = true;
        }
      }, this);
      if (AjunGame.Loot && AjunGame.Loot.pullAllToward) AjunGame.Loot.pullAllToward(pcx, pcy, 240);
      if (mPulled) this.spawnPopup(pcx, this.y - 22, 'N극 인력!', '#ff6b6b', 0.96);
    } else if (currentCombo === 1) {
      var mPushed = false;
      targets.forEach(function (et) {
        if (et.dead || et.isBoss) return;
        var dx = (et.x + et.w / 2) - pcx;
        if (dx * this.facing > -10 && Math.abs(dx) <= 185) {
          et.vx = (et.vx || 0) + this.facing * 340;
          et.x += this.facing * 34;
          mPushed = true;
          if (et.x < 48 || et.x + et.w > this.world.width - 48) {
            if (combatHooks && combatHooks.damageTarget) combatHooks.damageTarget(et, 8, this.facing * 0.5, false, '벽 충돌 +8');
          }
        }
      }, this);
      if (mPushed) this.spawnPopup(pcx, this.y - 22, 'S극 척력!', '#4dabf7', 0.96);
    } else {
      var dipDmg = Math.round(this.getAttackDamageInfo(true, 'side').damage * 0.65);
      this.spawnShockwave(pcx + this.facing * 36, pcy, 165, '#9775fa', '쌍극 폭발!', dipDmg, 180, 'magnet');
    }
  }

  var vfxDur = (cCfg.attackDurationMs / 1000) * (isChargeRelease ? 1.65 : (currentCombo === 2 ? 1.45 : 1.32));
  var weapon = this.getWeapon();
  this.slashVfx = {
    charId: charId,
    style: cfg ? cfg.style : 'wind_spiral',
    combo: currentCombo,
    dir: this.attackDir,
    duration: vfxDur,
    timer: vfxDur,
    facing: this.facing,
    seed: Math.random() * 100,
    isCharge: this.activeAttackIsCharge,
    isDash: this.activeAttackIsDash,
    radiusBonus: (b.rangeBonus || 0) * 0.4 + (this.enlargeTimer > 0 ? 18 : 0) + (boon.finisherRadiusBonus && currentCombo === 2 ? boon.finisherRadiusBonus * 0.5 : 0) + (isChargeRelease ? 42 : (this.activeAttackIsDash ? 28 : 0)),
    color: (this.character && this.character.primaryColor) || '#5ec8f8',
    secondaryColor: (cfg && cfg.secondary) || (this.character && this.character.vfxSecondary) || '#fff3bf',
    accentColor: (this.character && this.character.accentColor) || '#fffdf4',
    weaponTint: (weapon && weapon.id !== 'wood_sword') ? weapon.slashColor : null
  };

  // 캐릭터별 물리 법칙 투사체 발사 (중복 방지)
  if (this.attackDir === 'side') {
    var baseP = this.getAttackDamageInfo(currentCombo === 2, 'side').damage;
    if (charId === 'kini' && currentCombo === 2) {
      this.spawnProjectile('wind_cyclone', Math.round(baseP * 0.65), '#5ec8f8', 0, 22, { speed: 520, life: 0.42, pierce: true, knockbackMult: 1.8 });
    } else if (charId === 'gramong' && currentCombo === 2) {
      this.spawnProjectile('gravity_apple', Math.round(baseP * 1.15), '#fa5252', 0, 22, {
        x: pcx + this.facing * 130,
        y: Math.max(24, this.y - 230),
        vx: this.facing * 60,
        vy: 80,
        gravity: 1350,
        life: 1.4,
        pierce: false
      });
    } else if (charId === 'lug' && currentCombo === 2) {
      var selfLug = this;
      [-130, 0, 130].forEach(function (vy) {
        selfLug.spawnProjectile('prism_lance', Math.round(baseP * 0.58), '#ffd43b', vy, 16, {
          x: pcx + selfLug.facing * 120,
          speed: 780,
          life: 0.45,
          pierce: true
        });
      });
    } else if (charId === 'hani') {
      this.spawnProjectile('sound_wave', Math.round(baseP * 0.68), '#339af0', 0, 20, {
        speed: 740,
        life: 0.95,
        pierce: true,
        echoBounces: 1,
        originX: pcx + this.facing * 32
      });
      if (currentCombo === 2) {
        var cleared = 0;
        if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) {
          AjunGame.Monsters.getProjectiles().forEach(function (pr) {
            if (!pr.parried && Math.hypot(pr.x - pcx, pr.y - pcy) <= 190) { pr.parried = true; cleared++; }
          });
        }
        if (AjunGame.Boss && AjunGame.Boss.getProjectiles) {
          AjunGame.Boss.getProjectiles().forEach(function (pr) {
            if (!pr.parried && Math.hypot(pr.x - pcx, pr.y - pcy) <= 190) { pr.parried = true; cleared++; }
          });
        }
        this.spawnShockwave(pcx, pcy, 190, '#339af0', cleared > 0 ? '탄환 소거!' : null, 0, 0, 'sonic');
      }
    } else if (charId === 'enos') {
      var enVys = currentCombo === 2 ? [-170, 0, 170] : [0];
      var selfEn = this;
      enVys.forEach(function (vy) {
        selfEn.spawnProjectile('energy_orb', Math.round(baseP * (currentCombo === 2 ? 0.56 : 0.72)), '#f59f00', vy, 18, {
          speed: 520,
          life: 1.15,
          homing: true,
          pierce: false
        });
      });
    } else if (b.projectile && charId !== 'hani' && charId !== 'enos') {
      this.spawnProjectile(b.projectile);
    }
  }

  if (this.attackDir === 'side' && isChargeRelease) {
    var chDmg = Math.round(this.getAttackDamageInfo(true, 'side').damage * 0.8);
    var chKind = (cfg && cfg.chargeProjKind) || 'spell';
    var chColor = (cfg && cfg.primary) || '#ffd43b';
    if (charId === 'tor') {
      // 또르 차지 공격: 주변을 지지는 느린 테슬라 구체!
      this.spawnProjectile('thunder_ball', chDmg, '#ffe066', 0, 26, {
        speed: 240,
        life: 1.6,
        pierce: true,
        teslaPulseTimer: 0.18
      });
      this.spawnPopup(pcx, this.y - 30, '테슬라 구체!', '#ffe066', 1.22);
    } else {
      this.spawnProjectile(chKind, chDmg, chColor, 0, 26, { speed: 700, pierce: true, homing: charId === 'enos' });
      this.spawnPopup(pcx, this.y - 30, '차지 강타!', (cfg && cfg.secondary) || '#ffe066', 1.24);
    }
    this.lastHitStop = 0.06;
    if (AjunGame.Vfx) {
      AjunGame.Vfx.triggerSpeedlines(chColor, 0.22);
      AjunGame.Vfx.spawnBurst(pcx + this.facing * 42, pcy, chColor, 46, (cfg && cfg.burstSpikes) || 9);
    }
    if (camera) {
      camera.addShake(7, 0.14);
      camera.addZoom(0.03, 0.16);
    }
    if (AjunGame.Sound) AjunGame.Sound.chargeSlash();
  } else {
    if (AjunGame.Sound) AjunGame.Sound.attack(currentCombo, charId);
  }

  if (this.attackDir === 'side' && boon.twinWave) {
    var waveDmg = Math.round(this.getAttackDamageInfo(false, 'side').damage * (boon.waveDamageRatio || 0.55));
    this.spawnProjectile('twin_wave', waveDmg, '#339af0', 0, 18);
  }
  // 무기 퍽: 부메랑 3타 발사 / 달빛 초승달 검기
  if (this.attackDir === 'side' && wp.finisherBoomerang && currentCombo === 2) {
    this.spawnProjectile('boomerang', Math.round(this.getAttackDamageInfo(false, 'side').damage * 0.7), '#51cf66', 0, 18);
  }
  if (this.attackDir === 'side' && wp.crescentWave) {
    this.spawnProjectile('crescent', Math.round(this.getAttackDamageInfo(false, 'side').damage * 0.52), '#74c0fc', 0, 18, { speed: 660, life: 0.65 });
  }

  this.spawnAttackSparks(pcx, pcy, this.facing, (currentCombo === 2 || isChargeRelease) ? 10 : 5);
  this.scaleX = this.attackDir === 'side' ? 1.14 : 0.9;
  this.scaleY = this.attackDir === 'side' ? 0.9 : 1.14;
  return true;
};

AjunGame.Player.prototype.getAttackHitbox = function () {
  var cCfg = window.GAME_CONFIG.COMBAT;
  var range = this.getAttackRange();
  var charId = (this.character && this.character.id) || 'kini';
  if (this.attackDir === 'down') {
    return { x: this.x - 24, y: this.y + this.h - 14, w: this.w + 48, h: 78 };
  }
  if (this.attackDir === 'up') {
    return { x: this.x - 20, y: this.y - 72, w: this.w + 40, h: 86 };
  }
  if (charId === 'lug') {
    var bh = 52 + (this.activeAttackIsCharge ? 18 : 0);
    var lx = this.facing === 1 ? this.x + this.w - 10 : this.x + 10 - range;
    return { x: lx, y: this.y + (this.h - bh) / 2, w: range, h: bh };
  }
  if (charId === 'timos') {
    var th = cCfg.attackHeight + 18 + (this.activeAttackIsCharge ? 24 : 0);
    return { x: this.x - 52, y: this.y + (this.h - th) / 2, w: this.w + range + 52, h: th };
  }
  var h = cCfg.attackHeight + (this.enlargeTimer > 0 ? Math.max(30, Math.round((this.atomScaleBonus - 1) * 90)) : 0) + (this.activeAttackIsCharge ? 24 : 0);
  var rx = this.facing === 1 ? this.x + this.w - 10 : this.x + 10 - range;
  var ry = this.y + (this.h - h) / 2;
  return { x: rx, y: ry, w: range, h: h };
};

AjunGame.Player.prototype.tryParryProjectiles = function (box, camera, combatHooks) {
  var grace = (AjunGame.Save && AjunGame.Save.getDifficultyConfig) ? (AjunGame.Save.getDifficultyConfig().parryGraceBonus || 0) : 0;
  var pBox = { x: box.x - grace, y: box.y - grace, w: box.w + grace * 2, h: box.h + grace * 2 };
  var lists = [];
  if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) lists.push(AjunGame.Monsters.getProjectiles());
  if (AjunGame.Boss && AjunGame.Boss.getProjectiles) lists.push(AjunGame.Boss.getProjectiles());

  var self = this;
  var pCfg = window.GAME_CONFIG.PHYSICS;
  var cCfg = window.GAME_CONFIG.COMBAT;
  var parriedAny = false;

  lists.forEach(function (arr) {
    for (var i = 0; i < arr.length; i++) {
      var pr = arr[i];
      if (!pr || pr.parried) continue;
      var isHydrogenBubble = pr.kind === 'h_bubble';
      if (!pr.parryable && !isHydrogenBubble) continue;
      if (pr.x + pr.radius > pBox.x && pr.x - pr.radius < pBox.x + pBox.w && pr.y + pr.radius > pBox.y && pr.y - pr.radius < pBox.y + pBox.h) {
        pr.parried = true;
        parriedAny = true;

        // 가장 가까운 적/보스 방향으로 고속 반사!
        var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
        var aimX = self.facing;
        var aimY = 0;
        var bestDist = 9999;
        targets.forEach(function (t) {
          if (t.dead) return;
          var dx = (t.x + t.w / 2) - pr.x;
          var dy = (t.y + t.h / 2) - pr.y;
          var d = Math.hypot(dx, dy);
          if (d < bestDist) { bestDist = d; aimX = dx / Math.max(1, d); aimY = dy / Math.max(1, d); }
        });

        self.spawnProjectile('parry_reflect', Math.max(36, Math.round((pr.damage || 18) * 2.4)), isHydrogenBubble ? '#ff6b6b' : '#ff66c4', 0, 20, {
          x: pr.x,
          y: pr.y,
          vx: aimX * 760,
          vy: aimY * 760,
          facing: aimX >= 0 ? 1 : -1,
          life: 1.4,
          pierce: false,
          staggerBonus: 0.4,
          triggerIgnition: isHydrogenBubble
        });

        self.gainSoul(cCfg.parryEnergyGain || 25);
        self.airJumpsLeft = self.maxAirJumps;
        self.dashCharges = Math.min(self.maxDashCharges, self.dashCharges + 1);
        if (!self.grounded) self.vy = -pCfg.pogoBounceSpeed * 1.08;
        self.addComboHit(2);
        if (AjunGame.Save && AjunGame.Save.recordParry) AjunGame.Save.recordParry();
        self.lastHitStop = 0.075;
        if (AjunGame.Vfx) {
          AjunGame.Vfx.spawnBurst(pr.x, pr.y, isHydrogenBubble ? '#ff6b6b' : '#ff66c4', 52, 10);
          AjunGame.Vfx.triggerFlash(isHydrogenBubble ? '#ffe8cc' : '#ffdeeb', 0.28, 0.16);
          AjunGame.Vfx.triggerSpeedlines(isHydrogenBubble ? '#ff6b6b' : '#ff66c4', 0.22);
        }
        if (camera) {
          camera.addZoom(0.035, 0.18);
          camera.addShake(6, 0.14);
        }
        if (AjunGame.Sound) AjunGame.Sound.parry();
        self.spawnPopup(pr.x, pr.y - 24, isHydrogenBubble ? '수소 거품 반사!!' : '패리 반사!!', isHydrogenBubble ? '#ffe066' : '#ffdeeb', 1.32);
      }
    }
  });
  return parriedAny;
};

AjunGame.Player.prototype.updatePropsInteraction = function (dt, attackBox, camera, combatHooks) {
  var props = this.world.props || [];
  var pCfg = window.GAME_CONFIG.PHYSICS;
  var self = this;

  props.forEach(function (pr) {
    if (pr.broken) return;

    // 1. 발로 밟거나 닿는 기믹 (점프 버섯 / 상승 기류 / 에너지 충전판)
    var overlap = self.x + self.w - 6 > pr.x && self.x + 6 < pr.x + pr.w && self.y + self.h > pr.y && self.y < pr.y + pr.h;
    if (pr.kind === 'bounce_pad' && overlap && self.vy >= -40 && pr.cooldown <= 0) {
      self.vy = -940;
      self.grounded = false;
      self.standingOnPlatform = false;
      self.airJumpsLeft = self.maxAirJumps;
      pr.squash = 1;
      pr.cooldown = 0.2;
      self.scaleX = 0.76;
      self.scaleY = 1.28;
      self.spawnDust(pr.x + pr.w / 2, pr.y, 8, '#ff922b', 95);
      self.spawnPopup(pr.x + pr.w / 2, pr.y - 16, '통통 점프!', '#ffe066', 0.96);
      if (AjunGame.Sound) AjunGame.Sound.bounce();
    } else if (pr.kind === 'wind_updraft' && overlap) {
      self.vy = Math.max(-520, self.vy - 2850 * dt);
      self.grounded = false;
    } else if (pr.kind === 'charge_pad' && overlap) {
      self.gainSoul(18 * dt);
    }

    // 2. 공격으로 상호작용하는 기믹 (상자 / 광맥 / 헬륨 풍선 / 스파크 수정)
    if (attackBox && !self.attackHitSet[pr.id]) {
      var hit = attackBox.x < pr.x + pr.w && attackBox.x + attackBox.w > pr.x && attackBox.y < pr.y + pr.h && attackBox.y + attackBox.h > pr.y;
      if (!hit) return;

      if (pr.kind === 'helium_balloon') {
        self.attackHitSet[pr.id] = true;
        pr.hitFlash = 0.16;
        pr.squash = 0.9;
        self.vy = -pCfg.pogoBounceSpeed * (self.getWeaponPerk().pogoMult || 1);
        self.airJumpsLeft = self.maxAirJumps;
        self.gainSoul(12);
        var pTag = (self.character && self.character.physicsTag) || '';
        if (pTag === 'kinetic' || pTag === 'time' || pTag === 'wave') {
          self.superfluidTimer = Math.max(self.superfluidTimer || 0, 4.0);
          self.dashCharges = Math.min(self.maxDashCharges, self.dashCharges + 1);
          self.spawnPopup(pr.x + pr.w / 2, pr.y - 26, '초유체 가속!!', '#4dabf7', 1.18);
          if (AjunGame.Save && AjunGame.Save.recordDiscovery) AjunGame.Save.recordDiscovery('reaction', 'superfluid');
        } else {
          self.spawnPopup(pr.x + pr.w / 2, pr.y - 12, '둥둥 포고!', '#74c0fc', 0.95);
        }
        if (AjunGame.Sound) AjunGame.Sound.pogo();
      } else if (pr.kind === 'crate' || pr.kind === 'crystal_ore' || pr.kind === 'spark_crystal') {
        self.attackHitSet[pr.id] = true;
        pr.hitFlash = 0.16;
        pr.hp -= 1;
        if (self.attackDir === 'down') {
          self.vy = -pCfg.pogoBounceSpeed * 0.95;
          self.airJumpsLeft = self.maxAirJumps;
        }
        if (AjunGame.Sound) AjunGame.Sound.crateBreak();
        self.spawnDust(pr.x + pr.w / 2, pr.y + pr.h / 2, 10, pr.color || '#d09b5c', 150);

        if (pr.hp <= 0) {
          pr.broken = true;
          if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(pr.x + pr.w / 2, pr.y + pr.h / 2, pr.color || '#ffd43b', 34, 7);
          if (pr.kind === 'spark_crystal') {
            var cx = pr.x + pr.w / 2;
            var cy = pr.y + pr.h / 2;
            self.spawnShockwave(cx, cy, 175, pr.color || '#ff6b6b', '방전 과부하!', 34, 220);
            if (camera) camera.addShake(7, 0.16);
            if (combatHooks && combatHooks.getTargets) {
              var chained = 0;
              combatHooks.getTargets().forEach(function (t) {
                if (t.dead) return;
                var d = Math.hypot((t.x + t.w / 2) - cx, (t.y + t.h / 2) - cy);
                if (d < 185) {
                  combatHooks.damageTarget(t, 34, (t.x + t.w / 2 >= cx ? 1 : -1), true, '폭발 34');
                }
                if (chained < 3 && d < 260) {
                  self.addLightningArc(cx, cy, t.x + t.w / 2, t.y + t.h / 2, '#ffd43b');
                  if (!t.isBoss) t.stunTimer = Math.max(t.stunTimer || 0, 0.7);
                  chained += 1;
                }
              });
            }
            if (AjunGame.Save && AjunGame.Save.recordDiscovery) AjunGame.Save.recordDiscovery('reaction', 'overload');
          } else if (AjunGame.Loot) {
            var lx = pr.x + pr.w / 2;
            var ly = pr.y + pr.h / 2;
            if (pr.kind === 'crate') {
              AjunGame.Loot.spawnDrop('coin', lx, ly, 50);
              if (Math.random() < 0.5) AjunGame.Loot.spawnDrop('heart', lx + 10, ly, 18);
              else AjunGame.Loot.spawnDrop('soul', lx + 10, ly, 20);
            } else {
              AjunGame.Loot.spawnDrop('star', lx, ly, 1);
              AjunGame.Loot.spawnDrop('gem', lx - 10, ly, 25);
            }
          }
        }
      }
    }
  });
};

AjunGame.Player.prototype.update = function (dt, input, camera, combatHooks) {
  var pCfg = window.GAME_CONFIG.PHYSICS;
  var cCfg = window.GAME_CONFIG.COMBAT;
  var b = this.getBonus();
  var wp = this.getWeaponPerk();
  var boon = this.getBoon();
  var gravMult = (this.world.theme && this.world.theme.gravityMultiplier) || 1.0;

  this.animTime += dt;
  this.wasGrounded = this.grounded;
  var prevVy = this.vy;

  this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 15);
  this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 15);

  if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
  if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
  if (this.attackBufferTimer > 0) this.attackBufferTimer = Math.max(0, this.attackBufferTimer - dt);
  if (this.dashBufferTimer > 0) this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
  if (this.dashStrikeWindow > 0) this.dashStrikeWindow = Math.max(0, this.dashStrikeWindow - dt);
  if (this.comboResetTimer > 0) {
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer === 0) this.comboStep = 0;
  }
  if (this.comboTimer > 0) {
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer === 0) this.comboCount = 0;
  }
  if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
  if (this.hurtInvulnTimer > 0) this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
  if (this.perfectDodgeCooldown > 0) this.perfectDodgeCooldown = Math.max(0, this.perfectDodgeCooldown - dt);
  if (this.enlargeTimer > 0) this.enlargeTimer = Math.max(0, this.enlargeTimer - dt);
  if (this.postDashCritTimer > 0) this.postDashCritTimer = Math.max(0, this.postDashCritTimer - dt);
  if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
  if (this.tagCooldown > 0) this.tagCooldown = Math.max(0, this.tagCooldown - dt);
  if (this.superfluidTimer > 0) this.superfluidTimer = Math.max(0, this.superfluidTimer - dt);

  // 아인슈타인 무중력 시간 지연: 공중 체공 시 주변 적 투사체 감속
  if (!this.grounded && boon.airSlowProjectiles) {
    var slowLists = [];
    if (AjunGame.Monsters && AjunGame.Monsters.getProjectiles) slowLists.push(AjunGame.Monsters.getProjectiles());
    if (AjunGame.Boss && AjunGame.Boss.getProjectiles) slowLists.push(AjunGame.Boss.getProjectiles());
    var pxS = this.x + this.w / 2;
    var pyS = this.y + this.h / 2;
    slowLists.forEach(function (arr) {
      for (var si = 0; si < arr.length; si++) {
        var sp = arr[si];
        if (!sp || sp.parried || sp._airSlowTick) continue;
        if (Math.hypot(sp.x - pxS, sp.y - pyS) < 320) {
          sp.x -= (sp.vx || 0) * dt * 0.35;
          sp.y -= (sp.vy || 0) * dt * 0.35;
        }
      }
    });
  }

  // 갈릴레오·뉴턴·맥스웰 공전 미니 행성 / 빛 사과 위성
  if (boon.orbitSatellites > 0) {
    this.orbitAngle += dt * 3.1;
    var satTargets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
    var ox0 = this.x + this.w / 2;
    var oy0 = this.y + this.h / 2;
    var selfOrb = this;
    Object.keys(this.orbitHitTimers).forEach(function (k) {
      selfOrb.orbitHitTimers[k] -= dt;
      if (selfOrb.orbitHitTimers[k] <= 0) delete selfOrb.orbitHitTimers[k];
    });
    for (var oi = 0; oi < boon.orbitSatellites; oi++) {
      var oAng = this.orbitAngle + (oi * Math.PI * 2) / boon.orbitSatellites;
      var sx = ox0 + Math.cos(oAng) * 78;
      var sy = oy0 + Math.sin(oAng) * 52;
      for (var sti = 0; sti < satTargets.length; sti++) {
        var st = satTargets[sti];
        if (!st || st.dead || st.spawnDelay > 0 || this.orbitHitTimers[st.id]) continue;
        if (sx + 16 > st.x && sx - 16 < st.x + st.w && sy + 16 > st.y && sy - 16 < st.y + st.h) {
          this.orbitHitTimers[st.id] = 0.55;
          var sDmg = Math.max(10, boon.satelliteDamage || 14);
          if (combatHooks && combatHooks.damageTarget) {
            combatHooks.damageTarget(st, sDmg, sx >= ox0 ? 0.4 : -0.4, false, '위성 ' + sDmg);
          }
          if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(sx, sy, '#ffd43b', 18, 5);
        }
      }
    }
  }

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

  // 할로우나이트풍 집중 회복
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

  // 필살기 / 회피 버퍼 / 공격 버퍼 (탭 즉시 반응!)
  if (input.spell && input.spell.pressed) {
    this.castSoulSpell(camera, combatHooks);
  }
  if (input.dash.pressed) {
    this.dashBufferTimer = (cCfg.dashBufferMs || 120) / 1000;
  }
  if (this.dashBufferTimer > 0 && this.dashCharges > 0 && this.dashTimer <= 0) {
    this.dashBufferTimer = 0;
    this.startDash(input, camera, combatHooks);
  }

  if (input.attack.pressed) {
    this.attackBufferTimer = (cCfg.attackBufferMs || 140) / 1000;
  }
  if (this.attackBufferTimer > 0 && this.attackCooldown <= 0) {
    this.attackBufferTimer = 0;
    this.startAttack(input, false, camera, combatHooks);
  }

  // 홀드-투-차지 강타 (탭 공격을 막지 않고 계속 누르고 있으면 차지!)
  var chargeTh = cCfg.chargeThresholdSec || 0.42;
  if (input.attack.down && !this.isFocusing && this.dashTimer <= 0) {
    this.chargeTimer += dt;
    if (!this.chargeReady && this.chargeTimer >= chargeTh) {
      this.chargeReady = true;
      this.spawnDust(this.x + this.w / 2, this.y + this.h / 2, 8, '#ffe066', 120);
      if (AjunGame.Sound) AjunGame.Sound.chargeReady();
    }
  } else {
    if (input.attack.released && this.chargeReady) {
      this.startAttack(input, true, camera, combatHooks);
    }
    this.chargeTimer = 0;
    this.chargeReady = false;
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

  // 움직이는 발판 위에 서 있으면 발판 이동량만큼 플레이어도 함께 이동
  if (this.grounded && this.standingPlatformRef && (this.standingPlatformRef.dx || this.standingPlatformRef.dy)) {
    this.x += this.standingPlatformRef.dx || 0;
    this.y += this.standingPlatformRef.dy || 0;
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
  this.standingPlatformRef = null;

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
        if (prevBottom <= p.y + 14 && this.y + this.h >= p.y) {
          this.y = p.y - this.h; this.vy = 0; this.grounded = true; this.standingOnPlatform = true; this.standingPlatformRef = p;
        }
      }
    }
  }

  if (this.grounded) this.pogoStreak = 0;

  // 발걸음 미세 먼지
  if (this.grounded && Math.abs(this.vx) > 140) {
    this.stepDustTimer -= dt;
    if (this.stepDustTimer <= 0) {
      this.stepDustTimer = 0.17;
      this.spawnDust(this.x + this.w / 2 - this.facing * 10, this.y + this.h - 2, 1, '#efe4c8', 35);
    }
  }

  // 착지 피드백 + 그라몽/뉴턴 착지 충격파 + 듀오 궤도 폭격
  if (!this.wasGrounded && this.grounded) {
    this.scaleX = 1.22;
    this.scaleY = 0.82;
    this.landAnimTimer = 0.11;
    this.spawnDust(this.x + this.w / 2, this.y + this.h - 2, 6, '#f1e7cf', 55);
    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.spawnImpact) {
      AjunGame.VfxAtlas.spawnImpact('land_dust', this.x + this.w / 2, this.y + this.h - 14, { size: 92, duration: 0.3 });
    }
    if (camera && camera.addLandingBump && prevVy > 220) {
      camera.addLandingBump(Math.min(7, prevVy * 0.008));
    }
    if ((b.landingShockwave || boon.landingShockwave) && prevVy > 320) {
      var swDmg = (b.landingShockwave ? 14 : 0) + (boon.shockwaveDamage || 0);
      var swRad = Math.max(b.landingShockwave ? 138 : 0, boon.shockwaveRadius || 120);
      this.spawnShockwave(this.x + this.w / 2, this.y + this.h - 2, swRad, '#74c66b', '중력 쿵!', swDmg, boon.airborneForce || 240, 'gravity');
      if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.spawnGroundDecal) {
        AjunGame.VfxAtlas.spawnGroundDecal('crack', this.x + this.w / 2, this.y + this.h, '#4a3520', 64);
      }
      if (camera) camera.addShake(5.5, 0.12);
    }
    if (boon.duoOrbitalDrop && prevVy > 320) {
      this.spawnOrbitalMeteors(this.x + this.w / 2, combatHooks);
    }
    if (AjunGame.Sound) AjunGame.Sound.land();
  }

  // 애니메이션 타이머 & 10상태 멀티 애니메이터 (4×4 16프레임 + 1×4 자동 호환)
  if (this.landAnimTimer > 0) this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);
  if (this.skidTimer > 0) this.skidTimer = Math.max(0, this.skidTimer - dt);
  if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
  var moveInputDir = ((input && input.right && input.right.down) ? 1 : 0) - ((input && input.left && input.left.down) ? 1 : 0);
  if (this.grounded && Math.abs(this.vx) > 90 && moveInputDir !== 0 && Math.sign(moveInputDir) !== Math.sign(this.vx)) {
    this.skidTimer = 0.14;
  }

  if (this.attackTimer > 0) this.animState = 'attack';
  else if (this.dashTimer > 0) this.animState = 'dash';
  else if (this.castAnimTimer > 0) this.animState = 'cast';
  else if (this.hurtInvulnTimer > 0.65) this.animState = 'hurt';
  else if (!this.grounded) this.animState = (this.vy < -110 ? 'jump_rise' : (this.vy > 110 ? 'jump_fall' : 'jump_apex'));
  else if (this.landAnimTimer > 0) this.animState = 'land';
  else if (this.skidTimer > 0) this.animState = 'skid';
  else if (Math.abs(this.vx) > 25) this.animState = 'run';
  else this.animState = 'idle';

  var animSelf = this;
  if (this.animator) {
    this.animator.setClip(this.animState);
    this.animFrameIndex = this.animator.update(dt, function (cf, clipName) {
      if ((clipName === 'run' || clipName === 'skid') && AjunGame.VfxAtlas && AjunGame.VfxAtlas.spawnImpact) {
        AjunGame.VfxAtlas.spawnImpact('step_dust', animSelf.x + animSelf.w / 2 - animSelf.facing * 12, animSelf.y + animSelf.h - 10, {
          size: clipName === 'skid' ? 66 : 46,
          facing: animSelf.facing,
          duration: 0.26
        });
      }
      if (clipName === 'attack' && cf === 13 && AjunGame.VfxAtlas && AjunGame.VfxAtlas.spawnGroundDecal && animSelf.grounded) {
        var cid = (animSelf.character && animSelf.character.id) || 'kini';
        var dKind = cid === 'heatraptor' ? 'scorch' : (cid === 'tor' ? 'char' : (cid === 'kini' ? 'wind_mark' : 'crack'));
        var dCol = (animSelf.character && animSelf.character.primaryColor) || '#5ec8f8';
        AjunGame.VfxAtlas.spawnGroundDecal(dKind, animSelf.x + animSelf.w / 2 + animSelf.facing * 52, animSelf.y + animSelf.h, dCol, 48);
      }
    });
  } else {
    this.animFrameIndex = 0;
  }

  var self = this;
  var charVfxCfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig((this.character && this.character.id) || 'kini') : null;
  var activeBox = this.attackTimer > 0 ? this.getAttackHitbox() : null;

  // 인터랙티브 프롭 업데이트 & 타격 판정
  this.updatePropsInteraction(dt, activeBox, camera, combatHooks);

  // 근접 4방향 공격 판정 (패리 + 허수아비 + 몬스터 + 보스)
  if (activeBox) {
    this.tryParryProjectiles(activeBox, camera, combatHooks);

    // 1) 연습 허수아비
    (this.world.dummies || []).forEach(function (d) {
      if (self.attackHitSet[d.id]) return;
      if (activeBox.x < d.x + d.w && activeBox.x + activeBox.w > d.x && activeBox.y < d.y + d.h && activeBox.y + activeBox.h > d.y) {
        self.attackHitSet[d.id] = true;
        var info = self.getAttackDamageInfo(self.comboStep === 0 && self.attackDir === 'side', self.attackDir);
        AjunGame.ChamberBuilder.hitDummy(d, self.facing, info.damage);
        self.addComboHit(1);
        self.spawnAttackSparks(d.x + d.w / 2, d.y + 34, self.facing, info.isCrit ? 10 : 7, info.isCrit ? '#ffe066' : null);
        if (AjunGame.Vfx) {
          AjunGame.Vfx.spawnBurst(
            d.x + d.w / 2, d.y + 36,
            info.isCrit ? '#ffe066' : ((charVfxCfg && charVfxCfg.primary) || '#fff3bf'),
            info.isCrit ? 34 : 24,
            (charVfxCfg && charVfxCfg.burstSpikes) || 7
          );
        }
        self.spawnPopup(d.x + d.w / 2, d.y - 12, info.damage + (info.isCrit ? ' 치명!' : '!'), info.isCrit ? '#ffe066' : '#fff3bf', info.isCrit ? 1.25 : 1.0);
        if (self.attackDir === 'down') {
          self.vy = -pCfg.pogoBounceSpeed * (wp.pogoMult || 1);
          self.airJumpsLeft = Math.max(self.airJumpsLeft, self.maxAirJumps);
          self.spawnPopup(self.x + self.w / 2, self.y + self.h - 4, '포고!', '#63e6be', 1.0);
          self.gainSoul(soulCfg.gainPerPogo);
          if (AjunGame.Sound) AjunGame.Sound.pogo();
        } else {
          self.gainSoul(soulCfg.gainPerHit);
          if (AjunGame.Sound) info.isCrit ? AjunGame.Sound.crit() : AjunGame.Sound.hitCombo(self.comboCount);
        }
        if (camera) camera.addShake(info.isCrit ? 5.5 : 3.5, 0.08);
      }
    });

    // 2) 몬스터 & 보스 타격
    var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
    var curCharId = (self.character && self.character.id) || 'kini';
    targets.forEach(function (t) {
      if (t.dead || t.spawnDelay > 0 || self.attackHitSet[t.id]) return;
      if (activeBox.x < t.x + t.w && activeBox.x + activeBox.w > t.x && activeBox.y < t.y + t.h && activeBox.y + activeBox.h > t.y) {
        self.attackHitSet[t.id] = true;
        var isFin = (self.activeAttackCombo === 2 || (self.comboStep === 0 && self.attackDir === 'side'));
        var info = self.getAttackDamageInfo(isFin, self.attackDir);
        var kbMult = (boon.knockbackMult || 1) * (wp.knockbackMult || 1);
        if (curCharId === 'makeobi' && self.activeAttackCombo === 1) kbMult *= 2.4;
        var hitOpts = {
          armorPierce: Boolean(wp.armorPierce) || Boolean(boon.armorPierceAll) || curCharId === 'lug',
          shatterShield: Boolean(wp.shatterBonus && isFin),
          staggerMult: (wp.staggerMult || 1) * (self.activeAttackIsCharge ? 1.5 : 1)
        };
        var wasCharged = t.chargedTimer > 0;
        var wasBurning = t.burnTimer > 0;
        combatHooks.damageTarget(t, info.damage, self.facing * kbMult, info.isCrit, null, self.attackDir, hitOpts);
        // 양자 터널링: 2연타 추가 피해
        if (boon.quantumDoubleHit && !t.dead) {
          var qDmg = Math.max(6, Math.round(info.damage * 0.45));
          combatHooks.damageTarget(t, qDmg, 0, false, '양자 ' + qDmg, self.attackDir, { armorPierce: true });
        }
        // 마찰열 폭풍: 벽 근처 타격 시 화염 폭발
        if (boon.wallSlamFlame && !t.dead && (t.x < 90 || t.x + t.w > (self.world.width - 90))) {
          self.spawnShockwave(t.x + t.w / 2, t.y + t.h / 2, 130, '#ff6b6b', '벽 화염!', 22, 140, 'flame');
        }
        // 모든 공격 화상(줄/듀오)
        if (boon.burnOnHit && !t.dead) {
          t.burnTimer = Math.max(t.burnTimer || 0, 3.0);
          t.burnTick = t.burnTick > 0 ? t.burnTick : 0.45;
          t.burnDmg = Math.max(t.burnDmg || 0, Math.max(6, Math.round(info.damage * 0.25)));
        }
        // 공중 낙뢰(패러데이/갈릴레오 듀오)
        if (!self.grounded && boon.airLightning > 0 && !t.dead) {
          self.addLightningArc(t.x + t.w / 2, Math.max(0, t.y - 220), t.x + t.w / 2, t.y + t.h / 2, '#ffe066');
          combatHooks.damageTarget(t, boon.airLightning, 0, false, '낙뢰 ' + boon.airLightning);
        }
        // 물리×원소 대반응 평가 (무기 표식 적용 전에 기존 원소 태그와 반응 → 이후 새 무기 원소 표식 부여!)
        var heroPhysTag = (self.character && self.character.physicsTag) || null;
        var wObj = self.getWeapon();
        var wPhysTag = (wObj && wObj.physicsTag) || null;
        self.triggerPhysicsReaction(t, [heroPhysTag, wPhysTag], info.damage, camera, combatHooks);
        if (wp.applyElementTag && !t.dead) {
          t.appliedElementTag = wp.applyElementTag;
          t.appliedElementTimer = 5.0;
        }
        self.addComboHit(1);

        // 4) 또르 (전기): 대전 표식 & 3타/대전 대상 연쇄 방전 + 짧은 기절
        if (curCharId === 'tor') {
          t.chargedTimer = 4.0;
          if (isFin || wasCharged) {
            var discDmg = 14 + (b.lightningBonus || 0);
            targets.forEach(function (nt) {
              if (nt.dead || nt.spawnDelay > 0 || nt.id === t.id || !(nt.chargedTimer > 0)) return;
              if (Math.hypot((nt.x + nt.w / 2) - (t.x + t.w / 2), (nt.y + nt.h / 2) - (t.y + t.h / 2)) <= 360) {
                self.addLightningArc(t.x + t.w / 2, t.y + t.h / 2, nt.x + nt.w / 2, nt.y + nt.h / 2, '#ffe066');
                combatHooks.damageTarget(nt, discDmg, self.facing * 0.4, false, '감전 방전 ' + discDmg);
                if (!nt.isBoss) nt.stunTimer = Math.max(nt.stunTimer || 0, 0.45);
              }
            });
            if (!t.isBoss) t.stunTimer = Math.max(t.stunTimer || 0, 0.45);
          }
        }

        // 6) 아토미 (원자): 3타 통통 튀는 원자 파편 3개 분열
        if (curCharId === 'atomy' && isFin && self.attackDir === 'side') {
          for (var ai = 0; ai < 3; ai++) {
            var skipHit = {};
            skipHit[t.id] = true;
            self.spawnProjectile('atom_cluster', Math.max(10, Math.round(info.damage * 0.45)), '#fab005', 0, 15, {
              x: t.x + t.w / 2,
              y: t.y + t.h / 2 - 6,
              vx: self.facing * (180 + ai * 90),
              vy: -260 - ai * 80,
              gravity: 900,
              bouncesLeft: 1,
              life: 0.85,
              pierce: false,
              hitSet: skipHit
            });
          }
        }

        // 7) 히트랩터 (열): 화상(DoT) 누적 + 불타는 적 3타 열폭발
        if (curCharId === 'heatraptor') {
          t.burnTimer = 3.2;
          t.burnTick = t.burnTick > 0 ? t.burnTick : 0.45;
          t.burnDmg = Math.max(6, Math.round(info.damage * 0.28));
          if (isFin && wasBurning) {
            var thermDmg = Math.round(info.damage * 0.85);
            self.spawnShockwave(t.x + t.w / 2, t.y + t.h / 2, 155, '#ff6b6b', '열폭발!', thermDmg, 180, 'flame');
          }
        }

        // 8) 티모스 (시간): 슬로우 + 0.55초 시간차 2단 피해 예약
        if (curCharId === 'timos') {
          t.slowTimer = Math.max(t.slowTimer || 0, 1.8);
          self.timeEchoes.push({
            target: t,
            timer: 0.55,
            maxTimer: 0.55,
            damage: Math.max(8, Math.round(info.damage * 0.48))
          });
        }

        if (self.attackDir === 'down') {
          self.vy = -pCfg.pogoBounceSpeed * (wp.pogoMult || 1);
          self.airJumpsLeft = Math.max(self.airJumpsLeft, self.maxAirJumps);
          self.pogoStreak = (self.pogoStreak || 0) + 1;
          var pogoTxt = self.pogoStreak >= 2 ? (self.pogoStreak + '연속 포고!') : '포고!';
          self.spawnPopup(self.x + self.w / 2, self.y + self.h - 4, pogoTxt, self.pogoStreak >= 3 ? '#ffe066' : '#63e6be', self.pogoStreak >= 3 ? 1.18 : 1.02);
          if (AjunGame.Save && AjunGame.Save.recordPogoStreak) AjunGame.Save.recordPogoStreak(self.pogoStreak);
          self.gainSoul(soulCfg.gainPerPogo);
          if (AjunGame.Sound) AjunGame.Sound.pogo();
          if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.25, 0.35, 70);
        } else {
          self.gainSoul(soulCfg.gainPerHit);
          if (AjunGame.Sound) info.isCrit ? AjunGame.Sound.crit() : AjunGame.Sound.hitCombo(self.comboCount);
          if (info.isCrit && AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.32, 0.25, 80);
        }

        self.lastHitStop = self.activeAttackIsCharge ? 0.062 : (info.isCrit || isFin ? 0.042 : 0.025);
        self.spawnAttackSparks(t.x + t.w / 2, t.y + t.h / 2, self.facing, info.isCrit ? 11 : 7, info.isCrit ? '#ffe066' : null);
        if (AjunGame.Vfx) {
          AjunGame.Vfx.spawnBurst(
            t.x + t.w / 2, t.y + t.h / 2,
            info.isCrit ? '#ffe066' : ((charVfxCfg && charVfxCfg.primary) || self.character.primaryColor || '#ff922b'),
            info.isCrit ? 40 : 28,
            info.isCrit ? Math.max(9, (charVfxCfg && charVfxCfg.burstSpikes) || 9) : ((charVfxCfg && charVfxCfg.burstSpikes) || 7)
          );
        }
        if (camera) {
          camera.addShake(info.isCrit || isFin ? 5.8 : 3.2, 0.09);
          camera.addPunch(self.facing * (info.isCrit ? 5 : 2.5), 0);
        }

        // 무기 퍽: 별빛 수정 망치 3타 수정 충격파
        if (isFin && wp.finisherShockwave) {
          self.spawnShockwave(t.x + t.w / 2, t.y + t.h, 130, '#3bc9db', '수정 강타!', Math.round(info.damage * 0.55), 220);
        }

        // 또르 / 패러데이 연쇄 번개
        var boltDmg = (b.lightningBonus || 0) + (boon.chainLightning ? boon.lightningDamage : 0);
        if (boltDmg > 0) {
          var chains = boon.chainLightning ? boon.lightningChains : 1;
          var chained = 0;
          for (var ti = 0; ti < targets.length && chained < chains; ti++) {
            var nt = targets[ti];
            if (nt.dead || nt.spawnDelay > 0 || nt.id === t.id) continue;
            var dist = Math.hypot((nt.x + nt.w / 2) - (t.x + t.w / 2), (nt.y + nt.h / 2) - (t.y + t.h / 2));
            if (dist < (boon.lightningRange || 190)) {
              self.addLightningArc(t.x + t.w / 2, t.y + t.h / 2, nt.x + nt.w / 2, nt.y + nt.h / 2, '#ffe066');
              combatHooks.damageTarget(nt, boltDmg, self.facing * 0.4, false, '번개 ' + boltDmg);
              chained += 1;
            }
          }
          if (chained === 0 && b.lightningBonus) {
            combatHooks.damageTarget(t, b.lightningBonus, 0, false, '번개 +' + b.lightningBonus);
          }
        }

        // 줄 3타 불꽃 폭발 / 듀오 태양 핵융합 폭발
        if ((isFin && boon.combo3FireBurst) || ((isFin || info.isCrit) && boon.duoFusionCore)) {
          var burstLabel = boon.duoFusionCore ? '핵융합 폭발!' : '열 폭발!';
          var burstDmg = (boon.burstDamage || 20) + (boon.duoFusionCore ? 18 : 0);
          self.spawnShockwave(t.x + t.w / 2, t.y + t.h / 2, boon.duoFusionCore ? 145 : (boon.burstRadius || 110), '#ff6b6b', burstLabel, burstDmg, 140, 'flame');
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

        // 듀오: 갈릴레오×뉴턴 공중 공격 궤도 폭격
        if (!self.grounded && boon.duoOrbitalDrop && self.attackDir !== 'side') {
          self.spawnOrbitalMeteors(t.x + t.w / 2, combatHooks);
        }
      }
    });
  }

  // 상태이상 틱 (화상 DoT · 대전 타이머 · 티모스 시간차 메아리)
  var allTargets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];
  allTargets.forEach(function (et) {
    if (et.dead) return;
    if (et.chargedTimer > 0) et.chargedTimer = Math.max(0, et.chargedTimer - dt);
    if (et.reactionCooldown > 0) et.reactionCooldown = Math.max(0, et.reactionCooldown - dt);
    if (et.appliedElementTimer > 0) {
      et.appliedElementTimer = Math.max(0, et.appliedElementTimer - dt);
      if (et.appliedElementTimer === 0) et.appliedElementTag = null;
    }
    if (et.burnTimer > 0) {
      et.burnTimer = Math.max(0, et.burnTimer - dt);
      et.burnTick = (et.burnTick || 0.45) - dt;
      if (et.burnTick <= 0 && combatHooks && combatHooks.damageTarget) {
        et.burnTick = 0.45;
        combatHooks.damageTarget(et, et.burnDmg || 6, 0, false, '화상 ' + (et.burnDmg || 6));
      }
    }
  });
  this.timeEchoes = this.timeEchoes.filter(function (ec) {
    if (!ec.target || ec.target.dead) return false;
    ec.timer -= dt;
    if (ec.timer <= 0) {
      var ecx = ec.target.x + ec.target.w / 2;
      var ecy = ec.target.y + ec.target.h / 2;
      if (combatHooks && combatHooks.damageTarget) {
        combatHooks.damageTarget(ec.target, ec.damage, 0, true, '시간차!');
      }
      if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(ecx, ecy, '#9775fa', 26, 8);
      self.spawnShockwave(ecx, ecy, 58, '#ffd43b', null, 0, 0, 'time');
      return false;
    }
    return true;
  });

  // 투사체 업데이트 (부메랑 + 메아리 반사 + 유도 + 테슬라 구체 + 바운스 + 낙하 사과 + 상승 기류 증폭 + 패리 그로기)
  this.projectiles = this.projectiles.filter(function (pr) {
    var targets = (combatHooks && combatHooks.getTargets) ? combatHooks.getTargets() : [];

    // 환경 기믹 역이용: 상승 기류(wind_updraft)를 통과한 플레이어 투사체 증폭!
    if (!pr.windBoosted && self.world.props) {
      for (var wpi = 0; wpi < self.world.props.length; wpi++) {
        var wpProp = self.world.props[wpi];
        if (!wpProp || wpProp.broken || wpProp.kind !== 'wind_updraft') continue;
        if (pr.x > wpProp.x && pr.x < wpProp.x + wpProp.w && pr.y > wpProp.y && pr.y < wpProp.y + wpProp.h) {
          pr.windBoosted = true;
          pr.damage = Math.round(pr.damage * 1.35);
          pr.radius = Math.round((pr.radius || 14) * 1.4);
          pr.vx *= 1.25;
          self.spawnPopup(pr.x, pr.y - 18, '바람 증폭!', '#74c0fc', 0.96);
          break;
        }
      }
    }

    // 10) 에노스 유도 에너지 구체
    if (pr.homing && targets.length) {
      var hBest = null;
      var hDist = 560;
      for (var hi = 0; hi < targets.length; hi++) {
        var ht = targets[hi];
        if (ht.dead || ht.spawnDelay > 0 || pr.hitSet[ht.id]) continue;
        var d = Math.hypot((ht.x + ht.w / 2) - pr.x, (ht.y + ht.h / 2) - pr.y);
        if (d < hDist) { hDist = d; hBest = ht; }
      }
      if (hBest) {
        var curSpd = Math.max(360, Math.hypot(pr.vx, pr.vy));
        var desVx = ((hBest.x + hBest.w / 2) - pr.x) / Math.max(1, hDist) * curSpd;
        var desVy = ((hBest.y + hBest.h / 2) - pr.y) / Math.max(1, hDist) * curSpd;
        var steer = Math.min(1, dt * 7.5);
        pr.vx += (desVx - pr.vx) * steer;
        pr.vy += (desVy - pr.vy) * steer;
        pr.facing = pr.vx >= 0 ? 1 : -1;
      }
    }

    // 4) 또르 테슬라 구체 주기적 번개 방전
    if (pr.teslaPulseTimer != null) {
      pr.teslaPulseTimer -= dt;
      if (pr.teslaPulseTimer <= 0) {
        pr.teslaPulseTimer = 0.24;
        for (var zi = 0; zi < targets.length; zi++) {
          var zt = targets[zi];
          if (zt.dead || zt.spawnDelay > 0) continue;
          if (Math.hypot((zt.x + zt.w / 2) - pr.x, (zt.y + zt.h / 2) - pr.y) <= 190) {
            self.addLightningArc(pr.x, pr.y, zt.x + zt.w / 2, zt.y + zt.h / 2, '#ffe066');
            if (combatHooks && combatHooks.damageTarget) combatHooks.damageTarget(zt, Math.max(10, Math.round(pr.damage * 0.45)), 0, false, '테슬라!');
            break;
          }
        }
      }
    }

    if (pr.returning && pr.life < pr.maxLife * 0.55) {
      var backDx = (self.x + self.w / 2) - pr.x;
      var backDy = (self.y + self.h / 2) - pr.y;
      var bDist = Math.max(1, Math.hypot(backDx, backDy));
      pr.vx = (backDx / bDist) * 620;
      pr.vy = (backDy / bDist) * 620;
      if (bDist < 34) return false;
    }
    if (pr.gravity) pr.vy += pr.gravity * dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;

    // 5) 하니 음파 메아리 반사 (벽 또는 460px 도달)
    if (pr.echoBounces > 0 && (pr.x < 24 || pr.x > self.world.width - 24 || Math.abs(pr.x - (pr.originX || pr.x)) >= 460)) {
      pr.vx = -pr.vx;
      pr.facing = -pr.facing;
      pr.originX = pr.x;
      pr.echoBounces -= 1;
      pr.hitSet = {};
      self.spawnPopup(pr.x, pr.y - 20, '메아리!', '#74c0fc', 0.92);
    }

    // 6) 아토미 원자 파편 바닥 바운스
    if (pr.bouncesLeft > 0 && pr.y >= self.world.groundY - 8 && pr.vy > 0) {
      pr.y = self.world.groundY - 8;
      pr.vy = -Math.abs(pr.vy) * 0.62;
      pr.bouncesLeft -= 1;
      pr.hitSet = {};
    }

    // 2) 그라몽 낙하 사과 바닥 충돌 → 중력 충격파!
    if (pr.kind === 'gravity_apple' && pr.y >= self.world.groundY - 12) {
      self.spawnShockwave(pr.x, self.world.groundY, 135, '#74c66b', '사과 쿵!', Math.max(22, pr.damage), 280, 'gravity');
      if (camera) camera.addShake(6, 0.14);
      return false;
    }

    if (pr.kind === 'orbital_meteor' && pr.y >= self.world.groundY - 12) {
      self.spawnShockwave(pr.x, self.world.groundY, 105, '#ffd43b', null, Math.round(pr.damage * 0.7), 180);
      return false;
    }

    var alive = true;
    for (var ti = 0; ti < targets.length; ti++) {
      var t = targets[ti];
      if (t.dead || t.spawnDelay > 0 || pr.hitSet[t.id]) continue;
      if (pr.x + pr.radius > t.x && pr.x - pr.radius < t.x + t.w && pr.y + pr.radius > t.y && pr.y - pr.radius < t.y + t.h) {
        pr.hitSet[t.id] = true;
        var pOpts = pr.staggerBonus ? { staggerMult: 1 + pr.staggerBonus * 2, armorPierce: true } : null;
        combatHooks.damageTarget(t, pr.damage, pr.facing * 0.7 * (pr.knockbackMult || 1), pr.kind === 'spell' || pr.kind === 'parry_reflect', null, 'side', pOpts);
        self.addComboHit(1);
        self.spawnAttackSparks(pr.x, pr.y, pr.facing, 6, pr.primaryColor);
        self.gainSoul(8);

        if (pr.triggerIgnition && !t.dead) {
          self.triggerPhysicsReaction(t, ['heat'], pr.damage, camera, combatHooks, 'gas_flammable');
        }
        if (pr.kind === 'flame_burst' || boon.burnOnHit) {
          t.burnTimer = 3.2;
          t.burnTick = t.burnTick > 0 ? t.burnTick : 0.45;
          t.burnDmg = Math.max(6, Math.round(pr.damage * 0.3));
        }
        if (pr.kind === 'gravity_apple') {
          self.spawnShockwave(pr.x, pr.y, 135, '#74c66b', '사과 쿵!', Math.max(22, pr.damage), 280, 'gravity');
          alive = false;
          break;
        }

        // 듀오: 패러데이×맥스웰 전자기장 폭풍 (파동에 3연쇄 번개!)
        if (boon.duoEmStorm && (pr.kind === 'twin_wave' || pr.kind === 'sound_wave' || pr.kind === 'crescent' || pr.kind === 'spell')) {
          var chainLeft = 2;
          targets.forEach(function (nt) {
            if (chainLeft <= 0 || nt.dead || nt.spawnDelay > 0 || nt.id === t.id) return;
            if (Math.hypot((nt.x + nt.w / 2) - pr.x, (nt.y + nt.h / 2) - pr.y) < 220) {
              self.addLightningArc(pr.x, pr.y, nt.x + nt.w / 2, nt.y + nt.h / 2, '#74c0fc');
              combatHooks.damageTarget(nt, boon.lightningDamage || 14, pr.facing * 0.4, false, '폭풍 번개');
              chainLeft -= 1;
            }
          });
        }

        if (camera) camera.addShake(pr.kind === 'spell' || pr.kind === 'parry_reflect' ? 5 : 2.5, 0.06);
        if (AjunGame.Sound) AjunGame.Sound.hit();
        if (!pr.pierce) { alive = false; break; }
      }
    }
    return alive && pr.life > 0 && pr.x > -60 && pr.x < self.world.width + 60;
  });

  // 충격파 업데이트
  this.shockwaves = this.shockwaves.filter(function (sw) {
    if (sw.frozen) return true;
    sw.life -= dt;
    var prog = 1 - sw.life / sw.maxLife;
    sw.radius = 12 + (sw.maxRadius - 12) * Math.min(1, prog);
    if (sw.damage > 0 && combatHooks && combatHooks.getTargets) {
      combatHooks.getTargets().forEach(function (t) {
        if (t.dead || t.spawnDelay > 0 || sw.hitSet[t.id]) return;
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
        if (t.dead || t.spawnDelay > 0 || a.hitSet[t.id]) return;
        if (a.x < t.x + t.w && a.x + self.w > t.x && a.y < t.y + t.h && a.y + self.h > t.y) {
          a.hitSet[t.id] = true;
          combatHooks.damageTarget(t, boon.dashAfterimageDamage, a.facing * 0.3, false, '시공간 ' + boon.dashAfterimageDamage);
          t.slowTimer = Math.max(t.slowTimer || 0, boon.slowDuration || 2.0);
        }
      });
    }
    return a.life > 0;
  });

  if (this.slashVfx && !this.slashVfx.frozen) {
    this.slashVfx.timer -= dt;
    if (this.slashVfx.timer <= 0) this.slashVfx = null;
  }
  this.lightningArcs = this.lightningArcs.filter(function (l) { l.life -= dt; return l.life > 0; });
  this.particles = this.particles.filter(function (pt) {
    if (pt.frozen) return true;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.vRot) pt.rot = (pt.rot || 0) + pt.vRot * dt;
    if (pt.kind !== 'streak') {
      var grav = pt.kind === 'flame_drop' ? -80 : (pt.kind === 'music_note' ? 20 : (pt.kind === 'wind_ribbon' ? 40 : (pt.kind === 'star' ? 180 : 420)));
      pt.vy += grav * dt;
    }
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
