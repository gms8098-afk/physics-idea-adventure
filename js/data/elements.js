/**
 * 주기율표 1~118번 원소 마스터 레지스트리 (AjunGame.Elements)
 * - Act 1 (1~10번 H~Ne): 현재 보드게임에서 바로 플레이 가능
 * - Act 2 (11~20번 Na~Ca) + Act 3 (22 Ti, 26 Fe, 29 Cu, 30 Zn): 총 24원소 확장 예고 타일
 * - Act 4 (나머지 31~118번 등): 안개 대륙 실루엣 + 5개 유명 랜드마크 핀 (47 Ag, 79 Au, 80 Hg, 92 U, 118 Og)
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

(function () {
  var CATEGORY_LABELS = {
    nonmetal: '비금속',
    noble: '비활성 기체',
    alkali: '알칼리 금속',
    alkaline: '알칼리 토금속',
    metalloid: '준금속',
    halogen: '할로젠',
    transition: '전이 금속',
    post_transition: '전이후 금속',
    lanthanide: '란타넘족',
    actinide: '악티늄족'
  };

  var CATEGORY_COLORS = {
    nonmetal: '#4dabf7',
    noble: '#b197fc',
    alkali: '#ff6b6b',
    alkaline: '#20c997',
    metalloid: '#3bc9db',
    halogen: '#74c66b',
    transition: '#f59f00',
    post_transition: '#94a3b8',
    lanthanide: '#e599f7',
    actinide: '#f783ac'
  };

  // [z, symbol, koreanName, row, col, period, group, category, customColor?]
  var RAW_118 = [
    // 1주기
    [1, 'H', '수소', 1, 1, 1, 1, 'nonmetal', '#ff6b6b'],
    [2, 'He', '헬륨', 1, 18, 1, 18, 'noble', '#74c0fc'],
    // 2주기
    [3, 'Li', '리튬', 2, 1, 2, 1, 'alkali', '#e03131'],
    [4, 'Be', '베릴륨', 2, 2, 2, 2, 'alkaline', '#0ca678'],
    [5, 'B', '붕소', 2, 13, 2, 13, 'metalloid', '#3bc9db'],
    [6, 'C', '탄소', 2, 14, 2, 14, 'nonmetal', '#495057'],
    [7, 'N', '질소', 2, 15, 2, 15, 'nonmetal', '#339af0'],
    [8, 'O', '산소', 2, 16, 2, 16, 'nonmetal', '#22b8cf'],
    [9, 'F', '플루오린', 2, 17, 2, 17, 'halogen', '#82c91e'],
    [10, 'Ne', '네온', 2, 18, 2, 18, 'noble', '#ff66c4'],
    // 3주기
    [11, 'Na', '나트륨', 3, 1, 3, 1, 'alkali'],
    [12, 'Mg', '마그네슘', 3, 2, 3, 2, 'alkaline'],
    [13, 'Al', '알루미늄', 3, 13, 3, 13, 'post_transition'],
    [14, 'Si', '규소', 3, 14, 3, 14, 'metalloid'],
    [15, 'P', '인', 3, 15, 3, 15, 'nonmetal'],
    [16, 'S', '황', 3, 16, 3, 16, 'nonmetal'],
    [17, 'Cl', '염소', 3, 17, 3, 17, 'halogen'],
    [18, 'Ar', '아르곤', 3, 18, 3, 18, 'noble'],
    // 4주기
    [19, 'K', '칼륨', 4, 1, 4, 1, 'alkali'],
    [20, 'Ca', '칼슘', 4, 2, 4, 2, 'alkaline'],
    [21, 'Sc', '스칸듐', 4, 3, 4, 3, 'transition'],
    [22, 'Ti', '티타늄', 4, 4, 4, 4, 'transition', '#64748b'],
    [23, 'V', '바나듐', 4, 5, 4, 5, 'transition'],
    [24, 'Cr', '크로뮴', 4, 6, 4, 6, 'transition'],
    [25, 'Mn', '망가니즈', 4, 7, 4, 7, 'transition'],
    [26, 'Fe', '철', 4, 8, 4, 8, 'transition', '#c94b3c'],
    [27, 'Co', '코발트', 4, 9, 4, 9, 'transition'],
    [28, 'Ni', '니켈', 4, 10, 4, 10, 'transition'],
    [29, 'Cu', '구리', 4, 11, 4, 11, 'transition', '#d97706'],
    [30, 'Zn', '아연', 4, 12, 4, 12, 'transition', '#5c7cfa'],
    [31, 'Ga', '갈륨', 4, 13, 4, 13, 'post_transition'],
    [32, 'Ge', '저마늄', 4, 14, 4, 14, 'metalloid'],
    [33, 'As', '비소', 4, 15, 4, 15, 'metalloid'],
    [34, 'Se', '셀레늄', 4, 16, 4, 16, 'nonmetal'],
    [35, 'Br', '브로민', 4, 17, 4, 17, 'halogen'],
    [36, 'Kr', '크립톤', 4, 18, 4, 18, 'noble'],
    // 5주기
    [37, 'Rb', '루비듐', 5, 1, 5, 1, 'alkali'],
    [38, 'Sr', '스트론튬', 5, 2, 5, 2, 'alkaline'],
    [39, 'Y', '이트륨', 5, 3, 5, 3, 'transition'],
    [40, 'Zr', '지르코늄', 5, 4, 5, 4, 'transition'],
    [41, 'Nb', '나이오븀', 5, 5, 5, 5, 'transition'],
    [42, 'Mo', '몰리브데넘', 5, 6, 5, 6, 'transition'],
    [43, 'Tc', '테크네튬', 5, 7, 5, 7, 'transition'],
    [44, 'Ru', '루테늄', 5, 8, 5, 8, 'transition'],
    [45, 'Rh', '로듐', 5, 9, 5, 9, 'transition'],
    [46, 'Pd', '팔라듐', 5, 10, 5, 10, 'transition'],
    [47, 'Ag', '은', 5, 11, 5, 11, 'transition', '#cbd5e1'],
    [48, 'Cd', '카드뮴', 5, 12, 5, 12, 'transition'],
    [49, 'In', '인듐', 5, 13, 5, 13, 'post_transition'],
    [50, 'Sn', '주석', 5, 14, 5, 14, 'post_transition'],
    [51, 'Sb', '안티모니', 5, 15, 5, 15, 'metalloid'],
    [52, 'Te', '텔루륨', 5, 16, 5, 16, 'metalloid'],
    [53, 'I', '아이오딘', 5, 17, 5, 17, 'halogen'],
    [54, 'Xe', '제논', 5, 18, 5, 18, 'noble'],
    // 6주기
    [55, 'Cs', '세슘', 6, 1, 6, 1, 'alkali'],
    [56, 'Ba', '바륨', 6, 2, 6, 2, 'alkaline'],
    // 란타넘족 (row 8, col 4..18)
    [57, 'La', '란타넘', 8, 4, 6, 0, 'lanthanide'],
    [58, 'Ce', '세륨', 8, 5, 6, 0, 'lanthanide'],
    [59, 'Pr', '프라세오디뮴', 8, 6, 6, 0, 'lanthanide'],
    [60, 'Nd', '네오디뮴', 8, 7, 6, 0, 'lanthanide'],
    [61, 'Pm', '프로메튬', 8, 8, 6, 0, 'lanthanide'],
    [62, 'Sm', '사마륨', 8, 9, 6, 0, 'lanthanide'],
    [63, 'Eu', '유로퓸', 8, 10, 6, 0, 'lanthanide'],
    [64, 'Gd', '가돌리늄', 8, 11, 6, 0, 'lanthanide'],
    [65, 'Tb', '터븀', 8, 12, 6, 0, 'lanthanide'],
    [66, 'Dy', '디스프로슘', 8, 13, 6, 0, 'lanthanide'],
    [67, 'Ho', '홀뮴', 8, 14, 6, 0, 'lanthanide'],
    [68, 'Er', '어븀', 8, 15, 6, 0, 'lanthanide'],
    [69, 'Tm', '툴륨', 8, 16, 6, 0, 'lanthanide'],
    [70, 'Yb', '이터븀', 8, 17, 6, 0, 'lanthanide'],
    [71, 'Lu', '루테튬', 8, 18, 6, 0, 'lanthanide'],
    // 6주기 나머지
    [72, 'Hf', '하프늄', 6, 4, 6, 4, 'transition'],
    [73, 'Ta', '탄탈럼', 6, 5, 6, 5, 'transition'],
    [74, 'W', '텅스텐', 6, 6, 6, 6, 'transition'],
    [75, 'Re', '레늄', 6, 7, 6, 7, 'transition'],
    [76, 'Os', '오스뮴', 6, 8, 6, 8, 'transition'],
    [77, 'Ir', '이리듐', 6, 9, 6, 9, 'transition'],
    [78, 'Pt', '백금', 6, 10, 6, 10, 'transition'],
    [79, 'Au', '금', 6, 11, 6, 11, 'transition', '#f59f00'],
    [80, 'Hg', '수은', 6, 12, 6, 12, 'transition', '#60a5fa'],
    [81, 'Tl', '탈륨', 6, 13, 6, 13, 'post_transition'],
    [82, 'Pb', '납', 6, 14, 6, 14, 'post_transition'],
    [83, 'Bi', '비스무트', 6, 15, 6, 15, 'post_transition'],
    [84, 'Po', '폴로늄', 6, 16, 6, 16, 'post_transition'],
    [85, 'At', '아스타틴', 6, 17, 6, 17, 'halogen'],
    [86, 'Rn', '라돈', 6, 18, 6, 18, 'noble'],
    // 7주기
    [87, 'Fr', '프랑슘', 7, 1, 7, 1, 'alkali'],
    [88, 'Ra', '라듐', 7, 2, 7, 2, 'alkaline'],
    // 악티늄족 (row 9, col 4..18)
    [89, 'Ac', '악티늄', 9, 4, 7, 0, 'actinide'],
    [90, 'Th', '토륨', 9, 5, 7, 0, 'actinide'],
    [91, 'Pa', '프로트악티늄', 9, 6, 7, 0, 'actinide'],
    [92, 'U', '우라늄', 9, 7, 7, 0, 'actinide', '#84cc16'],
    [93, 'Np', '넵투늄', 9, 8, 7, 0, 'actinide'],
    [94, 'Pu', '플루토늄', 9, 9, 7, 0, 'actinide'],
    [95, 'Am', '아메리슘', 9, 10, 7, 0, 'actinide'],
    [96, 'Cm', '퀴륨', 9, 11, 7, 0, 'actinide'],
    [97, 'Bk', '버클륨', 9, 12, 7, 0, 'actinide'],
    [98, 'Cf', '캘리포늄', 9, 13, 7, 0, 'actinide'],
    [99, 'Es', '아인슈타이늄', 9, 14, 7, 0, 'actinide'],
    [100, 'Fm', '페르뮴', 9, 15, 7, 0, 'actinide'],
    [101, 'Md', '멘델레븀', 9, 16, 7, 0, 'actinide'],
    [102, 'No', '노벨륨', 9, 17, 7, 0, 'actinide'],
    [103, 'Lr', '로렌슘', 9, 18, 7, 0, 'actinide'],
    // 7주기 나머지
    [104, 'Rf', '러더퍼듐', 7, 4, 7, 4, 'transition'],
    [105, 'Db', '더브늄', 7, 5, 7, 5, 'transition'],
    [106, 'Sg', '시보귬', 7, 6, 7, 6, 'transition'],
    [107, 'Bh', '보륨', 7, 7, 7, 7, 'transition'],
    [108, 'Hs', '하슘', 7, 8, 7, 8, 'transition'],
    [109, 'Mt', '마이트너륨', 7, 9, 7, 9, 'transition'],
    [110, 'Ds', '다름슈타튬', 7, 10, 7, 10, 'transition'],
    [111, 'Rg', '뢴트게늄', 7, 11, 7, 11, 'transition'],
    [112, 'Cn', '코페르니슘', 7, 12, 7, 12, 'transition'],
    [113, 'Nh', '니호늄', 7, 13, 7, 13, 'post_transition'],
    [114, 'Fl', '플레로븀', 7, 14, 7, 14, 'post_transition'],
    [115, 'Mc', '모스코븀', 7, 15, 7, 15, 'post_transition'],
    [116, 'Lv', '리버모륨', 7, 16, 7, 16, 'post_transition'],
    [117, 'Ts', '테네신', 7, 17, 7, 17, 'halogen'],
    [118, 'Og', '오가네손', 7, 18, 7, 18, 'noble', '#a855f7']
  ];

  var KID_TIPS = {
    1: '우주에서 가장 많고 가장 가벼운 1번 원소예요!',
    2: '공기보다 가벼워서 풍선을 하늘로 둥실 띄워요!',
    3: '태블릿과 장난감 배터리에 쓰이는 가벼운 금속이에요!',
    4: '초록빛 보석 에메랄드 속에 숨어 있는 원소예요!',
    5: '뜨거운 열에도 끄떡없는 튼튼한 유리를 만들어요!',
    6: '연필심(흑연)과 다이아몬드가 둘 다 탄소예요!',
    7: '우리가 숨 쉬는 공기의 약 78%를 차지해요!',
    8: '우리가 숨 쉬고 불이 타는 데 꼭 필요한 원소예요!',
    9: '치약을 만들 때 넣어 충치를 지켜 줘요!',
    10: '밤거리를 반짝반짝 밝히는 네온사인 간판의 주인공!',
    11: '짭짤한 소금을 만드는 반짝 금속이에요!',
    12: '하얗고 눈부신 불꽃놀이 빛을 내요!',
    13: '가볍고 튼튼해서 비행기와 음료수 캔을 만들어요!',
    14: '아이패드와 컴퓨터 반도체의 핵심 재료예요!',
    15: '성냥개비 머리에서 불꽃을 켜는 원소예요!',
    16: '화산 온천에서 나는 노란 광물 원소예요!',
    17: '수영장 물을 깨끗하게 지켜 줘요!',
    18: '전구 속을 안전하게 채우는 고요한 기체예요!',
    19: '바나나 속에 듬뿍 들어 있어 근육을 도와요!',
    20: '우유와 치즈 속에 들어 있어 뼈를 튼튼하게 해요!',
    22: '우주선과 로켓을 만드는 초강력 가벼운 금속이에요!',
    26: '자석에 착 붙는 세상에서 가장 든든한 금속이에요!',
    29: '전기가 쌩쌩 잘 통하는 붉은 전깃줄 금속이에요!',
    30: '철이 녹슬지 않게 지켜 주는 반짝 방패 금속이에요!',
    47: '거울처럼 빛을 가장 잘 반사하는 반짝 은메달 원소예요!',
    79: '천 년이 지나도 녹슬지 않는 황금빛 보물 원소예요!',
    80: '금속인데도 상온에서 물처럼 찰랑찰랑 흐르는 신기한 원소예요!',
    92: '작은 알갱이 속에 어마어마한 핵에너지가 잠든 무거운 원소예요!',
    118: '주기율표 맨 끝 118번! 과학자들이 찾아낸 가장 무거운 미지의 원소예요!'
  };

  var ACT3_SET = { 22: true, 26: true, 29: true, 30: true };
  var LANDMARK_SET = { 47: true, 79: true, 80: true, 92: true, 118: true };

  var ELEMENTS = RAW_118.map(function (r) {
    var z = r[0];
    var act = 4;
    if (z <= 10) act = 1;
    else if (z <= 20) act = 2;
    else if (ACT3_SET[z]) act = 3;
    return {
      z: z,
      symbol: r[1],
      name: r[2],
      row: r[3],
      col: r[4],
      period: r[5],
      group: r[6],
      category: r[7],
      categoryLabel: CATEGORY_LABELS[r[7]] || r[7],
      color: r[8] || CATEGORY_COLORS[r[7]] || '#94a3b8',
      act: act,
      stageIndex: act === 1 ? (z - 1) : -1,
      landmark: Boolean(LANDMARK_SET[z]),
      kidTip: KID_TIPS[z] || (r[2] + ' 원소 · 아직 안개 속에 숨겨진 먼 원소 대륙의 친구예요!')
    };
  });

  var BY_Z = {};
  var BY_SYM = {};
  ELEMENTS.forEach(function (el) {
    BY_Z[el.z] = el;
    BY_SYM[el.symbol.toLowerCase()] = el;
  });

  AjunGame.DATA.ELEMENTS = ELEMENTS;

  AjunGame.Elements = {
    getAll: function () { return ELEMENTS; },
    getByZ: function (z) { return BY_Z[z] || null; },
    getBySymbol: function (sym) { return BY_SYM[String(sym || '').toLowerCase()] || null; },
    getAct1: function () { return ELEMENTS.filter(function (e) { return e.act === 1; }); },
    getRoadmap24: function () { return ELEMENTS.filter(function (e) { return e.act <= 3; }); },
    getLandmarks: function () { return ELEMENTS.filter(function (e) { return e.landmark; }); },
    getCategoryLabel: function (cat) { return CATEGORY_LABELS[cat] || cat || ''; }
  };
})();
