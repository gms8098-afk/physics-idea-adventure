/**
 * 베이스캠프 꾸미기 아이템 데이터 (총 8종)
 * 영구 게임 머니(💎)로 구매해 베이스캠프에 배치할 수 있습니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.CAMP_ITEMS = [
  {
    id: 'cozy_tent',
    name: '아늑한 별빛 텐트',
    cost: 150,
    xSlot: 110,
    assetPath: 'assets/camp/camp_cozy_tent.png',
    fallbackEmoji: '⛺',
    description: '캠프에 포근한 텐트를 세워요.'
  },
  {
    id: 'warm_campfire',
    name: '따뜻한 모닥불',
    cost: 200,
    xSlot: 215,
    assetPath: 'assets/camp/camp_warm_campfire.png',
    fallbackEmoji: '🔥',
    description: '밤에도 환하게 타오르는 모닥불이에요.'
  },
  {
    id: 'storybook_shelf',
    name: '동화책 책장',
    cost: 350,
    xSlot: 300,
    assetPath: 'assets/camp/camp_storybook_shelf.png',
    fallbackEmoji: '📚',
    description: '좋아하는 동화책을 가득 꽂아두는 책장이에요.'
  },
  {
    id: 'star_lamp',
    name: '반짝 가로등',
    cost: 450,
    xSlot: 455,
    assetPath: 'assets/camp/camp_star_lamp.png',
    fallbackEmoji: '🏮',
    description: '캠프 입구를 밝게 비춰주는 별빛 가로등이에요.'
  },
  {
    id: 'flower_garden',
    name: '무지개 화단',
    cost: 600,
    xSlot: 165,
    assetPath: 'assets/camp/camp_flower_garden.png',
    fallbackEmoji: '🌷',
    description: '형형색색 예쁜 꽃들이 가득 피어나요.'
  },
  {
    id: 'wooden_bench',
    name: '쉼터 나무 벤치',
    cost: 750,
    xSlot: 365,
    assetPath: 'assets/camp/camp_wooden_bench.png',
    fallbackEmoji: '🪑',
    description: '모험을 마치고 쉴 수 있는 나무 벤치예요.'
  },
  {
    id: 'trophy_flag',
    name: '용사의 깃발',
    cost: 1000,
    xSlot: 415,
    assetPath: 'assets/camp/camp_trophy_flag.png',
    fallbackEmoji: '🚩',
    description: '아준이 용사의 멋진 깃발을 높게 세워요!'
  },
  {
    id: 'mini_fountain',
    name: '별조각 분수대',
    cost: 1500,
    xSlot: 255,
    assetPath: 'assets/camp/camp_mini_fountain.png',
    fallbackEmoji: '⛲',
    description: '반짝이는 물이 솟아나는 캠프의 명물 분수대예요.'
  }
];
