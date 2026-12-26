/**
 * 캐릭터 10종 고유 2D 북코믹 공격 이펙트 렌더러 (AjunGame.CharVfx)
 * - 근접 공격(3연타/상/하 포고/대시 베기/차지 강타), 투사체, 충격파, 파티클을 캐릭터별로 완전히 차별화
 * - 모든 외곽선은 진한 만화 잉크(#2a201b)로 마감해 밝은 낮 초원과 어두운 밤 보스방 모두 선명
 * - 뒤집힌 transform 내부에서 fillText 미사용 (순수 벡터 도형으로만 렌더링)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.CharVfx = (function () {
  var INK = '#2a201b';

  var STYLE_MAP = {
    kini: {
      style: 'wind_spiral',
      chargeProjKind: 'wind_cyclone',
      particleKind: 'wind_ribbon',
      shockwaveStyle: 'wind',
      primary: '#5ec8f8',
      secondary: '#99e9f2',
      accent: '#e0f7ff',
      burstSpikes: 8
    },
    gramong: {
      style: 'gravity_smash',
      chargeProjKind: 'gravity_well',
      particleKind: 'apple',
      shockwaveStyle: 'gravity',
      primary: '#74c66b',
      secondary: '#ff6b6b',
      accent: '#ffe3e3',
      burstSpikes: 7
    },
    lug: {
      style: 'prism_beam',
      chargeProjKind: 'prism_lance',
      particleKind: 'prism_diamond',
      shockwaveStyle: 'prism',
      primary: '#ffd43b',
      secondary: '#74c0fc',
      accent: '#fff9db',
      burstSpikes: 10
    },
    tor: {
      style: 'lightning_claw',
      chargeProjKind: 'thunder_ball',
      particleKind: 'bolt_zig',
      shockwaveStyle: 'lightning',
      primary: '#40c057',
      secondary: '#ffe066',
      accent: '#fff9db',
      burstSpikes: 9
    },
    hani: {
      style: 'sonic_rings',
      chargeProjKind: 'sound_wave',
      particleKind: 'music_note',
      shockwaveStyle: 'sonic',
      primary: '#339af0',
      secondary: '#f06595',
      accent: '#ffd6e7',
      burstSpikes: 8
    },
    atomy: {
      style: 'atom_orbit',
      chargeProjKind: 'atom_cluster',
      particleKind: 'atom_block',
      shockwaveStyle: 'atom',
      primary: '#fab005',
      secondary: '#228be6',
      accent: '#ffe3e3',
      burstSpikes: 8
    },
    heatraptor: {
      style: 'flame_claw',
      chargeProjKind: 'flame_burst',
      particleKind: 'flame_drop',
      shockwaveStyle: 'flame',
      primary: '#f03e3e',
      secondary: '#ff922b',
      accent: '#ffe8cc',
      burstSpikes: 10
    },
    timos: {
      style: 'clock_sweep',
      chargeProjKind: 'chrono_dial',
      particleKind: 'clock_gear',
      shockwaveStyle: 'time',
      primary: '#b07234',
      secondary: '#9775fa',
      accent: '#fff3bf',
      burstSpikes: 12
    },
    makeobi: {
      style: 'magnet_field',
      chargeProjKind: 'magnet_pulse',
      particleKind: 'magnet_dipole',
      shockwaveStyle: 'magnet',
      primary: '#7950f2',
      secondary: '#fa5252',
      accent: '#e5dbff',
      burstSpikes: 8
    },
    enos: {
      style: 'energy_nova',
      chargeProjKind: 'energy_orb',
      particleKind: 'nova_ray',
      shockwaveStyle: 'nova',
      primary: '#f59f00',
      secondary: '#ffe066',
      accent: '#fffdf4',
      burstSpikes: 12
    }
  };

  function getStyleConfig(charId) {
    return STYLE_MAP[charId] || STYLE_MAP.kini;
  }

  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function drawStar(ctx, x, y, r, points) {
    var n = points || 4;
    var total = n * 2;
    ctx.beginPath();
    for (var i = 0; i < total; i++) {
      var rad = i % 2 === 0 ? r : r * 0.34;
      var a = (i / total) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawVectorApple(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#fa5252';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, r * 0.24);
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.08, r * 0.72, 0, Math.PI * 2);
    ctx.arc(r * 0.22, r * 0.08, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 사과 줄기
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = Math.max(1.4, r * 0.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.quadraticCurveTo(r * 0.15, -r * 1.0, r * 0.35, -r * 1.05);
    ctx.stroke();
    // 잎사귀
    ctx.fillStyle = '#51cf66';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.ellipse(r * 0.45, -r * 0.76, r * 0.42, r * 0.22, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 광택
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.15, r * 0.2, r * 0.3, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVectorNote(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#f06595';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.6, s * 0.18);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 음표 머리
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.56, s * 0.42, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 기둥
    ctx.beginPath();
    ctx.moveTo(s * 0.46, -s * 0.08);
    ctx.lineTo(s * 0.46, -s * 1.75);
    ctx.stroke();
    // 깃발
    ctx.fillStyle = color || '#f06595';
    ctx.beginPath();
    ctx.moveTo(s * 0.46, -s * 1.75);
    ctx.quadraticCurveTo(s * 1.45, -s * 1.35, s * 1.15, -s * 0.78);
    ctx.quadraticCurveTo(s * 1.0, -s * 1.12, s * 0.46, -s * 1.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawVectorGear(ctx, x, y, r, teeth, rot, color) {
    var count = teeth || 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color || '#ffd43b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.6, r * 0.14);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (var i = 0; i < count; i++) {
      var baseA = (i / count) * Math.PI * 2;
      var step = (Math.PI * 2) / count;
      var ir = r * 0.72;
      var or = r;
      if (i === 0) ctx.moveTo(Math.cos(baseA) * ir, Math.sin(baseA) * ir);
      else ctx.lineTo(Math.cos(baseA) * ir, Math.sin(baseA) * ir);
      ctx.lineTo(Math.cos(baseA + step * 0.2) * or, Math.sin(baseA + step * 0.2) * or);
      ctx.lineTo(Math.cos(baseA + step * 0.55) * or, Math.sin(baseA + step * 0.55) * or);
      ctx.lineTo(Math.cos(baseA + step * 0.75) * ir, Math.sin(baseA + step * 0.75) * ir);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 가운데 구멍
    ctx.fillStyle = '#5c3c1e';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRibbonArc(ctx, ox, oy, radius, thickness, startA, endA, fill, stroke, lineW) {
    var steps = 16;
    var outer = [];
    var inner = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = startA + (endA - startA) * t;
      var taper = Math.sin(t * Math.PI);
      outer.push({ x: ox + Math.cos(a) * (radius + thickness * 0.48 * taper), y: oy + Math.sin(a) * (radius + thickness * 0.48 * taper) });
      inner.push({ x: ox + Math.cos(a) * (radius - thickness * 0.72 * taper), y: oy + Math.sin(a) * (radius - thickness * 0.72 * taper) });
    }
    ctx.beginPath();
    ctx.moveTo(outer[0].x, outer[0].y);
    for (var j = 1; j < outer.length; j++) ctx.lineTo(outer[j].x, outer[j].y);
    for (var k = inner.length - 1; k >= 0; k--) ctx.lineTo(inner[k].x, inner[k].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 2.5; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function drawZigzagPath(ctx, pts, color, width, outline) {
    if (outline) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = width + 5.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.stroke();
  }

  function drawWeaponTintGlint(ctx, tint, radius) {
    if (!tint) return;
    ctx.save();
    ctx.globalAlpha *= 0.62;
    drawRibbonArc(ctx, -4, 0, radius + 8, 7, -0.95, 0.95, tint, null, 0);
    ctx.restore();
  }

  // ==================== 10종 캐릭터 고유 근접 공격 이펙트 ====================

  function drawWindSpiral(ctx, sv, prog, radius, isFin, isCharge) {
    var scale = 1 + prog * 0.25;
    // 1. 3겹 공기 역학 리본 호
    drawRibbonArc(ctx, -10, 0, radius * 1.02, (isFin ? 26 : 19) * (1 - prog * 0.35), -1.55, 1.35, '#5ec8f8', INK, 3.2);
    drawRibbonArc(ctx, -6, -6, radius * 0.8, (isFin ? 18 : 13) * (1 - prog * 0.35), -1.25, 1.55, '#99e9f2', '#1c7ed6', 2.0);
    drawRibbonArc(ctx, -12, 4, radius * 0.94, 9 * (1 - prog * 0.3), -1.1, 1.1, '#fffdf6', null, 0);

    // 2. 꼬리에서 감기는 나선형 돌풍
    ctx.lineCap = 'round';
    [
      { sx: 14, sy: -radius * 0.62, r: 16 * scale, dir: -1 },
      { sx: 22, sy: radius * 0.56, r: 14 * scale, dir: 1 }
    ].forEach(function (sp) {
      ctx.save();
      ctx.translate(sp.sx + prog * 18, sp.sy);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      for (var t = 0; t <= 16; t++) {
        var ang = t * 0.42 * sp.dir + prog * 3.5 * sp.dir;
        var rr = (t / 16) * sp.r;
        var px = Math.cos(ang) * rr;
        var py = Math.sin(ang) * rr;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = '#e0f7ff';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    });

    // 3. 속도 화살표 (체브론)
    for (var ci = -1; ci <= 1; ci++) {
      var cx = 24 + ci * 16 + prog * 28;
      var cy = ci * 26;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 9); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx - 10, cy + 9);
      ctx.stroke();
      ctx.strokeStyle = ci === 0 ? '#fffdf6' : '#74c0fc';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 4. 3타/차지 회오리 고리
    if (isFin || isCharge) {
      ctx.save();
      ctx.translate(22, 0);
      ctx.rotate(prog * Math.PI * 2.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.setLineDash([22, 12]);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.62, radius * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#e0f7ff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 1.05);
  }

  function drawGravitySmash(ctx, sv, prog, radius, isFin, isCharge) {
    // 1. 묵직한 초록-자줏빛 중력 호
    drawRibbonArc(ctx, -6, 0, radius * 0.96, (isFin ? 32 : 24) * (1 - prog * 0.28), -1.65, 1.45, '#51cf66', INK, 3.8);
    drawRibbonArc(ctx, -8, 0, radius * 0.72, 14 * (1 - prog * 0.3), -1.35, 1.35, '#2b8a3e', '#2a201b', 1.8);

    // 2. 동심원 중력 끌어당김 링
    [0.52, 0.84].forEach(function (f, idx) {
      ctx.save();
      ctx.translate(26, 0);
      ctx.strokeStyle = idx === 0 ? '#b2f2bb' : '#2f9e44';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = prog * 60 * (idx === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * f * 0.72, radius * f, 0, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    });

    // 3. 아래로 누르는 중력 화살표
    for (var gi = 0; gi < (isFin || isCharge ? 3 : 2); gi++) {
      var gx = radius * (0.45 + gi * 0.26);
      var gy = -34 + prog * 36 + (gi % 2) * 18;
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy - 12); ctx.lineTo(gx + 8, gy - 12); ctx.lineTo(gx + 8, gy);
      ctx.lineTo(gx + 15, gy); ctx.lineTo(gx, gy + 16); ctx.lineTo(gx - 15, gy);
      ctx.lineTo(gx - 8, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4. 궤도를 도는 미니 벡터 빨간 사과들
    var appleCount = isFin || isCharge ? 3 : 2;
    for (var ai = 0; ai < appleCount; ai++) {
      var aa = -0.95 + ai * 0.95 + prog * 1.1;
      var ax = Math.cos(aa) * (radius * 0.94);
      var ay = Math.sin(aa) * (radius * 0.92);
      drawVectorApple(ctx, ax, ay, isFin || isCharge ? 11 : 9.5);
    }
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 1.02);
  }

  function drawPrismBeam(ctx, sv, prog, radius, isFin, isCharge) {
    var beamLen = radius * (isCharge ? 2.15 : isFin ? 1.95 : 1.72);
    var beamH = (isCharge ? 42 : isFin ? 34 : 26) * (1 - prog * 0.35);

    // 1. 기점 태양 프리즘 링
    ctx.save();
    ctx.fillStyle = '#fff9db';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    drawStar(ctx, 8, 0, (isCharge ? 40 : 30) * (1 - prog * 0.25), 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. 5색 무지개 프리즘 빔 (바깥 잉크 테두리 -> 무지개 줄무늬 -> 순백 코어)
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(8, -beamH * 0.68);
    ctx.lineTo(beamLen + 14, 0);
    ctx.lineTo(8, beamH * 0.68);
    ctx.closePath();
    ctx.fill();

    var rainbow = ['#ff6b6b', '#ff922b', '#ffd43b', '#4dabf7', '#b197fc'];
    var bandH = beamH / rainbow.length;
    for (var ri = 0; ri < rainbow.length; ri++) {
      var y0 = -beamH * 0.5 + ri * bandH;
      var y1 = y0 + bandH;
      ctx.fillStyle = rainbow[ri];
      ctx.beginPath();
      ctx.moveTo(10, y0);
      ctx.lineTo(beamLen + 8, (y0 + y1) * 0.08);
      ctx.lineTo(10, y1);
      ctx.closePath();
      ctx.fill();
    }

    // 3. 눈부신 순백-골드 중앙 광선 코어
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.moveTo(10, -beamH * 0.2);
    ctx.lineTo(beamLen + 16, 0);
    ctx.lineTo(10, beamH * 0.2);
    ctx.closePath();
    ctx.fill();

    // 4. 빔 위 4각 다이아몬드 광채들
    for (var fi = 1; fi <= 3; fi++) {
      var fx = (beamLen * fi) / 3.2;
      var fy = (fi % 2 === 0 ? -1 : 1) * (beamH * 0.42);
      ctx.fillStyle = fi === 2 ? '#fffdf6' : '#ffe066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawStar(ctx, fx, fy, 11 + (fi === 3 ? 4 : 0), 4);
      ctx.fill();
      ctx.stroke();
    }
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 0.9);
  }

  function drawLightningClaw(ctx, sv, prog, radius, isFin, isCharge) {
    var reach = radius * (isCharge ? 1.55 : isFin ? 1.38 : 1.24);
    var seed = sv.seed || 1;
    var boltCount = isFin || isCharge ? 3 : 2;

    // 번개 배경 섬광 부채꼴
    ctx.save();
    ctx.globalAlpha *= 0.35;
    drawRibbonArc(ctx, -6, 0, radius * 0.92, 24, -1.25, 1.25, '#ffe066', null, 0);
    ctx.restore();

    for (var bi = 0; bi < boltCount; bi++) {
      var yBase = (bi - (boltCount - 1) / 2) * 34;
      var segs = 7;
      var pts = [{ x: 0, y: yBase * 0.35 }];
      for (var s = 1; s < segs; s++) {
        var frac = s / segs;
        var jit = (hash(seed + bi * 19 + s * 7.3) - 0.5) * 44;
        pts.push({ x: reach * frac, y: yBase + jit });
      }
      pts.push({ x: reach * (0.94 + bi * 0.08), y: yBase * 0.7 });

      drawZigzagPath(ctx, pts, bi === 1 ? '#40c057' : '#ffe066', isCharge ? 9 : 7, true);
      drawZigzagPath(ctx, pts, '#fffdf6', isCharge ? 4 : 3, false);

      // 갈라지는 보조 번개 가지
      if (pts.length > 4) {
        var forkStart = pts[3];
        var forkPts = [
          forkStart,
          { x: forkStart.x + 26, y: forkStart.y + (bi % 2 === 0 ? -24 : 24) },
          { x: forkStart.x + 54, y: forkStart.y + (bi % 2 === 0 ? -14 : 14) }
        ];
        drawZigzagPath(ctx, forkPts, '#ffe066', 4, true);
        drawZigzagPath(ctx, forkPts, '#fffdf6', 1.8, false);
      }
    }

    // 끝단 전기 스파크 별
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawStar(ctx, reach * 0.96, 0, isFin || isCharge ? 18 : 13, 4);
    ctx.fill();
    ctx.stroke();
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 0.95);
  }

  function drawSonicRings(ctx, sv, prog, radius, isFin, isCharge) {
    var waveCount = isFin || isCharge ? 4 : 3;
    // 1. 확성기형 동심원 음파 호 )))
    for (var wi = 0; wi < waveCount; wi++) {
      var wr = 26 + wi * 28 + prog * 34;
      var col = wi % 2 === 0 ? '#339af0' : '#f06595';
      var arcSpan = 0.78 + wi * 0.08;
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = (isCharge ? 14 : 11) - wi * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 0, wr, -arcSpan, arcSpan);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(4, (isCharge ? 9 : 6.5) - wi * 1.1);
      ctx.stroke();

      ctx.strokeStyle = '#fffdf6';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-8, 0, wr - 1.5, -arcSpan * 0.7, arcSpan * 0.7);
      ctx.stroke();
      ctx.restore();
    }

    // 2. 이퀄라이저 주파수 막대
    for (var ei = -2; ei <= 2; ei++) {
      var barX = 16 + prog * 24;
      var barY = ei * 17;
      var barW = 14 + Math.abs(Math.sin((sv.seed || 0) + ei * 1.4 + prog * 8)) * 18;
      ctx.fillStyle = ei % 2 === 0 ? '#74c0fc' : '#ff87c2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawRoundRect(ctx, barX - 4, barY - 4, barW, 8, 4);
      ctx.fill();
      ctx.stroke();
    }

    // 3. 파동 위를 타는 순수 벡터 8분음표 2개 (가로/세로 반전 방지!)
    ctx.save();
    var flipY = (sv.combo === 1 && !isCharge && (sv.dir || 'side') === 'side') ? -1 : 1;
    ctx.scale(sv.facing, flipY);
    var nxSign = sv.facing;
    drawVectorNote(ctx, nxSign * (42 + prog * 34), flipY * (-36 - prog * 10), 11, '#f06595');
    drawVectorNote(ctx, nxSign * (66 + prog * 40), flipY * (34 + prog * 6), 10, '#339af0');
    ctx.restore();
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 1.04);
  }

  function drawAtomOrbit(ctx, sv, prog, radius, isFin, isCharge) {
    var cx = 36;
    var rx = radius * (isCharge ? 1.12 : 0.92);
    var ry = radius * 0.36;
    var angles = [-0.62, 0, 0.62];
    var colors = ['#fab005', '#228be6', '#fa5252'];

    // 1. 3개의 교차된 원자 전자 궤도 타원
    angles.forEach(function (ang, idx) {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.rotate(ang + prog * 0.25 * (idx - 1));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = colors[idx];
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // 궤도 위를 빠르게 도는 전자 구슬
      var ea = prog * Math.PI * 3.2 + idx * 2.1 + (sv.seed || 0);
      var ex = Math.cos(ea) * rx;
      var ey = Math.sin(ea) * ry;
      ctx.fillStyle = '#fffdf6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 2. 3타/거대화/차지 핵분열 폭발 링
    if (isFin || isCharge) {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.72 + prog * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. 튀어나오는 원자 장난감 블록 3개
    var blockCols = ['#fab005', '#339af0', '#fa5252'];
    for (var bi = 0; bi < 3; bi++) {
      var ba = -0.85 + bi * 0.85;
      var bx = cx + Math.cos(ba) * (radius * (0.45 + prog * 0.52));
      var by = Math.sin(ba) * (radius * (0.55 + prog * 0.35));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(prog * 5 * (bi % 2 === 0 ? 1 : -1) + bi);
      ctx.fillStyle = blockCols[bi];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      drawRoundRect(ctx, -9, -9, 18, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 1.04);
  }

  function drawFlameClaw(ctx, sv, prog, radius, isFin, isCharge) {
    var reach = radius * (isCharge ? 1.48 : isFin ? 1.32 : 1.18);
    var seed = (sv.seed || 0) + prog * 3.8;
    var layers = [
      { yOff: -28, h: 20 },
      { yOff: 0, h: 26 },
      { yOff: 28, h: 20 }
    ];

    // 1. 3갈래 드래곤 화염 발톱 리본 (검은 잉크 -> 진홍 -> 오렌지 -> 흰노랑)
    layers.forEach(function (ly, idx) {
      var len = reach * (idx === 1 ? 1.05 : 0.88);
      var teeth = 6;
      function buildFlamePath(thickScale) {
        ctx.beginPath();
        ctx.moveTo(0, ly.yOff - ly.h * 0.35 * thickScale);
        for (var i = 1; i <= teeth; i++) {
          var t = i / teeth;
          var x = len * t;
          var amp = Math.sin(t * Math.PI) * ly.h * thickScale;
          var spike = (i % 2 === 1 ? 1.25 : 0.55) + hash(seed + idx * 11 + i) * 0.25;
          ctx.lineTo(x, ly.yOff - amp * spike * 0.55);
        }
        ctx.lineTo(len + 12, ly.yOff);
        for (var j = teeth; j >= 1; j--) {
          var t2 = j / teeth;
          var x2 = len * t2;
          var amp2 = Math.sin(t2 * Math.PI) * ly.h * thickScale;
          var spike2 = (j % 2 === 0 ? 1.15 : 0.55) + hash(seed + idx * 17 + j) * 0.25;
          ctx.lineTo(x2, ly.yOff + amp2 * spike2 * 0.55);
        }
        ctx.lineTo(0, ly.yOff + ly.h * 0.35 * thickScale);
        ctx.closePath();
      }
      buildFlamePath(1.18);
      ctx.fillStyle = '#e03131';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.fill();
      ctx.stroke();

      buildFlamePath(0.76);
      ctx.fillStyle = '#ff922b';
      ctx.fill();

      buildFlamePath(0.42);
      ctx.fillStyle = '#fff3bf';
      ctx.fill();
    });

    // 2. 타오르는 끝단 화염 폭발 별
    if (isFin || isCharge) {
      ctx.fillStyle = '#ff922b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      drawStar(ctx, reach * 0.92, 0, 26, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3bf';
      drawStar(ctx, reach * 0.92, 0, 14, 7);
      ctx.fill();
    }
    drawWeaponTintGlint(ctx, sv.weaponTint, radius * 1.02);
  }

  function drawClockSweep(ctx, sv, prog, radius, isFin, isCharge) {
    var dialR = radius * (isCharge ? 1.15 : isFin ? 1.02 : 0.92);

    // 1. 시공간 보라색 잔상 리본
    drawRibbonArc(ctx, 4, 0, dialR * 1.06, 20 * (1 - prog * 0.35), -1.65, 1.45, 'rgba(151, 117, 250, 0.72)', INK, 3);

    // 2. 반투명 황금 청동 시계판
    ctx.save();
    ctx.translate(10, 0);
    ctx.fillStyle = 'rgba(255, 243, 191, 0.42)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 0, dialR, -1.65, 1.65);
    ctx.stroke();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // 12시간 눈금
    for (var ti = 0; ti < 12; ti++) {
      var ta = (ti / 12) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(ta), Math.cos(ta))) > 1.72) continue;
      var inner = dialR * (ti % 3 === 0 ? 0.76 : 0.84);
      ctx.strokeStyle = INK;
      ctx.lineWidth = ti % 3 === 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * inner, Math.sin(ta) * inner);
      ctx.lineTo(Math.cos(ta) * (dialR - 3), Math.sin(ta) * (dialR - 3));
      ctx.stroke();
    }

    // 3. 회전하는 황동 톱니바퀴 (중심축)
    drawVectorGear(ctx, 0, 0, isFin || isCharge ? 24 : 19, 8, prog * Math.PI * 2.5, '#d08b3e');

    // 4. 호를 베며 돌아가는 시침 · 분침!
    var minA = -1.45 + prog * 2.85;
    var hrA = -0.85 + prog * 1.45;
    [
      { a: minA, l: dialR * 0.96, w: 6, c: '#fffdf6' },
      { a: hrA, l: dialR * 0.68, w: 7.5, c: '#b07234' }
    ].forEach(function (hand) {
      ctx.save();
      ctx.rotate(hand.a);
      ctx.fillStyle = hand.c;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -hand.w * 0.5);
      ctx.lineTo(hand.l, 0);
      ctx.lineTo(-6, hand.w * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    drawWeaponTintGlint(ctx, sv.weaponTint, dialR * 1.1);
  }

  function drawMagnetField(ctx, sv, prog, radius, isFin, isCharge) {
    var span = radius * (isCharge ? 1.24 : 1.04);
    var poleY = isFin || isCharge ? 38 : 30;
    var p1 = { x: 18, y: -poleY };
    var p2 = { x: 18, y: poleY };

    // 1. N극(빨강) 위쪽 / S극(파랑) 아래쪽 쌍극 자기장 루프
    for (var li = 1; li <= 3; li++) {
      var pull = span * (0.45 + li * 0.25) + prog * 14;
      // 상반구 (빨강 N)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8 - li;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.bezierCurveTo(p1.x + pull, p1.y - li * 16, p2.x + pull, 0, p2.x + pull * 0.72, 0);
      ctx.stroke();
      ctx.strokeStyle = '#fa5252';
      ctx.lineWidth = Math.max(2.6, 4.8 - li * 0.7);
      ctx.stroke();

      // 하반구 (파랑 S)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8 - li;
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.bezierCurveTo(p2.x + pull, p2.y + li * 16, p1.x + pull, 0, p1.x + pull * 0.72, 0);
      ctx.stroke();
      ctx.strokeStyle = '#228be6';
      ctx.lineWidth = Math.max(2.6, 4.8 - li * 0.7);
      ctx.stroke();

      // 중앙 보라색 자속 펄스
      ctx.fillStyle = '#e5dbff';
      ctx.strokeStyle = '#7950f2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p1.x + pull * 0.72, 0, 5.5 + (li === 2 ? 2 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 2. 두 극(N/S) 막대 노드 (순수 색 분할 캡슐)
    [
      { x: p1.x, y: p1.y, c: '#fa5252' },
      { x: p2.x, y: p2.y, c: '#228be6' }
    ].forEach(function (pole) {
      ctx.fillStyle = pole.c;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      drawRoundRect(ctx, pole.x - 13, pole.y - 10, 26, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf6';
      ctx.fillRect(pole.x - 9, pole.y - 3, 18, 6);
    });
    drawWeaponTintGlint(ctx, sv.weaponTint, span * 0.98);
  }

  function drawEnergyNova(ctx, sv, prog, radius, isFin, isCharge) {
    var nr = radius * (isCharge ? 1.24 : isFin ? 1.12 : 0.98);

    // 1. 웅장한 황금빛 이중 아크 광채
    drawRibbonArc(ctx, -6, 0, nr * 1.04, (isFin || isCharge ? 32 : 24) * (1 - prog * 0.3), -1.7, 1.7, '#f59f00', INK, 3.6);
    drawRibbonArc(ctx, -4, 0, nr * 0.86, 16 * (1 - prog * 0.3), -1.5, 1.5, '#ffe066', '#fffdf4', 2.2);

    // 2. 기하학 링 세그먼트
    ctx.save();
    ctx.translate(22, 0);
    ctx.rotate(prog * 1.6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, nr * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. 8각 천체 노바 폭발 별
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    drawStar(ctx, 0, 0, (isCharge ? 46 : isFin ? 38 : 30) * (0.88 + prog * 0.25), 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf6';
    drawStar(ctx, 0, 0, (isCharge ? 24 : 18), 8);
    ctx.fill();
    ctx.restore();
    drawWeaponTintGlint(ctx, sv.weaponTint, nr * 1.08);
  }

  function drawSlash(ctx, player, time) {
    if (!player || !player.slashVfx) return;
    var sv = player.slashVfx;
    var dur = Math.max(0.01, sv.duration || 0.2);
    var prog = Math.max(0, Math.min(1, 1 - sv.timer / dur));
    var alpha = Math.max(0, 1 - Math.pow(prog, 1.45));
    var dir = sv.dir || 'side';
    var cx = player.x + player.w / 2 + (dir === 'side' ? sv.facing * 24 : 0);
    var cy = player.y + player.h / 2 + (dir === 'down' ? 44 : dir === 'up' ? -44 : -4);
    var isFin = sv.combo === 2 && dir === 'side';
    var isCharge = Boolean(sv.isCharge);
    var radius = (isFin ? 72 : 58) + (sv.radiusBonus || 0) + prog * 18;
    var style = sv.style || getStyleConfig(sv.charId).style;

    ctx.save();
    ctx.translate(cx, cy);
    if (dir === 'down') ctx.rotate(Math.PI / 2);
    else if (dir === 'up') ctx.rotate(-Math.PI / 2);
    else ctx.scale(sv.facing, 1);

    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.drawPaintedSlash && AjunGame.VfxAtlas.drawPaintedSlash(ctx, sv, prog, radius)) {
      ctx.restore();
      return;
    }

    // 콤보 2타(인덱스 1) 상하 반전 + 3타/차지 스케일 강조
    if (sv.combo === 1 && !isCharge && dir === 'side') {
      ctx.scale(1, -1);
    }
    if (isCharge) {
      ctx.scale(1.22, 1.22);
    } else if (isFin) {
      ctx.scale(1.12, 1.12);
    }
    ctx.globalAlpha = Math.min(1, alpha * 0.96);

    switch (style) {
      case 'wind_spiral': drawWindSpiral(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'gravity_smash': drawGravitySmash(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'prism_beam': drawPrismBeam(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'lightning_claw': drawLightningClaw(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'sonic_rings': drawSonicRings(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'atom_orbit': drawAtomOrbit(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'flame_claw': drawFlameClaw(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'clock_sweep': drawClockSweep(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'magnet_field': drawMagnetField(ctx, sv, prog, radius, isFin, isCharge); break;
      case 'energy_nova': drawEnergyNova(ctx, sv, prog, radius, isFin, isCharge); break;
      default: drawWindSpiral(ctx, sv, prog, radius, isFin, isCharge); break;
    }

    ctx.restore();
    void time;
  }

  // ==================== 투사체 렌더링 ====================

  function drawProjectile(ctx, pr, time) {
    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.drawPaintedProjectile && AjunGame.VfxAtlas.drawPaintedProjectile(ctx, pr, time)) {
      return;
    }
    var r = pr.radius || 18;
    var t = time || 0;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.scale(pr.facing || 1, 1);

    if (pr.kind === 'wind_cyclone') {
      ctx.rotate(t * 14);
      ctx.fillStyle = '#e0f7ff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (var wi = 0; wi < 3; wi++) {
        ctx.save();
        ctx.rotate((wi * Math.PI * 2) / 3);
        ctx.strokeStyle = '#339af0';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(r * 0.25, 0, r * 0.56, 0, Math.PI * 1.15);
        ctx.stroke();
        ctx.restore();
      }
    } else if (pr.kind === 'gravity_well') {
      var gp = 1 + Math.sin(t * 14) * 0.1;
      ctx.fillStyle = '#2b8a3e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9 * gp, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b132b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(t * 5);
      drawVectorApple(ctx, r * 0.85, 0, 7.5);
    } else if (pr.kind === 'gravity_apple') {
      // 떨어지는 속도선 + 광택 만화 빨간 사과
      ctx.strokeStyle = 'rgba(116, 198, 107, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -r * 1.1); ctx.lineTo(-10, -r * 2.1);
      ctx.moveTo(0, -r * 1.3); ctx.lineTo(0, -r * 2.4);
      ctx.moveTo(10, -r * 1.1); ctx.lineTo(10, -r * 2.0);
      ctx.stroke();
      drawVectorApple(ctx, 0, 0, r * 0.92);
    } else if (pr.kind === 'prism_lance') {
      var cols = ['#ff6b6b', '#ffd43b', '#4dabf7', '#b197fc'];
      cols.forEach(function (c, idx) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-r * 1.8, (idx - 1.5) * 6);
        ctx.lineTo(r * 0.6, 0);
        ctx.stroke();
      });
      ctx.fillStyle = '#fffdf6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.25, 0);
      ctx.lineTo(0, -r * 0.65);
      ctx.lineTo(-r * 0.8, 0);
      ctx.lineTo(0, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'thunder_ball') {
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(t * 10);
      for (var ti = 0; ti < 4; ti++) {
        ctx.save();
        ctx.rotate((ti * Math.PI) / 2);
        drawZigzagPath(ctx, [
          { x: r * 0.65, y: 0 },
          { x: r * 0.95, y: -6 },
          { x: r * 1.28, y: 4 }
        ], '#40c057', 2.6, true);
        ctx.restore();
      }
    } else if (pr.kind === 'sound_wave' || pr.kind === 'twin_wave') {
      var col1 = pr.kind === 'twin_wave' ? '#339af0' : '#f06595';
      for (var si = 0; si < 3; si++) {
        var sr = r * (0.45 + si * 0.36);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.5 - si * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-r * 0.55, 0, sr, -0.82, 0.82);
        ctx.stroke();
        ctx.strokeStyle = si % 2 === 0 ? '#339af0' : col1;
        ctx.lineWidth = 4.6 - si * 0.8;
        ctx.stroke();
      }
    } else if (pr.kind === 'atom_cluster') {
      ctx.rotate(t * 4.5);
      ['#fab005', '#228be6'].forEach(function (ec, ei) {
        ctx.save();
        ctx.rotate(ei === 0 ? 0.55 : -0.55);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.15, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ec;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      });
      [
        { x: -6, y: -4, c: '#fa5252' },
        { x: 6, y: -4, c: '#228be6' },
        { x: 0, y: 6, c: '#fab005' }
      ].forEach(function (nc) {
        ctx.fillStyle = nc.c;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nc.x, nc.y, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (pr.kind === 'flame_burst' || pr.kind === 'orbital_meteor') {
      var angle = pr.kind === 'orbital_meteor' ? Math.atan2(pr.vy || 1, (pr.vx || 0) * (pr.facing || 1)) : 0;
      ctx.rotate(angle);
      ctx.fillStyle = '#e03131';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r * 1.05, 0);
      ctx.quadraticCurveTo(0, -r * 0.95, -r * 1.55, -r * 0.25);
      ctx.lineTo(-r * 1.15, 0);
      ctx.lineTo(-r * 1.65, r * 0.35);
      ctx.quadraticCurveTo(0, r * 0.95, r * 1.05, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff922b';
      ctx.beginPath();
      ctx.ellipse(-r * 0.1, 0, r * 0.8, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(r * 0.25, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'chrono_dial') {
      ctx.fillStyle = '#fff3bf';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9775fa';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.14, t * 4, t * 4 + Math.PI * 1.3);
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.72); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.rotate(t * 2.5);
      ctx.strokeStyle = '#b07234';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.5, 0); ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'magnet_pulse') {
      ctx.rotate(t * 4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#fa5252';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#228be6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9775fa';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.25, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pr.kind === 'energy_orb') {
      ctx.rotate(t * 5);
      ctx.fillStyle = '#f59f00';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      drawStar(ctx, 0, 0, r * 1.15, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'boomerang') {
      ctx.rotate(t * 16);
      ctx.fillStyle = '#51cf66';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.2, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.42, r * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'crescent') {
      drawRibbonArc(ctx, -r * 0.3, 0, r * 0.92, r * 0.65, -1.4, 1.4, '#74c0fc', INK, 2.6);
      drawRibbonArc(ctx, -r * 0.25, 0, r * 0.85, r * 0.28, -1.1, 1.1, '#fffdf6', null, 0);
    } else if (pr.kind === 'parry_reflect') {
      ctx.fillStyle = 'rgba(255, 102, 196, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(-r * 2.2, 0);
      ctx.lineTo(0, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(t * 12);
      ctx.fillStyle = '#ff66c4';
      ctx.strokeStyle = '#fffdf6';
      ctx.lineWidth = 3;
      drawStar(ctx, 0, 0, r * 1.12, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pr.primaryColor || '#5ec8f8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      drawStar(ctx, 0, 0, r * 0.95, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== 충격파 렌더링 ====================

  function drawShockwave(ctx, sw, time) {
    var lr = Math.max(0, sw.life / Math.max(0.01, sw.maxLife));
    var st = sw.style || 'default';
    var r = sw.radius || 20;
    var ry = Math.max(12, r * 0.36);

    ctx.save();
    ctx.globalAlpha = Math.min(1, lr * 0.94);

    if (st === 'gravity') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7 * lr + 2.5;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#51cf66';
      ctx.lineWidth = 4 * lr + 1;
      ctx.stroke();
      ctx.strokeStyle = '#b2f2bb';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r * 0.72, ry * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (st === 'sonic') {
      [1.0, 0.76, 0.54].forEach(function (f, i) {
        ctx.strokeStyle = i % 2 === 0 ? '#339af0' : '#f06595';
        ctx.lineWidth = 3.5 * lr + 1;
        ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r * f, ry * f, 0, 0, Math.PI * 2); ctx.stroke();
      });
    } else if (st === 'flame') {
      ctx.fillStyle = 'rgba(255, 146, 43, 0.25)';
      ctx.strokeStyle = '#e03131';
      ctx.lineWidth = 4.2 * lr + 1.5;
      ctx.beginPath();
      for (var fi = 0; fi <= 20; fi++) {
        var fa = (fi / 20) * Math.PI * 2;
        var spike = fi % 2 === 0 ? 1.12 : 0.86;
        var px = sw.x + Math.cos(fa) * r * spike;
        var py = sw.y + Math.sin(fa) * ry * spike;
        if (fi === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (st === 'lightning') {
      var pts = [];
      for (var li = 0; li <= 14; li++) {
        var la = (li / 14) * Math.PI * 2;
        var j = (hash(li * 9.1 + Math.floor((time || 0) * 18)) - 0.5) * 16;
        pts.push({ x: sw.x + Math.cos(la) * (r + j), y: sw.y + Math.sin(la) * (ry + j * 0.35) });
      }
      drawZigzagPath(ctx, pts, '#ffe066', 3.6 * lr + 1.2, true);
    } else if (st === 'time') {
      ctx.strokeStyle = '#9775fa';
      ctx.lineWidth = 5 * lr + 1.5;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry * 1.18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2.6;
      for (var ti = 0; ti < 12; ti++) {
        var ta = (ti / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sw.x + Math.cos(ta) * r * 0.86, sw.y + Math.sin(ta) * ry * 1.0);
        ctx.lineTo(sw.x + Math.cos(ta) * r, sw.y + Math.sin(ta) * ry * 1.18);
        ctx.stroke();
      }
    } else if (st === 'magnet') {
      ctx.strokeStyle = '#7950f2';
      ctx.lineWidth = 3 * lr + 1;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r * 1.04, ry * 1.04, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fa5252';
      ctx.lineWidth = 4.6 * lr + 1;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#228be6';
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry, 0, 0, Math.PI); ctx.stroke();
    } else if (st === 'atom') {
      ['#fab005', '#228be6', '#fa5252'].forEach(function (ac, ai) {
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.rotate((ai - 1) * 0.55);
        ctx.strokeStyle = ac;
        ctx.lineWidth = 3.5 * lr + 1;
        ctx.beginPath(); ctx.ellipse(0, 0, r, ry * 0.85, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      });
    } else if (st === 'prism') {
      ['#ff6b6b', '#ffd43b', '#4dabf7', '#b197fc'].forEach(function (pc, pi) {
        ctx.strokeStyle = pc;
        ctx.lineWidth = 2.8 * lr + 0.8;
        ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r * (1 - pi * 0.1), ry * (1 - pi * 0.1), 0, 0, Math.PI * 2); ctx.stroke();
      });
    } else if (st === 'nova') {
      ctx.strokeStyle = '#f59f00';
      ctx.lineWidth = 5 * lr + 1.5;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 2.5;
      for (var ni = 0; ni < 8; ni++) {
        var na = (ni / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sw.x + Math.cos(na) * r * 0.82, sw.y + Math.sin(na) * ry * 0.82);
        ctx.lineTo(sw.x + Math.cos(na) * r * 1.15, sw.y + Math.sin(na) * ry * 1.15);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5 + lr * 4.5;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, r, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = sw.color || '#5ec8f8';
      ctx.lineWidth = 3 + lr * 3.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== 파티클 렌더링 ====================

  function drawParticle(ctx, pt, time) {
    var lr = Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
    var s = (pt.size || 6) * (0.65 + lr * 0.45);
    ctx.save();
    ctx.globalAlpha = lr;

    switch (pt.kind) {
      case 'wind_ribbon':
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.strokeStyle = pt.color || '#99e9f2';
        ctx.lineWidth = Math.max(1.8, 3.2 * lr);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.4, -0.8, 0.8);
        ctx.stroke();
        break;
      case 'apple':
        drawVectorApple(ctx, pt.x, pt.y, Math.max(4.5, s * 0.95));
        break;
      case 'prism_diamond':
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color || '#74c0fc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        drawStar(ctx, 0, 0, s * 1.25, 4);
        ctx.fill();
        ctx.stroke();
        break;
      case 'bolt_zig':
        drawZigzagPath(ctx, [
          { x: pt.x - s, y: pt.y - s * 0.6 },
          { x: pt.x, y: pt.y + s * 0.2 },
          { x: pt.x + s * 0.2, y: pt.y - s * 0.3 },
          { x: pt.x + s * 1.1, y: pt.y + s * 0.6 }
        ], pt.color || '#ffe066', Math.max(1.8, 2.8 * lr), true);
        break;
      case 'music_note':
        drawVectorNote(ctx, pt.x, pt.y, Math.max(4.5, s * 0.9), pt.color || '#f06595');
        break;
      case 'atom_block':
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color || '#fab005';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        drawRoundRect(ctx, -s * 0.72, -s * 0.72, s * 1.44, s * 1.44, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'flame_drop':
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = pt.color || '#ff922b';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.quadraticCurveTo(s * 0.95, 0, 0, s * 0.85);
        ctx.quadraticCurveTo(-s * 0.95, 0, 0, -s * 1.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'clock_gear':
        drawVectorGear(ctx, pt.x, pt.y, Math.max(5, s * 0.95), 6, pt.rot || (time || 0) * 5, pt.color || '#ffd43b');
        break;
      case 'magnet_dipole':
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.fillStyle = '#fa5252';
        ctx.fillRect(-s * 0.9, -s * 0.42, s * 0.9, s * 0.84);
        ctx.fillStyle = '#228be6';
        ctx.fillRect(0, -s * 0.42, s * 0.9, s * 0.84);
        ctx.strokeRect(-s * 0.9, -s * 0.42, s * 1.8, s * 0.84);
        break;
      case 'nova_ray':
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color || '#ffe066';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        drawStar(ctx, 0, 0, s * 1.35, 4);
        ctx.fill();
        ctx.stroke();
        break;
      case 'streak':
        ctx.strokeStyle = pt.color || '#e0f7ff';
        ctx.lineWidth = 3 * lr + 1;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + (pt.vx < 0 ? 1 : -1) * pt.size * lr, pt.y);
        ctx.stroke();
        break;
      case 'star':
        ctx.fillStyle = pt.color || '#ffe066';
        drawStar(ctx, pt.x, pt.y, pt.size * (0.55 + lr * 0.45), 4);
        ctx.fill();
        break;
      default:
        ctx.fillStyle = pt.color || '#f3ebd8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.65 + lr * 0.35), 0, Math.PI * 2);
        ctx.fill();
        break;
    }

    ctx.restore();
  }

  return {
    getStyleConfig: getStyleConfig,
    drawSlash: drawSlash,
    drawProjectile: drawProjectile,
    drawShockwave: drawShockwave,
    drawParticle: drawParticle
  };
})();
