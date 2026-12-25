/**
 * 초등 눈높이 원소 · 화학 다리 · 물리 상식 퀴즈 24문항 (AjunGame.Quizzes)
 * - 정답: 영구 머니 +40 및 과학자 축복 보너스 기회
 * - 오답: 스트레스 제로! 참가 보상 영구 머니 +15 + 친절한 1줄 해설
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

(function () {
  var QUIZZES = [
    // ===== Act 1 원소 상식 10문항 (1 H ~ 10 Ne) =====
    {
      id: 'q_e01_h', z: 1, category: 'element', categoryLabel: '1번 수소 (H)',
      question: '우주에서 가장 많고 가장 가벼운 1번 원소는 무엇일까요?',
      choices: ['수소 (H)', '철 (Fe)', '금 (Au)'],
      answerIdx: 0,
      explanation: '수소(H)는 우주 별들의 연료이자 가장 가벼운 1번 원소예요!'
    },
    {
      id: 'q_e02_he', z: 2, category: 'element', categoryLabel: '2번 헬륨 (He)',
      question: '파티 풍선을 하늘로 둥실둥실 띄울 때 넣는 안전한 기체는?',
      choices: ['헬륨 (He)', '탄소 (C)', '구리 (Cu)'],
      answerIdx: 0,
      explanation: '헬륨(He)은 공기보다 가볍고 불이 붙지 않아 풍선에 딱 좋아요!'
    },
    {
      id: 'q_e03_li', z: 3, category: 'element', categoryLabel: '3번 리튬 (Li)',
      question: '아이패드와 스마트폰의 충전 배터리 안에 꼭 들어가는 금속은?',
      choices: ['산소 (O)', '리튬 (Li)', '질소 (N)'],
      answerIdx: 1,
      explanation: '리튬(Li)은 아주 가벼우면서도 전기를 많이 담는 배터리 금속이에요!'
    },
    {
      id: 'q_e04_be', z: 4, category: 'element', categoryLabel: '4번 베릴륨 (Be)',
      question: '반짝이는 초록색 보석 에메랄드 속에 들어 있는 원소는 무엇일까요?',
      choices: ['베릴륨 (Be)', '네온 (Ne)', '수소 (H)'],
      answerIdx: 0,
      explanation: '아름다운 에메랄드 보석 결정은 베릴륨(Be)이 만들어 준 선물이에요!'
    },
    {
      id: 'q_e05_b', z: 5, category: 'element', categoryLabel: '5번 붕소 (B)',
      question: '뜨거운 열에도 쉽게 깨지지 않는 튼튼한 유리를 만들 때 쓰는 원소는?',
      choices: ['헬륨 (He)', '붕소 (B)', '나트륨 (Na)'],
      answerIdx: 1,
      explanation: '붕소(B)를 넣으면 과학 비커처럼 튼튼한 내열 유리가 만들어져요!'
    },
    {
      id: 'q_e06_c', z: 6, category: 'element', categoryLabel: '6번 탄소 (C)',
      question: '까만 연필심(흑연)과 반짝이는 다이아몬드는 둘 다 어떤 같은 원소일까요?',
      choices: ['탄소 (C)', '산소 (O)', '칼슘 (Ca)'],
      answerIdx: 0,
      explanation: '탄소(C) 원자들이 배열되는 모양에 따라 연필심이 되기도, 다이아몬드가 되기도 해요!'
    },
    {
      id: 'q_e07_n', z: 7, category: 'element', categoryLabel: '7번 질소 (N)',
      question: '우리가 숨 쉬는 공기의 약 78%를 가장 많이 차지하는 원소는?',
      choices: ['네온 (Ne)', '질소 (N)', '플루오린 (F)'],
      answerIdx: 1,
      explanation: '공기 속에는 산소(21%)보다 질소(78%)가 훨씬 많이 들어 있어요!'
    },
    {
      id: 'q_e08_o', z: 8, category: 'element', categoryLabel: '8번 산소 (O)',
      question: '우리가 숨을 들이쉴 때 꼭 필요하고, 불이 타도록 도와주는 원소는?',
      choices: ['산소 (O)', '아르곤 (Ar)', '아연 (Zn)'],
      answerIdx: 0,
      explanation: '산소(O) 덕분에 사람과 동물이 숨 쉬고 촛불도 활활 탈 수 있어요!'
    },
    {
      id: 'q_e09_f', z: 9, category: 'element', categoryLabel: '9번 플루오린 (F)',
      question: '치약 속에 살짝 들어가 충치로부터 이를 튼튼하게 지켜 주는 원소는?',
      choices: ['플루오린 (F)', '철 (Fe)', '헬륨 (He)'],
      answerIdx: 0,
      explanation: '불소라고도 부르는 플루오린(F)이 치아 표면을 단단하게 보호해 줘요!'
    },
    {
      id: 'q_e10_ne', z: 10, category: 'element', categoryLabel: '10번 네온 (Ne)',
      question: '밤거리의 반짝반짝 알록달록한 네온사인 간판을 밝히는 원소는?',
      choices: ['리튬 (Li)', '네온 (Ne)', '규소 (Si)'],
      answerIdx: 1,
      explanation: '네온(Ne) 기체에 전기를 흘려보내면 선명한 주황빛과 축제 빛이 나요!'
    },

    // ===== 5대 화학 다리 · 화합물 퀴즈 5문항 =====
    {
      id: 'q_b01_h2o', z: 8, category: 'bridge', categoryLabel: '화학 다리 · H₂O',
      question: '1번 수소(H) 2개와 8번 산소(O) 1개가 만나면 어떤 익숙한 물질이 될까요?',
      choices: ['시원한 물 (H₂O)', '다이아몬드', '소금'],
      answerIdx: 0,
      explanation: '수소 2개와 산소 1개가 손잡으면 생명에게 소중한 물(H₂O)이 돼요!'
    },
    {
      id: 'q_b02_ch4', z: 6, category: 'bridge', categoryLabel: '화학 다리 · CH₄',
      question: '탄소(C) 1개와 수소(H) 4개가 뭉친 불꽃 연료 화합물 이름은?',
      choices: ['메테인 (CH₄)', '네온사인', '얼음'],
      answerIdx: 0,
      explanation: '메테인(CH₄)은 가스레인지 불꽃을 켜 주는 대표적인 연료 기체예요!'
    },
    {
      id: 'q_b03_noble', z: 10, category: 'bridge', categoryLabel: '화학 다리 · 18족',
      question: '헬륨(He)과 네온(Ne)처럼 다른 원소와 잘 안 섞이는 맨 오른쪽 줄은 몇 족일까요?',
      choices: ['1족', '8족', '18족'],
      answerIdx: 2,
      explanation: '주기율표 맨 오른쪽 18족은 안정적인 비활성 기체 친구들의 자리예요!'
    },
    {
      id: 'q_b04_lif', z: 9, category: 'bridge', categoryLabel: '화학 다리 · LiF',
      question: '리튬(Li)과 플루오린(F)처럼 강하게 끌어당겨 묶이는 결합을 무엇이라 할까요?',
      choices: ['이온결합', '줄다리기', '그림자 결합'],
      answerIdx: 0,
      explanation: '전자를 주고받으며 자석처럼 꼭 붙는 힘을 이온결합(LiF)이라고 해요!'
    },
    {
      id: 'q_b05_co2', z: 6, category: 'bridge', categoryLabel: '화학 다리 · CO₂',
      question: '탄산음료를 따면 보글보글 톡 쏘는 기포를 만드는 기체는 무엇일까요?',
      choices: ['이산화탄소 (CO₂)', '철 가루', '구리 연기'],
      answerIdx: 0,
      explanation: '탄소 1개와 산소 2개가 만난 이산화탄소(CO₂)가 톡 쏘는 기포를 만들어요!'
    },

    // ===== 24원소 로드맵 · 물리 융합 9문항 =====
    {
      id: 'q_x01_na', z: 11, category: 'science', categoryLabel: '확장 예고 · 11번 나트륨',
      question: '바닷물 속 짭짤한 소금(NaCl)을 만드는 알칼리 금속 원소는?',
      choices: ['나트륨 (Na)', '헬륨 (He)', '아르곤 (Ar)'],
      answerIdx: 0,
      explanation: '나트륨(Na)과 염소(Cl)가 합쳐지면 맛있는 소금이 된답니다!'
    },
    {
      id: 'q_x02_al', z: 13, category: 'science', categoryLabel: '확장 예고 · 13번 알루미늄',
      question: '가볍고 녹이 잘 슬지 않아 비행기와 음료수 캔을 만드는 원소는?',
      choices: ['알루미늄 (Al)', '우라늄 (U)', '수은 (Hg)'],
      answerIdx: 0,
      explanation: '알루미늄(Al)은 아주 가벼워서 하늘을 나는 비행기를 만들기에 최고예요!'
    },
    {
      id: 'q_x03_si', z: 14, category: 'science', categoryLabel: '확장 예고 · 14번 규소',
      question: '아이패드와 컴퓨터의 두뇌인 반도체 칩을 만들 때 꼭 쓰이는 원소는?',
      choices: ['규소 (Si)', '수소 (H)', '붕소 (B)'],
      answerIdx: 0,
      explanation: '모래 속에 많은 규소(실리콘, Si)로 똑똑한 컴퓨터 칩을 만들어요!'
    },
    {
      id: 'q_x04_ca', z: 20, category: 'science', categoryLabel: '확장 예고 · 20번 칼슘',
      question: '우유와 치즈에 듬뿍 들어 있어 우리 뼈와 이를 튼튼하게 하는 원소는?',
      choices: ['칼슘 (Ca)', '네온 (Ne)', '인 (P)'],
      answerIdx: 0,
      explanation: '칼슘(Ca)을 잘 챙겨 먹으면 키가 쑥쑥 크고 뼈가 튼튼해져요!'
    },
    {
      id: 'q_x05_ti', z: 22, category: 'science', categoryLabel: '확장 예고 · 22번 티타늄',
      question: '아주 단단하면서도 가벼워 우주선과 로켓을 만드는 멋쟁이 금속은?',
      choices: ['티타늄 (Ti)', '황 (S)', '질소 (N)'],
      answerIdx: 0,
      explanation: '티타늄(Ti)은 뜨거운 열도 잘 버티는 초강력 우주선 금속이에요!'
    },
    {
      id: 'q_x06_fe', z: 26, category: 'science', categoryLabel: '확장 예고 · 26번 철',
      question: '자석에 착 달라붙고 다리나 기차를 튼튼하게 짓는 대표 금속은?',
      choices: ['철 (Fe)', '헬륨 (He)', '탄소 (C)'],
      answerIdx: 0,
      explanation: '철(Fe)은 지구의 중심에도 가득하고 자석과 아주 친한 금속이에요!'
    },
    {
      id: 'q_x07_cu', z: 29, category: 'science', categoryLabel: '확장 예고 · 29번 구리',
      question: '전기가 쌩쌩 잘 통해 집 안 전깃줄 속을 채우는 붉은빛 금속은?',
      choices: ['구리 (Cu)', '칼륨 (K)', '염소 (Cl)'],
      answerIdx: 0,
      explanation: '구리(Cu)는 전기를 아주 잘 전달해서 충전기 선 속에서도 일하고 있어요!'
    },
    {
      id: 'q_x08_zn', z: 30, category: 'science', categoryLabel: '확장 예고 · 30번 아연',
      question: '철이 녹슬지 않게 겉을 코팅해 지켜 주고 구리와 섞여 황동이 되는 금속은?',
      choices: ['아연 (Zn)', '산소 (O)', '플루오린 (F)'],
      answerIdx: 0,
      explanation: '아연(Zn)은 철을 녹에서 지켜 주는 든든한 방패 금속이에요!'
    },
    {
      id: 'q_x09_phys', z: 5, category: 'science', categoryLabel: '물리×과학 상식',
      question: '유리 프리즘에 햇빛을 통과시키면 나타나는 아름다운 색 띠는 무엇일까요?',
      choices: ['무지개 스펙트럼', '흑연 가루', '질소 안개'],
      answerIdx: 0,
      explanation: '빛이 유리를 통과하며 꺾이는 굴절 덕분에 7색 무지개 스펙트럼이 펼쳐져요!'
    }
  ];

  var BY_ID = {};
  QUIZZES.forEach(function (q) { BY_ID[q.id] = q; });

  function pickQuiz(contextZ, completedIds) {
    var doneSet = {};
    (completedIds || []).forEach(function (id) { doneSet[id] = true; });
    var zNum = Number(contextZ) || 0;

    if (zNum > 0) {
      var match = QUIZZES.filter(function (q) { return q.z === zNum && !doneSet[q.id]; });
      if (match.length) return match[Math.floor(Math.random() * match.length)];
    }

    var remaining = QUIZZES.filter(function (q) { return !doneSet[q.id]; });
    if (remaining.length) return remaining[Math.floor(Math.random() * remaining.length)];

    return QUIZZES[Math.floor(Math.random() * QUIZZES.length)];
  }

  AjunGame.DATA.QUIZZES = QUIZZES;

  AjunGame.Quizzes = {
    getAll: function () { return QUIZZES; },
    getById: function (id) { return BY_ID[id] || null; },
    pickQuiz: pickQuiz
  };
})();
