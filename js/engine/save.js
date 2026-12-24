/**
 * 영구 진행 저장소(localStorage) + 현재 탐험(Run) 상태 관리 엔진
 * 하데스식 재화 이원화(임시 재화 vs 영구 재화)를 엄격히 분리 관리합니다.
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Save = (function () {
  var KEY = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEY) || 'ajun_storybook_roguelite_v2';

  var DEFAULT_PERSIST = {
    starShards: 12,                     // 첫 방문 체험용 작은 선물 (별조각 12개 -> 거울 바로 체험!)
    permGold: 150,                      // 영구 게임 머니
    upgrades: {
      max_hp: 0,
      attack_power: 0,
      dash_mastery: 0,
      death_defiance: 0,
      loot_luck: 0,
      starting_coins: 0
    },
    unlockedCharacters: ['kini'],
    selectedCharId: 'kini',
    ownedCampItems: ['cozy_tent', 'warm_campfire'],
    placedCampItems: ['cozy_tent', 'warm_campfire'],
    highestStageCleared: 0,             // 0..10 (1번 수소 H = stageIndex 0)
    defeatedBosses: [],
    bestKills: 0,
    bestTimeSec: 0,
    totalRuns: 0
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  var persist = clone(DEFAULT_PERSIST);
  var run = {
    active: false,
    inBasecamp: true,
    stageIndex: 0,
    chamberIndex: 0,
    chamberRewardType: 'boon',
    nightChallenge: false,
    runCoins: 0,
    runItems: { berry_potion: 1 },      // 기본 열매 물약 1개 지급
    craftedWeapons: ['wood_sword'],
    equippedWeaponId: 'wood_sword',
    activeBoons: [],
    deathDefiancesLeft: 0,
    runKills: 0,
    bossesKilled: 0,
    earnedStarShards: 0,
    earnedPermGold: 0,
    startTimeMs: 0,
    elapsedSec: 0
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          persist = Object.assign(clone(DEFAULT_PERSIST), parsed);
          persist.upgrades = Object.assign(clone(DEFAULT_PERSIST.upgrades), parsed.upgrades || {});
          if (!Array.isArray(persist.unlockedCharacters) || !persist.unlockedCharacters.length) {
            persist.unlockedCharacters = ['kini'];
          }
          if (!Array.isArray(persist.ownedCampItems)) persist.ownedCampItems = ['cozy_tent', 'warm_campfire'];
          if (!Array.isArray(persist.placedCampItems)) persist.placedCampItems = persist.ownedCampItems.slice();
          if (!Array.isArray(persist.defeatedBosses)) persist.defeatedBosses = [];
        }
      }
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(persist));
    } catch (e) {}
  }

  function getUpgradeData(id) {
    return (AjunGame.DATA.UPGRADES || []).find(function (u) { return u.id === id; }) || null;
  }

  function getUpgradeLevel(id) {
    return (persist.upgrades && persist.upgrades[id]) || 0;
  }

  function getUpgradeCost(id) {
    var u = getUpgradeData(id);
    if (!u) return 9999;
    var lv = getUpgradeLevel(id);
    if (lv >= u.maxLevel) return null;
    return u.baseStarCost + lv * u.costStep;
  }

  function buyMirrorUpgrade(id) {
    var u = getUpgradeData(id);
    if (!u) return { ok: false, msg: '항목을 찾을 수 없어요.' };
    var lv = getUpgradeLevel(id);
    if (lv >= u.maxLevel) return { ok: false, msg: '이미 최고 단계예요!' };
    var cost = getUpgradeCost(id);
    if (persist.starShards < cost) return { ok: false, msg: '별조각이 부족해요!' };
    persist.starShards -= cost;
    persist.upgrades[id] = lv + 1;
    save();
    return { ok: true, level: lv + 1, upgrade: u };
  }

  function startNewRun(stageIndex, nightChallenge) {
    var startCoins = getUpgradeLevel('starting_coins') * 50;
    var ddLevel = getUpgradeLevel('death_defiance');
    run = {
      active: true,
      inBasecamp: false,
      stageIndex: Math.max(0, Math.min((AjunGame.DATA.BOSSES || []).length - 1, stageIndex || 0)),
      chamberIndex: 0,
      chamberRewardType: 'boon',
      nightChallenge: Boolean(nightChallenge),
      runCoins: startCoins,
      runItems: { berry_potion: 1 },
      craftedWeapons: ['wood_sword'],
      equippedWeaponId: 'wood_sword',
      activeBoons: [],
      deathDefiancesLeft: ddLevel,
      runKills: 0,
      bossesKilled: 0,
      earnedStarShards: 0,
      earnedPermGold: 0,
      startTimeMs: Date.now(),
      elapsedSec: 0
    };
    persist.totalRuns = (persist.totalRuns || 0) + 1;
    save();
    return run;
  }

  function finalizeReturnReport(reason) {
    var elapsed = Math.max(1, Math.round(run.elapsedSec || 0));
    var lostCoins = run.runCoins;
    var lostItems = {};
    Object.keys(run.runItems).forEach(function (k) {
      if (run.runItems[k] > 0) lostItems[k] = run.runItems[k];
    });

    var convertedPerm = 0;
    var rCfg = (window.GAME_CONFIG && window.GAME_CONFIG.ROGUELITE) || {};
    if (rCfg.convertRunCoinsOnDeath && lostCoins > 0) {
      convertedPerm = Math.floor(lostCoins * (rCfg.runCoinConversionRate || 0.25));
      if (convertedPerm > 0) {
        persist.permGold += convertedPerm;
      }
    }

    var isNewKillRecord = run.runKills > (persist.bestKills || 0);
    var isNewTimeRecord = elapsed > (persist.bestTimeSec || 0);
    if (isNewKillRecord) persist.bestKills = run.runKills;
    if (isNewTimeRecord) persist.bestTimeSec = elapsed;

    var report = {
      reason: reason || 'defeat',
      stageIndex: run.stageIndex,
      chamberIndex: run.chamberIndex,
      elapsedSec: elapsed,
      kills: run.runKills,
      bossesKilled: run.bossesKilled,
      lostCoins: lostCoins,
      lostItems: lostItems,
      convertedPermGold: convertedPerm,
      earnedStarShards: run.earnedStarShards,
      earnedPermGold: run.earnedPermGold,
      boonCount: run.activeBoons.length,
      isNewKillRecord: isNewKillRecord,
      isNewTimeRecord: isNewTimeRecord
    };

    // 임시 탐험 재화 초기화 + 베이스캠프 복귀
    run.active = false;
    run.inBasecamp = true;
    run.chamberIndex = 0;
    run.runCoins = 0;
    run.runItems = { berry_potion: 1 };
    run.craftedWeapons = ['wood_sword'];
    run.equippedWeaponId = 'wood_sword';
    run.activeBoons = [];
    run.runKills = 0;
    run.bossesKilled = 0;
    run.earnedStarShards = 0;
    run.earnedPermGold = 0;
    run.elapsedSec = 0;
    save();
    return report;
  }

  function addRunCoins(amount) {
    run.runCoins += Math.max(0, Math.round(amount));
  }

  function addRunItem(itemId, count) {
    var n = count || 1;
    run.runItems[itemId] = (run.runItems[itemId] || 0) + n;
  }

  function consumeRunItem(itemId, count) {
    var n = count || 1;
    if ((run.runItems[itemId] || 0) < n) return false;
    run.runItems[itemId] -= n;
    if (run.runItems[itemId] <= 0) delete run.runItems[itemId];
    return true;
  }

  function addStarShards(amount) {
    var n = Math.max(0, Math.round(amount));
    persist.starShards += n;
    run.earnedStarShards += n;
    save();
  }

  function addPermGold(amount) {
    var n = Math.max(0, Math.round(amount));
    persist.permGold += n;
    run.earnedPermGold += n;
    save();
  }

  function markBossDefeated(bossId, stageIndex) {
    if (persist.defeatedBosses.indexOf(bossId) === -1) {
      persist.defeatedBosses.push(bossId);
    }
    if (stageIndex + 1 > (persist.highestStageCleared || 0)) {
      persist.highestStageCleared = stageIndex + 1;
    }
    run.bossesKilled += 1;
    save();
  }

  function getWeapon(id) {
    return (AjunGame.DATA.WEAPONS || []).find(function (w) { return w.id === id; }) || AjunGame.DATA.WEAPONS[0];
  }

  function canCraftWeapon(id) {
    var w = getWeapon(id);
    if (!w) return false;
    if (run.craftedWeapons.indexOf(id) >= 0) return false;
    if (run.runCoins < (w.craftCost.runCoins || 0)) return false;
    var mats = w.craftCost.materials || [];
    for (var i = 0; i < mats.length; i++) {
      if ((run.runItems[mats[i].itemId] || 0) < mats[i].count) return false;
    }
    return true;
  }

  function craftWeapon(id) {
    var w = getWeapon(id);
    if (!w) return { ok: false, msg: '무기를 찾을 수 없어요.' };
    if (run.craftedWeapons.indexOf(id) >= 0) {
      run.equippedWeaponId = id;
      return { ok: true, equippedOnly: true, weapon: w };
    }
    if (!canCraftWeapon(id)) return { ok: false, msg: '탐험 코인이나 재료가 아직 부족해요.' };
    run.runCoins -= w.craftCost.runCoins || 0;
    (w.craftCost.materials || []).forEach(function (m) {
      consumeRunItem(m.itemId, m.count);
    });
    run.craftedWeapons.push(id);
    run.equippedWeaponId = id;
    return { ok: true, weapon: w };
  }

  function equipWeapon(id) {
    if (run.craftedWeapons.indexOf(id) === -1) return false;
    run.equippedWeaponId = id;
    return true;
  }

  function addBoon(boon) {
    if (!boon) return false;
    if (run.activeBoons.some(function (b) { return b.id === boon.id; })) return false;
    run.activeBoons.push(boon);
    return true;
  }

  function isCharacterUnlocked(charId) {
    return persist.unlockedCharacters.indexOf(charId) >= 0;
  }

  function getNextLockedCharacterId() {
    var list = (AjunGame.DATA.CHARACTERS || []).slice().sort(function (a, b) { return a.tier - b.tier; });
    for (var i = 0; i < list.length; i++) {
      if (!isCharacterUnlocked(list[i].id)) return list[i].id;
    }
    return null;
  }

  function unlockCharacter(charId) {
    var ch = (AjunGame.DATA.CHARACTERS || []).find(function (c) { return c.id === charId; });
    if (!ch) return { ok: false, msg: '캐릭터를 찾을 수 없어요.' };
    if (isCharacterUnlocked(charId)) {
      persist.selectedCharId = charId;
      save();
      return { ok: true, selectedOnly: true, character: ch };
    }
    if (persist.permGold < ch.unlockCost) {
      return { ok: false, msg: '영구 게임 머니가 ' + (ch.unlockCost - persist.permGold) + '개 부족해요!' };
    }
    persist.permGold -= ch.unlockCost;
    persist.unlockedCharacters.push(charId);
    persist.selectedCharId = charId;
    save();
    return { ok: true, character: ch };
  }

  function selectCharacter(charId) {
    if (!isCharacterUnlocked(charId)) return false;
    persist.selectedCharId = charId;
    save();
    return true;
  }

  function getSelectedCharacter() {
    var list = AjunGame.DATA.CHARACTERS || [];
    return list.find(function (c) { return c.id === persist.selectedCharId; }) || list[0];
  }

  function buyCampItem(itemId) {
    var item = (AjunGame.DATA.CAMP_ITEMS || []).find(function (c) { return c.id === itemId; });
    if (!item) return { ok: false, msg: '장식을 찾을 수 없어요.' };
    if (persist.ownedCampItems.indexOf(itemId) >= 0) {
      return toggleCampItem(itemId);
    }
    if (persist.permGold < item.cost) {
      return { ok: false, msg: '영구 게임 머니가 부족해요!' };
    }
    persist.permGold -= item.cost;
    persist.ownedCampItems.push(itemId);
    persist.placedCampItems.push(itemId);
    save();
    return { ok: true, item: item };
  }

  function toggleCampItem(itemId) {
    if (persist.ownedCampItems.indexOf(itemId) === -1) return { ok: false, msg: '먼저 구매해 주세요.' };
    var idx = persist.placedCampItems.indexOf(itemId);
    if (idx >= 0) {
      persist.placedCampItems.splice(idx, 1);
    } else {
      persist.placedCampItems.push(itemId);
    }
    save();
    return { ok: true, placed: idx === -1 };
  }

  function getBoonEffects() {
    var eff = {
      moveSpeedMult: 1,
      jumpForceMult: 1,
      airControlMult: 1,
      airAttackMult: 1,
      fallingBonusDamage: 0,
      landingShockwave: false,
      shockwaveRadius: 0,
      shockwaveDamage: 0,
      airborneForce: 0,
      knockbackMult: 1,
      attackDamageBonus: 0,
      attackDamageMult: 1,
      chainLightning: false,
      lightningDamage: 0,
      lightningChains: 0,
      lightningRange: 0,
      magnetRadiusBonus: 0,
      dropRateMult: 1,
      combo3FireBurst: false,
      burstRadius: 0,
      burstDamage: 0,
      healOnKill: 0,
      twinWave: false,
      waveDamageRatio: 0,
      attackRangeBonus: 0,
      shieldCooldown: 0,
      dashAfterimageDamage: 0,
      slowFactor: 1,
      slowDuration: 0,
      dashCooldownMult: 1,
      invulnBonusSec: 0,
      guaranteedCritAfterDash: false,
      critChanceBonus: 0,
      critScatterCount: 0,
      scatterDamage: 0,
      finisherScaleMult: 1,
      finisherRadiusBonus: 0
    };
    run.activeBoons.forEach(function (b) {
      var e = b.effect || {};
      if (e.moveSpeedMult) eff.moveSpeedMult *= e.moveSpeedMult;
      if (e.jumpForceMult) eff.jumpForceMult *= e.jumpForceMult;
      if (e.airControlMult) eff.airControlMult *= e.airControlMult;
      if (e.airAttackMult) eff.airAttackMult *= e.airAttackMult;
      if (e.fallingBonusDamage) eff.fallingBonusDamage += e.fallingBonusDamage;
      if (e.landingShockwave) {
        eff.landingShockwave = true;
        eff.shockwaveRadius = Math.max(eff.shockwaveRadius, e.shockwaveRadius || 120);
        eff.shockwaveDamage += e.shockwaveDamage || 16;
        eff.airborneForce = Math.max(eff.airborneForce, e.airborneForce || 280);
      }
      if (e.knockbackMult) eff.knockbackMult *= e.knockbackMult;
      if (e.attackDamageBonus) eff.attackDamageBonus += e.attackDamageBonus;
      if (e.attackDamageMult) eff.attackDamageMult *= e.attackDamageMult;
      if (e.chainLightning) {
        eff.chainLightning = true;
        eff.lightningDamage += e.lightningDamage || 12;
        eff.lightningChains = Math.max(eff.lightningChains, e.lightningChains || 2);
        eff.lightningRange = Math.max(eff.lightningRange, e.lightningRange || 170);
      }
      if (e.magnetRadiusBonus) eff.magnetRadiusBonus += e.magnetRadiusBonus;
      if (e.dropRateMult) eff.dropRateMult *= e.dropRateMult;
      if (e.combo3FireBurst) {
        eff.combo3FireBurst = true;
        eff.burstRadius = Math.max(eff.burstRadius, e.burstRadius || 110);
        eff.burstDamage += e.burstDamage || 20;
      }
      if (e.healOnKill) eff.healOnKill += e.healOnKill;
      if (e.twinWave) {
        eff.twinWave = true;
        eff.waveDamageRatio = Math.max(eff.waveDamageRatio, e.waveDamageRatio || 0.55);
        eff.attackRangeBonus += e.attackRangeBonus || 26;
      }
      if (e.shieldCooldown) eff.shieldCooldown = e.shieldCooldown;
      if (e.dashAfterimageDamage) {
        eff.dashAfterimageDamage += e.dashAfterimageDamage;
        eff.slowFactor = Math.min(eff.slowFactor, e.slowFactor || 0.5);
        eff.slowDuration = Math.max(eff.slowDuration, e.slowDuration || 2.0);
      }
      if (e.dashCooldownMult) eff.dashCooldownMult *= e.dashCooldownMult;
      if (e.invulnBonusSec) eff.invulnBonusSec += e.invulnBonusSec;
      if (e.guaranteedCritAfterDash) eff.guaranteedCritAfterDash = true;
      if (e.critChanceBonus) eff.critChanceBonus += e.critChanceBonus;
      if (e.critScatterCount) {
        eff.critScatterCount = Math.max(eff.critScatterCount, e.critScatterCount);
        eff.scatterDamage += e.scatterDamage || 11;
      }
      if (e.finisherScaleMult) eff.finisherScaleMult *= e.finisherScaleMult;
      if (e.finisherRadiusBonus) eff.finisherRadiusBonus += e.finisherRadiusBonus;
    });
    return eff;
  }

  load();

  return {
    getPersist: function () { return persist; },
    getRun: function () { return run; },
    save: save,
    load: load,
    getUpgradeLevel: getUpgradeLevel,
    getUpgradeCost: getUpgradeCost,
    buyMirrorUpgrade: buyMirrorUpgrade,
    startNewRun: startNewRun,
    finalizeReturnReport: finalizeReturnReport,
    addRunCoins: addRunCoins,
    addRunItem: addRunItem,
    consumeRunItem: consumeRunItem,
    addStarShards: addStarShards,
    addPermGold: addPermGold,
    markBossDefeated: markBossDefeated,
    getWeapon: getWeapon,
    canCraftWeapon: canCraftWeapon,
    craftWeapon: craftWeapon,
    equipWeapon: equipWeapon,
    addBoon: addBoon,
    isCharacterUnlocked: isCharacterUnlocked,
    getNextLockedCharacterId: getNextLockedCharacterId,
    unlockCharacter: unlockCharacter,
    selectCharacter: selectCharacter,
    getSelectedCharacter: getSelectedCharacter,
    buyCampItem: buyCampItem,
    toggleCampItem: toggleCampItem,
    getBoonEffects: getBoonEffects
  };
})();
