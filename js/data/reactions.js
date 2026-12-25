/**
 * 물리 × 원소 6대 대반응 엔진 (Phase 1)
 * - 캐릭터/무기의 물리 속성(physicsTag) × 몬스터/보스/기믹의 원소 속성(elementTag)이 만나면 발동!
 * - 미발견 대반응은 비밀 발견 도감에서 '???'와 수수께끼 힌트로 가려져 있으며,
 *   전투에서 처음 터뜨릴 때 +30💎 최초 발견 보너스를 지급합니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.REACTIONS = [
  {
    id: 'ignition',
    name: '폭명기 점화',
    color: '#ff6b6b',
    icon: 'flame',
    physics: ['heat', 'electric', 'energy'],
    elements: ['gas_flammable', 'oxygen'],
    bonusMult: 0.6,
    radius: 170,
    formula: '열 · 전기 · 에너지 + 수소 · 산소',
    effectText: '주변에 큰 화염 충격파가 터지고 적에게 화상을 입혀요!',
    riddle: '가벼운 수소나 산소 친구에게 뜨거운 열이나 전기를 닿게 하면?'
  },
  {
    id: 'overload',
    name: '방전 과부하',
    color: '#ffd43b',
    icon: 'bolt',
    physics: ['electric', 'magnet', 'energy'],
    elements: ['alkali_charge', 'neon_plasma', 'halogen_etch'],
    bonusMult: 0.45,
    chains: 3,
    stunSec: 0.7,
    formula: '전기 · 자기 · 에너지 + 리튬 · 네온 · 플루오',
    effectText: '주변 적 3명에게 연쇄 번개가 튀고 0.7초 동안 찌릿 기절해요!',
    riddle: '배터리·네온·불꽃 수정에 짜릿한 전기를 흘려보내면?'
  },
  {
    id: 'resonance',
    name: '공진 파쇄',
    color: '#63e6be',
    icon: 'waves',
    physics: ['wave', 'gravity', 'atomic'],
    elements: ['crystal_solid'],
    bonusMult: 0.55,
    shatterShield: true,
    staggerBonus: 0.45,
    formula: '파동 · 중력 · 원자 + 베릴륨 · 붕소 · 탄소',
    effectText: '보스의 유리 방패와 다이아 갑옷을 단숨에 깨뜨리고 큰 그로기를 줘요!',
    riddle: '단단한 보석·유리·다이아몬드를 소리 파동이나 중력으로 울리면?'
  },
  {
    id: 'refract',
    name: '프리즘 굴절 증폭',
    color: '#74c0fc',
    icon: 'sun',
    physics: ['light', 'time'],
    elements: ['crystal_solid', 'neon_plasma', 'cold_gas'],
    bonusMult: 0.4,
    splitCount: 3,
    formula: '빛 · 시간 + 유리 · 질소 · 네온',
    effectText: '눈부신 프리즘 광선 3갈래가 사방으로 튕겨 적을 추적해요!',
    riddle: '투명한 유리·얼음·네온 빛에 반짝이는 빛을 비추면?'
  },
  {
    id: 'magnet_lock',
    name: '금속 인력 봉쇄',
    color: '#b197fc',
    icon: 'magnet',
    physics: ['magnet', 'gravity'],
    elements: ['alkali_charge', 'metal'],
    bonusMult: 0.45,
    pullRadius: 240,
    formula: '자기 · 중력 + 리튬 · 금속',
    effectText: '주변 적과 탄환을 끌어모아 봉쇄하고 자기장 압착 피해를 줘요!',
    riddle: '금속이나 배터리 원소를 자석과 중력으로 꽉 붙잡으면?'
  },
  {
    id: 'superfluid',
    name: '초유체 가속',
    color: '#4dabf7',
    icon: 'wind',
    physics: ['kinetic', 'time', 'wave'],
    elements: ['buoyant_gas', 'cold_gas', 'oxygen'],
    speedBuffSec: 4.0,
    speedMult: 1.25,
    formula: '운동 · 시간 · 파동 + 헬륨 · 질소 · 산소',
    effectText: '4초 동안 마찰 제로! 이동 +25% · 공격 가속 & 회피 1회 즉시 충전!',
    riddle: '가벼운 헬륨·시원한 질소·산소 바람을 타고 빠르게 움직이면?'
  }
];

AjunGame.Reactions = (function () {
  var BOSS_ELEMENT_MAP = {
    1: 'gas_flammable',  // 1 H 수소
    2: 'buoyant_gas',    // 2 He 헬륨
    3: 'alkali_charge',  // 3 Li 리튬
    4: 'crystal_solid',  // 4 Be 베릴륨
    5: 'crystal_solid',  // 5 B 붕소
    6: 'crystal_solid',  // 6 C 탄소
    7: 'cold_gas',       // 7 N 질소
    8: 'oxygen',         // 8 O 산소
    9: 'halogen_etch',   // 9 F 플루오린
    10: 'neon_plasma'    // 10 Ne 네온
  };

  function getById(id) {
    var list = AjunGame.DATA.REACTIONS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function getTargetElementTag(target, stageBossData) {
    if (target) {
      if (target.appliedElementTag && (target.appliedElementTimer || 0) > 0) return target.appliedElementTag;
      if (target.elementTag) return target.elementTag;
      if (target.isBoss && target.data && target.data.atomicNumber) {
        return BOSS_ELEMENT_MAP[target.data.atomicNumber] || null;
      }
      if (target.data && target.data.elementTag) return target.data.elementTag;
      if (target.species && target.species.elementTag) return target.species.elementTag;
    }
    if (stageBossData && stageBossData.atomicNumber) {
      return BOSS_ELEMENT_MAP[stageBossData.atomicNumber] || null;
    }
    return null;
  }

  function evaluate(physicsTags, elementTag) {
    if (!elementTag || !physicsTags) return null;
    var tags = Array.isArray(physicsTags) ? physicsTags : [physicsTags];
    var clean = [];
    for (var t = 0; t < tags.length; t++) {
      if (tags[t]) clean.push(tags[t]);
    }
    if (!clean.length) return null;
    var list = AjunGame.DATA.REACTIONS || [];
    for (var i = 0; i < list.length; i++) {
      var rx = list[i];
      if (rx.elements.indexOf(elementTag) < 0) continue;
      for (var j = 0; j < clean.length; j++) {
        if (rx.physics.indexOf(clean[j]) >= 0) return rx;
      }
    }
    return null;
  }

  return {
    BOSS_ELEMENT_MAP: BOSS_ELEMENT_MAP,
    getById: getById,
    getTargetElementTag: getTargetElementTag,
    evaluate: evaluate
  };
})();
