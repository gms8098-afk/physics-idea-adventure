/**
 * 《물리 이데아 모험: 원소의 계곡》 메인 게임 루프 (AAA 업그레이드판)
 * - 타이틀 화면 -> 밤 오로라 베이스캠프 -> 하데스 4챔버 탐험 -> 주기율표 원소 보스전(10종 고유 패턴) -> 복귀 리포트
 * - 컵헤드 핑크 패리 · 하데스 완벽 회피/듀오 축복/리롤 · 차지 강타 · 콤보 · 코믹 VFX & 아이리스 전환
 */
(function () {
  var PREF_SWAP_KEY = 'ajun_touch_layout_v2';
  var PREF_TOUCH_KEY = 'ajun_controls_touch_hidden_v1';

  var gameRoot = document.getElementById('game-root');
  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');
  var lowHpVignette = document.getElementById('low-hp-vignette');
  var hudComboBadge = document.getElementById('hud-combo-badge');
  var hudComboNum = document.getElementById('hud-combo-num');
  var hudComboTier = document.getElementById('hud-combo-tier');

  var controlsLayer = document.getElementById('controls-layer');
  var titleOverlay = document.getElementById('title-overlay');
  var titleSlotStrip = document.getElementById('title-slot-strip');
  var btnStartGame = document.getElementById('btn-start-game');
  var btnStartLabel = document.getElementById('btn-start-label');
  var btnTitleSaves = document.getElementById('btn-title-saves');
  var btnTitleKeys = document.getElementById('btn-title-keys');
  var btnTitleCodex = document.getElementById('btn-title-codex');
  var titleKeysEl = document.getElementById('title-keys');

  var hintSpell = document.getElementById('hint-spell');
  var hintAttack = document.getElementById('hint-attack');
  var hintDash = document.getElementById('hint-dash');
  var hintJump = document.getElementById('hint-jump');
  var hintLeft = document.getElementById('hint-left');
  var hintRight = document.getElementById('hint-right');
  var btnAttack = document.getElementById('btn-attack');

  var hudPortrait = document.getElementById('hud-portrait');
  var hudCharName = document.getElementById('hud-char-name');
  var hudIdeaType = document.getElementById('hud-idea-type');
  var hudTraitBadge = document.getElementById('hud-trait-badge');
  var hudPartnerBadge = document.getElementById('hud-partner-badge');
  var hudPartnerPortrait = document.getElementById('hud-partner-portrait');
  var hintTagHud = document.getElementById('hint-tag-hud');
  var hudHpTrail = document.getElementById('hud-hp-trail');
  var hudHpFill = document.getElementById('hud-hp-fill');
  var hudHpText = document.getElementById('hud-hp-text');
  var hudSoulFill = document.getElementById('hud-soul-fill');
  var hudSoulText = document.getElementById('hud-soul-text');
  var btnFocus = document.getElementById('btn-focus');
  var btnSpell = document.getElementById('btn-spell');
  var btnTag = document.getElementById('btn-tag');
  var tagBtnPortrait = document.getElementById('tag-btn-portrait');
  var tagBtnCd = document.getElementById('tag-btn-cd');
  var hintTag = document.getElementById('hint-tag');
  var hudDdBadge = document.getElementById('hud-dd-badge');
  var hudDdCnt = document.getElementById('hud-dd-cnt');
  var btnQuickPotion = document.getElementById('btn-quick-potion');
  var hudPotionCnt = document.getElementById('hud-potion-cnt');
  var hudBoonStrip = document.getElementById('hud-boon-strip');

  var hudStageBadge = document.getElementById('hud-stage-badge');
  var hudStageIcon = document.getElementById('hud-stage-icon');
  var hudStageText = document.getElementById('hud-stage-text');
  var hudChamberDots = document.getElementById('hud-chamber-dots');
  var bossHud = document.getElementById('boss-hud');
  var bossAtomicNum = document.getElementById('boss-atomic-num');
  var bossSymbol = document.getElementById('boss-symbol');
  var bossName = document.getElementById('boss-name');
  var bossPhaseTag = document.getElementById('boss-phase-tag');
  var bossHpTrailEl = document.getElementById('boss-hp-trail');
  var bossHpFill = document.getElementById('boss-hp-fill');
  var bossStaggerFill = document.getElementById('boss-stagger-fill');

  var hudRunCoins = document.getElementById('hud-run-coins');
  var hudStarShards = document.getElementById('hud-star-shards');
  var hudPermGold = document.getElementById('hud-perm-gold');
  var dashRingProgress = document.getElementById('dash-ring-progress');

  var btnSwitchChar = document.getElementById('btn-switch-char');
  var btnOpenInv = document.getElementById('btn-open-inv');
  var btnOpenCamp = document.getElementById('btn-open-camp');
  var btnNightMode = document.getElementById('btn-night-mode');
  var btnSwapHands = document.getElementById('btn-swap-hands');
  var btnToggleTouch = document.getElementById('btn-toggle-touch');
  var btnToggleSound = document.getElementById('btn-toggle-sound');
  var btnOpenCodex = document.getElementById('btn-open-codex');
  var btnOpenSettings = document.getElementById('btn-open-settings');
  var btnPause = document.getElementById('btn-pause');
  var kbdFocusPill = document.getElementById('kbd-focus-pill');
  var gameToast = document.getElementById('game-toast');
  var bossIntroBanner = document.getElementById('boss-intro-banner');
  var achievementToast = document.getElementById('achievement-toast');
  var fpsPill = document.getElementById('fps-pill');
  var firstRunGuide = document.getElementById('first-run-guide');
  var btnDismissGuide = document.getElementById('btn-dismiss-guide');

  var MOON_SVG = '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.2 8.2 0 1 0 10 10z" fill="#edd07b" stroke="#5b3d10" stroke-width="1.4" stroke-linejoin="round"/>';
  var SUN_SVG = '<circle cx="12" cy="12" r="4.8" fill="#d9a63b" stroke="#5c3b0e" stroke-width="1.5"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" stroke="#99641b" stroke-width="1.8" stroke-linecap="round"/>';
  var BOON_ICON_MAP = {
    galileo: 'compass',
    newton: 'leaf',
    faraday: 'bolt',
    joule: 'flame',
    maxwell: 'sparkles',
    einstein: 'moon',
    rutherford: 'shield'
  };
  var DASH_CIRC = 2 * Math.PI * 46;
  dashRingProgress.style.strokeDasharray = String(DASH_CIRC);

  AjunGame.Assets.preloadAll();

  var toastTimer = null;
  function showToast(msg, ms) {
    if (!gameToast) return;
    gameToast.textContent = msg;
    gameToast.classList.remove('is-hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      gameToast.classList.add('is-hidden');
    }, ms || 2200);
  }

  var introTimer = null;
  function showBossIntro(bossData) {
    if (!bossIntroBanner) return;
    var accent = bossData.primaryColor || '#e85d56';
    var bossSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getBossPath(bossData));
    bossIntroBanner.innerHTML =
      '<div class="boss-intro-row">' +
        '<img class="boss-intro-portrait" src="' + bossSrc + '" alt="' + bossData.bossName + '">' +
        '<div class="boss-intro-copy">' +
          '<div class="boss-intro-tag" style="background:' + accent + '">주기율표 NO.' + bossData.atomicNumber + ' · ' + bossData.symbol + ' (' + bossData.category + ')</div>' +
          '<div class="boss-intro-name">' + bossData.bossName + '</div>' +
          '<div class="boss-intro-tip">과학 상식 · ' + bossData.scienceTip + '</div>' +
        '</div>' +
      '</div>';
    bossIntroBanner.classList.remove('is-hidden');
    if (introTimer) clearTimeout(introTimer);
    introTimer = setTimeout(function () {
      bossIntroBanner.classList.add('is-hidden');
    }, 3200);
    if (AjunGame.Sound) AjunGame.Sound.bossIntro();
  }

  var achQueue = [];
  var achShowing = false;
  var achTimer = null;
  function pumpAchievementToast() {
    if (achShowing || !achQueue.length || !achievementToast) return;
    var ach = achQueue.shift();
    achShowing = true;
    var rewardParts = [];
    if (ach.rewardStars > 0) rewardParts.push((AjunGame.Icons ? AjunGame.Icons.svg('star', 'ico-xs') : '') + ' 별조각 +' + ach.rewardStars);
    if (ach.rewardGold > 0) rewardParts.push((AjunGame.Icons ? AjunGame.Icons.svg('gem', 'ico-xs') : '') + ' 영구 머니 +' + ach.rewardGold);
    achievementToast.innerHTML =
      '<div class="ach-toast-icon">' + (AjunGame.Icons ? AjunGame.Icons.svg(ach.icon || 'trophy', 'ico-md') : '') + '</div>' +
      '<div class="ach-toast-copy">' +
        '<span class="ach-toast-tag">업적 달성 · ' + (ach.category || '모험') + '</span>' +
        '<strong class="ach-toast-title">' + ach.name + '</strong>' +
        (rewardParts.length ? '<span class="ach-toast-reward">' + rewardParts.join(' · ') + '</span>' : '') +
      '</div>';
    achievementToast.classList.remove('is-hidden');
    if (AjunGame.Sound && AjunGame.Sound.achievement) AjunGame.Sound.achievement();
    if (achTimer) clearTimeout(achTimer);
    achTimer = setTimeout(function () {
      achievementToast.classList.add('is-hidden');
      achShowing = false;
      setTimeout(pumpAchievementToast, 220);
    }, 3400);
  }
  function enqueueAchievementToast(ach) {
    if (!ach) return;
    achQueue.push(ach);
    pumpAchievementToast();
  }

  var world = AjunGame.ChamberBuilder.buildBasecamp(AjunGame.Save.getPersist());
  var player = new AjunGame.Player(world, 220, world.groundY - window.GAME_CONFIG.PLAYER_BASE.height);
  player.character = AjunGame.Save.getSelectedCharacter();
  player.applyStats(true);
  var camera = new AjunGame.Camera(world.width, world.height);

  var viewWidth = 1180;
  var viewHeight = 720;
  var hitStopTimer = 0;
  var gameStarted = false;
  var playerHpTrail = 100;
  var bossHpTrail = 100;

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = window.innerWidth;
    var cssH = window.innerHeight;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    viewHeight = 720;
    viewWidth = Math.round(viewHeight * (cssW / Math.max(1, cssH)));
    var scale = canvas.width / viewWidth;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    camera.setViewport(viewWidth, viewHeight);
  }
  resizeCanvas();
  camera.snapTo(player);
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', function () { setTimeout(resizeCanvas, 120); });

  function rebuildCameraForWorld() {
    camera = new AjunGame.Camera(world.width, world.height);
    camera.setViewport(viewWidth, viewHeight);
    player.world = world;
    camera.snapTo(player);
  }

  function renderCharHud() {
    var ch = player.character;
    hudCharName.textContent = ch.name;
    hudIdeaType.textContent = ch.ideaType;
    hudIdeaType.style.background = '';
    hudPortrait.style.background = '';
    hudPortrait.style.borderColor = '';
    hudPortrait.innerHTML = AjunGame.Assets.getIconHtml(ch, ch.fallbackEmoji);
    hudTraitBadge.textContent = ch.traitName;

    var partner = (AjunGame.Save && AjunGame.Save.getPartnerCharacter) ? AjunGame.Save.getPartnerCharacter() : null;
    if (hudPartnerBadge) {
      hudPartnerBadge.classList.toggle('is-hidden', !partner);
      if (partner && hudPartnerPortrait) {
        hudPartnerPortrait.innerHTML = AjunGame.Assets.getIconHtml(partner, partner.fallbackEmoji);
      }
    }
    if (btnTag) {
      btnTag.classList.toggle('is-hidden', !partner);
      if (partner && tagBtnPortrait) {
        tagBtnPortrait.innerHTML = AjunGame.Assets.getIconHtml(partner, partner.fallbackEmoji);
      }
    }
  }

  function doEnterBasecamp(resetToSpawn) {
    AjunGame.Monsters.clear();
    AjunGame.Boss.clear();
    AjunGame.Loot.clear();
    if (AjunGame.Vfx) AjunGame.Vfx.clear();
    if (AjunGame.VfxAtlas) AjunGame.VfxAtlas.clear();
    AjunGame.Save.getRun().inBasecamp = true;
    world = AjunGame.ChamberBuilder.buildBasecamp(AjunGame.Save.getPersist());
    player.x = resetToSpawn === false ? Math.min(player.x, 1200) : 240;
    player.y = world.groundY - player.h;
    player.vx = 0; player.vy = 0;
    player.applyStats(true);
    playerHpTrail = 100;
    rebuildCameraForWorld();
    if (AjunGame.Sound) AjunGame.Sound.setMusicMode('basecamp');
    syncHud(true);
  }

  function enterBasecamp(resetToSpawn, instant) {
    if (!instant && gameStarted && AjunGame.Vfx && !AjunGame.Vfx.isTransitioning()) {
      AjunGame.Vfx.startTransition(function () { doEnterBasecamp(resetToSpawn); }, 0.36);
      return;
    }
    doEnterBasecamp(resetToSpawn);
  }

  function doEnterChamber(stageIdx, chamberIdx, rewardType, opts) {
    AjunGame.Monsters.clear();
    AjunGame.Boss.clear();
    AjunGame.Loot.clear();
    if (AjunGame.Vfx) AjunGame.Vfx.clear();
    if (AjunGame.VfxAtlas) AjunGame.VfxAtlas.clear();

    var run = AjunGame.Save.getRun();
    var compactBoardMode = Boolean((opts && opts.compactBoardMode != null) ? opts.compactBoardMode : run.boardMode);
    var totalCh = compactBoardMode ? 3 : 4;
    run.stageIndex = stageIdx;
    run.chamberIndex = chamberIdx;
    run.chamberRewardType = rewardType || 'boon';
    run.inBasecamp = false;
    run.usedDeathDefianceThisRoom = false;

    var nightMode = AjunGame.TimeOfDay.isNight();
    run.nightChallenge = nightMode;
    world = AjunGame.ChamberBuilder.buildChamber(stageIdx, chamberIdx, rewardType, nightMode, { compactBoardMode: compactBoardMode });
    player.x = 140;
    player.y = world.groundY - player.h;
    player.vx = 0; player.vy = 0;
    player.applyStats(false);
    bossHpTrail = 100;
    rebuildCameraForWorld();

    if (world.mode === 'boss') {
      run.bossTookDamage = false;
      world.bossIntroTimer = 2.4;
      var b = AjunGame.Boss.spawn(world.bossData, world);
      camera.snapTo(player, b);
      showBossIntro(b.data);
      if (AjunGame.Sound) AjunGame.Sound.setMusicMode('boss', stageIdx);
    } else if (world.mode === 'combat') {
      var waveCnt = world.spawnWaves.shift() || 3;
      world.wavesLeft = world.spawnWaves.length;
      AjunGame.Monsters.spawnWave(world, waveCnt, nightMode, rewardType === 'elite');
      if (AjunGame.Sound) AjunGame.Sound.setMusicMode('stage', stageIdx);
      showToast(world.bossData.atomicNumber + '번 ' + world.bossData.elementName + ' · ' + (chamberIdx + 1) + '/' + totalCh + ' 방 출발!');
    } else {
      if (AjunGame.Sound) AjunGame.Sound.setMusicMode('basecamp');
      showToast('숲속 쉼터 도착! 체력을 회복하고 상점을 둘러보세요.');
    }
    syncHud(true);
  }

  function enterChamber(stageIdx, chamberIdx, rewardType, instant, opts) {
    if (!instant && gameStarted && AjunGame.Vfx && !AjunGame.Vfx.isTransitioning()) {
      AjunGame.Vfx.startTransition(function () { doEnterChamber(stageIdx, chamberIdx, rewardType, opts); }, 0.36);
      return;
    }
    doEnterChamber(stageIdx, chamberIdx, rewardType, opts);
  }

  function startRunAtStage(stageIdx, instant) {
    AjunGame.Save.startNewRun(stageIdx, AjunGame.TimeOfDay.isNight());
    player.soul = 20;
    player.comboCount = 0;
    player.comboTimer = 0;
    player.applyStats(true);
    enterChamber(stageIdx, 0, 'boon', instant);
  }

  function useBerryPotion() {
    if (player.hp >= player.maxHp) {
      showToast('체력이 이미 가득 차 있어요!');
      return false;
    }
    if (!AjunGame.Save.consumeRunItem('berry_potion', 1)) {
      showToast('달콤 열매 물약이 없어요!');
      return false;
    }
    player.hp = Math.min(player.maxHp, player.hp + 35);
    player.spawnShockwave(player.x + player.w / 2, player.y + player.h / 2, 84, '#ff6b6b', '물약 +35!', 0, 0);
    if (AjunGame.Sound) AjunGame.Sound.potion();
    syncHud(true);
    return true;
  }

  function handleMonsterDeath(m) {
    var run = AjunGame.Save.getRun();
    run.runKills += 1;
    if (AjunGame.Save.recordMonsterKill) {
      AjunGame.Save.recordMonsterKill(m && m.data ? m.data.id : null, AjunGame.TimeOfDay.isNight());
    }
    var boon = AjunGame.Save.getBoonEffects();
    if (boon.healOnKill > 0 && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + boon.healOnKill);
      player.spawnPopup(player.x + player.w / 2, player.y - 26, '+' + boon.healOnKill + ' 흡수', '#ff85b3', 0.9);
    }
    AjunGame.Loot.spawnMonsterLoot(m, AjunGame.TimeOfDay.isNight());
  }

  function handleBossDefeat(boss) {
    hitStopTimer = 0.08;
    var bx = boss.x + (boss.w || 100) * 0.5;
    var by = boss.y + (boss.h || 100) * 0.5;
    var bCol = (boss.data && boss.data.primaryColor) || '#ffe066';
    if (AjunGame.Vfx) {
      AjunGame.Vfx.triggerSlowMo(0.3, 0.45);
      AjunGame.Vfx.spawnBurst(bx, by, bCol, 68, 12);
      AjunGame.Vfx.spawnRing(bx, by, 150, '#fff3bf', 7);
      setTimeout(function () {
        if (!AjunGame.Vfx) return;
        AjunGame.Vfx.spawnBurst(bx - 42, by - 22, '#ffe066', 54, 10);
        AjunGame.Vfx.spawnRing(bx - 42, by - 22, 120, bCol, 6);
      }, 220);
      setTimeout(function () {
        if (!AjunGame.Vfx) return;
        AjunGame.Vfx.spawnBurst(bx + 44, by - 12, '#fff3bf', 78, 14);
        AjunGame.Vfx.spawnRing(bx + 44, by - 12, 185, bCol, 8);
      }, 440);
    }
    if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.75, 0.45, 260);
    if (camera) {
      camera.addShake(11, 0.35);
      camera.addZoom(0.055, 0.35);
    }
    if (AjunGame.Sound) AjunGame.Sound.stageClearFanfare();
    var run = AjunGame.Save.getRun();
    if (!run.bossTookDamage && AjunGame.Save.recordBossNoHit) {
      AjunGame.Save.recordBossNoHit();
    }
    if (run.usedDeathDefianceThisRoom && AjunGame.Save.recordDeathDefianceWin) {
      AjunGame.Save.recordDeathDefianceWin();
      run.usedDeathDefianceThisRoom = false;
    }
    var rCfg = window.GAME_CONFIG.ROGUELITE || {};
    var persistBefore = AjunGame.Save.getPersist();
    var wasDefeated = (persistBefore.defeatedBosses || []).indexOf(boss.data.id) >= 0;
    var rewMult = (AjunGame.Save.getRewardMult && AjunGame.Save.getRewardMult()) || 1;
    var clearMult = wasDefeated ? (rCfg.repeatBossMult || 0.65) : (rCfg.firstClearBossMult || 1.4);
    var payoutMult = (rCfg.bossRewardMult || 0.52) * clearMult * rewMult;
    var starGain = Math.max(1, Math.round((boss.data.rewards.starShards || 6) * payoutMult));
    var goldGain = Math.max(25, Math.round((boss.data.rewards.permGold || 100) * payoutMult));
    var isFinalStage = world.stageIndex >= AjunGame.DATA.BOSSES.length - 1;
    if (isFinalStage) {
      starGain += (rCfg.clearBonusStars || 4);
      goldGain += (rCfg.clearBonusGold || 360);
    }

    AjunGame.Loot.spawnBossLoot(boss);
    AjunGame.Save.addStarShards(starGain);
    AjunGame.Save.addPermGold(goldGain);
    AjunGame.Save.markBossDefeated(boss.data.id, world.stageIndex);

    var rewardTag = wasDefeated ? '재도전 보상' : '첫 격파 보너스!';
    if (isFinalStage) rewardTag += ' · 완주 보너스!';
    showToast(rewardTag + ' 별조각 +' + starGain + ' · 영구 머니 +' + goldGain, 3200);

    world.cleared = true;
    var hasNext = world.stageIndex + 1 < AjunGame.DATA.BOSSES.length;
    var clearOpts = null;
    if (run.boardMode && run.boardRun && AjunGame.BoardMap && AjunGame.BoardMap.markElementCleared) {
      var bProg = AjunGame.BoardMap.markElementCleared(run.boardRun, boss.data.atomicNumber);
      if (bProg.finished) {
        AjunGame.Save.addStarShards(4);
        AjunGame.Save.addPermGold(260);
        var pFin = AjunGame.Save.getPersist();
        pFin.clearCount = (pFin.clearCount || 0) + 1;
        AjunGame.Save.save();
        clearOpts = { boardMode: true, expeditionVictory: true, elementsCleared: bProg.elementsCleared };
        hasNext = false;
        showToast('보드 원정 완주! 보너스 별조각 +4 · 영구 머니 +260!', 3600);
      } else {
        clearOpts = { boardMode: true, expeditionVictory: false, boardRemaining: bProg.targetElements - bProg.elementsCleared };
        hasNext = true;
      }
    }
    setTimeout(function () {
      AjunGame.Modals.openStageClear(boss.data, hasNext, clearOpts);
    }, 950);
  }

  var combatHooks = {
    getTargets: function () {
      var arr = AjunGame.Monsters.getAll().slice();
      var boss = AjunGame.Boss.getCurrent();
      if (boss && !boss.dead) arr.push(boss);
      return arr;
    },
    damageTarget: function (target, dmg, knockDir, isCrit, label, attackDir, hitOpts) {
      if (target.isBoss) {
        AjunGame.Boss.damage(dmg, knockDir, player, isCrit, label, handleBossDefeat, attackDir, hitOpts);
      } else {
        AjunGame.Monsters.damage(target, dmg, knockDir, player, isCrit, label, handleMonsterDeath, attackDir, hitOpts);
      }
    }
  };

  function checkChamberCleared() {
    if (world.mode !== 'combat' || world.cleared) return;
    if (AjunGame.Monsters.getAll().length > 0) return;

    if (world.spawnWaves.length > 0) {
      var nextCount = world.spawnWaves.shift();
      world.wavesLeft = world.spawnWaves.length;
      AjunGame.Monsters.spawnWave(world, nextCount, AjunGame.TimeOfDay.isNight(), world.rewardType === 'elite');
      showToast('다음 몬스터 무리 등장!');
      return;
    }

    world.cleared = true;
    var run = AjunGame.Save.getRun();
    var cEff = (AjunGame.Save.getBoonEffects && AjunGame.Save.getBoonEffects()) || {};
    if (cEff.roomClearHeal > 0 && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + cEff.roomClearHeal);
      player.spawnPopup(player.x + player.w / 2, player.y - 34, '+' + cEff.roomClearHeal + ' 물 폭포 회복', '#38bdf8', 0.95);
    }
    if (run.usedDeathDefianceThisRoom && AjunGame.Save.recordDeathDefianceWin) {
      AjunGame.Save.recordDeathDefianceWin();
      run.usedDeathDefianceThisRoom = false;
    }
    if (AjunGame.Sound) AjunGame.Sound.doorOpen();

    if (world.chamberIndex === 0 || world.rewardType === 'boon' || world.rewardType === 'elite') {
      world.rewardPedestal = { x: 960, y: world.groundY, claimed: false, label: '과학자의 축복 제단!' };
      if (world.rewardType === 'elite') {
        AjunGame.Loot.spawnDrop('star', 910, world.groundY - 40, 4);
      }
      showToast('방 클리어! 빛나는 과학자 제단과 보상 문이 열렸어요!');
    } else if (world.rewardType === 'stars') {
      for (var s = 0; s < 3; s++) AjunGame.Loot.spawnDrop('star', 940 + s * 32, world.groundY - 50, 2);
      showToast('별조각 보물방 클리어! 별조각을 챙기세요!');
    } else if (world.rewardType === 'permGold') {
      for (var g = 0; g < 3; g++) AjunGame.Loot.spawnDrop('gem', 940 + g * 32, world.groundY - 50, 40);
      showToast('영구 머니 방 클리어! 영구 머니를 챙기세요!');
    }
    world.doors.forEach(function (d) { d.unlocked = true; });
  }

  function tryInteract() {
    if (AjunGame.Modals.isOpen()) return;
    var pcx = player.x + player.w / 2;

    if (world.mode === 'basecamp') {
      for (var i = 0; i < world.stations.length; i++) {
        var st = world.stations[i];
        if (Math.abs(pcx - st.x) < 100) {
          if (st.tab === 'depart') {
            if (AjunGame.BoardModal && AjunGame.BoardModal.openExpeditionMap) AjunGame.BoardModal.openExpeditionMap();
            else startRunAtStage(AjunGame.Save.getRun().stageIndex || 0);
          } else if (st.tab === 'inventory') AjunGame.Modals.openInventory();
          else AjunGame.Modals.openCamp(st.tab);
          return true;
        }
      }
      return false;
    }

    if (world.rewardPedestal && !world.rewardPedestal.claimed && Math.abs(pcx - world.rewardPedestal.x) < 110) {
      world.rewardPedestal.claimed = true;
      AjunGame.Modals.openBoonChooser();
      return true;
    }

    if (world.shopCart && Math.abs(pcx - world.shopCart.x) < 130) {
      player.hp = player.maxHp;
      AjunGame.Modals.openCamp('forge');
      return true;
    }

    for (var d = 0; d < world.doors.length; d++) {
      var door = world.doors[d];
      if (door.unlocked && Math.abs(pcx - door.x) < 90) {
        if (AjunGame.Sound) AjunGame.Sound.doorOpen();
        if (door.rewardType === 'boss') enterChamber(world.stageIndex, world.compactBoardMode ? 2 : 3, 'boss');
        else enterChamber(world.stageIndex, world.chamberIndex + 1, door.rewardType);
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!gameStarted || AjunGame.Modals.isOpen()) return;
    var rect = canvas.getBoundingClientRect();
    var wx = ((e.clientX - rect.left) / rect.width) * viewWidth + camera.x;

    if (world.mode === 'basecamp') {
      for (var i = 0; i < world.stations.length; i++) {
        var st = world.stations[i];
        if (Math.abs(wx - st.x) < 90) {
          if (st.tab === 'depart') {
            if (AjunGame.BoardModal && AjunGame.BoardModal.openExpeditionMap) AjunGame.BoardModal.openExpeditionMap();
            else startRunAtStage(AjunGame.Save.getRun().stageIndex || 0);
          } else if (st.tab === 'inventory') AjunGame.Modals.openInventory();
          else AjunGame.Modals.openCamp(st.tab);
          return;
        }
      }
    } else {
      if (world.rewardPedestal && !world.rewardPedestal.claimed && Math.abs(wx - world.rewardPedestal.x) < 85) {
        world.rewardPedestal.claimed = true;
        AjunGame.Modals.openBoonChooser();
        return;
      }
      if (world.shopCart && Math.abs(wx - world.shopCart.x) < 110) {
        player.hp = player.maxHp;
        AjunGame.Modals.openCamp('forge');
        return;
      }
      for (var d = 0; d < world.doors.length; d++) {
        var door = world.doors[d];
        if (door.unlocked && Math.abs(wx - door.x) < 80) {
          if (door.rewardType === 'boss') enterChamber(world.stageIndex, world.compactBoardMode ? 2 : 3, 'boss');
          else enterChamber(world.stageIndex, world.chamberIndex + 1, door.rewardType);
          return;
        }
      }
    }
  });

  function findCharById(charId) {
    var list = AjunGame.DATA.CHARACTERS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === charId) return list[i];
    }
    return list[0] || player.character;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTitleSlots() {
    if (!titleSlotStrip || !AjunGame.Save || !AjunGame.Save.getSlots) return;
    var slots = AjunGame.Save.getSlots();
    var activeSlot = AjunGame.Save.getActiveSlot();
    if (btnStartLabel) {
      btnStartLabel.textContent = (!activeSlot || activeSlot.empty)
        ? '새 모험 시작하기'
        : (activeSlot.name + ' 시작하기');
    }
    titleSlotStrip.innerHTML = slots.map(function (s) {
      var ch = findCharById(s.charId || 'kini');
      var badgeCls = s.isTestSlot ? ' is-test' : '';
      var badgeTxt = s.isActive ? '사용 중' : (s.isTestSlot ? '테스트' : '');
      var meta = s.empty
        ? '새로 시작하기'
        : ('캐릭터 ' + s.unlockedCount + '/10 · 보스 ' + s.clearedCount + '/10' + (s.clearCount > 0 ? (' · 완주 ' + s.clearCount + '회') : ''));
      var portHtml = s.empty
        ? (AjunGame.Icons ? AjunGame.Icons.svg('save', 'ico-sm') : '빈 칸')
        : AjunGame.Assets.getIconHtml(ch, ch.fallbackEmoji || '');
      return '<button type="button" class="title-slot-card' + (s.isActive ? ' is-selected' : '') + (s.empty ? ' is-empty' : '') + '" data-title-slot="' + s.id + '">' +
        '<span class="tslot-portrait">' + portHtml + '</span>' +
        '<span class="tslot-info">' +
          '<span class="tslot-top">' +
            '<strong>' + escapeHtml(s.name) + '</strong>' +
            (badgeTxt ? '<span class="tslot-badge' + badgeCls + '">' + badgeTxt + '</span>' : '') +
          '</span>' +
          '<div class="tslot-meta">' + meta + '</div>' +
        '</span>' +
      '</button>';
    }).join('');
    titleSlotStrip.querySelectorAll('[data-title-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.blur();
        var sid = parseInt(btn.getAttribute('data-title-slot'), 10);
        var res = AjunGame.Save.selectSlot(sid, true);
        if (AjunGame.Sound) AjunGame.Sound.ui();
        handleSlotChanged(res.slot);
        showToast(res.slot.name + ' 슬롯을 선택했어요!', 1600);
      });
    });
  }

  function handleSlotChanged() {
    player.setCharacter(AjunGame.Save.getSelectedCharacter());
    enterBasecamp(true, true);
    renderCharHud();
    renderTitleSlots();
    syncHud(true);
  }

  function syncKeyHints() {
    if (!AjunGame.Input || !AjunGame.Input.getBindingLabel) return;
    var leftLbl = AjunGame.Input.getBindingLabel('left', 1) || '←';
    var rightLbl = AjunGame.Input.getBindingLabel('right', 1) || '→';
    var upLbl = AjunGame.Input.getBindingLabel('up', 1) || '↑';
    var downLbl = AjunGame.Input.getBindingLabel('down', 1) || '↓';
    var jumpLbl = AjunGame.Input.getBindingLabel('jump', 2) || 'Z · Space';
    var attackLbl = AjunGame.Input.getBindingLabel('attack', 1) || 'X';
    var dashLbl = AjunGame.Input.getBindingLabel('dash', 2) || 'C · Shift';
    var focusLbl = AjunGame.Input.getBindingLabel('focus', 1) || 'A';
    var spellLbl = AjunGame.Input.getBindingLabel('spell', 1) || 'S';
    var tagLbl = AjunGame.Input.getBindingLabel('tag', 1) || 'R';
    var potionLbl = AjunGame.Input.getBindingLabel('potion', 1) || 'Q';
    var invLbl = AjunGame.Input.getBindingLabel('inventory', 1) || 'Tab';
    var interactLbl = AjunGame.Input.getBindingLabel('interact', 2) || 'F';

    if (hintLeft) hintLeft.textContent = leftLbl;
    if (hintRight) hintRight.textContent = rightLbl;
    if (hintJump) hintJump.textContent = jumpLbl;
    if (hintAttack) hintAttack.textContent = attackLbl;
    if (hintDash) hintDash.textContent = dashLbl;
    if (hintSpell) hintSpell.textContent = spellLbl;
    if (hintTag) hintTag.textContent = tagLbl;
    if (hintTagHud) hintTagHud.textContent = tagLbl;
    if (btnFocus) btnFocus.title = '이데아 에너지 33으로 집중 회복 (' + focusLbl + ')';
    if (btnQuickPotion) btnQuickPotion.title = '달콤 열매 물약 마시기 (' + potionLbl + ')';
    if (btnOpenInv) btnOpenInv.title = '모험 가방 열기 (' + invLbl + ')';
    if (titleKeysEl) {
      titleKeysEl.innerHTML =
        '<span class="tk-item"><kbd>' + leftLbl + '</kbd><kbd>' + rightLbl + '</kbd> 이동</span>' +
        '<span class="tk-item"><kbd>' + jumpLbl + '</kbd> 점프</span>' +
        '<span class="tk-item"><kbd>' + attackLbl + '</kbd> 공격</span>' +
        '<span class="tk-item"><kbd>' + dashLbl + '</kbd> 회피</span>' +
        '<span class="tk-item"><kbd>' + focusLbl + '</kbd> 회복</span>' +
        '<span class="tk-item"><kbd>' + spellLbl + '</kbd> 필살기</span>' +
        '<span class="tk-item"><kbd>' + tagLbl + '</kbd> 교대</span>' +
        '<span class="tk-item"><kbd>' + interactLbl + '</kbd> 열기</span>' +
        '<span class="tk-item"><kbd>' + invLbl + '</kbd> 가방</span>';
    }
  }

  var PREF_GUIDE_KEY = 'ajun_guide_dismissed_v1';
  var guideDismissed = false;
  try { guideDismissed = localStorage.getItem(PREF_GUIDE_KEY) === 'true'; } catch (e) {}

  function formatElapsedShort(sec) {
    var s = Math.max(0, Math.round(sec || 0));
    var mm = Math.floor(s / 60);
    var ss = s % 60;
    return (mm > 0 ? (mm + '분 ') : '') + ss + '초';
  }

  function openPauseMenu() {
    var run = AjunGame.Save.getRun();
    var totalCh = world.totalChambers || 4;
    var loc = world.mode === 'basecamp'
      ? '베이스캠프 · 안전 구역'
      : (world.bossData.atomicNumber + '번 ' + world.bossData.elementName + ' (' + (world.chamberIndex + 1) + '/' + totalCh + ' 방)');
    AjunGame.Modals.openPause({
      inBasecamp: world.mode === 'basecamp',
      locationText: loc,
      charName: player.character ? player.character.name : '키니',
      timeText: formatElapsedShort(run.elapsedSec || 0),
      kills: run.runKills || 0,
      boonCount: (run.activeBoons || []).length
    });
  }

  function returnToTitleScreen() {
    if (AjunGame.Save && AjunGame.Save.save) AjunGame.Save.save();
    if (bossIntroBanner) bossIntroBanner.classList.add('is-hidden');
    gameStarted = false;
    doEnterBasecamp(true);
    titleOverlay.classList.remove('is-hidden');
    if (gameRoot) gameRoot.classList.add('is-title');
    if (firstRunGuide) firstRunGuide.classList.add('is-hidden');
    AjunGame.Input.setModalLocked(true);
    renderTitleSlots();
    if (AjunGame.Sound) AjunGame.Sound.setMusicMode('title');
  }

  AjunGame.Modals.init({
    onUsePotion: useBerryPotion,
    onStatsChanged: function () { player.applyStats(false); syncHud(true); },
    onCharacterChanged: function (ch) { player.setCharacter(ch); renderCharHud(); renderTitleSlots(); syncHud(true); },
    onSlotChanged: handleSlotChanged,
    onCampDecorChanged: function () {
      if (world.mode === 'basecamp') {
        world = AjunGame.ChamberBuilder.buildBasecamp(AjunGame.Save.getPersist());
        player.world = world;
      }
    },
    onDepartStage: function (stageIdx) { startRunAtStage(stageIdx); },
    onBoonPicked: function (boon) {
      player.applyStats(false);
      player.spawnShockwave(player.x + player.w / 2, player.y + player.h / 2, 130, boon.color, boon.name + '!', 0, 0);
      showToast(boon.scientist + '의 축복 획득: ' + boon.name + '!');
      syncHud(true);
    },
    onReturnToBasecamp: function () {
      if (world.mode === 'boss' && world.cleared && world.stageIndex >= AjunGame.DATA.BOSSES.length - 1) {
        AjunGame.Save.getRun().stageIndex = 0;
      }
      enterBasecamp(true);
    },
    onReturnToTitle: returnToTitleScreen,
    onNextStage: function () {
      var run = AjunGame.Save.getRun();
      if (run.boardMode && run.boardRun) {
        if (!run.boardRun.finished) {
          AjunGame.BoardModal.openExpeditionMap();
        } else {
          AjunGame.Save.startBoardRun(run.boardRun.targetElements || 4, AjunGame.TimeOfDay.isNight());
          AjunGame.BoardModal.openExpeditionMap();
          showToast('새 주기율표 보드 원정을 시작해요!', 2400);
        }
        return;
      }
      if (world.stageIndex + 1 < AjunGame.DATA.BOSSES.length) {
        enterChamber(world.stageIndex + 1, 0, 'boon');
      } else {
        startRunAtStage(0);
        showToast('새 회차 시작! 1번 수소 들판부터 다시 출발!', 2800);
      }
    },
    getTouchLayout: function () { return touchLayout; },
    setTouchLayout: function (mode) { setTouchLayout(mode, false); },
    onToast: showToast
  });

  if (AjunGame.BoardModal && AjunGame.BoardModal.init) {
    AjunGame.BoardModal.init({
      onEnterElementNode: function (stageIdx) {
        player.soul = Math.max(player.soul || 0, 20);
        player.applyStats(false);
        enterChamber(stageIdx, 0, 'boon', false, { compactBoardMode: true });
      },
      onOpenLabBoon: function () {
        AjunGame.Modals.openBoonChooser();
      },
      onOpenForge: function (isDayDiscount) {
        player.hp = player.maxHp;
        showToast(isDayDiscount ? '화합물 합성대 도착! 체력 회복 · 낮 할인(-15%) 적용!' : '화합물 합성대 도착! 체력을 가득 회복했어요!', 2600);
        AjunGame.Modals.openCamp('forge');
      },
      onNightAnomalyClaimed: function (stars, gold) {
        showToast('별빛 광맥 발견! 별조각 +' + stars + ' · 영구 머니 +' + gold + '!', 3000);
      },
      onCloseToBasecamp: function () {
        syncHud(true);
      },
      onToast: showToast,
      onHudSync: function () { syncHud(true); }
    });
  }

  btnSwitchChar.addEventListener('click', function () { btnSwitchChar.blur(); AjunGame.Modals.openCamp('characters'); });
  btnOpenInv.addEventListener('click', function () { btnOpenInv.blur(); AjunGame.Modals.openInventory(); });
  btnOpenCamp.addEventListener('click', function () { btnOpenCamp.blur(); AjunGame.Modals.openCamp('forge'); });
  if (btnOpenCodex) btnOpenCodex.addEventListener('click', function () { btnOpenCodex.blur(); AjunGame.Modals.openCodex('achievements'); });
  if (btnPause) btnPause.addEventListener('click', function () { btnPause.blur(); openPauseMenu(); });
  if (btnOpenSettings) btnOpenSettings.addEventListener('click', function () { btnOpenSettings.blur(); AjunGame.Modals.openSettings('saves'); });
  if (btnTitleCodex) btnTitleCodex.addEventListener('click', function () { btnTitleCodex.blur(); AjunGame.Modals.openCodex('achievements'); });
  if (btnTitleSaves) btnTitleSaves.addEventListener('click', function () { btnTitleSaves.blur(); AjunGame.Modals.openSettings('saves'); });
  if (btnTitleKeys) btnTitleKeys.addEventListener('click', function () { btnTitleKeys.blur(); AjunGame.Modals.openSettings('audio'); });
  if (btnDismissGuide) btnDismissGuide.addEventListener('click', function () {
    guideDismissed = true;
    try { localStorage.setItem(PREF_GUIDE_KEY, 'true'); } catch (e) {}
    if (firstRunGuide) firstRunGuide.classList.add('is-hidden');
  });
  btnQuickPotion.addEventListener('click', function () { btnQuickPotion.blur(); useBerryPotion(); AjunGame.Input.focusGame(); });

  var touchLayout = 'standard', isTouchHidden = false;
  try {
    var savedLayout = localStorage.getItem(PREF_SWAP_KEY);
    touchLayout = savedLayout === 'left_action' ? 'left_action' : 'standard';
    isTouchHidden = localStorage.getItem(PREF_TOUCH_KEY) === 'true';
  } catch (e) {}
  function setTouchLayout(mode, silent) {
    touchLayout = mode === 'left_action' ? 'left_action' : 'standard';
    try { localStorage.setItem(PREF_SWAP_KEY, touchLayout); } catch (e) {}
    applyPrefs();
    if (!silent) {
      showToast(
        touchLayout === 'standard'
          ? '터치 배치: 왼쪽 이동 · 오른쪽 기술 (표준)'
          : '터치 배치: 왼쪽 기술 · 오른쪽 이동 (스케치)',
        2000
      );
    }
  }
  function setMedallion(btn, iconName, labelText) {
    if (!btn) return;
    var icoEl = btn.querySelector('.med-ico');
    var lblEl = btn.querySelector('.med-lbl');
    if (icoEl && AjunGame.Icons) icoEl.innerHTML = AjunGame.Icons.svg(iconName, 'ico-sm');
    if (lblEl) lblEl.textContent = labelText;
  }

  function applyPrefs() {
    var swapped = touchLayout === 'left_action';
    controlsLayer.classList.toggle('layout-swapped', swapped);
    btnSwapHands.classList.toggle('is-active', swapped);
    btnSwapHands.title = swapped
      ? '현재: 왼쪽 기술 · 오른쪽 이동 (눌러서 표준 배치로 전환)'
      : '현재: 왼쪽 이동 · 오른쪽 기술 (눌러서 스케치 배치로 전환)';
    controlsLayer.classList.toggle('touch-hidden', isTouchHidden);
    setMedallion(btnToggleTouch, 'gamepad', isTouchHidden ? '키보드' : '터치');
    btnToggleTouch.classList.toggle('is-active', isTouchHidden);
    var muted = AjunGame.Sound.isMuted();
    setMedallion(btnToggleSound, muted ? 'mute' : 'sound', muted ? '음소거' : '소리');
    btnToggleSound.classList.toggle('is-muted', muted);
    var isN = AjunGame.TimeOfDay.isNight();
    btnNightMode.classList.toggle('is-night-active', isN);
    setMedallion(btnNightMode, isN ? 'moon' : 'sun', isN ? '밤→낮' : '낮→밤');
  }
  btnNightMode.addEventListener('click', function () {
    btnNightMode.blur();
    AjunGame.TimeOfDay.togglePhase();
    var ev = AjunGame.TimeOfDay.consumeTransitionEvent();
    if (ev === 'to_night') {
      showToast('밤으로 전환했어요! (2분) 영구 재화 1.8배!', 2400);
    } else if (ev === 'to_day') {
      showToast('낮으로 전환했어요! (3분)', 2000);
    }
    applyPrefs();
    syncHud(true);
    AjunGame.Input.focusGame();
  });
  btnSwapHands.addEventListener('click', function () {
    btnSwapHands.blur();
    setTouchLayout(touchLayout === 'standard' ? 'left_action' : 'standard', false);
    AjunGame.Input.focusGame();
  });
  btnToggleTouch.addEventListener('click', function () {
    btnToggleTouch.blur();
    isTouchHidden = !isTouchHidden;
    try { localStorage.setItem(PREF_TOUCH_KEY, String(isTouchHidden)); } catch (e) {}
    applyPrefs();
    AjunGame.Input.focusGame();
  });
  btnToggleSound.addEventListener('click', function () {
    btnToggleSound.blur();
    AjunGame.Sound.toggleMute();
    applyPrefs();
    AjunGame.Input.focusGame();
  });

  kbdFocusPill.addEventListener('click', function () {
    AjunGame.Input.focusGame();
    kbdFocusPill.classList.add('is-hidden');
    showToast('매직키보드 입력이 준비되었어요!', 1600);
  });

  btnStartGame.addEventListener('click', function () {
    gameStarted = true;
    titleOverlay.classList.add('is-hidden');
    if (gameRoot) gameRoot.classList.remove('is-title');
    AjunGame.Sound.unlock();
    AjunGame.Sound.setMusicMode('basecamp');
    AjunGame.Input.setModalLocked(false);
    AjunGame.Input.focusGame();
    syncHud(true);
  });

  if (AjunGame.Save && AjunGame.Save.onAchievementUnlocked) {
    AjunGame.Save.onAchievementUnlocked(enqueueAchievementToast);
  }
  if (AjunGame.Save && AjunGame.Save.onDiscoveryUnlocked) {
    AjunGame.Save.onDiscoveryUnlocked(function (payload) {
      enqueueAchievementToast({
        name: payload.title,
        category: payload.subtitle || '비밀 발견!',
        icon: payload.icon || 'sparkles',
        rewardStars: 0,
        rewardGold: payload.rewardGold || 30
      });
    });
  }
  if (AjunGame.Input && AjunGame.Input.onGamepadChange) {
    AjunGame.Input.onGamepadChange(function (connected, name) {
      showToast(connected ? ('게임패드 연결됨: ' + name) : '게임패드 연결이 해제되었어요.', 2400);
    });
  }

  AjunGame.Input.init({
    onHardwareKey: function () {
      showToast('매직키보드 연결됨!', 1800);
      kbdFocusPill.classList.add('is-hidden');
    },
    onFocusChange: function (focused) {
      if (gameStarted && !AjunGame.Modals.isOpen() && !AjunGame.Input.hasHardwareKey()) {
        kbdFocusPill.classList.toggle('is-hidden', focused);
      } else {
        kbdFocusPill.classList.add('is-hidden');
      }
    }
  });
  AjunGame.Input.setModalLocked(true);

  function syncHud(force) {
    var persist = AjunGame.Save.getPersist();
    var run = AjunGame.Save.getRun();
    var hpPct = Math.max(0, Math.min(100, Math.round((player.hp / player.maxHp) * 100)));
    if (playerHpTrail > hpPct) playerHpTrail = Math.max(hpPct, playerHpTrail - 0.55);
    else playerHpTrail = hpPct;
    hudHpFill.style.width = hpPct + '%';
    if (hudHpTrail) hudHpTrail.style.width = Math.round(playerHpTrail) + '%';
    hudHpText.textContent = player.hp + ' / ' + player.maxHp;

    if (lowHpVignette) {
      lowHpVignette.classList.toggle('is-low', gameStarted && !run.inBasecamp && hpPct <= 30 && player.hp > 0);
    }

    if (firstRunGuide) {
      var showGuide = gameStarted && world.mode === 'basecamp' && (persist.totalRuns || 0) === 0 && !guideDismissed && !AjunGame.Modals.isOpen();
      firstRunGuide.classList.toggle('is-hidden', !showGuide);
    }

    var soulPct = Math.max(0, Math.min(100, Math.round(player.soul)));
    hudSoulFill.style.width = soulPct + '%';
    hudSoulText.textContent = '에너지 ' + Math.round(player.soul);
    btnFocus.classList.toggle('is-ready', player.soul >= window.GAME_CONFIG.SOUL.healCost && player.hp < player.maxHp);
    btnSpell.classList.toggle('is-ready', player.soul >= window.GAME_CONFIG.SOUL.spellCost);
    if (btnTag && tagBtnCd) {
      var tcd = player.tagCooldown || 0;
      btnTag.classList.toggle('is-cooldown', tcd > 0);
      tagBtnCd.textContent = tcd > 0 ? String(Math.ceil(tcd)) : '';
    }

    if (btnAttack) {
      var cr = player.getChargeRatio ? player.getChargeRatio() : 0;
      btnAttack.classList.toggle('is-charging', cr > 0.2 && !player.chargeReady);
      btnAttack.classList.toggle('is-charge-ready', Boolean(player.chargeReady));
    }

    if (hudComboBadge && hudComboNum && hudComboTier) {
      var cCnt = player.comboCount || 0;
      hudComboBadge.classList.toggle('is-hidden', cCnt < 2);
      if (cCnt >= 2) {
        hudComboNum.textContent = String(cCnt);
        var tierTxt = cCnt >= 25 ? '피해 +30%' : cCnt >= 12 ? '피해 +20%' : cCnt >= 5 ? '피해 +10%' : '';
        hudComboTier.textContent = tierTxt;
        hudComboTier.style.display = tierTxt ? 'inline-block' : 'none';
        hudComboBadge.classList.toggle('tier-hot', cCnt >= 5 && cCnt < 12);
        hudComboBadge.classList.toggle('tier-super', cCnt >= 12 && cCnt < 25);
        hudComboBadge.classList.toggle('tier-max', cCnt >= 25);
      }
    }

    var ddCount = run.deathDefiancesLeft || AjunGame.Save.getUpgradeLevel('death_defiance');
    if (hudDdCnt) hudDdCnt.textContent = String(ddCount);
    else if (hudDdBadge) hudDdBadge.textContent = String(ddCount);
    hudPotionCnt.textContent = String(run.runItems.berry_potion || 0);
    hudRunCoins.textContent = String(run.runCoins);
    hudStarShards.textContent = String(persist.starShards);
    hudPermGold.textContent = String(persist.permGold);

    if (player.dashCharges < player.maxDashCharges) {
      dashRingProgress.style.strokeDashoffset = String(DASH_CIRC * player.getDashCooldownRatio());
    } else {
      dashRingProgress.style.strokeDashoffset = '0';
    }

    var isNight = AjunGame.TimeOfDay.isNight();
    var timeRem = AjunGame.TimeOfDay.formatRemaining ? AjunGame.TimeOfDay.formatRemaining() : '';
    var timeTag = (isNight ? '밤 ' : '낮 ') + timeRem;
    hudStageBadge.classList.toggle('is-night', isNight);
    hudStageIcon.innerHTML = isNight ? MOON_SVG : SUN_SVG;
    if (world.mode === 'basecamp') {
      hudStageText.textContent = '베이스캠프 · 안전 구역 · ' + timeTag;
      if (hudChamberDots) hudChamberDots.classList.add('is-hidden');
    } else {
      var bs = world.bossData;
      var totalCh = world.totalChambers || 4;
      hudStageText.textContent = bs.atomicNumber + '번 ' + bs.elementName + '(' + bs.symbol + ') · ' + (world.chamberIndex + 1) + '/' + totalCh + ' 방 · ' + timeTag;
      if (hudChamberDots) {
        hudChamberDots.classList.remove('is-hidden');
        var dotKey = world.chamberIndex + '/' + totalCh;
        if (force || !hudChamberDots.childNodes.length || hudChamberDots.getAttribute('data-ci') !== dotKey) {
          hudChamberDots.setAttribute('data-ci', dotKey);
          var dots = '';
          for (var di = 0; di < totalCh; di++) {
            var cls = 'chamber-dot' + (di < world.chamberIndex ? ' is-done' : (di === world.chamberIndex ? ' is-now' : '')) + (di === totalCh - 1 ? ' is-boss' : '');
            dots += '<span class="' + cls + '"></span>';
          }
          hudChamberDots.innerHTML = dots;
        }
      }
    }

    var boss = AjunGame.Boss.getCurrent();
    if (boss && !boss.dead) {
      bossHud.classList.remove('is-hidden');
      bossHud.classList.toggle('is-staggered', boss.state === 'stagger');
      bossAtomicNum.textContent = String(boss.data.atomicNumber);
      bossSymbol.textContent = boss.data.symbol;
      bossName.textContent = boss.data.bossName;
      bossPhaseTag.textContent = boss.state === 'stagger' ? '그로기!' : (boss.phase + '페이즈');
      var bPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      if (bossHpTrail > bPct) bossHpTrail = Math.max(bPct, bossHpTrail - 0.65);
      else bossHpTrail = bPct;
      bossHpFill.style.width = bPct + '%';
      if (bossHpTrailEl) bossHpTrailEl.style.width = bossHpTrail + '%';
      if (bossStaggerFill) {
        var sPct = boss.state === 'stagger' ? 100 : Math.max(0, Math.min(100, (boss.stagger / Math.max(1, boss.maxStagger)) * 100));
        bossStaggerFill.style.width = sPct + '%';
      }
    } else {
      bossHud.classList.add('is-hidden');
    }

    if (force) {
      hudBoonStrip.innerHTML = run.activeBoons.map(function (b) {
        var iconHtml = AjunGame.Icons ? AjunGame.Icons.svg(BOON_ICON_MAP[b.scientistId] || 'sparkles', 'ico-xs') : '';
        return '<span class="mini-boon-seal" style="--seal-col:' + (b.color || '#c49b4e') + '" title="' + b.scientist + ': ' + b.name + '">' + iconHtml + '</span>';
      }).join('');
    }
  }

  AjunGame.Input.onConfigChange(syncKeyHints);
  renderCharHud();
  renderTitleSlots();
  syncKeyHints();
  applyPrefs();
  syncHud(true);

  // QA 자동 검증 전용 URL 쿼리(?qa=basecamp|camp|settings|audio|keys|pause|codex|achievement|monsters|combo|inv|boon|duo|doors|boss&stage=0..9|stage2|report)
  var params = new URLSearchParams(window.location.search);
  var qaMode = params.get('qa');
  if (qaMode) {
    gameStarted = true;
    titleOverlay.classList.add('is-hidden');
    if (gameRoot) gameRoot.classList.remove('is-title');
    AjunGame.Input.setModalLocked(false);
    if (qaMode === 'basecamp') {
      player.x = 790;
      camera.snapTo(player);
    } else if (qaMode === 'camp') {
      AjunGame.Modals.openCamp(params.get('tab') || 'characters');
    } else if (qaMode === 'settings') {
      AjunGame.Modals.openSettings('saves');
    } else if (qaMode === 'audio') {
      AjunGame.Modals.openSettings('audio');
    } else if (qaMode === 'keys') {
      AjunGame.Modals.openSettings('keys');
    } else if (qaMode === 'pause') {
      openPauseMenu();
    } else if (qaMode === 'codex') {
      AjunGame.Modals.openCodex(params.get('tab') || 'achievements');
    } else if (qaMode === 'achievement') {
      var sampleAch = (AjunGame.DATA.ACHIEVEMENTS && AjunGame.DATA.ACHIEVEMENTS[0]) || { name: '첫 발걸음', category: '탐험', icon: 'compass', rewardStars: 3, rewardGold: 0 };
      enqueueAchievementToast(sampleAch);
    } else if (qaMode === 'monsters') {
      startRunAtStage(0, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['acorn_boar', 'bouncy_frog', 'leaf_fox', 'thorn_hedgehog'], 560, 210);
      player.x = 220;
      camera.snapTo(player);
    } else if (qaMode === 'combo') {
      startRunAtStage(0, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['acorn_boar', 'bouncy_frog', 'leaf_fox', 'thorn_hedgehog'], 660, 190);
      player.x = 220;
      player.comboCount = 12;
      player.comboTimer = 8;
      player.soul = 66;
      camera.snapTo(player);
    } else if (qaMode === 'charvfx') {
      var charId = params.get('char') || 'kini';
      var chObj = null;
      for (var cvi = 0; cvi < AjunGame.DATA.CHARACTERS.length; cvi++) {
        if (AjunGame.DATA.CHARACTERS[cvi].id === charId) { chObj = AjunGame.DATA.CHARACTERS[cvi]; break; }
      }
      startRunAtStage(0, true);
      if (chObj) player.setCharacter(chObj);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['acorn_boar', 'bouncy_frog'], 520, 220);
      player.x = 240;
      player.facing = 1;
      player.comboStep = (parseInt(params.get('combo') || '0', 10) || 0) % 3;
      player.startAttack({ up: { down: false }, down: { down: false } }, params.get('charge') === '1', camera);
      var vfxCfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig(charId) : null;
      if (vfxCfg) {
        player.projectiles = [];
        player.spawnProjectile(vfxCfg.chargeProjKind, 28, vfxCfg.primary, 0, 26, {
          x: player.x + player.w + 150,
          y: player.y + player.h / 2 - 6,
          vx: 0,
          vy: 0,
          facing: 1,
          life: 4.0,
          pierce: true
        });
        player.spawnShockwave(player.x + player.w / 2, player.y + player.h - 2, 130, vfxCfg.primary, null, 0, 0, vfxCfg.shockwaveStyle);
      }
      if (params.get('freeze') === '1') {
        if (player.slashVfx) {
          player.slashVfx.frozen = true;
          player.slashVfx.timer = player.slashVfx.duration * 0.68;
        }
        player.shockwaves.forEach(function (sw) { sw.radius = 84; sw.life = sw.maxLife * 0.68; sw.frozen = true; });
        player.particles.forEach(function (pt) { pt.frozen = true; pt.life = pt.maxLife * 0.85; });
      }
      player.popups = [];
      camera.snapTo(player);
    } else if (qaMode === 'inv') {
      AjunGame.Save.addRunCoins(250);
      AjunGame.Save.addRunItem('slime_gel', 3);
      AjunGame.Save.addRunItem('hand_charm', 1);
      AjunGame.Modals.openInventory();
    } else if (qaMode === 'boon') {
      startRunAtStage(0, true);
      AjunGame.Modals.openBoonChooser();
    } else if (qaMode === 'duo') {
      startRunAtStage(0, true);
      var bGal = (AjunGame.DATA.BOONS || []).find(function (b) { return b.id === 'galileo_freefall_drop'; }) || AjunGame.DATA.BOONS[0];
      var bNew = (AjunGame.DATA.BOONS || []).find(function (b) { return b.id === 'newton_gravity_stomp'; }) || AjunGame.DATA.BOONS[5];
      if (bGal) AjunGame.Save.addBoon(bGal);
      if (bNew) AjunGame.Save.addBoon(bNew);
      AjunGame.Modals.openBoonChooser({ forceDuo: true });
    } else if (qaMode === 'doors') {
      startRunAtStage(0, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      checkChamberCleared();
      player.x = 1320;
      camera.snapTo(player);
    } else if (qaMode === 'boss') {
      var stArg = parseInt(params.get('stage') || '0', 10);
      var stIdx = isNaN(stArg) ? 0 : Math.max(0, Math.min(AjunGame.DATA.BOSSES.length - 1, stArg));
      AjunGame.Save.startNewRun(stIdx, AjunGame.TimeOfDay.isNightLock());
      player.soul = 33;
      player.comboCount = 0;
      player.comboTimer = 0;
      player.applyStats(true);
      enterChamber(stIdx, 3, 'boss', true);
    } else if (qaMode === 'stage2') {
      startRunAtStage(1, true);
      enterChamber(1, 0, 'boon', true);
    } else if (qaMode === 'report') {
      startRunAtStage(0, true);
      AjunGame.Save.addRunCoins(320);
      AjunGame.Save.addRunItem('slime_gel', 4);
      AjunGame.Save.addStarShards(6);
      AjunGame.Save.addPermGold(90);
      AjunGame.Save.getRun().runKills = 9;
      AjunGame.Save.getRun().maxCombo = 18;
      AjunGame.Save.getRun().parryCount = 3;
      AjunGame.Save.getRun().elapsedSec = 94;
      AjunGame.Modals.openReport(AjunGame.Save.finalizeReturnReport('defeat'));
    } else if (qaMode === 'tag') {
      var pTag = AjunGame.Save.getPersist();
      if (pTag.unlockedCharacters.indexOf('gramong') === -1) pTag.unlockedCharacters.push('gramong');
      AjunGame.Save.setPartnerCharacter('gramong');
      AjunGame.Save.save();
      renderCharHud();
      startRunAtStage(0, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['forest_slime', 'bouncy_frog'], 520, 210);
      player.x = 240;
      camera.snapTo(player);
    } else if (qaMode === 'reaction') {
      var pRx = AjunGame.Save.getPersist();
      if (pRx.unlockedCharacters.indexOf('heatraptor') === -1) pRx.unlockedCharacters.push('heatraptor');
      if (pRx.unlockedCharacters.indexOf('tor') === -1) pRx.unlockedCharacters.push('tor');
      AjunGame.Save.selectCharacter('heatraptor');
      AjunGame.Save.setPartnerCharacter('tor');
      player.setCharacter(AjunGame.Save.getSelectedCharacter());
      renderCharHud();
      startRunAtStage(0, true);
      enterChamber(0, 3, 'boss', true);
      var hb = AjunGame.Boss.getCurrent();
      if (hb) {
        player.x = Math.max(120, hb.x - 120);
        player.triggerPhysicsReaction(hb, ['heat'], 40, camera, combatHooks, 'gas_flammable');
      }
    } else if (qaMode === 'board') {
      var wantNight = params.get('night') === '1';
      if (AjunGame.TimeOfDay && AjunGame.TimeOfDay.snap) AjunGame.TimeOfDay.snap(wantNight);
      applyPrefs();
      var qaBoardRun = AjunGame.Save.startBoardRun(4, wantNight);
      AjunGame.BoardMap.moveToNode(qaBoardRun, 'node_e1', wantNight, AjunGame.Save.getPersist());
      AjunGame.BoardMap.markElementCleared(qaBoardRun, 1);
      if (wantNight) {
        AjunGame.BoardMap.moveToNode(qaBoardRun, 'node_e2', wantNight, AjunGame.Save.getPersist());
      }
      if (AjunGame.BoardModal && AjunGame.BoardModal.openExpeditionMap) {
        AjunGame.BoardModal.openExpeditionMap();
      }
    } else if (qaMode === 'quiz') {
      if (AjunGame.BoardModal && AjunGame.BoardModal.openQuiz) {
        AjunGame.BoardModal.openQuiz({ quizId: params.get('id') || 'q_e08_o', bonusBoon: false });
      }
    } else if (qaMode === 'stage') {
      var stReq = parseInt(params.get('stage') || '7', 10);
      var stSafe = isNaN(stReq) ? 7 : Math.max(0, Math.min(AjunGame.DATA.BOSSES.length - 1, stReq));
      var stNight = params.get('night') === '1';
      if (AjunGame.TimeOfDay && AjunGame.TimeOfDay.snap) AjunGame.TimeOfDay.snap(stNight);
      if (params.get('swap') === '1') touchLayout = 'left_action';
      else if (params.get('swap') === '0') touchLayout = 'standard';
      applyPrefs();
      startRunAtStage(stSafe, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['acorn_boar', 'bouncy_frog', 'leaf_fox'], 580, 200);
      player.x = 240;
      if (params.get('air') === '1') { player.y = world.groundY - player.h - 90; player.grounded = false; }
      camera.snapTo(player);
    } else if (qaMode === 'vfx_showcase') {
      var vsCharId = params.get('char') || 'kini';
      var vsStage = parseInt(params.get('stage') || (vsCharId === 'heatraptor' ? '7' : (vsCharId === 'tor' ? '8' : '0')), 10);
      if (isNaN(vsStage)) vsStage = 0;
      var vsChar = null;
      for (var vsi = 0; vsi < AjunGame.DATA.CHARACTERS.length; vsi++) {
        if (AjunGame.DATA.CHARACTERS[vsi].id === vsCharId) { vsChar = AjunGame.DATA.CHARACTERS[vsi]; break; }
      }
      startRunAtStage(Math.max(0, Math.min(AjunGame.DATA.BOSSES.length - 1, vsStage)), true);
      if (vsChar) {
        player.setCharacter(vsChar);
        renderCharHud();
      }
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      AjunGame.Monsters.spawnSpecificList(world, ['acorn_boar', 'bouncy_frog'], 520, 210);
      var qaMons = AjunGame.Monsters.getAll();
      if (qaMons[0]) qaMons[0].hitFlash = 999;
      player.x = 290;
      player.y = world.groundY - player.h;
      player.facing = 1;
      player.comboStep = 1;
      player.startAttack({ up: { down: false }, down: { down: false } }, false, camera);
      if (player.slashVfx) {
        player.slashVfx.frozen = true;
        player.slashVfx.timer = player.slashVfx.duration * 0.62;
      }
      var vsCfg = (AjunGame.CharVfx && AjunGame.CharVfx.getStyleConfig) ? AjunGame.CharVfx.getStyleConfig(vsCharId) : null;
      if (vsCfg) {
        player.projectiles = [];
        player.spawnProjectile(vsCfg.chargeProjKind, 28, vsCfg.primary, 0, 26, {
          x: player.x + player.w + 150,
          y: player.y + player.h / 2 - 14,
          vx: 0, vy: 0, facing: 1, life: 99, pierce: true
        });
      }
      if (AjunGame.VfxAtlas) {
        AjunGame.VfxAtlas.spawnImpact(vsCharId === 'heatraptor' ? 'reaction_boom' : (vsCharId === 'tor' ? 'crit_burst' : 'hit_spark'), 540, world.groundY - 58, { size: 155, duration: 0.24, frozen: true });
        AjunGame.VfxAtlas.spawnImpact('land_dust', player.x + player.w / 2, world.groundY - 18, { size: 132, duration: 0.30, frozen: true });
        AjunGame.VfxAtlas.spawnGroundDecal(vsCharId === 'heatraptor' ? 'scorch' : (vsCharId === 'tor' ? 'char' : 'crack'), 470, world.groundY, vsCharId === 'heatraptor' ? '#f76707' : (vsCharId === 'tor' ? '#fcc419' : '#339af0'), 78, { frozen: true });
      }
      player.popups = [];
      camera.snapTo(player);
    } else if (qaMode === 'anim_showcase') {
      startRunAtStage(0, true);
      AjunGame.Monsters.clear();
      world.spawnWaves = [];
      var existingPanel = document.getElementById('qa-anim-showcase');
      if (existingPanel && existingPanel.parentNode) existingPanel.parentNode.removeChild(existingPanel);
      var qaBox = document.createElement('div');
      qaBox.id = 'qa-anim-showcase';
      qaBox.style.cssText = 'position:fixed;inset:24px 28px;background:rgba(255,251,240,0.96);border:4px solid #2a201b;border-radius:20px;box-shadow:0 16px 40px rgba(20,14,10,0.45);z-index:9999;padding:18px 22px;display:flex;flex-direction:column;gap:10px;font-family:inherit;color:#2a201b;';
      var qaTitle = document.createElement('div');
      qaTitle.style.cssText = 'font-weight:900;font-size:20px;display:flex;justify-content:space-between;align-items:center;';
      var showcasePage = params.get('page') || '1';
      var heroIds = showcasePage === '2'
        ? ['gramong', 'lug', 'hani', 'atomy']
        : (showcasePage === '3' ? ['timos', 'enos'] : ['kini', 'tor', 'heatraptor']);
      qaTitle.textContent = showcasePage === '2'
        ? 'Wave 2 · 16프레임 스프라이트 검증 보드 (그라몽 · 루그 · 하니 · 아토미)'
        : (showcasePage === '3'
          ? 'Wave 2 · 16프레임 스프라이트 검증 보드 (티모스 · 에노스)'
          : 'Wave 1 · 16프레임 스프라이트 & 실루엣 히트플래시 검증 보드');
      qaBox.appendChild(qaTitle);
      var qaCanvas = document.createElement('canvas');
      qaCanvas.width = 1080;
      qaCanvas.height = heroIds.length === 4 ? 760 : (heroIds.length === 2 ? 430 : 610);
      qaCanvas.style.cssText = 'width:100%;height:auto;flex:1;object-fit:contain;border-radius:12px;background:#efe6d0;border:2px solid #d3c2a3;';
      qaBox.appendChild(qaCanvas);
      document.body.appendChild(qaBox);
      var drawShowcase = function () {
        var qctx = qaCanvas.getContext('2d');
        qctx.clearRect(0, 0, qaCanvas.width, qaCanvas.height);
        var poses = [
          { label: 'Idle0', state: 'idle', frame: 0 },
          { label: 'Run1', state: 'run', frame: 2 },
          { label: 'Run2', state: 'run', frame: 4 },
          { label: 'Skid', state: 'skid', frame: 6 },
          { label: 'Dash', state: 'dash', frame: 7 },
          { label: 'Jump↑', state: 'jump_rise', frame: 8 },
          { label: 'Fall↓', state: 'jump_fall', frame: 10 },
          { label: 'Land', state: 'land', frame: 11 },
          { label: 'Atk1', state: 'attack', frame: 13 },
          { label: 'Cast', state: 'cast', frame: 15 },
          { label: 'Flash', state: 'idle', frame: 0, flash: true }
        ];
        var colW = qaCanvas.width / poses.length;
        qctx.font = 'bold 13px sans-serif';
        qctx.textAlign = 'center';
        for (var pi = 0; pi < poses.length; pi++) {
          qctx.fillStyle = '#5c4632';
          qctx.fillText(poses[pi].label, colW * pi + colW / 2, 22);
        }
        for (var hi = 0; hi < heroIds.length; hi++) {
          var hObj = (AjunGame.DATA.CHARACTERS || []).find(function (c) { return c.id === heroIds[hi]; });
          if (!hObj) continue;
          var rowY = 176 + hi * 190;
          qctx.strokeStyle = 'rgba(42,32,27,0.28)';
          qctx.lineWidth = 2;
          qctx.beginPath();
          qctx.moveTo(16, rowY + 8);
          qctx.lineTo(qaCanvas.width - 16, rowY + 8);
          qctx.stroke();
          qctx.fillStyle = '#2a201b';
          qctx.textAlign = 'left';
          qctx.font = '900 15px sans-serif';
          qctx.fillText(hObj.name + ' (' + hObj.id + ')', 18, rowY - 110);
          qctx.textAlign = 'center';
          for (var pj = 0; pj < poses.length; pj++) {
            var px = colW * pj + colW / 2 - 26;
            AjunGame.Assets.drawCharacterSprite(qctx, hObj, {
              x: px, y: rowY - 76, w: 52, h: 76,
              facing: 1, scaleX: 1, scaleY: 1,
              animState: poses[pj].state,
              animFrame: poses[pj].frame,
              dashing: poses[pj].state === 'dash',
              hurtFlash: Boolean(poses[pj].flash),
              time: 0.4
            });
          }
        }
      };
      drawShowcase();
      setTimeout(drawShowcase, 300);
      setTimeout(drawShowcase, 900);
      setTimeout(drawShowcase, 1800);
    }
    syncHud(true);
  }

  // 메인 루프
  var lastTs = 0;
  var elapsed = 0;
  var safeHealAccum = 0;
  var fpsAccum = 0;
  var fpsFrames = 0;

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (fpsPill) {
      var showFps = gameStarted && AjunGame.Comfort && AjunGame.Comfort.get && AjunGame.Comfort.get().showFps;
      fpsPill.classList.toggle('is-hidden', !showFps);
      if (showFps) {
        fpsAccum += dt;
        fpsFrames += 1;
        if (fpsAccum >= 0.4) {
          fpsPill.textContent = Math.round(fpsFrames / fpsAccum) + ' FPS';
          fpsAccum = 0;
          fpsFrames = 0;
        }
      }
    }

    if (AjunGame.Vfx) AjunGame.Vfx.update(dt);
    var simDt = dt * (AjunGame.Vfx ? AjunGame.Vfx.getTimeScale() : 1);
    if (AjunGame.VfxAtlas) AjunGame.VfxAtlas.update(simDt);

    var input = AjunGame.Input.update();
    if (AjunGame.Modals.isOpen()) {
      AjunGame.Modals.handleHotkeys(input);
    } else if (gameStarted) {
      if ((input.pause && input.pause.pressed) || (input.cancel && input.cancel.pressed)) {
        openPauseMenu();
      } else {
        if (input.inventory.pressed) AjunGame.Modals.openInventory();
        else if (input.potion.pressed) useBerryPotion();
        else if (input.tag && input.tag.pressed) {
          var tagRes = player.performTagSwitch(camera, combatHooks);
          if (tagRes && tagRes.ok) {
            renderCharHud();
            syncHud(true);
          }
        } else if (input.interact.pressed || (input.up.pressed && !AjunGame.Input.getConfig().upAsJump && player.grounded)) {
          tryInteract();
        }

        if (hitStopTimer > 0) {
          hitStopTimer = Math.max(0, hitStopTimer - dt);
        } else {
          elapsed += simDt;
          if (world.bossIntroTimer > 0) world.bossIntroTimer = Math.max(0, world.bossIntroTimer - simDt);
          var run = AjunGame.Save.getRun();
          if (run.active && !run.inBasecamp) run.elapsedSec += simDt;

          player.update(simDt, input, camera, combatHooks);
          if (player.lastHitStop > 0) {
            hitStopTimer = player.lastHitStop;
            player.lastHitStop = 0;
          }
          AjunGame.ChamberBuilder.updateWorldProps(world, simDt);

          if (world.mode === 'combat' || world.mode === 'boss') {
            AjunGame.Monsters.update(simDt, world, player, camera, handleMonsterDeath);
            AjunGame.Boss.update(simDt, world, player, camera, handleBossDefeat);
            AjunGame.Loot.update(simDt, world, player);
            checkChamberCleared();
          } else {
            if (player.hp < player.maxHp) {
              safeHealAccum += simDt * 15;
              if (safeHealAccum >= 1) {
                var h = Math.floor(safeHealAccum);
                safeHealAccum -= h;
                player.hp = Math.min(player.maxHp, player.hp + h);
              }
            }
          }

          if (player.hp <= 0 && !run.inBasecamp) {
            var report = AjunGame.Save.finalizeReturnReport('defeat');
            AjunGame.Modals.openReport(report);
          }

          AjunGame.TimeOfDay.update(simDt);
          var timeEv = AjunGame.TimeOfDay.consumeTransitionEvent();
          if (timeEv === 'to_night') {
            showToast('밤이 찾아왔어요! (2분) 강한 밤 몬스터 등장 · 영구 재화 1.8배!', 2800);
            applyPrefs();
          } else if (timeEv === 'to_day') {
            showToast('아침 해가 떠올랐어요! (낮 3분)', 2400);
            applyPrefs();
          }
          camera.update(simDt, player, AjunGame.Boss ? AjunGame.Boss.getCurrent() : null);
        }
      }
    }

    world.hideLabels = !gameStarted;
    AjunGame.Renderer.render(ctx, viewWidth, viewHeight, camera, world, player, elapsed, AjunGame.TimeOfDay);
    syncHud(false);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
