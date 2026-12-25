/**
 * 낮/밤 자동 순환 엔진 — 낮 3분(180초) ↔ 밤 2분(120초) 반복 + 수동 즉시 전환
 */
window.AjunGame = window.AjunGame || {};

AjunGame.TimeOfDay = (function () {
  var cycleTime = 0;      // 0..daySec = 낮, daySec..totalSec = 밤
  var nightBlend = 0.0;   // 0.0 = 낮, 1.0 = 밤
  var pendingEvent = null; // 'to_night' | 'to_day' | null

  function getDurations() {
    var cfg = (window.GAME_CONFIG && window.GAME_CONFIG.DAY_NIGHT) || {};
    var daySec = Math.max(10, Number(cfg.dayDurationSec) || 180);
    var nightSec = Math.max(10, Number(cfg.nightDurationSec) || 120);
    return {
      daySec: daySec,
      nightSec: nightSec,
      totalSec: daySec + nightSec,
      transitionSpeed: Number(cfg.transitionSpeed) || 0.55
    };
  }

  function smoothstep(t) {
    var x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  function isNight() {
    return cycleTime >= getDurations().daySec;
  }

  function update(dt) {
    var d = getDurations();
    var prevNight = cycleTime >= d.daySec;
    if (dt > 0) {
      cycleTime = (cycleTime + dt) % d.totalSec;
    }
    var curNight = cycleTime >= d.daySec;
    if (prevNight !== curNight) {
      pendingEvent = curNight ? 'to_night' : 'to_day';
    }

    var target = curNight ? 1.0 : 0.0;
    if (nightBlend < target) {
      nightBlend = Math.min(target, nightBlend + dt * d.transitionSpeed);
    } else if (nightBlend > target) {
      nightBlend = Math.max(target, nightBlend - dt * d.transitionSpeed);
    }
  }

  function togglePhase() {
    var d = getDurations();
    if (isNight()) {
      cycleTime = 0;
      pendingEvent = 'to_day';
    } else {
      cycleTime = d.daySec;
      pendingEvent = 'to_night';
    }
    return isNight();
  }

  function snap(toNight) {
    var d = getDurations();
    cycleTime = toNight ? d.daySec : 0;
    nightBlend = toNight ? 1.0 : 0.0;
    pendingEvent = null;
  }

  function getRemainingSec() {
    var d = getDurations();
    if (cycleTime < d.daySec) {
      return Math.max(0, Math.ceil(d.daySec - cycleTime));
    }
    return Math.max(0, Math.ceil(d.totalSec - cycleTime));
  }

  function formatRemaining() {
    var rem = getRemainingSec();
    var mm = Math.floor(rem / 60);
    var ss = rem % 60;
    return mm + ':' + (ss < 10 ? '0' : '') + ss;
  }

  function consumeTransitionEvent() {
    var ev = pendingEvent;
    pendingEvent = null;
    return ev;
  }

  function getNightFactor() {
    return smoothstep(nightBlend);
  }

  function getPhaseLabel() {
    return isNight() ? 'meadow_night' : 'meadow_day';
  }

  return {
    update: update,
    snap: snap,
    togglePhase: togglePhase,
    toggleNightLock: togglePhase,
    isNightLock: isNight,
    isInSafeZone: function () { return false; },
    isNight: isNight,
    getNightFactor: getNightFactor,
    getRawBlend: function () { return nightBlend; },
    getRemainingSec: getRemainingSec,
    formatRemaining: formatRemaining,
    consumeTransitionEvent: consumeTransitionEvent,
    getCycleTime: function () { return cycleTime; },
    setCycleTime: function (sec) {
      var d = getDurations();
      cycleTime = ((Number(sec) || 0) % d.totalSec + d.totalSec) % d.totalSec;
      nightBlend = cycleTime >= d.daySec ? 1.0 : 0.0;
      pendingEvent = null;
    },
    getPhaseLabel: getPhaseLabel
  };
})();
