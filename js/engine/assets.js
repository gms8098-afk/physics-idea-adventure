/**
 * 에셋 매니저 — 4동작 애니메이션 스트립 + PNG/SVG 통합 로더 (콘솔 404 제로 설계)
 * - 물리 이데아 10종 전원(키니·그라몽·루그·또르·하니·아토미·히트랩터·티모스·마꺼비·에노스): 책 화풍 2D 카툰 / 셀 셰이딩 4동작 원화 완료
 * - 주기율표 원소 보스 10종 전원(1 H ~ 10 Ne): assets/monsters/boss_*.png (책 화풍 2D 카툰 원화 완료)
 * - 필드 동물·몬스터 10종 전원: assets/monsters/mon_*.png (책 화풍 2D 카툰 원화 완료)
 * - 축복 과학자 7명 전원(갈릴레오·뉴턴·패러데이·줄·맥스웰·아인슈타인·러더퍼드): assets/characters/sci_*.png (책 화풍 2D 카툰 원화 완료)
 *   추후 같은 이름의 PNG 파일을 assets/ 폴더에 넣으면 코드 수정 없이 즉시 교체되도록 README에 안내됨.
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Assets = (function () {
  var cache = {};
  var ASSET_VER = 'v=wave2';

  function resolveSrc(path) {
    if (window.AjunGame && window.AjunGame.INLINE_ASSETS && window.AjunGame.INLINE_ASSETS[path]) {
      return window.AjunGame.INLINE_ASSETS[path];
    }
    return path + (path.indexOf('?') >= 0 ? '&' : '?') + ASSET_VER;
  }

  function loadImage(path) {
    if (!path) return null;
    if (cache[path]) return cache[path];
    var entry = { status: 'loading', img: new Image() };
    cache[path] = entry;
    entry.img.onload = function () { entry.status = 'loaded'; };
    entry.img.onerror = function () { entry.status = 'missing'; };
    entry.img.src = resolveSrc(path);
    return entry;
  }

  function getLoadedImage(path) {
    if (!path) return null;
    var entry = cache[path] || loadImage(path);
    if (entry && entry.status === 'loaded') return entry.img;
    return null;
  }

  var BG_DAY_PATH = 'assets/bg/bg_basecamp_day.jpg';
  var BG_NIGHT_PATH = 'assets/bg/bg_basecamp_night.jpg';
  var STAGE_BG_PATHS = [
    'assets/bg/bg_stage_01_H.jpg',
    'assets/bg/bg_stage_02_He.jpg',
    'assets/bg/bg_stage_03_Li.jpg',
    'assets/bg/bg_stage_04_Be.jpg',
    'assets/bg/bg_stage_05_B.jpg',
    'assets/bg/bg_stage_06_C.jpg',
    'assets/bg/bg_stage_07_N.jpg',
    'assets/bg/bg_stage_08_O.jpg',
    'assets/bg/bg_stage_09_F.jpg',
    'assets/bg/bg_stage_10_Ne.jpg'
  ];

  function getStageBgPath(stageIndex) {
    var idx = Math.max(0, Math.min(STAGE_BG_PATHS.length - 1, stageIndex || 0));
    return STAGE_BG_PATHS[idx] || BG_DAY_PATH;
  }

  var WORLD_PATHS = {
    groundStrip: 'assets/world/ground_strip.png',
    platformWood: 'assets/world/platform_wood.png',
    platformMoss: 'assets/world/platform_moss.png',
    scarecrow: 'assets/world/scarecrow.png',
    signpost: 'assets/world/signpost.png',
    flowersTuft: 'assets/world/flowers_tuft.png',
    propsAtlas: 'assets/world/props_atlas.png',
    campTent: 'assets/camp/camp_cozy_tent.png',
    campArchway: 'assets/camp/camp_archway.png',
    campCampfire: 'assets/camp/camp_warm_campfire.png',
    campCrate: 'assets/svg/camp_storybook_crate.svg',
    campMirror: 'assets/camp/camp_mirror_altar.png',
    campForge: 'assets/camp/camp_forge_anvil.png',
    campShelf: 'assets/svg/camp_storybook_shelf.svg',
    campLamp: 'assets/svg/camp_star_lamp.svg',
    campGarden: 'assets/svg/camp_flower_garden.svg',
    campBench: 'assets/svg/camp_wooden_bench.svg',
    campFlag: 'assets/svg/camp_trophy_flag.svg',
    campFountain: 'assets/svg/camp_mini_fountain.svg',
    boonPedestal: 'assets/world/prop_boon_pedestal.png',
    hadesDoor: 'assets/world/prop_hades_door.png'
  };

  var RASTER_CHARS = {
    kini: true,
    gramong: true,
    lug: true,
    tor: true,
    hani: true,
    atomy: true,
    heatraptor: true,
    timos: true,
    makeobi: true,
    enos: true
  };

  // Wave 1 + Wave 2: 9/10 영웅 4×4 16프레임 시트 (마꺼비는 이미지 한도 회복 후 전환, 자동 1×4 호환!)
  var SHEET16_CHARS = {
    kini: true,
    gramong: true,
    lug: true,
    tor: true,
    hani: true,
    atomy: true,
    heatraptor: true,
    timos: true,
    enos: true
  };

  // 필드 몬스터 1×4 애니메이션 스트립 레지스트리 (Wave 2 Batch 3 생성 후 등록)
  var MONSTER_SHEET4 = {};

  var tintCanvas = null;
  var tintCtx = null;

  function drawTintedSprite(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh, tintColor, alpha) {
    if (typeof document === 'undefined' || !document.createElement || !img) return false;
    if (!tintCanvas) {
      tintCanvas = document.createElement('canvas');
      tintCanvas.width = 256;
      tintCanvas.height = 256;
      tintCtx = tintCanvas.getContext ? tintCanvas.getContext('2d') : null;
    }
    if (!tintCtx) return false;
    tintCtx.save();
    tintCtx.globalCompositeOperation = 'source-over';
    tintCtx.clearRect(0, 0, 256, 256);
    tintCtx.drawImage(img, sx, sy, sw, sh, 0, 0, 256, 256);
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = tintColor || '#fffdf6';
    tintCtx.fillRect(0, 0, 256, 256);
    tintCtx.restore();

    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 0.78 : alpha);
    ctx.drawImage(tintCanvas, 0, 0, 256, 256, dx, dy, dw, dh);
    ctx.restore();
    return true;
  }

  function drawPropAtlasCell(ctx, cellIndex, dx, dy, dw, dh) {
    var img = getLoadedImage(WORLD_PATHS.propsAtlas);
    if (!img) return false;
    var fw = (img.naturalWidth || 1024) / 4;
    var fh = (img.naturalHeight || 512) / 2;
    var col = cellIndex % 4;
    var row = Math.floor(cellIndex / 4);
    ctx.drawImage(img, col * fw, row * fh, fw, fh, dx, dy, dw, dh);
    return true;
  }

  function getCharBaseName(charData) {
    if (!charData || !charData.assetPath) return 'char_01_kini';
    var m = charData.assetPath.match(/([^/]+)\.png$/);
    return m ? m[1] : 'char_01_kini';
  }

  function getCharacterPortraitPath(charData) {
    if (!charData) return 'assets/characters/char_01_kini.png';
    var base = getCharBaseName(charData);
    return RASTER_CHARS[charData.id]
      ? 'assets/characters/' + base + '.png'
      : 'assets/svg/' + base + '.svg';
  }

  function getCharacterSheetPath(charData) {
    if (!charData) return 'assets/characters/char_01_kini_sheet16.png';
    var base = getCharBaseName(charData);
    if (SHEET16_CHARS[charData.id]) {
      return 'assets/characters/' + base + '_sheet16.png';
    }
    return RASTER_CHARS[charData.id]
      ? 'assets/characters/' + base + '_sheet.png'
      : 'assets/svg/' + base + '_sheet.svg';
  }

  function getMonsterPath(monsterData) {
    if (!monsterData) return 'assets/monsters/mon_forest_slime.png';
    return monsterData.assetPath || ('assets/monsters/mon_' + monsterData.id + '.png');
  }

  function getMonsterSheetPath(monsterData) {
    if (!monsterData) return 'assets/monsters/mon_forest_slime.png';
    if (MONSTER_SHEET4[monsterData.id]) {
      return 'assets/monsters/mon_' + monsterData.id + '_sheet4.png';
    }
    return getMonsterPath(monsterData);
  }

  function getBossPath(bossData) {
    if (!bossData || !bossData.assetPath) return 'assets/monsters/boss_01_H.png';
    return bossData.assetPath;
  }

  function getScientistPortraitPath(sciId) {
    var map = {
      galileo: 'assets/characters/sci_01_galileo.png',
      newton: 'assets/characters/sci_02_newton.png',
      faraday: 'assets/characters/sci_03_faraday.png',
      joule: 'assets/characters/sci_04_joule.png',
      maxwell: 'assets/characters/sci_05_maxwell.png',
      einstein: 'assets/characters/sci_06_einstein.png',
      rutherford: 'assets/characters/sci_07_rutherford.png'
    };
    return map[sciId] || map.galileo;
  }

  function getCampItemPath(itemId) {
    var map = {
      cozy_tent: WORLD_PATHS.campTent,
      warm_campfire: WORLD_PATHS.campCampfire,
      storybook_shelf: WORLD_PATHS.campShelf,
      star_lamp: WORLD_PATHS.campLamp,
      flower_garden: WORLD_PATHS.campGarden,
      wooden_bench: WORLD_PATHS.campBench,
      trophy_flag: WORLD_PATHS.campFlag,
      mini_fountain: WORLD_PATHS.campFountain
    };
    return map[itemId] || WORLD_PATHS.campCrate;
  }

  function getWeaponIconPath(weapon) {
    var id = typeof weapon === 'string' ? weapon : (weapon && weapon.id) || 'wood_sword';
    return 'assets/svg/wpn_' + id + '.svg';
  }

  function getItemIconPath(itemId) {
    return 'assets/svg/item_' + (itemId || 'slime_gel') + '.svg';
  }

  function preloadAll() {
    loadImage(BG_DAY_PATH);
    loadImage(BG_NIGHT_PATH);
    STAGE_BG_PATHS.forEach(function (p) { loadImage(p); });
    Object.keys(WORLD_PATHS).forEach(function (k) { loadImage(WORLD_PATHS[k]); });
    (AjunGame.DATA.CHARACTERS || []).forEach(function (ch) {
      loadImage(getCharacterPortraitPath(ch));
      loadImage(getCharacterSheetPath(ch));
    });
    (AjunGame.DATA.MONSTERS || []).forEach(function (m) {
      var mp = getMonsterPath(m);
      loadImage(mp);
      var sp = getMonsterSheetPath(m);
      if (sp !== mp) loadImage(sp);
    });
    (AjunGame.DATA.BOSSES || []).forEach(function (b) { loadImage(getBossPath(b)); });
    (AjunGame.DATA.SCIENTISTS || []).forEach(function (s) { loadImage(getScientistPortraitPath(s.id)); });
    (AjunGame.DATA.WEAPONS || []).forEach(function (w) { loadImage(getWeaponIconPath(w)); });
    (AjunGame.DATA.ITEMS || []).forEach(function (it) { loadImage(getItemIconPath(it.id)); });
    if (AjunGame.VfxAtlas && AjunGame.VfxAtlas.preloadAll) {
      AjunGame.VfxAtlas.preloadAll(loadImage);
    }
  }

  function drawStar(ctx, x, y, r) {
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

  /**
   * 4동작 캐릭터 스프라이트 렌더러 (0=Idle, 1=Run, 2=Jump, 3=Attack)
   */
  function drawCharacterSprite(ctx, charData, state) {
    var x = state.x;
    var y = state.y;
    var w = state.w;
    var h = state.h;
    var facing = state.facing || 1;
    var scaleX = state.scaleX || 1;
    var scaleY = state.scaleY || 1;
    var time = state.time || 0;
    var animState = state.animState || 'idle';
    var invuln = state.invuln;
    var hurtBlink = state.hurtBlink;
    var focusActive = state.focusActive;
    var hasPrismShield = state.hasPrismShield;
    var isAfterimage = Boolean(state.isAfterimage);

    var primary = (charData && charData.primaryColor) || '#5ec8f8';
    var accent = (charData && charData.accentColor) || '#e0f7ff';

    var centerX = x + w / 2;
    var bottomY = y + h;

    ctx.save();
    ctx.translate(centerX, bottomY);
    ctx.scale(facing * scaleX, scaleY);

    var sheetPath = getCharacterSheetPath(charData);
    var sheetImg = getLoadedImage(sheetPath);
    var use16 = Boolean(sheetImg && AjunGame.Animator && AjunGame.Animator.isSheet4x4(sheetImg));

    var moving = animState === 'run';
    var walkBob = (!use16 && moving && !state.dashing) ? Math.abs(Math.sin(time * 15)) * 5 : 0;
    var idleBob = (!use16 && animState === 'idle') ? Math.sin(time * 3.8) * 2.2 : 0;
    ctx.translate(0, -walkBob - idleBob);

    if (state.dashing && !isAfterimage && !use16) ctx.rotate(0.18);
    else if (moving && !isAfterimage && !use16) ctx.rotate(Math.sin(time * 15) * 0.04);

    if (hurtBlink && !isAfterimage && Math.floor(time * 18) % 2 === 0) {
      ctx.globalAlpha = 0.58;
    }

    // 무적 회피 이중 보호막
    if (invuln && !isAfterimage) {
      ctx.save();
      var pulse = Math.sin(time * 28) * 3;
      var ag = ctx.createRadialGradient(0, -38, 12, 0, -38, 50 + pulse);
      ag.addColorStop(0, 'rgba(255,255,255,0.28)');
      ag.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, -38, 50 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = primary;
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -38, 43 + pulse * 0.6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -time * 120;
      ctx.beginPath();
      ctx.arc(0, -38, 48 + pulse * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 맥스웰 프리즘 빛 보호막
    if (hasPrismShield && !isAfterimage) {
      ctx.save();
      var sp = Math.sin(time * 5) * 2.5;
      ctx.strokeStyle = 'rgba(116, 192, 252, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -38, 46 + sp, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(165, 216, 255, 0.16)';
      ctx.fill();
      ctx.restore();
    }

    // 홀드 차지 강타 캐릭터 고유 오라
    var chargeRatio = state.chargeRatio || 0;
    if ((chargeRatio > 0.25 || state.chargeReady) && !isAfterimage) {
      var secondary = (charData && charData.vfxSecondary) || '#ffe066';
      ctx.save();
      var cr = 34 + chargeRatio * 14 + (state.chargeReady ? Math.sin(time * 24) * 5 : 0);
      ctx.strokeStyle = state.chargeReady ? secondary : primary;
      ctx.globalAlpha = state.chargeReady ? 0.96 : 0.72;
      ctx.lineWidth = state.chargeReady ? 4.2 : 2.8;
      ctx.beginPath();
      ctx.arc(0, -36, cr, 0, Math.PI * 2);
      ctx.stroke();
      var orbCount = state.chargeReady ? 4 : 2;
      for (var ci = 0; ci < orbCount; ci++) {
        var ca = time * (state.chargeReady ? 12 : 7) + ci * (Math.PI * 2 / orbCount);
        ctx.fillStyle = state.chargeReady ? accent : primary;
        drawStar(ctx, Math.cos(ca) * cr, -36 + Math.sin(ca) * (cr * 0.72), state.chargeReady ? 7.5 : 5);
        ctx.fill();
      }
      ctx.restore();
    }

    // 대시 베기 준비 광택
    if (state.dashStrike && !isAfterimage) {
      ctx.save();
      ctx.strokeStyle = primary;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -36, 40, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }

    // 할로우나이트풍 집중 회복 오라
    if (focusActive && !isAfterimage) {
      ctx.save();
      for (var fi = 0; fi < 3; fi++) {
        var ang = time * 8 + fi * (Math.PI * 2 / 3);
        ctx.fillStyle = '#ffe066';
        drawStar(ctx, Math.cos(ang) * 34, -36 + Math.sin(ang) * 26, 7);
        ctx.fill();
      }
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -36, 36 + Math.sin(time * 18) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (sheetImg) {
      var rect = (AjunGame.Animator && AjunGame.Animator.getSourceRect)
        ? AjunGame.Animator.getSourceRect(sheetImg, state.animFrame || 0, animState)
        : {
            sx: ((animState === 'attack' || animState === 'hurt' || animState === 'cast') ? 3 : (animState === 'jump' || animState === 'jump_rise' || animState === 'jump_fall' || animState === 'jump_apex') ? 2 : (animState === 'run' || animState === 'dash' || animState === 'skid' || animState === 'land') ? 1 : 0) * ((sheetImg.naturalWidth || 1024) / 4),
            sy: 0,
            sw: (sheetImg.naturalWidth || 1024) / 4,
            sh: sheetImg.naturalHeight || 256
          };
      var drawSize = 94;
      var lungeX = (animState === 'attack' && !isAfterimage) ? 7 : 0;
      ctx.drawImage(sheetImg, rect.sx, rect.sy, rect.sw, rect.sh, -drawSize / 2 + lungeX, -drawSize + 8, drawSize, drawSize);
      if (state.hurtFlash && !isAfterimage) {
        drawTintedSprite(ctx, sheetImg, rect.sx, rect.sy, rect.sw, rect.sh, -drawSize / 2 + lungeX, -drawSize + 8, drawSize, drawSize, '#fffdf6', 0.72);
      }
      ctx.restore();
      return;
    }

    // 최소 폴백 (로딩 직후 0.1초)
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, -32, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMonsterSprite(ctx, m, time) {
    var img = getLoadedImage(getMonsterSheetPath(m.data)) || getLoadedImage(getMonsterPath(m.data));
    var cx = m.x + m.w / 2;
    var by = m.y + m.h;
    var face = m.facing || -1; // 원본 SVG/시트는 왼쪽(-1) 바라봄

    ctx.save();
    ctx.translate(cx, by);
    if (m.hitFlash > 0) {
      ctx.scale(1.12, 0.9);
    } else if (m.telegraphTimer > 0) {
      ctx.scale(1.14, 0.86);
    } else {
      var wobble = Math.sin(time * 7 + m.animOffset) * 0.04;
      ctx.scale(1 + wobble, 1 - wobble);
    }
    if (face > 0) ctx.scale(-1, 1);

    var drawSize = Math.max(m.w, m.h) * 1.48;
    var sx = 0;
    var sy = 0;
    var sw = img ? (img.naturalWidth || 256) : 256;
    var sh = img ? (img.naturalHeight || 256) : 256;
    if (img) {
      if (sw >= sh * 2.5) {
        var fIdx = 0;
        if (m.attackTimer > 0 || m.tongueTimer > 0 || m.state === 'charge' || m.state === 'dive' || m.state === 'lunge' || m.state === 'stomp') {
          fIdx = 3;
        } else if (m.telegraphTimer > 0 || m.guardTimer > 0) {
          fIdx = 2;
        } else if (Math.abs(m.vx || 0) > 18 || !m.grounded || m.flying) {
          fIdx = (Math.floor(time * 6.5 + (m.animOffset || 0)) % 2 === 0) ? 1 : 0;
        } else {
          fIdx = (Math.floor(time * 2.2 + (m.animOffset || 0)) % 2 === 0) ? 0 : 1;
        }
        sw = sw / 4;
        sx = fIdx * sw;
      }
      ctx.drawImage(img, sx, sy, sw, sh, -drawSize / 2, -drawSize + 10, drawSize, drawSize);
    } else {
      ctx.fillStyle = m.data.primaryColor || '#40c057';
      ctx.beginPath();
      ctx.arc(0, -m.h / 2, m.w / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 실루엣 기반 타격 플래시 (offscreen source-in)
    if (m.hitFlash > 0) {
      var flashed = img && drawTintedSprite(
        ctx, img, sx, sy, sw, sh,
        -drawSize / 2, -drawSize + 10, drawSize, drawSize, '#fffdf6', 0.84
      );
      if (!flashed) {
        ctx.fillStyle = 'rgba(255, 253, 246, 0.42)';
        ctx.strokeStyle = '#fffdf6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -m.h * 0.5, m.w * 0.58, m.h * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (m.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(177, 151, 252, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, -m.h / 2, m.w * 0.65, m.h * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawBossSprite(ctx, boss, time) {
    var img = getLoadedImage(getBossPath(boss.data));
    var cx = boss.x + boss.w / 2;
    var by = boss.y + boss.h;
    var face = boss.facing || -1;
    var atomic = (boss.data && boss.data.atomicNumber) || 1;
    var hovers = atomic === 2 || atomic === 8 || atomic === 10;
    var hoverBob = (hovers && boss.grounded && boss.state !== 'stagger') ? (Math.sin(time * 4.5) * 8 - 8) : 0;

    ctx.save();
    ctx.translate(cx, by + hoverBob);

    if (boss.phase === 2) {
      var pCol = (boss.data && boss.data.primaryColor) || '#ff6b6b';
      var eg = ctx.createRadialGradient(0, -boss.h / 2, 16, 0, -boss.h / 2, boss.w * 1.02);
      eg.addColorStop(0, 'rgba(255, 224, 102, 0.45)');
      eg.addColorStop(0.5, pCol + '55');
      eg.addColorStop(1, pCol + '00');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, -boss.h / 2, boss.w * 1.02, 0, Math.PI * 2);
      ctx.fill();
    }

    // 산소(O) 회전 바람 회오리 오라
    if (boss.vortexActive) {
      ctx.save();
      ctx.translate(0, -boss.h * 0.5);
      for (var vi = 0; vi < 3; vi++) {
        var r = boss.w * (0.58 + vi * 0.14);
        var a0 = time * (6 + vi * 2) * (vi % 2 === 0 ? 1 : -1);
        ctx.strokeStyle = vi === 1 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(116, 192, 252, 0.85)';
        ctx.lineWidth = 4.5 - vi * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, (vi - 1) * 18, r, r * 0.34, 0, a0, a0 + Math.PI * 1.25);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (boss.state === 'stagger') {
      ctx.rotate(Math.sin(time * 9) * 0.08);
      ctx.scale(1.12, 0.84);
    } else if (boss.state === 'telegraph') {
      ctx.scale(1.1, 0.88 + Math.sin(time * 36) * 0.045);
    } else if (boss.hitFlash > 0) {
      ctx.scale(1.07, 0.94);
    } else {
      var breathe = Math.sin(time * 3.8) * 0.03;
      ctx.scale(1 + breathe, 1 - breathe);
    }
    if (face > 0) ctx.scale(-1, 1);

    if (img) {
      var dw = boss.w * 1.48;
      var dh = boss.h * 1.48;
      ctx.drawImage(img, -dw / 2, -dh + 18, dw, dh);
    } else {
      ctx.fillStyle = boss.data.primaryColor || '#ff6b6b';
      ctx.beginPath();
      ctx.arc(0, -boss.h / 2, boss.w / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (boss.hitFlash > 0) {
      var bFlashed = img && drawTintedSprite(
        ctx, img, 0, 0, img.naturalWidth || 256, img.naturalHeight || 256,
        -dw / 2, -dh + 18, dw, dh, '#fffdf6', 0.80
      );
      if (!bFlashed) {
        ctx.strokeStyle = '#fffdf6';
        ctx.lineWidth = 4;
        ctx.fillStyle = 'rgba(255, 253, 246, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, -boss.h * 0.5, boss.w * 0.62, boss.h * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 탄소(C) 다이아몬드 갑옷 오라 (반짝이는 모서리 광채 포함)
    if (boss.diamondArmor) {
      ctx.strokeStyle = '#e7f5ff';
      ctx.fillStyle = 'rgba(116, 192, 252, 0.24)';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(0, -boss.h * 1.12);
      ctx.lineTo(boss.w * 0.68, -boss.h * 0.5);
      ctx.lineTo(0, 6);
      ctx.lineTo(-boss.w * 0.68, -boss.h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -boss.h * 1.12);
      ctx.lineTo(0, 6);
      ctx.moveTo(-boss.w * 0.68, -boss.h * 0.5);
      ctx.lineTo(boss.w * 0.68, -boss.h * 0.5);
      ctx.stroke();

      var gl = 8 + Math.sin(time * 18) * 3;
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, -boss.w * 0.36, -boss.h * 0.78, gl);
      ctx.fill();
      drawStar(ctx, boss.w * 0.4, -boss.h * 0.28, gl * 0.8);
      ctx.fill();
    }

    // 붕소(B) 전면 육각 프리즘 유리 방패 (로컬 좌표에서 -x가 정면)
    if (boss.shieldActive) {
      ctx.save();
      var sg = ctx.createLinearGradient(-boss.w * 0.9, -boss.h * 0.95, -boss.w * 0.45, -boss.h * 0.05);
      sg.addColorStop(0, 'rgba(197, 246, 250, 0.78)');
      sg.addColorStop(0.5, 'rgba(59, 201, 219, 0.46)');
      sg.addColorStop(1, 'rgba(255, 222, 235, 0.68)');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#0c8599';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-boss.w * 0.62, -boss.h * 0.98);
      ctx.lineTo(-boss.w * 0.88, -boss.h * 0.5);
      ctx.lineTo(-boss.w * 0.62, -boss.h * 0.02);
      ctx.lineTo(-boss.w * 0.46, -boss.h * 0.02);
      ctx.lineTo(-boss.w * 0.72, -boss.h * 0.5);
      ctx.lineTo(-boss.w * 0.46, -boss.h * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-boss.w * 0.62, -boss.h * 0.84);
      ctx.lineTo(-boss.w * 0.8, -boss.h * 0.5);
      ctx.lineTo(-boss.w * 0.62, -boss.h * 0.16);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function getIconHtml(data, fallbackText) {
    var emoji = fallbackText || (data && data.fallbackEmoji) || '💨';
    if (!data) return '<span>' + emoji + '</span>';
    var src = resolveSrc(data.assetPath ? getCharacterPortraitPath(data) : '');
    if (!src) return '<span>' + emoji + '</span>';
    return '<img src="' + src + '" alt="' + (data.name || '') + '">';
  }

  function getScientistPortraitSrc(sciId) {
    return resolveSrc(getScientistPortraitPath(sciId));
  }

  return {
    BG_DAY_PATH: BG_DAY_PATH,
    BG_NIGHT_PATH: BG_NIGHT_PATH,
    STAGE_BG_PATHS: STAGE_BG_PATHS,
    getStageBgPath: getStageBgPath,
    WORLD_PATHS: WORLD_PATHS,
    RASTER_CHARS: RASTER_CHARS,
    SHEET16_CHARS: SHEET16_CHARS,
    MONSTER_SHEET4: MONSTER_SHEET4,
    resolveSrc: resolveSrc,
    preloadAll: preloadAll,
    preloadStage1: preloadAll,
    loadImage: loadImage,
    getLoadedImage: getLoadedImage,
    getCharacterPortraitPath: getCharacterPortraitPath,
    getCharacterSheetPath: getCharacterSheetPath,
    getMonsterPath: getMonsterPath,
    getMonsterSheetPath: getMonsterSheetPath,
    getBossPath: getBossPath,
    getScientistPortraitPath: getScientistPortraitPath,
    getScientistPortraitSrc: getScientistPortraitSrc,
    getCampItemPath: getCampItemPath,
    getWeaponIconPath: getWeaponIconPath,
    getItemIconPath: getItemIconPath,
    drawTintedSprite: drawTintedSprite,
    drawPropAtlasCell: drawPropAtlasCell,
    drawCharacterSprite: drawCharacterSprite,
    drawMonsterSprite: drawMonsterSprite,
    drawBossSprite: drawBossSprite,
    getIconHtml: getIconHtml
  };
})();
