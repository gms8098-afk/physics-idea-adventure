/**
 * 《물리 이데아 모험: 원소의 계곡》 중앙 설정 파일 (GAME_CONFIG)
 * 밸런스 수치, 할로우나이트풍 이데아 에너지(Soul), 하데스식 방 구조,
 * 사망 정산 옵션, 조작 물리값을 한곳에서 쉽게 수정할 수 있습니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

window.GAME_CONFIG = {
  STAGE_VERSION: 7,
  STORAGE_KEY: 'ajun_storybook_roguelite_v2',
  SLOTS_STORAGE_KEY: 'ajun_storybook_roguelite_slots_v3',

  CHAMBERS_PER_STAGE: 4, // 0:입구 -> 1:선택보상 -> 2:상점/정예 -> 3:주기율표 원소 보스

  DIFFICULTY: {
    cheer: {
      id: 'cheer',
      name: '아준이 응원 모드',
      desc: '피해가 적고 쓰러질수록 응원 보호막이 쌓여요 (추천)',
      damageTakenBase: 0.76,
      cheerStep: 0.04,
      cheerMax: 0.40,
      enemyScale: 0.90,
      rewardMult: 1.0,
      parryGraceBonus: 14
    },
    normal: {
      id: 'normal',
      name: '표준 모험',
      desc: '할로우나이트·하데스 느낌의 균형 잡힌 액션',
      damageTakenBase: 1.0,
      cheerStep: 0,
      cheerMax: 0,
      enemyScale: 1.0,
      rewardMult: 1.0,
      parryGraceBonus: 4
    },
    challenge: {
      id: 'challenge',
      name: '아빠 챌린지',
      desc: '빠르고 강한 적과 보스 · 별조각 & 영구 머니 +50%!',
      damageTakenBase: 1.28,
      cheerStep: 0,
      cheerMax: 0,
      enemyScale: 1.28,
      rewardMult: 1.5,
      parryGraceBonus: 0
    }
  },

  WORLD: {
    width: 1500,
    height: 900,
    groundY: 620,
    basecampEndX: 1500
  },

  DAY_NIGHT: {
    mode: 'cycle_timer',           // 낮 3분(180초) ↔ 밤 2분(120초) 자동 순환 (+ 수동 즉시 전환)
    transitionSpeed: 0.55,         // 부드러운 하늘 크로스페이드 속도
    dayDurationSec: 180,
    nightDurationSec: 120,
    nightPermanentDropMultiplier: 1.8
  },

  ROGUELITE: {
    preset: 'A',
    convertRunCoinsOnDeath: true,  // 사망 복귀 시 탐험 코인 일부를 영구 머니로 정산
    runCoinConversionRate: 0.35,   // 패배 복귀 시 35% 자동 정산 (안 A)
    clearCoinConversionRate: 0.25, // 자진/완주 복귀 시 25% 정산 (안 A)
    deathDefianceHealRatio: 0.5,   // 죽음 거부 발동 시 최대 체력의 50%로 제자리 부활
    bossRewardMult: 0.52,          // 보스 단일 지급 기준 배율 (중복 지급 제거)
    firstClearBossMult: 1.4,       // 첫 격파 보너스 배율
    repeatBossMult: 0.65,          // 재도전 보스 보상 배율
    clearBonusGold: 360,           // 10번 네온 완주 보너스 영구 머니
    clearBonusStars: 4,            // 10번 네온 완주 보너스 별조각
    potionCostCoins: 80,
    boonBoxCostCoins: 160,
    boonBoxCosts: [160, 240, 340], // 점진적 축복 상자 가격 (3회 이후 +100씩)
    discoveryBonusGold: 30,        // 최초 발견 보너스 영구 머니
    tagCooldownSec: 6.0            // 2인 교대 태그 쿨타임 (초)
  },

  SOUL: {
    max: 100,
    gainPerHit: 14,
    gainPerPogo: 18,
    healCost: 33,
    healAmount: 30,
    healChannelSec: 0.5,
    spellCost: 33
  },

  PHYSICS: {
    gravity: 2050,
    maxFallSpeed: 1020,
    moveAccel: 3600,
    airAccel: 2400,
    groundFriction: 2900,
    airFriction: 460,
    maxRunSpeed: 405,
    jumpSpeed: 775,
    pogoBounceSpeed: 690,
    variableJumpCut: 0.52,
    coyoteTimeMs: 140,
    jumpBufferMs: 150
  },

  COMBAT: {
    baseDamage: 18,
    attackDurationMs: 200,
    attackCooldownMs: 255,
    attackRange: 98,
    attackHeight: 78,
    comboWindowMs: 680,
    critChance: 0.1,
    critMult: 1.65,
    attackBufferMs: 140,
    dashBufferMs: 120,
    dashStrikeWindowSec: 0.2,
    chargeThresholdSec: 0.42,
    comboDecaySec: 3.2,
    perfectDodgeCooldownSec: 0.65,
    parryEnergyGain: 25,
    perfectDodgeEnergyGain: 18
  },

  DASH: {
    speed: 960,
    durationMs: 175,
    invulnMs: 310,
    cooldownMs: 780,
    baseCharges: 1,
    afterimageIntervalMs: 30
  },

  PLAYER_BASE: {
    width: 54,
    height: 70,
    maxHp: 110,
    hurtInvulnSec: 1.15
  },

  // 10종 전원 수채화 4동작 스프라이트 완료
  COMPLETED_ART_CHARS: ['kini', 'gramong', 'lug', 'tor', 'hani', 'atomy', 'heatraptor', 'timos', 'makeobi', 'enos']
};

AjunGame.CONFIG = window.GAME_CONFIG;

// 화면·접근성 설정 (흔들림 강도, 눈 편한 플래시, 패드 진동, FPS 표시)
AjunGame.Comfort = (function () {
  var KEY = 'ajun_comfort_prefs_v1';
  var state = { shakeScale: 1.0, reduceFlash: false, rumbleEnabled: true, showFps: false };
  var listeners = [];

  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        if (p.shakeScale === 0 || p.shakeScale === 0.5 || p.shakeScale === 1) state.shakeScale = p.shakeScale;
        state.reduceFlash = Boolean(p.reduceFlash);
        state.rumbleEnabled = p.rumbleEnabled !== false;
        state.showFps = Boolean(p.showFps);
      }
    }
  } catch (e) {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    listeners.forEach(function (fn) { try { fn(get()); } catch (e) {} });
  }
  function get() {
    return {
      shakeScale: state.shakeScale,
      reduceFlash: state.reduceFlash,
      rumbleEnabled: state.rumbleEnabled,
      showFps: state.showFps
    };
  }
  return {
    get: get,
    isRumbleEnabled: function () { return state.rumbleEnabled; },
    setShakeScale: function (v) { state.shakeScale = (v === 0 || v === 0.5 || v === 1) ? v : 1; save(); },
    setReduceFlash: function (b) { state.reduceFlash = Boolean(b); save(); },
    setRumbleEnabled: function (b) { state.rumbleEnabled = Boolean(b); save(); },
    setShowFps: function (b) { state.showFps = Boolean(b); save(); },
    onChange: function (cb) { if (typeof cb === 'function') listeners.push(cb); }
  };
})();
