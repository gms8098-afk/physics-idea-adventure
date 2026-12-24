/**
 * 고서·수채화 양피지 장부 & 하데스 양피지 두루마리 모달 UI
 * - OS 기본 이모지 및 개발자 태그(원화/SVG) 전면 제거
 * - 커스텀 SVG 아이콘(AjunGame.Icons)과 《물리 이데아 도감》 등급 표기 사용
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Modals = (function () {
  var activeModalId = null;
  var currentCampTab = 'forge';
  var currentBoonChoices = [];
  var callbacks = {};

  function el(id) { return document.getElementById(id); }
  function ico(name, cls) { return AjunGame.Icons ? AjunGame.Icons.svg(name, cls) : ''; }

  var ITEM_ICON_MAP = {
    slime_gel: 'item_drop',
    boar_tusk: 'sword',
    frog_spring: 'sparkles',
    fox_leaf: 'leaf',
    sharp_quill: 'sword',
    moon_feather: 'moon',
    shadow_fang: 'sword',
    hand_charm: 'hand',
    crystal_chunk: 'gem',
    berry_potion: 'potion',
    star_shard: 'star',
    perm_gold: 'gem'
  };

  var UPGRADE_ICON_MAP = {
    max_hp: 'heart',
    attack_power: 'sword',
    dash_mastery: 'sparkles',
    death_defiance: 'flame',
    loot_luck: 'compass',
    starting_coins: 'coin'
  };

  var BOON_ICON_MAP = {
    galileo: 'compass',
    newton: 'leaf',
    faraday: 'bolt',
    joule: 'flame',
    maxwell: 'sparkles',
    einstein: 'moon',
    rutherford: 'shield'
  };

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

  // ==================== 1. 격자판 인벤토리 장부 ====================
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
        ? '<button class="ledger-btn btn-wax" data-use-item="' + itemId + '">마시기 (+35)</button>'
        : '';
      return '<div class="grid-slot slot-run">' +
        '<span class="slot-glyph">' + ico(ITEM_ICON_MAP[itemId] || 'item_drop', 'ico-lg') + '</span>' +
        '<strong>' + data.name + '</strong>' +
        '<span class="slot-qty">×' + cnt + '</span>' +
        useBtn +
        '</div>';
    }).join('');
    if (!runSlots) {
      runSlots = '<div class="empty-note">아직 모은 임시 재료가 없습니다. 들판의 몬스터를 물리쳐 보세요.</div>';
    }

    var boonsHtml = run.activeBoons.length
      ? run.activeBoons.map(function (b) {
          return '<div class="boon-seal" style="--seal-col:' + b.color + '">' +
            ico(BOON_ICON_MAP[b.scientistId] || 'sparkles', 'ico-sm') +
            ' <b>' + b.name + '</b> <small>' + b.scientist + '</small>' +
            '</div>';
        }).join('')
      : '<span class="empty-note">아직 새긴 과학자의 축복이 없습니다.</span>';

    var bossesHtml = (AjunGame.DATA.BOSSES || []).map(function (bs) {
      var won = persist.defeatedBosses.indexOf(bs.id) >= 0;
      return '<div class="elem-mini ' + (won ? 'is-cleared' : '') + '">' +
        '<b>' + bs.atomicNumber + '</b><span>' + bs.symbol + '</span>' +
        '</div>';
    }).join('');

    body.innerHTML =
      '<div class="inv-section">' +
        '<h3><span class="seal-tag seal-run">임시</span> 이번 탐험 배낭 <span class="sec-note">(복귀 시 초기화)</span></h3>' +
        '<div class="ledger-bar">' +
          '<span>' + ico('sword', 'ico-sm') + ' 장착 무기: <b>' + wpn.name + '</b> (+' + wpn.damageBonus + ')</span>' +
          '<span>' + ico('coin', 'ico-sm') + ' 탐험 코인: <b>' + run.runCoins + '원</b></span>' +
        '</div>' +
        '<div class="inv-grid">' + runSlots + '</div>' +
      '</div>' +
      '<div class="engraved-rule"></div>' +
      '<div class="inv-section">' +
        '<h3><span class="seal-tag seal-perm">영구</span> 영구 보관함 <span class="sec-note">(100% 보존)</span></h3>' +
        '<div class="inv-grid">' +
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + ico('star', 'ico-lg') + '</span><strong>별조각</strong><span class="slot-qty">' + persist.starShards + '개</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + ico('gem', 'ico-lg') + '</span><strong>영구 게임 머니</strong><span class="slot-qty">' + persist.permGold + '</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + ico('trophy', 'ico-lg') + '</span><strong>최고 처치 기록</strong><span class="slot-qty">' + (persist.bestKills || 0) + '마리</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + ico('compass', 'ico-lg') + '</span><strong>원소 스테이지</strong><span class="slot-qty">' + (persist.highestStageCleared || 0) + ' / 10</span></div>' +
        '</div>' +
        '<div class="elem-strip">' + bossesHtml + '</div>' +
      '</div>' +
      '<div class="engraved-rule"></div>' +
      '<div class="inv-section">' +
        '<h3>새긴 과학자의 축복</h3>' +
        '<div class="boon-chip-row">' + boonsHtml + '</div>' +
      '</div>';

    body.querySelectorAll('[data-use-item]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (callbacks.onUsePotion && callbacks.onUsePotion()) renderInventory();
      });
    });
  }

  function openInventory() {
    renderInventory();
    openModal('modal-inventory');
  }

  // ==================== 2. 베이스캠프 준비소 (책갈피 탭 장부) ====================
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
          return (info ? info.name : m.itemId) + ' ' + (run.runItems[m.itemId] || 0) + '/' + m.count;
        }).join(' · ');
        return '<div class="hub-card ' + (eq ? 'is-equipped' : '') + '">' +
          '<div class="hub-card-head"><span class="hub-emblem">' + ico('sword', 'ico-md') + '</span><div><strong>' + w.name + '</strong><small>공격 +' + w.damageBonus + ' · 사거리 +' + w.rangeBonus + '</small></div></div>' +
          '<p>' + w.description + '</p>' +
          '<div class="hub-cost">' + (owned ? '제작 완료' : ('코인 ' + w.craftCost.runCoins + '원' + (matText ? ' · ' + matText : ''))) + '</div>' +
          '<button class="ledger-btn ' + (eq ? 'btn-moss' : (owned || canCraft ? 'btn-brass' : 'btn-stone')) + '" data-craft="' + w.id + '">' +
            (eq ? '장착 중' : (owned ? '장착하기' : (canCraft ? '제작 · 장착' : '재료 부족'))) +
          '</button>' +
          '</div>';
      }).join('');

      content.innerHTML =
        '<div class="ledger-bar">' +
          '<span>' + ico('coin', 'ico-sm') + ' 탐험 코인 상점 · 보유 <b>' + run.runCoins + '원</b></span>' +
          '<div class="bar-actions">' +
            '<button class="ledger-btn btn-wax" id="btn-buy-potion">' + ico('potion', 'ico-xs') + ' 열매 물약 (' + rCfg.potionCostCoins + '원)</button>' +
            '<button class="ledger-btn btn-slate" id="btn-buy-boonbox">' + ico('flask', 'ico-xs') + ' 축복 상자 (' + rCfg.boonBoxCostCoins + '원)</button>' +
          '</div>' +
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
          if (callbacks.onToast) callbacks.onToast('탐험 코인이 부족합니다.');
          return;
        }
        run.runCoins -= rCfg.potionCostCoins;
        save.addRunItem('berry_potion', 1);
        if (AjunGame.Sound) AjunGame.Sound.coin();
        if (callbacks.onToast) callbacks.onToast('달콤 열매 물약 +1 구매');
        renderCampTab();
      });
      var bb = el('btn-buy-boonbox');
      if (bb) bb.addEventListener('click', function () {
        if (run.runCoins < rCfg.boonBoxCostCoins) {
          if (callbacks.onToast) callbacks.onToast('탐험 코인이 부족합니다.');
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
          '<div class="hub-card-head"><span class="hub-emblem emblem-slate">' + ico(UPGRADE_ICON_MAP[u.id] || 'star', 'ico-md') + '</span><div><strong>' + u.name + '</strong><small>단계 ' + lv + ' / ' + u.maxLevel + '</small></div></div>' +
          '<p>' + u.description + '</p>' +
          '<div class="pip-row">' + pips + '</div>' +
          '<button class="ledger-btn ' + (cost === null ? 'btn-stone' : (canBuy ? 'btn-slate' : 'btn-stone')) + '" data-upgrade="' + u.id + '">' +
            (cost === null ? '최고 단계 달성' : ('별조각 ' + cost + '개로 강화')) +
          '</button>' +
          '</div>';
      }).join('');
      content.innerHTML =
        '<div class="ledger-bar"><span>' + ico('star', 'ico-sm') + ' 영구 강화 거울 · 보유 별조각 <b>' + persist.starShards + '개</b> (100% 영구 보존)</span></div>' +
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
        var portraitSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getCharacterPortraitPath(ch));
        var btnText = selected ? '출전 중' : (unlocked ? '선택하기' : (isNext ? ('영구 머니 ' + ch.unlockCost + ' 해금') : '이전 단계 해금 필요'));
        var canAct = selected ? false : (unlocked || (isNext && persist.permGold >= ch.unlockCost));
        return '<div class="hub-card char-hub-card ' + (selected ? 'is-equipped' : '') + '">' +
          '<div class="hub-card-head">' +
            '<div class="mini-portrait" style="border-color:' + ch.primaryColor + '"><img src="' + portraitSrc + '" alt="' + ch.name + '"></div>' +
            '<div><strong>' + ch.name + ' <em class="grade-tag">' + (ch.grade || 1) + '등급</em></strong>' +
            '<small>' + ch.ideaType + ' · ' + ch.traitName + '</small></div>' +
          '</div>' +
          '<p>' + ch.traitDesc + '</p>' +
          '<button class="ledger-btn ' + (selected ? 'btn-moss' : (canAct ? 'btn-brass' : 'btn-stone')) + '" data-char="' + ch.id + '">' + btnText + '</button>' +
          '</div>';
      }).join('');
      content.innerHTML =
        '<div class="ledger-bar"><span>' + ico('gem', 'ico-sm') + ' 《물리 이데아 도감》 · 보유 영구 머니 <b>' + persist.permGold + '</b> (기본 1종 + 순차 7단계 + 보너스 2종)</span></div>' +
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
            if (callbacks.onToast) callbacks.onToast('앞 단계 이데아부터 차례대로 해금해 주세요.');
            return;
          }
          var res = save.unlockCharacter(id);
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.upgrade();
            if (callbacks.onCharacterChanged) callbacks.onCharacterChanged(res.character);
            if (callbacks.onToast) callbacks.onToast(res.character.name + ' 친구가 합류했습니다!');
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
          '<small>' + bs.elementName + (cleared ? ' · 완료' : '') + '</small>' +
          '</button>';
      }).join('');

      var decorHtml = (AjunGame.DATA.CAMP_ITEMS || []).map(function (ci) {
        var owned = persist.ownedCampItems.indexOf(ci.id) >= 0;
        var placed = persist.placedCampItems.indexOf(ci.id) >= 0;
        var src = AjunGame.Assets.resolveSrc(AjunGame.Assets.getCampItemPath(ci.id));
        return '<div class="hub-card">' +
          '<div class="hub-card-head"><div class="mini-portrait"><img src="' + src + '" alt="' + ci.name + '"></div>' +
          '<div><strong>' + ci.name + '</strong><small>' + (owned ? (placed ? '캠프 배치 중' : '보관 중') : '영구 머니 ' + ci.cost) + '</small></div></div>' +
          '<p>' + ci.description + '</p>' +
          '<button class="ledger-btn ' + (owned ? (placed ? 'btn-moss' : 'btn-brass') : (persist.permGold >= ci.cost ? 'btn-brass' : 'btn-stone')) + '" data-decor="' + ci.id + '">' +
            (owned ? (placed ? '배치 해제' : '캠프에 놓기') : '구매 · 배치 (' + ci.cost + ')') +
          '</button>' +
          '</div>';
      }).join('');

      content.innerHTML =
        '<div class="inv-section"><h3>주기율표 원소 스테이지</h3><div class="stage-grid">' + stagesHtml + '</div></div>' +
        '<div class="engraved-rule"></div>' +
        '<div class="inv-section"><h3>베이스캠프 꾸미기 · 보유 영구 머니 <b>' + persist.permGold + '</b></h3><div class="hub-grid">' + decorHtml + '</div></div>';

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

  // ==================== 3. 하데스식 과학자의 축복 3두루마리 ====================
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
    var numerals = ['I', 'II', 'III'];
    container.innerHTML = currentBoonChoices.map(function (b, idx) {
      var sci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === b.scientistId; }) || {};
      var pSrc = AjunGame.Assets.getScientistPortraitSrc(b.scientistId);
      return '<button class="boon-scroll" type="button" data-boon-idx="' + idx + '" style="--boon-accent:' + b.color + '">' +
        '<div class="scroll-crest">' +
          '<span class="scroll-roman">' + numerals[idx] + '</span>' +
          '<div class="scroll-portrait-ring"><img src="' + pSrc + '" alt="' + b.scientist + '"></div>' +
          '<strong class="scroll-sci-name">' + b.scientist + '</strong>' +
          '<small class="scroll-sci-era">' + (sci.era || '') + ' · ' + b.discovery + '</small>' +
        '</div>' +
        '<div class="scroll-filigree"><span></span><i></i><span></span></div>' +
        '<div class="scroll-body">' +
          '<div class="scroll-boon-name">' + b.name + '</div>' +
          '<p class="scroll-boon-desc">' + b.description + '</p>' +
          '<p class="scroll-boon-quote">“' + b.quote + '”</p>' +
          '<span class="scroll-choose-hint">키 ' + (idx + 1) + ' 또는 선택</span>' +
        '</div>' +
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
        (report.reason === 'victory' ? '원소 탐험을 멋지게 마쳤습니다' : '베이스캠프로 무사히 복귀했습니다') +
      '</div>' +
      '<div class="report-stats">' +
        '<div><span>도달 구역</span><b>' + stage.atomicNumber + '번 ' + stage.elementName + ' (' + (report.chamberIndex + 1) + '/4)</b></div>' +
        '<div><span>생존 시간</span><b>' + timeStr + (report.isNewTimeRecord ? ' <em>신기록</em>' : '') + '</b></div>' +
        '<div><span>물리친 몬스터</span><b>' + report.kills + '마리' + (report.isNewKillRecord ? ' <em>신기록</em>' : '') + '</b></div>' +
        '<div><span>과학자 축복</span><b>' + report.boonCount + '개</b></div>' +
      '</div>' +
      '<div class="report-split">' +
        '<div class="rep-box rep-lost">' +
          '<h4>' + ico('coin', 'ico-sm') + ' 사라진 임시 재화</h4>' +
          '<p>탐험 코인: <b>' + report.lostCoins + '원</b></p>' +
          '<p>임시 재료: <b>' + lostItemCount + '개</b></p>' +
          (report.convertedPermGold > 0 ? '<p class="conv-note">자동 정산: 영구 머니 +' + report.convertedPermGold + '</p>' : '') +
        '</div>' +
        '<div class="rep-box rep-keep">' +
          '<h4>' + ico('shield', 'ico-sm') + ' 지켜낸 영구 재화</h4>' +
          '<p>별조각: <b>+' + report.earnedStarShards + '개</b></p>' +
          '<p>영구 머니: <b>+' + (report.earnedPermGold + report.convertedPermGold) + '</b></p>' +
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
      '<h3>' + bossData.bossName + ' 격파</h3>' +
      '<p class="sci-tip">과학 상식: ' + bossData.scienceTip + '</p>' +
      '<div class="clear-rewards">보상 · 별조각 +' + bossData.rewards.starShards + ' / 영구 머니 +' + bossData.rewards.permGold + '</div>';
    var nextBtn = el('btn-clear-next');
    if (nextBtn) nextBtn.style.display = hasNext ? 'inline-flex' : 'none';
    openModal('modal-stage-clear');
  }

  function init(cbs) {
    callbacks = cbs || {};
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeAll(); });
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
      closeAll(); return;
    }
    if (activeModalId === 'modal-inventory' && input.inventory.pressed) {
      closeAll(); return;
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
