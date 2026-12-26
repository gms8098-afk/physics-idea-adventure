/**
 * 하데스식 방(챔버) & 밤 오로라 베이스캠프 빌더
 * - 10종 주기율표 원소 스테이지별 고유 지형 아키텍처 + 이동 발판(moving platform)
 * - getSurfaceYAt 헬퍼로 언덕/계단 위에 프롭·표지판·몬스터가 정확히 안착(지형 관통 제로)
 * - 모든 단차는 92px 이하(또는 보조 계단·점프 버섯 배치)로 10종 캐릭터 전부 등반 가능
 */
window.AjunGame = window.AjunGame || {};

AjunGame.ChamberBuilder = (function () {
  var groundY = (window.GAME_CONFIG && window.GAME_CONFIG.WORLD && window.GAME_CONFIG.WORLD.groundY) || 620;
  var nextPropId = 1;

  function makeDummy(id, x, y) {
    return {
      id: id, x: x, y: y - 88, w: 48, h: 88,
      tilt: 0, tiltVel: 0, hitFlash: 0, hitCount: 0,
      comboCount: 0, totalDmg: 0, dpsResetTimer: 0
    };
  }

  function makeProp(kind, x, y, opts) {
    opts = opts || {};
    var defaults = {
      crate: { w: 48, h: 46, hp: 1 },
      crystal_ore: { w: 46, h: 52, hp: 2 },
      bounce_pad: { w: 68, h: 28, hp: 0 },
      helium_balloon: { w: 48, h: 58, hp: 0 },
      wind_updraft: { w: 94, h: 310, hp: 0 },
      charge_pad: { w: 92, h: 18, hp: 0 },
      spark_crystal: { w: 46, h: 56, hp: 1 }
    };
    var d = defaults[kind] || defaults.crate;
    return {
      id: 'prop_' + (nextPropId++),
      kind: kind,
      x: x,
      y: y,
      baseY: y,
      w: opts.w || d.w,
      h: opts.h || d.h,
      hp: opts.hp != null ? opts.hp : d.hp,
      maxHp: opts.hp != null ? opts.hp : d.hp,
      broken: false,
      hitFlash: 0,
      squash: 0,
      bobPhase: Math.random() * Math.PI * 2,
      color: opts.color || null,
      cooldown: 0
    };
  }

  function getSurfaceYAt(solids, x, w, fallbackY) {
    var topY = fallbackY != null ? fallbackY : groundY;
    var left = x;
    var right = x + (w || 0);
    for (var i = 0; i < (solids || []).length; i++) {
      var s = solids[i];
      if (right > s.x + 2 && left < s.x + s.w - 2) {
        if (s.y < topY) topY = s.y;
      }
    }
    return topY;
  }

  function makePlat(x, y, w, style, moving) {
    var p = { x: x, y: y, w: w, h: 26, style: style || 'wood', dx: 0, dy: 0 };
    if (moving) {
      p.moving = {
        axis: moving.axis || 'x',
        range: moving.range || 100,
        speed: moving.speed || 1.35,
        phase: moving.phase || 0,
        baseX: x,
        baseY: y
      };
    }
    return p;
  }

  function makeSolidHill(x, height, w, kind) {
    return { x: x, y: groundY - height, w: w, h: height, kind: kind || 'hill' };
  }

  function makeDecorations(width, solids) {
    var list = [];
    for (var dx = 85; dx < width - 70; dx += 118) {
      var seed = Math.sin(dx * 12.9898) * 43758.5453;
      var frac = seed - Math.floor(seed);
      var y = getSurfaceYAt(solids, dx - 6, 12, groundY);
      list.push({ x: dx + frac * 24, y: y, scale: 0.78 + frac * 0.4 });
    }
    return list;
  }

  function buildBasecamp(persist) {
    var width = 1520;
    var solids = [{ x: 0, y: groundY, w: width, h: 360, kind: 'ground' }];
    var platforms = [
      makePlat(960, groundY - 125, 170, 'wood'),
      makePlat(640, groundY - 185, 155, 'moss')
    ];
    var stations = [
      { id: 'characters', x: 160, y: groundY, w: 150, h: 150, label: '이데아 본부', sub: '캐릭터 · 스테이지', tab: 'characters', assetKey: 'campTent' },
      { id: 'inventory', x: 370, y: groundY, w: 110, h: 100, label: '모닥불 · 가방', sub: '회복 · 가방 열기', tab: 'inventory', assetKey: 'campCampfire' },
      { id: 'forge', x: 580, y: groundY, w: 110, h: 110, label: '대장간 · 상점', sub: '무기 제작 · 물약', tab: 'forge', assetKey: 'campForge' },
      { id: 'mirror', x: 790, y: groundY, w: 115, h: 150, label: '영구 강화 거울', sub: '별조각 영구 강화', tab: 'mirror', assetKey: 'campMirror' },
      { id: 'depart', x: 1270, y: groundY, w: 170, h: 180, label: '모험 출발!', sub: '원소의 계곡 입장', tab: 'depart', assetKey: 'campArchway' }
    ];
    var placed = (persist && persist.placedCampItems) || ['cozy_tent', 'warm_campfire'];
    var campDecos = (AjunGame.DATA.CAMP_ITEMS || []).filter(function (ci) {
      if (ci.id === 'cozy_tent' || ci.id === 'warm_campfire') return false;
      return placed.indexOf(ci.id) >= 0;
    }).map(function (ci, idx) {
      var slots = [270, 475, 685, 905, 1140, 1410];
      return {
        id: ci.id,
        name: ci.name,
        x: slots[idx % slots.length],
        y: groundY,
        assetPath: AjunGame.Assets.getCampItemPath(ci.id)
      };
    });

    return {
      mode: 'basecamp',
      stageIndex: 0,
      chamberIndex: 0,
      width: width,
      height: 900,
      groundY: groundY,
      basecampEndX: width,
      theme: {
        stageName: '베이스캠프 · 안전 구역',
        skyTint: 'rgba(18, 34, 72, 0.0)',
        ambientParticle: 'firefly',
        gravityMultiplier: 1.0,
        terrainPalette: null
      },
      solids: solids,
      platforms: platforms,
      stations: stations,
      campDecos: campDecos,
      props: [],
      dummies: [makeDummy('camp_dummy', 1045, groundY)],
      signs: [{ x: 1045, y: groundY, text: '공중 ↓+공격 포고 연습!', labelYOffset: -46, hidePost: true }],
      decorations: makeDecorations(width, solids),
      doors: [],
      rewardPedestal: null,
      shopCart: null,
      stagePortals: [],
      cleared: true,
      rewardClaimed: true,
      spawnWaves: [],
      wavesLeft: 0
    };
  }

  function makeDoorsForNext(stageIndex, chamberIndex, solids, compactMode) {
    var boss = AjunGame.DATA.BOSSES[stageIndex];
    var doorY = function (dx) { return getSurfaceYAt(solids, dx - 30, 60, groundY); };
    if (chamberIndex === 0) {
      return [
        { id: 'door_boon', rewardType: 'boon', label: '과학자의 축복', iconKey: 'flask', color: '#845ef7', x: 1460, y: doorY(1460), unlocked: false },
        { id: 'door_star', rewardType: 'stars', label: '별조각 보물방', iconKey: 'star', color: '#0ea5e9', x: 1620, y: doorY(1620), unlocked: false },
        { id: 'door_gold', rewardType: 'permGold', label: '영구 머니 방', iconKey: 'gem', color: '#10b981', x: 1780, y: doorY(1780), unlocked: false }
      ];
    }
    if (compactMode) {
      if (chamberIndex === 1) {
        return [
          {
            id: 'door_boss',
            rewardType: 'boss',
            label: boss.atomicNumber + '번 ' + boss.symbol + ' ' + boss.bossName,
            iconKey: 'boss',
            color: boss.primaryColor || '#e03131',
            x: 1580, y: doorY(1580),
            unlocked: false
          }
        ];
      }
      return [];
    }
    if (chamberIndex === 1) {
      return [
        { id: 'door_shop', rewardType: 'shop', label: '숲속 상점 & 쉼터', iconKey: 'shop', color: '#f59f00', x: 1580, y: doorY(1580), unlocked: false },
        { id: 'door_elite', rewardType: 'elite', label: '정예 과학자 축복', iconKey: 'bolt', color: '#e64980', x: 1760, y: doorY(1760), unlocked: false }
      ];
    }
    if (chamberIndex === 2) {
      return [
        {
          id: 'door_boss',
          rewardType: 'boss',
          label: boss.atomicNumber + '번 ' + boss.symbol + ' ' + boss.bossName,
          iconKey: 'boss',
          color: boss.primaryColor || '#e03131',
          x: 1460, y: doorY(1460),
          unlocked: false
        }
      ];
    }
    return [];
  }

  function buildStageGeometry(stageIndex, chamberIndex, lowG) {
    var dy = lowG ? 20 : 0;
    var shift = (chamberIndex % 3) * 32;
    var flip = chamberIndex === 1;
    var solids = [];
    var platforms = [];

    switch (stageIndex) {
      case 0: // H — 수소 들판: 비대칭 언덕 계단 + 초원 목조 발판
        solids.push(makeSolidHill(440 + shift, 56, 175, 'hill'));
        solids.push(makeSolidHill(820, 44, 110, 'step'));
        solids.push(makeSolidHill(930, 88, 210, 'hill'));
        platforms.push(makePlat(290, groundY - (128 + dy), 165, 'wood'));
        platforms.push(makePlat(560, groundY - (205 + dy), 195, 'moss'));
        platforms.push(makePlat(950, groundY - (232 + dy), 190, 'moss'));
        platforms.push(makePlat(1195, groundY - (142 + dy), 175, 'wood'));
        break;

      case 1: // He — 헬륨 구름 정원: 둥둥 구름 섬 + 움직이는 구름 발판
        platforms.push(makePlat(260, groundY - (125 + dy), 175, 'cloud'));
        platforms.push(makePlat(515, groundY - (210 + dy), 175, 'cloud', { axis: 'y', range: 46, speed: 1.45, phase: 0 }));
        platforms.push(makePlat(775, groundY - (170 + dy), 185, 'cloud', { axis: 'x', range: 82, speed: 1.2, phase: 1.1 }));
        platforms.push(makePlat(1065, groundY - (258 + dy), 190, 'cloud'));
        platforms.push(makePlat(1250, groundY - (145 + dy), 165, 'cloud'));
        break;

      case 2: // Li — 리튬 협곡: 붉은 메사 절벽(계단 단차 보장) + 높은 다리
        solids.push(makeSolidHill(400, 68, 130, 'step'));
        solids.push(makeSolidHill(530, 132, 240, 'mesa'));
        solids.push(makeSolidHill(770, 68, 120, 'step'));
        solids.push(makeSolidHill(1060, 74, 210, 'mesa'));
        platforms.push(makePlat(255, groundY - 125, 145, 'wood'));
        platforms.push(makePlat(565, groundY - 265, 185, 'stone'));
        platforms.push(makePlat(875, groundY - 195, 185, 'wood'));
        platforms.push(makePlat(1135, groundY - 220, 175, 'stone'));
        break;

      case 3: // Be — 베릴륨 수정 동굴: 좌우 수정 버트레스 + 공중 수정 발판
        solids.push(makeSolidHill(340, 64, 170, 'mesa'));
        solids.push(makeSolidHill(1110, 64, 170, 'mesa'));
        platforms.push(makePlat(290, groundY - 185, 185, 'crystal'));
        platforms.push(makePlat(570, groundY - 135, 220, 'crystal'));
        platforms.push(makePlat(615, groundY - 260, 195, 'crystal'));
        platforms.push(makePlat(875, groundY - 175, 185, 'crystal'));
        platforms.push(makePlat(1080, groundY - 210, 195, 'crystal'));
        break;

      case 4: // B — 붕소 유리 온실: 대칭 2층 유리 발코니 + 천창 데크
        solids.push(makeSolidHill(660, 52, 220, 'step'));
        platforms.push(makePlat(290, groundY - 138, 220, 'glass'));
        platforms.push(makePlat(1030, groundY - 138, 220, 'glass'));
        platforms.push(makePlat(480, groundY - 242, 185, 'glass'));
        platforms.push(makePlat(870, groundY - 242, 185, 'glass'));
        platforms.push(makePlat(675, groundY - 310, 185, 'glass'));
        break;

      case 5: // C — 탄소 광산: 계단식 광산 능선 + 목조 비계
        solids.push(makeSolidHill(410, 48, 160, 'step'));
        solids.push(makeSolidHill(570, 92, 230, 'mesa'));
        solids.push(makeSolidHill(800, 48, 160, 'step'));
        solids.push(makeSolidHill(1090, 68, 175, 'mesa'));
        platforms.push(makePlat(285, groundY - 140, 170, 'wood'));
        platforms.push(makePlat(595, groundY - 230, 190, 'stone'));
        platforms.push(makePlat(885, groundY - 175, 185, 'wood'));
        platforms.push(makePlat(1085, groundY - 225, 175, 'stone'));
        break;

      case 6: // N — 질소 설원: 얼음 능선 + 계단형 빙판 선반
        solids.push(makeSolidHill(420, 58, 210, 'hill'));
        solids.push(makeSolidHill(920, 82, 230, 'hill'));
        platforms.push(makePlat(280, groundY - 135, 170, 'snow'));
        platforms.push(makePlat(560, groundY - 190, 185, 'snow'));
        platforms.push(makePlat(770, groundY - 265, 185, 'snow'));
        platforms.push(makePlat(1055, groundY - 210, 185, 'snow'));
        platforms.push(makePlat(1235, groundY - 130, 160, 'snow'));
        break;

      case 7: // O — 산소 폭포 계곡: 양측 절벽 + 중앙 상승 바람 기류 + 높은 다리
        solids.push(makeSolidHill(330, 74, 215, 'mesa'));
        solids.push(makeSolidHill(1015, 74, 215, 'mesa'));
        platforms.push(makePlat(350, groundY - 210, 185, 'stone'));
        platforms.push(makePlat(625, groundY - 265, 290, 'stone'));
        platforms.push(makePlat(1010, groundY - 210, 190, 'stone'));
        platforms.push(makePlat(675, groundY - 140, 185, 'moss'));
        break;

      case 8: // F — 플루오린 실험 들판: 복층 실험실 데크 + 수평 셔틀 발판
        solids.push(makeSolidHill(430, 56, 170, 'step'));
        solids.push(makeSolidHill(1080, 56, 170, 'step'));
        platforms.push(makePlat(290, groundY - 140, 185, 'lab'));
        platforms.push(makePlat(620, groundY - 195, 170, 'lab', { axis: 'x', range: 115, speed: 1.75, phase: 0.4 }));
        platforms.push(makePlat(950, groundY - 145, 185, 'lab'));
        platforms.push(makePlat(630, groundY - 292, 220, 'lab'));
        break;

      case 9: // Ne — 네온 축제 거리: 무대 옥상 단차 + 네온 스카이워크
      default:
        solids.push(makeSolidHill(360, 54, 185, 'mesa'));
        solids.push(makeSolidHill(680, 86, 220, 'mesa'));
        solids.push(makeSolidHill(1040, 62, 195, 'mesa'));
        platforms.push(makePlat(275, groundY - 178, 175, 'neon'));
        platforms.push(makePlat(535, groundY - 245, 185, 'neon', { axis: 'y', range: 36, speed: 1.5, phase: 0.6 }));
        platforms.push(makePlat(775, groundY - 235, 195, 'neon'));
        platforms.push(makePlat(1060, groundY - 195, 195, 'neon'));
        break;
    }

    // 2번 방은 좌우 반전 느낌으로 단조로움 제거
    if (flip) {
      var minSpan = 260;
      var maxSpan = 1360;
      solids.forEach(function (s) {
        s.x = Math.max(minSpan, Math.min(maxSpan - s.w, (minSpan + maxSpan) - (s.x + s.w)));
      });
      platforms.forEach(function (p) {
        var nx = Math.max(minSpan, Math.min(maxSpan - p.w, (minSpan + maxSpan) - (p.x + p.w)));
        p.x = nx;
        if (p.moving) p.moving.baseX = nx;
      });
    }

    return { solids: solids, platforms: platforms };
  }

  function buildBossPlatforms(stageIndex) {
    var styleMap = ['wood', 'cloud', 'stone', 'crystal', 'glass', 'stone', 'snow', 'stone', 'lab', 'neon'];
    var st = styleMap[stageIndex % styleMap.length];
    var alt = stageIndex === 0 ? 'moss' : st;
    var variant = stageIndex % 4;
    if (variant === 1) {
      return [
        makePlat(180, groundY - 150, 185, st),
        makePlat(625, groundY - 235, 195, st, { axis: 'y', range: 34, speed: 1.25, phase: 0 }),
        makePlat(1105, groundY - 150, 185, st)
      ];
    }
    if (variant === 2) {
      return [
        makePlat(220, groundY - 135, 240, st),
        makePlat(980, groundY - 135, 240, st)
      ];
    }
    if (variant === 3) {
      return [
        makePlat(160, groundY - 125, 165, st),
        makePlat(560, groundY - 195, 320, alt),
        makePlat(1120, groundY - 125, 165, st)
      ];
    }
    return [
      makePlat(200, groundY - 135, 190, st),
      makePlat(645, groundY - 210, 200, alt),
      makePlat(1090, groundY - 135, 190, st)
    ];
  }

  function placePropOnSurface(props, kind, x, solids, opts) {
    var tmp = makeProp(kind, x, 0, opts);
    var sy = groundY;
    var cx = tmp.x + tmp.w * 0.5;
    for (var i = 0; i < (solids || []).length; i++) {
      var s = solids[i];
      if (tmp.x + tmp.w > s.x + 2 && tmp.x < s.x + s.w - 2) {
        if (cx < s.x + 10) {
          tmp.x = Math.max(40, s.x - tmp.w - 8);
          cx = tmp.x + tmp.w * 0.5;
        } else if (cx > s.x + s.w - 10) {
          tmp.x = s.x + s.w + 8;
          cx = tmp.x + tmp.w * 0.5;
        } else if (s.y < sy) {
          sy = s.y;
          tmp.x = Math.max(s.x + 6, Math.min(s.x + s.w - tmp.w - 6, tmp.x));
        }
      }
    }
    tmp.y = sy - tmp.h;
    tmp.baseY = tmp.y;
    props.push(tmp);
    return tmp;
  }

  function placePropOnPlatform(props, kind, plat, opts) {
    var tmp = makeProp(kind, 0, 0, opts);
    tmp.x = Math.round(plat.x + plat.w / 2 - tmp.w / 2);
    tmp.y = plat.y - tmp.h;
    tmp.baseY = tmp.y;
    props.push(tmp);
    return tmp;
  }

  function buildCombatProps(stageIndex, boss, isShopRoom, isBossRoom, width, solids, platforms) {
    var props = [];
    if (isShopRoom) {
      placePropOnSurface(props, 'crate', 350, solids);
      placePropOnSurface(props, 'bounce_pad', 1050, solids);
      return props;
    }
    if (isBossRoom) {
      if (stageIndex === 1) {
        props.push(makeProp('helium_balloon', 420, groundY - 220, { color: '#74c0fc' }));
        props.push(makeProp('helium_balloon', width - 480, groundY - 240, { color: '#a5d8ff' }));
      } else {
        placePropOnSurface(props, 'bounce_pad', 320, solids);
      }
      if (stageIndex >= 8) {
        placePropOnSurface(props, 'charge_pad', 680, solids);
      }
      return props;
    }

    // 표면 인식 프롭 배치 (언덕·발판 위 보상 배치)
    placePropOnSurface(props, 'bounce_pad', 278, solids);
    placePropOnSurface(props, 'crate', 475, solids);
    var highPlat = (platforms || []).find(function (p) { return !p.moving && p.y <= groundY - 200; });
    if (highPlat) {
      placePropOnPlatform(props, 'crystal_ore', highPlat, { color: boss.primaryColor || '#38d9a9' });
    } else {
      placePropOnSurface(props, 'crystal_ore', 1120, solids, { color: boss.primaryColor || '#38d9a9' });
    }

    // 원소 스테이지 고유 기믹
    if (stageIndex === 1) {
      props.push(makeProp('helium_balloon', 670, groundY - 245, { color: '#74c0fc' }));
      props.push(makeProp('helium_balloon', 990, groundY - 285, { color: '#a5d8ff' }));
    } else if (stageIndex === 2 || stageIndex === 6) {
      placePropOnSurface(props, 'bounce_pad', 935, solids);
    }
    if (stageIndex === 7) {
      placePropOnSurface(props, 'wind_updraft', 760, solids);
    } else if (stageIndex >= 8) {
      placePropOnSurface(props, 'charge_pad', 760, solids, { color: boss.primaryColor || '#94d82d' });
    } else if (stageIndex === 0 || stageIndex === 2) {
      placePropOnSurface(props, 'spark_crystal', 960, solids, { color: boss.primaryColor || '#ff6b6b' });
    }
    return props;
  }

  function buildChamber(stageIndex, chamberIndex, rewardType, nightChallenge, opts) {
    var bosses = AjunGame.DATA.BOSSES;
    var boss = bosses[Math.max(0, Math.min(bosses.length - 1, stageIndex))];
    var theme = boss.stageTheme || {};
    var compactMode = Boolean(opts && opts.compactBoardMode);
    var totalChambers = compactMode ? 3 : 4;
    var isBossRoom = compactMode ? (chamberIndex === 2) : (chamberIndex === 3);
    var isShopRoom = !compactMode && chamberIndex === 2 && rewardType === 'shop';
    var width = isBossRoom ? 1480 : (isShopRoom ? 1660 : 1920);
    var layoutIdx = stageIndex % 10;

    var solids = [{ x: 0, y: groundY, w: width, h: 360, kind: 'ground' }];
    var platforms = [];
    if (isBossRoom) {
      platforms = buildBossPlatforms(stageIndex);
    } else if (isShopRoom) {
      platforms = [
        makePlat(460, groundY - 140, 190, stageIndex === 6 ? 'snow' : (stageIndex === 1 ? 'cloud' : 'moss')),
        makePlat(960, groundY - 140, 190, stageIndex === 9 ? 'neon' : 'wood')
      ];
    } else {
      var lowG = (theme.gravityMultiplier || 1) < 0.95;
      var geom = buildStageGeometry(stageIndex, chamberIndex, lowG);
      solids = solids.concat(geom.solids);
      platforms = geom.platforms;
    }

    var doors = makeDoorsForNext(stageIndex, chamberIndex, solids, compactMode);
    if (isShopRoom) {
      doors.forEach(function (d) { d.unlocked = true; });
    }

    var spawnWaves = [];
    if (!isBossRoom && !isShopRoom) {
      if (chamberIndex === 0) spawnWaves = [3, 3];
      else if (chamberIndex === 1) spawnWaves = [4, 4];
      else spawnWaves = [4, 5];
    }

    var shopCart = isShopRoom ? {
      x: 780, y: getSurfaceYAt(solids, 730, 100, groundY), w: 130, h: 120,
      label: '숲속 상점 & 모닥불', sub: '열매 물약 · 과학자 축복 · 체력 회복'
    } : null;

    var signs = [];
    if (isShopRoom) {
      signs.push({ x: 420, y: getSurfaceYAt(solids, 400, 40, groundY), text: '잠시 쉬어가요!' });
    } else if (chamberIndex === 0) {
      signs.push({ x: 112, y: getSurfaceYAt(solids, 92, 40, groundY), text: boss.atomicNumber + '번 ' + boss.elementName + '(' + boss.symbol + ')' });
    }

    return {
      mode: isBossRoom ? 'boss' : (isShopRoom ? 'shop' : 'combat'),
      stageIndex: stageIndex,
      chamberIndex: chamberIndex,
      compactBoardMode: compactMode,
      totalChambers: totalChambers,
      layoutIdx: layoutIdx,
      rewardType: rewardType || 'boon',
      nightChallenge: Boolean(nightChallenge),
      width: width,
      height: 900,
      groundY: groundY,
      basecampEndX: 0,
      bossData: boss,
      theme: {
        stageName: theme.stageName || (boss.elementName + ' 들판'),
        bgSvgPath: theme.bgSvgPath || '',
        terrainPalette: theme.terrainPalette || null,
        skyTint: theme.skyTint || 'rgba(255,244,214,0)',
        ambientParticle: theme.ambientParticle || 'sun_mote',
        gravityMultiplier: theme.gravityMultiplier || 1.0,
        moodDesc: theme.moodDesc || ''
      },
      solids: solids,
      platforms: platforms,
      stations: [],
      campDecos: [],
      props: buildCombatProps(stageIndex, boss, isShopRoom, isBossRoom, width, solids, platforms),
      dummies: [],
      signs: signs,
      decorations: makeDecorations(width, solids),
      doors: doors,
      rewardPedestal: null,
      shopCart: shopCart,
      stagePortals: [],
      cleared: isShopRoom,
      rewardClaimed: isShopRoom,
      spawnWaves: spawnWaves,
      wavesLeft: spawnWaves.length
    };
  }

  function updateWorldProps(world, dt) {
    (world.platforms || []).forEach(function (p) {
      p.dx = 0;
      p.dy = 0;
      if (p.moving) {
        p.moving.phase += dt * p.moving.speed;
        var offset = Math.sin(p.moving.phase) * p.moving.range;
        var prevX = p.x;
        var prevY = p.y;
        if (p.moving.axis === 'y') {
          p.y = p.moving.baseY + offset;
        } else {
          p.x = p.moving.baseX + offset;
        }
        p.dx = p.x - prevX;
        p.dy = p.y - prevY;
      }
    });

    (world.dummies || []).forEach(function (d) {
      var accel = -115 * d.tilt - 8.5 * d.tiltVel;
      d.tiltVel += accel * dt;
      d.tilt += d.tiltVel * dt;
      if (Math.abs(d.tilt) < 0.002 && Math.abs(d.tiltVel) < 0.01) {
        d.tilt = 0;
        d.tiltVel = 0;
      }
      if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
      if (d.dpsResetTimer > 0) {
        d.dpsResetTimer = Math.max(0, d.dpsResetTimer - dt);
        if (d.dpsResetTimer === 0) {
          d.comboCount = 0;
          d.totalDmg = 0;
        }
      }
    });

    (world.props || []).forEach(function (pr) {
      if (pr.hitFlash > 0) pr.hitFlash = Math.max(0, pr.hitFlash - dt);
      if (pr.squash > 0) pr.squash = Math.max(0, pr.squash - dt * 4.5);
      if (pr.cooldown > 0) pr.cooldown = Math.max(0, pr.cooldown - dt);
      if (pr.kind === 'helium_balloon') {
        pr.bobPhase += dt * 2.4;
        pr.y = pr.baseY + Math.sin(pr.bobPhase) * 14;
      }
    });
  }

  function hitDummy(d, dir, dmg) {
    d.tiltVel += (dir || 1) * 9.5;
    d.hitFlash = 0.16;
    d.hitCount += 1;
    d.comboCount = (d.comboCount || 0) + 1;
    d.totalDmg = (d.totalDmg || 0) + (dmg || 0);
    d.dpsResetTimer = 2.8;
  }

  return {
    buildBasecamp: buildBasecamp,
    buildChamber: buildChamber,
    getSurfaceYAt: getSurfaceYAt,
    updateWorldProps: updateWorldProps,
    hitDummy: hitDummy
  };
})();
