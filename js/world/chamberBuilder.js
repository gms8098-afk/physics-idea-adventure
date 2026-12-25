/**
 * 하데스식 방(챔버) & 밤 오로라 베이스캠프 빌더
 * - 3가지 지형 레이아웃 로테이션 + 원소 스테이지별 인터랙티브 기믹(props)
 * - 보물 상자(crate), 수정 광맥(crystal_ore), 점프 버섯(bounce_pad), 헬륨 풍선(helium_balloon),
 *   바람 상승기류(wind_updraft), 에너지 충전판(charge_pad), 번개 수정(spark_crystal)
 * - RAW OS 이모지 전면 제거 (iconKey 기반 캔버스 벡터 엠블럼 사용)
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
      wind_updraft: { w: 86, h: 270, hp: 0 },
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
        gravityMultiplier: 1.0
      },
      solids: solids,
      platforms: platforms,
      stations: stations,
      campDecos: campDecos,
      props: [],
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
        { id: 'door_boon', rewardType: 'boon', label: '과학자의 축복', iconKey: 'flask', color: '#845ef7', x: 1460, y: groundY, unlocked: false },
        { id: 'door_star', rewardType: 'stars', label: '별조각 보물방', iconKey: 'star', color: '#0ea5e9', x: 1620, y: groundY, unlocked: false },
        { id: 'door_gold', rewardType: 'permGold', label: '영구 머니 방', iconKey: 'gem', color: '#10b981', x: 1780, y: groundY, unlocked: false }
      ];
    }
    if (chamberIndex === 1) {
      return [
        { id: 'door_shop', rewardType: 'shop', label: '숲속 상점 & 쉼터', iconKey: 'shop', color: '#f59f00', x: 1580, y: groundY, unlocked: false },
        { id: 'door_elite', rewardType: 'elite', label: '정예 과학자 축복', iconKey: 'bolt', color: '#e64980', x: 1760, y: groundY, unlocked: false }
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
          x: 1460, y: groundY,
          unlocked: false
        }
      ];
    }
    return [];
  }

  function buildCombatProps(stageIndex, boss, isShopRoom, isBossRoom, width) {
    var props = [];
    if (isShopRoom) {
      props.push(makeProp('crate', 350, groundY - 46));
      props.push(makeProp('bounce_pad', 1050, groundY - 28));
      return props;
    }
    if (isBossRoom) {
      if (stageIndex === 1) {
        props.push(makeProp('helium_balloon', 420, groundY - 220, { color: '#74c0fc' }));
        props.push(makeProp('helium_balloon', width - 480, groundY - 240, { color: '#a5d8ff' }));
      } else {
        props.push(makeProp('bounce_pad', 320, groundY - 28));
      }
      if (stageIndex >= 8) {
        props.push(makeProp('charge_pad', 680, groundY - 18));
      }
      return props;
    }

    // 일반/정예 전투 방 공통 프롭: 상자 + 광맥 + 점프 버섯
    props.push(makeProp('crate', 470, groundY - 46));
    props.push(makeProp('crystal_ore', 1120, groundY - 52, { color: boss.primaryColor || '#38d9a9' }));
    props.push(makeProp('bounce_pad', 360, groundY - 28));

    // 원소 스테이지 고유 기믹!
    if (stageIndex === 1) {
      // 헬륨: 둥둥 포고 풍선 2개
      props.push(makeProp('helium_balloon', 760, groundY - 235, { color: '#74c0fc' }));
      props.push(makeProp('helium_balloon', 1060, groundY - 285, { color: '#a5d8ff' }));
    } else if (stageIndex === 7) {
      // 산소: 상승 바람 기류
      props.push(makeProp('wind_updraft', 820, groundY - 270));
    } else if (stageIndex >= 8) {
      // 플루오린·네온: 에너지 충전 발판
      props.push(makeProp('charge_pad', 760, groundY - 18, { color: boss.primaryColor || '#94d82d' }));
    } else if (stageIndex === 0 || stageIndex === 2) {
      // 수소·리튬: 베면 주변 적에게 광역 폭발을 일으키는 스파크 수정
      props.push(makeProp('spark_crystal', 900, groundY - 56, { color: boss.primaryColor || '#ff6b6b' }));
    }
    return props;
  }

  function buildChamber(stageIndex, chamberIndex, rewardType, nightChallenge) {
    var bosses = AjunGame.DATA.BOSSES;
    var boss = bosses[Math.max(0, Math.min(bosses.length - 1, stageIndex))];
    var theme = boss.stageTheme || {};
    var isBossRoom = chamberIndex === 3;
    var isShopRoom = chamberIndex === 2 && rewardType === 'shop';
    var width = isBossRoom ? 1480 : (isShopRoom ? 1660 : 1920);
    var layoutIdx = (stageIndex + chamberIndex) % 3;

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
      var dy = lowG ? 24 : 0;
      if (layoutIdx === 0) {
        solids.push({ x: 620, y: groundY - 56, w: 190, h: 56, kind: 'hill' });
        platforms = [
          { x: 280, y: groundY - (125 + dy), w: 175, h: 26, style: 'wood' },
          { x: 580, y: groundY - (210 + dy), w: 185, h: 26, style: 'moss' },
          { x: 890, y: groundY - (135 + dy), w: 190, h: 26, style: 'wood' },
          { x: 1160, y: groundY - (215 + dy), w: 180, h: 26, style: 'moss' }
        ];
      } else if (layoutIdx === 1) {
        solids.push({ x: 920, y: groundY - 54, w: 210, h: 54, kind: 'hill' });
        platforms = [
          { x: 260, y: groundY - (130 + dy), w: 210, h: 26, style: 'moss' },
          { x: 560, y: groundY - (225 + dy), w: 220, h: 26, style: 'wood' },
          { x: 910, y: groundY - (185 + dy), w: 220, h: 26, style: 'moss' },
          { x: 1210, y: groundY - (128 + dy), w: 185, h: 26, style: 'wood' }
        ];
      } else {
        solids.push({ x: 430, y: groundY - 50, w: 170, h: 50, kind: 'hill' });
        solids.push({ x: 1090, y: groundY - 50, w: 170, h: 50, kind: 'hill' });
        platforms = [
          { x: 300, y: groundY - (155 + dy), w: 175, h: 26, style: 'wood' },
          { x: 640, y: groundY - (125 + dy), w: 205, h: 26, style: 'moss' },
          { x: 650, y: groundY - (250 + dy), w: 185, h: 26, style: 'wood' },
          { x: 1020, y: groundY - (165 + dy), w: 190, h: 26, style: 'moss' }
        ];
      }
    }

    var doors = makeDoorsForNext(stageIndex, chamberIndex);
    if (isShopRoom) {
      doors.forEach(function (d) { d.unlocked = true; });
    }

    var spawnWaves = [];
    if (!isBossRoom && !isShopRoom) {
      if (chamberIndex === 0) spawnWaves = [3, 3];
      else if (chamberIndex === 1) spawnWaves = [3, 4];
      else spawnWaves = [4, 4];
    }

    var shopCart = isShopRoom ? {
      x: 780, y: groundY, w: 130, h: 120,
      label: '숲속 상점 & 모닥불', sub: '열매 물약 · 과학자 축복 · 체력 회복'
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
        skyTint: theme.skyTint || 'rgba(255,244,214,0)',
        ambientParticle: theme.ambientParticle || 'sun_mote',
        gravityMultiplier: theme.gravityMultiplier || 1.0,
        moodDesc: theme.moodDesc || ''
      },
      solids: solids,
      platforms: platforms,
      stations: [],
      campDecos: [],
      props: buildCombatProps(stageIndex, boss, isShopRoom, isBossRoom, width),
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
    updateWorldProps: updateWorldProps,
    hitDummy: hitDummy
  };
})();
