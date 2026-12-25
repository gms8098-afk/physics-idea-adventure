/**
 * 무기 제작 데이터 (총 8종) — 각 무기 고유 물리/전투 퍽(Perk) 포함
 * 모든 재료 itemId는 items.js에 등록된 ID와 일치합니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.WEAPONS = [
  {
    id: 'wood_sword',
    name: '기본 물리 막대',
    elementSymbol: '·',
    physicsTag: null,
    elementTag: null,
    description: '기본으로 지급되는 가볍고 튼튼한 실험 막대예요.',
    damageBonus: 0,
    rangeBonus: 0,
    cooldownMultiplier: 1.0,
    slashColor: '#fff3bf',
    perkId: 'balanced',
    perkLabel: '에너지 수급 +15%',
    perk: { soulMult: 1.15 },
    assetPath: 'assets/items/wpn_wood_sword.png',
    fallbackEmoji: '🗡️',
    craftCost: { runCoins: 0, materials: [] }
  },
  {
    id: 'gel_club',
    name: '수소 거품 반응기',
    elementSymbol: 'H',
    physicsTag: 'kinetic',
    elementTag: 'gas_flammable',
    description: '가벼운 수소 거품을 묻혀 폭명기 점화를 준비하는 반응기!',
    damageBonus: 7,
    rangeBonus: 12,
    cooldownMultiplier: 1.04,
    slashColor: '#8ce99a',
    perkId: 'bouncy',
    perkLabel: '수소(H) 표식 · 넉백 +35% · 포고 +14%',
    perk: { knockbackMult: 1.35, pogoMult: 1.14, applyElementTag: 'gas_flammable' },
    assetPath: 'assets/items/wpn_gel_club.png',
    fallbackEmoji: '🏓',
    craftCost: {
      runCoins: 120,
      materials: [{ itemId: 'slime_gel', count: 3 }]
    }
  },
  {
    id: 'tusk_spear',
    name: '리튬 배터리 창',
    elementSymbol: 'Li',
    physicsTag: 'electric',
    elementTag: 'alkali_charge',
    description: '배터리 에너지를 실어 찌르며 방전 과부하를 일으키는 창!',
    damageBonus: 11,
    rangeBonus: 34,
    cooldownMultiplier: 1.0,
    slashColor: '#ffd8a8',
    perkId: 'pierce',
    perkLabel: '리튬(Li) 표식 · 연쇄 방전 +2 · 방패 관통',
    perk: { armorPierce: true, chainBonus: 2, applyElementTag: 'alkali_charge' },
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
    name: '헬륨 바람개비 날개',
    elementSymbol: 'He',
    physicsTag: 'kinetic',
    elementTag: 'buoyant_gas',
    description: '초유체 가속과 공중 포고가 살아나는 부력 부메랑 날개!',
    damageBonus: 10,
    rangeBonus: 18,
    cooldownMultiplier: 0.78,
    slashColor: '#69db7c',
    perkId: 'boomerang',
    perkLabel: '헬륨(He) 표식 · 부메랑 · 포고 +24%',
    perk: { finisherBoomerang: true, boomerang: true, pogoMult: 1.24, applyElementTag: 'buoyant_gas' },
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
    name: '플루오 치카 단검',
    elementSymbol: 'F',
    physicsTag: 'atomic',
    elementTag: 'halogen_etch',
    description: '강한 반응성으로 갑옷과 방패를 뚫고 빠르게 연속 타격해요!',
    damageBonus: 15,
    rangeBonus: 6,
    cooldownMultiplier: 0.78,
    slashColor: '#dee2e6',
    perkId: 'crit_edge',
    perkLabel: '플루오(F) 표식 · 방어 관통 · 치명 +15%',
    perk: { armorPierce: true, attackCooldownMult: 0.78, critChanceBonus: 0.15, applyElementTag: 'halogen_etch' },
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
    name: '네온 프리즘 활검',
    elementSymbol: 'Ne',
    physicsTag: 'light',
    elementTag: 'neon_plasma',
    description: '빛의 검기를 날려 프리즘 굴절 증폭을 터뜨리는 활검!',
    damageBonus: 22,
    rangeBonus: 36,
    cooldownMultiplier: 0.9,
    slashColor: '#74c0fc',
    perkId: 'moon_wave',
    perkLabel: '네온(Ne) 표식 · 초승달 검기 · 굴절 +1',
    perk: { crescentWave: true, refractBonus: 1, applyElementTag: 'neon_plasma' },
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
    name: '탄소 다이아 카타나',
    elementSymbol: 'C',
    physicsTag: 'wave',
    elementTag: 'crystal_solid',
    description: '다이아몬드 결정 파동으로 치명타와 그로기를 몰아치는 명도!',
    damageBonus: 28,
    rangeBonus: 26,
    cooldownMultiplier: 0.8,
    slashColor: '#a5d8ff',
    perkId: 'dash_assassin',
    perkLabel: '탄소(C) 표식 · 치명 +22% · 그로기 1.35배',
    perk: { critBonus: 0.22, critChanceBonus: 0.22, staggerMult: 1.35, dashStrikeBonus: 0.4, applyElementTag: 'crystal_solid' },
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
    name: '베릴륨 공진 망치',
    elementSymbol: 'Be',
    physicsTag: 'gravity',
    elementTag: 'crystal_solid',
    description: '보석 공진 충격파로 방패를 산산이 깨뜨리는 최강 반응기!',
    damageBonus: 40,
    rangeBonus: 42,
    cooldownMultiplier: 1.06,
    slashColor: '#3bc9db',
    perkId: 'stagger_smash',
    perkLabel: '베릴륨(Be) · 3타 공진 파쇄 · 그로기 1.55배',
    perk: { finisherShockwave: true, shatterBonus: true, staggerMult: 1.55, applyElementTag: 'crystal_solid' },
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
