/**
 * 《물리 이데아 모험: 원소의 계곡》 스팀형 업적 16종 데이터
 * - 모든 아이콘은 AjunGame.Icons 커스텀 SVG 키만 사용 (RAW OS 이모지 0개)
 * - 각 업적은 슬롯당 1회만 달성되며 별조각/영구 머니 보상을 자동 지급합니다.
 */
window.AjunGame = window.AjunGame || {};
AjunGame.DATA = AjunGame.DATA || {};

AjunGame.DATA.ACHIEVEMENTS = [
  { id: 'first_adventure', name: '첫 발걸음', category: '탐험', icon: 'compass', desc: '원소의 계곡으로 첫 탐험을 출발하세요.', rewardStars: 3, rewardGold: 0 },
  { id: 'pogo_acrobat', name: '하늘의 곡예사', category: '전투', icon: 'sparkles', desc: '땅에 닿지 않고 공중 포고를 3연속 성공하세요.', rewardStars: 5, rewardGold: 0 },
  { id: 'parry_master', name: '핑크 패리 장인', category: '전투', icon: 'shield', desc: '핑크 공격을 누적 5회 패리해 튕겨내세요.', rewardStars: 6, rewardGold: 0 },
  { id: 'dodge_dancer', name: '시간의 무희', category: '전투', icon: 'moon', desc: '위험 공격을 누적 5회 완벽 회피하세요.', rewardStars: 6, rewardGold: 0 },
  { id: 'combo_20', name: '콤보 마스터', category: '전투', icon: 'bolt', desc: '끊기지 않고 20연타 콤보를 달성하세요.', rewardStars: 0, rewardGold: 150 },
  { id: 'duo_synergy', name: '과학의 융합', category: '탐험', icon: 'flask', desc: '전설 등급 듀오 과학자 축복을 선택하세요.', rewardStars: 8, rewardGold: 0 },
  { id: 'night_hunter', name: '밤의 탐험가', category: '탐험', icon: 'star', desc: '밤 시간에 몬스터를 누적 10마리 물리치세요.', rewardStars: 0, rewardGold: 150 },
  { id: 'weapon_smith', name: '견습 대장장이', category: '수집', icon: 'sword', desc: '한 탐험에서 무기 3종 이상을 보유하세요.', rewardStars: 5, rewardGold: 0 },
  { id: 'cozy_camp', name: '아늑한 아지트', category: '수집', icon: 'heart', desc: '베이스캠프 꾸미기 장식 4개 이상을 배치하세요.', rewardStars: 0, rewardGold: 200 },
  { id: 'idea_collector', name: '이데아 수집가', category: '수집', icon: 'gem', desc: '물리 이데아 캐릭터 5종을 해금하세요.', rewardStars: 10, rewardGold: 0 },
  { id: 'idea_all', name: '물리 이데아 박사', category: '수집', icon: 'trophy', desc: '물리 이데아 캐릭터 10종 전원을 해금하세요.', rewardStars: 20, rewardGold: 0 },
  { id: 'boss_hydrogen', name: '수소킹 격파', category: '정복', icon: 'flame', desc: '1번 수소 보스 불꽃 거품 수소킹을 쓰러뜨리세요.', rewardStars: 0, rewardGold: 120 },
  { id: 'boss_half', name: '원소 탐험가', category: '정복', icon: 'compass', desc: '원소 보스 5종 이상을 격파하세요.', rewardStars: 12, rewardGold: 0 },
  { id: 'periodic_conqueror', name: '주기율표 정복자', category: '정복', icon: 'trophy', desc: '10번 네온까지 모든 원소 스테이지를 완주하세요.', rewardStars: 0, rewardGold: 500 },
  { id: 'boss_nohit', name: '무결점 과학자', category: '정복', icon: 'star', desc: '피해를 전혀 입지 않고 원소 보스를 격파하세요.', rewardStars: 15, rewardGold: 0 },
  { id: 'death_defier', name: '불굴의 의지', category: '전투', icon: 'flame', desc: '죽음 거부 부활 후 방이나 보스를 클리어하세요.', rewardStars: 8, rewardGold: 0 }
];
