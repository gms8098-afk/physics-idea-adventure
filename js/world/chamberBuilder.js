/**
 * 하데스식 방(챔버) & 밤 오로라 베이스캠프 빌더
 * - 베이스캠프: 4개 상호작용 거점(텐트/모닥불/대장간/영구 강화 거울) + 캠프 꾸미기 + 모험 출발 아치문
 * - 스테이지(1 H ~ 10 Ne): 4개의 방(입구 -> 보상 선택방 -> 상점/정예방 -> 주기율표 원소 보스 아레나)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.ChamberBuilder = (function () {
  var groundY = (window.GAME_CONFIG && window.GAME_CONFIG.WORLD && window.GAME_CONFIG.WORLD.groundY) || 620;

  function makeDummy(id, x, y) {
    return {
      id: id, x: x, y: y - 88, w: 48, h: 88,
      tilt: 0, tiltVel: 0, hitFlash: 0, hitCount: 0
    };
  }

  function makeDecorations(width, solids) {
    var list = [];
    for (var dx = 85; dx < width - 70; dx += 115) {
      var seed = Math.sin(dx * 12.9898) * 43758.5453;
      var frac = seed - Math.floor(seed);
      var y = groundY;
      for (var i = 0; i < solids.length; i++) {
        var s = solids[i];
        if (s.kind === 'hill' && dx > s.x + 12 && dx < s.x + s.w - 12) {
          y = s.y;
          break;
        }
      }
      list.push({ x: dx + frac * 28, y: y, scale: 0.78 + frac * 0.42 });
    }
    return list;
  }

  function buildBasecamp(persist) {
    var width = 1520;
    var solids = [
      { x: 0, y: groundY, w: width, h: 360, kind: 'ground' }
    ];
    var platforms = [
      { x: 960, y: groundY - 125, w: 170, h: 26, style: 'wood' },
      { x: 640, y: groundY - 185, w: 155, h: 26, style: 'moss' }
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
      if (ci.id === 'cozy_tent' || ci.id === 'warm_campfire') return false; // 고정 거점과 중복 방지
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
        gravityMultiplier: 1.0
      },
      solids: solids,
      platforms: platforms,
      stations: stations,
      campDecos: campDecos,
      dummies: [makeDummy('camp_dummy', 1045, groundY)],
      signs: [
        { x: 1045, y: groundY, text: '공중 ↓+공격 포고 연습!', labelYOffset: -46, hidePost: true }
      ],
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

  function makeDoorsForNext(stageIndex, chamberIndex) {
    var boss = AjunGame.DATA.BOSSES[stageIndex];
    if (chamberIndex === 0) {
      return [
        { id: 'door_boon', rewardType: 'boon', label: '과학자의 축복', icon: '🔬', color: '#845ef7', x: 1460, y: groundY, unlocked: false },
        { id: 'door_star', rewardType: 'stars', label: '별조각 보물방', icon: '⭐', color: '#0ea5e9', x: 1620, y: groundY, unlocked: false },
        { id: 'door_gold', rewardType: 'permGold', label: '영구 머니 방', icon: '💎', color: '#10b981', x: 1780, y: groundY, unlocked: false }
      ];
    }
    if (chamberIndex === 1) {
      return [
        { id: 'door_shop', rewardType: 'shop', label: '숲속 상점 & 쉼터', icon: '🛒', color: '#f59f00', x: 1580, y: groundY, unlocked: false },
        { id: 'door_elite', rewardType: 'elite', label: '정예 과학자 축복', icon: '⚡', color: '#e64980', x: 1760, y: groundY, unlocked: false }
      ];
    }
    if (chamberIndex === 2) {
      return [
        {
          id: 'door_boss',
          rewardType: 'boss',
          label: boss.atomicNumber + '번 ' + boss.symbol + ' ' + boss.bossName,
          icon: '🔥',
          color: boss.primaryColor || '#e03131',
          x: 1460, y: groundY,
          unlocked: false
        }
      ];
    }
    return [];
  }

  function buildChamber(stageIndex, chamberIndex, rewardType, nightChallenge) {
    var bosses = AjunGame.DATA.BOSSES;
    var boss = bosses[Math.max(0, Math.min(bosses.length - 1, stageIndex))];
    var theme = boss.stageTheme || {};
    var isBossRoom = chamberIndex === 3;
    var isShopRoom = chamberIndex === 2 && rewardType === 'shop';
    var width = isBossRoom ? 1480 : (isShopRoom ? 1660 : 1920);

    var solids = [{ x: 0, y: groundY, w: width, h: 360, kind: 'ground' }];
    var platforms = [];
    if (isBossRoom) {
      platforms = [
        { x: 200, y: groundY - 135, w: 190, h: 26, style: 'wood' },
        { x: 645, y: groundY - 210, w: 200, h: 26, style: 'moss' },
        { x: 1090, y: groundY - 135, w: 190, h: 26, style: 'wood' }
      ];
    } else if (isShopRoom) {
      platforms = [
        { x: 460, y: groundY - 140, w: 190, h: 26, style: 'moss' },
        { x: 960, y: groundY - 140, w: 190, h: 26, style: 'wood' }
      ];
    } else {
      var lowG = (theme.gravityMultiplier || 1) < 0.95;
      solids.push({ x: 620, y: groundY - 56, w: 190, h: 56, kind: 'hill' });
      platforms = [
        { x: 280, y: groundY - (lowG ? 145 : 125), w: 175, h: 26, style: 'wood' },
        { x: 580, y: groundY - (lowG ? 240 : 210), w: 185, h: 26, style: 'moss' },
        { x: 890, y: groundY - (lowG ? 160 : 135), w: 190, h: 26, style: 'wood' },
        { x: 1160, y: groundY - (lowG ? 240 : 215), w: 180, h: 26, style: 'moss' }
      ];
    }

    var doors = makeDoorsForNext(stageIndex, chamberIndex);
    if (isShopRoom) {
      doors.forEach(function (d) { d.unlocked = true; });
    }

    var spawnWaves = [];
    if (!isBossRoom && !isShopRoom) {
      if (chamberIndex === 0) {
        spawnWaves = [3, 3];
      } else if (chamberIndex === 1) {
        spawnWaves = [3, 4];
      } else {
        spawnWaves = [4, 4]; // elite chamber
      }
    }

    var shopCart = isShopRoom ? {
      x: 780, y: groundY, w: 130, h: 120,
      label: '숲속 상점 & 모닥불', sub: '[E] 열매 물약 · 과학자 축복 · 회복'
    } : null;

    var signs = [];
    if (isShopRoom) {
      signs.push({ x: 420, y: groundY, text: '잠시 쉬어가요!' });
    } else if (chamberIndex === 0) {
      signs.push({ x: 240, y: groundY, text: boss.atomicNumber + '번 ' + boss.elementName + '(' + boss.symbol + ')' });
    }

    return {
      mode: isBossRoom ? 'boss' : (isShopRoom ? 'shop' : 'combat'),
      stageIndex: stageIndex,
      chamberIndex: chamberIndex,
      rewardType: rewardType || 'boon',
      nightChallenge: Boolean(nightChallenge),
      width: width,
      height: 900,
      groundY: groundY,
      basecampEndX: 0,
      bossData: boss,
      theme: {
        stageName: theme.stageName || (boss.elementName + ' 들판'),
        skyTint: theme.skyTint || 'rgba(255,244,214,0)',
        ambientParticle: theme.ambientParticle || 'sun_mote',
        gravityMultiplier: theme.gravityMultiplier || 1.0,
        moodDesc: theme.moodDesc || ''
      },
      solids: solids,
      platforms: platforms,
      stations: [],
      campDecos: [],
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
    (world.dummies || []).forEach(function (d) {
      var accel = -115 * d.tilt - 8.5 * d.tiltVel;
      d.tiltVel += accel * dt;
      d.tilt += d.tiltVel * dt;
      if (Math.abs(d.tilt) < 0.002 && Math.abs(d.tiltVel) < 0.01) {
        d.tilt = 0;
        d.tiltVel = 0;
      }
      if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
    });
  }

  function hitDummy(d, dir) {
    d.tiltVel += (dir || 1) * 9.5;
    d.hitFlash = 0.16;
    d.hitCount += 1;
  }

  return {
    buildBasecamp: buildBasecamp,
    buildChamber: buildChamber,
    updateWorldProps: updateWorldProps,
    hitDummy: hitDummy
  };
})();
