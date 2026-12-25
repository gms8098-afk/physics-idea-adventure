/**
 * 《물리 이데아 도감》 7명의 과학자와 '과학자의 축복(Boon)' 데이터 (총 14종)
 * 하데스의 '신의 축복' 콘셉트를 물리 이데아 세계관으로 옮겨,
 * 각 과학자의 발견과 성격을 살린 이번 판 전용 3택 1 스킬 강화예요.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.SCIENTISTS = [
  {
    id: 'galileo',
    name: '갈릴레오',
    title: '관측과 낙하의 거장',
    era: '17세기',
    discovery: '자유 낙하 법칙',
    relatedIdeas: ['키니'],
    color: '#20c997',
    accentColor: '#d3f9d8',
    icon: '🔭',
    portraitPath: 'assets/characters/sci_01_galileo.png',
    quote: '그래도 지구는 돈다! 더 빠르고 높게 뛰어올라 보렴!'
  },
  {
    id: 'newton',
    name: '뉴턴',
    title: '사과나무 아래의 사상가',
    era: '17세기',
    discovery: '중력의 법칙',
    relatedIdeas: ['그라몽'],
    color: '#f76707',
    accentColor: '#ffe8cc',
    icon: '🍎',
    portraitPath: 'assets/characters/sci_02_newton.png',
    quote: '사과가 떨어지는 힘으로 몬스터를 쿵! 눌러 버리자꾸나!'
  },
  {
    id: 'faraday',
    name: '패러데이',
    title: '전기와 자석의 마술사',
    era: '19세기',
    discovery: '전자기 유도 법칙',
    relatedIdeas: ['또르', '마꺼비'],
    color: '#fab005',
    accentColor: '#fff3bf',
    icon: '⚡',
    portraitPath: 'assets/characters/sci_03_faraday.png',
    quote: '자석과 전기는 짝꿍! 번개와 보물을 한꺼번에 끌어당겨라!'
  },
  {
    id: 'joule',
    name: '줄',
    title: '뜨거운 에너지 탐구자',
    era: '19세기',
    discovery: '열의 일당량',
    relatedIdeas: ['히트랩터', '에노스'],
    color: '#fa5252',
    accentColor: '#ffe3e3',
    icon: '🔥',
    portraitPath: 'assets/characters/sci_04_joule.png',
    quote: '에너지는 사라지지 않고 모습을 바꿀 뿐! 뜨겁게 타올라라!'
  },
  {
    id: 'maxwell',
    name: '맥스웰',
    title: '빛과 파동의 지휘자',
    era: '19세기',
    discovery: '전자기파 이론',
    relatedIdeas: ['루그', '하니'],
    color: '#339af0',
    accentColor: '#d0ebff',
    icon: '🌈',
    portraitPath: 'assets/characters/sci_05_maxwell.png',
    quote: '빛과 파동은 어디든 날아가지! 반짝이는 파동으로 앞을 밝혀라!'
  },
  {
    id: 'einstein',
    name: '아인슈타인',
    title: '시공간 여행자',
    era: '20세기',
    discovery: '상대성 이론',
    relatedIdeas: ['티모스'],
    color: '#845ef7',
    accentColor: '#e5dbff',
    icon: '⏱️',
    portraitPath: 'assets/characters/sci_06_einstein.png',
    quote: '시간은 마법처럼 늘어나기도 한단다! 찰나의 순간을 지배해 보렴!'
  },
  {
    id: 'rutherford',
    name: '러더퍼드',
    title: '작은 우주의 개척자',
    era: '20세기',
    discovery: '원자핵 발견',
    relatedIdeas: ['아토미'],
    color: '#e64980',
    accentColor: '#ffdeeb',
    icon: '⚛️',
    portraitPath: 'assets/characters/sci_07_rutherford.png',
    quote: '아주 작은 원자핵 속에 어마어마한 힘이 숨어 있다네!'
  }
];

AjunGame.DATA.BOONS = [
  // 갈릴레오 (자유 낙하 · 관성)
  {
    id: 'galileo_inertia_boots',
    scientistId: 'galileo',
    scientist: '갈릴레오',
    scientistTitle: '관측과 낙하의 거장',
    discovery: '자유 낙하 법칙',
    quote: '멈추지 않고 나아가는 관성의 바람을 타 보렴!',
    name: '관성의 바람 장화',
    icon: '👟',
    color: '#20c997',
    accentColor: '#d3f9d8',
    description: '달리기 속도·점프 높이·공중 방향 전환이 눈에 띄게 빨라져요!',
    effect: { moveSpeedMult: 1.18, jumpForceMult: 1.12, airControlMult: 1.25 }
  },
  {
    id: 'galileo_freefall_drop',
    scientistId: 'galileo',
    scientist: '갈릴레오',
    scientistTitle: '관측과 낙하의 거장',
    discovery: '자유 낙하 법칙',
    quote: '높은 탑에서 떨어질수록 힘은 더 커지는 법이지!',
    name: '피사의 자유 낙하 강타',
    icon: '🔭',
    color: '#12b886',
    accentColor: '#c3fae8',
    description: '점프해 내려오며 공격하면 추가 낙하 피해가 크게 들어가요!',
    effect: { airAttackMult: 1.35, fallingBonusDamage: 14 }
  },

  // 뉴턴 (중력 · 작용 반작용)
  {
    id: 'newton_gravity_stomp',
    scientistId: 'newton',
    scientist: '뉴턴',
    scientistTitle: '사과나무 아래의 사상가',
    discovery: '중력의 법칙',
    quote: '지구로 끌어당기는 힘으로 주변을 쿵! 울려라!',
    name: '만유인력 대지 쿵쿵',
    icon: '🍎',
    color: '#f76707',
    accentColor: '#ffe8cc',
    description: '점프 후 땅에 착지할 때마다 충격파가 퍼져 적을 띄워 올려요.',
    effect: { landingShockwave: true, shockwaveRadius: 120, shockwaveDamage: 16, airborneForce: 280 }
  },
  {
    id: 'newton_action_reaction',
    scientistId: 'newton',
    scientist: '뉴턴',
    scientistTitle: '사과나무 아래의 사상가',
    discovery: '중력의 법칙',
    quote: '네가 힘껏 밀면 적도 똑같은 힘으로 튕겨 나간단다!',
    name: '작용·반작용 강타',
    icon: '💥',
    color: '#e8590c',
    accentColor: '#ffd8a8',
    description: '모든 공격의 밀쳐내기(넉백)와 기본 타격 피해가 시원하게 늘어요.',
    effect: { knockbackMult: 1.65, attackDamageBonus: 8 }
  },

  // 패러데이 (전자기 유도 · 자석)
  {
    id: 'faraday_lightning_blade',
    scientistId: 'faraday',
    scientist: '패러데이',
    scientistTitle: '전기와 자석의 마술사',
    discovery: '전자기 유도 법칙',
    quote: '움직이는 칼날에 전류가 흐르면 찌릿한 번개가 태어난단다!',
    name: '전자기 유도 번개 칼날',
    icon: '⚡',
    color: '#fab005',
    accentColor: '#fff3bf',
    description: '공격할 때 찌릿한 연쇄 번개가 내려쳐 주변 적에게 추가 피해를 줘요.',
    effect: { chainLightning: true, lightningDamage: 12, lightningChains: 2, lightningRange: 170 }
  },
  {
    id: 'faraday_treasure_magnet',
    scientistId: 'faraday',
    scientist: '패러데이',
    scientistTitle: '전기와 자석의 마술사',
    discovery: '전자기 유도 법칙',
    quote: '보물도 자석처럼 쏙쏙! 한 개도 놓치지 말고 끌어당겨라!',
    name: '패러데이 보물 자석',
    icon: '🧲',
    color: '#f59f00',
    accentColor: '#ffec99',
    description: '멀리 떨어진 코인·별조각이 착착 끌려오고 드랍 확률이 올라가요.',
    effect: { magnetRadiusBonus: 180, dropRateMult: 1.25 }
  },

  // 줄 (열의 일당량 · 에너지 보존)
  {
    id: 'joule_thermal_burst',
    scientistId: 'joule',
    scientist: '줄',
    scientistTitle: '뜨거운 에너지 탐구자',
    discovery: '열의 일당량',
    quote: '세 번 부딪친 움직임이 뜨거운 불꽃으로 바뀐다네!',
    name: '열의 일당량 불꽃 폭발',
    icon: '🔥',
    color: '#fa5252',
    accentColor: '#ffe3e3',
    description: '3타째 공격마다 마찰 열기가 화염 폭발로 터져 넓은 피해를 줘요.',
    effect: { combo3FireBurst: true, burstRadius: 110, burstDamage: 20 }
  },
  {
    id: 'joule_energy_siphon',
    scientistId: 'joule',
    scientist: '줄',
    scientistTitle: '뜨거운 에너지 탐구자',
    discovery: '열의 일당량',
    quote: '적의 에너지를 네 따뜻한 체력으로 바꿔 보렴!',
    name: '에너지 보존 회복',
    icon: '💖',
    color: '#f03e3e',
    accentColor: '#ffc9c9',
    description: '몬스터를 물리칠 때마다 에너지를 흡수해 체력을 6씩 회복해요.',
    effect: { healOnKill: 6 }
  },

  // 맥스웰 (빛 · 전자기파)
  {
    id: 'maxwell_twin_wave',
    scientistId: 'maxwell',
    scientist: '맥스웰',
    scientistTitle: '빛과 파동의 지휘자',
    discovery: '전자기파 이론',
    quote: '빛의 파동은 하나보다 둘일 때 더 멀리 퍼져 나간다네!',
    name: '전자기파 쌍둥이 검기',
    icon: '🌈',
    color: '#339af0',
    accentColor: '#d0ebff',
    description: '공격할 때 빛의 파동이 한 번 더 날아가 사거리와 연타 수가 늘어요.',
    effect: { twinWave: true, waveDamageRatio: 0.55, attackRangeBonus: 26 }
  },
  {
    id: 'maxwell_prism_shield',
    scientistId: 'maxwell',
    scientist: '맥스웰',
    scientistTitle: '빛과 파동의 지휘자',
    discovery: '전자기파 이론',
    quote: '무지개 빛 장막이 아픈 공격을 한 번 부드럽게 막아 줄 거야!',
    name: '프리즘 빛 보호막',
    icon: '🛡️',
    color: '#228be6',
    accentColor: '#e7f5ff',
    description: '일정 시간마다 공격을 1회 완전히 막아주는 무지개 보호막이 생겨요.',
    effect: { shieldCooldown: 18, shieldCharges: 1 }
  },

  // 아인슈타인 (상대성 이론 · 시공간)
  {
    id: 'einstein_spacetime_echo',
    scientistId: 'einstein',
    scientist: '아인슈타인',
    scientistTitle: '시공간 여행자',
    discovery: '상대성 이론',
    quote: '네가 지나간 자리에 느려진 시간의 그림자가 남는단다!',
    name: '시공간 소용돌이 잔상',
    icon: '🌀',
    color: '#845ef7',
    accentColor: '#e5dbff',
    description: '회피(대시) 잔상에 닿은 몬스터가 느려지고 피해를 입어요.',
    effect: { dashAfterimageDamage: 14, slowFactor: 0.5, slowDuration: 2.0 }
  },
  {
    id: 'einstein_lightspeed_dash',
    scientistId: 'einstein',
    scientist: '아인슈타인',
    scientistTitle: '시공간 여행자',
    discovery: '상대성 이론',
    quote: '빛의 속도로 피하고 나면 세상이 잠깐 멈춘 것처럼 보일 거야!',
    name: '광속 상대성 회피',
    icon: '⏱️',
    color: '#7048e8',
    accentColor: '#d0bfff',
    description: '회피 대기시간 감소·무적 시간 연장, 회피 직후 첫 공격은 확정 치명타!',
    effect: { dashCooldownMult: 0.78, invulnBonusSec: 0.14, guaranteedCritAfterDash: true }
  },

  // 러더퍼드 (원자핵 산란 · 응축 파워)
  {
    id: 'rutherford_nucleus_crit',
    scientistId: 'rutherford',
    scientist: '러더퍼드',
    scientistTitle: '작은 우주의 개척자',
    discovery: '원자핵 발견',
    quote: '단단한 핵을 맞히면 반짝이는 알파 입자가 사방으로 튕긴다네!',
    name: '원자핵 연쇄 산란',
    icon: '⚛️',
    color: '#e64980',
    accentColor: '#ffdeeb',
    description: '치명타가 터질 때마다 원자핵 빛알 3개가 튕겨 주변 적을 연쇄 타격해요.',
    effect: { critChanceBonus: 0.15, critScatterCount: 3, scatterDamage: 11 }
  },
  {
    id: 'rutherford_core_giant',
    scientistId: 'rutherford',
    scientist: '러더퍼드',
    scientistTitle: '작은 우주의 개척자',
    discovery: '원자핵 발견',
    quote: '중심에 힘을 꾹 모았다가 마지막 일격에 크게 터뜨려 보렴!',
    name: '원자핵 응축 파워',
    icon: '💫',
    color: '#d6336c',
    accentColor: '#fcc2d7',
    description: '기본 공격력이 오르고 3타 마무리 일격의 크기와 폭발 범위가 커져요.',
    effect: { attackDamageMult: 1.2, finisherScaleMult: 1.35, finisherRadiusBonus: 36 }
  }
];

AjunGame.DATA.BOON_RARITIES = {
  common: { id: 'common', label: '일반', mult: 1.0, badgeColor: '#495057', badgeBg: '#f1f3f5' },
  rare: { id: 'rare', label: '희귀', mult: 1.25, badgeColor: '#1971c2', badgeBg: '#d0ebff' },
  epic: { id: 'epic', label: '영웅', mult: 1.55, badgeColor: '#7950f2', badgeBg: '#e5dbff' },
  duo: { id: 'duo', label: '전설 합체', mult: 1.0, badgeColor: '#b45309', badgeBg: '#ffe066' }
};

AjunGame.DATA.DUO_BOONS = [
  {
    id: 'duo_orbital_drop',
    isDuo: true,
    rarity: 'duo',
    requires: ['galileo', 'newton'],
    scientistId: 'galileo',
    partnerId: 'newton',
    scientist: '갈릴레오 × 뉴턴',
    scientistTitle: '낙하와 중력의 대합주',
    discovery: '전설 시너지',
    quote: '자유 낙하와 만유인력이 만나 별똥별이 쏟아진다네!',
    name: '우주 궤도 대폭격',
    color: '#f59f00',
    accentColor: '#fff3bf',
    description: '공중 공격·착지 시 하늘에서 별똥별 3개가 떨어져 주변 적을 강타해요!',
    effect: { duoOrbitalDrop: true, attackDamageBonus: 8 }
  },
  {
    id: 'duo_em_storm',
    isDuo: true,
    rarity: 'duo',
    requires: ['faraday', 'maxwell'],
    scientistId: 'faraday',
    partnerId: 'maxwell',
    scientist: '패러데이 × 맥스웰',
    scientistTitle: '전기와 빛의 교향곡',
    discovery: '전설 시너지',
    quote: '전자기 유도 번개와 빛의 파동이 거대한 폭풍이 된다네!',
    name: '전자기장 폭풍',
    color: '#339af0',
    accentColor: '#e7f5ff',
    description: '날아가는 모든 파동·검기에 3연쇄 번개가 자동으로 휘감겨요!',
    effect: { duoEmStorm: true, chainLightning: true, lightningDamage: 14, lightningChains: 3, lightningRange: 210 }
  },
  {
    id: 'duo_fusion_core',
    isDuo: true,
    rarity: 'duo',
    requires: ['joule', 'rutherford'],
    scientistId: 'joule',
    partnerId: 'rutherford',
    scientist: '줄 × 러더퍼드',
    scientistTitle: '열과 원자핵의 공명',
    discovery: '전설 시너지',
    quote: '작은 원자핵에 뜨거운 에너지가 모여 태양처럼 빛난다네!',
    name: '태양 핵융합 폭발',
    color: '#fa5252',
    accentColor: '#ffe3e3',
    description: '치명타와 3타마다 핵융합 대폭발이 터지고, 처치 시 체력을 4 더 회복해요!',
    effect: { duoFusionCore: true, critChanceBonus: 0.12, healOnKill: 4 }
  },
  {
    id: 'duo_quantum_flash',
    isDuo: true,
    rarity: 'duo',
    requires: ['einstein', 'faraday'],
    scientistId: 'einstein',
    partnerId: 'faraday',
    scientist: '아인슈타인 × 패러데이',
    scientistTitle: '시공간과 번개의 도약',
    discovery: '전설 시너지',
    quote: '빛보다 빠른 회피 순간, 시공간 번개가 적을 멈춘단다!',
    name: '광속 번개 도약',
    color: '#845ef7',
    accentColor: '#f3d9fa',
    description: '회피와 완벽 회피 때마다 가장 가까운 적에게 강한 번개가 즉시 내리쳐요!',
    effect: { duoQuantumFlash: true, dashCooldownMult: 0.84, invulnBonusSec: 0.08 }
  }
];
