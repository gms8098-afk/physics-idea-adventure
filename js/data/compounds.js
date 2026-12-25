/**
 * 선언적 화합물 · 화학 다리 레시피 레지스트리 (AjunGame.Compounds)
 * - Act 1: 주기율표 보드에서 실제로 건널 수 있는 5대 화학 다리 (req: [z1, z2])
 * - Act 2/3: 확장 예정 화합물 4종 (도감 미리보기 & 수수께끼 힌트용)
 * - 미발견 다리·화합물은 ??? 수수께끼로 숨기고, 첫 연결 시 +30 영구 머니 발견 보너스 지급
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

(function () {
  var COMPOUNDS = [
    // ===== Act 1: 5대 화학 다리 (양방향 이동 가능) =====
    {
      id: 'bridge_h2o',
      formula: 'H₂O',
      name: '물 폭포 지름길',
      req: [1, 8],
      act: 1,
      isBridge: true,
      color: '#38bdf8',
      riddle: '1번 수소와 숨 쉬는 8번 원소가 만나면 시원한 물 폭포가 열려요!',
      buffDesc: '전투방 클리어마다 체력 +12 회복 · 대반응 피해 +20%',
      scienceTip: '수소 2개와 산소 1개가 손잡으면 우리가 마시는 물(H₂O)이 돼요!',
      effect: { roomClearHeal: 12, reactionBonusMult: 1.2 }
    },
    {
      id: 'bridge_ch4',
      formula: 'CH₄',
      name: '불꽃 메테인 터널',
      req: [1, 6],
      act: 1,
      isBridge: true,
      color: '#fb923c',
      riddle: '1번 수소와 연필심 6번 원소가 뭉치면 뜨거운 불꽃 터널이 생겨요!',
      buffDesc: '공격력 +15% · 치명타 확률 +10%',
      scienceTip: '탄소 1개에 수소 4개가 붙으면 가스레인지 연료인 메테인(CH₄)이 돼요!',
      effect: { attackDamageMult: 1.15, critChanceBonus: 0.10 }
    },
    {
      id: 'bridge_noble_warp',
      formula: 'He↔Ne',
      name: '18족 비활성 워프',
      req: [2, 10],
      act: 1,
      isBridge: true,
      color: '#c084fc',
      riddle: '맨 오른쪽 18족의 풍선 2번과 축제 10번은 구름 워프로 이어져요!',
      buffDesc: '회피 쿨타임 -20% · 점프력 +12%',
      scienceTip: '헬륨과 네온은 같은 18족 비활성 기체라서 둘 다 안정적이고 가벼워요!',
      effect: { dashCooldownMult: 0.80, jumpForceMult: 1.12 }
    },
    {
      id: 'bridge_lif',
      formula: 'LiF',
      name: '이온결합 번개 다리',
      req: [3, 9],
      act: 1,
      isBridge: true,
      color: '#facc15',
      riddle: '배터리 3번과 치아 지킴이 9번이 강하게 끌려 번개 다리를 만들어요!',
      buffDesc: '대반응 피해 +25% · 이동 속도 +10%',
      scienceTip: '전자를 주기 좋아하는 리튬과 받기 좋아하는 플루오린이 만나 단단한 결정을 이뤄요!',
      effect: { reactionBonusMult: 1.25, moveSpeedMult: 1.10 }
    },
    {
      id: 'bridge_co2',
      formula: 'CO₂',
      name: '탄산 기류 점프길',
      req: [6, 8],
      act: 1,
      isBridge: true,
      color: '#34d399',
      riddle: '6번 탄소와 8번 산소가 만나 톡 쏘는 탄산 기류가 솟아올라요!',
      buffDesc: '필살기 위력 +20% · 치명타 확률 +8%',
      scienceTip: '탄산음료 속 보글보글 기포의 정체가 바로 이산화탄소(CO₂)랍니다!',
      effect: { spellMult: 1.20, critChanceBonus: 0.08 }
    },
    // ===== Act 2/3 확장 예정 화합물 4종 (도감 예고) =====
    {
      id: 'comp_nacl',
      formula: 'NaCl',
      name: '바다 소금 결정',
      req: [11, 17],
      act: 2,
      isBridge: false,
      color: '#74c0fc',
      riddle: '11번 나트륨과 17번 염소가 만나면 맛있는 소금 결정이 돼요!',
      buffDesc: '(Act 2 예정) 방어막 강화 · 피해 감소 +10%',
      scienceTip: '바닷물 속 소금은 나트륨(Na)과 염소(Cl)가 합쳐진 결정이에요!',
      effect: {}
    },
    {
      id: 'comp_fe2o3',
      formula: 'Fe₂O₃',
      name: '자철석 방패',
      req: [26, 8],
      act: 3,
      isBridge: false,
      color: '#e03131',
      riddle: '자석 친구 26번 철과 8번 산소가 만나 붉은 자석 돌이 돼요!',
      buffDesc: '(Act 3 예정) 금속 인력 봉쇄 범위 +35%',
      scienceTip: '철이 산소를 만나면 붉은 산화철이 되고, 화성이 붉은 이유이기도 해요!',
      effect: {}
    },
    {
      id: 'comp_tio2',
      formula: 'TiO₂',
      name: '우주선 합금 코팅',
      req: [22, 8],
      act: 3,
      isBridge: false,
      color: '#94a3b8',
      riddle: '로켓 22번 티타늄과 8번 산소가 만나 하얀 우주 방패를 만들어요!',
      buffDesc: '(Act 3 예정) 프리즘 반사 피해 +30%',
      scienceTip: '선크림과 우주선 흰색 페인트에 들어가는 반짝 보호막 물질이에요!',
      effect: {}
    },
    {
      id: 'comp_brass',
      formula: 'Cu+Zn',
      name: '황금빛 황동 나팔',
      req: [29, 30],
      act: 3,
      isBridge: false,
      color: '#eab308',
      riddle: '전선 29번 구리와 방패 30번 아연이 만나면 황금빛 악기 합금이 돼요!',
      buffDesc: '(Act 3 예정) 음파 공진 파쇄 +30%',
      scienceTip: '트럼펫 같은 반짝이는 금관악기는 구리와 아연을 섞은 황동으로 만들어요!',
      effect: {}
    }
  ];

  var BY_ID = {};
  COMPOUNDS.forEach(function (c) { BY_ID[c.id] = c; });

  function getAct1Bridges() {
    return COMPOUNDS.filter(function (c) { return c.isBridge && c.act === 1; });
  }

  function getPreviewRecipes() {
    return COMPOUNDS.filter(function (c) { return !c.isBridge; });
  }

  function findBridgeBetween(zA, zB) {
    var a = Number(zA);
    var b = Number(zB);
    var bridges = getAct1Bridges();
    for (var i = 0; i < bridges.length; i++) {
      var r = bridges[i].req;
      if ((r[0] === a && r[1] === b) || (r[0] === b && r[1] === a)) {
        return bridges[i];
      }
    }
    return null;
  }

  function getMatchedCompoundsForVisited(visitedZList) {
    var set = {};
    (visitedZList || []).forEach(function (z) { set[Number(z)] = true; });
    return getAct1Bridges().filter(function (c) {
      return set[c.req[0]] && set[c.req[1]];
    });
  }

  AjunGame.DATA.COMPOUNDS = COMPOUNDS;

  AjunGame.Compounds = {
    getAll: function () { return COMPOUNDS; },
    getAct1Bridges: getAct1Bridges,
    getPreviewRecipes: getPreviewRecipes,
    getById: function (id) { return BY_ID[id] || null; },
    findBridgeBetween: findBridgeBetween,
    getMatchedCompoundsForVisited: getMatchedCompoundsForVisited
  };
})();
