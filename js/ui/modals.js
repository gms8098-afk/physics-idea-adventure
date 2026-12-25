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
    ['modal-inventory', 'modal-camp', 'modal-boon', 'modal-report', 'modal-stage-clear', 'modal-settings'].forEach(function (id) {
      var m = el(id);
      if (m) m.classList.remove('is-open');
    });
    activeModalId = null;
    pendingResetSlotId = null;
    listeningAction = null;
    if (AjunGame.Input && AjunGame.Input.cancelRebind) AjunGame.Input.cancelRebind();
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
          '<div class="hub-card-head"><span class="hub-emblem">' + wIconHtml + '</span><div><strong>' + w.name + '</strong><small>공격 +' + w.damageBonus + ' · 사거리 +' + w.rangeBonus + '</small></div></div>' +
          (w.perkLabel ? '<div class="weapon-perk-tag">' + w.perkLabel + '</div>' : '') +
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

  function pickThreeDistinctBoons(forceDuo) {
    var run = AjunGame.Save.getRun();
    var ownedIds = {};
    run.activeBoons.forEach(function (b) { ownedIds[b.id] = true; });
    var available = (AjunGame.DATA.BOONS || []).filter(function (b) { return !ownedIds[b.id]; });
    if (available.length < 3) available = (AjunGame.DATA.BOONS || []).slice();

    var rarities = AjunGame.DATA.BOON_RARITIES || {};
    var isElite = run.chamberRewardType === 'elite';
    var isNight = Boolean(run.nightChallenge);
    var picks = [];

    var duos = findEligibleDuos();
    if (duos.length > 0 && (forceDuo || Math.random() < 0.65)) {
      picks.push(Object.assign({}, duos[0], { rarity: 'duo', rarityMult: 1.0, rarityLabel: '전설 합체' }));
    }

    var bySci = {};
    available.forEach(function (b) {
      if (!bySci[b.scientistId]) bySci[b.scientistId] = [];
      bySci[b.scientistId].push(b);
    });
    var sciIds = Object.keys(bySci).sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < sciIds.length && picks.length < 3; i++) {
      var list = bySci[sciIds[i]];
      var raw = list[Math.floor(Math.random() * list.length)];
      var rKey = rollBoonRarity(isElite, isNight);
      var rMeta = rarities[rKey] || { label: '일반', mult: 1.0 };
      picks.push(Object.assign({}, raw, {
        rarity: rKey,
        rarityMult: rMeta.mult || 1.0,
        rarityLabel: rMeta.label || '일반'
      }));
    }
    return picks;
  }

  function renderBoonChoices(forceDuo) {
    currentBoonChoices = pickThreeDistinctBoons(Boolean(forceDuo));
    var container = el('boon-cards');
    if (!container) return;
    var rarities = AjunGame.DATA.BOON_RARITIES || {};
    var numerals = ['I', 'II', 'III'];
    container.innerHTML = currentBoonChoices.map(function (b, idx) {
      var sci = (AjunGame.DATA.SCIENTISTS || []).find(function (s) { return s.id === b.scientistId; }) || {};
      var pSrc = AjunGame.Assets.getScientistPortraitSrc(b.scientistId);
      var rKey = b.isDuo ? 'duo' : (b.rarity || 'common');
      var rMeta = rarities[rKey] || { label: b.rarityLabel || '일반', badgeColor: '#495057', badgeBg: '#f1f3f5' };
      var powerNote = (b.rarityMult && b.rarityMult > 1) ? (' · 효과 ' + Math.round(b.rarityMult * 100) + '%') : '';
      return '<button class="boon-scroll is-' + rKey + (b.isDuo ? ' is-duo' : '') + '" type="button" data-boon-idx="' + idx + '" style="--boon-accent:' + b.color + '">' +
        '<div class="scroll-crest">' +
          '<span class="scroll-roman">' + numerals[idx] + '</span>' +
          '<div class="scroll-portrait-ring"><img src="' + pSrc + '" alt="' + b.scientist + '"></div>' +
          '<span class="boon-rarity-pill is-' + rKey + '" style="background:' + rMeta.badgeBg + ';color:' + rMeta.badgeColor + '">' + rMeta.label + powerNote + '</span>' +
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
  function openStageClear(bossData, hasNext) {
    var body = el('clear-body');
    if (!body) return;
    var run = AjunGame.Save.getRun();
    var persist = AjunGame.Save.getPersist();
    var rewMult = (AjunGame.Save.getRewardMult && AjunGame.Save.getRewardMult()) || 1;
    var bossSrc = AjunGame.Assets.resolveSrc(AjunGame.Assets.getBossPath(bossData));
    var grandBanner = !hasNext
      ? ('<div class="grand-clear-banner">' +
          '<strong>주기율표 1~10번 완전 정복! (' + Math.max(1, persist.clearCount || 1) + '회차 완주!)</strong>' +
          '<span>해금한 캐릭터와 영구 강화를 그대로 유지한 채 1번 수소부터 다시 모험할 수 있어요.</span>' +
        '</div>')
      : '';
    body.innerHTML =
      grandBanner +
      '<div class="clear-boss-wrap">' +
        '<img class="clear-boss-portrait" src="' + bossSrc + '" alt="' + bossData.bossName + '">' +
        '<div class="clear-badge">' + bossData.atomicNumber + ' · ' + bossData.symbol + '</div>' +
      '</div>' +
      '<h3>' + bossData.bossName + ' 격파</h3>' +
      '<p class="sci-tip">과학 상식: ' + bossData.scienceTip + '</p>' +
      '<div class="clear-rewards">보상 · 별조각 +' + Math.round(bossData.rewards.starShards * rewMult) + ' / 영구 머니 +' + Math.round(bossData.rewards.permGold * rewMult) + '</div>' +
      '<div class="clear-rewards" style="margin-top:6px;background:#fff9db">최고 콤보 ' + (run.maxCombo || 0) + '연타 · 패리 반사 ' + (run.parryCount || 0) + '회 · 완벽 회피 ' + (run.perfectDodgeCount || 0) + '회</div>';
    var nextBtn = el('btn-clear-next');
    if (nextBtn) {
      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = hasNext ? '다음 원소 스테이지 출발' : '1번 수소부터 다시 처음부터 도전!';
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

      content.innerHTML =
        '<div class="ledger-bar">' +
          '<span>' + ico('keyboard', 'ico-sm') + ' PC 명작 플랫포머 표준 키 배치 · 한글/영문 키보드 자동 호환</span>' +
          '<button class="ledger-btn btn-stone" type="button" id="btn-reset-keys">기본값(방향키+ZXC) 복원</button>' +
        '</div>' +
        '<div class="preset-grid">' + presetHtml + '</div>' +
        '<div class="toggle-strip">' +
          '<label class="toggle-label">' +
            '<input id="chk-up-jump" type="checkbox" ' + (cfg.upAsJump ? 'checked' : '') + '>' +
            '<span>↑ / W 키로 점프 겸용</span>' +
          '</label>' +
          '<span class="sec-note">끄면(추천) ↑ / W로 위쪽 베기와 거점·문 열기를 실수 없이 할 수 있어요.</span>' +
        '</div>' +
        '<div class="keybind-grid">' + rowsHtml + '</div>';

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
    if (AjunGame.Input && AjunGame.Input.isRebinding && AjunGame.Input.isRebinding()) return;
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
    openSettings: openSettings,
    openBoonChooser: openBoonChooser,
    openReport: openReport,
    openStageClear: openStageClear,
    handleHotkeys: handleHotkeys
  };
})();
