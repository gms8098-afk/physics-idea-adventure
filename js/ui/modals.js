/**
 * 고서·수채화 양피지 장부 & 하데스 양피지 두루마리 모달 UI
 * - OS 기본 이모지 및 개발자 태그(원화/SVG) 전면 제거
 * - 커스텀 SVG 아이콘(AjunGame.Icons)과 《물리 이데아 도감》 등급 표기 사용
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Modals = (function () {
  var activeModalId = null;
  var currentCampTab = 'forge';
  var currentSettingsTab = 'saves';
  var currentCodexTab = 'achievements';
  var pendingResetSlotId = null;
  var listeningAction = null;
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
    ['modal-inventory', 'modal-camp', 'modal-boon', 'modal-report', 'modal-stage-clear', 'modal-settings', 'modal-pause', 'modal-codex'].forEach(function (id) {
      var m = el(id);
      if (m) m.classList.remove('is-open');
    });
    activeModalId = null;
    pendingResetSlotId = null;
    listeningAction = null;
    if (AjunGame.Input && AjunGame.Input.cancelRebind) AjunGame.Input.cancelRebind();
    AjunGame.Input.setModalLocked(false);
  }

  function openModal(id, silent) {
    closeAll();
    var m = el(id);
    if (!m) return;
    m.classList.add('is-open');
    activeModalId = id;
    AjunGame.Input.setModalLocked(true);
    if (!silent && AjunGame.Sound) AjunGame.Sound.ui();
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
      var itemIconHtml = (AjunGame.Assets && AjunGame.Assets.getItemIconPath)
        ? '<img class="item-art-icon" src="' + AjunGame.Assets.resolveSrc(AjunGame.Assets.getItemIconPath(itemId)) + '" alt="' + data.name + '">'
        : ico(ITEM_ICON_MAP[itemId] || 'item_drop', 'ico-lg');
      return '<div class="grid-slot slot-run">' +
        '<span class="slot-glyph">' + itemIconHtml + '</span>' +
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

    var starIcon = (AjunGame.Assets && AjunGame.Assets.getItemIconPath)
      ? '<img class="item-art-icon" src="' + AjunGame.Assets.resolveSrc(AjunGame.Assets.getItemIconPath('star_shard')) + '" alt="별조각">'
      : ico('star', 'ico-lg');
    var goldIcon = (AjunGame.Assets && AjunGame.Assets.getItemIconPath)
      ? '<img class="item-art-icon" src="' + AjunGame.Assets.resolveSrc(AjunGame.Assets.getItemIconPath('perm_gold')) + '" alt="영구 게임 머니">'
      : ico('gem', 'ico-lg');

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
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + starIcon + '</span><strong>별조각</strong><span class="slot-qty">' + persist.starShards + '개</span></div>' +
          '<div class="grid-slot slot-perm"><span class="slot-glyph">' + goldIcon + '</span><strong>영구 게임 머니</strong><span class="slot-qty">' + persist.permGold + '</span></div>' +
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
        var wIconHtml = (AjunGame.Assets && AjunGame.Assets.getWeaponIconPath)
          ? '<img class="weapon-art-icon" src="' + AjunGame.Assets.resolveSrc(AjunGame.Assets.getWeaponIconPath(w)) + '" alt="' + w.name + '">'
          : ico('sword', 'ico-md');
        return '<div class="hub-card ' + (eq ? 'is-equipped' : '') + '">' +
          '<div class="hub-card-head"><span class="hub-emblem">' + wIconHtml + '</span><div><strong>' + w.name + (w.elementSymbol && w.elementSymbol !== '·' ? (' <span class="elem-reactor-pill">' + w.elementSymbol + '</span>') : '') + '</strong><small>공격 +' + w.damageBonus + ' · 사거리 +' + w.rangeBonus + '</small></div></div>' +
          (w.perkLabel ? '<div class="weapon-perk-tag">' + w.perkLabel + '</div>' : '') +
          '<p>' + w.description + '</p>' +
          '<div class="hub-cost">' + (owned ? '제작 완료' : ('코인 ' + w.craftCost.runCoins + '원' + (matText ? ' · ' + matText : ''))) + '</div>' +
          '<button class="ledger-btn ' + (eq ? 'btn-moss' : (owned || canCraft ? 'btn-brass' : 'btn-stone')) + '" data-craft="' + w.id + '">' +
            (eq ? '장착 중' : (owned ? '장착하기' : (canCraft ? '제작 · 장착' : '재료 부족'))) +
          '</button>' +
          '</div>';
      }).join('');

      var boonBoxCost = (save.getBoonBoxCost && save.getBoonBoxCost()) || rCfg.boonBoxCostCoins || 160;
      content.innerHTML =
        '<div class="ledger-bar">' +
          '<span>' + ico('coin', 'ico-sm') + ' 탐험 코인 상점 · 보유 <b>' + run.runCoins + '원</b></span>' +
          '<div class="bar-actions">' +
            '<button class="ledger-btn btn-wax" id="btn-buy-potion">' + ico('potion', 'ico-xs') + ' 열매 물약 (' + rCfg.potionCostCoins + '원)</button>' +
            '<button class="ledger-btn btn-slate" id="btn-buy-boonbox">' + ico('flask', 'ico-xs') + ' 축복 상자 (' + boonBoxCost + '원)</button>' +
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
        var curCost = (save.getBoonBoxCost && save.getBoonBoxCost()) || rCfg.boonBoxCostCoins || 160;
        if (run.runCoins < curCost) {
          if (callbacks.onToast) callbacks.onToast('탐험 코인이 부족합니다.');
          return;
        }
        run.runCoins -= curCost;
        if (save.incrementBoonBoxBuyCount) save.incrementBoonBoxBuyCount();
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
      var partnerChar = save.getPartnerCharacter ? save.getPartnerCharacter() : null;
      var hasMulti = (persist.unlockedCharacters || []).length >= 2;
      var cHtml = (AjunGame.DATA.CHARACTERS || []).map(function (ch) {
        var unlocked = save.isCharacterUnlocked(ch.id);
        var selected = persist.selectedCharId === ch.id;
        var isPartner = Boolean(partnerChar && partnerChar.id === ch.id);
        var isNext = ch.id === nextLockedId;
        var portraitSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getCharacterPortraitPath(ch));
        var btnText = selected ? '출전 중' : (unlocked ? '출전하기' : (isNext ? ('영구 머니 ' + ch.unlockCost + ' 해금') : '이전 단계 해금 필요'));
        var canAct = selected ? false : (unlocked || (isNext && persist.permGold >= ch.unlockCost));
        var actionsHtml = '';
        if (unlocked && hasMulti) {
          actionsHtml = '<div class="char-action-row">' +
            '<button class="ledger-btn ' + (selected ? 'btn-moss' : 'btn-brass') + '" data-char="' + ch.id + '">' + (selected ? '출전 중' : '출전하기') + '</button>' +
            '<button class="ledger-btn ' + (isPartner ? 'btn-slate' : 'btn-stone') + '" data-partner="' + ch.id + '"' + (selected ? ' disabled' : '') + '>' + (isPartner ? '파트너 중' : '파트너 지정') + '</button>' +
          '</div>';
        } else {
          actionsHtml = '<button class="ledger-btn ' + (selected ? 'btn-moss' : (canAct ? 'btn-brass' : 'btn-stone')) + '" data-char="' + ch.id + '">' + btnText + '</button>';
        }
        return '<div class="hub-card char-hub-card ' + (selected ? 'is-equipped' : (isPartner ? 'is-partner' : '')) + '">' +
          '<div class="hub-card-head">' +
            '<div class="mini-portrait" style="border-color:' + ch.primaryColor + '"><img src="' + portraitSrc + '" alt="' + ch.name + '"></div>' +
            '<div><strong>' + ch.name + ' <em class="grade-tag">' + (ch.grade || 1) + '등급</em>' + (isPartner ? ' <span class="partner-pill">파트너</span>' : '') + '</strong>' +
            '<small>' + ch.ideaType + ' · ' + ch.traitName + '</small></div>' +
          '</div>' +
          '<p>' + ch.traitDesc + '</p>' +
          actionsHtml +
          '</div>';
      }).join('');
      content.innerHTML =
        '<div class="ledger-bar"><span>' + ico('gem', 'ico-sm') + ' 《물리 이데아 도감》 · 보유 영구 머니 <b>' + persist.permGold + '</b> (2명 이상 해금 시 <b>R</b> 키 교대 태그!)</span></div>' +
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
      content.querySelectorAll('[data-partner]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-partner');
          if (save.setPartnerCharacter && save.setPartnerCharacter(id)) {
            if (AjunGame.Sound) AjunGame.Sound.ui();
            if (callbacks.onCharacterChanged) callbacks.onCharacterChanged(save.getSelectedCharacter());
            if (callbacks.onToast) callbacks.onToast('교대 태그 파트너가 변경되었어요! (R 키)');
            renderCampTab();
          }
        });
      });
    } else if (currentCampTab === 'camp') {
      var stagesHtml = (AjunGame.DATA.BOSSES || []).map(function (bs, idx) {
        var cleared = persist.defeatedBosses.indexOf(bs.id) >= 0;
        var locked = idx > (persist.highestStageCleared || 0);
        var bSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getBossPath(bs));
        return '<button class="stage-tile ' + (cleared ? 'is-cleared' : '') + (locked ? ' is-locked' : '') + '" data-stage="' + idx + '" ' + (locked ? 'disabled' : '') + '>' +
          '<span class="st-num">' + bs.atomicNumber + ' · ' + bs.symbol + '</span>' +
          '<img class="stage-boss-thumb" src="' + bSrc + '" alt="' + bs.bossName + '">' +
          '<strong>' + bs.elementName + '</strong>' +
          '<small>' + (cleared ? '격파 완료' : (locked ? '잠김' : '도전 가능')) + '</small>' +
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

      var clearBadge = (persist.clearCount || 0) > 0
        ? ('<span class="clear-count-pill">완주 ' + persist.clearCount + '회</span>')
        : '';

      content.innerHTML =
        '<div class="inv-section">' +
          '<div class="stage-head-bar">' +
            '<h3>주기율표 원소 스테이지 ' + clearBadge + '</h3>' +
            '<button class="ledger-btn btn-brass" type="button" data-stage="0">1번 수소부터 처음부터 다시 모험!</button>' +
          '</div>' +
          '<div class="stage-grid">' + stagesHtml + '</div>' +
        '</div>' +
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

  // ==================== 3. 하데스식 과학자의 축복 3두루마리 (등급 · 듀오 합체 · 리롤) ====================
  function rollBoonRarity(isElite, isNight) {
    var r = Math.random();
    var epicCut = (isElite ? 0.28 : 0.10) + (isNight ? 0.08 : 0);
    var rareCut = epicCut + (isElite ? 0.42 : 0.30);
    if (r < epicCut) return 'epic';
    if (r < rareCut) return 'rare';
    return 'common';
  }

  function findEligibleDuos() {
    var owned = AjunGame.Save.getRun().activeBoons || [];
    var ownedIds = {};
    var ownedSci = {};
    owned.forEach(function (b) {
      ownedIds[b.id] = true;
      if (b.scientistId) ownedSci[b.scientistId] = true;
      if (b.partnerId) ownedSci[b.partnerId] = true;
    });
    return (AjunGame.DATA.DUO_BOONS || []).filter(function (d) {
      if (ownedIds[d.id]) return false;
      return (d.requires || []).every(function (sid) { return ownedSci[sid]; });
    });
  }

  function hasUndiscoveredDuoHint(sciId, ownedSci) {
    var duos = AjunGame.DATA.DUO_BOONS || [];
    for (var i = 0; i < duos.length; i++) {
      var d = duos[i];
      if (!d || !Array.isArray(d.requires) || d.requires.length < 2) continue;
      if (AjunGame.Save && AjunGame.Save.isDiscovered && AjunGame.Save.isDiscovered('duo', d.id)) continue;
      if (d.requires.indexOf(sciId) >= 0) {
        var other = d.requires.find(function (s) { return s !== sciId; });
        if (other && ownedSci[other]) return true;
      }
    }
    return false;
  }

  function isScientistResonant(sci) {
    if (!sci || !Array.isArray(sci.relatedIdeas) || !AjunGame.Save) return false;
    var active = AjunGame.Save.getSelectedCharacter ? AjunGame.Save.getSelectedCharacter() : null;
    var partner = AjunGame.Save.getPartnerCharacter ? AjunGame.Save.getPartnerCharacter() : null;
    if (active && sci.relatedIdeas.indexOf(active.name) >= 0) return true;
    if (partner && sci.relatedIdeas.indexOf(partner.name) >= 0) return true;
    return false;
  }

  function pickThreeDistinctBoons(forceDuo, opts) {
    opts = opts || {};
    var run = AjunGame.Save.getRun();
    var ownedIds = {};
    var ownedBySci = {};
    var ownedSci = {};
    run.activeBoons.forEach(function (b) {
      ownedIds[b.id] = true;
      if (b.scientistId) {
        ownedSci[b.scientistId] = true;
        ownedBySci[b.scientistId] = (ownedBySci[b.scientistId] || 0) + 1;
      }
      if (b.partnerId) ownedSci[b.partnerId] = true;
    });
    var available = (AjunGame.DATA.BOONS || []).filter(function (b) {
      if (ownedIds[b.id]) return false;
      if (b.slot === 'legendary' && !opts.allowLegendary && (ownedBySci[b.scientistId] || 0) < 2) return false;
      return true;
    });
    if (available.length < 3) {
      available = (AjunGame.DATA.BOONS || []).filter(function (b) { return !ownedIds[b.id]; });
    }
    if (available.length < 3) available = (AjunGame.DATA.BOONS || []).slice();

    var rarities = AjunGame.DATA.BOON_RARITIES || {};
    var isElite = run.chamberRewardType === 'elite';
    var isNight = Boolean(run.nightChallenge);
    var picks = [];

    var duos = findEligibleDuos();
    if (duos.length > 0 && (forceDuo || Math.random() < 0.65)) {
      var chosenDuo = duos[Math.floor(Math.random() * duos.length)];
      var dSci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === chosenDuo.scientistId; });
      var pSci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === chosenDuo.partnerId; });
      picks.push(Object.assign({}, chosenDuo, {
        rarity: 'duo',
        rarityMult: 1.0,
        rarityLabel: '전설 합체',
        resonant: isScientistResonant(dSci) || isScientistResonant(pSci),
        isNewDiscovery: !(AjunGame.Save && AjunGame.Save.isDiscovered && AjunGame.Save.isDiscovered('duo', chosenDuo.id))
      }));
    }

    var bySci = {};
    available.forEach(function (b) {
      if (!bySci[b.scientistId]) bySci[b.scientistId] = [];
      bySci[b.scientistId].push(b);
    });
    var sciIds = Object.keys(bySci).sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < sciIds.length && picks.length < 3; i++) {
      var sid = sciIds[i];
      var list = bySci[sid];
      var raw = list[Math.floor(Math.random() * list.length)];
      var rKey = raw.slot === 'legendary' ? 'epic' : rollBoonRarity(isElite, isNight);
      var rMeta = rarities[rKey] || { label: '일반', mult: 1.0 };
      var sciObj = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === sid; });
      picks.push(Object.assign({}, raw, {
        rarity: rKey,
        rarityMult: rMeta.mult || 1.0,
        rarityLabel: rMeta.label || '일반',
        resonant: isScientistResonant(sciObj),
        undiscoveredDuoHint: hasUndiscoveredDuoHint(sid, ownedSci),
        isNewDiscovery: !(AjunGame.Save && AjunGame.Save.isDiscovered && AjunGame.Save.isDiscovered('boon', raw.id))
      }));
    }
    return picks;
  }

  function renderBoonChoices(forceDuo) {
    currentBoonChoices = pickThreeDistinctBoons(Boolean(forceDuo));
    var container = el('boon-cards');
    if (!container) return;
    var rarities = AjunGame.DATA.BOON_RARITIES || {};
    var slotMetaMap = AjunGame.DATA.BOON_SLOTS || {};
    var numerals = ['I', 'II', 'III'];
    container.innerHTML = currentBoonChoices.map(function (b, idx) {
      if (b.scientistId && AjunGame.Save && AjunGame.Save.recordScientistSeen) {
        AjunGame.Save.recordScientistSeen(b.scientistId);
      }
      var sci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === b.scientistId; }) || {};
      var pSrc = AjunGame.Assets.getScientistPortraitSrc(b.scientistId);
      var rKey = b.isDuo ? 'duo' : (b.rarity || 'common');
      var rMeta = rarities[rKey] || { label: b.rarityLabel || '일반', badgeColor: '#495057', badgeBg: '#f1f3f5' };
      var sKey = b.isDuo ? 'duo' : (b.slot || 'attack');
      var sMeta = slotMetaMap[sKey] || { label: '축복', color: '#495057', bg: '#f1f3f5' };
      var powerNote = (b.rarityMult && b.rarityMult > 1) ? (' · 효과 ' + Math.round(b.rarityMult * 100) + '%') : '';
      var badges = '<span class="boon-slot-pill" style="background:' + sMeta.bg + ';color:' + sMeta.color + '">' + sMeta.label + '</span>';
      if (b.resonant) badges += '<span class="boon-resonant-pill">공명 진화 +20%</span>';
      if (b.undiscoveredDuoHint) badges += '<span class="boon-duo-hint-pill">? 새로운 합체 예감!</span>';
      if (b.isNewDiscovery) badges += '<span class="boon-new-pill">NEW! +30</span>';

      return '<button class="boon-scroll is-' + rKey + (b.isDuo ? ' is-duo' : '') + (b.resonant ? ' is-resonant' : '') + '" type="button" data-boon-idx="' + idx + '" style="--boon-accent:' + b.color + '">' +
        '<div class="scroll-crest">' +
          '<span class="scroll-roman">' + numerals[idx] + '</span>' +
          '<div class="scroll-portrait-ring"><img src="' + pSrc + '" alt="' + b.scientist + '"></div>' +
          '<span class="boon-rarity-pill is-' + rKey + '" style="background:' + rMeta.badgeBg + ';color:' + rMeta.badgeColor + '">' + rMeta.label + powerNote + '</span>' +
          '<div class="boon-badges-row">' + badges + '</div>' +
          '<strong class="scroll-sci-name">' + b.scientist + '</strong>' +
          '<small class="scroll-sci-era">' + (b.isDuo ? '합체 시너지' : ((sci.era || '') + ' · ' + b.discovery)) + '</small>' +
        '</div>' +
        '<div class="scroll-filigree"><span></span><i></i><span></span></div>' +
        '<div class="scroll-body">' +
          '<div class="scroll-boon-name">' + b.name + '</div>' +
          '<p class="scroll-boon-desc">' + b.description + '</p>' +
          '<p class="scroll-boon-quote">“' + b.quote + '”</p>' +
          '<span class="scroll-choose-hint">키 ' + (idx + 1) + ' · 축복 새기기</span>' +
        '</div>' +
        '</button>';
    }).join('');

    container.querySelectorAll('[data-boon-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        chooseBoon(parseInt(btn.getAttribute('data-boon-idx'), 10));
      });
    });

    var rerollWrap = el('boon-reroll-wrap');
    if (rerollWrap) {
      var left = (AjunGame.Save.getRun().rerollsLeft || 0);
      rerollWrap.innerHTML =
        '<button id="btn-boon-reroll" class="boon-reroll-btn" type="button"' + (left <= 0 ? ' disabled' : '') + '>' +
          ico('sparkles', 'ico-xs') + ' 운명의 주사위 · 다시 뽑기 (' + left + '회)' +
        '</button>';
      var rBtn = el('btn-boon-reroll');
      if (rBtn && left > 0) {
        rBtn.addEventListener('click', function () {
          if (AjunGame.Save.useReroll()) {
            if (AjunGame.Sound) AjunGame.Sound.reroll();
            renderBoonChoices(false);
          }
        });
      }
    }
  }

  function openBoonChooser(opts) {
    renderBoonChoices(Boolean(opts && opts.forceDuo));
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
    var cheerNote = report.cheerShieldGained > 0
      ? '<div class="cheer-report-note">아준이 응원 보호막 +' + report.cheerShieldGained + '% 강화! (현재 ' + report.cheerShieldPct + '% 피해 감소)</div>'
      : '';

    body.innerHTML =
      '<div class="report-banner">' +
        (report.reason === 'victory' ? '원소 탐험을 멋지게 마쳤습니다' : '베이스캠프로 무사히 복귀했습니다') +
      '</div>' +
      '<div class="report-stats">' +
        '<div><span>도달 구역</span><b>' + stage.atomicNumber + '번 ' + stage.elementName + ' (' + (report.chamberIndex + 1) + '/4)</b></div>' +
        '<div><span>생존 시간</span><b>' + timeStr + (report.isNewTimeRecord ? ' <em>신기록</em>' : '') + '</b></div>' +
        '<div><span>물리친 몬스터</span><b>' + report.kills + '마리' + (report.isNewKillRecord ? ' <em>신기록</em>' : '') + '</b></div>' +
        '<div><span>최고 콤보 · 패리</span><b>' + (report.maxCombo || 0) + '연타 · ' + (report.parryCount || 0) + '회' + (report.isNewComboRecord ? ' <em>신기록</em>' : '') + '</b></div>' +
      '</div>' +
      cheerNote +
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
  function openStageClear(bossData, hasNext, opts) {
    var body = el('clear-body');
    if (!body) return;
    opts = opts || {};
    var run = AjunGame.Save.getRun();
    var persist = AjunGame.Save.getPersist();
    var bossSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getBossPath(bossData));
    var grandBanner = '';
    if (opts.boardMode && opts.expeditionVictory) {
      grandBanner = '<div class="grand-clear-banner">' +
          '<strong>주기율표 보드 원정 완주! (' + (opts.elementsCleared || 4) + '개 원소 정복!)</strong>' +
          '<span>완주 보너스 별조각과 영구 머니를 챙겨 베이스캠프로 돌아갈 수 있어요.</span>' +
        '</div>';
    } else if (opts.boardMode && (opts.boardRemaining || 0) > 0) {
      grandBanner = '<div class="grand-clear-banner is-board-next">' +
          '<strong>원소 거점 클리어! (남은 거점 ' + opts.boardRemaining + '개)</strong>' +
          '<span>보드게임 지도로 돌아가 다음 원소나 화학 다리를 골라 보세요!</span>' +
        '</div>';
    } else if (!hasNext) {
      grandBanner = '<div class="grand-clear-banner">' +
          '<strong>주기율표 1~10번 완전 정복! (' + Math.max(1, persist.clearCount || 1) + '회차 완주!)</strong>' +
          '<span>해금한 캐릭터와 영구 강화를 그대로 유지한 채 1번 수소부터 다시 모험할 수 있어요.</span>' +
        '</div>';
    }
    var noHitBanner = !run.bossTookDamage
      ? '<div class="no-hit-badge">' + ico('star', 'ico-sm') + ' 무피해 격파 · NO HIT!</div>'
      : '';
    body.innerHTML =
      grandBanner +
      noHitBanner +
      '<div class="clear-boss-wrap">' +
        '<img class="clear-boss-portrait" src="' + bossSrc + '" alt="' + bossData.bossName + '">' +
        '<div class="clear-badge">' + bossData.atomicNumber + ' · ' + bossData.symbol + '</div>' +
      '</div>' +
      '<h3>' + bossData.bossName + ' 격파</h3>' +
      '<p class="sci-tip">과학 상식: ' + bossData.scienceTip + '</p>' +
      '<div class="clear-rewards">보상 · 별조각 +' + (run.earnedStarShards || 0) + ' / 영구 머니 +' + (run.earnedPermGold || 0) + ' (이번 탐험 누적)</div>' +
      '<div class="clear-rewards" style="margin-top:6px;background:#fff9db">최고 콤보 ' + (run.maxCombo || 0) + '연타 · 패리 반사 ' + (run.parryCount || 0) + '회 · 완벽 회피 ' + (run.perfectDodgeCount || 0) + '회</div>';
    var nextBtn = el('btn-clear-next');
    if (nextBtn) {
      nextBtn.style.display = 'inline-flex';
      if (opts.boardMode && !opts.expeditionVictory) {
        nextBtn.textContent = '주기율표 보드 지도로 이동';
      } else if (opts.boardMode && opts.expeditionVictory) {
        nextBtn.textContent = '새 보드 원정 떠나기!';
      } else {
        nextBtn.textContent = hasNext ? '다음 원소 스테이지 출발' : '1번 수소부터 다시 처음부터 도전!';
      }
    }
    openModal('modal-stage-clear');
  }

  // ==================== 6. 설정: 3슬롯 세이브 & 키 배치 ====================
  var ACTION_LABELS = {
    left: '왼쪽 이동',
    right: '오른쪽 이동',
    up: '위 조준 · 문',
    down: '아래 · 포고',
    jump: '점프',
    attack: '공격',
    dash: '회피 (대시)',
    focus: '집중 회복',
    spell: '이데아 필살기',
    tag: '2인 교대 태그',
    potion: '열매 물약',
    interact: '거점 · 문 열기',
    inventory: '모험 가방'
  };

  function formatSavedTime(ts) {
    if (!ts) return '비어 있음';
    var d = new Date(ts);
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    var hh = String(d.getHours()).padStart(2, '0');
    var mi = String(d.getMinutes()).padStart(2, '0');
    return mm + '/' + dd + ' ' + hh + ':' + mi;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderSettingsTab() {
    var content = el('settings-tab-body');
    if (!content) return;

    document.querySelectorAll('#modal-settings [data-settings-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-settings-tab') === currentSettingsTab);
    });

    if (currentSettingsTab === 'saves') {
      var slots = AjunGame.Save.getSlots();
      var chars = AjunGame.DATA.CHARACTERS || [];
      var cardsHtml = slots.map(function (s) {
        var ch = chars.find(function (c) { return c.id === s.charId; }) || chars[0];
        var portraitHtml = (!s.empty && ch)
          ? '<img src="' + AjunGame.Assets.resolveSrc(AjunGame.Assets.getCharacterPortraitPath(ch)) + '" alt="' + escapeAttr(ch.name) + '">'
          : '<span>빈 칸</span>';
        var badges = '';
        if (s.isActive) badges += '<span class="seal-tag seal-perm">사용 중</span>';
        if (s.isTestSlot) badges += '<span class="seal-tag seal-run">테스트 슬롯</span>';
        var statsLine = s.empty
          ? '새 모험을 시작하거나, 테스트 프리셋을 열어 자유롭게 실험해 보세요.'
          : ('이데아 ' + s.unlockedCount + '/10 · 원소 ' + s.clearedCount + '/10 · 별조각 ' + s.starShards + ' · 영구 머니 ' + s.permGold + ' · 탐험 ' + s.totalRuns + '회 (' + formatSavedTime(s.updatedAt) + ')');
        var resetLabel = pendingResetSlotId === s.id ? '정말 초기화? (다시 클릭)' : '초기화';
        return '<div class="slot-card ' + (s.isActive ? 'is-active-slot' : '') + '">' +
          '<div class="slot-main">' +
            '<div class="mini-portrait">' + portraitHtml + '</div>' +
            '<div>' +
              '<div class="slot-title-row">' +
                '<input class="slot-name-input" type="text" maxlength="14" value="' + escapeAttr(s.name) + '" data-slot-name-input="' + s.id + '" aria-label="슬롯 ' + s.id + ' 이름">' +
                '<button class="ledger-btn btn-stone" type="button" data-rename-slot="' + s.id + '">' + ico('edit', 'ico-xs') + ' 저장</button>' +
                badges +
              '</div>' +
              '<div class="slot-stats-line">' + statsLine + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="slot-actions">' +
            (s.isActive
              ? '<button class="ledger-btn btn-moss" type="button" disabled>현재 선택됨</button>'
              : '<button class="ledger-btn btn-brass" type="button" data-select-slot="' + s.id + '">' + (s.empty ? '새로 시작' : '전환하기') + '</button>') +
            '<button class="ledger-btn btn-slate" type="button" data-test-slot="' + s.id + '">테스트용 전체 해금</button>' +
            '<button class="ledger-btn ' + (pendingResetSlotId === s.id ? 'btn-wax' : 'btn-stone') + '" type="button" data-reset-slot="' + s.id + '">' + ico('trash', 'ico-xs') + ' ' + resetLabel + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var diffMode = AjunGame.Save.getDifficultyMode ? AjunGame.Save.getDifficultyMode() : 'cheer';
      var diffTable = (window.GAME_CONFIG && window.GAME_CONFIG.DIFFICULTY) || {};
      var cheerPct = AjunGame.Save.getCheerShieldPct ? AjunGame.Save.getCheerShieldPct() : 12;
      var diffHtml = ['cheer', 'normal', 'challenge'].map(function (dk) {
        var dm = diffTable[dk] || { id: dk, name: dk, desc: '' };
        var sel = diffMode === dk;
        var extra = dk === 'cheer' ? (' · 보호막 ' + cheerPct + '%') : (dk === 'challenge' ? ' · 보상 +50%' : '');
        return '<button class="diff-card is-' + dk + (sel ? ' is-selected' : '') + '" type="button" data-diff-mode="' + dk + '">' +
          '<strong>' + dm.name + (sel ? ' <span class="diff-pill">선택됨' + extra + '</span>' : '') + '</strong>' +
          '<small>' + dm.desc + '</small>' +
        '</button>';
      }).join('');

      var backupCode = AjunGame.Save.exportSlotCode(AjunGame.Save.getActiveSlotId());
      content.innerHTML =
        '<div class="diff-section">' +
          '<div class="ledger-bar"><span>' + ico('shield', 'ico-sm') + ' 난이도 · 아준이 응원 모드 선택 (언제든 바꿀 수 있어요)</span></div>' +
          '<div class="diff-grid">' + diffHtml + '</div>' +
        '</div>' +
        '<div class="ledger-bar"><span>' + ico('save', 'ico-sm') + ' 세이브는 현재 기기 브라우저에 자동 저장되며, 아이·테스트용 <b>3개 슬롯</b>을 따로 관리할 수 있어요.</span></div>' +
        '<div class="slot-list">' + cardsHtml + '</div>' +
        '<div class="engraved-rule"></div>' +
        '<div class="backup-bar">' +
          '<strong>' + ico('copy', 'ico-xs') + ' 백업 코드 내보내기 / 불러오기 (현재 슬롯 ' + AjunGame.Save.getActiveSlotId() + '번)</strong>' +
          '<div class="backup-row">' +
            '<input id="backup-code-input" class="backup-input" type="text" placeholder="복사한 백업 코드(AJUN3:...)를 붙여 넣어 불러오세요" value="' + escapeAttr(backupCode) + '">' +
            '<button id="btn-export-copy" class="ledger-btn btn-brass" type="button">' + ico('copy', 'ico-xs') + ' 현재 코드 복사</button>' +
            '<button id="btn-import-code" class="ledger-btn btn-slate" type="button">현재 슬롯에 불러오기</button>' +
          '</div>' +
          '<p class="backup-note">다른 브라우저나 iPad로 옮길 때 코드를 복사해 메모장에 보관하면 진행 상황을 그대로 복원할 수 있습니다.</p>' +
        '</div>';

      content.querySelectorAll('[data-diff-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-diff-mode');
          if (AjunGame.Save.setDifficultyMode(mode)) {
            if (AjunGame.Sound) AjunGame.Sound.ui();
            var cfg = AjunGame.Save.getDifficultyConfig();
            if (callbacks.onToast) callbacks.onToast('난이도를 "' + cfg.name + '"(으)로 바꿨어요!');
            renderSettingsTab();
          }
        });
      });

      content.querySelectorAll('[data-rename-slot]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = parseInt(btn.getAttribute('data-rename-slot'), 10);
          var inp = content.querySelector('[data-slot-name-input="' + sid + '"]');
          var res = AjunGame.Save.renameSlot(sid, inp ? inp.value : '');
          if (res.ok) {
            if (AjunGame.Sound) AjunGame.Sound.ui();
            if (callbacks.onSlotChanged) callbacks.onSlotChanged(res.slot);
            if (callbacks.onToast) callbacks.onToast('슬롯 이름을 "' + res.slot.name + '"(으)로 바꿨어요.');
            renderSettingsTab();
          } else if (callbacks.onToast) callbacks.onToast(res.msg);
        });
      });
      content.querySelectorAll('[data-select-slot]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = parseInt(btn.getAttribute('data-select-slot'), 10);
          pendingResetSlotId = null;
          var res = AjunGame.Save.selectSlot(sid, true);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          if (callbacks.onSlotChanged) callbacks.onSlotChanged(res.slot);
          if (callbacks.onToast) callbacks.onToast(res.slot.name + ' 슬롯으로 전환했어요!');
          renderSettingsTab();
        });
      });
      content.querySelectorAll('[data-test-slot]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = parseInt(btn.getAttribute('data-test-slot'), 10);
          pendingResetSlotId = null;
          var res = AjunGame.Save.initTestSlot(sid);
          if (AjunGame.Sound) AjunGame.Sound.upgrade();
          if (callbacks.onSlotChanged) callbacks.onSlotChanged(res.slot);
          if (callbacks.onToast) callbacks.onToast(res.slot.name + '에 10종 캐릭터 · 10원소 테스트 환경을 열었어요!');
          renderSettingsTab();
        });
      });
      content.querySelectorAll('[data-reset-slot]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = parseInt(btn.getAttribute('data-reset-slot'), 10);
          if (pendingResetSlotId !== sid) {
            pendingResetSlotId = sid;
            renderSettingsTab();
            return;
          }
          pendingResetSlotId = null;
          var res = AjunGame.Save.resetSlot(sid);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          if (callbacks.onSlotChanged) callbacks.onSlotChanged(res.slot);
          if (callbacks.onToast) callbacks.onToast('슬롯 ' + sid + '번을 깨끗하게 초기화했어요.');
          renderSettingsTab();
        });
      });
      var copyBtn = el('btn-export-copy');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var inp = el('backup-code-input');
        var code = AjunGame.Save.exportSlotCode(AjunGame.Save.getActiveSlotId());
        if (inp) { inp.value = code; inp.select(); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            if (callbacks.onToast) callbacks.onToast('백업 코드를 클립보드에 복사했어요!');
          }).catch(function () {
            if (callbacks.onToast) callbacks.onToast('입력 칸의 코드를 선택해 복사해 주세요.');
          });
        } else if (callbacks.onToast) callbacks.onToast('입력 칸의 코드를 선택해 복사해 주세요.');
      });
      var impBtn = el('btn-import-code');
      if (impBtn) impBtn.addEventListener('click', function () {
        var inp = el('backup-code-input');
        var res = AjunGame.Save.importSlotCode(AjunGame.Save.getActiveSlotId(), inp ? inp.value : '');
        if (res.ok) {
          if (AjunGame.Sound) AjunGame.Sound.upgrade();
          if (callbacks.onSlotChanged) callbacks.onSlotChanged(res.slot);
          if (callbacks.onToast) callbacks.onToast(res.msg);
          renderSettingsTab();
        } else if (callbacks.onToast) callbacks.onToast(res.msg);
      });
    } else if (currentSettingsTab === 'audio') {
      var vols = (AjunGame.Sound && AjunGame.Sound.getVolumes) ? AjunGame.Sound.getVolumes() : { master: 0.85, bgm: 0.72, sfx: 0.85 };
      var muted = (AjunGame.Sound && AjunGame.Sound.isMuted) ? AjunGame.Sound.isMuted() : false;
      var cPrefs = (AjunGame.Comfort && AjunGame.Comfort.get) ? AjunGame.Comfort.get() : { shakeScale: 1, reduceFlash: false, rumbleEnabled: true, showFps: false };
      var hasPad = (AjunGame.Input && AjunGame.Input.hasGamepad) ? AjunGame.Input.hasGamepad() : false;
      var padName = (AjunGame.Input && AjunGame.Input.getGamepadName) ? AjunGame.Input.getGamepadName() : '';
      var mPct = Math.round(vols.master * 100);
      var bPct = Math.round(vols.bgm * 100);
      var sPct = Math.round(vols.sfx * 100);

      content.innerHTML =
        '<div class="ledger-bar">' +
          '<span>' + ico('sound', 'ico-sm') + ' 오디오 믹서 ' + (muted ? '(현재 음소거됨)' : '(자동 저장)') + '</span>' +
          '<button id="btn-test-sfx" class="ledger-btn btn-brass" type="button">' + ico('sparkles', 'ico-xs') + ' 효과음 테스트</button>' +
        '</div>' +
        '<div class="mixer-panel">' +
          '<label class="mixer-row"><span>전체 볼륨</span><input id="rng-master" type="range" min="0" max="100" value="' + mPct + '"><span id="pct-master" class="mixer-pct">' + mPct + '%</span></label>' +
          '<label class="mixer-row"><span>배경음악 (BGM)</span><input id="rng-bgm" type="range" min="0" max="100" value="' + bPct + '"><span id="pct-bgm" class="mixer-pct">' + bPct + '%</span></label>' +
          '<label class="mixer-row"><span>효과음 (SFX)</span><input id="rng-sfx" type="range" min="0" max="100" value="' + sPct + '"><span id="pct-sfx" class="mixer-pct">' + sPct + '%</span></label>' +
        '</div>' +
        '<div class="ledger-bar"><span>' + ico('gamepad', 'ico-sm') + ' 화면 쾌적성 · 게임패드 설정</span></div>' +
        '<div class="comfort-grid">' +
          '<div class="comfort-card">' +
            '<strong>화면 흔들림 강도</strong>' +
            '<small>타격감·보스 포효 시 카메라 진동 크기를 조절해요.</small>' +
            '<div class="seg-row">' +
              '<button type="button" class="seg-btn' + (cPrefs.shakeScale === 1 ? ' is-active' : '') + '" data-shake="1">100%</button>' +
              '<button type="button" class="seg-btn' + (cPrefs.shakeScale === 0.5 ? ' is-active' : '') + '" data-shake="0.5">50%</button>' +
              '<button type="button" class="seg-btn' + (cPrefs.shakeScale === 0 ? ' is-active' : '') + '" data-shake="0">끄기</button>' +
            '</div>' +
          '</div>' +
          '<div class="comfort-card">' +
            '<strong>눈 편한 플래시</strong>' +
            '<small>패리·필살기 번쩍임 밝기를 30%로 줄여요.</small>' +
            '<label class="toggle-label"><input id="chk-reduce-flash" type="checkbox"' + (cPrefs.reduceFlash ? ' checked' : '') + '><span>플래시 효과 줄이기</span></label>' +
          '</div>' +
          '<div class="comfort-card">' +
            '<strong>게임패드 · 듀얼 진동</strong>' +
            '<small>아무 버튼이나 누르면 자동으로 연결돼요.</small>' +
            '<div class="gamepad-status-pill' + (hasPad ? ' is-connected' : '') + '">' + ico('gamepad', 'ico-xs') + ' ' + escapeAttr(hasPad ? ('연결됨: ' + padName) : '연결된 컨트롤러 없음 (Xbox / PS / Switch)') + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
              '<label class="toggle-label"><input id="chk-rumble" type="checkbox"' + (cPrefs.rumbleEnabled ? ' checked' : '') + '><span>패드 진동 켜기</span></label>' +
              '<button id="btn-test-rumble" class="ledger-btn btn-stone" type="button">진동 테스트</button>' +
            '</div>' +
          '</div>' +
          '<div class="comfort-card">' +
            '<strong>화면 표시 · 전체화면</strong>' +
            '<small>성능 확인용 FPS 표시 및 전체화면 전환입니다.</small>' +
            '<label class="toggle-label"><input id="chk-show-fps" type="checkbox"' + (cPrefs.showFps ? ' checked' : '') + '><span>좌측 상단 FPS 표시</span></label>' +
            '<button id="btn-fullscreen" class="ledger-btn btn-slate" type="button">' + (document.fullscreenElement ? '전체화면 나가기' : '전체화면으로 보기') + '</button>' +
          '</div>' +
        '</div>';

      function bindRange(rngId, pctId, setter) {
        var r = el(rngId);
        var p = el(pctId);
        if (!r) return;
        r.addEventListener('input', function () {
          var v = Math.max(0, Math.min(100, parseInt(r.value, 10) || 0));
          if (p) p.textContent = v + '%';
          if (setter) setter(v / 100);
        });
      }
      bindRange('rng-master', 'pct-master', function (v) { if (AjunGame.Sound && AjunGame.Sound.setMasterVolume) AjunGame.Sound.setMasterVolume(v); });
      bindRange('rng-bgm', 'pct-bgm', function (v) { if (AjunGame.Sound && AjunGame.Sound.setBgmVolume) AjunGame.Sound.setBgmVolume(v); });
      bindRange('rng-sfx', 'pct-sfx', function (v) { if (AjunGame.Sound && AjunGame.Sound.setSfxVolume) AjunGame.Sound.setSfxVolume(v); });

      var testSfx = el('btn-test-sfx');
      if (testSfx) testSfx.addEventListener('click', function () {
        if (AjunGame.Sound) {
          AjunGame.Sound.unlock();
          if (AjunGame.Sound.parry) AjunGame.Sound.parry();
        }
      });
      content.querySelectorAll('[data-shake]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var scale = parseFloat(btn.getAttribute('data-shake'));
          if (AjunGame.Comfort) AjunGame.Comfort.setShakeScale(scale);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderSettingsTab();
        });
      });
      var chkFlash = el('chk-reduce-flash');
      if (chkFlash) chkFlash.addEventListener('change', function () {
        if (AjunGame.Comfort) AjunGame.Comfort.setReduceFlash(chkFlash.checked);
      });
      var chkRumble = el('chk-rumble');
      if (chkRumble) chkRumble.addEventListener('change', function () {
        if (AjunGame.Comfort) AjunGame.Comfort.setRumbleEnabled(chkRumble.checked);
      });
      var testRumble = el('btn-test-rumble');
      if (testRumble) testRumble.addEventListener('click', function () {
        if (AjunGame.Input && AjunGame.Input.rumble) AjunGame.Input.rumble(0.5, 0.35, 160);
        if (callbacks.onToast) callbacks.onToast(hasPad ? '게임패드로 진동을 보냈어요!' : '연결된 게임패드가 없어요.');
      });
      var chkFps = el('chk-show-fps');
      if (chkFps) chkFps.addEventListener('change', function () {
        if (AjunGame.Comfort) AjunGame.Comfort.setShowFps(chkFps.checked);
      });
      var btnFs = el('btn-fullscreen');
      if (btnFs) btnFs.addEventListener('click', function () {
        try {
          if (document.fullscreenElement) {
            if (document.exitFullscreen) document.exitFullscreen();
          } else if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
          }
        } catch (e) {}
        setTimeout(renderSettingsTab, 120);
      });
    } else if (currentSettingsTab === 'keys') {
      var cfg = AjunGame.Input.getConfig();
      var presets = AjunGame.Input.PRESETS;
      var presetHtml = ['hk_arrows', 'wasd_jkl'].map(function (pid) {
        var p = presets[pid];
        var sel = cfg.preset === pid;
        return '<button class="preset-card ' + (sel ? 'is-selected' : '') + '" type="button" data-key-preset="' + pid + '">' +
          '<strong>' + p.name + (sel ? ' (선택됨)' : '') + '</strong>' +
          '<small>' + p.desc + '</small>' +
          '<p>' + p.summary + '</p>' +
        '</button>';
      }).join('');

      var rowsHtml = AjunGame.Input.REBINDABLE_ACTIONS.map(function (action) {
        var listening = listeningAction === action;
        var lbl = listening ? '키를 누르세요…' : (AjunGame.Input.getBindingLabel(action, 2) || '미지정');
        return '<div class="keybind-row">' +
          '<span>' + (ACTION_LABELS[action] || action) + '</span>' +
          '<button class="key-cap-btn ' + (listening ? 'is-listening' : '') + '" type="button" data-rebind="' + action + '">' + lbl + '</button>' +
        '</div>';
      }).join('');

      var curTouchLayout = (callbacks.getTouchLayout && callbacks.getTouchLayout()) || 'standard';
      var touchLayoutHtml =
        '<div class="ledger-bar" style="margin-top:14px">' +
          '<span>' + ico('gamepad', 'ico-sm') + ' 터치 조작 배치 (아이패드 · 모바일)</span>' +
          '<span class="sec-note">상단 전환 버튼에서도 언제든 바꿀 수 있어요.</span>' +
        '</div>' +
        '<div class="preset-grid">' +
          '<button class="preset-card ' + (curTouchLayout === 'standard' ? 'is-selected' : '') + '" type="button" data-touch-layout="standard">' +
            '<strong>표준 모바일 배치 (기본)' + (curTouchLayout === 'standard' ? ' (선택됨)' : '') + '</strong>' +
            '<small>왼쪽 방향키 · 오른쪽 기술</small>' +
            '<p>왼손 이동, 오른손 엄지 공격·점프·회피·필살기</p>' +
          '</button>' +
          '<button class="preset-card ' + (curTouchLayout === 'left_action' ? 'is-selected' : '') + '" type="button" data-touch-layout="left_action">' +
            '<strong>아준이 스케치 배치 (왼손)' + (curTouchLayout === 'left_action' ? ' (선택됨)' : '') + '</strong>' +
            '<small>왼쪽 기술 · 오른쪽 방향키</small>' +
            '<p>왼손 기술 버튼(공격·점프·회피), 오른손 이동</p>' +
          '</button>' +
        '</div>';

      content.innerHTML =
        '<div class="ledger-bar">' +
          '<span>' + ico('keyboard', 'ico-sm') + ' PC 명작 플랫포머 표준 키 배치 · 한글/영문 키보드 자동 호환</span>' +
          '<button class="ledger-btn btn-stone" type="button" id="btn-reset-keys">기본값(방향키+ZXC) 복원</button>' +
        '</div>' +
        '<div class="preset-grid">' + presetHtml + '</div>' +
        touchLayoutHtml +
        '<div class="toggle-strip">' +
          '<label class="toggle-label">' +
            '<input id="chk-up-jump" type="checkbox" ' + (cfg.upAsJump ? 'checked' : '') + '>' +
            '<span>↑ / W 키로 점프 겸용</span>' +
          '</label>' +
          '<span class="sec-note">끄면(추천) ↑ / W로 위쪽 베기와 거점·문 열기를 실수 없이 할 수 있어요.</span>' +
        '</div>' +
        '<div class="keybind-grid">' + rowsHtml + '</div>';

      content.querySelectorAll('[data-touch-layout]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-touch-layout');
          if (callbacks.setTouchLayout) callbacks.setTouchLayout(mode);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderSettingsTab();
        });
      });

      content.querySelectorAll('[data-key-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          listeningAction = null;
          AjunGame.Input.cancelRebind();
          var pid = btn.getAttribute('data-key-preset');
          AjunGame.Input.applyPreset(pid);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          if (callbacks.onToast) callbacks.onToast(presets[pid].name + ' 배치를 적용했어요!');
          renderSettingsTab();
        });
      });
      var chk = el('chk-up-jump');
      if (chk) chk.addEventListener('change', function () {
        AjunGame.Input.setUpAsJump(chk.checked);
        renderSettingsTab();
      });
      var resetKeys = el('btn-reset-keys');
      if (resetKeys) resetKeys.addEventListener('click', function () {
        listeningAction = null;
        AjunGame.Input.cancelRebind();
        AjunGame.Input.setUpAsJump(false);
        AjunGame.Input.applyPreset('hk_arrows');
        if (callbacks.onToast) callbacks.onToast('기본 키 배치(방향키 + Z/X/C)로 복원했어요.');
        renderSettingsTab();
      });
      content.querySelectorAll('[data-rebind]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var action = btn.getAttribute('data-rebind');
          listeningAction = action;
          renderSettingsTab();
          AjunGame.Input.startRebind(action, function (newCode, cancelled) {
            listeningAction = null;
            if (!cancelled && newCode && callbacks.onToast) {
              callbacks.onToast(ACTION_LABELS[action] + ' → [' + AjunGame.Input.getCodeLabel(newCode) + '] 변경 완료!');
            }
            renderSettingsTab();
          });
        });
      });
    }
  }

  function openSettings(tab) {
    currentSettingsTab = tab || 'saves';
    pendingResetSlotId = null;
    listeningAction = null;
    renderSettingsTab();
    openModal('modal-settings');
  }

  // ==================== 7. 일시정지 모달 ====================
  function openPause(summary) {
    var sumEl = el('pause-summary');
    var campBtn = el('btn-pause-camp');
    var info = summary || {};
    if (sumEl) {
      sumEl.innerHTML =
        '<div class="pause-stat is-full"><span>현재 구역</span><b>' + escapeAttr(info.locationText || '베이스캠프') + '</b></div>' +
        '<div class="pause-stat"><span>선택 이데아</span><b>' + escapeAttr(info.charName || '키니') + '</b></div>' +
        '<div class="pause-stat"><span>경과 시간</span><b>' + escapeAttr(info.timeText || '0초') + '</b></div>' +
        '<div class="pause-stat"><span>처치한 몬스터</span><b>' + (info.kills || 0) + '마리</b></div>' +
        '<div class="pause-stat"><span>새긴 축복</span><b>' + (info.boonCount || 0) + '개</b></div>';
    }
    if (campBtn) {
      campBtn.style.display = info.inBasecamp ? 'none' : '';
    }
    if (AjunGame.Sound && AjunGame.Sound.pauseOpen) AjunGame.Sound.pauseOpen();
    openModal('modal-pause', true);
  }

  // ==================== 8. 모험 도감 · 업적 4탭 ====================
  function renderCodexTab() {
    var body = el('codex-tab-body');
    if (!body) return;
    var save = AjunGame.Save;
    var persist = save.getPersist();

    document.querySelectorAll('#modal-codex [data-codex-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-codex-tab') === currentCodexTab);
    });

    if (currentCodexTab === 'achievements') {
      var list = AjunGame.DATA.ACHIEVEMENTS || [];
      var prog = save.getAchievementProgress ? save.getAchievementProgress() : { done: 0, total: list.length };
      var pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
      var cards = list.map(function (a) {
        var unlocked = save.isAchievementUnlocked ? save.isAchievementUnlocked(a.id) : false;
        var rewardHtml = a.rewardStars > 0
          ? (ico('star', 'ico-xs') + ' 별조각 +' + a.rewardStars)
          : (ico('gem', 'ico-xs') + ' 영구 머니 +' + a.rewardGold);
        return '<div class="ach-card' + (unlocked ? ' is-unlocked' : '') + '">' +
          '<div class="ach-ico-box">' + ico(a.icon || 'trophy', 'ico-md') + '</div>' +
          '<div class="ach-meta">' +
            '<div class="ach-head"><strong>' + a.name + '</strong><span class="ach-cat">' + a.category + '</span></div>' +
            '<p class="ach-desc">' + a.desc + '</p>' +
            '<div class="ach-foot">' +
              '<span class="ach-reward">' + rewardHtml + '</span>' +
              '<span class="ach-status">' + (unlocked ? '달성 완료' : '미달성') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
      body.innerHTML =
        '<div class="codex-progress-bar">' +
          '<span>' + ico('trophy', 'ico-sm') + ' 스팀형 업적 진행률 · <b>' + prog.done + ' / ' + prog.total + '</b> (' + pct + '%)</span>' +
          '<div class="codex-meter"><div class="codex-meter-fill" style="width:' + pct + '%"></div></div>' +
        '</div>' +
        '<div class="ach-grid">' + cards + '</div>';
    } else if (currentCodexTab === 'monsters') {
      var monsters = AjunGame.DATA.MONSTERS || [];
      var items = AjunGame.DATA.ITEMS || [];
      var bestiary = persist.bestiary || {};
      var seenCnt = monsters.filter(function (m) { return bestiary[m.id] && bestiary[m.id].seen; }).length;
      var mPct = monsters.length > 0 ? Math.round((seenCnt / monsters.length) * 100) : 0;
      var mCards = monsters.map(function (m) {
        var entry = bestiary[m.id];
        var seen = Boolean(entry && entry.seen);
        var src = AjunGame.Assets.resolveSrc(AjunGame.Assets.getMonsterPath(m));
        var isNight = m.timeOfDay === 'night';
        var timeTag = '<span class="codex-tag ' + (isNight ? 'is-night' : 'is-day') + '">' + (isNight ? '밤 출현' : '낮 출현') + '</span>';
        var dropsText = (m.drops || []).map(function (d) {
          var info = items.find(function (it) { return it.id === d.itemId; });
          return info ? info.name : d.itemId;
        }).join(', ');
        return '<div class="codex-card' + (seen ? '' : ' is-unseen') + '">' +
          '<div class="codex-portrait"><img src="' + src + '" alt="' + (seen ? m.name : '미발견 몬스터') + '"></div>' +
          '<div class="codex-info">' +
            '<div class="codex-title-row"><strong>' + (seen ? m.name : '???') + '</strong>' + timeTag + '</div>' +
            (seen
              ? ('<div class="codex-sub">체력 ' + m.hp + ' · 공격 ' + m.damage + ' · 누적 처치 ' + (entry.kills || 0) + '회</div>' +
                 '<p class="codex-tip">드랍 재료: ' + (dropsText || '없음') + '</p>')
              : '<p class="codex-tip">원소의 계곡 들판에서 처음 만나면 도감에 기록돼요.</p>') +
          '</div>' +
        '</div>';
      }).join('');
      body.innerHTML =
        '<div class="codex-progress-bar">' +
          '<span>' + ico('compass', 'ico-sm') + ' 발견한 동물 · 몬스터 · <b>' + seenCnt + ' / ' + monsters.length + '</b> (' + mPct + '%)</span>' +
          '<div class="codex-meter"><div class="codex-meter-fill" style="width:' + mPct + '%"></div></div>' +
        '</div>' +
        '<div class="codex-grid">' + mCards + '</div>';
    } else if (currentCodexTab === 'bosses') {
      var bosses = AjunGame.DATA.BOSSES || [];
      var defeatedList = persist.defeatedBosses || [];
      var defCnt = bosses.filter(function (b) { return defeatedList.indexOf(b.id) >= 0; }).length;
      var bPct = bosses.length > 0 ? Math.round((defCnt / bosses.length) * 100) : 0;
      var bCards = bosses.map(function (b) {
        var cleared = defeatedList.indexOf(b.id) >= 0;
        var src = AjunGame.Assets.resolveSrc(AjunGame.Assets.getBossPath(b));
        return '<div class="codex-card">' +
          '<div class="codex-portrait">' +
            '<span class="codex-elem-badge">' + b.atomicNumber + ' ' + b.symbol + '</span>' +
            '<img src="' + src + '" alt="' + b.bossName + '">' +
          '</div>' +
          '<div class="codex-info">' +
            '<div class="codex-title-row"><strong>' + b.bossName + '</strong><span class="codex-tag ' + (cleared ? 'is-clear' : 'is-lock') + '">' + (cleared ? '격파 완료' : '도전 대기') + '</span></div>' +
            '<div class="codex-sub">' + b.elementName + ' · ' + b.category + '</div>' +
            '<p class="codex-tip">' + b.scienceTip + '</p>' +
          '</div>' +
        '</div>';
      }).join('');
      var bridges = (AjunGame.Compounds && AjunGame.Compounds.getAct1Bridges) ? AjunGame.Compounds.getAct1Bridges() : [];
      var previews = (AjunGame.Compounds && AjunGame.Compounds.getPreviewRecipes) ? AjunGame.Compounds.getPreviewRecipes() : [];
      var discBridges = persist.discoveredBridges || [];
      var foundBridgeCnt = bridges.filter(function (c) { return discBridges.indexOf(c.id) >= 0; }).length;
      var bridgeCards = bridges.map(function (c) {
        var found = discBridges.indexOf(c.id) >= 0;
        return '<div class="secret-card ' + (found ? 'is-found' : 'is-mystery') + '">' +
          '<div class="secret-card-head">' +
            '<strong>' + (found ? (c.formula + ' · ' + c.name) : '???') + '</strong>' +
            '<span class="codex-tag ' + (found ? 'is-clear' : 'is-lock') + '">' + (found ? '발견!' : '비밀') + '</span>' +
          '</div>' +
          (found
            ? ('<div class="secret-formula">' + c.buffDesc + '</div><p class="secret-effect">' + c.scienceTip + '</p>')
            : ('<p class="secret-riddle">힌트: ' + c.riddle + '</p>')) +
        '</div>';
      }).join('');
      var previewCards = previews.map(function (c) {
        return '<div class="secret-card is-mystery">' +
          '<div class="secret-card-head">' +
            '<strong>' + c.formula + ' · ' + c.name + '</strong>' +
            '<span class="codex-tag is-lock">Act ' + c.act + ' 예정</span>' +
          '</div>' +
          '<p class="secret-riddle">' + c.riddle + ' · ' + c.buffDesc + '</p>' +
        '</div>';
      }).join('');
      body.innerHTML =
        '<div class="codex-progress-bar">' +
          '<span>' + ico('flame', 'ico-sm') + ' 격파한 주기율표 원소 보스 · <b>' + defCnt + ' / ' + bosses.length + '</b> (' + bPct + '%)</span>' +
          '<div class="codex-meter"><div class="codex-meter-fill" style="width:' + bPct + '%"></div></div>' +
        '</div>' +
        '<div class="codex-grid">' + bCards + '</div>' +
        '<div class="secret-section-title"><span>화학 다리 비밀 도감 (최초 발견 +30 영구 머니)</span><small>' + foundBridgeCnt + ' / ' + bridges.length + '</small></div>' +
        '<div class="secret-grid">' + bridgeCards + '</div>' +
        '<div class="secret-section-title"><span>확장 예정 화합물 미리보기 (Act 2 · Act 3)</span><small>' + previews.length + '종</small></div>' +
        '<div class="secret-grid">' + previewCards + '</div>';
    } else if (currentCodexTab === 'scientists') {
      var scientists = AjunGame.DATA.SCIENTISTS || [];
      var boons = AjunGame.DATA.BOONS || [];
      var duos = AjunGame.DATA.DUO_BOONS || [];
      var reactions = AjunGame.DATA.REACTIONS || [];
      var slotMetaMap = AjunGame.DATA.BOON_SLOTS || {};
      var seenScis = persist.seenScientists || [];
      var discSummary = (AjunGame.Save && AjunGame.Save.getDiscoverySummary) ? AjunGame.Save.getDiscoverySummary() : {
        reactions: { found: (persist.discoveredReactions || []).length, total: reactions.length },
        boons: { found: (persist.discoveredBoons || []).length, total: boons.length },
        duos: { found: (persist.discoveredDuos || []).length, total: duos.length }
      };
      var isDisc = function (k, id) {
        return AjunGame.Save && AjunGame.Save.isDiscovered ? AjunGame.Save.isDiscovered(k, id) : false;
      };
      var rxBonusGold = (window.GAME_CONFIG && window.GAME_CONFIG.ROGUELITE && window.GAME_CONFIG.ROGUELITE.discoveryBonusGold) || 30;

      // 1) 6대 물리×원소 대반응 노트
      var rxCards = reactions.map(function (rx) {
        var found = isDisc('reaction', rx.id);
        return '<div class="secret-card ' + (found ? 'is-found' : 'is-mystery') + '">' +
          '<div class="secret-card-head">' +
            '<strong>' + (found ? rx.name : '???') + '</strong>' +
            '<span class="codex-tag ' + (found ? 'is-clear' : 'is-lock') + '">' + (found ? '발견!' : '미발견') + '</span>' +
          '</div>' +
          (found
            ? ('<div class="secret-formula">' + rx.formula + '</div><p class="secret-effect">' + rx.effectText + '</p>')
            : ('<p class="secret-riddle">힌트: ' + rx.riddle + '</p>')) +
        '</div>';
      }).join('');

      // 2) 21종 과학자 합체 비밀 도감
      var sciMap = {};
      scientists.forEach(function (s) { sciMap[s.id] = s; });
      var duoCards = duos.map(function (d) {
        var found = isDisc('duo', d.id);
        var pairLabel = (d.requires || []).map(function (sid) { return (sciMap[sid] && sciMap[sid].name) || sid; }).join(' × ');
        return '<div class="secret-card ' + (found ? 'is-found' : 'is-mystery') + '">' +
          '<div class="secret-card-head">' +
            '<strong>' + (found ? d.name : '???') + '</strong>' +
            '<span class="codex-tag ' + (found ? 'is-clear' : 'is-lock') + '">' + (found ? '합체!' : '비밀') + '</span>' +
          '</div>' +
          '<div class="secret-formula">' + pairLabel + '</div>' +
          (found
            ? ('<p class="secret-effect">' + d.description + '</p>')
            : ('<p class="secret-riddle">힌트: ' + (d.riddle || '두 과학자의 축복을 함께 모아 보자!') + '</p>')) +
        '</div>';
      }).join('');

      // 3) 7인 과학자 축복 35종 (5슬롯 칩)
      var sCards = scientists.map(function (s) {
        var met = seenScis.indexOf(s.id) >= 0;
        var src = AjunGame.Assets.getScientistPortraitSrc(s.id);
        var myBoons = boons.filter(function (b) { return b.scientistId === s.id; });
        var myFound = myBoons.filter(function (b) { return isDisc('boon', b.id); }).length;
        var chipsHtml = myBoons.map(function (b) {
          var found = isDisc('boon', b.id);
          var sl = (slotMetaMap[b.slot] && slotMetaMap[b.slot].label) || b.slot || '축복';
          return '<div class="sci-slot-chip ' + (found ? '' : 'is-mystery') + '" title="' + (found ? b.description : (b.riddle || '모험에서 발견해 보세요!')) + '">' +
            '<div>' + sl + '</div>' +
            '<div>' + (found ? b.name : '???') + '</div>' +
          '</div>';
        }).join('');
        return '<div class="codex-card" style="grid-column:span 1">' +
          '<div class="codex-portrait is-round" style="border-color:' + s.color + '"><img src="' + src + '" alt="' + s.name + '"></div>' +
          '<div class="codex-info">' +
            '<div class="codex-title-row"><strong>' + s.name + '</strong><span class="codex-tag ' + (met ? 'is-clear' : 'is-lock') + '">' + myFound + '/' + myBoons.length + ' 발견</span></div>' +
            '<div class="codex-sub">' + s.era + ' · ' + s.discovery + ' · 공명: ' + (s.relatedIdeas || []).join(', ') + '</div>' +
            '<div class="sci-slot-row">' + chipsHtml + '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      body.innerHTML =
        '<div class="discovery-summary-bar">' +
          '<span>' + ico('sparkles', 'ico-sm') + ' 비밀 발견 도감 · 최초 발견마다 영구 머니 <b>+' + rxBonusGold + '</b>!</span>' +
          '<span>대반응 <b>' + discSummary.reactions.found + '/' + discSummary.reactions.total + '</b> · 축복 <b>' + discSummary.boons.found + '/' + discSummary.boons.total + '</b> · 합체 <b>' + discSummary.duos.found + '/' + discSummary.duos.total + '</b></span>' +
        '</div>' +
        '<div class="secret-section-title"><span>6대 물리×원소 대반응 노트</span><small>' + discSummary.reactions.found + ' / ' + discSummary.reactions.total + '</small></div>' +
        '<div class="secret-grid">' + rxCards + '</div>' +
        '<div class="secret-section-title"><span>21종 과학자 합체 비밀 도감</span><small>' + discSummary.duos.found + ' / ' + discSummary.duos.total + '</small></div>' +
        '<div class="secret-grid">' + duoCards + '</div>' +
        '<div class="secret-section-title"><span>7인 과학자 축복 35종</span><small>' + discSummary.boons.found + ' / ' + discSummary.boons.total + '</small></div>' +
        '<div class="codex-grid">' + sCards + '</div>';
    }
  }

  function openCodex(tab) {
    currentCodexTab = tab || 'achievements';
    renderCodexTab();
    openModal('modal-codex');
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
    document.querySelectorAll('#modal-settings [data-settings-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        listeningAction = null;
        pendingResetSlotId = null;
        if (AjunGame.Input && AjunGame.Input.cancelRebind) AjunGame.Input.cancelRebind();
        currentSettingsTab = btn.getAttribute('data-settings-tab');
        if (AjunGame.Sound) AjunGame.Sound.ui();
        renderSettingsTab();
      });
    });
    document.querySelectorAll('#modal-codex [data-codex-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentCodexTab = btn.getAttribute('data-codex-tab');
        if (AjunGame.Sound) AjunGame.Sound.ui();
        renderCodexTab();
      });
    });
    var btnPauseResume = el('btn-pause-resume');
    if (btnPauseResume) btnPauseResume.addEventListener('click', function () {
      if (AjunGame.Sound && AjunGame.Sound.pauseClose) AjunGame.Sound.pauseClose();
      closeAll();
    });
    var btnPauseCodex = el('btn-pause-codex');
    if (btnPauseCodex) btnPauseCodex.addEventListener('click', function () {
      openCodex('achievements');
    });
    var btnPauseSettings = el('btn-pause-settings');
    if (btnPauseSettings) btnPauseSettings.addEventListener('click', function () {
      openSettings('audio');
    });
    var btnPauseCamp = el('btn-pause-camp');
    if (btnPauseCamp) btnPauseCamp.addEventListener('click', function () {
      closeAll();
      if (callbacks.onReturnToBasecamp) callbacks.onReturnToBasecamp();
    });
    var btnPauseTitle = el('btn-pause-title');
    if (btnPauseTitle) btnPauseTitle.addEventListener('click', function () {
      closeAll();
      if (callbacks.onReturnToTitle) callbacks.onReturnToTitle();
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
    if (AjunGame.BoardModal && AjunGame.BoardModal.isOpen && AjunGame.BoardModal.isOpen()) {
      AjunGame.BoardModal.handleHotkeys(input);
      return;
    }
    if (!activeModalId) return;
    if (AjunGame.Input && AjunGame.Input.isRebinding && AjunGame.Input.isRebinding()) return;
    if (activeModalId === 'modal-pause' && (input.cancel.pressed || (input.pause && input.pause.pressed))) {
      if (AjunGame.Sound && AjunGame.Sound.pauseClose) AjunGame.Sound.pauseClose();
      closeAll();
      return;
    }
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
    isOpen: function () {
      return activeModalId !== null || Boolean(AjunGame.BoardModal && AjunGame.BoardModal.isOpen && AjunGame.BoardModal.isOpen());
    },
    getActiveId: function () { return activeModalId; },
    closeAll: closeAll,
    openInventory: openInventory,
    openCamp: openCamp,
    openSettings: openSettings,
    openPause: openPause,
    openCodex: openCodex,
    openBoonChooser: openBoonChooser,
    openReport: openReport,
    openStageClear: openStageClear,
    handleHotkeys: handleHotkeys
  };
})();
