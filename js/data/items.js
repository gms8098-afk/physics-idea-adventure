/**
 * 아이템 / 재료 / 재화 데이터 (총 12종)
 * persistence: 'run' (임시 - 사망 시 초기화) | 'permanent' (영구 - 사망 시 100% 보존)
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.ITEMS = [
  // 임시 재료 (Run Materials)
  {
    id: 'slime_gel',
    name: '슬라임 젤리',
    category: 'material',
    persistence: 'run',
    color: '#51cf66',
    assetPath: 'assets/items/item_slime_gel.png',
    fallbackEmoji: '🟢',
    description: '말랑말랑한 숲 슬라임 젤리. 무기 제작에 쓰여요.'
  },
  {
    id: 'boar_tusk',
    name: '도토리 어금니',
    category: 'material',
    persistence: 'run',
    color: '#a66d3f',
    assetPath: 'assets/items/item_boar_tusk.png',
    fallbackEmoji: '🌰',
    description: '단단한 멧돼지의 어금니. 튼튼한 창을 만들 수 있어요.'
  },
  {
    id: 'frog_spring',
    name: '개구리 스프링',
    category: 'material',
    persistence: 'run',
    color: '#69db7c',
    assetPath: 'assets/items/item_frog_spring.png',
    fallbackEmoji: '🌀',
    description: '통통 튀는 신기한 탄력 재료예요.'
  },
  {
    id: 'fox_leaf',
    name: '바람 나뭇잎',
    category: 'material',
    persistence: 'run',
    color: '#37b24d',
    assetPath: 'assets/items/item_fox_leaf.png',
    fallbackEmoji: '🍃',
    description: '바람을 가르는 가볍고 날카로운 나뭇잎이에요.'
  },
  {
    id: 'sharp_quill',
    name: '뾰족 가시',
    category: 'material',
    persistence: 'run',
    color: '#868e96',
    assetPath: 'assets/items/item_sharp_quill.png',
    fallbackEmoji: '📌',
    description: '고슴도치에게서 얻은 단단한 가시예요.'
  },
  {
    id: 'moon_feather',
    name: '달빛 깃털',
    category: 'material',
    persistence: 'run',
    color: '#74c0fc',
    assetPath: 'assets/items/item_moon_feather.png',
    fallbackEmoji: '🪶',
    description: '밤하늘 부엉이가 떨어뜨린 은빛 깃털이에요.'
  },
  {
    id: 'shadow_fang',
    name: '그림자 송곳니',
    category: 'material',
    persistence: 'run',
    color: '#495057',
    assetPath: 'assets/items/item_shadow_fang.png',
    fallbackEmoji: '🦷',
    description: '밤의 늑대가 지닌 날카로운 송곳니예요.'
  },
  {
    id: 'hand_charm',
    name: '마법의 손바닥 부적',
    category: 'material',
    persistence: 'run',
    color: '#ffa94d',
    assetPath: 'assets/items/item_hand_charm.png',
    fallbackEmoji: '✋',
    description: '하이파이브처럼 행운을 불러오는 신비한 손 모양 아이템이에요!'
  },
  {
    id: 'crystal_chunk',
    name: '빛나는 수정 조각',
    category: 'material',
    persistence: 'run',
    color: '#3bc9db',
    assetPath: 'assets/items/item_crystal_chunk.png',
    fallbackEmoji: '🔷',
    description: '밤에만 나타나는 강한 몬스터의 귀한 수정 조각이에요.'
  },
  {
    id: 'berry_potion',
    name: '달콤 열매 물약',
    category: 'consumable',
    persistence: 'run',
    color: '#ff6b6b',
    assetPath: 'assets/items/item_berry_potion.png',
    fallbackEmoji: '🍓',
    healAmount: 35,
    description: '마시면 체력을 35만큼 빠르게 회복해요.'
  },

  // 영구 재화 (Permanent Currencies)
  {
    id: 'star_shard',
    name: '별조각',
    category: 'currency',
    persistence: 'permanent',
    color: '#38bdf8',
    assetPath: 'assets/items/item_star_shard.png',
    fallbackEmoji: '⭐',
    description: '쓰러져도 사라지지 않는 별의 힘! 영구 강화 거울에 사용해요.'
  },
  {
    id: 'perm_gold',
    name: '영구 게임 머니',
    category: 'currency',
    persistence: 'permanent',
    color: '#10b981',
    assetPath: 'assets/items/item_perm_gold.png',
    fallbackEmoji: '💎',
    description: '쓰러져도 100% 지켜지는 보석 머니! 캐릭터 해금과 캠프 꾸미기에 사용해요.'
  }
];
