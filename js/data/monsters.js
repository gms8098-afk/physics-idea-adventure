/**
 * 동물 / 몬스터 데이터 (총 10종 — 확장형 구조)
 * 새로운 몬스터를 추가할 때는 아래 배열에 객체 하나만 추가하면 됩니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.MONSTERS = [
  // 낮 몬스터 (Day)
  {
    id: 'forest_slime',
    name: '숲 슬라임',
    timeOfDay: 'day',
    elementTag: 'gas_flammable',
    behavior: 'hop',
    width: 48,
    height: 40,
    hp: 32,
    damage: 8,
    speed: 95,
    assetPath: 'assets/monsters/mon_forest_slime.png',
    fallbackEmoji: '🟢',
    primaryColor: '#40c057',
    coinDrop: { min: 20, max: 50 },
    starShardChance: 0.18,
    permGoldChance: 0.22,
    drops: [
      { itemId: 'slime_gel', chance: 0.7 },
      { itemId: 'berry_potion', chance: 0.12 }
    ]
  },
  {
    id: 'acorn_boar',
    name: '도토리 멧돼지',
    timeOfDay: 'day',
    elementTag: 'alkali_charge',
    behavior: 'charge',
    width: 62,
    height: 48,
    hp: 58,
    damage: 13,
    speed: 155,
    assetPath: 'assets/monsters/mon_acorn_boar.png',
    fallbackEmoji: '🐗',
    primaryColor: '#8d5524',
    coinDrop: { min: 35, max: 70 },
    starShardChance: 0.24,
    permGoldChance: 0.28,
    drops: [
      { itemId: 'boar_tusk', chance: 0.6 },
      { itemId: 'hand_charm', chance: 0.15 }
    ]
  },
  {
    id: 'bouncy_frog',
    name: '통통 개구리',
    timeOfDay: 'day',
    elementTag: 'buoyant_gas',
    behavior: 'leap',
    width: 50,
    height: 44,
    hp: 40,
    damage: 10,
    speed: 120,
    assetPath: 'assets/monsters/mon_bouncy_frog.png',
    fallbackEmoji: '🐸',
    primaryColor: '#2f9e44',
    coinDrop: { min: 25, max: 55 },
    starShardChance: 0.2,
    permGoldChance: 0.25,
    drops: [
      { itemId: 'frog_spring', chance: 0.62 },
      { itemId: 'berry_potion', chance: 0.16 }
    ]
  },
  {
    id: 'leaf_fox',
    name: '나뭇잎 여우',
    timeOfDay: 'day',
    elementTag: 'oxygen',
    behavior: 'patrol',
    width: 56,
    height: 46,
    hp: 46,
    damage: 11,
    speed: 180,
    assetPath: 'assets/monsters/mon_leaf_fox.png',
    fallbackEmoji: '🦊',
    primaryColor: '#f76707',
    coinDrop: { min: 30, max: 65 },
    starShardChance: 0.26,
    permGoldChance: 0.3,
    drops: [
      { itemId: 'fox_leaf', chance: 0.65 },
      { itemId: 'hand_charm', chance: 0.2 }
    ]
  },

  // 낮·밤 공통 몬스터
  {
    id: 'thorn_hedgehog',
    name: '가시 고슴도치',
    timeOfDay: 'both',
    elementTag: 'crystal_solid',
    minNightStage: 0,
    behavior: 'guard',
    width: 52,
    height: 42,
    hp: 65,
    damage: 14,
    speed: 85,
    assetPath: 'assets/monsters/mon_thorn_hedgehog.png',
    fallbackEmoji: '🦔',
    primaryColor: '#6b5b4f',
    coinDrop: { min: 40, max: 80 },
    starShardChance: 0.28,
    permGoldChance: 0.32,
    drops: [
      { itemId: 'sharp_quill', chance: 0.68 },
      { itemId: 'berry_potion', chance: 0.15 }
    ]
  },

  // 밤 몬스터 (Night — 스테이지별 단계 해금 & 영구 재화 보상 상승)
  {
    id: 'moon_owl',
    name: '달빛 부엉이',
    timeOfDay: 'both',
    elementTag: 'cold_gas',
    minNightStage: 0,
    behavior: 'swoop',
    width: 56,
    height: 52,
    hp: 82,
    damage: 16,
    speed: 175,
    assetPath: 'assets/monsters/mon_moon_owl.png',
    fallbackEmoji: '🦉',
    primaryColor: '#3b5bdb',
    coinDrop: { min: 60, max: 110 },
    starShardChance: 0.42,
    permGoldChance: 0.46,
    drops: [
      { itemId: 'moon_feather', chance: 0.65 },
      { itemId: 'hand_charm', chance: 0.22 }
    ]
  },
  {
    id: 'shadow_wolf',
    name: '그림자 늑대',
    timeOfDay: 'night',
    elementTag: 'halogen_etch',
    minNightStage: 2,
    behavior: 'charge',
    width: 68,
    height: 52,
    hp: 110,
    damage: 21,
    speed: 225,
    assetPath: 'assets/monsters/mon_shadow_wolf.png',
    fallbackEmoji: '🐺',
    primaryColor: '#343a40',
    coinDrop: { min: 75, max: 135 },
    starShardChance: 0.48,
    permGoldChance: 0.52,
    drops: [
      { itemId: 'shadow_fang', chance: 0.62 },
      { itemId: 'berry_potion', chance: 0.2 }
    ]
  },
  {
    id: 'lantern_bat',
    name: '등불 박쥐',
    timeOfDay: 'night',
    elementTag: 'neon_plasma',
    minNightStage: 2,
    behavior: 'flutter',
    width: 48,
    height: 40,
    hp: 70,
    damage: 15,
    speed: 205,
    assetPath: 'assets/monsters/mon_lantern_bat.png',
    fallbackEmoji: '🦇',
    primaryColor: '#495057',
    coinDrop: { min: 55, max: 100 },
    starShardChance: 0.38,
    permGoldChance: 0.44,
    drops: [
      { itemId: 'moon_feather', chance: 0.48 },
      { itemId: 'hand_charm', chance: 0.25 }
    ]
  },
  {
    id: 'crystal_bear',
    name: '수정 곰',
    timeOfDay: 'night',
    elementTag: 'crystal_solid',
    minNightStage: 5,
    behavior: 'stomp',
    width: 82,
    height: 76,
    hp: 180,
    damage: 26,
    speed: 115,
    assetPath: 'assets/monsters/mon_crystal_bear.png',
    fallbackEmoji: '🐻',
    primaryColor: '#1098ad',
    coinDrop: { min: 110, max: 180 },
    starShardChance: 0.72,
    permGoldChance: 0.7,
    drops: [
      { itemId: 'crystal_chunk', chance: 0.75 },
      { itemId: 'berry_potion', chance: 0.35 }
    ]
  },
  {
    id: 'starlight_stag',
    name: '별빛 사슴',
    timeOfDay: 'night',
    elementTag: 'neon_plasma',
    minNightStage: 5,
    isRare: true,
    behavior: 'boss_dash',
    width: 86,
    height: 88,
    hp: 260,
    damage: 28,
    speed: 230,
    assetPath: 'assets/monsters/mon_starlight_stag.png',
    fallbackEmoji: '🦌',
    primaryColor: '#0ea5e9',
    coinDrop: { min: 180, max: 280 },
    starShardChance: 1.0,
    permGoldChance: 1.0,
    drops: [
      { itemId: 'crystal_chunk', chance: 1.0 },
      { itemId: 'hand_charm', chance: 0.65 },
      { itemId: 'moon_feather', chance: 0.85 }
    ]
  }
];
