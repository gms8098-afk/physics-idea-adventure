/**
 * 1단계 월드 데이터: 베이스캠프 예정지 + 동화책 들판 + 발판 + 연습 허수아비 3개
 * (몬스터 스폰·전투·낮밤 전환은 2~3단계에서 추가됩니다)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Stage1World = (function () {
  var cfg = window.GAME_CONFIG.WORLD;
  var groundY = cfg.groundY;

  // 단단한 땅 및 언덕 블록
  var solids = [
    { x: 0, y: groundY, w: cfg.width, h: cfg.height - groundY + 120, kind: 'ground' },
    // 중간 낮은 언덕 계단
    { x: 1120, y: groundY - 64, w: 220, h: 64, kind: 'hill' },
    { x: 2150, y: groundY - 76, w: 260, h: 76, kind: 'hill' }
  ];

  // 위로 통과해서 올라갈 수 있는 마리오풍 점프 발판
  var platforms = [
    { x: 640, y: groundY - 125, w: 170, h: 26, style: 'wood' },
    { x: 890, y: groundY - 215, w: 165, h: 26, style: 'moss' },
    { x: 1185, y: groundY - 200, w: 155, h: 26, style: 'wood' },
    { x: 1410, y: groundY - 120, w: 185, h: 26, style: 'wood' },
    { x: 1680, y: groundY - 220, w: 190, h: 26, style: 'moss' },
    { x: 1940, y: groundY - 150, w: 145, h: 26, style: 'wood' },
    { x: 2190, y: groundY - 235, w: 175, h: 26, style: 'moss' },
    { x: 2450, y: groundY - 145, w: 165, h: 26, style: 'wood' },
    { x: 2690, y: groundY - 245, w: 165, h: 26, style: 'wood' },
    { x: 2920, y: groundY - 335, w: 190, h: 26, style: 'moss' },
    { x: 2950, y: groundY - 145, w: 160, h: 26, style: 'wood' },
    { x: 3200, y: groundY - 225, w: 260, h: 26, style: 'moss' }
  ];

  // 공격 감각을 테스트할 수 있는 연습용 허수아비 (비적대적)
  var dummies = [
    { id: 'dummy_1', x: 860, y: groundY - 88, w: 48, h: 88, tilt: 0, tiltVel: 0, hitFlash: 0, hitCount: 0, label: '연습 허수아비' },
    { id: 'dummy_2', x: 1620, y: groundY - 88, w: 48, h: 88, tilt: 0, tiltVel: 0, hitFlash: 0, hitCount: 0, label: '연습 허수아비' },
    { id: 'dummy_3', x: 2510, y: groundY - 88, w: 48, h: 88, tilt: 0, tiltVel: 0, hitFlash: 0, hitCount: 0, label: '연습 허수아비' }
  ];

  // 거리 표지판
  var signs = [
    { x: 635, y: groundY, text: '🏕️ 베이스캠프' },
    { x: 1200, y: groundY - 64, text: '100m' },
    { x: 2260, y: groundY - 76, text: '200m' },
    { x: 3330, y: groundY - 225, text: '🚩 모험 끝자락!' }
  ];

  // 배경 꽃/풀/바위 장식
  var decorations = [];
  var colors = ['#ff6b6b', '#ffd43b', '#74c0fc', '#ffa94d', '#f783ac'];
  for (var dx = 90; dx < cfg.width - 80; dx += 95) {
    var seed = Math.sin(dx * 12.9898) * 43758.5453;
    var frac = seed - Math.floor(seed);
    var decoY = groundY;
    if (dx > 1130 && dx < 1330) decoY = groundY - 64;
    if (dx > 2160 && dx < 2400) decoY = groundY - 76;
    decorations.push({
      x: dx + frac * 35,
      y: decoY,
      type: frac > 0.7 ? 'bush' : frac > 0.3 ? 'flower' : 'stone',
      color: colors[Math.floor(frac * colors.length) % colors.length],
      scale: 0.8 + frac * 0.45
    });
  }

  function update(dt) {
    dummies.forEach(function (d) {
      // 스프링 진동으로 흔들렸다 복귀
      var springK = 110;
      var damping = 8.5;
      var accel = -springK * d.tilt - damping * d.tiltVel;
      d.tiltVel += accel * dt;
      d.tilt += d.tiltVel * dt;
      if (Math.abs(d.tilt) < 0.002 && Math.abs(d.tiltVel) < 0.01) {
        d.tilt = 0;
        d.tiltVel = 0;
      }
      if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
    });
  }

  function hitDummy(dummy, dir) {
    dummy.tiltVel += dir * 9.5;
    dummy.hitFlash = 0.16;
    dummy.hitCount += 1;
  }

  function isInSafeZone(centerX) {
    return centerX <= cfg.basecampEndX;
  }

  return {
    width: cfg.width,
    height: cfg.height,
    groundY: groundY,
    basecampEndX: cfg.basecampEndX,
    solids: solids,
    platforms: platforms,
    dummies: dummies,
    signs: signs,
    decorations: decorations,
    update: update,
    hitDummy: hitDummy,
    isInSafeZone: isInSafeZone
  };
})();
