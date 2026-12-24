/**
 * 낮/밤 전환 엔진 (2단계: 마을=밤 오로라 / 들판=낮 무지개 + 수동 밤 모험 토글)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.TimeOfDay = (function () {
  var inSafeZone = true;
  var nightLock = false;
  var nightBlend = 1.0; // 시작 위치가 베이스캠프이므로 밤(1.0)으로 시작

  function smoothstep(t) {
    var x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  function update(dt, playerCenterX, basecampEndX) {
    inSafeZone = playerCenterX <= basecampEndX;
    var target = (inSafeZone || nightLock) ? 1.0 : 0.0;
    var speed = (window.GAME_CONFIG && window.GAME_CONFIG.DAY_NIGHT && window.GAME_CONFIG.DAY_NIGHT.transitionSpeed) || 1.15;

    if (nightBlend < target) {
      nightBlend = Math.min(target, nightBlend + dt * speed);
    } else if (nightBlend > target) {
      nightBlend = Math.max(target, nightBlend - dt * speed);
    }
  }

  function toggleNightLock() {
    nightLock = !nightLock;
    return nightLock;
  }

  function getNightFactor() {
    return smoothstep(nightBlend);
  }

  function getPhaseLabel() {
    if (inSafeZone) return 'basecamp_night';
    if (nightLock) return 'meadow_night';
    return 'meadow_day';
  }

  function snap(isNight) {
    inSafeZone = Boolean(isNight);
    nightBlend = isNight ? 1.0 : 0.0;
  }

  return {
    update: update,
    snap: snap,
    toggleNightLock: toggleNightLock,
    isNightLock: function () { return nightLock; },
    isInSafeZone: function () { return inSafeZone; },
    isNight: function () { return nightBlend >= 0.5; },
    getNightFactor: getNightFactor,
    getRawBlend: function () { return nightBlend; },
    getPhaseLabel: getPhaseLabel
  };
})();
