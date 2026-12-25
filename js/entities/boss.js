/**
 * 주기율표 화학 원소 보스 엔진 — 10종 전원 고유 화학 공격 기믹 · 스킬 예고 배지 · 그로기 · 2페이즈 각성 · 핑크 패리
 * 1 H (부력 불꽃 거품) / 2 He (상승 기류·2연속 풍선 바운스) / 3 Li (진홍 배터리 코일) / 4 Be (정지 조준 수정탄)
 * 5 B (유리 방패·프리즘 반사 빔) / 6 C (흑연·다이아 경화) / 7 N (액체질소 빙결 안개·고드름)
 * 8 O (회오리·팽창 연소 불덩이) / 9 F (도미노 연쇄 방전·스파크 구슬) / 10 Ne (X자 교차 네온 레이저·불꽃놀이)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Boss = (function () {
  var current = null;
  var projectiles = [];
  var hazards = [];
  var lasers = [];

  var PATTERN_LABELS = {
    h_bubbles: '수소 거품 점화!',
    h_ignite_dash: '불꽃 추진 돌진!',
    h_hop_slam: '수소 화염 파동!',
    he_float_drop: '헬륨 풍선 폭격!',
    he_buoyancy_gust: '헬륨 상승 기류!',
    he_sky_bounce: '2연속 풍선 바운스!',
    li_crimson_dash: '진홍 스파크 돌진!',
    li_battery_slam: '배터리 과충전 강타!',
    li_spark_fan: '리튬 전지 방전!',
    be_crystal_pillars: '에메랄드 수정 석순!',
    be_orbit_shards: '보석 조준 사격!',
    be_guardian_charge: '수정 주먹 돌진!',
    b_hex_shield: '육각 유리 방패!',
    b_prism_laser: '프리즘 굴절 레이저!',
    b_golem_slam: '유리 파편 충격파!',
    c_graphite_barrage: '흑연 육각 포화!',
    c_diamond_rain: '다이아몬드 폭우!',
    c_diamond_charge: '다이아몬드 경화 돌진!',
    n_cryo_mist: '액체질소 극저온 안개!',
    n_frost_dash: '한파 얼음창 돌진!',
    n_icicle_fan: '고드름 창 연사!',
    o_gale_vortex: '산소 바람 회오리!',
    o_fire_amp: '산소 연소 증폭!',
    o_cyclone_slam: '사이클론 내려찍기!',
    f_acid_bounce: '반응 산성 구슬!',
    f_floor_arcs: '도미노 연쇄 방전!',
    f_reactive_zigzag: '지그재그 고속 반응!',
    ne_neon_laser: '네온 교차 레이저!',
    ne_festival_fireworks: '네온 별빛 불꽃놀이!',
    ne_neon_dash: '네온 고리 혜성 돌진!'
  };

  function spawn(bossData, world) {
    var diffScale = (AjunGame.Save && AjunGame.Save.getEnemyScaleMult) ? AjunGame.Save.getEnemyScaleMult() : 1.0;
    var maxHp = Math.round(bossData.hp * 0.85 * diffScale);
    current = {
      id: bossData.id,
      data: bossData,
      isBoss: true,
      x: Math.max(540, world.width - 520),
      y: world.groundY - bossData.height,
      w: bossData.width,
      h: bossData.height,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: maxHp,
      maxHp: maxHp,
      stagger: 0,
      maxStagger: Math.max(80, Math.round(maxHp * 0.38)),
      staggerTimer: 0,
      damage: Math.max(8, Math.round(bossData.damage * 0.78 * diffScale)),
      phase: 1,
      phaseTransitionTimer: 0,
      state: 'idle', // idle | telegraph | attack | recover | stagger
      stateTimer: 1.0,
      patternIdx: 0,
      activePattern: 'charge',
      activePatternLabel: '',
      subTimer: 0,
      bounceCount: 0,
      shieldActive: false,
      shieldTimer: 0,
      diamondArmor: false,
      vortexActive: false,
      hitFlash: 0,
      slowTimer: 0,
      grounded: true,
      dead: false
    };
    projectiles = [];
    hazards = [];
    lasers = [];
    return current;
  }

  function clear() {
    current = null;
    projectiles = [];
    hazards = [];
    lasers = [];
  }

  function getPatternsForAtomic(atomic) {
    switch (atomic) {
      case 1: return ['h_bubbles', 'h_ignite_dash', 'h_hop_slam'];
      case 2: return ['he_float_drop', 'he_buoyancy_gust', 'he_sky_bounce'];
      case 3: return ['li_crimson_dash', 'li_battery_slam', 'li_spark_fan'];
      case 4: return ['be_crystal_pillars', 'be_orbit_shards', 'be_guardian_charge'];
      case 5: return ['b_hex_shield', 'b_prism_laser', 'b_golem_slam'];
      case 6: return ['c_graphite_barrage', 'c_diamond_rain', 'c_diamond_charge'];
      case 7: return ['n_cryo_mist', 'n_frost_dash', 'n_icicle_fan'];
      case 8: return ['o_gale_vortex', 'o_fire_amp', 'o_cyclone_slam'];
      case 9: return ['f_acid_bounce', 'f_floor_arcs', 'f_reactive_zigzag'];
      case 10: return ['ne_neon_laser', 'ne_festival_fireworks', 'ne_neon_dash'];
      default: return ['h_bubbles', 'h_ignite_dash', 'h_hop_slam'];
    }
  }

  function addProj(opts) {
    projectiles.push({
      kind: opts.kind || 'orb',
      x: opts.x,
      y: opts.y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      baseY: opts.y,
      waveAmp: opts.waveAmp || 0,
      waveFreq: opts.waveFreq || 0,
      gravity: opts.gravity || 0,
      bounce: opts.bounce || 0,
      wallBounce: opts.wallBounce || 0,
      growRate: opts.growRate || 0,
      maxRadius: opts.maxRadius || (opts.radius || 13),
      holdTimer: opts.holdTimer || 0,
      aimSpeed: opts.aimSpeed || 0,
      aimed: false,
      popEmbers: Boolean(opts.popEmbers),
      bounceSparks: Boolean(opts.bounceSparks),
      radius: opts.radius || 13,
      color: opts.parryable ? '#ff66c4' : (opts.color || '#ff6b6b'),
      parryable: Boolean(opts.parryable),
      parried: false,
      damage: opts.damage || (current ? current.damage : 12),
      life: opts.life || 3.2,
      age: 0,
      spin: 0
    });
  }

  function addHazard(opts) {
    hazards.push({
      kind: opts.kind || 'crystal_pillar',
      x: opts.x,
      y: opts.y,
      w: opts.w || 62,
      h: opts.h || 140,
      color: opts.color || '#0ca678',
      damage: opts.damage || (current ? current.damage : 12),
      nonDamaging: Boolean(opts.nonDamaging),
      telegraphTimer: opts.telegraphTimer != null ? opts.telegraphTimer : 0.65,
      activeTimer: opts.activeTimer != null ? opts.activeTimer : 0.9,
      hitPlayer: false
    });
  }

  function addLaser(opts) {
    lasers.push({
      x1: opts.x1,
      y1: opts.y1,
      x2: opts.x2,
      y2: opts.y2,
      width: opts.width || 30,
      color: opts.color || '#ff922b',
      prism: Boolean(opts.prism),
      telegraphTimer: opts.telegraphTimer != null ? opts.telegraphTimer : 0.95,
      activeTimer: opts.activeTimer != null ? opts.activeTimer : 0.68,
      damage: opts.damage || (current ? current.damage : 18),
      hitCooldown: 0
    });
  }

  function triggerStagger(player, camera) {
    if (!current || current.dead) return;
    current.stagger = 0;
    current.staggerTimer = 2.6;
    current.state = 'stagger';
    current.activePatternLabel = '';
    current.vx = 0;
    current.shieldActive = false;
    current.diamondArmor = false;
    current.vortexActive = false;
    lasers = [];
    if (AjunGame.Vfx) {
      AjunGame.Vfx.triggerSlowMo(0.35, 0.25);
      AjunGame.Vfx.spawnBurst(current.x + current.w / 2, current.y + current.h / 2, '#ffe066', 64, 10);
      AjunGame.Vfx.triggerFlash('#fff9db', 0.26, 0.2);
    }
    if (camera) {
      camera.addShake(9, 0.25);
      camera.addZoom(0.04, 0.25);
    }
    if (AjunGame.Sound) AjunGame.Sound.bossStagger();
    if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.6, 0.35, 180);
    if (player && player.spawnPopup) {
      player.spawnPopup(current.x + current.w / 2, current.y - 34, '그로기!! 지금 공격!', '#ffe066', 1.35);
    }
  }

  function addStagger(amount, player, camera) {
    if (!current || current.dead || current.state === 'stagger') return;
    current.stagger = Math.min(current.maxStagger, current.stagger + (amount || 0));
    if (current.stagger >= current.maxStagger) {
      triggerStagger(player, camera);
    }
  }

  function firePattern(b, world, player) {
    var cx = b.x + b.w / 2;
    var cy = b.y + b.h / 2;
    var p2 = b.phase === 2;
    var pSpeed = (b.data.speed || 175) * (p2 ? 1.18 : 1.0);
    var col = b.data.primaryColor || '#ff6b6b';
    var acc = b.data.accentColor || '#ffe066';
    var pcx = player.x + player.w / 2;
    var pcy = player.y + player.h / 2;
    var baseAng = b.facing > 0 ? 0 : Math.PI;
    b.bounceCount = 0;

    switch (b.activePattern) {
      // 1. 수소 (H) — 가장 가벼운 기체 + 폭발성 불꽃 거품
      case 'h_bubbles':
        b.stateTimer = 0.85;
        var hCnt = p2 ? 5 : 3;
        for (var hi = 0; hi < hCnt; hi++) {
          addProj({
            kind: 'h_bubble',
            x: cx + b.facing * 32,
            y: cy + 16,
            vx: b.facing * (195 + hi * 42),
            vy: -35 - (hi % 2) * 32,
            gravity: -95, // 가벼운 수소 기체: 위로 둥실!
            waveAmp: 18,
            waveFreq: 5.5,
            popEmbers: true,
            radius: 15,
            color: hi === 1 ? '#ff66c4' : '#ff6b6b',
            parryable: hi === 1,
            life: 2.0 + hi * 0.18
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'h_ignite_dash':
        b.stateTimer = 0.65;
        b.subTimer = 0.14;
        b.vx = b.facing * pSpeed * 2.45;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'h_hop_slam':
        b.stateTimer = 1.0;
        b.vx = b.facing * pSpeed * 1.15;
        b.vy = -720;
        b.grounded = false;
        break;

      // 2. 헬륨 (He) — 부력 · 상승 기류 · 2연속 통통 비행선 바운스
      case 'he_float_drop':
        b.stateTimer = 1.15;
        b.subTimer = 0.24;
        b.vy = -660;
        b.vx = b.facing * 140;
        b.grounded = false;
        break;
      case 'he_buoyancy_gust':
        b.stateTimer = 1.2;
        var ux = Math.max(120, Math.min(world.width - 210, pcx - 46));
        addHazard({
          kind: 'updraft_lift',
          x: ux,
          y: world.groundY - 290,
          w: 92,
          h: 290,
          color: '#74c0fc',
          nonDamaging: true,
          telegraphTimer: 0.25,
          activeTimer: 3.1
        });
        if (player && player.spawnPopup) {
          player.spawnPopup(ux + 46, world.groundY - 120, '상승 기류 탑승!', '#a5d8ff', 1.05);
        }
        for (var hei = 0; hei < (p2 ? 4 : 3); hei++) {
          addProj({
            kind: 'air_ring',
            x: cx + b.facing * 26,
            y: cy - 18 + (hei - 1) * 32,
            vx: b.facing * (245 + hei * 24),
            vy: 0,
            waveAmp: 46,
            waveFreq: 5.5,
            radius: 15,
            color: hei === 1 ? '#ff66c4' : '#74c0fc',
            parryable: hei === 1,
            life: 3.6
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'he_sky_bounce':
        b.stateTimer = 1.5;
        b.bounceCount = p2 ? 2 : 1;
        b.vx = b.facing * pSpeed * 1.45;
        b.vy = -760;
        b.grounded = false;
        break;

      // 3. 리튬 (Li) — 진홍 불꽃반응 · 배터리 과충전 전기 코일
      case 'li_crimson_dash':
        b.stateTimer = 0.65;
        b.subTimer = 0.14;
        b.vx = b.facing * pSpeed * 2.65;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'li_battery_slam':
        b.stateTimer = 1.0;
        b.vx = b.facing * pSpeed * 1.05;
        b.vy = -730;
        b.grounded = false;
        break;
      case 'li_spark_fan':
        b.stateTimer = 0.68;
        var lCnt = p2 ? 5 : 3;
        for (var li = 0; li < lCnt; li++) {
          var la = baseAng + (li - (lCnt - 1) / 2) * 0.27;
          addProj({
            kind: li % 2 === 0 ? 'crimson_spark' : 'volt_bolt',
            x: cx + b.facing * 22,
            y: cy,
            vx: Math.cos(la) * 330,
            vy: Math.sin(la) * 330,
            radius: 13,
            color: li === Math.floor(lCnt / 2) ? '#ff66c4' : col,
            parryable: li === Math.floor(lCnt / 2),
            life: 2.9
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;

      // 4. 베릴륨 (Be) — 에메랄드 수정 석순 · 공중 정지 조준 보석 탄
      case 'be_crystal_pillars':
        b.stateTimer = 1.05;
        var bSpan = p2 ? 2 : 1;
        for (var bi = -bSpan; bi <= bSpan; bi++) {
          var px = Math.max(90, Math.min(world.width - 90, pcx + bi * 135));
          addHazard({
            kind: 'crystal_pillar',
            x: px - 28,
            y: world.groundY - 178,
            w: 56,
            h: 178,
            color: '#0ca678',
            telegraphTimer: 0.62 + Math.abs(bi) * 0.14,
            activeTimer: 0.72
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'be_orbit_shards':
        b.stateTimer = 1.2;
        var shardCnt = p2 ? 5 : 3;
        for (var bg = 0; bg < shardCnt; bg++) {
          var ang = -Math.PI * 0.75 + (bg / Math.max(1, shardCnt - 1)) * Math.PI * 0.65;
          var sx = cx + Math.cos(ang) * (b.facing > 0 ? 85 : -85);
          var sy = cy - 42 + Math.sin(ang) * 76;
          addProj({
            kind: 'emerald_shard',
            x: sx,
            y: sy,
            vx: 0,
            vy: 0,
            holdTimer: 0.42 + bg * 0.22,
            aimSpeed: 390,
            radius: 13,
            color: bg === 0 ? '#ff66c4' : '#20c997',
            parryable: bg === 0,
            life: 4.0
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'be_guardian_charge':
        b.stateTimer = 0.74;
        b.vx = b.facing * pSpeed * 2.25;
        addProj({ kind: 'emerald_shard', x: cx, y: world.groundY - 22, vx: -280, vy: 0, radius: 13, color: '#20c997', life: 2.2 });
        addProj({ kind: 'emerald_shard', x: cx, y: world.groundY - 22, vx: 280, vy: 0, radius: 13, color: '#20c997', life: 2.2 });
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 5. 붕소 (B) — 육각 유리 방패 · 벽 반사 프리즘 · 굴절 레이저
      case 'b_hex_shield':
        b.stateTimer = 2.4;
        b.shieldActive = true;
        b.shieldTimer = 2.9;
        for (var bp = 0; bp < (p2 ? 4 : 3); bp++) {
          var bpa = baseAng + (bp - 1) * 0.34;
          addProj({
            kind: 'prism_shard',
            x: cx + b.facing * 26,
            y: cy,
            vx: Math.cos(bpa) * 305,
            vy: Math.sin(bpa) * 305,
            bounce: 0.9,
            wallBounce: 2,
            radius: 13,
            color: bp === 1 ? '#ff66c4' : '#3bc9db',
            parryable: bp === 1,
            life: 4.0
          });
        }
        if (player && player.spawnPopup) {
          player.spawnPopup(cx, b.y - 26, '유리 방패! 포고·뒤치기!', '#99e9f2', 1.1);
        }
        break;
      case 'b_prism_laser':
        b.stateTimer = 1.65;
        var targetY = Math.max(150, Math.min(world.groundY - 48, pcy));
        addLaser({
          x1: cx,
          y1: cy - 8,
          x2: b.facing > 0 ? world.width : 0,
          y2: targetY,
          width: 28,
          color: '#3bc9db',
          prism: true,
          telegraphTimer: 0.92,
          activeTimer: 0.65
        });
        if (p2) {
          addLaser({
            x1: cx,
            y1: cy - 8,
            x2: b.facing > 0 ? world.width : 0,
            y2: Math.max(110, targetY - 170),
            width: 24,
            color: '#63e6be',
            prism: true,
            telegraphTimer: 0.98,
            activeTimer: 0.6
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.bossIntro();
        break;
      case 'b_golem_slam':
        b.stateTimer = 0.98;
        b.vx = b.facing * pSpeed * 1.1;
        b.vy = -690;
        b.grounded = false;
        break;

      // 6. 탄소 (C) — 육각 흑연탄 · 다이아몬드 폭우 · 다이아 갑옷 돌진
      case 'c_graphite_barrage':
        b.stateTimer = 0.72;
        var cCnt = p2 ? 6 : 4;
        for (var ci = 0; ci < cCnt; ci++) {
          addProj({
            kind: 'graphite_hex',
            x: cx,
            y: cy - 12,
            vx: b.facing * (195 + ci * 42),
            vy: -200 - (ci % 3) * 48,
            gravity: 540,
            radius: 13,
            color: ci === 2 ? '#ff66c4' : '#495057',
            parryable: ci === 2,
            life: 3.1
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'c_diamond_rain':
        b.stateTimer = 1.25;
        var dropCols = p2 ? 5 : 4;
        for (var dr = 0; dr < dropCols; dr++) {
          var dx = 180 + ((world.width - 360) / Math.max(1, dropCols - 1)) * dr + (Math.random() - 0.5) * 48;
          addHazard({
            kind: 'diamond_drop',
            x: dx - 28,
            y: world.groundY - 430,
            w: 56,
            h: 430,
            color: '#74c0fc',
            telegraphTimer: 0.72 + dr * 0.08,
            activeTimer: 0.48
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'c_diamond_charge':
        b.stateTimer = 0.74;
        b.subTimer = 0.16;
        b.diamondArmor = true;
        b.vx = b.facing * pSpeed * 2.42;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 7. 질소 (N) — 액체질소 빙결 안개 · 고드름 흔적 돌진 · 얼음창 연사
      case 'n_cryo_mist':
        b.stateTimer = 1.05;
        var mistCnt = p2 ? 2 : 1;
        for (var mi = 0; mi < mistCnt; mi++) {
          var mx = Math.max(80, Math.min(world.width - 280, pcx - 105 + mi * 180 * (Math.random() < 0.5 ? -1 : 1)));
          addHazard({
            kind: 'cryo_mist',
            x: mx,
            y: world.groundY - 56,
            w: 210,
            h: 56,
            color: '#a5d8ff',
            telegraphTimer: 0.55,
            activeTimer: 2.5
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'n_frost_dash':
        b.stateTimer = 0.74;
        b.subTimer = 0.16;
        b.vx = b.facing * pSpeed * 2.52;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
      case 'n_icicle_fan':
        b.stateTimer = 0.68;
        var nCnt = p2 ? 5 : 4;
        for (var ni = 0; ni < nCnt; ni++) {
          var na = baseAng + (ni - (nCnt - 1) / 2) * 0.22;
          addProj({
            kind: 'icicle',
            x: cx + b.facing * 20,
            y: cy,
            vx: Math.cos(na) * 355,
            vy: Math.sin(na) * 355,
            radius: 12,
            color: ni === Math.floor(nCnt / 2) ? '#ff66c4' : '#339af0',
            parryable: ni === Math.floor(nCnt / 2),
            life: 2.9
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;

      // 8. 산소 (O) — 회오리 풍압 · 날아가며 거대해지는 연소 불덩이!
      case 'o_gale_vortex':
        b.stateTimer = 1.65;
        b.vortexActive = true;
        b.subTimer = 0.34;
        if (player && player.spawnPopup) {
          player.spawnPopup(cx, b.y - 26, '바람 회오리! 핑크 구체 패리!', '#74c0fc', 1.1);
        }
        break;
      case 'o_fire_amp':
        b.stateTimer = 0.9;
        var oCnt = p2 ? 3 : 2;
        for (var oi = 0; oi < oCnt; oi++) {
          addProj({
            kind: 'o2_fireball',
            x: cx + b.facing * 26,
            y: cy - 12 + (oi - (oCnt - 1) / 2) * 56,
            vx: b.facing * 215,
            vy: 0,
            radius: 13,
            growRate: 14,   // 산소를 만나 불덩이가 점점 거대해짐!
            maxRadius: 30,
            color: oi === 0 ? '#ff66c4' : '#ff922b',
            parryable: oi === 0,
            life: 3.4
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'o_cyclone_slam':
        b.stateTimer = 1.0;
        b.vx = b.facing * pSpeed * 1.25;
        b.vy = -730;
        b.grounded = false;
        break;

      // 9. 플루오린 (F) — 튀며 스파크 터지는 산성 구슬 · 도미노 연쇄 방전
      case 'f_acid_bounce':
        b.stateTimer = 0.78;
        var fCnt = p2 ? 4 : 3;
        for (var fi = 0; fi < fCnt; fi++) {
          addProj({
            kind: 'acid_orb',
            x: cx + b.facing * 24,
            y: cy,
            vx: b.facing * (205 + fi * 55),
            vy: -270 - fi * 30,
            gravity: 780,
            bounce: 0.8,
            bounceSparks: true,
            radius: 14,
            color: fi === 1 ? '#ff66c4' : '#94d82d',
            parryable: fi === 1,
            life: 3.9
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'f_floor_arcs':
        b.stateTimer = 1.25;
        var fArcCnt = p2 ? 5 : 4;
        var dirSign = b.facing > 0 ? 1 : -1;
        for (var fa = 0; fa < fArcCnt; fa++) {
          var ax = Math.max(70, Math.min(world.width - 156, cx + dirSign * (110 + fa * 145)));
          addHazard({
            kind: 'floor_arc',
            x: ax - 42,
            y: world.groundY - 40,
            w: 84,
            h: 40,
            color: '#94d82d',
            telegraphTimer: 0.48 + fa * 0.16, // 도미노처럼 차례로 터짐!
            activeTimer: 0.62
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        break;
      case 'f_reactive_zigzag':
        b.stateTimer = 0.94;
        b.subTimer = 0.38;
        b.vx = b.facing * pSpeed * 2.55;
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;

      // 10. 네온 (Ne) — X자 교차 네온 레이저 · 불꽃놀이 · 회전 네온 고리
      case 'ne_neon_laser':
        b.stateTimer = 1.82;
        var ly = Math.max(180, Math.min(world.groundY - 62, cy + (Math.random() < 0.45 ? 16 : -14)));
        if (p2) {
          // 2페이즈 X자 교차 네온 축제 레이저 (점프로 회피 가능한 공정한 각도!)
          addLaser({
            x1: cx,
            y1: ly - 95,
            x2: b.facing > 0 ? world.width : 0,
            y2: Math.min(world.groundY - 26, ly + 85),
            width: 30,
            color: '#ff922b',
            telegraphTimer: 1.0,
            activeTimer: 0.68
          });
          addLaser({
            x1: cx,
            y1: ly + 70,
            x2: b.facing > 0 ? world.width : 0,
            y2: Math.max(140, ly - 150),
            width: 30,
            color: '#ff66c4',
            telegraphTimer: 1.0,
            activeTimer: 0.68
          });
          if (player && player.spawnPopup) {
            player.spawnPopup(cx, b.y - 28, 'X자 네온 레이저!!', '#ffdeeb', 1.24);
          }
        } else {
          addLaser({
            x1: cx,
            y1: ly,
            x2: b.facing > 0 ? world.width : 0,
            y2: ly,
            width: 32,
            color: '#ff922b',
            telegraphTimer: 0.96,
            activeTimer: 0.68
          });
          if (player && player.spawnPopup) {
            player.spawnPopup(cx, b.y - 26, '네온 레이저 예고!', '#ffdeeb', 1.18);
          }
        }
        if (AjunGame.Sound) AjunGame.Sound.bossIntro();
        break;
      case 'ne_festival_fireworks':
        b.stateTimer = 0.98;
        var neCnt = p2 ? 7 : 5;
        for (var ne = 0; ne < neCnt; ne++) {
          var neAng = -Math.PI + (ne / Math.max(1, neCnt - 1)) * Math.PI;
          addProj({
            kind: 'neon_star',
            x: cx,
            y: Math.max(120, b.y - 140),
            vx: Math.cos(neAng) * 250,
            vy: Math.sin(neAng) * 200 - 35,
            gravity: 310,
            radius: 14,
            color: ne % 2 === 1 ? '#ff66c4' : acc,
            parryable: ne === 1 || (p2 && ne === neCnt - 2),
            life: 3.5
          });
        }
        if (AjunGame.Sound) AjunGame.Sound.spell();
        break;
      case 'ne_neon_dash':
      default:
        b.stateTimer = 0.72;
        b.vx = b.facing * pSpeed * 2.55;
        addProj({ kind: 'neon_ring', x: cx, y: cy - 34, vx: b.facing * 290, vy: 0, radius: 15, color: '#ff922b', life: 2.8 });
        addProj({ kind: 'neon_ring', x: cx, y: cy + 32, vx: -b.facing * 240, vy: 0, radius: 15, color: '#ff66c4', parryable: true, life: 2.8 });
        if (AjunGame.Sound) AjunGame.Sound.dash();
        break;
    }
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function update(dt, world, player, camera, onDefeat) {
    if (!current || current.dead) {
      projectiles = [];
      hazards = [];
      lasers = [];
      return;
    }
    var b = current;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);
    var slowMult = b.slowTimer > 0 ? 0.25 : 1.0;

    if (b.phaseTransitionTimer > 0) {
      b.phaseTransitionTimer = Math.max(0, b.phaseTransitionTimer - dt);
      b.vx *= 0.85;
      return;
    }

    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      b.phaseTransitionTimer = 0.65;
      b.shieldActive = false;
      b.diamondArmor = false;
      b.vortexActive = false;
      b.activePatternLabel = '';
      hazards = [];
      lasers = [];
      player.spawnPopup(b.x + b.w / 2, b.y - 28, '2페이즈 각성!!', '#ffe066', 1.38);
      if (AjunGame.Vfx) {
        AjunGame.Vfx.triggerFlash('#ffe066', 0.26, 0.24);
        AjunGame.Vfx.triggerSpeedlines(b.data.primaryColor || '#ff6b6b', 0.35);
      }
      if (camera) {
        camera.addShake(9, 0.24);
        camera.addZoom(0.045, 0.25);
      }
      if (AjunGame.Sound) {
        if (AjunGame.Sound.bossPhase2) AjunGame.Sound.bossPhase2();
        else AjunGame.Sound.bossRoar();
        AjunGame.Sound.setMusicMode('boss_p2');
      }
      if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.65, 0.45, 220);
      return;
    }

    var dx = (player.x + player.w / 2) - (b.x + b.w / 2);
    if (b.state === 'idle' || b.state === 'recover') {
      b.facing = dx >= 0 ? 1 : -1;
    }

    if (b.shieldTimer > 0) {
      b.shieldTimer = Math.max(0, b.shieldTimer - dt);
      if (b.shieldTimer === 0) b.shieldActive = false;
    }
    if (b.reactionCooldown > 0) b.reactionCooldown = Math.max(0, b.reactionCooldown - dt);
    if (b.appliedElementTimer > 0) {
      b.appliedElementTimer = Math.max(0, b.appliedElementTimer - dt);
      if (b.appliedElementTimer === 0) b.appliedElementTag = null;
    }

    // 그로기(Stagger) 상태
    if (b.state === 'stagger') {
      b.staggerTimer -= dt;
      b.vx *= 0.84;
      if (b.staggerTimer <= 0) {
        b.state = 'recover';
        b.stateTimer = 0.5;
      }
    } else {
      b.stateTimer -= dt * slowMult;
      var atomic = b.data.atomicNumber || 1;
      var patterns = getPatternsForAtomic(atomic);

      if (b.state === 'idle' || b.state === 'recover') {
        b.vx *= 0.88;
        b.diamondArmor = false;
        b.vortexActive = false;
        b.activePatternLabel = '';
        if (b.stateTimer <= 0) {
          b.activePattern = patterns[b.patternIdx % patterns.length];
          b.activePatternLabel = PATTERN_LABELS[b.activePattern] || '';
          b.patternIdx += 1;
          b.state = 'telegraph';
          b.stateTimer = b.phase === 2 ? 0.58 : 0.72;
        }
      } else if (b.state === 'telegraph') {
        b.vx *= 0.82;
        if (b.stateTimer <= 0) {
          b.state = 'attack';
          firePattern(b, world, player);
        }
      } else if (b.state === 'attack') {
        b.subTimer -= dt * slowMult;
        if (b.activePattern === 'h_ignite_dash' && b.subTimer <= 0) {
          b.subTimer = 0.16;
          addHazard({ kind: 'ember_patch', x: b.x + b.w / 2 - 22, y: world.groundY - 26, w: 44, h: 26, color: '#ff6b6b', telegraphTimer: 0.1, activeTimer: 1.5 });
        } else if (b.activePattern === 'he_float_drop' && b.subTimer <= 0 && !b.grounded) {
          b.subTimer = 0.32;
          addProj({ kind: 'balloon', x: b.x + b.w / 2, y: b.y + b.h, vx: (Math.random() - 0.5) * 90, vy: 70, gravity: 230, bounce: 0.68, radius: 15, color: Math.random() < 0.4 ? '#ff66c4' : '#74c0fc', parryable: Math.random() < 0.4, life: 3.1 });
        } else if (b.activePattern === 'li_crimson_dash' && b.subTimer <= 0) {
          b.subTimer = 0.18;
          addProj({ kind: 'crimson_spark', x: b.x + b.w / 2, y: b.y + b.h - 24, vx: -b.facing * 120, vy: -220, gravity: 480, radius: 11, color: '#e03131', life: 1.8 });
        } else if (b.activePattern === 'c_diamond_charge' && b.subTimer <= 0) {
          b.subTimer = 0.2;
          addProj({ kind: 'graphite_hex', x: b.x + b.w / 2, y: b.y + b.h - 32, vx: -b.facing * 90, vy: -190, gravity: 520, radius: 11, color: '#a5d8ff', life: 1.6 });
        } else if (b.activePattern === 'n_frost_dash' && b.subTimer <= 0) {
          b.subTimer = 0.2;
          addHazard({ kind: 'icicle_pillar', x: b.x + b.w / 2 - 18, y: world.groundY - 82, w: 36, h: 82, color: '#74c0fc', telegraphTimer: 0.24, activeTimer: 1.15 });
        } else if (b.activePattern === 'o_gale_vortex') {
          player.vx += (b.facing * 245) * dt;
          if (b.subTimer <= 0) {
            b.subTimer = 0.5;
            var windIsParry = Math.random() < 0.55;
            addProj({
              kind: windIsParry ? 'o2_fireball' : 'wind_blade',
              x: b.x + b.w / 2 + b.facing * 24,
              y: b.y + b.h / 2 + (Math.random() - 0.5) * 44,
              vx: b.facing * 265,
              vy: 0,
              radius: 14,
              growRate: windIsParry ? 0 : 0,
              maxRadius: 16,
              color: windIsParry ? '#ff66c4' : '#74c0fc',
              parryable: windIsParry,
              life: 3.0
            });
          }
        } else if (b.activePattern === 'f_reactive_zigzag' && b.subTimer <= 0) {
          b.subTimer = 10;
          b.facing = dx >= 0 ? 1 : -1;
          b.vx = b.facing * (b.data.speed || 225) * 2.6;
          addProj({ kind: 'acid_orb', x: b.x + b.w / 2, y: b.y + b.h / 2, vx: -b.facing * 180, vy: -190, gravity: 600, bounce: 0.72, radius: 13, color: '#ff66c4', parryable: true, life: 2.6 });
        }

        if (b.stateTimer <= 0 && b.grounded) {
          b.state = 'recover';
          b.shieldActive = false;
          b.diamondArmor = false;
          b.vortexActive = false;
          b.activePatternLabel = '';
          b.stateTimer = b.phase === 2 ? 0.85 : 1.12;
        }
      }
    }

    var grav = 1850 * ((world.theme && world.theme.gravityMultiplier) || 1);
    if (!b.grounded || b.vy !== 0) b.vy += grav * dt;
    b.x += b.vx * dt * slowMult;
    b.y += b.vy * dt * slowMult;

    b.x = Math.max(40, Math.min(world.width - b.w - 40, b.x));
    if (b.y + b.h >= world.groundY) {
      var wasAir = !b.grounded && b.vy > 300;
      b.y = world.groundY - b.h;
      b.vy = 0;
      b.grounded = true;
      if (wasAir) {
        if (b.activePattern === 'he_sky_bounce' && b.bounceCount > 0) {
          b.bounceCount -= 1;
          if (camera) camera.addShake(6.5, 0.14);
          if (AjunGame.Sound) AjunGame.Sound.bossSlam();
          addProj({ kind: 'air_ring', x: b.x + b.w / 2, y: world.groundY - 24, vx: -290, vy: 0, radius: 15, color: '#74c0fc', damage: b.damage, life: 2.2 });
          addProj({ kind: 'air_ring', x: b.x + b.w / 2, y: world.groundY - 24, vx: 290, vy: 0, radius: 15, color: '#74c0fc', damage: b.damage, life: 2.2 });
          b.facing = dx >= 0 ? 1 : -1;
          b.vx = b.facing * (b.data.speed || 165) * 1.4;
          b.vy = -660;
          b.grounded = false;
        } else if (
          b.activePattern === 'h_hop_slam' ||
          b.activePattern === 'he_sky_bounce' ||
          b.activePattern === 'li_battery_slam' ||
          b.activePattern === 'b_golem_slam' ||
          b.activePattern === 'o_cyclone_slam'
        ) {
          if (camera) camera.addShake(7.5, 0.16);
          if (AjunGame.Sound) AjunGame.Sound.bossSlam();
          var waveKind = b.activePattern === 'h_hop_slam' ? 'flame_wave'
            : b.activePattern === 'o_cyclone_slam' ? 'wind_blade'
            : b.activePattern === 'b_golem_slam' ? 'prism_shard'
            : b.activePattern === 'li_battery_slam' ? 'volt_bolt'
            : 'air_ring';
          addProj({ kind: waveKind, x: b.x + b.w / 2, y: world.groundY - 24, vx: -315, vy: 0, wallBounce: waveKind === 'prism_shard' ? 1 : 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.4 });
          addProj({ kind: waveKind, x: b.x + b.w / 2, y: world.groundY - 24, vx: 315, vy: 0, wallBounce: waveKind === 'prism_shard' ? 1 : 0, radius: 15, color: b.data.accentColor || '#ffe066', damage: b.damage, life: 2.4 });
          if (b.activePattern === 'li_battery_slam') {
            addHazard({ kind: 'floor_arc', x: Math.max(60, b.x - 140), y: world.groundY - 38, w: 94, h: 38, color: '#ff8787', telegraphTimer: 0.34, activeTimer: 0.9 });
            addHazard({ kind: 'floor_arc', x: Math.min(world.width - 150, b.x + b.w + 46), y: world.groundY - 38, w: 94, h: 38, color: '#ff8787', telegraphTimer: 0.34, activeTimer: 0.9 });
          }
        }
      }
    }

    // 접촉 피해 (그로기 중에는 접촉 피해 없음)
    if (b.state !== 'stagger') {
      if (
        player.x + 10 < b.x + b.w - 10 &&
        player.x + player.w - 10 > b.x + 10 &&
        player.y + 10 < b.y + b.h - 10 &&
        player.y + player.h - 8 > b.y + 8
      ) {
        player.takeDamage(b.damage, b.x + b.w / 2, camera);
      }
    }

    // 보스 투사체
    var spawnExtras = [];
    projectiles = projectiles.filter(function (pr) {
      if (pr.parried) return false;
      pr.age += dt;
      pr.life -= dt;
      pr.spin = pr.age * 7;

      // 베릴륨 정지 조준 보석 탄
      if (pr.holdTimer > 0) {
        pr.holdTimer -= dt;
        if (pr.holdTimer <= 0 && !pr.aimed) {
          pr.aimed = true;
          var tdx = (player.x + player.w / 2) - pr.x;
          var tdy = (player.y + player.h / 2) - pr.y;
          var len = Math.max(1, Math.hypot(tdx, tdy));
          pr.vx = (tdx / len) * (pr.aimSpeed || 380);
          pr.vy = (tdy / len) * (pr.aimSpeed || 380);
        }
        return pr.life > 0;
      }

      // 산소 연소 불덩이 크기 팽창
      if (pr.growRate > 0 && pr.radius < pr.maxRadius) {
        pr.radius = Math.min(pr.maxRadius, pr.radius + pr.growRate * dt);
      }

      if (pr.gravity) pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      if (pr.waveAmp) {
        if (pr.gravity) {
          pr.baseY += pr.vy * dt;
          pr.y = pr.baseY + Math.sin(pr.age * pr.waveFreq) * pr.waveAmp * 0.45;
        } else {
          pr.y = pr.baseY + Math.sin(pr.age * pr.waveFreq) * pr.waveAmp;
        }
      } else {
        pr.y += pr.vy * dt;
      }

      // 붕소 프리즘 벽 반사
      if (pr.wallBounce > 0) {
        if (pr.x < pr.radius + 16) {
          pr.x = pr.radius + 16;
          pr.vx = Math.abs(pr.vx);
          pr.wallBounce -= 1;
        } else if (pr.x > world.width - pr.radius - 16) {
          pr.x = world.width - pr.radius - 16;
          pr.vx = -Math.abs(pr.vx);
          pr.wallBounce -= 1;
        }
        if (pr.y < pr.radius + 16) {
          pr.y = pr.radius + 16;
          pr.vy = Math.abs(pr.vy);
          pr.wallBounce -= 1;
        }
      }

      // 바닥 탄성 반사 (+ 플루오린 산성 구슬 스파크!)
      if (pr.bounce && pr.y > world.groundY - pr.radius) {
        pr.y = world.groundY - pr.radius;
        pr.vy = -Math.abs(pr.vy) * pr.bounce;
        if (pr.bounceSparks) {
          spawnExtras.push({ kind: 'volt_bolt', x: pr.x, y: pr.y - 4, vx: -175, vy: -190, gravity: 560, radius: 9, color: '#a9e34b', life: 0.9, damage: Math.max(6, Math.round(pr.damage * 0.65)) });
          spawnExtras.push({ kind: 'volt_bolt', x: pr.x, y: pr.y - 4, vx: 175, vy: -190, gravity: 560, radius: 9, color: '#a9e34b', life: 0.9, damage: Math.max(6, Math.round(pr.damage * 0.65)) });
          pr.bounceSparks = false;
        }
      }

      // 수소 거품 펑! 불꽃 미니 폭발
      if (pr.popEmbers && pr.life <= 0) {
        if (AjunGame.Vfx) AjunGame.Vfx.spawnBurst(pr.x, pr.y, '#ff922b', 28, 6);
        spawnExtras.push({ kind: 'crimson_spark', x: pr.x, y: pr.y, vx: -130, vy: -90, gravity: 320, radius: 9, color: '#ffe066', life: 0.75, damage: Math.max(6, Math.round(pr.damage * 0.65)) });
        spawnExtras.push({ kind: 'crimson_spark', x: pr.x, y: pr.y, vx: 130, vy: -90, gravity: 320, radius: 9, color: '#ffe066', life: 0.75, damage: Math.max(6, Math.round(pr.damage * 0.65)) });
        return false;
      }

      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      if (Math.hypot(pcx - pr.x, pcy - pr.y) < pr.radius + 16) {
        if (player.invulnTimer > 0) {
          player.tryPerfectDodge(pr.x, camera);
          return true;
        }
        player.takeDamage(pr.damage, pr.x, camera);
        return false;
      }
      return pr.life > 0 && pr.x > -70 && pr.x < world.width + 70 && pr.y > -120 && pr.y < world.groundY + 45;
    });
    spawnExtras.forEach(function (ex) { addProj(ex); });

    // 보스 바닥/낙하 위험 구역 & 헬륨 상승 기류
    hazards = hazards.filter(function (hz) {
      if (hz.telegraphTimer > 0) {
        hz.telegraphTimer = Math.max(0, hz.telegraphTimer - dt);
        return true;
      }
      hz.activeTimer -= dt;
      var overlap = (
        player.x + 10 < hz.x + hz.w - 6 &&
        player.x + player.w - 10 > hz.x + 6 &&
        player.y + 8 < hz.y + hz.h &&
        player.y + player.h - 4 > hz.y
      );
      if (overlap) {
        if (hz.nonDamaging && hz.kind === 'updraft_lift') {
          player.vy = Math.min(player.vy, -560);
          player.grounded = false;
        } else if (hz.kind === 'cryo_mist') {
          player.vx *= 0.85;
          if (!hz.hitPlayer) {
            if (player.invulnTimer > 0) {
              player.tryPerfectDodge(hz.x + hz.w / 2, camera);
            } else {
              hz.hitPlayer = true;
              player.takeDamage(Math.max(6, Math.round(hz.damage * 0.72)), hz.x + hz.w / 2, camera);
              if (player.spawnPopup) player.spawnPopup(player.x + player.w / 2, player.y - 26, '빙결!', '#a5d8ff', 1.0);
            }
          }
        } else if (!hz.hitPlayer) {
          if (player.invulnTimer > 0) {
            player.tryPerfectDodge(hz.x + hz.w / 2, camera);
          } else {
            hz.hitPlayer = true;
            player.takeDamage(Math.max(6, Math.round(hz.damage * 0.85)), hz.x + hz.w / 2, camera);
          }
        }
      }
      return hz.activeTimer > 0;
    });

    // 네온 & 프리즘 레이저 빔
    lasers = lasers.filter(function (ls) {
      if (ls.telegraphTimer > 0) {
        ls.telegraphTimer = Math.max(0, ls.telegraphTimer - dt);
        if (ls.telegraphTimer === 0 && AjunGame.Sound) AjunGame.Sound.chargeSlash();
        return true;
      }
      ls.activeTimer -= dt;
      if (ls.hitCooldown > 0) ls.hitCooldown = Math.max(0, ls.hitCooldown - dt);
      var pcx = player.x + player.w / 2;
      var pcy = player.y + player.h / 2;
      if (ls.hitCooldown <= 0 && distPointToSeg(pcx, pcy, ls.x1, ls.y1, ls.x2, ls.y2) < ls.width * 0.52 + 13) {
        if (player.invulnTimer > 0) {
          player.tryPerfectDodge(ls.x1, camera);
        } else {
          ls.hitCooldown = 0.45;
          player.takeDamage(ls.damage, ls.x1, camera);
        }
      }
      return ls.activeTimer > 0;
    });

    void onDefeat;
  }

  function damage(amount, knockDir, player, isCrit, label, onDefeat, attackDir, opts) {
    if (!current || current.dead) return;
    opts = opts || {};
    var finalDmg = amount;
    var popupLabel = label;
    var popupColor = isCrit ? '#ffe066' : '#fffdf4';

    // 붕소(B) 유리 방패: 정면 공격 35%, 포고/뒤치기/관통/공진 파쇄로 격파 시 큰 그로기
    if (current.shieldActive) {
      var fromFront = (knockDir || 1) === -current.facing;
      if (attackDir === 'down' || opts.armorPierce || opts.shatterShield || !fromFront) {
        current.shieldActive = false;
        current.shieldTimer = 0;
        finalDmg = Math.round(amount * (opts.shatterShield ? 1.5 : 1.35));
        popupLabel = (opts.shatterShield ? '공진 파쇄! ' : '방패 격파! ') + finalDmg;
        popupColor = '#63e6be';
        addStagger(current.maxStagger * 0.55, player, null);
        if (AjunGame.Sound) AjunGame.Sound.crit();
      } else {
        finalDmg = Math.max(1, Math.round(amount * 0.35));
        popupLabel = '유리 반사 ' + finalDmg;
        popupColor = '#99e9f2';
      }
    } else if (current.diamondArmor && (opts.shatterShield)) {
      current.diamondArmor = false;
      finalDmg = Math.round(amount * 1.45);
      popupLabel = '다이아 파쇄! ' + finalDmg;
      popupColor = '#63e6be';
      addStagger(current.maxStagger * 0.45, player, null);
    } else if (current.diamondArmor && !opts.armorPierce) {
      finalDmg = Math.max(1, Math.round(amount * 0.4));
      popupLabel = '다이아 방어 ' + finalDmg;
      popupColor = '#a5d8ff';
    } else if (current.state === 'stagger') {
      finalDmg = Math.round(amount * 1.35);
      popupColor = '#ffe066';
    }

    current.hp = Math.max(0, current.hp - finalDmg);
    current.hitFlash = 0.14;
    current.vx += (knockDir || 1) * (current.state === 'stagger' ? 20 : 45);
    player.spawnPopup(
      current.x + current.w / 2,
      current.y - 16,
      popupLabel || (finalDmg + (isCrit ? ' 치명!' : '!')),
      popupColor,
      isCrit ? 1.28 : 1.05
    );

    if (current.hp > 0 && current.state !== 'stagger') {
      var stagGain = finalDmg * (opts.staggerMult || 1);
      addStagger(stagGain, player, null);
    }

    if (current.hp <= 0) {
      current.dead = true;
      projectiles = [];
      hazards = [];
      lasers = [];
      if (AjunGame.Vfx) {
        AjunGame.Vfx.triggerSlowMo(0.3, 0.35);
        AjunGame.Vfx.triggerFlash('#ffe066', 0.38, 0.3);
        AjunGame.Vfx.spawnBurst(current.x + current.w / 2, current.y + current.h / 2, '#ffe066', 90, 12);
      }
      if (AjunGame.Sound) AjunGame.Sound.bossDefeat();
      if (onDefeat) onDefeat(current);
    }
  }

  return {
    getCurrent: function () { return current; },
    getProjectiles: function () { return projectiles; },
    getHazards: function () { return hazards; },
    getLasers: function () { return lasers; },
    spawn: spawn,
    update: update,
    damage: damage,
    addStagger: addStagger,
    clear: clear
  };
})();
