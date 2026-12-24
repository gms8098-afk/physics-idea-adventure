/**
 * 베이스캠프 '영구 강화 거울(제단)' 데이터 (총 6종)
 * 별조각(⭐)으로 레벨업하며 사망 후에도 영구 유지됩니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.UPGRADES = [
  {
    id: 'max_hp',
    name: '튼튼한 마음',
    icon: '❤️',
    maxLevel: 5,
    baseStarCost: 3,
    costStep: 2,
    effectPerLevel: 20,
    unit: '체력',
    description: '최대 체력이 단계마다 +20씩 영구적으로 늘어나요.'
  },
  {
    id: 'attack_power',
    name: '용기의 힘',
    icon: '💪',
    maxLevel: 5,
    baseStarCost: 4,
    costStep: 3,
    effectPerLevel: 4,
    unit: '공격력',
    description: '기본 공격력이 단계마다 +4씩 강해져요.'
  },
  {
    id: 'dash_mastery',
    name: '재빠른 소용돌이',
    icon: '🌀',
    maxLevel: 3,
    baseStarCost: 5,
    costStep: 4,
    effectPerLevel: 1,
    unit: '대시 강화',
    description: '회피 횟수가 늘어나고 무적 시간이 더 길어져요.'
  },
  {
    id: 'death_defiance',
    name: '죽음 거부',
    icon: '🔥',
    maxLevel: 2,
    baseStarCost: 10,
    costStep: 10,
    effectPerLevel: 1,
    unit: '부활 횟수',
    description: '쓰러져도 체력 50%로 그 자리에서 다시 일어나요!'
  },
  {
    id: 'loot_luck',
    name: '행운의 주머니',
    icon: '🍀',
    maxLevel: 5,
    baseStarCost: 3,
    costStep: 3,
    effectPerLevel: 10,
    unit: '% 드랍률',
    description: '아이템과 별조각 드랍 확률이 단계마다 +10%씩 올라요.'
  },
  {
    id: 'starting_coins',
    name: '든든한 용돈',
    icon: '🪙',
    maxLevel: 5,
    baseStarCost: 2,
    costStep: 2,
    effectPerLevel: 50,
    unit: '시작 코인',
    description: '모험을 시작할 때 탐험 코인을 50원씩 더 들고 출발해요.'
  }
];
