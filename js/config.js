/**
 * 《물리 이데아 모험: 원소의 계곡》 중앙 설정 파일 (GAME_CONFIG)
 * 밸런스 수치, 할로우나이트풍 이데아 에너지(Soul), 하데스식 방 구조,
 * 사망 정산 옵션, 조작 물리값을 한곳에서 쉽게 수정할 수 있습니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

window.GAME_CONFIG = {
  STAGE_VERSION: 6,
  STORAGE_KEY: 'ajun_storybook_roguelite_v2',
  SLOTS_STORAGE_KEY: 'ajun_storybook_roguelite_slots_v3',

  CHAMBERS_PER_STAGE: 4, // 0:입구 -> 1:선택보상 -> 2:상점/정예 -> 3:주기율표 원소 보스

  WORLD: {
    width: 1500,
    height: 900,
    groundY: 620,
    basecampEndX: 1500
  },

  DAY_NIGHT: {
    mode: 'village_night',         // 마을=밤 오로라 / 들판=낮 무지개 (+ 밤 모험 유지 토글)
    transitionSpeed: 1.5,          // 부드러운 크로스페이드 속도
    dayDurationSec: 180,
    nightDurationSec: 120,
    nightPermanentDropMultiplier: 1.8
  },

  ROGUELITE: {
    convertRunCoinsOnDeath: true,  // 사망 복귀 시 탐험 코인 일부를 영구 머니로 정산
    runCoinConversionRate: 0.25,   // 25% 자동 정산
    deathDefianceHealRatio: 0.5,   // 죽음 거부 발동 시 최대 체력의 50%로 제자리 부활
    potionCostCoins: 80,
    boonBoxCostCoins: 200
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
    critMult: 1.65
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
