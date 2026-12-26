/**
 * Style 안 A (하데스 × 북코믹 하이브리드) 핸드페인팅 2D FX 플립북 렌더러 (AjunGame.VfxAtlas)
 * - Pass 1: 굵은 #2a201b 잉크와 셀·수채 붓터치의 4프레임 핸드페인팅 플립북
 * - Pass 2: globalCompositeOperation = 'lighter' 중심부 가산 발광(Additive Bloom) 코어
 * - Pass 3: 바닥 표면에 남는 임시 그을음/탄자국/균열/바람 데칼(groundDecals, 최대 24개, 3.5초 페이드)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.VfxAtlas = (function () {
  var SLASH_SHEETS = {
    kini: 'assets/vfx/vfx_slash_01_kini.png',
    gramong: 'assets/vfx/vfx_slash_02_gramong.png',
    lug: 'assets/vfx/vfx_slash_03_lug.png',
    tor: 'assets/vfx/vfx_slash_04_tor.png',
    hani: 'assets/vfx/vfx_slash_05_hani.png',
    atomy: 'assets/vfx/vfx_slash_06_atomy.png',
    heatraptor: 'assets/vfx/vfx_slash_07_heatraptor.png'
  };
  var IMPACTS_PATH = 'assets/vfx/vfx_impacts_hit.png';
  var PROJ_PATH = 'assets/vfx/vfx_projectiles_atlas.png';

  var IMPACT_CELLS = {
    hit_spark: 0,
    crit_burst: 1,
    parry_flash: 2,
    step_dust: 3,
    land_dust: 4,
    dash_smoke: 5,
    stagger_stars: 6,
    reaction_boom: 7
  };

  var PROJ_CELLS = {
    wind_cyclone: 0,
    twin_wave: 0,
    gravity_well: 1,
    gravity_apple: 1,
    prism_lance: 2,
    crescent: 2,
    thunder_ball: 3,
    sound_wave: 4,
    flame_burst: 5,
    magnet_pulse: 6,
    energy_orb: 7,
    spell: 7,
    atom_cluster: 1,
    chrono_dial: 7,
    boomerang: 0,
    orbital_meteor: 5,
    parry_reflect: 7
  };

  var MAX_DECALS = 24;
  var MAX_IMPACTS = 32;
  var impacts = [];
  var groundDecals = [];

  function getLoaded(path) {
    if (!path || !AjunGame.Assets || !AjunGame.Assets.getLoadedImage) return null;
    return AjunGame.Assets.getLoadedImage(path);
  }

  function isReduceFlash() {
    return Boolean(AjunGame.Comfort && AjunGame.Comfort.get && AjunGame.Comfort.get().reduceFlash);
  }

  function preloadAll(loadFn) {
    if (typeof loadFn !== 'function') return;
    Object.keys(SLASH_SHEETS).forEach(function (k) { loadFn(SLASH_SHEETS[k]); });
    loadFn(IMPACTS_PATH);
    loadFn(PROJ_PATH);
  }

  function hasPaintedSlash(charId) {
    var p = SLASH_SHEETS[charId];
    return Boolean(p && getLoaded(p));
  }

  function hasPaintedImpacts() {
    return Boolean(getLoaded(IMPACTS_PATH));
  }

  function drawAtlasCell(ctx, img, cols, rows, idx, dx, dy, dw, dh) {
    var fw = (img.naturalWidth || (cols * 256)) / cols;
    var fh = (img.naturalHeight || (rows * 256)) / rows;
    var c = idx % cols;
    var r = Math.floor(idx / cols);
    ctx.drawImage(img, c * fw, r * fh, fw, fh, dx, dy, dw, dh);
  }

  /**
   * 3-Pass 근접 공격 플립북 렌더러 (true 반환 시 기존 벡터 드로잉 생략)
   */
  function drawPaintedSlash(ctx, sv, prog, radius) {
    if (!sv) return false;
    var path = SLASH_SHEETS[sv.charId];
    var img = getLoaded(path);
    if (!img) return false;

    var p = Math.max(0, Math.min(0.999, prog || 0));
    var frameIdx = Math.min(3, Math.floor(p * 4));
    var isFin = sv.combo === 2;
    var isCharge = Boolean(sv.isCharge);
    var size = Math.max(118, radius * (isCharge ? 2.55 : (isFin ? 2.35 : 2.02)));
    var baseAlpha = frameIdx === 3 ? Math.max(0.15, (1 - p) * 2.8) : 0.96;

    ctx.save();
    // 콤보 1타(올려 베기 반전), 2타(피니셔 확대) 변주
    if (sv.combo === 1) ctx.scale(1, -1);
    if (isFin) ctx.scale(1.12, 1.08);
    if (isCharge) ctx.scale(1.18, 1.18);

    // Pass 1: 진한 만화 잉크와 붓터치의 기본 페인팅 플립북
    ctx.globalAlpha = baseAlpha;
    var dx = -size * 0.24;
    var dy = -size * 0.5;
    drawAtlasCell(ctx, img, 4, 1, frameIdx, dx, dy, size, size);

    // Pass 2: 가산 발광(Additive Bloom) 중심 하이라이트 코어
    var bloomA = (isReduceFlash() ? 0.14 : 0.36) * (1 - p * 0.55);
    if (bloomA > 0.02 && frameIdx <= 2) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = bloomA;
      var bs = size * 1.06;
      drawAtlasCell(ctx, img, 4, 1, frameIdx, dx - (bs - size) * 0.45, dy - (bs - size) * 0.5, bs, bs);
    }

    ctx.restore();
    return true;
  }

  /**
   * 공용 4×2 핸드페인팅 투사체 렌더러
   */
  function drawPaintedProjectile(ctx, pr, time) {
    if (!pr) return false;
    var img = getLoaded(PROJ_PATH);
    if (!img) return false;
    var cellIdx = Object.prototype.hasOwnProperty.call(PROJ_CELLS, pr.kind) ? PROJ_CELLS[pr.kind] : 7;
    var sz = Math.max(46, (pr.radius || 18) * 3.1);

    ctx.save();
    ctx.translate(pr.x, pr.y);
    var ang = 0;
    if (pr.kind === 'prism_lance' || pr.kind === 'flame_burst' || pr.kind === 'orbital_meteor') {
      ang = Math.atan2(pr.vy || 0, pr.vx || pr.facing || 1);
      ctx.rotate(ang);
    } else if (pr.facing < 0) {
      ctx.scale(-1, 1);
    }
    if (pr.kind === 'thunder_ball' || pr.kind === 'energy_orb' || pr.kind === 'gravity_well') {
      ctx.rotate((time || 0) * (pr.kind === 'gravity_well' ? 3.2 : 5.5));
    }

    // Pass 1: 기본 핸드페인팅 투사체
    drawAtlasCell(ctx, img, 4, 2, cellIdx, -sz * 0.5, -sz * 0.5, sz, sz);

    // Pass 2: 가산 발광 코어
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = isReduceFlash() ? 0.14 : 0.34;
    var bs = sz * 1.12;
    drawAtlasCell(ctx, img, 4, 2, cellIdx, -bs * 0.5, -bs * 0.5, bs, bs);
    ctx.restore();
    return true;
  }

  function spawnImpact(kind, x, y, opts) {
    opts = opts || {};
    var cell = Object.prototype.hasOwnProperty.call(IMPACT_CELLS, kind) ? IMPACT_CELLS[kind] : 0;
    var isDust = kind === 'step_dust' || kind === 'land_dust' || kind === 'dash_smoke';
    var dur = opts.duration || (isDust ? 0.32 : (kind === 'reaction_boom' ? 0.38 : 0.24));
    impacts.push({
      kind: kind,
      cell: cell,
      x: x,
      y: y,
      size: opts.size || (kind === 'reaction_boom' ? 128 : (kind === 'crit_burst' ? 104 : (kind === 'land_dust' ? 96 : (kind === 'step_dust' ? 54 : 78)))),
      facing: opts.facing || 1,
      rot: opts.rot != null ? opts.rot : (isDust ? 0 : (Math.random() - 0.5) * 0.6),
      isDust: isDust,
      frozen: Boolean(opts.frozen),
      life: dur,
      maxLife: dur
    });
    if (impacts.length > MAX_IMPACTS) impacts.shift();
  }

  function spawnGroundDecal(kind, x, y, color, radius, opts) {
    opts = opts || {};
    var dur = 3.5;
    groundDecals.push({
      kind: kind || 'scorch',
      x: x,
      y: y,
      color: color || '#2a201b',
      radius: Math.max(24, Math.min(115, radius || 52)),
      seed: Math.random() * 100,
      frozen: Boolean(opts.frozen),
      life: dur,
      maxLife: dur
    });
    if (groundDecals.length > MAX_DECALS) groundDecals.shift();
  }

  function update(dt) {
    var step = Math.max(0, dt || 0);
    impacts = impacts.filter(function (im) {
      if (im.frozen) return true;
      im.life -= step;
      return im.life > 0;
    });
    groundDecals = groundDecals.filter(function (dc) {
      if (dc.frozen) return true;
      dc.life -= step;
      return dc.life > 0;
    });
  }

  function renderGroundDecals(ctx) {
    if (!groundDecals.length) return;
    ctx.save();
    for (var i = 0; i < groundDecals.length; i++) {
      var dc = groundDecals[i];
      var lr = Math.max(0, Math.min(1, dc.life / dc.maxLife));
      var alpha = Math.min(1, lr * 1.45) * 0.52;
      ctx.save();
      ctx.translate(dc.x, dc.y + 3);
      ctx.globalAlpha = alpha;
      if (dc.kind === 'scorch' || dc.kind === 'char') {
        var grad = ctx.createRadialGradient(0, 0, 4, 0, 0, dc.radius);
        grad.addColorStop(0, dc.kind === 'scorch' ? '#2c1810' : '#1b262c');
        grad.addColorStop(0.65, dc.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, dc.radius, dc.radius * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        if (dc.kind === 'char') {
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-dc.radius * 0.5, 0);
          ctx.lineTo(-dc.radius * 0.12, -4);
          ctx.lineTo(dc.radius * 0.2, 3);
          ctx.lineTo(dc.radius * 0.55, -2);
          ctx.stroke();
        }
      } else if (dc.kind === 'crack') {
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        for (var ci = 0; ci < 5; ci++) {
          var ang = (ci / 5) * Math.PI * 2 + (dc.seed % 1.2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * dc.radius * 0.55, Math.sin(ang) * dc.radius * 0.16);
          ctx.lineTo(Math.cos(ang + 0.18) * dc.radius * 0.9, Math.sin(ang + 0.18) * dc.radius * 0.22);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = dc.color;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, dc.radius * 0.9, dc.radius * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function renderImpacts(ctx) {
    if (!impacts.length) return;
    var img = getLoaded(IMPACTS_PATH);
    if (!img) return;
    for (var i = 0; i < impacts.length; i++) {
      var im = impacts[i];
      var lr = Math.max(0, Math.min(1, im.life / im.maxLife));
      var prog = 1 - lr;
      var sc = im.isDust
        ? (0.7 + prog * 0.65)
        : (0.65 + (1 - Math.pow(1 - prog, 2)) * 0.58);
      var sz = im.size * sc;

      ctx.save();
      ctx.translate(im.x, im.y);
      ctx.scale(im.facing, 1);
      ctx.rotate(im.rot);
      ctx.globalAlpha = Math.min(1, lr * (im.isDust ? 1.35 : 1.7));
      drawAtlasCell(ctx, img, 4, 2, im.cell, -sz * 0.5, -sz * 0.5, sz, sz);

      if (!im.isDust) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.42, lr * (isReduceFlash() ? 0.16 : 0.42));
        drawAtlasCell(ctx, img, 4, 2, im.cell, -sz * 0.56, -sz * 0.56, sz * 1.12, sz * 1.12);
      }
      ctx.restore();
    }
  }

  function clear() {
    impacts = [];
    groundDecals = [];
  }

  return {
    SLASH_SHEETS: SLASH_SHEETS,
    IMPACTS_PATH: IMPACTS_PATH,
    PROJ_PATH: PROJ_PATH,
    IMPACT_CELLS: IMPACT_CELLS,
    PROJ_CELLS: PROJ_CELLS,
    preloadAll: preloadAll,
    hasPaintedSlash: hasPaintedSlash,
    hasPaintedImpacts: hasPaintedImpacts,
    drawPaintedSlash: drawPaintedSlash,
    drawPaintedProjectile: drawPaintedProjectile,
    spawnImpact: spawnImpact,
    spawnGroundDecal: spawnGroundDecal,
    update: update,
    renderGroundDecals: renderGroundDecals,
    renderImpacts: renderImpacts,
    clear: clear,
    getCounts: function () { return { impacts: impacts.length, decals: groundDecals.length }; }
  };
})();
