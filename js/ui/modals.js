/**
 * 동화풍 양피지·오크나무 모달 UI 컨트롤러
 * - 격자판 인벤토리 (임시 탐험 가방 vs 영구 보관함)
 * - 베이스캠프 올인원 허브 (무기 제작·상점 / 영구 강화 거울 / 10종 물리 이데아 해금 / 캠프 꾸미기 & 주기율표 10스테이지)
 * - 3택 1 과학자의 축복 (갈릴레오·뉴턴·패러데이·줄·맥스웰·아인슈타인·러더퍼드)
 * - 탐험 복귀 리포트 / 스테이지 클리어 포털 선택
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Modals = (function () {
  var activeModalId = null;
  var currentCampTab = 'forge';
  var currentBoonChoices = [];
  var callbacks = {};

  function el(id) { return document.getElementById(id); }

  function closeAll() {
    ['modal-inventory', 'modal-camp', 'modal-boon', 'modal-report', 'modal-stage-clear'].forEach(function (id) {
      var m = el(id);
      if (m) m.classList.remove('is-open');
    });
    activeModalId = null;
    AjunGame.Input.setModalLocked(false);
  }

  function openModal(id) {
    closeAll();
    var m = el(id);
    if (!m) return;
    m.classList.add('is-open');
    activeModalId = id;
    AjunGame.Input.setModalLocked(true);
    if (AjunGame.Sound) AjunGame.Sound.ui();
  }

  // ==================== 1. 격자판 인벤토리 ====================
  function renderInventory() {
    var body = el('inv-body');
    if (!body) return;
    var save = AjunGame.Save;
    var persist = save.getPersist();
    var run = save.getRun();
    var wpn = save.getWeapon(run.equippedWeaponId);

    var runSlots = Object.keys(run.runItems || {}).map(function (itemId) {
      var cnt = run.runItems[itemId];
      var data = (AjunGame.DATA.ITEMS || []).find(function (i) { return i.id === itemId; });
      if (!data) return '';
      var useBtn = data.category === 'consumable'
        ? '<button class="mini-action-btn" data-use-item="' + itemId + '">마시기 (+35 HP)</button>'
        : '';
      return '<div class="grid-slot slot-run">' +
        '<span class="slot-emoji">' + data.fallbackEmoji + '</span>' +
        '<strong>' + data.name + '</strong>' +
        '<span class="slot-qty">×' + cnt + '</span>' +
        useBtn +
        '</div>';
    }).join('');
    if (!runSlots) {
      runSlots = '<div class="empty-note">아직 모은 임시 재료가 없어요. 몬스터를 물리쳐 보세요!</div>';
    }

    var boonsHtml = run.activeBoons.length
      ? run.activeBoons.map(function (b) {
          return '<div class="boon-chip" style="border-color:' + b.color + ';background:' + (b.accentColor || '#fffdf4') + '">' +
            '<span>' + b.icon + '</span> <b>' + b.name + '</b> <small>(' + b.scientist + ')</small>' +
            '</div>';
        }).join('')
      : '<span class="empty-note">아직 받은 과학자의 축복이 없어요.</span>';

    var bossesHtml = (AjunGame.DATA.BOSSES || []).map(function (bs) {
      var won = persist.defeatedBosses.indexOf(bs.id) >= 0;
      return '<div class="elem-mini ' + (won ? 'is-cleared' : '') + '">' +
        '<b>' + bs.atomicNumber + '</b><span>' + bs.symbol + '</span>' +
        '</div>';
    }).join('');

    body.innerHTML =
      '<div class="inv-section">' +
        '<h3><span class="tag-pill tag-run">임시</span> 이번 탐험 가방 (쓰러지면 초기화)</h3>' +
        '<div class="inv-weapon-row">' +
          '<div class="wpn-badge">현재 무기: <b>' + wpn.fallbackEmoji + ' ' + wpn.name + '</b> (공격 +' + wpn.damageBonus + ')</div>' +
          '<div class="coin-inline">탐험 코인: <b>' + run.runCoins + '원</b></div>' +
        '</div>' +
        '<div class="inv-grid">' + runSlots + '</div>' +
      '</div>' +
      '<div class="inv-section">' +
        '<h3><span class="tag-pill tag-perm">영구</span> 영구 보관함 (100% 보존)</h3>' +
        '<div class="inv-grid">' +
          '<div class="grid-slot slot-perm"><span class="slot-emoji">⭐</span><strong>별조각</strong><span class="slot-qty">' + persist.starShards + '개</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-emoji">💎</span><strong>영구 게임 머니</strong><span class="slot-qty">' + persist.permGold + '</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-emoji">🏆</span><strong>최고 처치 기록</strong><span class="slot-qty">' + (persist.bestKills || 0) + '마리</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-emoji">🧭</span><strong>클리어 스테이지</strong><span class="slot-qty">' + (persist.highestStageCleared || 0) + ' / 10</span></div>' +
        '</div>' +
        '<div class="elem-strip">' + bossesHtml + '</div>' +
      '</div>' +
      '<div class="inv-section">' +
        '<h3>이번 판에 받은 과학자의 축복</h3>' +
        '<div class="boon-chip-row">' + boonsHtml + '</div>' +
      '</div>';

    body.querySelectorAll('[data-use-item]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (callbacks.onUsePotion && callbacks.onUsePotion()) {
          renderInventory();
        }
      });
    });
  }

  function openInventory() {
    renderInventory();
    openModal('modal-inventory');
  }

  // ==================== 2. 베이스캠프 허브 ====================
  function renderCampTab() {
    var content = el('camp-tab-body');
    if (!content) return;
    var save = AjunGame.Save;
    var persist = save.getPersist();
    var run = save.getRun();

    document.querySelectorAll('#modal-camp .camp-tab-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === currentCampTab);
    });

    if (currentCampTab === 'forge') {
      var rCfg = window.GAME_CONFIG.ROGUELITE;
      var wHtml = (AjunGame.DATA.WEAPONS || []).map(function (w) {
        var owned = run.craftedWeapons.indexOf(w.id) >= 0;
        var eq = run.equippedWeaponId === w.id;
        var canCraft = save.canCraftWeapon(w.id);
        var matText = (w.craftCost.materials || []).map(function (m) {
          var info = (AjunGame.DATA.ITEMS || []).find(function (x) { return x.id === m.itemId; });
          var have = run.runItems[m.itemId] || 0;
          return (info ? info.name : m.itemId) + ' ' + have + '/' + m.count;
        }).join(' · ');
        return '<div class="hub-card ' + (eq ? 'is-equipped' : '') + '">' +
          '<div class="hub-card-head"><span class="hub-icon">' + w.fallbackEmoji + '</span><div><strong>' + w.name + '</strong><small>공격 +' + w.damageBonus + ' · 사거리 +' + w.rangeBonus + '</small></div></div>' +
          '<p>' + w.description + '</p>' +
          '<div class="hub-cost">' + (owned ? '제작 완료' : ('탐험 코인 ' + w.craftCost.runCoins + '원' + (matText ? ' · ' + matText : ''))) + '</div>' +
          '<button class="hub-btn ' + (eq ? 'btn-muted' : (owned || canCraft ? 'btn-primary' : 'btn-muted')) + '" data-craft="' + w.id + '">' +
            (eq ? '장착 중' : (owned ? '장착하기' : (canCraft ? '제작 & 장착' : '재료 부족'))) +
          '</button>' +
          '</div>';
      }).join('');

      content.innerHTML =
        '<div class="shop-strip">' +
          '<div class="shop-title">🛒 탐험 코인 상점 (보유: <b>' + run.runCoins + '원</b>)</div>' +
          '<button class="hub-btn btn-amber" id="btn-buy-potion">🍓 열매 물약 구매 (' + rCfg.potionCostCoins + '원)</button>' +
          '<button class="hub-btn btn-violet" id="btn-buy-boonbox">🔬 과학자 축복 상자 (' + rCfg.boonBoxCostCoins + '원)</button>' +
        '</div>' +
        '<div class="hub-grid">' + wHtml + '</div>';

      content.querySelectorAll('[data-craft]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = save.craftWeapon(btn.getAttribute('data-craft'));
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.craft();
            if (callbacks.onStatsChanged) callbacks.onStatsChanged();
            renderCampTab();
          } else if (callbacks.onToast) callbacks.onToast(res.msg);
        });
      });
      var bp = el('btn-buy-potion');
      if (bp) bp.addEventListener('click', function () {
        if (run.runCoins < rCfg.potionCostCoins) {
          if (callbacks.onToast) callbacks.onToast('탐험 코인이 부족해요!');
          return;
        }
        run.runCoins -= rCfg.potionCostCoins;
        save.addRunItem('berry_potion', 1);
        if (AjunGame.Sound) AjunGame.Sound.coin();
        if (callbacks.onToast) callbacks.onToast('달콤 열매 물약 +1 구매 완료!');
        renderCampTab();
      });
      var bb = el('btn-buy-boonbox');
      if (bb) bb.addEventListener('click', function () {
        if (run.runCoins < rCfg.boonBoxCostCoins) {
          if (callbacks.onToast) callbacks.onToast('탐험 코인이 부족해요!');
          return;
        }
        run.runCoins -= rCfg.boonBoxCostCoins;
        openBoonChooser();
      });
    } else if (currentCampTab === 'mirror') {
      var uHtml = (AjunGame.DATA.UPGRADES || []).map(function (u) {
        var lv = save.getUpgradeLevel(u.id);
        var cost = save.getUpgradeCost(u.id);
        var pips = '';
        for (var i = 0; i < u.maxLevel; i++) {
          pips += '<span class="star-pip ' + (i < lv ? 'is-on' : '') + '"></span>';
        }
        var canBuy = cost !== null && persist.starShards >= cost;
        return '<div class="hub-card mirror-card">' +
          '<div class="hub-card-head"><span class="hub-icon">' + u.icon + '</span><div><strong>' + u.name + '</strong><small>단계 ' + lv + ' / ' + u.maxLevel + '</small></div></div>' +
          '<p>' + u.description + '</p>' +
          '<div class="pip-row">' + pips + '</div>' +
          '<button class="hub-btn ' + (cost === null ? 'btn-muted' : (canBuy ? 'btn-blue' : 'btn-muted')) + '" data-upgrade="' + u.id + '">' +
            (cost === null ? '최고 단계 완료!' : '⭐ 별조각 ' + cost + '개로 강화') +
          '</button>' +
          '</div>';
      }).join('');
      content.innerHTML =
        '<div class="mirror-header">보유 영구 별조각: <b>⭐ ' + persist.starShards + '개</b> (쓰러져도 100% 보존돼요!)</div>' +
        '<div class="hub-grid">' + uHtml + '</div>';
      content.querySelectorAll('[data-upgrade]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = save.buyMirrorUpgrade(btn.getAttribute('data-upgrade'));
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.upgrade();
            if (callbacks.onStatsChanged) callbacks.onStatsChanged();
            renderCampTab();
          } else if (callbacks.onToast) callbacks.onToast(res.msg);
        });
      });
    } else if (currentCampTab === 'characters') {
      var nextLockedId = save.getNextLockedCharacterId();
      var cHtml = (AjunGame.DATA.CHARACTERS || []).map(function (ch) {
        var unlocked = save.isCharacterUnlocked(ch.id);
        var selected = persist.selectedCharId === ch.id;
        var isNext = ch.id === nextLockedId;
        var isRaster = Boolean(AjunGame.Assets.RASTER_CHARS[ch.id]);
        var portraitSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getCharacterPortraitPath(ch));
        var btnText = selected ? '출전 중!' : (unlocked ? '선택하기' : (isNext ? '💎 ' + ch.unlockCost + ' 해금' : '이전 단계 해금 필요'));
        var canAct = selected ? false : (unlocked || (isNext && persist.permGold >= ch.unlockCost));
        return '<div class="hub-card char-hub-card ' + (selected ? 'is-equipped' : '') + '">' +
          '<div class="hub-card-head">' +
            '<div class="mini-portrait" style="background:' + ch.accentColor + ';border-color:' + ch.primaryColor + '"><img src="' + portraitSrc + '" alt="' + ch.name + '"></div>' +
            '<div><strong>' + ch.name + (isRaster ? ' <em class="art-tag">원화</em>' : ' <em class="art-tag art-svg">SVG</em>') + '</strong>' +
            '<small>' + ch.ideaType + ' · ' + ch.traitName + '</small></div>' +
          '</div>' +
          '<p>' + ch.traitDesc + '</p>' +
          '<button class="hub-btn ' + (selected ? 'btn-emerald' : (canAct ? 'btn-primary' : 'btn-muted')) + '" data-char="' + ch.id + '">' + btnText + '</button>' +
          '</div>';
      }).join('');
      content.innerHTML =
        '<div class="mirror-header">보유 영구 게임 머니: <b>💎 ' + persist.permGold + '</b> · 기본 무료 1종 + 7단계 순차 해금 + 보너스 2종</div>' +
        '<div class="hub-grid">' + cHtml + '</div>';
      content.querySelectorAll('[data-char]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-char');
          if (save.isCharacterUnlocked(id)) {
            save.selectCharacter(id);
            if (callbacks.onCharacterChanged) callbacks.onCharacterChanged(save.getSelectedCharacter());
            renderCampTab();
            return;
          }
          if (id !== save.getNextLockedCharacterId()) {
            if (callbacks.onToast) callbacks.onToast('앞 단계 캐릭터부터 차례대로 해금해 주세요!');
            return;
          }
          var res = save.unlockCharacter(id);
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.upgrade();
            if (callbacks.onCharacterChanged) callbacks.onCharacterChanged(res.character);
            if (callbacks.onToast) callbacks.onToast(res.character.name + ' 친구가 합류했어요!');
            renderCampTab();
          } else if (callbacks.onToast) callbacks.onToast(res.msg);
        });
      });
    } else if (currentCampTab === 'camp') {
      var stagesHtml = (AjunGame.DATA.BOSSES || []).map(function (bs, idx) {
        var cleared = persist.defeatedBosses.indexOf(bs.id) >= 0;
        var locked = idx > (persist.highestStageCleared || 0);
        return '<button class="stage-tile ' + (cleared ? 'is-cleared' : '') + (locked ? ' is-locked' : '') + '" data-stage="' + idx + '" ' + (locked ? 'disabled' : '') + '>' +
          '<span class="st-num">' + bs.atomicNumber + '</span>' +
          '<strong>' + bs.symbol + '</strong>' +
          '<small>' + bs.elementName + (cleared ? ' ✓' : '') + '</small>' +
          '</button>';
      }).join('');

      var decorHtml = (AjunGame.DATA.CAMP_ITEMS || []).map(function (ci) {
        var owned = persist.ownedCampItems.indexOf(ci.id) >= 0;
        var placed = persist.placedCampItems.indexOf(ci.id) >= 0;
        var src = AjunGame.Assets.resolveSrc(AjunGame.Assets.getCampItemPath(ci.id));
        return '<div class="hub-card">' +
          '<div class="hub-card-head"><div class="mini-portrait"><img src="' + src + '" alt="' + ci.name + '"></div>' +
          '<div><strong>' + ci.name + '</strong><small>' + (owned ? (placed ? '캠프 배치 중' : '보관 중') : '💎 ' + ci.cost) + '</small></div></div>' +
          '<p>' + ci.description + '</p>' +
          '<button class="hub-btn ' + (owned ? (placed ? 'btn-emerald' : 'btn-primary') : (persist.permGold >= ci.cost ? 'btn-primary' : 'btn-muted')) + '" data-decor="' + ci.id + '">' +
            (owned ? (placed ? '배치 해제' : '캠프에 놓기') : '구매 & 배치 (' + ci.cost + ')') +
          '</button>' +
          '</div>';
      }).join('');

      content.innerHTML =
        '<div class="inv-section"><h3>주기율표 원소 스테이지 선택 (클리어하면 다음 원소 개방!)</h3><div class="stage-grid">' + stagesHtml + '</div></div>' +
        '<div class="inv-section"><h3>🏡 영구 게임 머니로 베이스캠프 꾸미기 (보유: 💎 ' + persist.permGold + ')</h3><div class="hub-grid">' + decorHtml + '</div></div>';

      content.querySelectorAll('[data-stage]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-stage'), 10);
          closeAll();
          if (callbacks.onDepartStage) callbacks.onDepartStage(idx);
        });
      });
      content.querySelectorAll('[data-decor]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = save.buyCampItem(btn.getAttribute('data-decor'));
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.craft();
            if (callbacks.onCampDecorChanged) callbacks.onCampDecorChanged();
            renderCampTab();
          } else if (callbacks.onToast) callbacks.onToast(res.msg);
        });
      });
    }
  }

  function openCamp(tab) {
    currentCampTab = tab || 'forge';
    renderCampTab();
    openModal('modal-camp');
  }

  // ==================== 3. 3택 1 과학자의 축복 ====================
  function pickThreeDistinctBoons() {
    var ownedIds = {};
    AjunGame.Save.getRun().activeBoons.forEach(function (b) { ownedIds[b.id] = true; });
    var available = (AjunGame.DATA.BOONS || []).filter(function (b) { return !ownedIds[b.id]; });
    if (available.length < 3) available = (AjunGame.DATA.BOONS || []).slice();

    var bySci = {};
    available.forEach(function (b) {
      if (!bySci[b.scientistId]) bySci[b.scientistId] = [];
      bySci[b.scientistId].push(b);
    });
    var sciIds = Object.keys(bySci).sort(function () { return Math.random() - 0.5; });
    var picks = [];
    for (var i = 0; i < sciIds.length && picks.length < 3; i++) {
      var list = bySci[sciIds[i]];
      picks.push(list[Math.floor(Math.random() * list.length)]);
    }
    return picks;
  }

  function openBoonChooser() {
    currentBoonChoices = pickThreeDistinctBoons();
    var container = el('boon-cards');
    if (!container) return;
    container.innerHTML = currentBoonChoices.map(function (b, idx) {
      var sci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === b.scientistId; }) || {};
      var pSrc = AjunGame.Assets.getScientistPortraitSrc(b.scientistId);
      return '<button class="boon-card" type="button" data-boon-idx="' + idx + '" style="--boon-color:' + b.color + ';--boon-bg:' + (b.accentColor || '#fffdf4') + '">' +
        '<span class="boon-key-badge">' + (idx + 1) + '</span>' +
        '<div class="boon-sci-head">' +
          '<img class="boon-sci-img" src="' + pSrc + '" alt="' + b.scientist + '">' +
          '<div><strong>' + b.scientist + '</strong><small>' + (sci.era || '') + ' · ' + b.discovery + '</small></div>' +
        '</div>' +
        '<div class="boon-name">' + b.icon + ' ' + b.name + '</div>' +
        '<p class="boon-desc">' + b.description + '</p>' +
        '<blockquote class="boon-quote">“' + b.quote + '”</blockquote>' +
        '</button>';
    }).join('');

    container.querySelectorAll('[data-boon-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        chooseBoon(parseInt(btn.getAttribute('data-boon-idx'), 10));
      });
    });
    if (AjunGame.Sound) AjunGame.Sound.boonOpen();
    openModal('modal-boon');
  }

  function chooseBoon(idx) {
    var boon = currentBoonChoices[idx];
    if (!boon) return;
    AjunGame.Save.addBoon(boon);
    if (AjunGame.Sound) AjunGame.Sound.boonPick();
    closeAll();
    if (callbacks.onBoonPicked) callbacks.onBoonPicked(boon);
  }

  // ==================== 4. 탐험 복귀 리포트 ====================
  function openReport(report) {
    var body = el('report-body');
    if (!body) return;
    var stage = AjunGame.DATA.BOSSES[report.stageIndex] || AjunGame.DATA.BOSSES[0];
    var mm = Math.floor(report.elapsedSec / 60);
    var ss = report.elapsedSec % 60;
    var timeStr = (mm > 0 ? mm + '분 ' : '') + ss + '초';
    var lostItemCount = Object.keys(report.lostItems || {}).reduce(function (sum, k) { return sum + report.lostItems[k]; }, 0);

    body.innerHTML =
      '<div class="report-banner">' +
        (report.reason === 'victory' ? '🏆 원소 탐험 대성공!' : '🌙 베이스캠프로 무사히 복귀했어요!') +
      '</div>' +
      '<div class="report-stats">' +
        '<div><span>도달 구역</span><b>' + stage.atomicNumber + '번 ' + stage.elementName + ' (' + (report.chamberIndex + 1) + '/4 방)</b></div>' +
        '<div><span>생존 시간</span><b>' + timeStr + (report.isNewTimeRecord ? ' <em>신기록!</em>' : '') + '</b></div>' +
        '<div><span>물리친 몬스터</span><b>' + report.kills + '마리' + (report.isNewKillRecord ? ' <em>신기록!</em>' : '') + '</b></div>' +
        '<div><span>받은 과학자 축복</span><b>' + report.boonCount + '개</b></div>' +
      '</div>' +
      '<div class="report-split">' +
        '<div class="rep-box rep-lost">' +
          '<h4>사라진 임시 재화</h4>' +
          '<p>탐험 코인: <b>' + report.lostCoins + '원</b></p>' +
          '<p>임시 재료: <b>' + lostItemCount + '개</b></p>' +
          (report.convertedPermGold > 0 ? '<p class="conv-note">✨ 자동 정산: 영구 머니 +' + report.convertedPermGold + '!</p>' : '') +
        '</div>' +
        '<div class="rep-box rep-keep">' +
          '<h4>지켜낸 영구 재화 (100% 보존)</h4>' +
          '<p>⭐ 별조각: <b>+' + report.earnedStarShards + '개</b></p>' +
          '<p>💎 영구 머니: <b>+' + (report.earnedPermGold + report.convertedPermGold) + '</b></p>' +
        '</div>' +
      '</div>';

    openModal('modal-report');
  }

  // ==================== 5. 스테이지 클리어 ====================
  function openStageClear(bossData, hasNext) {
    var body = el('clear-body');
    if (!body) return;
    body.innerHTML =
      '<div class="clear-badge">' + bossData.atomicNumber + ' · ' + bossData.symbol + '</div>' +
      '<h3>' + bossData.bossName + ' 격파!</h3>' +
      '<p class="sci-tip">💡 과학 상식: ' + bossData.scienceTip + '</p>' +
      '<div class="clear-rewards">보상: ⭐ 별조각 +' + bossData.rewards.starShards + ' · 💎 영구 머니 +' + bossData.rewards.permGold + '</div>';
    var nextBtn = el('btn-clear-next');
    if (nextBtn) {
      nextBtn.style.display = hasNext ? 'inline-flex' : 'none';
    }
    openModal('modal-stage-clear');
  }

  function init(cbs) {
    callbacks = cbs || {};
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeAll();
      });
    });
    document.querySelectorAll('#modal-camp .camp-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentCampTab = btn.getAttribute('data-tab');
        if (AjunGame.Sound) AjunGame.Sound.ui();
        renderCampTab();
      });
    });
    var btnRep = el('btn-report-camp');
    if (btnRep) btnRep.addEventListener('click', function () {
      closeAll();
      if (callbacks.onReturnToBasecamp) callbacks.onReturnToBasecamp();
    });
    var btnClearNext = el('btn-clear-next');
    if (btnClearNext) btnClearNext.addEventListener('click', function () {
      closeAll();
      if (callbacks.onNextStage) callbacks.onNextStage();
    });
    var btnClearCamp = el('btn-clear-camp');
    if (btnClearCamp) btnClearCamp.addEventListener('click', function () {
      closeAll();
      if (callbacks.onReturnToBasecamp) callbacks.onReturnToBasecamp();
    });
  }

  function handleHotkeys(input) {
    if (!activeModalId) return;
    if (input.cancel.pressed && activeModalId !== 'modal-boon' && activeModalId !== 'modal-report' && activeModalId !== 'modal-stage-clear') {
      closeAll();
      return;
    }
    if (activeModalId === 'modal-inventory' && input.inventory.pressed) {
      closeAll();
      return;
    }
    if (activeModalId === 'modal-boon') {
      if (input.choice1.pressed) chooseBoon(0);
      else if (input.choice2.pressed) chooseBoon(1);
      else if (input.choice3.pressed) chooseBoon(2);
    }
  }

  return {
    init: init,
    isOpen: function () { return activeModalId !== null; },
    getActiveId: function () { return activeModalId; },
    closeAll: closeAll,
    openInventory: openInventory,
    openCamp: openCamp,
    openBoonChooser: openBoonChooser,
    openReport: openReport,
    openStageClear: openStageClear,
    handleHotkeys: handleHotkeys
  };
})();
