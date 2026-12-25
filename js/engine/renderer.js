/**
 * 동화풍 2D 횡스크롤 캔버스 렌더러 (Steam급 최종판)
 * - 낮/밤 오로라 크로스페이드 + 주기율표 원소별 색감·입자 분위기(10종)
 * - 베이스캠프 4대 거점·꾸미기 장식·연습 허수아비·하데스 보상 문·과학자 축복 제단
 * - 4방향 할로우나이트 검기(좌/우/위/포고), 연쇄 번개, 보스 예고 링, 50원 코인/별조각/영구 머니 드랍
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Renderer = (function () {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStarShape(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.34, y - r * 0.34);
    ctx.closePath();
  }

  var MOTES = [];
  for (var mi = 0; mi < 30; mi++) {
    MOTES.push({
      x: (mi * 131.7) % 1480,
      y: 45 + ((mi * 97.3) % 540),
      r: 2.0 + (mi % 3) * 1.4,
      speedX: 12 + (mi % 5) * 6,
      phase: mi * 0.85
    });
  }

  function drawTiledBg(ctx, img, camera, vw, vh) {
    var tileH = Math.max(vh, 740);
    var aspect = (img.naturalWidth || 16) / Math.max(1, img.naturalHeight || 9);
    var tileW = Math.round(tileH * aspect);
    var scrollX = camera.x * 0.16;
    var drawY = Math.min(0, -camera.y * 0.1);
    var firstTile = Math.floor(scrollX / tileW);
    var startX = -(scrollX - firstTile * tileW);

    for (var tx = startX, tileIdx = firstTile; tx < vw; tx += tileW, tileIdx++) {
      var flip = ((tileIdx % 2) + 2) % 2 === 1;
      ctx.save();
      if (flip) {
        ctx.translate(Math.round(tx + tileW), Math.round(drawY));
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW + 1, tileH);
      } else {
        ctx.drawImage(img, Math.round(tx), Math.round(drawY), tileW + 1, tileH);
      }
      ctx.restore();
    }
  }

  function drawAmbientParticles(ctx, vw, vh, camera, world, time, night) {
    var kind = (world.theme && world.theme.ambientParticle) || 'sun_mote';
    ctx.save();
    for (var i = 0; i < MOTES.length; i++) {
      var m = MOTES[i];
      var spanW = vw + 90;
      var spdMult = kind === 'snow' ? 0.8 : (kind === 'wind_leaf' ? 2.4 : 1.0);
      var mx = ((m.x + time * m.speedX * spdMult - camera.x * 0.28) % spanW + spanW) % spanW - 45;
      var my = kind === 'snow'
        ? ((m.y + time * 42) % (vh + 30)) - 15
        : kind === 'bubble' || kind === 'ember' || kind === 'neon_glow'
          ? (((m.y - time * (kind === 'ember' ? 48 : 26)) % (vh + 30)) + vh + 30) % (vh + 30) - 15
          : kind === 'wind_leaf'
            ? m.y + Math.sin(time * 2.8 + m.phase) * 32
            : m.y + Math.sin(time * 1.4 + m.phase) * 16;
      var blink = 0.5 + 0.5 * Math.sin(time * 2.4 + m.phase);

      if (night > 0.35 || kind === 'firefly') {
        var fa = (0.28 + 0.68 * blink) * Math.max(night, kind === 'firefly' ? 1 : 0);
        var fg = ctx.createRadialGradient(mx, my, 1, mx, my, m.r * 4.2);
        var coreCol = kind === 'neon_glow' ? (i % 2 === 0 ? 'rgba(255, 146, 43, ' : 'rgba(255, 102, 196, ') : 'rgba(255, 248, 160, ';
        fg.addColorStop(0, coreCol + fa + ')');
        fg.addColorStop(0.5, kind === 'neon_glow' ? ('rgba(102, 217, 232, ' + (fa * 0.42) + ')') : ('rgba(148, 245, 190, ' + (fa * 0.42) + ')'));
        fg.addColorStop(1, 'rgba(148, 245, 190, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'bubble') {
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.65 + 0.25 * blink) + ')';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(mx - m.r * 0.9, my - m.r * 0.9, m.r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'ember') {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 146, 43, 0.85)' : 'rgba(255, 224, 102, 0.9)';
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = 'rgba(116, 192, 252, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (kind === 'wind_leaf') {
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(time * 2.5 + m.phase);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(56, 217, 169, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 2.6, m.r * 1.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (kind === 'spark') {
        ctx.strokeStyle = i % 2 === 0 ? '#ffe066' : '#a9e34b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx - 4, my - 4);
        ctx.lineTo(mx + 2, my);
        ctx.lineTo(mx - 2, my + 5);
        ctx.stroke();
      } else if (kind === 'neon_glow') {
        var nc = ['#ff922b', '#ff66c4', '#66d9e8', '#ffe066'][i % 4];
        ctx.fillStyle = nc;
        ctx.globalAlpha = 0.45 + 0.45 * blink;
        drawStarShape(ctx, mx, my, m.r * 2.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (kind === 'crystal' || kind === 'prism' || kind === 'diamond') {
        ctx.fillStyle = kind === 'crystal' ? 'rgba(99, 230, 190, 0.75)' : (kind === 'prism' ? ['#ff8787', '#ffd43b', '#74c0fc', '#63e6be'][i % 4] : 'rgba(231, 245, 255, 0.85)');
        drawStarShape(ctx, mx, my, m.r * 2.4);
        ctx.fill();
      } else {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.58)' : 'rgba(255, 240, 175, 0.58)';
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, camera, vw, vh, world, time, night) {
    if (world.mode !== 'basecamp') {
      var stageBgPath = (AjunGame.Assets.getStageBgPath && AjunGame.Assets.getStageBgPath(world.stageIndex)) || AjunGame.Assets.BG_DAY_PATH;
      var stageImg = AjunGame.Assets.getLoadedImage(stageBgPath) || AjunGame.Assets.getLoadedImage(AjunGame.Assets.BG_DAY_PATH);
      if (stageImg) drawTiledBg(ctx, stageImg, camera, vw, vh);
      else {
        var sbg = ctx.createLinearGradient(0, 0, 0, vh);
        sbg.addColorStop(0, '#7cc6e8');
        sbg.addColorStop(1, '#fff5d6');
        ctx.fillStyle = sbg;
        ctx.fillRect(0, 0, vw, vh);
      }

      if (world.theme && world.theme.skyTint && night < 0.7) {
        ctx.fillStyle = world.theme.skyTint;
        ctx.fillRect(0, 0, vw, vh);
      }

      // 밤 모드에서도 스테이지 고유 배경 랜드마크가 선명히 보이도록 황혼 남색 베일 + 별빛 덧칠
      if (night > 0.01) {
        var nightCol = (world.theme && world.theme.terrainPalette && world.theme.terrainPalette.nightSky) || 'rgba(14, 24, 58, 0.56)';
        ctx.save();
        ctx.globalAlpha = night;
        ctx.fillStyle = nightCol;
        ctx.fillRect(0, 0, vw, vh);
        for (var si = 0; si < 24; si++) {
          var sx = ((si * 173 + 40 - camera.x * 0.06) % (vw + 60) + (vw + 60)) % (vw + 60) - 30;
          var sy = 28 + (si * 67) % 240;
          var tw = 0.5 + 0.5 * Math.sin(time * 2.2 + si * 1.1);
          ctx.fillStyle = si % 3 === 0 ? '#ffe066' : '#fff9db';
          ctx.globalAlpha = night * (0.45 + 0.5 * tw);
          drawStarShape(ctx, sx, sy, 3.2 + (si % 3) * 1.6);
          ctx.fill();
        }
        ctx.restore();
      }
      drawAmbientParticles(ctx, vw, vh, camera, world, time, night);
      return;
    }

    var dayImg = AjunGame.Assets.getLoadedImage(AjunGame.Assets.BG_DAY_PATH);
    var nightImg = AjunGame.Assets.getLoadedImage(AjunGame.Assets.BG_NIGHT_PATH);

    if (dayImg && night < 0.999) drawTiledBg(ctx, dayImg, camera, vw, vh);
    else if (!dayImg && night < 0.999) {
      var sg = ctx.createLinearGradient(0, 0, 0, vh);
      sg.addColorStop(0, '#7cc6e8');
      sg.addColorStop(1, '#fff5d6');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, vw, vh);
    }

    if (night > 0.001 && nightImg) {
      ctx.save();
      ctx.globalAlpha = night;
      drawTiledBg(ctx, nightImg, camera, vw, vh);
      ctx.restore();
    }

    drawAmbientParticles(ctx, vw, vh, camera, world, time, night);
  }

  function drawSoilFill(ctx, img, x, y, w, h) {
    if (!img) return;
    var sx = 32;
    var sw = Math.max(64, img.naturalWidth - 64);
    var sy = Math.round(img.naturalHeight * 0.69);
    var sh = Math.round(img.naturalHeight * 0.22);
    var tileH = 74;
    var tileW = Math.round(tileH * (sw / Math.max(1, sh)));

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalAlpha = 0.72;
    for (var ty = y, row = 0; ty < y + h; ty += tileH - 12, row++) {
      for (var tx = x - (row % 2 === 1 ? 140 : 0), col = 0; tx < x + w; tx += tileW - 14, col++) {
        ctx.save();
        if (col % 2 === 1) {
          ctx.translate(tx + tileW, ty);
          ctx.scale(-1, 1);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, tileW, tileH);
        } else {
          ctx.drawImage(img, sx, sy, sw, sh, tx, ty, tileW, tileH);
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    var glaze = ctx.createLinearGradient(0, y, 0, y + Math.min(260, h));
    glaze.addColorStop(0, 'rgba(180, 119, 67, 0.14)');
    glaze.addColorStop(0.55, 'rgba(138, 86, 44, 0.28)');
    glaze.addColorStop(1, 'rgba(96, 58, 28, 0.48)');
    ctx.fillStyle = glaze;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function drawGroundStrip(ctx, img, x, width, surfaceY, stripH, flipOdd) {
    var aspect = (img.naturalWidth || 1152) / Math.max(1, img.naturalHeight || 241);
    var tileW = Math.round(stripH * aspect);
    var drawY = Math.round(surfaceY - stripH * 0.46);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, drawY - 4, width, stripH + 8);
    ctx.clip();
    for (var tx = x, idx = 0; tx < x + width; tx += tileW - 6, idx++) {
      ctx.save();
      if (flipOdd && idx % 2 === 1) {
        ctx.translate(tx + tileW, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW, stripH);
      } else {
        ctx.drawImage(img, tx, drawY, tileW, stripH);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawThemedSolidBlock(ctx, s, pal) {
    var ink = '#2a201b';
    var isGround = s.kind === 'ground';
    var rad = isGround ? 0 : 12;
    ctx.save();
    var sg = ctx.createLinearGradient(0, s.y + 12, 0, s.y + Math.min(240, s.h));
    sg.addColorStop(0, pal.soilTop);
    sg.addColorStop(1, pal.soilBot);
    ctx.fillStyle = sg;
    if (isGround) {
      ctx.fillRect(s.x, s.y, s.w, s.h);
    } else {
      roundRect(ctx, s.x, s.y, s.w, s.h + 12, rad);
      ctx.fill();
    }

    // 장식 조약돌 / 광맥 / 지층
    ctx.save();
    if (!isGround) {
      roundRect(ctx, s.x, s.y, s.w, s.h + 12, rad);
      ctx.clip();
    }
    var step = 96;
    for (var px = s.x + 28; px < s.x + s.w - 18; px += step) {
      var hash = Math.sin(px * 0.13 + s.y * 0.07);
      var py = s.y + 34 + (Math.abs(hash) * Math.min(72, Math.max(18, s.h - 46)));
      ctx.fillStyle = pal.pebble;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.ellipse(px, py, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isGround && s.h > 140) {
        ctx.beginPath();
        ctx.ellipse(px + 42, py + 62, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 상단 잔디 / 눈 / 암석 / 네온 덮개
    var capH = isGround ? 24 : 22;
    ctx.fillStyle = pal.grassTop;
    ctx.fillRect(s.x, s.y, s.w, capH);
    ctx.fillStyle = pal.grassHi;
    ctx.fillRect(s.x, s.y, s.w, 8);
    // 톱니/물결 스캘럽
    ctx.fillStyle = pal.grassTop;
    for (var sx = s.x; sx < s.x + s.w; sx += 34) {
      ctx.beginPath();
      ctx.arc(sx + 17, s.y + capH - 1, 14, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + capH + 10);
    for (var wx = s.x; wx < s.x + s.w; wx += 34) {
      ctx.arc(wx + 17, s.y + capH - 1, 14, Math.PI, 0, true);
    }
    ctx.restore();

    // 만화 외곽선
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    if (isGround) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + 1.5);
      ctx.lineTo(s.x + s.w, s.y + 1.5);
      ctx.stroke();
    } else {
      roundRect(ctx, s.x, s.y, s.w, s.h + 8, rad);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.x + 2, s.y + 22);
      ctx.lineTo(s.x + s.w - 2, s.y + 22);
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawThemedPlatform(ctx, p, pal) {
    var ink = '#2a201b';
    var style = p.style || 'wood';
    var topCol = pal ? pal.platWood : '#c98849';
    var hiCol = pal ? pal.platWoodHi : '#eab575';
    if (style === 'moss' || style === 'crystal' || style === 'neon' || style === 'lab' || style === 'stone') {
      topCol = pal ? pal.platAlt : '#40c057';
      hiCol = pal ? pal.platAltHi : '#8ce99a';
    } else if (style === 'cloud' || style === 'snow' || style === 'glass') {
      topCol = pal ? pal.platWood : '#f1f8ff';
      hiCol = pal ? pal.platWoodHi : '#ffffff';
    }

    // 움직이는 발판 가이드 레일
    if (p.moving) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 243, 191, 0.72)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      if (p.moving.axis === 'y') {
        ctx.moveTo(p.moving.baseX + p.w / 2, p.moving.baseY - p.moving.range + p.h / 2);
        ctx.lineTo(p.moving.baseX + p.w / 2, p.moving.baseY + p.moving.range + p.h / 2);
      } else {
        ctx.moveTo(p.moving.baseX + p.w / 2 - p.moving.range, p.moving.baseY + p.h / 2);
        ctx.lineTo(p.moving.baseX + p.w / 2 + p.moving.range, p.moving.baseY + p.h / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    // 그림자
    ctx.fillStyle = 'rgba(42, 32, 27, 0.28)';
    roundRect(ctx, p.x + 2, p.y + 5, p.w, p.h, 11);
    ctx.fill();

    if (style === 'cloud') {
      ctx.fillStyle = topCol;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      roundRect(ctx, p.x, p.y, p.w, p.h + 4, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hiCol;
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.24, p.y + 9, 13, Math.PI, 0);
      ctx.arc(p.x + p.w * 0.5, p.y + 6, 17, Math.PI, 0);
      ctx.arc(p.x + p.w * 0.76, p.y + 9, 13, Math.PI, 0);
      ctx.fill();
    } else if (style === 'neon') {
      ctx.fillStyle = '#2d1a5e';
      roundRect(ctx, p.x, p.y, p.w, p.h, 9);
      ctx.fill();
      ctx.fillStyle = hiCol;
      roundRect(ctx, p.x + 2, p.y + 2, p.w - 4, 8, 5);
      ctx.fill();
      ctx.fillStyle = topCol;
      roundRect(ctx, p.x + 8, p.y + p.h - 7, p.w - 16, 4, 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      roundRect(ctx, p.x, p.y, p.w, p.h, 9);
      ctx.stroke();
    } else if (style === 'glass') {
      ctx.fillStyle = 'rgba(197, 246, 250, 0.85)';
      roundRect(ctx, p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, p.x + 4, p.y + 3, p.w - 8, 6, 3);
      ctx.fill();
      ctx.strokeStyle = '#0b7285';
      ctx.lineWidth = 3;
      roundRect(ctx, p.x, p.y, p.w, p.h, 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x + 22, p.y + 22); ctx.lineTo(p.x + 36, p.y + 4);
      ctx.moveTo(p.x + p.w - 42, p.y + 22); ctx.lineTo(p.x + p.w - 28, p.y + 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = topCol;
      roundRect(ctx, p.x, p.y, p.w, p.h, 10);
      ctx.fill();
      ctx.fillStyle = hiCol;
      roundRect(ctx, p.x + 3, p.y + 2.5, p.w - 6, 8, 5);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      roundRect(ctx, p.x, p.y, p.w, p.h, 10);
      ctx.stroke();
      // 리벳 / 못 디테일
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(p.x + 14, p.y + p.h * 0.62, 2.5, 0, Math.PI * 2);
      ctx.arc(p.x + p.w - 14, p.y + p.h * 0.62, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.moving) {
      var mx = p.x + p.w / 2;
      var my = p.y + p.h / 2 + 2;
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSolidsAndPlatforms(ctx, world) {
    var wp = AjunGame.Assets.WORLD_PATHS;
    var pal = world.theme && world.theme.terrainPalette;
    var useThemed = world.mode !== 'basecamp' && world.stageIndex > 0 && pal;

    if (useThemed) {
      world.solids.forEach(function (s) { drawThemedSolidBlock(ctx, s, pal); });
      world.platforms.forEach(function (p) { drawThemedPlatform(ctx, p, pal); });
      return;
    }

    var groundImg = AjunGame.Assets.getLoadedImage(wp.groundStrip);
    var woodImg = AjunGame.Assets.getLoadedImage(wp.platformWood);
    var mossImg = AjunGame.Assets.getLoadedImage(wp.platformMoss);

    world.solids.forEach(function (s) {
      if (s.kind === 'ground') {
        var dg = ctx.createLinearGradient(0, s.y + 18, 0, s.y + 240);
        dg.addColorStop(0, '#b47743');
        dg.addColorStop(1, '#7a4c25');
        ctx.fillStyle = dg;
        ctx.fillRect(s.x, s.y + 18, s.w, s.h);
        if (groundImg) {
          drawSoilFill(ctx, groundImg, s.x, s.y + 52, s.w, s.h - 40);
          drawGroundStrip(ctx, groundImg, s.x, s.w, s.y, 134, true);
        }
      } else {
        ctx.save();
        roundRect(ctx, s.x, s.y + 10, s.w, s.h + 10, 12);
        ctx.clip();
        ctx.fillStyle = '#a86f3e';
        ctx.fillRect(s.x, s.y + 10, s.w, s.h + 10);
        if (groundImg) drawSoilFill(ctx, groundImg, s.x, s.y + 20, s.w, s.h + 6);
        ctx.restore();
        if (groundImg) {
          ctx.save();
          roundRect(ctx, s.x - 10, s.y - 44, s.w + 20, 92, 12);
          ctx.clip();
          drawGroundStrip(ctx, groundImg, s.x - 12, s.w + 24, s.y, 112, false);
          ctx.restore();
        }
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 3;
        roundRect(ctx, s.x, s.y + 2, s.w, s.h + 6, 10);
        ctx.stroke();
      }
    });

    world.platforms.forEach(function (p) {
      if (p.moving) {
        drawThemedPlatform(ctx, p, pal);
        return;
      }
      var img = p.style === 'moss' ? mossImg : woodImg;
      if (img) {
        var drawW = p.w + (p.style === 'moss' ? 28 : 30);
        var drawH = Math.round(drawW * (img.naturalHeight / Math.max(1, img.naturalWidth)));
        var drawX = Math.round(p.x + p.w / 2 - drawW / 2);
        var drawY = p.style === 'moss' ? Math.round(p.y - drawH * 0.24) : Math.round(p.y - drawH * 0.08);
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      } else {
        drawThemedPlatform(ctx, p, pal);
      }
    });
  }

  function drawPillLabel(ctx, x, y, text, sub, highlight, accentColor) {
    ctx.save();
    var showSub = Boolean(sub && highlight);
    ctx.font = '800 13.5px "Jua", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", "Malgun Gothic", sans-serif';
    var cleanText = String(text || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
    var w = Math.max(ctx.measureText(cleanText).width + 40, 100);
    var h = 32;
    var rx = x - w / 2;
    var ry = y - h / 2;
    ctx.globalAlpha = highlight ? 1.0 : 0.96;

    // 1. 단단한 입체 그림자
    ctx.fillStyle = 'rgba(30, 18, 10, 0.65)';
    roundRect(ctx, rx + 2, ry + 4, w, h, 8);
    ctx.fill();

    // 2. 따뜻한 나무 간판 베젤 (호두나무 테두리 + 꿀참나무 판넬)
    ctx.fillStyle = highlight ? '#8d5524' : '#6e4223';
    roundRect(ctx, rx, ry, w, h, 8);
    ctx.fill();

    // 3. 안쪽 양피지 명판
    ctx.fillStyle = highlight ? '#fff4cc' : '#fbf1d7';
    roundRect(ctx, rx + 4, ry + 4, w - 8, h - 8, 5);
    ctx.fill();

    // 4. 상단 광택 & 하단 셰이드
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    roundRect(ctx, rx + 6, ry + 5, w - 12, 5, 3);
    ctx.fill();

    // 5. 네 모서리 황동 못
    ctx.fillStyle = accentColor || '#f4c44e';
    ctx.strokeStyle = '#2a1e17';
    ctx.lineWidth = 1.2;
    [[rx + 7, ry + 8], [rx + w - 7, ry + 8], [rx + 7, ry + h - 8], [rx + w - 7, ry + h - 8]].forEach(function (pt) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 6. 진한 잉크 외곽선
    ctx.strokeStyle = '#2a1e17';
    ctx.lineWidth = highlight ? 2.8 : 2.3;
    roundRect(ctx, rx, ry, w, h, 8);
    ctx.stroke();

    // 7. 따뜻한 진갈색 텍스트
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2f1c0e';
    ctx.fillText(cleanText, x, y + 1);

    // 가까이 갔을 때 황동 리본 상호작용 태그
    if (showSub) {
      ctx.font = '800 10.5px "Jua", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
      var pw = ctx.measureText(sub).width + 20;
      var py = y + h / 2 + 13;
      ctx.fillStyle = 'rgba(30, 18, 10, 0.65)';
      roundRect(ctx, x - pw / 2 + 1, py - 8, pw, 19, 9);
      ctx.fill();
      ctx.fillStyle = accentColor || '#f4c44e';
      roundRect(ctx, x - pw / 2, py - 9, pw, 19, 9);
      ctx.fill();
      ctx.strokeStyle = '#2a1e17';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#2a1e17';
      ctx.fillText(sub, x, py + 0.5);
    }
    ctx.restore();
  }

  function drawBasecampStations(ctx, world, player, time) {
    var wp = AjunGame.Assets.WORLD_PATHS;
    // 꾸미기 소품 먼저 (뒤편)
    (world.campDecos || []).forEach(function (dc) {
      var img = AjunGame.Assets.getLoadedImage(dc.assetPath);
      if (img) {
        var h = 96;
        var w = Math.round(h * (img.naturalWidth / Math.max(1, img.naturalHeight)));
        ctx.drawImage(img, Math.round(dc.x - w / 2), Math.round(dc.y - h + 8), w, h);
      }
    });

    // 고정 거점 5종
    (world.stations || []).forEach(function (st) {
      var img = AjunGame.Assets.getLoadedImage(wp[st.assetKey]);
      var drawH = st.id === 'depart' ? 190 : st.id === 'characters' ? 168 : st.id === 'mirror' ? 148 : 112;
      if (img) {
        var drawW = Math.round(drawH * (img.naturalWidth / Math.max(1, img.naturalHeight)));
        if (st.id === 'inventory' || st.id === 'depart' || st.id === 'mirror') {
          var gc = st.id === 'mirror' ? 'rgba(116,192,252,0.34)' : 'rgba(235,190,92,0.30)';
          var gr = st.id === 'depart' ? 130 : 96;
          var gg = ctx.createRadialGradient(st.x, st.y - drawH * 0.45, 10, st.x, st.y - drawH * 0.45, gr);
          gg.addColorStop(0, gc);
          gg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(st.x, st.y - drawH * 0.45, gr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.drawImage(img, Math.round(st.x - drawW / 2), Math.round(st.y - drawH + 10), drawW, drawH);

        // 모닥불 불티
        if (st.id === 'inventory') {
          for (var ei = 0; ei < 7; ei++) {
            var ep = (time * 0.65 + ei * 0.14) % 1;
            var ex = st.x + Math.sin(time * 4 + ei * 2) * 18 * ep;
            var ey = st.y - 44 - ep * 74;
            ctx.fillStyle = ei % 2 === 0 ? 'rgba(255,212,59,' + (1 - ep) + ')' : 'rgba(255,146,43,' + (1 - ep) + ')';
            ctx.beginPath();
            ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      var near = Math.abs((player.x + player.w / 2) - st.x) < 92;
      if (!world.hideLabels) {
        var iLbl = (AjunGame.Input && AjunGame.Input.getBindingLabel) ? AjunGame.Input.getBindingLabel('interact', 2) : 'F';
        drawPillLabel(
          ctx,
          st.x,
          st.y - drawH - 22,
          st.label,
          near ? ('[' + iLbl + '] 열기 · 탭') : null,
          near,
          st.id === 'depart' ? '#6ac08b' : '#d4a64c'
        );
      }
    });
  }

  function drawDoorEmblem(ctx, key, cx, cy, col) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = '#2a201b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col || '#845ef7';
    ctx.strokeStyle = '#2a201b';
    ctx.lineWidth = 2;
    if (key === 'star') {
      drawStarShape(ctx, 0, 0, 11);
      ctx.fill();
      ctx.stroke();
    } else if (key === 'gem') {
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(9, -1); ctx.lineTo(0, 10); ctx.lineTo(-9, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (key === 'flask') {
      ctx.beginPath();
      ctx.moveTo(-4, -9); ctx.lineTo(4, -9); ctx.lineTo(4, -2); ctx.lineTo(9, 8); ctx.lineTo(-9, 8); ctx.lineTo(-4, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (key === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(2, -11); ctx.lineTo(-7, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 11); ctx.lineTo(7, -1); ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (key === 'shop') {
      ctx.beginPath();
      ctx.rect(-8, -3, 16, 11);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, -3); ctx.arc(0, -3, 5, Math.PI, 0);
      ctx.stroke();
    } else {
      // boss crown
      ctx.beginPath();
      ctx.moveTo(-9, 6); ctx.lineTo(-9, -5); ctx.lineTo(-3, 1); ctx.lineTo(0, -8); ctx.lineTo(3, 1); ctx.lineTo(9, -5); ctx.lineTo(9, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWorldProps(ctx, world, time) {
    (world.props || []).forEach(function (pr) {
      if (pr.broken) return;
      var cx = pr.x + pr.w / 2;
      var by = pr.y + pr.h;
      ctx.save();
      if (pr.kind === 'wind_updraft') {
        var wg = ctx.createLinearGradient(0, pr.y, 0, by);
        wg.addColorStop(0, 'rgba(165, 216, 255, 0)');
        wg.addColorStop(0.5, 'rgba(116, 192, 252, 0.25)');
        wg.addColorStop(1, 'rgba(208, 235, 255, 0.48)');
        ctx.fillStyle = wg;
        ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (var wi = 0; wi < 4; wi++) {
          var wp = (time * 1.4 + wi * 0.25) % 1;
          var wy = by - wp * pr.h;
          var wx = pr.x + 14 + wi * 19 + Math.sin(time * 6 + wi) * 6;
          ctx.beginPath();
          ctx.moveTo(wx, wy + 24);
          ctx.lineTo(wx, wy - 10);
          ctx.stroke();
        }
      } else if (pr.kind === 'charge_pad') {
        var col = pr.color || '#94d82d';
        ctx.fillStyle = '#2a201b';
        roundRect(ctx, pr.x, pr.y + 4, pr.w, pr.h, 6);
        ctx.fill();
        ctx.fillStyle = col;
        roundRect(ctx, pr.x + 4, pr.y, pr.w - 8, pr.h - 2, 6);
        ctx.fill();
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 0.35 + Math.sin(time * 6) * 0.18;
        ctx.fillStyle = '#fffdf6';
        ctx.fillRect(pr.x + 10, pr.y - 26, pr.w - 20, 24);
      } else if (pr.kind === 'bounce_pad') {
        var sq = 1 - pr.squash * 0.35;
        ctx.translate(cx, by);
        ctx.scale(1 + pr.squash * 0.28, sq);
        // 줄기
        ctx.fillStyle = '#fff3bf';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.6;
        roundRect(ctx, -16, -16, 32, 16, 6);
        ctx.fill();
        ctx.stroke();
        // 탄력 버섯 갓
        ctx.fillStyle = '#ff922b';
        ctx.beginPath();
        ctx.ellipse(0, -16, 34, 15, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffdf6';
        ctx.beginPath();
        ctx.arc(-14, -22, 4.5, 0, Math.PI * 2);
        ctx.arc(0, -25, 5, 0, Math.PI * 2);
        ctx.arc(14, -22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'helium_balloon') {
        var bc = pr.color || '#74c0fc';
        ctx.translate(cx, pr.y + pr.h / 2);
        if (pr.squash > 0) ctx.scale(1 + pr.squash * 0.25, 1 - pr.squash * 0.22);
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.quadraticCurveTo(8, 36, -4, 48);
        ctx.stroke();
        ctx.fillStyle = pr.hitFlash > 0 ? '#fffdf6' : bc;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(-8, -10, 6, 10, -0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'crate') {
        ctx.fillStyle = pr.hitFlash > 0 ? '#fffdf6' : '#d09b5c';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 3;
        roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pr.x + 6, pr.y + 6); ctx.lineTo(pr.x + pr.w - 6, pr.y + pr.h - 6);
        ctx.moveTo(pr.x + pr.w - 6, pr.y + 6); ctx.lineTo(pr.x + 6, pr.y + pr.h - 6);
        ctx.strokeStyle = '#7c4d21';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      } else if (pr.kind === 'crystal_ore' || pr.kind === 'spark_crystal') {
        var cc = pr.kind === 'spark_crystal' ? (pr.color || '#ff6b6b') : (pr.color || '#38d9a9');
        ctx.translate(cx, by);
        ctx.fillStyle = pr.hitFlash > 0 ? '#fffdf6' : cc;
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(-14, -pr.h * 0.72);
        ctx.lineTo(0, -pr.h);
        ctx.lineTo(15, -pr.h * 0.65);
        ctx.lineTo(20, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (pr.kind === 'spark_crystal') {
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, -pr.h * 0.55, 18 + Math.sin(time * 12) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  function drawChamberObjects(ctx, world, player, time) {
    var wp = AjunGame.Assets.WORLD_PATHS;
    var iLbl = (AjunGame.Input && AjunGame.Input.getBindingLabel) ? AjunGame.Input.getBindingLabel('interact', 1) : 'F';

    // 1. 과학자 축복 제단 (보상 방 클리어 후)
    if (world.rewardPedestal && !world.rewardPedestal.claimed) {
      var ped = world.rewardPedestal;
      var pImg = AjunGame.Assets.getLoadedImage(wp.boonPedestal);
      var bob = Math.sin(time * 3.5) * 6;
      if (pImg) {
        ctx.drawImage(pImg, ped.x - 58, ped.y - 118 + bob * 0.3, 116, 118);
      }
      var nearP = Math.abs((player.x + player.w / 2) - ped.x) < 100;
      drawPillLabel(ctx, ped.x, ped.y - 142, ped.label || '과학자의 축복!', nearP ? ('[' + iLbl + '] / 탭해서 3택 1 열기!') : '빛나는 제단에 다가가세요', true, '#845ef7');
    }

    // 2. 숲속 상점 수레
    if (world.shopCart) {
      var sc = world.shopCart;
      var fImg = AjunGame.Assets.getLoadedImage(wp.campCampfire);
      var cImg = AjunGame.Assets.getLoadedImage(wp.campCrate);
      if (fImg) ctx.drawImage(fImg, sc.x - 108, sc.y - 88, 92, 92);
      if (cImg) ctx.drawImage(cImg, sc.x - 36, sc.y - 86, 86, 86);
      var nearS = Math.abs((player.x + player.w / 2) - sc.x) < 120;
      drawPillLabel(ctx, sc.x - 18, sc.y - 122, sc.label, nearS ? ('[' + iLbl + '] / 탭해서 상점 · 체력 회복!') : '쉬어가는 안전 쉼터', nearS, '#e67700');
    }

    // 3. 하데스식 보상 선택 문 (벡터 엠블럼!)
    (world.doors || []).forEach(function (door) {
      var dImg = AjunGame.Assets.getLoadedImage(wp.hadesDoor);
      ctx.save();
      if (!door.unlocked) ctx.globalAlpha = 0.42;
      if (door.unlocked) {
        var gg = ctx.createRadialGradient(door.x, door.y - 68, 12, door.x, door.y - 68, 94);
        gg.addColorStop(0, door.color + '88');
        gg.addColorStop(1, door.color + '00');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(door.x, door.y - 68, 94, 0, Math.PI * 2);
        ctx.fill();
      }
      if (dImg) ctx.drawImage(dImg, door.x - 62, door.y - 132, 124, 134);
      drawDoorEmblem(ctx, door.iconKey || 'flask', door.x, door.y - 78, door.color);
      ctx.restore();

      var nearD = door.unlocked && Math.abs((player.x + player.w / 2) - door.x) < 82;
      drawPillLabel(
        ctx,
        door.x,
        door.y - 156,
        door.label,
        door.unlocked ? (nearD ? ('[' + iLbl + '] / 탭해서 들어가기!') : '열림!') : '몬스터 처치 시 개방',
        nearD,
        door.color
      );
    });

    // 4. 보스 클리어 후 포털
    (world.stagePortals || []).forEach(function (pt) {
      var dImg = AjunGame.Assets.getLoadedImage(wp.hadesDoor);
      var gg = ctx.createRadialGradient(pt.x, pt.y - 72, 12, pt.x, pt.y - 72, 110);
      gg.addColorStop(0, pt.color + '99');
      gg.addColorStop(1, pt.color + '00');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - 72, 110, 0, Math.PI * 2);
      ctx.fill();
      if (dImg) ctx.drawImage(dImg, pt.x - 68, pt.y - 144, 136, 146);
      var near = Math.abs((player.x + player.w / 2) - pt.x) < 92;
      drawPillLabel(ctx, pt.x, pt.y - 168, pt.label, near ? ('[' + iLbl + '] / 탭해서 이동!') : pt.sub, near, pt.color);
    });
  }

  function drawLootDrops(ctx, lootItems, time) {
    lootItems.forEach(function (it) {
      var bob = Math.sin(time * 6 + it.bobPhase) * 4;
      var x = it.x;
      var y = it.y + bob;
      ctx.save();
      if (it.kind === 'coin') {
        ctx.fillStyle = '#ffd43b';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c3a0d';
        ctx.font = '900 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.amount >= 50 ? '50' : 'C', x, y + 0.5);
      } else if (it.kind === 'star') {
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.4;
        drawStarShape(ctx, x, y, 15);
        ctx.fill();
        ctx.stroke();
      } else if (it.kind === 'gem') {
        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y - 14);
        ctx.lineTo(x + 12, y - 2);
        ctx.lineTo(x, y + 14);
        ctx.lineTo(x - 12, y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (it.kind === 'heart') {
        ctx.fillStyle = '#ff6b6b';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.bezierCurveTo(x - 14, y, x - 14, y - 12, x, y - 4);
        ctx.bezierCurveTo(x + 14, y - 12, x + 14, y, x, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (it.kind === 'soul') {
        ctx.fillStyle = '#74c0fc';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffdf6';
        drawStarShape(ctx, x, y, 6);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fff3bf';
        ctx.strokeStyle = '#2a201b';
        ctx.lineWidth = 2.4;
        roundRect(ctx, x - 12, y - 12, 24, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e85d56';
        ctx.fillRect(x - 2.5, y - 12, 5, 24);
        ctx.fillRect(x - 12, y - 2.5, 24, 5);
      }
      ctx.restore();
    });
  }

  function drawParryOrb(ctx, x, y, radius, time) {
    ctx.save();
    ctx.translate(x, y);
    var gg = ctx.createRadialGradient(0, 0, 2, 0, 0, radius + 11);
    gg.addColorStop(0, 'rgba(255, 102, 196, 0.9)');
    gg.addColorStop(1, 'rgba(255, 102, 196, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff66c4';
    ctx.strokeStyle = '#fffdf6';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(time * 5);
    ctx.fillStyle = '#fffdf6';
    drawStarShape(ctx, 0, 0, radius * 0.72);
    ctx.fill();
    ctx.restore();
  }

  function drawSlashVfx(ctx, player, time) {
    if (!player.slashVfx) return;
    if (AjunGame.CharVfx && AjunGame.CharVfx.drawSlash) {
      AjunGame.CharVfx.drawSlash(ctx, player, time);
      return;
    }
    var sv = player.slashVfx;
    var prog = 1 - sv.timer / sv.duration;
    var alpha = Math.max(0, 1 - Math.pow(prog, 1.35));
    var dir = sv.dir || 'side';
    var cx = player.x + player.w / 2 + (dir === 'side' ? sv.facing * 20 : 0);
    var cy = player.y + player.h / 2 + (dir === 'down' ? 44 : dir === 'up' ? -44 : -4);

    var outer = sv.color || (player.character && player.character.primaryColor) || '#ff875c';
    var inner = (player.character && player.character.accentColor) || '#fff8d2';
    var isFin = sv.combo === 2 && dir === 'side';
    var radius = (isFin ? 72 : 58) + (sv.radiusBonus || 0) + prog * 18;
    var thick = (isFin ? 26 : 19) * (1 - prog * 0.5);
    var startA = -1.35;
    var endA = 1.25;
    if (isFin) { startA = -1.75; endA = 1.75; }

    ctx.save();
    ctx.translate(cx, cy);
    if (dir === 'down') ctx.rotate(Math.PI / 2);
    else if (dir === 'up') ctx.rotate(-Math.PI / 2);
    else ctx.scale(sv.facing, 1);

    var steps = 14;
    var outerPts = [], innerPts = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = startA + (endA - startA) * t;
      var taper = Math.sin(t * Math.PI);
      outerPts.push({ x: Math.cos(a) * (radius + thick * 0.45 * taper) - 8, y: Math.sin(a) * (radius + thick * 0.45 * taper) });
      innerPts.push({ x: Math.cos(a) * (radius - thick * 0.85 * taper) - 8, y: Math.sin(a) * (radius - thick * 0.85 * taper) });
    }
    ctx.globalAlpha = alpha * 0.92;
    var grad = ctx.createRadialGradient(-8, 0, Math.max(8, radius - thick), -8, 0, radius + thick);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.55, '#fffdf4');
    grad.addColorStop(1, isFin ? '#ffd43b' : outer);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(outerPts[0].x, outerPts[0].y);
    for (var j = 1; j < outerPts.length; j++) ctx.lineTo(outerPts[j].x, outerPts[j].y);
    for (var k = innerPts.length - 1; k >= 0; k--) ctx.lineTo(innerPts[k].x, innerPts[k].y);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = sv.isCharge ? 3.4 : 2.4;
    ctx.strokeStyle = sv.isCharge ? '#2a201b' : outer;
    ctx.stroke();
    ctx.restore();
  }

  function render(ctx, vw, vh, camera, world, player, time, timeState) {
    var night = timeState ? timeState.getNightFactor() : 0;
    drawBackdrop(ctx, camera, vw, vh, world, time, night);

    ctx.save();
    // 카메라 줌 & 방향성 펀치 적용
    var zoom = camera.zoom || 1;
    if (Math.abs(zoom - 1) > 0.001) {
      ctx.translate(vw * 0.5, vh * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-vw * 0.5, -vh * 0.5);
    }
    ctx.translate(
      Math.round(-camera.x + camera.shakeOffsetX + (camera.punchX || 0)),
      Math.round(-camera.y + camera.shakeOffsetY + (camera.punchY || 0))
    );

    drawSolidsAndPlatforms(ctx, world);

    // 꽃 장식 (초원인 베이스캠프 및 1번 수소 들판에만 표시)
    var flowerImg = AjunGame.Assets.getLoadedImage(AjunGame.Assets.WORLD_PATHS.flowersTuft);
    if (flowerImg && (world.mode === 'basecamp' || world.stageIndex === 0)) {
      (world.decorations || []).forEach(function (d, idx) {
        if (world.mode === 'basecamp' && d.x < 920) return;
        var fw = Math.round(62 * d.scale);
        var fh = Math.round(fw * (flowerImg.naturalHeight / Math.max(1, flowerImg.naturalWidth)));
        ctx.save();
        ctx.translate(Math.round(d.x), Math.round(d.y + 8));
        if (idx % 2 === 1) ctx.scale(-1, 1);
        ctx.drawImage(flowerImg, -fw / 2, -fh, fw, fh);
        ctx.restore();
      });
    }

    // 인터랙티브 프롭 (상자 / 광맥 / 버섯 / 풍선 / 상승기류 / 충전판 / 스파크 수정)
    drawWorldProps(ctx, world, time);

    // 표지판
    var signImg = AjunGame.Assets.getLoadedImage(AjunGame.Assets.WORLD_PATHS.signpost);
    (world.signs || []).forEach(function (sg) {
      if (signImg && !sg.hidePost) ctx.drawImage(signImg, sg.x - 28, sg.y - 68, 56, 74);
      if (!world.hideLabels) drawPillLabel(ctx, sg.x, sg.y - 84 + (sg.labelYOffset || 0), sg.text, null, false);
    });

    // 연습 허수아비 + 라이브 콤보/데미지 계기판
    var scImg = AjunGame.Assets.getLoadedImage(AjunGame.Assets.WORLD_PATHS.scarecrow);
    (world.dummies || []).forEach(function (d) {
      ctx.save();
      ctx.translate(d.x + d.w / 2, d.y + d.h + 6);
      ctx.rotate(d.tilt);
      if (scImg) ctx.drawImage(scImg, -46, -104, 92, 104);
      ctx.restore();
      if (d.comboCount > 0 && !world.hideLabels) {
        drawPillLabel(ctx, d.x + d.w / 2, d.y - 26, d.comboCount + '연타 · ' + d.totalDmg + '피해', null, true, '#ff922b');
      }
    });

    // 밤 달빛 오버레이
    if (night > 0.01) {
      ctx.fillStyle = 'rgba(18, 34, 72, ' + (0.22 * night) + ')';
      ctx.fillRect(camera.x - 40, camera.y - 40, vw + 80, vh + 80);
    }

    if (world.mode === 'basecamp') {
      drawBasecampStations(ctx, world, player, time);
    } else {
      drawChamberObjects(ctx, world, player, time);
    }

    // 드랍 전리품
    if (AjunGame.Loot) drawLootDrops(ctx, AjunGame.Loot.getAll(), time);

    // 몬스터 (소환 포탈 · 10종 고유 예고 · 가시 방어 · 기절 별 · 개구리 혀 · 핑크 패리 투사체 · 수정 충격파)
    if (AjunGame.Monsters) {
      AjunGame.Monsters.getAll().forEach(function (m) {
        var mcx = m.x + m.w / 2;
        var mcy = m.y + m.h / 2;
        var id = m.data.id;

        if (m.spawnDelay > 0) {
          ctx.save();
          var sr = 18 + Math.sin(time * 18) * 6;
          ctx.fillStyle = 'rgba(132, 94, 247, 0.28)';
          ctx.strokeStyle = m.data.primaryColor || '#ffd43b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(mcx, mcy + 8, sr * 1.4, sr * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          return;
        }

        ctx.fillStyle = 'rgba(30,20,10,0.22)';
        ctx.beginPath();
        ctx.ellipse(mcx, world.groundY + 2, m.w * 0.45, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (m.telegraphTimer > 0) {
          ctx.save();
          if (id === 'acorn_boar' || m.telegraphKind === 'charge') {
            ctx.strokeStyle = '#ff5252';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(mcx, mcy + 8);
            ctx.lineTo(mcx + m.facing * 92, mcy + 8);
            ctx.stroke();
            ctx.fillStyle = '#ffe066';
            ctx.font = '900 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('!!', mcx, m.y - 16);
          } else if (id === 'bouncy_frog' && m.telegraphKind === 'tongue') {
            ctx.strokeStyle = 'rgba(247, 131, 172, 0.72)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.moveTo(mcx, mcy);
            ctx.lineTo(mcx + m.facing * m.tongueMaxLen, mcy);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (id === 'moon_owl') {
            ctx.strokeStyle = '#ffd43b';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.arc(player.x + player.w / 2, player.y + player.h / 2, 26 + Math.sin(time * 24) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (id === 'lantern_bat') {
            var lg = ctx.createRadialGradient(mcx, mcy + 12, 4, mcx, mcy + 12, 42);
            lg.addColorStop(0, 'rgba(255, 212, 59, 0.75)');
            lg.addColorStop(1, 'rgba(255, 146, 43, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(mcx, mcy + 12, 42, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === 'crystal_bear') {
            ctx.strokeStyle = '#38d9a9';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(mcx, world.groundY, 54 + Math.sin(time * 22) * 6, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (id === 'shadow_wolf') {
            ctx.strokeStyle = '#9775fa';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(mcx, mcy + 4, m.w * 0.65, m.h * 0.56, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (id === 'starlight_stag') {
            ctx.strokeStyle = '#74c0fc';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 4]);
            ctx.beginPath();
            ctx.arc(mcx, mcy - 12, m.w * 0.62 + Math.sin(time * 26) * 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            ctx.strokeStyle = id === 'leaf_fox' ? '#51cf66' : '#ff6b6b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(mcx, mcy, m.w * 0.62 + Math.sin(time * 28) * 4, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (m.guardTimer > 0) {
          ctx.save();
          ctx.translate(mcx, mcy);
          ctx.fillStyle = '#adb5bd';
          ctx.strokeStyle = '#343a40';
          ctx.lineWidth = 1.6;
          for (var si = 0; si < 9; si++) {
            var sang = Math.PI + (si / 8) * Math.PI;
            var r0 = m.w * 0.44;
            var r1 = m.w * 0.8 + Math.sin(time * 18 + si) * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sang - 0.14) * r0, Math.sin(sang - 0.14) * r0);
            ctx.lineTo(Math.cos(sang) * r1, Math.sin(sang) * r1);
            ctx.lineTo(Math.cos(sang + 0.14) * r0, Math.sin(sang + 0.14) * r0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        if (m.shadowAlpha < 0.99) ctx.globalAlpha = m.shadowAlpha;
        if (Math.abs(m.rollAngle) > 0.01) {
          ctx.translate(mcx, mcy);
          ctx.rotate(m.rollAngle);
          ctx.translate(-mcx, -mcy);
        }
        AjunGame.Assets.drawMonsterSprite(ctx, m, time);
        ctx.restore();

        if (m.tongueTimer > 0) {
          var tp = Math.sin((m.tongueTimer / 0.30) * Math.PI);
          var tLen = m.tongueMaxLen * tp;
          var tx = mcx + m.facing * tLen;
          ctx.save();
          ctx.strokeStyle = '#f06595';
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mcx + m.facing * 12, mcy);
          ctx.lineTo(tx, mcy);
          ctx.stroke();
          ctx.fillStyle = '#fcc2d7';
          ctx.beginPath();
          ctx.arc(tx, mcy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (m.stunTimer > 0) {
          ctx.save();
          for (var di = 0; di < 3; di++) {
            var dang = time * 8 + di * (Math.PI * 2 / 3);
            ctx.fillStyle = '#ffe066';
            ctx.strokeStyle = '#2a201b';
            ctx.lineWidth = 1.4;
            drawStarShape(ctx, mcx + Math.cos(dang) * 22, m.y - 12 + Math.sin(dang) * 6, 6);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // 물리 상태이상 표시: 화상(히트랩터) / 대전(또르) / 시간차 메아리(티모스)
        if (m.burnTimer > 0) {
          ctx.save();
          for (var bfi = 0; bfi < 2; bfi++) {
            var bfx = mcx + (bfi === 0 ? -16 : 16) + Math.sin(time * 14 + bfi * 2) * 3;
            var bfy = m.y + m.h * 0.28 + Math.cos(time * 12 + bfi) * 5;
            ctx.fillStyle = bfi === 0 ? '#ff6b6b' : '#ff922b';
            ctx.strokeStyle = '#2a201b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(bfx, bfy - 10);
            ctx.quadraticCurveTo(bfx + 7, bfy, bfx, bfy + 6);
            ctx.quadraticCurveTo(bfx - 7, bfy, bfx, bfy - 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
        if (m.chargedTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          var cz = Math.sin(time * 30) * 5;
          ctx.moveTo(mcx - m.w * 0.52, mcy - 10 + cz);
          ctx.lineTo(mcx - m.w * 0.62, mcy);
          ctx.lineTo(mcx - m.w * 0.46, mcy + 6);
          ctx.moveTo(mcx + m.w * 0.52, mcy - 8 - cz);
          ctx.lineTo(mcx + m.w * 0.62, mcy + 2);
          ctx.lineTo(mcx + m.w * 0.46, mcy + 8);
          ctx.stroke();
          ctx.restore();
        }
        if (player.timeEchoes && player.timeEchoes.length) {
          for (var tei = 0; tei < player.timeEchoes.length; tei++) {
            var te = player.timeEchoes[tei];
            if (te.target !== m) continue;
            var tep = Math.max(0, 1 - te.timer / (te.maxTimer || 0.55));
            ctx.save();
            ctx.strokeStyle = '#9775fa';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(mcx, mcy, m.w * 0.55, -Math.PI / 2, -Math.PI / 2 + tep * Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ffd43b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(mcx, mcy);
            ctx.lineTo(mcx + Math.cos(-Math.PI / 2 + tep * Math.PI * 2) * 16, mcy + Math.sin(-Math.PI / 2 + tep * Math.PI * 2) * 16);
            ctx.stroke();
            ctx.restore();
            break;
          }
        }

        if (m.hp < m.maxHp) {
          var bw = Math.max(46, m.w);
          ctx.fillStyle = '#2a201b';
          ctx.fillRect(mcx - bw / 2, m.y - 16, bw, 8);
          ctx.fillStyle = m.guardTimer > 0 ? '#adb5bd' : '#ff6b6b';
          ctx.fillRect(mcx - bw / 2 + 1, m.y - 15, (bw - 2) * Math.max(0, m.hp / m.maxHp), 6);
        }
      });

      (AjunGame.Monsters.getProjectiles ? AjunGame.Monsters.getProjectiles() : []).forEach(function (pr) {
        if (pr.parryable) {
          drawParryOrb(ctx, pr.x, pr.y, pr.radius, time);
          return;
        }
        ctx.save();
        ctx.translate(pr.x, pr.y);
        if (pr.kind === 'leaf_blade') {
          ctx.rotate(pr.spin);
          ctx.fillStyle = '#40c057';
          ctx.strokeStyle = '#1f5e2c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, pr.radius + 5, pr.radius * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'lantern_ember') {
          var eg = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius + 8);
          eg.addColorStop(0, '#fff3bf');
          eg.addColorStop(0.5, '#ff922b');
          eg.addColorStop(1, 'rgba(255, 146, 43, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius + 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(pr.spin * 0.5);
          ctx.fillStyle = pr.color || '#38bdf8';
          ctx.strokeStyle = '#fff9db';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -pr.radius - 4); ctx.lineTo(0, pr.radius + 4);
          ctx.moveTo(-pr.radius - 4, 0); ctx.lineTo(pr.radius + 4, 0);
          ctx.stroke();
        }
        ctx.restore();
      });

      (AjunGame.Monsters.getWaves ? AjunGame.Monsters.getWaves() : []).forEach(function (wv) {
        ctx.save();
        ctx.fillStyle = '#38d9a9';
        ctx.strokeStyle = '#0c5944';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(wv.x - 18, wv.y);
        ctx.lineTo(wv.x - 8, wv.y - wv.h * 0.72);
        ctx.lineTo(wv.x, wv.y - wv.h);
        ctx.lineTo(wv.x + 10, wv.y - wv.h * 0.65);
        ctx.lineTo(wv.x + 18, wv.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    // 주기율표 원소 보스 · 위험 구역/상승 기류 · 프리즘/네온 레이저 · 스킬 예고 배지 · 고유 원소 투사체
    if (AjunGame.Boss) {
      // 1) 보스 위험 구역 및 헬륨 상승 기류 (hazards)
      (AjunGame.Boss.getHazards ? AjunGame.Boss.getHazards() : []).forEach(function (hz) {
        ctx.save();
        if (hz.telegraphTimer > 0) {
          ctx.strokeStyle = hz.nonDamaging ? '#74c0fc' : hz.color;
          ctx.fillStyle = hz.nonDamaging ? 'rgba(116, 192, 252, 0.14)' : 'rgba(255, 224, 102, 0.18)';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 5]);
          ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
          ctx.strokeRect(hz.x, hz.y, hz.w, hz.h);
          ctx.setLineDash([]);
        } else if (hz.kind === 'updraft_lift') {
          var ug = ctx.createLinearGradient(0, hz.y, 0, hz.y + hz.h);
          ug.addColorStop(0, 'rgba(165, 216, 255, 0)');
          ug.addColorStop(0.55, 'rgba(116, 192, 252, 0.28)');
          ug.addColorStop(1, 'rgba(208, 235, 255, 0.56)');
          ctx.fillStyle = ug;
          ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          for (var ui = 0; ui < 4; ui++) {
            var up = (time * 1.45 + ui * 0.25) % 1;
            var uy = hz.y + hz.h - up * hz.h;
            var ux = hz.x + 18 + ui * 18;
            ctx.beginPath();
            ctx.moveTo(ux - 7, uy + 8);
            ctx.lineTo(ux, uy);
            ctx.lineTo(ux + 7, uy + 8);
            ctx.stroke();
          }
        } else if (hz.kind === 'ember_patch') {
          var ecnt = 3;
          for (var efi = 0; efi < ecnt; efi++) {
            var fx = hz.x + 8 + efi * (hz.w - 16) / (ecnt - 1);
            var fh = hz.h + Math.sin(time * 22 + efi * 2.1) * 7;
            ctx.fillStyle = efi === 1 ? '#ffe066' : '#ff6b6b';
            ctx.strokeStyle = '#2a201b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(fx - 10, hz.y + hz.h);
            ctx.quadraticCurveTo(fx - 6, hz.y + hz.h - fh * 0.7, fx, hz.y + hz.h - fh);
            ctx.quadraticCurveTo(fx + 6, hz.y + hz.h - fh * 0.7, fx + 10, hz.y + hz.h);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (hz.kind === 'crystal_pillar' || hz.kind === 'icicle_pillar') {
          var isIce = hz.kind === 'icicle_pillar';
          ctx.fillStyle = isIce ? '#74c0fc' : '#0ca678';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(hz.x, hz.y + hz.h);
          ctx.lineTo(hz.x + hz.w * 0.22, hz.y + hz.h * 0.28);
          ctx.lineTo(hz.x + hz.w * 0.5, hz.y);
          ctx.lineTo(hz.x + hz.w * 0.8, hz.y + hz.h * 0.32);
          ctx.lineTo(hz.x + hz.w, hz.y + hz.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isIce ? '#e7f5ff' : '#96f2d7';
          ctx.beginPath();
          ctx.moveTo(hz.x + hz.w * 0.5, hz.y + 8);
          ctx.lineTo(hz.x + hz.w * 0.3, hz.y + hz.h * 0.55);
          ctx.lineTo(hz.x + hz.w * 0.5, hz.y + hz.h - 10);
          ctx.closePath();
          ctx.fill();
        } else if (hz.kind === 'diamond_drop') {
          var dg = ctx.createLinearGradient(0, hz.y, 0, hz.y + hz.h);
          dg.addColorStop(0, 'rgba(165, 216, 255, 0.12)');
          dg.addColorStop(1, 'rgba(116, 192, 252, 0.58)');
          ctx.fillStyle = dg;
          ctx.fillRect(hz.x + 8, hz.y, hz.w - 16, hz.h);
          var dcx = hz.x + hz.w / 2;
          var dcy = hz.y + hz.h - 54;
          ctx.fillStyle = '#e7f5ff';
          ctx.strokeStyle = '#1864ab';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(dcx, dcy - 44);
          ctx.lineTo(dcx + 28, dcy);
          ctx.lineTo(dcx, dcy + 44);
          ctx.lineTo(dcx - 28, dcy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (hz.kind === 'floor_arc') {
          ctx.fillStyle = hz.color || '#94d82d';
          ctx.globalAlpha = 0.28;
          ctx.fillRect(hz.x, hz.y + hz.h - 10, hz.w, 10);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(hz.x + 4, hz.y + hz.h - 4);
          for (var zs = 1; zs <= 4; zs++) {
            var zx = hz.x + (hz.w * zs / 4);
            var zy = hz.y + (zs % 2 === 1 ? 4 + Math.sin(time * 40 + zs) * 6 : hz.h - 10);
            ctx.lineTo(zx, zy);
          }
          ctx.stroke();
          ctx.strokeStyle = hz.color || '#94d82d';
          ctx.lineWidth = 3.5;
          ctx.stroke();
        } else if (hz.kind === 'cryo_mist') {
          for (var cmi = 0; cmi < 4; cmi++) {
            var cmx = hz.x + 30 + cmi * ((hz.w - 60) / 3) + Math.sin(time * 3 + cmi) * 6;
            var cmy = hz.y + hz.h - 18 + Math.cos(time * 4 + cmi) * 4;
            ctx.fillStyle = cmi % 2 === 0 ? 'rgba(231, 245, 255, 0.82)' : 'rgba(165, 216, 255, 0.72)';
            ctx.strokeStyle = 'rgba(28, 126, 214, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cmx, cmy, 28 + (cmi % 2) * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = hz.color;
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 3;
          roundRect(ctx, hz.x, hz.y, hz.w, hz.h, 8);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });

      // 2) 프리즘 & 네온 레이저 (lasers)
      (AjunGame.Boss.getLasers ? AjunGame.Boss.getLasers() : []).forEach(function (ls) {
        ctx.save();
        ctx.lineCap = 'round';
        if (ls.telegraphTimer > 0) {
          ctx.strokeStyle = ls.prism ? '#63e6be' : '#ff66c4';
          ctx.lineWidth = 4.5;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.moveTo(ls.x1, ls.y1);
          ctx.lineTo(ls.x2, ls.y2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = ls.width + 8;
          ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1); ctx.lineTo(ls.x2, ls.y2); ctx.stroke();
          if (ls.prism) {
            ctx.strokeStyle = '#3bc9db';
            ctx.lineWidth = ls.width;
            ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1); ctx.lineTo(ls.x2, ls.y2); ctx.stroke();
            ctx.strokeStyle = '#ff66c4';
            ctx.lineWidth = ls.width * 0.62;
            ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1 - 3); ctx.lineTo(ls.x2, ls.y2 - 3); ctx.stroke();
          } else {
            ctx.strokeStyle = ls.color;
            ctx.lineWidth = ls.width;
            ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1); ctx.lineTo(ls.x2, ls.y2); ctx.stroke();
          }
          ctx.strokeStyle = '#fffdf6';
          ctx.lineWidth = ls.width * 0.36;
          ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1); ctx.lineTo(ls.x2, ls.y2); ctx.stroke();
        }
        ctx.restore();
      });

      // 3) 보스 본체 & 스킬 예고 배지
      var boss = AjunGame.Boss.getCurrent();
      if (boss && !boss.dead) {
        ctx.fillStyle = 'rgba(30,20,10,0.28)';
        ctx.beginPath();
        ctx.ellipse(boss.x + boss.w / 2, world.groundY + 3, boss.w * 0.56, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        if (boss.state === 'telegraph') {
          ctx.save();
          ctx.strokeStyle = boss.data.accentColor || '#ffe066';
          ctx.lineWidth = 4.5;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.arc(boss.x + boss.w / 2, boss.y + boss.h / 2, boss.w * 0.72 + Math.sin(time * 32) * 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          if (boss.activePatternLabel) {
            drawPillLabel(ctx, boss.x + boss.w / 2, boss.y - 34, boss.activePatternLabel, null, true, boss.data.primaryColor || '#ff6b6b');
          }
        }
        AjunGame.Assets.drawBossSprite(ctx, boss, time);

        if (boss.state === 'stagger') {
          ctx.save();
          for (var bsi = 0; bsi < 4; bsi++) {
            var ba = time * 6 + bsi * (Math.PI * 0.5);
            ctx.fillStyle = '#ffe066';
            ctx.strokeStyle = '#2a201b';
            ctx.lineWidth = 1.8;
            drawStarShape(ctx, boss.x + boss.w / 2 + Math.cos(ba) * 44, boss.y - 16 + Math.sin(ba) * 10, 9);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 4) 보스 원소별 고유 투사체 (핑크 패리 구분!)
      AjunGame.Boss.getProjectiles().forEach(function (pr) {
        if (pr.parryable) {
          drawParryOrb(ctx, pr.x, pr.y, pr.radius, time);
          return;
        }
        ctx.save();
        ctx.translate(pr.x, pr.y);
        if (pr.kind === 'h_bubble') {
          ctx.fillStyle = 'rgba(255, 107, 107, 0.72)';
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.arc(-pr.radius * 0.32, -pr.radius * 0.32, pr.radius * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'balloon') {
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, pr.radius);
          ctx.quadraticCurveTo(5, pr.radius + 10, -3, pr.radius + 18);
          ctx.stroke();
          ctx.fillStyle = pr.color || '#74c0fc';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, pr.radius * 0.92, pr.radius * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.ellipse(-4, -5, 3.5, 5.5, -0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'air_ring' || pr.kind === 'neon_ring') {
          ctx.rotate(pr.spin * 0.6);
          ctx.strokeStyle = pr.color || '#74c0fc';
          ctx.lineWidth = pr.kind === 'neon_ring' ? 5.5 : 4;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fffdf6';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (pr.kind === 'o2_fireball') {
          var fg = ctx.createRadialGradient(0, 0, 3, 0, 0, pr.radius + 10);
          fg.addColorStop(0, '#e7f5ff');
          fg.addColorStop(0.35, '#ffe066');
          fg.addColorStop(0.7, '#ff6b2b');
          fg.addColorStop(1, 'rgba(255, 107, 43, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius + 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.6;
          ctx.fillStyle = '#ff922b';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.78, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff9db';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'icicle') {
          ctx.rotate(Math.atan2(pr.vy, pr.vx));
          ctx.fillStyle = '#a5d8ff';
          ctx.strokeStyle = '#1864ab';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pr.radius + 10, 0);
          ctx.lineTo(-pr.radius, -7);
          ctx.lineTo(-pr.radius + 4, 0);
          ctx.lineTo(-pr.radius, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'emerald_shard' || pr.kind === 'prism_shard') {
          ctx.rotate(pr.spin);
          ctx.fillStyle = pr.kind === 'prism_shard' ? '#66d9e8' : '#20c997';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -pr.radius - 3);
          ctx.lineTo(pr.radius * 0.78, 0);
          ctx.lineTo(0, pr.radius + 3);
          ctx.lineTo(-pr.radius * 0.78, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'graphite_hex') {
          ctx.rotate(pr.spin * 0.7);
          ctx.fillStyle = pr.color || '#495057';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (var gh = 0; gh < 6; gh++) {
            var gha = (gh / 6) * Math.PI * 2;
            var hx = Math.cos(gha) * pr.radius;
            var hy = Math.sin(gha) * pr.radius;
            if (gh === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'neon_star') {
          ctx.rotate(pr.spin);
          ctx.fillStyle = pr.color || '#ffe066';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.4;
          drawStarShape(ctx, 0, 0, pr.radius + 4);
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'wind_blade') {
          ctx.rotate(Math.atan2(pr.vy, pr.vx));
          ctx.strokeStyle = '#74c0fc';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-4, 0, pr.radius + 2, -1.1, 1.1);
          ctx.stroke();
          ctx.strokeStyle = '#fffdf6';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (pr.kind === 'flame_wave') {
          ctx.fillStyle = '#ff6b6b';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 2, pr.radius, Math.PI, 0);
          ctx.lineTo(pr.radius + 5, 10);
          ctx.lineTo(-pr.radius - 5, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'acid_orb') {
          ctx.fillStyle = pr.color || '#94d82d';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e9fac8';
          ctx.beginPath();
          ctx.arc(-4, -4, 4, 0, Math.PI * 2);
          ctx.arc(5, 3, 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'volt_bolt' || pr.kind === 'crimson_spark') {
          ctx.rotate(pr.spin * 1.2);
          ctx.fillStyle = pr.color || '#ffe066';
          ctx.strokeStyle = '#2a201b';
          ctx.lineWidth = 2.2;
          drawStarShape(ctx, 0, 0, pr.radius + 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = pr.color;
          ctx.strokeStyle = '#fffdf4';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    // 회피 잔상
    player.afterimages.forEach(function (a) {
      ctx.save();
      ctx.globalAlpha = (a.life / a.maxLife) * 0.4;
      AjunGame.Assets.drawCharacterSprite(ctx, player.character, {
        x: a.x, y: a.y, w: player.w, h: player.h, facing: a.facing,
        animState: 'run', dashing: true, isAfterimage: true, time: player.animTime
      });
      ctx.restore();
    });

    // 플레이어 그림자 + 본체
    ctx.fillStyle = 'rgba(42, 26, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(player.x + player.w / 2, player.y + player.h + 2, player.grounded ? 26 : 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    var enlargeMult = player.enlargeTimer > 0 ? 1.28 : 1.0;
    AjunGame.Assets.drawCharacterSprite(ctx, player.character, {
      x: player.x, y: player.y, w: player.w, h: player.h,
      facing: player.facing,
      scaleX: player.scaleX * enlargeMult,
      scaleY: player.scaleY * enlargeMult,
      animState: player.animState,
      dashing: player.dashTimer > 0,
      dashStrike: player.dashStrikeWindow > 0,
      invuln: player.invulnTimer > 0,
      hurtBlink: player.hurtInvulnTimer > 0,
      focusActive: player.isFocusing,
      hasPrismShield: player.prismShieldReady,
      chargeRatio: player.getChargeRatio ? player.getChargeRatio() : 0,
      chargeReady: Boolean(player.chargeReady),
      time: player.animTime
    });

    drawSlashVfx(ctx, player, time);

    // 연쇄 번개 아크
    (player.lightningArcs || []).forEach(function (la) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, la.life / la.maxLife);
      ctx.strokeStyle = la.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(la.x1, la.y1);
      for (var s = 1; s < 5; s++) {
        var frac = s / 5;
        var jx = (la.x1 + (la.x2 - la.x1) * frac) + (Math.random() - 0.5) * 26;
        var jy = (la.y1 + (la.y2 - la.y1) * frac) + (Math.random() - 0.5) * 26;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(la.x2, la.y2);
      ctx.stroke();
      ctx.restore();
    });

    // 충격파 (캐릭터별 스타일)
    player.shockwaves.forEach(function (sw) {
      if (AjunGame.CharVfx && AjunGame.CharVfx.drawShockwave) {
        AjunGame.CharVfx.drawShockwave(ctx, sw, time);
        return;
      }
      var lr = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = lr * 0.9;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 + lr * 5;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.radius, Math.max(10, sw.radius * 0.36), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 플레이어 투사체 (캐릭터별 벡터 아트)
    player.projectiles.forEach(function (pr) {
      if (AjunGame.CharVfx && AjunGame.CharVfx.drawProjectile) {
        AjunGame.CharVfx.drawProjectile(ctx, pr, time);
        return;
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(pr.facing, 1);
      var gg = ctx.createRadialGradient(0, 0, 3, 0, 0, pr.radius + 9);
      gg.addColorStop(0, '#ffffff');
      gg.addColorStop(0.55, pr.primaryColor);
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf4';
      ctx.strokeStyle = pr.primaryColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 코믹 VFX 월드 레이어 (스타버스트 / 확산 링)
    if (AjunGame.Vfx) AjunGame.Vfx.renderWorld(ctx);

    // 파티클 (캐릭터별 코믹 벡터)
    player.particles.forEach(function (pt) {
      if (AjunGame.CharVfx && AjunGame.CharVfx.drawParticle) {
        AjunGame.CharVfx.drawParticle(ctx, pt, time);
        return;
      }
      var lr = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = lr;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'streak') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * lr + 1;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + (pt.vx < 0 ? 1 : -1) * pt.size * lr, pt.y);
        ctx.stroke();
      } else if (pt.kind === 'star') {
        drawStarShape(ctx, pt.x, pt.y, pt.size * (0.55 + lr * 0.45));
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.65 + lr * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 플로팅 텍스트
    player.popups.forEach(function (pop) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.font = '800 ' + Math.round(22 * pop.scale) + 'px "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2a201b';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    ctx.restore();

    // 코믹 VFX 스크린 오버레이 (집중선 / 화면 플래시 / 원형 아이리스 전환)
    if (AjunGame.Vfx) AjunGame.Vfx.renderOverlay(ctx, vw, vh);
  }

  return { render: render };
})();
