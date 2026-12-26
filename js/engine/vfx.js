/**
 * 코믹 VFX · 슬로모 · 화면 전환 엔진 (AjunGame.Vfx)
 * - 만화풍 뾰족한 타격 임팩트(bursts), 확산 링(rings), 화면 플래시, 방사형 집중선(speedlines)
 * - 완벽 회피·패리·보스 그로기용 슬로모션 타임스케일
 * - 방/스테이지 이동 시 부드러운 만화 아이리스(원형 커튼) 전환
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Vfx = (function () {
  var bursts = [];
  var rings = [];
  var flash = null;
  var speedlines = null;
  var slowMo = { scale: 1, timer: 0 };
  var transition = {
    phase: 'none', // 'none' | 'in' | 'out'
    progress: 0,
    duration: 0.42,
    onMidpoint: null
  };

  function spawnBurst(x, y, color, radius, spikes) {
    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.spawnImpact) {
      var colLow = String(color || '').toLowerCase();
      var kind = 'hit_spark';
      if (colLow.indexOf('f783ac') >= 0 || colLow.indexOf('ff66c4') >= 0 || colLow.indexOf('f06595') >= 0) {
        kind = 'parry_flash';
      } else if ((radius || 34) >= 44) {
        kind = 'reaction_boom';
      } else if ((radius || 34) >= 32) {
        kind = 'crit_burst';
      }
      AjunGame.VfxAtlas.spawnImpact(kind, x, y, { size: Math.max(66, (radius || 34) * 2.55) });
    }
    bursts.push({
      x: x,
      y: y,
      color: color || '#ffe066',
      radius: radius || 34,
      spikes: spikes || 8,
      rot: Math.random() * Math.PI * 2,
      life: 0.22,
      maxLife: 0.22
    });
  }

  function spawnRing(x, y, maxR, color, width) {
    rings.push({
      x: x,
      y: y,
      radius: 10,
      maxR: maxR || 90,
      color: color || '#fff3bf',
      width: width || 5,
      life: 0.28,
      maxLife: 0.28
    });
  }

  function triggerFlash(color, alpha, duration) {
    var baseAlpha = alpha == null ? 0.25 : alpha;
    if (AjunGame.Comfort && AjunGame.Comfort.get && AjunGame.Comfort.get().reduceFlash) {
      baseAlpha *= 0.3;
    }
    flash = {
      color: color || '#fffdf6',
      alpha: baseAlpha,
      timer: duration || 0.16,
      duration: Math.max(0.01, duration || 0.16)
    };
  }

  function triggerSpeedlines(color, duration) {
    speedlines = {
      color: color || '#ffe066',
      timer: duration || 0.24,
      duration: Math.max(0.01, duration || 0.24),
      seed: Math.random() * 100
    };
  }

  function triggerSlowMo(scale, duration) {
    var s = Math.max(0.15, Math.min(1, scale || 0.4));
    if (slowMo.timer > 0) {
      slowMo.scale = Math.min(slowMo.scale, s);
      slowMo.timer = Math.max(slowMo.timer, duration || 0.2);
    } else {
      slowMo.scale = s;
      slowMo.timer = duration || 0.2;
    }
  }

  function startTransition(onMidpoint, duration) {
    var dur = Math.max(0.16, duration || 0.42);
    transition.phase = 'in';
    transition.progress = 0;
    transition.duration = dur;
    transition.onMidpoint = typeof onMidpoint === 'function' ? onMidpoint : null;
  }

  function getTimeScale() {
    return slowMo.timer > 0 ? slowMo.scale : 1;
  }

  function isTransitioning() {
    return transition.phase !== 'none';
  }

  function update(dt) {
    if (slowMo.timer > 0) {
      slowMo.timer = Math.max(0, slowMo.timer - dt);
      if (slowMo.timer === 0) slowMo.scale = 1;
    }

    bursts = bursts.filter(function (b) {
      b.life -= dt;
      return b.life > 0;
    });

    rings = rings.filter(function (r) {
      r.life -= dt;
      var prog = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 10 + (r.maxR - 10) * (1 - Math.pow(1 - prog, 2.2));
      return r.life > 0;
    });

    if (flash) {
      flash.timer -= dt;
      if (flash.timer <= 0) flash = null;
    }

    if (speedlines) {
      speedlines.timer -= dt;
      if (speedlines.timer <= 0) speedlines = null;
    }

    if (transition.phase !== 'none') {
      var half = transition.duration * 0.5;
      transition.progress += dt / Math.max(0.05, half);
      if (transition.phase === 'in' && transition.progress >= 1) {
        transition.progress = 0;
        transition.phase = 'out';
        var cb = transition.onMidpoint;
        transition.onMidpoint = null;
        if (cb) cb();
      } else if (transition.phase === 'out' && transition.progress >= 1) {
        transition.phase = 'none';
        transition.progress = 0;
      }
    }
  }

  function renderWorld(ctx) {
    // 1. 확산 링
    rings.forEach(function (r) {
      var lr = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = lr * 0.92;
      ctx.strokeStyle = '#2a201b';
      ctx.lineWidth = r.width * lr + 3.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1.5, r.width * lr);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 2. 만화식 타격 스타버스트 (핸드페인팅 VfxAtlas 로드 시 벡터 가시 생략)
    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.hasPaintedImpacts && AjunGame.VfxAtlas.hasPaintedImpacts()) {
      return;
    }
    bursts.forEach(function (b) {
      var prog = 1 - Math.max(0, b.life / b.maxLife);
      var alpha = Math.max(0, 1 - Math.pow(prog, 1.4));
      var outerR = b.radius * (0.65 + prog * 0.55);
      var innerR = outerR * 0.42;
      var total = b.spikes * 2;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot + prog * 0.28);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (var i = 0; i < total; i++) {
        var r = i % 2 === 0 ? outerR : innerR;
        var a = (i / total) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#2a201b';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.fill();
      ctx.stroke();

      // 밝은 흰색 코어
      ctx.beginPath();
      for (var j = 0; j < total; j++) {
        var cr = (j % 2 === 0 ? outerR : innerR) * 0.48;
        var ca = (j / total) * Math.PI * 2;
        if (j === 0) ctx.moveTo(Math.cos(ca) * cr, Math.sin(ca) * cr);
        else ctx.lineTo(Math.cos(ca) * cr, Math.sin(ca) * cr);
      }
      ctx.closePath();
      ctx.fillStyle = '#fffdf6';
      ctx.fill();
      ctx.restore();
    });
  }

  function renderOverlay(ctx, vw, vh) {
    // 1. 방사형 만화 집중선
    if (speedlines) {
      var sr = Math.max(0, speedlines.timer / speedlines.duration);
      var cx = vw * 0.5;
      var cy = vh * 0.5;
      var maxDist = Math.hypot(cx, cy) + 40;
      ctx.save();
      ctx.globalAlpha = sr * 0.65;
      ctx.fillStyle = speedlines.color;
      ctx.strokeStyle = '#2a201b';
      ctx.lineWidth = 1.2;
      var lineCount = 26;
      for (var i = 0; i < lineCount; i++) {
        var ang = (i / lineCount) * Math.PI * 2 + Math.sin(speedlines.seed + i * 3.1) * 0.06;
        var innerDist = maxDist * (0.58 + (i % 3) * 0.07);
        var spread = 0.018 + (i % 2) * 0.014;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * innerDist, cy + Math.sin(ang) * innerDist);
        ctx.lineTo(cx + Math.cos(ang - spread) * maxDist, cy + Math.sin(ang - spread) * maxDist);
        ctx.lineTo(cx + Math.cos(ang + spread) * maxDist, cy + Math.sin(ang + spread) * maxDist);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. 화면 플래시
    if (flash) {
      var fr = Math.max(0, flash.timer / flash.duration);
      ctx.save();
      ctx.globalAlpha = flash.alpha * fr;
      ctx.fillStyle = flash.color;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // 3. 만화 아이리스(원형 커튼) 방 전환
    if (transition.phase !== 'none') {
      var p = Math.max(0, Math.min(1, transition.progress));
      var closedFrac = transition.phase === 'in' ? (p * p) : Math.pow(1 - p, 2);
      var maxR = Math.hypot(vw * 0.5, vh * 0.5) + 40;
      var holeR = Math.max(0, maxR * (1 - closedFrac));

      ctx.save();
      ctx.fillStyle = '#2a201b';
      ctx.beginPath();
      ctx.rect(0, 0, vw, vh);
      if (holeR > 2) {
        ctx.arc(vw * 0.5, vh * 0.5, holeR, 0, Math.PI * 2, true);
      }
      ctx.fill();
      if (holeR > 8 && holeR < maxR - 10) {
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(vw * 0.5, vh * 0.5, holeR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function clear() {
    bursts = [];
    rings = [];
    flash = null;
    speedlines = null;
    slowMo = { scale: 1, timer: 0 };
  }

  return {
    spawnBurst: spawnBurst,
    spawnRing: spawnRing,
    triggerFlash: triggerFlash,
    triggerSpeedlines: triggerSpeedlines,
    triggerSlowMo: triggerSlowMo,
    startTransition: startTransition,
    getTimeScale: getTimeScale,
    isTransitioning: isTransitioning,
    update: update,
    renderWorld: renderWorld,
    renderOverlay: renderOverlay,
    clear: clear
  };
})();
