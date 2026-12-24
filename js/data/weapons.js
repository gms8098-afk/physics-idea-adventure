/**
 * 무기 제작 데이터 (총 8종)
 * 모든 재료 itemId는 items.js에 등록된 ID와 일치합니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.WEAPONS = [
  {
    id: 'wood_sword',
    name: '나무 용사의 검',
    description: '기본으로 지급되는 가볍고 튼튼한 목검이에요.',
    damageBonus: 0,
    rangeBonus: 0,
    cooldownMultiplier: 1.0,
    slashColor: '#fff3bf',
    assetPath: 'assets/items/wpn_wood_sword.png',
    fallbackEmoji: '🗡️',
    craftCost: { runCoins: 0, materials: [] }
  },
  {
    id: 'gel_club',
    name: '말랑 젤리 방망이',
    description: '슬라임 젤리로 만들어 튕기는 맛이 있는 방망이!',
    damageBonus: 7,
    rangeBonus: 12,
    cooldownMultiplier: 1.05,
    slashColor: '#8ce99a',
    assetPath: 'assets/items/wpn_gel_club.png',
    fallbackEmoji: '🏓',
    craftCost: {
      runCoins: 120,
      materials: [{ itemId: 'slime_gel', count: 3 }]
    }
  },
  {
    id: 'tusk_spear',
    name: '도토리 창',
    description: '앞으로 길게 찌를 수 있는 튼튼한 창이에요.',
    damageBonus: 11,
    rangeBonus: 34,
    cooldownMultiplier: 1.0,
    slashColor: '#ffd8a8',
    assetPath: 'assets/items/wpn_tusk_spear.png',
    fallbackEmoji: '🔱',
    craftCost: {
      runCoins: 180,
      materials: [
        { itemId: 'boar_tusk', count: 2 },
        { itemId: 'frog_spring', count: 1 }
      ]
    }
  },
  {
    id: 'leaf_boomerang',
    name: '회오리 나뭇잎 검',
    description: '아주 빠르게 휘두를 수 있는 바람의 검이에요.',
    damageBonus: 10,
    rangeBonus: 18,
    cooldownMultiplier: 0.78,
    slashColor: '#69db7c',
    assetPath: 'assets/items/wpn_leaf_boomerang.png',
    fallbackEmoji: '🍃',
    craftCost: {
      runCoins: 220,
      materials: [
        { itemId: 'fox_leaf', count: 3 },
        { itemId: 'frog_spring', count: 2 }
      ]
    }
  },
  {
    id: 'quill_dagger',
    name: '가시 단검',
    description: '날카로운 연속 공격에 딱 맞는 단검이에요.',
    damageBonus: 15,
    rangeBonus: 6,
    cooldownMultiplier: 0.72,
    slashColor: '#dee2e6',
    assetPath: 'assets/items/wpn_quill_dagger.png',
    fallbackEmoji: '⚔️',
    craftCost: {
      runCoins: 260,
      materials: [
        { itemId: 'sharp_quill', count: 3 },
        { itemId: 'boar_tusk', count: 2 }
      ]
    }
  },
  {
    id: 'moon_bowblade',
    name: '달빛 초승달 검',
    description: '은빛 달의 힘이 깃든 넓고 우아한 검이에요.',
    damageBonus: 22,
    rangeBonus: 36,
    cooldownMultiplier: 0.9,
    slashColor: '#74c0fc',
    assetPath: 'assets/items/wpn_moon_bowblade.png',
    fallbackEmoji: '🌙',
    craftCost: {
      runCoins: 360,
      materials: [
        { itemId: 'moon_feather', count: 3 },
        { itemId: 'hand_charm', count: 1 }
      ]
    }
  },
  {
    id: 'shadow_katana',
    name: '그림자 칼날',
    description: '밤의 늑대 이빨로 벼려낸 날렵하고 강한 칼이에요.',
    damageBonus: 28,
    rangeBonus: 26,
    cooldownMultiplier: 0.8,
    slashColor: '#a5d8ff',
    assetPath: 'assets/items/wpn_shadow_katana.png',
    fallbackEmoji: '🗡️',
    craftCost: {
      runCoins: 460,
      materials: [
        { itemId: 'shadow_fang', count: 3 },
        { itemId: 'sharp_quill', count: 2 }
      ]
    }
  },
  {
    id: 'crystal_hammer',
    name: '별빛 수정 망치',
    description: '거대한 수정의 힘으로 몬스터를 날려버리는 최강 무기!',
    damageBonus: 40,
    rangeBonus: 42,
    cooldownMultiplier: 1.08,
    slashColor: '#3bc9db',
    assetPath: 'assets/items/wpn_crystal_hammer.png',
    fallbackEmoji: '🔨',
    craftCost: {
      runCoins: 600,
      materials: [
        { itemId: 'crystal_chunk', count: 3 },
        { itemId: 'moon_feather', count: 2 },
        { itemId: 'hand_charm', count: 2 }
      ]
    }
  }
];
