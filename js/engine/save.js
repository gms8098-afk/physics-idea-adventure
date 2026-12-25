/**
 * 3슬롯 영구 진행 저장소(localStorage) + 백업 내보내기/불러오기 + 현재 탐험(Run) 상태 엔진
 * - 슬롯 1: 아준이 모험 / 슬롯 2: 아빠 테스트 / 슬롯 3: 자유 슬롯 (이름 수정·초기화·테스트 프리셋 지원)
 * - 기존 단일 저장 키(ajun_storybook_roguelite_v2)는 첫 실행 시 자동으로 슬롯 1로 마이그레이션됩니다.
 * - 하데스식 재화 이원화(임시 재화 vs 영구 재화)를 엄격히 분리 관리합니다.
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Save = (function () {
  var LEGACY_KEY = (window.GAME_CONFIG && window.GAME_CONFIG.STORAGE_KEY) || 'ajun_storybook_roguelite_v2';
  var SLOTS_KEY = (window.GAME_CONFIG && window.GAME_CONFIG.SLOTS_STORAGE_KEY) || 'ajun_storybook_roguelite_slots_v3';
  var SLOT_IDS = [1, 2, 3];
  var DEFAULT_SLOT_NAMES = {
    1: '아준이 모험',
    2: '아빠 테스트',
    3: '자유 슬롯'
  };
  var BACKUP_PREFIX = 'AJUN3:';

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
    partnerCharId: null,
    ownedCampItems: ['cozy_tent', 'warm_campfire'],
    placedCampItems: ['cozy_tent', 'warm_campfire'],
    highestStageCleared: 0,             // 0..10 (1번 수소 H = stageIndex 0)
    defeatedBosses: [],
    clearCount: 0,
    bestKills: 0,
    bestTimeSec: 0,
    bestCombo: 0,
    totalRuns: 0,
    difficultyMode: 'cheer',
    godModeStacks: 0,
    achievements: [],
    stats: {
      totalKills: 0,
      nightKills: 0,
      totalParries: 0,
      totalPerfectDodges: 0,
      maxPogoStreak: 0,
      duoBoonsPicked: 0,
      noHitBosses: 0,
      deathDefianceWins: 0
    },
    bestiary: {},
    seenScientists: [],
    discoveredReactions: [],
    discoveredBoons: [],
    discoveredDuos: [],
    discoveredBridges: [],
    completedQuizzes: [],
    quizAttempts: 0,
    quizCorrect: 0
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizePersist(parsed) {
    var base = clone(DEFAULT_PERSIST);
    if (!parsed || typeof parsed !== 'object') return base;
    var p = Object.assign(base, parsed);
    p.starShards = Math.max(0, Math.round(Number(p.starShards) || 0));
    p.permGold = Math.max(0, Math.round(Number(p.permGold) || 0));
    p.upgrades = Object.assign(clone(DEFAULT_PERSIST.upgrades), parsed.upgrades || {});
    if (!Array.isArray(p.unlockedCharacters) || !p.unlockedCharacters.length) {
      p.unlockedCharacters = ['kini'];
    }
    if (!p.selectedCharId || p.unlockedCharacters.indexOf(p.selectedCharId) === -1) {
      p.selectedCharId = p.unlockedCharacters[0] || 'kini';
    }
    if (p.unlockedCharacters.length >= 2) {
      if (!p.partnerCharId || p.partnerCharId === p.selectedCharId || p.unlockedCharacters.indexOf(p.partnerCharId) === -1) {
        p.partnerCharId = p.unlockedCharacters.find(function (cid) { return cid !== p.selectedCharId; }) || null;
      }
    } else {
      p.partnerCharId = null;
    }
    if (!Array.isArray(p.ownedCampItems)) p.ownedCampItems = ['cozy_tent', 'warm_campfire'];
    if (!Array.isArray(p.placedCampItems)) p.placedCampItems = p.ownedCampItems.slice();
    if (!Array.isArray(p.defeatedBosses)) p.defeatedBosses = [];
    p.highestStageCleared = Math.max(0, Math.min(10, Number(p.highestStageCleared) || 0));
    p.clearCount = Math.max(0, Math.round(Number(p.clearCount) || 0));
    p.bestKills = Math.max(0, Number(p.bestKills) || 0);
    p.bestTimeSec = Math.max(0, Number(p.bestTimeSec) || 0);
    p.bestCombo = Math.max(0, Number(p.bestCombo) || 0);
    p.totalRuns = Math.max(0, Number(p.totalRuns) || 0);
    p.difficultyMode = (p.difficultyMode === 'normal' || p.difficultyMode === 'challenge' || p.difficultyMode === 'cheer') ? p.difficultyMode : 'cheer';
    p.godModeStacks = Math.max(0, Math.min(7, Math.round(Number(p.godModeStacks) || 0)));
    if (!Array.isArray(p.achievements)) p.achievements = [];
    p.stats = Object.assign(clone(DEFAULT_PERSIST.stats), (parsed.stats && typeof parsed.stats === 'object') ? parsed.stats : {});
    if (!p.bestiary || typeof p.bestiary !== 'object') p.bestiary = {};
    if (!Array.isArray(p.seenScientists)) p.seenScientists = [];
    if (!Array.isArray(p.discoveredReactions)) p.discoveredReactions = [];
    if (!Array.isArray(p.discoveredBoons)) p.discoveredBoons = [];
    if (!Array.isArray(p.discoveredDuos)) p.discoveredDuos = [];
    if (!Array.isArray(p.discoveredBridges)) p.discoveredBridges = [];
    if (!Array.isArray(p.completedQuizzes)) p.completedQuizzes = [];
    p.quizAttempts = Math.max(0, Math.round(Number(p.quizAttempts) || 0));
    p.quizCorrect = Math.max(0, Math.round(Number(p.quizCorrect) || 0));
    return p;
  }

  function makeEmptySlot(id) {
    return {
      id: id,
      name: DEFAULT_SLOT_NAMES[id] || ('슬롯 ' + id),
      empty: true,
      isTestSlot: false,
      updatedAt: 0,
      persist: null
    };
  }

  function makeFreshRun() {
    return {
      active: false,
      inBasecamp: true,
      boardMode: false,
      boardRun: null,
      activeCompounds: [],
      dayShopDiscount: false,
      stageIndex: 0,
      chamberIndex: 0,
      chamberRewardType: 'boon',
      nightChallenge: false,
      runCoins: 0,
      runItems: { berry_potion: 1 },      // 기본 열매 물약 1개 지급
      craftedWeapons: ['wood_sword'],
      equippedWeaponId: 'wood_sword',
      activeBoons: [],
      boonBoxBuyCount: 0,
      deathDefiancesLeft: 0,
      rerollsLeft: 1,
      maxCombo: 0,
      parryCount: 0,
      perfectDodgeCount: 0,
      bossTookDamage: false,
      usedDeathDefianceThisRoom: false,
      runKills: 0,
      bossesKilled: 0,
      earnedStarShards: 0,
      earnedPermGold: 0,
      startTimeMs: 0,
      elapsedSec: 0
    };
  }

  function makeDefaultStore() {
    return {
      version: 3,
      activeSlotId: 1,
      slots: {
        '1': {
          id: 1,
          name: DEFAULT_SLOT_NAMES[1],
          empty: false,
          isTestSlot: false,
          updatedAt: Date.now(),
          persist: clone(DEFAULT_PERSIST)
        },
        '2': makeEmptySlot(2),
        '3': makeEmptySlot(3)
      }
    };
  }

  function validSlotId(slotId) {
    var n = parseInt(slotId, 10);
    return (n >= 1 && n <= 3) ? n : store.activeSlotId || 1;
  }

  function getSlotObj(slotId) {
    var id = validSlotId(slotId);
    if (!store.slots[String(id)]) {
      store.slots[String(id)] = makeEmptySlot(id);
    }
    return store.slots[String(id)];
  }

  var store = makeDefaultStore();
  var persist = store.slots['1'].persist;
  var run = makeFreshRun();

  function writeStore() {
    try {
      localStorage.setItem(SLOTS_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function load() {
    var loaded = false;
    try {
      var rawV3 = localStorage.getItem(SLOTS_KEY);
      if (rawV3) {
        var parsedV3 = JSON.parse(rawV3);
        if (parsedV3 && typeof parsedV3 === 'object' && parsedV3.slots) {
          var next = makeDefaultStore();
          next.activeSlotId = (parsedV3.activeSlotId >= 1 && parsedV3.activeSlotId <= 3) ? parseInt(parsedV3.activeSlotId, 10) : 1;
          SLOT_IDS.forEach(function (id) {
            var s = parsedV3.slots[String(id)];
            if (s && typeof s === 'object') {
              var isEmpty = Boolean(s.empty) && !s.persist;
              next.slots[String(id)] = {
                id: id,
                name: (typeof s.name === 'string' && s.name.trim()) ? s.name.trim().slice(0, 14) : DEFAULT_SLOT_NAMES[id],
                empty: isEmpty,
                isTestSlot: Boolean(s.isTestSlot),
                updatedAt: Number(s.updatedAt) || 0,
                persist: isEmpty ? null : normalizePersist(s.persist)
              };
            } else {
              next.slots[String(id)] = makeEmptySlot(id);
            }
          });
          store = next;
          loaded = true;
        }
      }
    } catch (e) {}

    if (!loaded) {
      store = makeDefaultStore();
      // 기존 단일 저장 데이터(ajun_storybook_roguelite_v2) 자동 마이그레이션 -> 슬롯 1
      try {
        var rawLegacy = localStorage.getItem(LEGACY_KEY);
        if (rawLegacy) {
          var parsedLegacy = JSON.parse(rawLegacy);
          if (parsedLegacy && typeof parsedLegacy === 'object') {
            store.slots['1'].persist = normalizePersist(parsedLegacy);
            store.slots['1'].empty = false;
            store.slots['1'].updatedAt = Date.now();
          }
        }
      } catch (e) {}
      writeStore();
    }

    var active = getSlotObj(store.activeSlotId);
    if (active.empty || !active.persist) {
      active.persist = clone(DEFAULT_PERSIST);
      active.empty = false;
      active.updatedAt = Date.now();
      writeStore();
    }
    persist = active.persist;
  }

  function save() {
    var active = getSlotObj(store.activeSlotId);
    active.persist = persist;
    active.empty = false;
    active.updatedAt = Date.now();
    writeStore();
  }

  // ==================== 슬롯 관리 API ====================
  function summarizeSlot(slot) {
    var p = slot && !slot.empty && slot.persist ? slot.persist : null;
    return {
      id: slot.id,
      name: slot.name,
      empty: Boolean(slot.empty || !p),
      isTestSlot: Boolean(slot.isTestSlot),
      isActive: slot.id === store.activeSlotId,
      updatedAt: slot.updatedAt || 0,
      charId: p ? (p.selectedCharId || 'kini') : 'kini',
      unlockedCount: p ? (p.unlockedCharacters || []).length : 0,
      clearedCount: p ? (p.defeatedBosses || []).length : 0,
      clearCount: p ? (p.clearCount || 0) : 0,
      highestStageCleared: p ? (p.highestStageCleared || 0) : 0,
      starShards: p ? (p.starShards || 0) : 0,
      permGold: p ? (p.permGold || 0) : 0,
      totalRuns: p ? (p.totalRuns || 0) : 0,
      bestKills: p ? (p.bestKills || 0) : 0
    };
  }

  function getSlots() {
    return SLOT_IDS.map(function (id) { return summarizeSlot(getSlotObj(id)); });
  }

  function getActiveSlotId() {
    return store.activeSlotId;
  }

  function getActiveSlot() {
    return summarizeSlot(getSlotObj(store.activeSlotId));
  }

  function selectSlot(slotId, autoInit) {
    var id = validSlotId(slotId);
    var slot = getSlotObj(id);
    if ((slot.empty || !slot.persist) && autoInit !== false) {
      slot.persist = clone(DEFAULT_PERSIST);
      slot.empty = false;
      slot.isTestSlot = false;
      slot.updatedAt = Date.now();
    }
    store.activeSlotId = id;
    if (slot.persist) {
      persist = slot.persist;
    }
    run = makeFreshRun();
    writeStore();
    return { ok: true, slot: summarizeSlot(slot) };
  }

  function initTestSlot(slotId) {
    var id = validSlotId(slotId);
    var slot = getSlotObj(id);
    var allCharIds = (AjunGame.DATA.CHARACTERS || []).map(function (c) { return c.id; });
    if (!allCharIds.length) {
      allCharIds = ['kini', 'gramong', 'lug', 'tor', 'hani', 'atomy', 'heatraptor', 'timos', 'makeobi', 'enos'];
    }
    var testBestiary = {};
    (AjunGame.DATA.MONSTERS || []).forEach(function (m) { testBestiary[m.id] = { seen: true, kills: 2 }; });
    var testSci = (AjunGame.DATA.SCIENTISTS || []).map(function (s) { return s.id; });
    var testPersist = {
      starShards: 999,
      permGold: 5000,
      upgrades: {
        max_hp: 2,
        attack_power: 2,
        dash_mastery: 1,
        death_defiance: 2,
        loot_luck: 1,
        starting_coins: 2
      },
      unlockedCharacters: allCharIds,
      selectedCharId: 'kini',
      partnerCharId: allCharIds[1] || 'gramong',
      ownedCampItems: ['cozy_tent', 'warm_campfire', 'storybook_shelf', 'star_lamp', 'flower_garden', 'wooden_bench', 'trophy_flag', 'mini_fountain'],
      placedCampItems: ['cozy_tent', 'warm_campfire', 'storybook_shelf', 'star_lamp'],
      highestStageCleared: 10,
      defeatedBosses: [],
      clearCount: 0,
      bestKills: 0,
      bestTimeSec: 0,
      bestCombo: 0,
      totalRuns: 0,
      achievements: [],
      stats: clone(DEFAULT_PERSIST.stats),
      bestiary: testBestiary,
      seenScientists: testSci,
      discoveredReactions: [],
      discoveredBoons: [],
      discoveredDuos: []
    };
    slot.empty = false;
    slot.isTestSlot = true;
    slot.persist = testPersist;
    slot.updatedAt = Date.now();
    store.activeSlotId = id;
    persist = testPersist;
    run = makeFreshRun();
    writeStore();
    return { ok: true, slot: summarizeSlot(slot) };
  }

  function renameSlot(slotId, newName) {
    var id = validSlotId(slotId);
    var clean = String(newName || '').trim().slice(0, 14);
    if (!clean) return { ok: false, msg: '슬롯 이름을 1글자 이상 입력해 주세요.' };
    var slot = getSlotObj(id);
    slot.name = clean;
    writeStore();
    return { ok: true, slot: summarizeSlot(slot) };
  }

  function resetSlot(slotId) {
    var id = validSlotId(slotId);
    var slot = getSlotObj(id);
    if (id === store.activeSlotId) {
      slot.empty = false;
      slot.isTestSlot = false;
      slot.persist = clone(DEFAULT_PERSIST);
      slot.updatedAt = Date.now();
      persist = slot.persist;
      run = makeFreshRun();
    } else {
      slot.empty = true;
      slot.isTestSlot = false;
      slot.persist = null;
      slot.updatedAt = 0;
    }
    writeStore();
    return { ok: true, slot: summarizeSlot(slot) };
  }

  function toBase64Utf8(str) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(str, 'utf8').toString('base64');
    }
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromBase64Utf8(b64) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(b64, 'base64').toString('utf8');
    }
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function exportSlotCode(slotId) {
    var slot = getSlotObj(slotId || store.activeSlotId);
    if (slot.empty || !slot.persist) return '';
    var payload = {
      v: 3,
      name: slot.name,
      isTestSlot: Boolean(slot.isTestSlot),
      updatedAt: slot.updatedAt || Date.now(),
      persist: slot.persist
    };
    return BACKUP_PREFIX + toBase64Utf8(JSON.stringify(payload));
  }

  function importSlotCode(slotId, codeStr) {
    var id = validSlotId(slotId || store.activeSlotId);
    var raw = String(codeStr || '').trim();
    if (!raw) return { ok: false, msg: '백업 코드를 붙여 넣어 주세요.' };
    try {
      var jsonStr = raw.indexOf(BACKUP_PREFIX) === 0
        ? fromBase64Utf8(raw.slice(BACKUP_PREFIX.length).trim())
        : raw;
      var parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, msg: '백업 코드 형식이 올바르지 않아요.' };
      }
      var pData = parsed.persist && typeof parsed.persist === 'object' ? parsed.persist : parsed;
      var slot = getSlotObj(id);
      slot.persist = normalizePersist(pData);
      slot.empty = false;
      slot.isTestSlot = Boolean(parsed.isTestSlot);
      if (typeof parsed.name === 'string' && parsed.name.trim()) {
        slot.name = parsed.name.trim().slice(0, 14);
      }
      slot.updatedAt = Date.now();
      if (id === store.activeSlotId) {
        persist = slot.persist;
        run = makeFreshRun();
      }
      writeStore();
      return { ok: true, slot: summarizeSlot(slot), msg: slot.name + ' 슬롯으로 복원했어요!' };
    } catch (e) {
      return { ok: false, msg: '백업 코드를 읽을 수 없어요. 복사한 코드를 다시 확인해 주세요.' };
    }
  }

  // ==================== 기존 게임 진행 API (100% 호환) ====================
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
    var extraReroll = getUpgradeLevel('loot_luck') >= 3 ? 1 : 0;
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
      boonBoxBuyCount: 0,
      deathDefiancesLeft: ddLevel,
      rerollsLeft: 1 + extraReroll,
      maxCombo: 0,
      parryCount: 0,
      perfectDodgeCount: 0,
      bossTookDamage: false,
      usedDeathDefianceThisRoom: false,
      runKills: 0,
      bossesKilled: 0,
      earnedStarShards: 0,
      earnedPermGold: 0,
      startTimeMs: Date.now(),
      elapsedSec: 0
    };
    persist.totalRuns = (persist.totalRuns || 0) + 1;
    save();
    unlockAchievement('first_adventure');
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
    var isDefeat = (reason || 'defeat') === 'defeat';
    if (rCfg.convertRunCoinsOnDeath && lostCoins > 0) {
      var rate = isDefeat ? (rCfg.runCoinConversionRate || 0.35) : (rCfg.clearCoinConversionRate || 0.25);
      convertedPerm = Math.floor(lostCoins * rate);
      if (convertedPerm > 0) {
        persist.permGold += convertedPerm;
      }
    }

    var isNewKillRecord = run.runKills > (persist.bestKills || 0);
    var isNewTimeRecord = elapsed > (persist.bestTimeSec || 0);
    var isNewComboRecord = (run.maxCombo || 0) > (persist.bestCombo || 0);
    if (isNewKillRecord) persist.bestKills = run.runKills;
    if (isNewTimeRecord) persist.bestTimeSec = elapsed;
    if (isNewComboRecord) persist.bestCombo = run.maxCombo || 0;

    var cheerShieldGained = 0;
    if ((reason || 'defeat') === 'defeat' && persist.difficultyMode === 'cheer' && (persist.godModeStacks || 0) < 7) {
      persist.godModeStacks = (persist.godModeStacks || 0) + 1;
      cheerShieldGained = 4;
    }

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
      maxCombo: run.maxCombo || 0,
      parryCount: run.parryCount || 0,
      perfectDodgeCount: run.perfectDodgeCount || 0,
      difficultyMode: persist.difficultyMode || 'cheer',
      cheerShieldPct: getCheerShieldPct(),
      cheerShieldGained: cheerShieldGained,
      isNewKillRecord: isNewKillRecord,
      isNewTimeRecord: isNewTimeRecord,
      isNewComboRecord: isNewComboRecord
    };

    run.active = false;
    run.inBasecamp = true;
    run.chamberIndex = 0;
    run.runCoins = 0;
    run.runItems = { berry_potion: 1 };
    run.craftedWeapons = ['wood_sword'];
    run.equippedWeaponId = 'wood_sword';
    run.activeBoons = [];
    run.boonBoxBuyCount = 0;
    run.rerollsLeft = 1 + (getUpgradeLevel('loot_luck') >= 3 ? 1 : 0);
    run.maxCombo = 0;
    run.parryCount = 0;
    run.perfectDodgeCount = 0;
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
    var totalBosses = (AjunGame.DATA.BOSSES || []).length || 10;
    if (stageIndex >= totalBosses - 1) {
      persist.clearCount = (persist.clearCount || 0) + 1;
    }
    run.bossesKilled += 1;
    save();
    if (bossId === 'boss_01_H' || stageIndex === 0) unlockAchievement('boss_hydrogen');
    if ((persist.defeatedBosses || []).length >= 5) unlockAchievement('boss_half');
    if (stageIndex >= totalBosses - 1) unlockAchievement('periodic_conqueror');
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
    if (run.craftedWeapons.length >= 3) unlockAchievement('weapon_smith');
    return { ok: true, weapon: w };
  }

  function equipWeapon(id) {
    if (run.craftedWeapons.indexOf(id) === -1) return false;
    run.equippedWeaponId = id;
    return true;
  }

  function getBoonBoxCost() {
    var rCfg = (window.GAME_CONFIG && window.GAME_CONFIG.ROGUELITE) || {};
    var costs = Array.isArray(rCfg.boonBoxCosts) && rCfg.boonBoxCosts.length ? rCfg.boonBoxCosts : [160, 240, 340];
    var idx = Math.max(0, run.boonBoxBuyCount || 0);
    if (idx < costs.length) return costs[idx];
    return costs[costs.length - 1] + (idx - costs.length + 1) * 100;
  }

  function incrementBoonBoxBuyCount() {
    run.boonBoxBuyCount = (run.boonBoxBuyCount || 0) + 1;
    return run.boonBoxBuyCount;
  }

  var discoveryListeners = [];
  function onDiscoveryUnlocked(cb) {
    if (typeof cb === 'function') discoveryListeners.push(cb);
  }

  function getDiscoveryArray(kind) {
    if (kind === 'reaction') {
      if (!Array.isArray(persist.discoveredReactions)) persist.discoveredReactions = [];
      return persist.discoveredReactions;
    }
    if (kind === 'duo') {
      if (!Array.isArray(persist.discoveredDuos)) persist.discoveredDuos = [];
      return persist.discoveredDuos;
    }
    if (kind === 'bridge') {
      if (!Array.isArray(persist.discoveredBridges)) persist.discoveredBridges = [];
      return persist.discoveredBridges;
    }
    if (!Array.isArray(persist.discoveredBoons)) persist.discoveredBoons = [];
    return persist.discoveredBoons;
  }

  function isDiscovered(kind, id) {
    return getDiscoveryArray(kind).indexOf(id) >= 0;
  }

  function recordDiscovery(kind, id) {
    if (!id) return false;
    var arr = getDiscoveryArray(kind);
    if (arr.indexOf(id) >= 0) return false;
    arr.push(id);
    var rCfg = (window.GAME_CONFIG && window.GAME_CONFIG.ROGUELITE) || {};
    var rewardGold = rCfg.discoveryBonusGold || 30;
    persist.permGold += rewardGold;
    run.earnedPermGold += rewardGold;
    save();

    var title = id;
    var subtitle = '비밀 발견!';
    var icon = 'sparkles';
    if (kind === 'reaction' && AjunGame.Reactions && AjunGame.Reactions.getById) {
      var rx = AjunGame.Reactions.getById(id);
      if (rx) { title = rx.name; icon = rx.icon || 'flask'; subtitle = '물리×원소 대반응 발견!'; }
    } else if (kind === 'duo') {
      var dObj = (AjunGame.DATA.DUO_BOONS || []).find(function (d) { return d.id === id; });
      if (dObj) { title = dObj.name; icon = 'sparkles'; subtitle = '과학자 합체 발견!'; }
    } else if (kind === 'bridge') {
      var cObj = AjunGame.Compounds && AjunGame.Compounds.getById ? AjunGame.Compounds.getById(id) : null;
      if (cObj) { title = cObj.formula + ' ' + cObj.name; icon = 'flask'; subtitle = '화학 다리·화합물 발견!'; }
    } else {
      var bObj = (AjunGame.DATA.BOONS || []).find(function (b) { return b.id === id; });
      if (bObj) { title = bObj.name; icon = 'scroll'; subtitle = bObj.scientist + ' 축복 발견!'; }
    }
    var payload = { kind: kind, id: id, rewardGold: rewardGold, title: title, subtitle: subtitle, icon: icon };
    discoveryListeners.forEach(function (cb) {
      try { cb(payload); } catch (e) {}
    });
    return true;
  }

  function getDiscoverySummary() {
    var rxTotal = (AjunGame.DATA.REACTIONS || []).length || 6;
    var boonTotal = (AjunGame.DATA.BOONS || []).length || 35;
    var duoTotal = (AjunGame.DATA.DUO_BOONS || []).length || 21;
    var bridgeTotal = (AjunGame.Compounds && AjunGame.Compounds.getAct1Bridges)
      ? AjunGame.Compounds.getAct1Bridges().length
      : 5;
    return {
      reactions: { found: getDiscoveryArray('reaction').length, total: rxTotal },
      boons: { found: getDiscoveryArray('boon').length, total: boonTotal },
      duos: { found: getDiscoveryArray('duo').length, total: duoTotal },
      bridges: { found: getDiscoveryArray('bridge').length, total: bridgeTotal }
    };
  }

  function startBoardRun(targetElements, isNight) {
    startNewRun(0, isNight);
    run.boardMode = true;
    run.boardRun = (AjunGame.BoardMap && AjunGame.BoardMap.createRun)
      ? AjunGame.BoardMap.createRun(targetElements, persist)
      : { active: true, targetElements: targetElements || 4, currentNodeId: 'camp_start', visitedNodeIds: [], clearedElementZs: [], traversedBridgeIds: [], elementsCleared: 0, stepsTaken: 0, finished: false };
    run.activeCompounds = [];
    run.dayShopDiscount = false;
    return run.boardRun;
  }

  function activateRunCompound(compoundId) {
    var comp = (AjunGame.Compounds && AjunGame.Compounds.getById) ? AjunGame.Compounds.getById(compoundId) : null;
    if (!comp) return { ok: false, added: false, firstDiscovery: false, compound: null };
    if (!Array.isArray(run.activeCompounds)) run.activeCompounds = [];
    var added = false;
    if (run.activeCompounds.indexOf(compoundId) === -1) {
      run.activeCompounds.push(compoundId);
      added = true;
    }
    var firstDiscovery = recordDiscovery('bridge', compoundId);
    return { ok: true, added: added, firstDiscovery: firstDiscovery, compound: comp };
  }

  function recordQuizResult(quizId, isCorrect) {
    var ok = Boolean(isCorrect);
    persist.quizAttempts = (persist.quizAttempts || 0) + 1;
    if (!Array.isArray(persist.completedQuizzes)) persist.completedQuizzes = [];
    var firstSolve = false;
    if (ok) {
      persist.quizCorrect = (persist.quizCorrect || 0) + 1;
      if (quizId && persist.completedQuizzes.indexOf(quizId) === -1) {
        persist.completedQuizzes.push(quizId);
        firstSolve = true;
      }
    }
    var rewardGold = ok ? 40 : 15;
    persist.permGold += rewardGold;
    run.earnedPermGold += rewardGold;
    save();
    return { isCorrect: ok, rewardGold: rewardGold, firstSolve: firstSolve };
  }

  function addBoon(boon) {
    if (!boon) return false;
    if (run.activeBoons.some(function (b) { return b.id === boon.id; })) return false;
    run.activeBoons.push(boon);
    if (boon.scientistId) recordScientistSeen(boon.scientistId);
    if (boon.partnerId) recordScientistSeen(boon.partnerId);
    recordDiscovery(boon.isDuo ? 'duo' : 'boon', boon.id);
    if (boon.isDuo) {
      persist.stats.duoBoonsPicked = (persist.stats.duoBoonsPicked || 0) + 1;
      save();
      unlockAchievement('duo_synergy');
    }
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

  function ensurePartnerValid() {
    if (persist.unlockedCharacters.length < 2) {
      persist.partnerCharId = null;
      return;
    }
    if (!persist.partnerCharId || persist.partnerCharId === persist.selectedCharId || persist.unlockedCharacters.indexOf(persist.partnerCharId) === -1) {
      persist.partnerCharId = persist.unlockedCharacters.find(function (cid) { return cid !== persist.selectedCharId; }) || null;
    }
  }

  function unlockCharacter(charId) {
    var ch = (AjunGame.DATA.CHARACTERS || []).find(function (c) { return c.id === charId; });
    if (!ch) return { ok: false, msg: '캐릭터를 찾을 수 없어요.' };
    if (isCharacterUnlocked(charId)) {
      if (persist.partnerCharId === charId) persist.partnerCharId = persist.selectedCharId;
      persist.selectedCharId = charId;
      ensurePartnerValid();
      save();
      return { ok: true, selectedOnly: true, character: ch };
    }
    if (persist.permGold < ch.unlockCost) {
      return { ok: false, msg: '영구 게임 머니가 ' + (ch.unlockCost - persist.permGold) + '개 부족해요!' };
    }
    var prevActive = persist.selectedCharId;
    persist.permGold -= ch.unlockCost;
    persist.unlockedCharacters.push(charId);
    persist.selectedCharId = charId;
    if (!persist.partnerCharId && prevActive && prevActive !== charId) {
      persist.partnerCharId = prevActive;
    }
    ensurePartnerValid();
    save();
    if (persist.unlockedCharacters.length >= 5) unlockAchievement('idea_collector');
    if (persist.unlockedCharacters.length >= 10) unlockAchievement('idea_all');
    return { ok: true, character: ch };
  }

  function selectCharacter(charId) {
    if (!isCharacterUnlocked(charId)) return false;
    if (persist.partnerCharId === charId) persist.partnerCharId = persist.selectedCharId;
    persist.selectedCharId = charId;
    ensurePartnerValid();
    save();
    return true;
  }

  function getSelectedCharacter() {
    var list = AjunGame.DATA.CHARACTERS || [];
    return list.find(function (c) { return c.id === persist.selectedCharId; }) || list[0];
  }

  function getPartnerCharacter() {
    ensurePartnerValid();
    if (!persist.partnerCharId || persist.partnerCharId === persist.selectedCharId) return null;
    var list = AjunGame.DATA.CHARACTERS || [];
    return list.find(function (c) { return c.id === persist.partnerCharId; }) || null;
  }

  function setPartnerCharacter(charId) {
    if (!isCharacterUnlocked(charId) || charId === persist.selectedCharId) return false;
    persist.partnerCharId = charId;
    save();
    return true;
  }

  function swapActiveAndPartner() {
    var partner = getPartnerCharacter();
    if (!partner) return null;
    var prevActiveId = persist.selectedCharId;
    persist.selectedCharId = partner.id;
    persist.partnerCharId = prevActiveId;
    save();
    return { active: getSelectedCharacter(), partner: getPartnerCharacter() };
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
    if (persist.placedCampItems.length >= 4) unlockAchievement('cozy_camp');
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
    if (persist.placedCampItems.length >= 4) unlockAchievement('cozy_camp');
    return { ok: true, placed: idx === -1 };
  }

  // ==================== 난이도 · 응원 보호막 · 기록 API ====================
  function getDifficultyMode() {
    var m = persist.difficultyMode;
    return (m === 'normal' || m === 'challenge' || m === 'cheer') ? m : 'cheer';
  }

  function setDifficultyMode(mode) {
    if (mode !== 'cheer' && mode !== 'normal' && mode !== 'challenge') return false;
    persist.difficultyMode = mode;
    save();
    return true;
  }

  function getDifficultyConfig() {
    var table = (window.GAME_CONFIG && window.GAME_CONFIG.DIFFICULTY) || {};
    var mode = getDifficultyMode();
    return table[mode] || {
      id: mode,
      name: mode === 'challenge' ? '아빠 챌린지' : (mode === 'normal' ? '표준 모험' : '아준이 응원 모드'),
      desc: '',
      damageTakenBase: mode === 'challenge' ? 1.28 : (mode === 'normal' ? 1.0 : 0.76),
      cheerStep: 0.04,
      cheerMax: 0.40,
      enemyScale: mode === 'challenge' ? 1.28 : (mode === 'normal' ? 1.0 : 0.90),
      rewardMult: mode === 'challenge' ? 1.5 : 1.0,
      parryGraceBonus: mode === 'cheer' ? 14 : (mode === 'normal' ? 4 : 0)
    };
  }

  function getCheerShieldPct() {
    if (getDifficultyMode() !== 'cheer') return 0;
    var stacks = Math.max(0, Math.min(7, Math.round(Number(persist.godModeStacks) || 0)));
    return Math.min(40, 12 + stacks * 4);
  }

  function getDamageTakenMult() {
    if (getDifficultyMode() === 'cheer') {
      return Math.max(0.60, 1 - getCheerShieldPct() / 100);
    }
    return getDifficultyConfig().damageTakenBase || 1.0;
  }

  function getEnemyScaleMult() {
    return getDifficultyConfig().enemyScale || 1.0;
  }

  function getRewardMult() {
    return getDifficultyConfig().rewardMult || 1.0;
  }

  function useReroll() {
    if ((run.rerollsLeft || 0) <= 0) return false;
    run.rerollsLeft -= 1;
    return true;
  }

  var achievementListeners = [];

  function onAchievementUnlocked(cb) {
    if (typeof cb === 'function') achievementListeners.push(cb);
  }

  function isAchievementUnlocked(id) {
    return (persist.achievements || []).indexOf(id) >= 0;
  }

  function unlockAchievement(id) {
    if (!id || isAchievementUnlocked(id)) return null;
    var list = AjunGame.DATA.ACHIEVEMENTS || [];
    var meta = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { meta = list[i]; break; }
    }
    if (!meta) return null;
    if (!Array.isArray(persist.achievements)) persist.achievements = [];
    persist.achievements.push(id);
    if (meta.rewardStars > 0) persist.starShards = (persist.starShards || 0) + meta.rewardStars;
    if (meta.rewardGold > 0) persist.permGold = (persist.permGold || 0) + meta.rewardGold;
    save();
    achievementListeners.forEach(function (fn) { try { fn(meta); } catch (e) {} });
    return meta;
  }

  function getAchievementProgress() {
    var total = (AjunGame.DATA.ACHIEVEMENTS || []).length;
    var done = (persist.achievements || []).length;
    return { done: done, total: total };
  }

  function recordMonsterKill(monsterId, isNight) {
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    persist.stats.totalKills = (persist.stats.totalKills || 0) + 1;
    if (isNight) persist.stats.nightKills = (persist.stats.nightKills || 0) + 1;
    if (monsterId) {
      if (!persist.bestiary || typeof persist.bestiary !== 'object') persist.bestiary = {};
      var prev = persist.bestiary[monsterId] || { seen: true, kills: 0 };
      prev.seen = true;
      prev.kills = (prev.kills || 0) + 1;
      persist.bestiary[monsterId] = prev;
    }
    save();
    if (persist.stats.nightKills >= 10) unlockAchievement('night_hunter');
  }

  function recordPogoStreak(streak) {
    var s = Math.max(0, Math.round(Number(streak) || 0));
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    if (s > (persist.stats.maxPogoStreak || 0)) {
      persist.stats.maxPogoStreak = s;
      save();
    }
    if (s >= 3) unlockAchievement('pogo_acrobat');
  }

  function recordScientistSeen(sciId) {
    if (!sciId) return;
    if (!Array.isArray(persist.seenScientists)) persist.seenScientists = [];
    if (persist.seenScientists.indexOf(sciId) === -1) {
      persist.seenScientists.push(sciId);
      save();
    }
  }

  function recordBossNoHit() {
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    persist.stats.noHitBosses = (persist.stats.noHitBosses || 0) + 1;
    save();
    unlockAchievement('boss_nohit');
  }

  function recordDeathDefianceWin() {
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    persist.stats.deathDefianceWins = (persist.stats.deathDefianceWins || 0) + 1;
    save();
    unlockAchievement('death_defier');
  }

  function recordCombo(n) {
    var val = Math.max(0, Math.round(Number(n) || 0));
    if (val > (run.maxCombo || 0)) run.maxCombo = val;
    if (val > (persist.bestCombo || 0)) persist.bestCombo = val;
    if (val >= 20) unlockAchievement('combo_20');
  }

  function recordParry() {
    run.parryCount = (run.parryCount || 0) + 1;
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    persist.stats.totalParries = (persist.stats.totalParries || 0) + 1;
    save();
    if (persist.stats.totalParries >= 5) unlockAchievement('parry_master');
  }

  function recordPerfectDodge() {
    run.perfectDodgeCount = (run.perfectDodgeCount || 0) + 1;
    persist.stats = Object.assign(clone(DEFAULT_PERSIST.stats), persist.stats || {});
    persist.stats.totalPerfectDodges = (persist.stats.totalPerfectDodges || 0) + 1;
    save();
    if (persist.stats.totalPerfectDodges >= 5) unlockAchievement('dodge_dancer');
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
      finisherRadiusBonus: 0,
      // Phase 2 신규 35축복 + 21듀오 효과
      dashShockwave: 0,
      dashLightning: 0,
      dashFlameTrail: 0,
      prismLaserOnDash: 0,
      spellMult: 1,
      spellNova: false,
      spellHeal: 0,
      orbitSatellites: 0,
      satelliteDamage: 0,
      airLightning: 0,
      airSlowProjectiles: false,
      burnOnHit: false,
      wallSlamFlame: false,
      blackHoleField: false,
      armorPierceAll: false,
      quantumDoubleHit: false,
      reactionBonusMult: 1,
      roomClearHeal: 0,
      resonantCount: 0,
      // 기존 듀오 플래그 보존
      duoOrbitalDrop: false,
      duoEmStorm: false,
      duoFusionCore: false,
      duoQuantumFlash: false
    };
    run.activeBoons.forEach(function (b) {
      var e = b.effect || {};
      var resMult = b.resonant ? 1.2 : 1.0;
      if (b.resonant) eff.resonantCount += 1;
      var rm = (Number(b.rarityMult) || 1) * resMult;
      if (e.moveSpeedMult) eff.moveSpeedMult *= 1 + (e.moveSpeedMult - 1) * rm;
      if (e.jumpForceMult) eff.jumpForceMult *= 1 + (e.jumpForceMult - 1) * rm;
      if (e.airControlMult) eff.airControlMult *= 1 + (e.airControlMult - 1) * rm;
      if (e.airAttackMult) eff.airAttackMult *= 1 + (e.airAttackMult - 1) * rm;
      if (e.fallingBonusDamage) eff.fallingBonusDamage += Math.round(e.fallingBonusDamage * rm);
      if (e.landingShockwave) {
        eff.landingShockwave = true;
        eff.shockwaveRadius = Math.max(eff.shockwaveRadius, e.shockwaveRadius || 120);
        eff.shockwaveDamage += Math.round((e.shockwaveDamage || 16) * rm);
        eff.airborneForce = Math.max(eff.airborneForce, e.airborneForce || 280);
      } else if (e.shockwaveDamage) {
        eff.shockwaveDamage += Math.round(e.shockwaveDamage * rm);
      }
      if (e.knockbackMult) eff.knockbackMult *= 1 + (e.knockbackMult - 1) * rm;
      if (e.attackDamageBonus) eff.attackDamageBonus += Math.round(e.attackDamageBonus * rm);
      if (e.attackDamageMult) eff.attackDamageMult *= 1 + (e.attackDamageMult - 1) * rm;
      if (e.chainLightning) {
        eff.chainLightning = true;
        eff.lightningDamage += Math.round((e.lightningDamage || 12) * rm);
        eff.lightningChains = Math.max(eff.lightningChains, e.lightningChains || 2);
        eff.lightningRange = Math.max(eff.lightningRange, e.lightningRange || 170);
      }
      if (e.magnetRadiusBonus) eff.magnetRadiusBonus += Math.round(e.magnetRadiusBonus * rm);
      if (e.dropRateMult) eff.dropRateMult *= 1 + (e.dropRateMult - 1) * rm;
      if (e.combo3FireBurst) {
        eff.combo3FireBurst = true;
        eff.burstRadius = Math.max(eff.burstRadius, e.burstRadius || 110);
        eff.burstDamage += Math.round((e.burstDamage || 20) * rm);
      }
      if (e.healOnKill) eff.healOnKill += Math.round(e.healOnKill * rm);
      if (e.twinWave) {
        eff.twinWave = true;
        eff.waveDamageRatio = Math.max(eff.waveDamageRatio, (e.waveDamageRatio || 0.55) * (rm > 1 ? 1 + (rm - 1) * 0.5 : 1));
        eff.attackRangeBonus += Math.round((e.attackRangeBonus || 0) * rm);
      } else if (e.attackRangeBonus) {
        eff.attackRangeBonus += Math.round(e.attackRangeBonus * rm);
      }
      if (e.shieldCooldown) {
        var nextCd = Math.max(8, Math.round(e.shieldCooldown / (rm > 1 ? 1 + (rm - 1) * 0.4 : 1)));
        eff.shieldCooldown = eff.shieldCooldown > 0 ? Math.min(eff.shieldCooldown, nextCd) : nextCd;
      }
      if (e.dashAfterimageDamage) {
        eff.dashAfterimageDamage += Math.round(e.dashAfterimageDamage * rm);
      }
      if (e.slowFactor && e.slowFactor < 1) {
        eff.slowFactor = Math.min(eff.slowFactor, e.slowFactor);
        eff.slowDuration = Math.max(eff.slowDuration, e.slowDuration || 2.0);
      }
      if (e.dashCooldownMult) eff.dashCooldownMult *= Math.max(0.55, 1 - (1 - e.dashCooldownMult) * rm);
      if (e.invulnBonusSec) eff.invulnBonusSec += e.invulnBonusSec * rm;
      if (e.guaranteedCritAfterDash) eff.guaranteedCritAfterDash = true;
      if (e.critChanceBonus) eff.critChanceBonus += e.critChanceBonus * rm;
      if (e.critScatterCount) {
        eff.critScatterCount = Math.max(eff.critScatterCount, e.critScatterCount);
        eff.scatterDamage += Math.round((e.scatterDamage || 11) * rm);
      }
      if (e.finisherScaleMult) eff.finisherScaleMult *= 1 + (e.finisherScaleMult - 1) * rm;
      if (e.finisherRadiusBonus) eff.finisherRadiusBonus += Math.round(e.finisherRadiusBonus * rm);
      if (e.dashShockwave) eff.dashShockwave += Math.round(e.dashShockwave * rm);
      if (e.dashLightning) eff.dashLightning += Math.round(e.dashLightning * rm);
      if (e.dashFlameTrail) eff.dashFlameTrail += Math.round(e.dashFlameTrail * rm);
      if (e.prismLaserOnDash) eff.prismLaserOnDash += Math.round(e.prismLaserOnDash * rm);
      if (e.spellMult) eff.spellMult *= 1 + (e.spellMult - 1) * rm;
      if (e.spellNova) eff.spellNova = true;
      if (e.spellHeal) eff.spellHeal += Math.round(e.spellHeal * rm);
      if (e.orbitSatellites) {
        eff.orbitSatellites = Math.min(4, Math.max(eff.orbitSatellites, e.orbitSatellites));
        eff.satelliteDamage += Math.round((e.satelliteDamage || 14) * rm);
      }
      if (e.airLightning) eff.airLightning += Math.round(e.airLightning * rm);
      if (e.airSlowProjectiles) eff.airSlowProjectiles = true;
      if (e.burnOnHit) eff.burnOnHit = true;
      if (e.wallSlamFlame) eff.wallSlamFlame = true;
      if (e.blackHoleField) eff.blackHoleField = true;
      if (e.armorPierceAll) eff.armorPierceAll = true;
      if (e.quantumDoubleHit) eff.quantumDoubleHit = true;
      if (e.reactionBonusMult) eff.reactionBonusMult *= 1 + (e.reactionBonusMult - 1) * rm;
      if (e.duoOrbitalDrop) eff.duoOrbitalDrop = true;
      if (e.duoEmStorm) eff.duoEmStorm = true;
      if (e.duoFusionCore) eff.duoFusionCore = true;
      if (e.duoQuantumFlash) eff.duoQuantumFlash = true;
    });
    if (AjunGame.Compounds && AjunGame.Compounds.getById && Array.isArray(run.activeCompounds)) {
      run.activeCompounds.forEach(function (cid) {
        var comp = AjunGame.Compounds.getById(cid);
        var ce = comp && comp.effect ? comp.effect : null;
        if (!ce) return;
        if (ce.roomClearHeal) eff.roomClearHeal += ce.roomClearHeal;
        if (ce.reactionBonusMult) eff.reactionBonusMult *= ce.reactionBonusMult;
        if (ce.attackDamageMult) eff.attackDamageMult *= ce.attackDamageMult;
        if (ce.critChanceBonus) eff.critChanceBonus += ce.critChanceBonus;
        if (ce.dashCooldownMult) eff.dashCooldownMult *= ce.dashCooldownMult;
        if (ce.jumpForceMult) eff.jumpForceMult *= ce.jumpForceMult;
        if (ce.moveSpeedMult) eff.moveSpeedMult *= ce.moveSpeedMult;
        if (ce.spellMult) eff.spellMult *= ce.spellMult;
      });
    }
    return eff;
  }

  load();

  return {
    getPersist: function () { return persist; },
    getRun: function () { return run; },
    save: save,
    load: load,
    getSlots: getSlots,
    getActiveSlotId: getActiveSlotId,
    getActiveSlot: getActiveSlot,
    selectSlot: selectSlot,
    initTestSlot: initTestSlot,
    renameSlot: renameSlot,
    resetSlot: resetSlot,
    exportSlotCode: exportSlotCode,
    importSlotCode: importSlotCode,
    getDifficultyMode: getDifficultyMode,
    setDifficultyMode: setDifficultyMode,
    getDifficultyConfig: getDifficultyConfig,
    getCheerShieldPct: getCheerShieldPct,
    getDamageTakenMult: getDamageTakenMult,
    getEnemyScaleMult: getEnemyScaleMult,
    getRewardMult: getRewardMult,
    useReroll: useReroll,
    getBoonBoxCost: getBoonBoxCost,
    incrementBoonBoxBuyCount: incrementBoonBoxBuyCount,
    recordCombo: recordCombo,
    recordParry: recordParry,
    recordPerfectDodge: recordPerfectDodge,
    recordMonsterKill: recordMonsterKill,
    recordPogoStreak: recordPogoStreak,
    recordScientistSeen: recordScientistSeen,
    recordBossNoHit: recordBossNoHit,
    recordDeathDefianceWin: recordDeathDefianceWin,
    onAchievementUnlocked: onAchievementUnlocked,
    isAchievementUnlocked: isAchievementUnlocked,
    unlockAchievement: unlockAchievement,
    getAchievementProgress: getAchievementProgress,
    onDiscoveryUnlocked: onDiscoveryUnlocked,
    isDiscovered: isDiscovered,
    recordDiscovery: recordDiscovery,
    getDiscoverySummary: getDiscoverySummary,
    startBoardRun: startBoardRun,
    activateRunCompound: activateRunCompound,
    recordQuizResult: recordQuizResult,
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
    getPartnerCharacter: getPartnerCharacter,
    setPartnerCharacter: setPartnerCharacter,
    swapActiveAndPartner: swapActiveAndPartner,
    buyCampItem: buyCampItem,
    toggleCampItem: toggleCampItem,
    getBoonEffects: getBoonEffects
  };
})();
