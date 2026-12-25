/**
 * 18족 주기율표 보드게임 월드맵 & 초등 원소 퀴즈 모달 (AjunGame.BoardModal)
 * - 1~10번 원소 거점 + 특수 노드 4종(실험실 2 · 합성대 1 · 밤 별빛 이상현상 1)
 * - 11~20번 + Ti(22)·Fe(26)·Cu(29)·Zn(30) 총 24원소 로드맵 예고 타일 + 31~118 안개 대륙 랜드마크 5핀
 * - 5대 화학 다리 SVG 오버레이 (미발견은 ??? 수수께끼, 발견 시 공식 + 버프 발광!)
 * - 터치 & 매직키보드(방향키 이동 · Enter 출발 · 1/2/3 퀴즈 · ESC 닫기) 완벽 지원
 */
window.AjunGame = window.AjunGame || {};

AjunGame.BoardModal = (function () {
  var callbacks = {};
  var activeKind = null; // 'board' | 'quiz' | null
  var previewRun = null;
  var selectedNodeId = 'node_e1';
  var selectedPreviewZ = 0; // Act 2/3/4 preview or landmark click
  var currentQuiz = null;
  var quizAnswered = false;
  var quizResult = null;
  var quizOpts = {};
  var resizeBound = false;

  function el(id) { return document.getElementById(id); }

  function ico(name, cls) {
    return AjunGame.Icons ? AjunGame.Icons.svg(name, cls || 'ico-xs') : '';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isNightNow() {
    return Boolean(AjunGame.TimeOfDay && AjunGame.TimeOfDay.isNight && AjunGame.TimeOfDay.isNight());
  }

  function getActiveOrPreviewBoardRun() {
    var run = AjunGame.Save.getRun();
    if (run && run.boardMode && run.boardRun && !run.boardRun.finished) {
      return { boardRun: run.boardRun, isCommitted: true };
    }
    if (!previewRun || previewRun.finished) {
      previewRun = AjunGame.BoardMap.createRun(4, AjunGame.Save.getPersist());
    }
    return { boardRun: previewRun, isCommitted: false };
  }

  function ensureBoardRunCommitted() {
    var run = AjunGame.Save.getRun();
    if (run && run.boardMode && run.boardRun && !run.boardRun.finished) {
      return run.boardRun;
    }
    var target = (previewRun && previewRun.targetElements) ? previewRun.targetElements : 4;
    var started = AjunGame.Save.startBoardRun(target, isNightNow());
    previewRun = null;
    return started;
  }

  function drawBridgeOverlay() {
    var stage = el('board-grid-stage');
    var svg = el('board-bridge-svg');
    var pillSvg = el('board-bridge-pills-svg');
    if (!stage || !svg || !AjunGame.Compounds) return;

    var sRect = stage.getBoundingClientRect();
    if (sRect.width < 10 || sRect.height < 10) return;

    var vb = '0 0 ' + Math.round(sRect.width) + ' ' + Math.round(sRect.height);
    svg.setAttribute('viewBox', vb);
    if (pillSvg) pillSvg.setAttribute('viewBox', vb);
    var persist = AjunGame.Save.getPersist();
    var run = AjunGame.Save.getRun();
    var activeCompounds = (run && Array.isArray(run.activeCompounds)) ? run.activeCompounds : [];
    var discBridges = (persist && Array.isArray(persist.discoveredBridges)) ? persist.discoveredBridges : [];

    var centerOf = function (z) {
      var tile = stage.querySelector('[data-elem-z="' + z + '"]');
      if (!tile) return null;
      var r = tile.getBoundingClientRect();
      return { x: r.left - sRect.left + r.width / 2, y: r.top - sRect.top + r.height / 2 };
    };

    var parts = [];
    var pillParts = [];

    // 세로 1족 엘리베이터 (1 H ↔ 3 Li)
    var pH = centerOf(1);
    var pLi = centerOf(3);
    if (pH && pLi) {
      parts.push('<line x1="' + pH.x + '" y1="' + pH.y + '" x2="' + pLi.x + '" y2="' + pLi.y + '" stroke="#b89452" stroke-width="3" stroke-dasharray="6 4" opacity="0.72" />');
    }

    // 5대 화학 다리 곡선 연결선 (타일 아래) + 공식/수수께끼 배지 (타일 위 z-index: 5)
    AjunGame.Compounds.getAct1Bridges().forEach(function (br) {
      var pA = centerOf(br.req[0]);
      var pB = centerOf(br.req[1]);
      if (!pA || !pB) return;

      var discovered = discBridges.indexOf(br.id) >= 0;
      var activeNow = activeCompounds.indexOf(br.id) >= 0;
      var mx = (pA.x + pB.x) / 2;
      var my = (pA.y + pB.y) / 2;
      var curveOffsetY = 0;
      var curveOffsetX = 0;
      var pillT = 0.5;
      if (br.id === 'bridge_h2o') { curveOffsetY = 18; pillT = 0.36; }
      if (br.id === 'bridge_ch4') { curveOffsetY = 58; pillT = 0.5; }
      if (br.id === 'bridge_noble_warp') { curveOffsetX = 36; curveOffsetY = 0; pillT = 0.5; }
      if (br.id === 'bridge_lif') { curveOffsetY = 178; pillT = 0.5; }
      if (br.id === 'bridge_co2') { curveOffsetY = -68; pillT = 0.5; }

      var cx = mx + curveOffsetX;
      var cy = my + curveOffsetY;
      var u = 1 - pillT;
      var labelX = u * u * pA.x + 2 * u * pillT * cx + pillT * pillT * pB.x;
      var labelY = u * u * pA.y + 2 * u * pillT * cy + pillT * pillT * pB.y;
      var stroke = discovered ? br.color : '#8b7355';
      var dash = discovered ? (activeNow ? '' : '8 4') : '5 6';
      var sw = activeNow ? 4.5 : (discovered ? 3.2 : 2.1);
      var op = activeNow ? 0.96 : (discovered ? 0.85 : 0.48);
      var pillText = discovered ? br.formula : '?';
      var pillW = discovered ? Math.max(42, pillText.length * 8.5 + 14) : 22;

      parts.push(
        '<path d="M ' + pA.x.toFixed(1) + ' ' + pA.y.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + pB.x.toFixed(1) + ' ' + pB.y.toFixed(1) + '" ' +
        'fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" ' + (dash ? ('stroke-dasharray="' + dash + '" ') : '') + 'opacity="' + op + '" stroke-linecap="round" />'
      );
      pillParts.push(
        '<g transform="translate(' + labelX.toFixed(1) + ',' + labelY.toFixed(1) + ')">' +
          '<rect x="' + (-pillW / 2) + '" y="-10" width="' + pillW + '" height="20" rx="10" fill="' + (discovered ? '#fffaf0' : '#efe3c8') + '" stroke="' + stroke + '" stroke-width="' + (activeNow ? 2.4 : 1.6) + '" />' +
          '<text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="' + (discovered ? '#2d1f14' : '#6e583b') + '">' + escapeHtml(pillText) + '</text>' +
        '</g>'
      );
    });

    svg.innerHTML = parts.join('');
    if (pillSvg) pillSvg.innerHTML = pillParts.join('');
    else svg.innerHTML = parts.concat(pillParts).join('');
  }

  function renderInspector(boardRun, reachableEntries, isNight) {
    var insp = el('board-inspector');
    if (!insp) return;
    var persist = AjunGame.Save.getPersist();
    var discBridges = persist.discoveredBridges || [];

    // Act 2/3 확장 예고 또는 31~118 안개 랜드마크 미리보기
    if (selectedPreviewZ > 0) {
      var elem = AjunGame.Elements.getByZ(selectedPreviewZ);
      if (elem) {
        var tierBadge = elem.landmark
          ? '안개 대륙 랜드마크'
          : (elem.act === 2 ? 'Act 2 확장 예정 (11~20번)' : (elem.act === 3 ? 'Act 3 확장 예정 (금속 영웅)' : '미지의 안개 대륙'));
        insp.innerHTML =
          '<div class="bi-info">' +
            '<span class="bi-chip" style="background:' + elem.color + '">' + elem.z + ' ' + escapeHtml(elem.symbol) + '</span>' +
            '<div class="bi-copy">' +
              '<strong>' + elem.z + '번 ' + escapeHtml(elem.name) + ' · <em>' + tierBadge + '</em></strong>' +
              '<p>' + escapeHtml(elem.kidTip) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="bi-actions">' +
            '<span class="bi-lock-note">' + ico('lock', 'ico-xs') + ' 다음 업데이트에서 모험 가능!</span>' +
          '</div>';
        return;
      }
    }

    var node = AjunGame.BoardMap.getNodeById(selectedNodeId);
    if (!node) {
      insp.innerHTML = '<div class="bi-info"><div class="bi-copy"><strong>모험할 원소 칸을 눌러 보세요!</strong><p>반짝이는 테두리 칸으로 주인공 말을 옮길 수 있어요.</p></div></div>';
      return;
    }

    var reachEntry = reachableEntries.find(function (en) { return en.node.id === node.id; });
    var isCleared = node.kind === 'element_node' && (boardRun.clearedElementZs || []).indexOf(node.z) >= 0;
    var isVisited = node.kind !== 'element_node' && (boardRun.visitedNodeIds || []).indexOf(node.id) >= 0;

    var badgeText = node.kind === 'element_node' ? (node.z + ' ' + node.symbol) : '특수';
    var descHtml = '';

    if (node.kind === 'element_node') {
      var elInfo = AjunGame.Elements.getByZ(node.z);
      var bossData = (AjunGame.DATA.BOSSES || [])[node.stageIndex];
      descHtml = escapeHtml(bossData ? (bossData.bossName + ' · ' + bossData.scienceTip) : (elInfo ? elInfo.kidTip : ''));
      if (reachEntry && reachEntry.viaBridge) {
        var br = reachEntry.viaBridge;
        var found = discBridges.indexOf(br.id) >= 0;
        descHtml += ' <span class="bi-bridge-pill" style="border-color:' + br.color + '">' +
          (found ? ('다리 ' + escapeHtml(br.formula) + ' · ' + escapeHtml(br.buffDesc)) : ('비밀 다리? · ' + escapeHtml(br.riddle))) +
        '</span>';
      }
    } else if (node.kind === 'scientist_lab') {
      descHtml = '과학자 축복 3택을 받거나, 초등 눈높이 원소 퀴즈 보물상자를 열어 영구 머니와 보너스 축복을 노려 보세요!';
    } else if (node.kind === 'compound_forge') {
      descHtml = isNight
        ? '체력을 가득 회복하고 원소 반응기 8종을 제작할 수 있어요! (밤에는 정가)'
        : '체력을 가득 회복하고 원소 반응기를 제작할 수 있어요! (낮 방문 할인 -15%!)';
    } else if (node.kind === 'night_anomaly') {
      descHtml = isNight
        ? '밤에만 열리는 별빛 광맥! 별조각 +5개와 영구 머니 +50을 즉시 획득해요.'
        : '낮에는 잠들어 있어요. 상단 낮→밤 버튼이나 3분 뒤 밤이 오면 반짝이며 열려요!';
    }

    var actionsHtml = '';
    if (reachEntry) {
      if (node.kind === 'scientist_lab') {
        actionsHtml =
          '<button type="button" class="ledger-btn btn-slate bi-cta" data-board-action="lab_boon">' + ico('sparkles', 'ico-xs') + ' 과학자 축복 받기</button>' +
          '<button type="button" class="ledger-btn btn-brass bi-cta" data-board-action="lab_quiz">' + ico('scroll', 'ico-xs') + ' 원소 퀴즈 상자</button>';
      } else {
        var btnLabel = node.kind === 'element_node'
          ? (reachEntry.viaBridge ? '다리 건너 출발! (Enter)' : '이 원소로 출발! (Enter)')
          : (node.kind === 'compound_forge' ? '합성대 방문하기' : '별빛 광맥 캐기!');
        actionsHtml = '<button type="button" class="cta-ribbon btn-sm bi-cta" data-board-action="go">' + ico('compass', 'ico-xs') + ' ' + btnLabel + '</button>';
      }
    } else if (isCleared) {
      actionsHtml = '<span class="bi-done-note">' + ico('check', 'ico-xs') + ' 이번 원정에서 정복 완료!</span>';
    } else if (isVisited) {
      actionsHtml = '<span class="bi-done-note">' + ico('check', 'ico-xs') + ' 이번 원정에서 방문 완료!</span>';
    } else {
      actionsHtml = '<span class="bi-lock-note">' + ico('lock', 'ico-xs') + (node.nightOnly && !isNight ? ' 밤(2분)에만 열려요' : '이웃 칸에서 이동 가능') + '</span>';
    }

    insp.innerHTML =
      '<div class="bi-info">' +
        '<span class="bi-chip" style="background:' + (node.color || '#6e522f') + '">' + escapeHtml(badgeText) + '</span>' +
        '<div class="bi-copy">' +
          '<strong>' + escapeHtml(node.label) + (node.kind === 'element_node' ? ' · 2전투방 + 원소 보스' : '') + '</strong>' +
          '<p>' + descHtml + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="bi-actions">' + actionsHtml + '</div>';

    insp.querySelectorAll('[data-board-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-board-action');
        if (act === 'lab_boon') executeMove(selectedNodeId, 'lab_boon');
        else if (act === 'lab_quiz') executeMove(selectedNodeId, 'lab_quiz');
        else executeMove(selectedNodeId, 'default');
      });
    });
  }

  function renderBoard() {
    var modal = el('modal-board');
    if (!modal) return;
    var state = getActiveOrPreviewBoardRun();
    var boardRun = state.boardRun;
    var persist = AjunGame.Save.getPersist();
    var run = AjunGame.Save.getRun();
    var isNight = isNightNow();
    var reachableEntries = AjunGame.BoardMap.getReachableNodeEntries(boardRun, isNight, persist);
    var reachSet = {};
    reachableEntries.forEach(function (en) { reachSet[en.node.id] = en; });

    // 선택된 노드가 유효하지 않거나 이동 시작 직후라면 첫 도달 가능 칸 자동 포커스
    if (selectedPreviewZ === 0 && (!AjunGame.BoardMap.getNodeById(selectedNodeId) || (!reachSet[selectedNodeId] && reachableEntries.length > 0 && boardRun.stepsTaken === 0))) {
      selectedNodeId = reachableEntries.length ? reachableEntries[0].node.id : 'node_e1';
    }

    // 헤더 상태 갱신
    var progEl = el('board-progress-pill');
    if (progEl) {
      progEl.textContent = '정복 원소 ' + (boardRun.elementsCleared || 0) + ' / ' + (boardRun.targetElements || 4);
    }
    var timeEl = el('board-time-pill');
    if (timeEl) {
      timeEl.className = 'board-time-pill ' + (isNight ? 'is-night' : 'is-day');
      timeEl.innerHTML = isNight
        ? (ico('moon', 'ico-xs') + ' 밤 · 별빛 이상현상 개방!')
        : (ico('sun', 'ico-xs') + ' 낮 · 합성대 -15% 할인');
    }

    // 원정 길이 선택 버튼 (출발 전에만 변경 가능)
    var lenWrap = el('board-length-pills');
    if (lenWrap) {
      var lockedLen = boardRun.stepsTaken > 0;
      lenWrap.innerHTML = [3, 4, 5].map(function (n) {
        var lbl = n === 3 ? '3원소 빠른 탐험' : (n === 4 ? '4원소 추천' : '5원소 긴 탐험');
        return '<button type="button" class="board-len-btn' + (boardRun.targetElements === n ? ' is-active' : '') + '"' +
          ' data-target-len="' + n + '"' + (lockedLen ? ' disabled' : '') + '>' + lbl + '</button>';
      }).join('');
      lenWrap.querySelectorAll('[data-target-len]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cnt = parseInt(btn.getAttribute('data-target-len'), 10);
          AjunGame.BoardMap.setTargetElements(boardRun, cnt);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderBoard();
        });
      });
    }

    // 활성 화합물 버프 바
    var buffBar = el('board-buff-bar');
    if (buffBar) {
      var activeComps = (run && Array.isArray(run.activeCompounds)) ? run.activeCompounds : [];
      if (activeComps.length) {
        buffBar.innerHTML = '<span class="bb-title">' + ico('flask', 'ico-xs') + ' 활성 화합물</span>' +
          activeComps.map(function (cid) {
            var c = AjunGame.Compounds.getById(cid);
            return c ? ('<span class="bb-chip" style="border-color:' + c.color + '"><b>' + escapeHtml(c.formula) + '</b> ' + escapeHtml(c.name) + '</span>') : '';
          }).join('');
      } else {
        var foundCnt = (persist.discoveredBridges || []).length;
        var totalCnt = AjunGame.Compounds.getAct1Bridges().length;
        buffBar.innerHTML = '<span class="bb-title">' + ico('sparkles', 'ico-xs') + ' 화학 다리 도감 ' + foundCnt + '/' + totalCnt + '</span>' +
          '<span class="bb-hint">화학 다리를 건너면 숨겨진 화합물 버프가 즉시 켜지고 최초 발견 보너스 +30 영구 머니!</span>';
      }
    }

    // 18열 × 4행 보드 그리드 렌더링
    var grid = el('board-periodic-grid');
    if (grid) {
      var activeChar = AjunGame.Save.getSelectedCharacter ? AjunGame.Save.getSelectedCharacter() : null;
      var pawnHtml = activeChar
        ? '<span class="board-pawn" title="' + escapeHtml(activeChar.name) + '">' + AjunGame.Assets.getIconHtml(activeChar, activeChar.fallbackEmoji) + '</span>'
        : '';

      var cells = [];
      // 24개 로드맵 원소 (rows 1..4)
      AjunGame.Elements.getRoadmap24().forEach(function (elem) {
        var nodeId = 'node_e' + elem.z;
        var isAct1 = elem.act === 1;
        var isReach = isAct1 && Boolean(reachSet[nodeId]);
        var isCurrent = isAct1 && boardRun.currentNodeId === nodeId;
        var isCleared = isAct1 && (boardRun.clearedElementZs || []).indexOf(elem.z) >= 0;
        var isSel = isAct1 ? (selectedPreviewZ === 0 && selectedNodeId === nodeId) : (selectedPreviewZ === elem.z);
        var cls = 'b-tile' +
          (isAct1 ? ' is-act1' : (' is-preview is-act' + elem.act)) +
          (isReach ? ' is-reachable' : '') +
          (isCurrent ? ' is-current' : '') +
          (isCleared ? ' is-cleared' : '') +
          (isSel ? ' is-selected' : '');
        var attr = isAct1 ? ('data-node-id="' + nodeId + '" data-elem-z="' + elem.z + '"') : ('data-preview-z="' + elem.z + '"');
        var statusTag = isCleared ? ico('check', 'ico-xs') : (!isAct1 ? ico('lock', 'ico-xs') : (reachSet[nodeId] && reachSet[nodeId].viaBridge ? '?' : ''));
        cells.push(
          '<button type="button" class="' + cls + '" ' + attr +
          ' style="grid-row:' + elem.row + ';grid-column:' + elem.col + ';--elem-col:' + elem.color + '">' +
            '<span class="bt-top"><span class="bt-z">' + elem.z + '</span>' + (statusTag ? ('<span class="bt-badge">' + statusTag + '</span>') : '') + '</span>' +
            '<strong class="bt-sym">' + escapeHtml(elem.symbol) + '</strong>' +
            '<span class="bt-name">' + escapeHtml(elem.name) + '</span>' +
            (isCurrent ? pawnHtml : '') +
          '</button>'
        );
      });

      // Row 1 특수 노드 4종 (col 5, 9, 13, 16)
      AjunGame.BoardMap.getSpecialNodes().forEach(function (sn) {
        var isReach = Boolean(reachSet[sn.id]);
        var isCurrent = boardRun.currentNodeId === sn.id;
        var isVisited = (boardRun.visitedNodeIds || []).indexOf(sn.id) >= 0;
        var isNightLocked = Boolean(sn.nightOnly && !isNight);
        var isSel = selectedPreviewZ === 0 && selectedNodeId === sn.id;
        var cls = 'b-special' +
          (isReach ? ' is-reachable' : '') +
          (isCurrent ? ' is-current' : '') +
          (isVisited ? ' is-cleared' : '') +
          (isNightLocked ? ' is-night-locked' : '') +
          (isSel ? ' is-selected' : '');
        cells.push(
          '<button type="button" class="' + cls + '" data-node-id="' + sn.id + '"' +
          ' style="grid-row:' + sn.row + ';grid-column:' + sn.col + ' / span 2;--elem-col:' + sn.color + '">' +
            '<span class="bs-ico">' + ico(sn.icon, 'ico-sm') + '</span>' +
            '<span class="bs-txt"><strong>' + escapeHtml(sn.label) + '</strong><small>' + (isVisited ? '방문 완료' : (isNightLocked ? '밤 전용 칸' : escapeHtml(sn.sub))) + '</small></span>' +
            (isCurrent ? pawnHtml : '') +
          '</button>'
        );
      });

      // 출발 전 베이스캠프 말 표시 (col 2, row 1)
      if (boardRun.currentNodeId === 'camp_start') {
        cells.push(
          '<div class="board-start-gate" style="grid-row:1;grid-column:2 / span 2">' +
            '<span class="bsg-label">' + ico('camp', 'ico-xs') + ' 출발</span>' + pawnHtml +
          '</div>'
        );
      }

      // Period 2~3 가운데 안개 힌트 영역
      cells.push(
        '<div class="board-mid-banner" style="grid-row:2 / span 2;grid-column:4 / span 8">' +
          '<span class="bmb-title">1~10번 원소 탐험판 · Act 2 (11~20) &amp; Act 3 (Ti·Fe·Cu·Zn) 예고</span>' +
          '<span class="bmb-sub">반짝이는 원소 칸이나 화학 다리(?)를 눌러 자유롭게 3~5개 원소 루트를 골라 보세요!</span>' +
        '</div>'
      );

      grid.innerHTML = cells.join('');

      grid.querySelectorAll('[data-node-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedPreviewZ = 0;
          selectedNodeId = btn.getAttribute('data-node-id');
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderBoard();
        });
      });
      grid.querySelectorAll('[data-preview-z]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedPreviewZ = parseInt(btn.getAttribute('data-preview-z'), 10);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderBoard();
        });
      });
    }

    // 31~118 안개 대륙 랜드마크 스트립
    var fogEl = el('board-fog-strip');
    if (fogEl) {
      var landmarks = AjunGame.Elements.getLandmarks();
      fogEl.innerHTML =
        '<div class="fog-label">' + ico('compass', 'ico-xs') + ' <b>31~118번 미지의 안개 대륙</b> <small>멀리 보이는 전설 원소 핀을 눌러 미리 구경해 보세요</small></div>' +
        '<div class="fog-pins">' +
          landmarks.map(function (lm) {
            var isSel = selectedPreviewZ === lm.z;
            return '<button type="button" class="fog-pin' + (isSel ? ' is-selected' : '') + '" data-fog-z="' + lm.z + '" style="--pin-col:' + lm.color + '">' +
              '<b>' + lm.z + ' ' + escapeHtml(lm.symbol) + '</b><span>' + escapeHtml(lm.name) + '</span>' +
            '</button>';
          }).join('') +
        '</div>';
      fogEl.querySelectorAll('[data-fog-z]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedPreviewZ = parseInt(btn.getAttribute('data-fog-z'), 10);
          if (AjunGame.Sound) AjunGame.Sound.ui();
          renderBoard();
        });
      });
    }

    renderInspector(boardRun, reachableEntries, isNight);

    // 레이아웃 완료 직후 SVG 화학 다리 좌표 계산
    requestAnimationFrame(drawBridgeOverlay);
    setTimeout(drawBridgeOverlay, 60);
  }

  function executeMove(nodeId, subAction) {
    var boardRun = ensureBoardRunCommitted();
    var isNight = isNightNow();
    var persist = AjunGame.Save.getPersist();
    var moveRes = AjunGame.BoardMap.moveToNode(boardRun, nodeId, isNight, persist);
    if (!moveRes.ok) {
      if (callbacks.onToast) callbacks.onToast(moveRes.msg);
      return;
    }

    if (moveRes.viaBridge) {
      var cRes = AjunGame.Save.activateRunCompound(moveRes.viaBridge.id);
      if (cRes.ok && callbacks.onToast) {
        callbacks.onToast(
          (cRes.firstDiscovery ? 'NEW! 화학 다리 발견 (+30 영구 머니)! ' : '화학 다리 통과! ') +
          moveRes.viaBridge.formula + ' ' + moveRes.viaBridge.name + ' 버프 ON!',
          3200
        );
      }
    }

    var node = moveRes.node;
    if (AjunGame.Sound) AjunGame.Sound.ui();

    if (node.kind === 'element_node') {
      close();
      if (callbacks.onEnterElementNode) {
        callbacks.onEnterElementNode(node.stageIndex, moveRes.viaBridge);
      }
      return;
    }

    if (node.kind === 'scientist_lab') {
      if (subAction === 'lab_quiz') {
        openQuiz({
          contextZ: 0,
          bonusBoon: true,
          onDone: function () { openExpeditionMap(); }
        });
      } else {
        close();
        if (callbacks.onOpenLabBoon) callbacks.onOpenLabBoon();
      }
      return;
    }

    if (node.kind === 'compound_forge') {
      var run = AjunGame.Save.getRun();
      run.dayShopDiscount = !isNight;
      close();
      if (callbacks.onOpenForge) callbacks.onOpenForge(!isNight);
      return;
    }

    if (node.kind === 'night_anomaly') {
      AjunGame.Save.addStarShards(5);
      AjunGame.Save.addPermGold(50);
      if (AjunGame.Sound) AjunGame.Sound.upgrade();
      if (callbacks.onNightAnomalyClaimed) callbacks.onNightAnomalyClaimed(5, 50);
      if (callbacks.onHudSync) callbacks.onHudSync();
      renderBoard();
    }
  }

  function openExpeditionMap() {
    var mb = el('modal-board');
    if (!mb) return;
    if (AjunGame.Modals && AjunGame.Modals.closeAll) AjunGame.Modals.closeAll();
    closeQuizOnly();
    activeKind = 'board';
    selectedPreviewZ = 0;
    if (!resizeBound) {
      resizeBound = true;
      window.addEventListener('resize', function () {
        if (activeKind === 'board') drawBridgeOverlay();
      });
    }
    mb.classList.add('is-open');
    if (AjunGame.Input && AjunGame.Input.setModalLocked) AjunGame.Input.setModalLocked(true);
    renderBoard();
  }

  function closeBoardOnly() {
    var mb = el('modal-board');
    if (mb) mb.classList.remove('is-open');
    if (activeKind === 'board') activeKind = null;
  }

  function closeQuizOnly() {
    var mq = el('modal-quiz');
    if (mq) mq.classList.remove('is-open');
    if (activeKind === 'quiz') activeKind = null;
  }

  function close() {
    closeBoardOnly();
    closeQuizOnly();
    activeKind = null;
    if (AjunGame.Input && AjunGame.Input.setModalLocked) AjunGame.Input.setModalLocked(false);
    if (AjunGame.Input && AjunGame.Input.focusGame) AjunGame.Input.focusGame();
  }

  // ==================== 원소 퀴즈 보물상자 ====================
  function renderQuiz() {
    var body = el('quiz-body');
    if (!body || !currentQuiz) return;

    var choicesHtml = currentQuiz.choices.map(function (ch, idx) {
      var cls = 'quiz-choice-btn';
      if (quizAnswered) {
        if (idx === currentQuiz.answerIdx) cls += ' is-correct';
        else if (quizResult && quizResult.pickedIdx === idx && !quizResult.isCorrect) cls += ' is-wrong';
        else cls += ' is-dim';
      }
      return '<button type="button" class="' + cls + '" data-quiz-choice="' + idx + '"' + (quizAnswered ? ' disabled' : '') + '>' +
        '<span class="qc-num">' + (idx + 1) + '</span>' +
        '<span class="qc-txt">' + escapeHtml(ch) + '</span>' +
      '</button>';
    }).join('');

    var resultHtml = '';
    if (quizAnswered && quizResult) {
      var won = quizResult.isCorrect;
      var bonusNote = (won && quizOpts.bonusBoon !== false) ? ' · 과학자 축복 보너스!' : '';
      resultHtml =
        '<div class="quiz-result ' + (won ? 'is-correct' : 'is-cheer') + '">' +
          '<div class="qr-head">' +
            ico(won ? 'trophy' : 'sparkles', 'ico-sm') +
            '<strong>' + (won ? ('정답이에요! 영구 머니 +' + quizResult.rewardGold + bonusNote) : ('아쉬워요! 참가 보상 영구 머니 +' + quizResult.rewardGold)) + '</strong>' +
          '</div>' +
          '<p>' + escapeHtml(currentQuiz.explanation) + '</p>' +
          '<button type="button" class="cta-ribbon btn-sm" id="btn-quiz-continue">' +
            (won && quizOpts.bonusBoon !== false ? '과학자 축복 받으러 가기!' : '보상 받고 돌아가기') +
          '</button>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="quiz-meta-row">' +
        '<span class="quiz-cat-pill">' + escapeHtml(currentQuiz.categoryLabel) + '</span>' +
        '<span class="quiz-reward-hint">' + ico('gem', 'ico-xs') + ' 정답 +40 · 참여만 해도 +15!</span>' +
      '</div>' +
      '<h3 class="quiz-question">' + escapeHtml(currentQuiz.question) + '</h3>' +
      '<div class="quiz-choices">' + choicesHtml + '</div>' +
      resultHtml;

    body.querySelectorAll('[data-quiz-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        answerQuiz(parseInt(btn.getAttribute('data-quiz-choice'), 10));
      });
    });

    var contBtn = el('btn-quiz-continue');
    if (contBtn) {
      contBtn.addEventListener('click', finishQuiz);
    }
  }

  function answerQuiz(choiceIdx) {
    if (quizAnswered || !currentQuiz) return;
    quizAnswered = true;
    var ok = choiceIdx === currentQuiz.answerIdx;
    var res = AjunGame.Save.recordQuizResult(currentQuiz.id, ok);
    quizResult = { isCorrect: ok, pickedIdx: choiceIdx, rewardGold: res.rewardGold, firstSolve: res.firstSolve };
    if (AjunGame.Sound) {
      if (ok) AjunGame.Sound.upgrade();
      else AjunGame.Sound.ui();
    }
    if (callbacks.onHudSync) callbacks.onHudSync();
    renderQuiz();
  }

  function finishQuiz() {
    var won = Boolean(quizResult && quizResult.isCorrect);
    var wantBoon = won && quizOpts.bonusBoon !== false;
    var doneCb = quizOpts.onDone;
    close();
    if (wantBoon && AjunGame.Modals && AjunGame.Modals.openBoonChooser) {
      AjunGame.Modals.openBoonChooser();
    } else if (typeof doneCb === 'function') {
      doneCb();
    }
  }

  function openQuiz(opts) {
    quizOpts = opts || {};
    var persist = AjunGame.Save.getPersist();
    currentQuiz = (quizOpts.quizId && AjunGame.Quizzes.getById(quizOpts.quizId))
      || AjunGame.Quizzes.pickQuiz(quizOpts.contextZ || 0, persist.completedQuizzes || []);
    quizAnswered = false;
    quizResult = null;
    if (AjunGame.Modals && AjunGame.Modals.closeAll) AjunGame.Modals.closeAll();
    closeBoardOnly();
    activeKind = 'quiz';
    var mq = el('modal-quiz');
    if (mq) mq.classList.add('is-open');
    if (AjunGame.Input && AjunGame.Input.setModalLocked) AjunGame.Input.setModalLocked(true);
    renderQuiz();
  }

  function handleHotkeys(input) {
    if (!activeKind) return;
    if (activeKind === 'quiz') {
      if (!quizAnswered) {
        if (input.choice1 && input.choice1.pressed) answerQuiz(0);
        else if (input.choice2 && input.choice2.pressed) answerQuiz(1);
        else if (input.choice3 && input.choice3.pressed) answerQuiz(2);
      } else if (input.interact && input.interact.pressed) {
        finishQuiz();
      }
      if (input.cancel && input.cancel.pressed) finishQuiz();
      return;
    }

    if (activeKind === 'board') {
      if (input.cancel && input.cancel.pressed) {
        close();
        if (callbacks.onCloseToBasecamp) callbacks.onCloseToBasecamp();
        return;
      }
      var state = getActiveOrPreviewBoardRun();
      var reachable = AjunGame.BoardMap.getReachableNodeEntries(state.boardRun, isNightNow(), AjunGame.Save.getPersist());
      if (!reachable.length) return;
      var curIdx = reachable.findIndex(function (en) { return en.node.id === selectedNodeId; });
      if (input.right && input.right.pressed) {
        selectedPreviewZ = 0;
        selectedNodeId = reachable[(curIdx + 1 + reachable.length) % reachable.length].node.id;
        renderBoard();
      } else if (input.left && input.left.pressed) {
        selectedPreviewZ = 0;
        selectedNodeId = reachable[(curIdx - 1 + reachable.length) % reachable.length].node.id;
        renderBoard();
      } else if (input.interact && input.interact.pressed) {
        if (curIdx >= 0) executeMove(selectedNodeId, 'default');
      }
    }
  }

  function init(cbs) {
    callbacks = cbs || {};
    var bClose = el('btn-board-close');
    if (bClose) bClose.addEventListener('click', function () {
      close();
      if (callbacks.onCloseToBasecamp) callbacks.onCloseToBasecamp();
    });
    var qClose = el('btn-quiz-close');
    if (qClose) qClose.addEventListener('click', function () {
      if (quizAnswered) finishQuiz();
      else close();
    });
    window.addEventListener('keydown', function (e) {
      if (activeKind === 'board' && e.key === 'Enter') {
        var state = getActiveOrPreviewBoardRun();
        var reachable = AjunGame.BoardMap.getReachableNodeEntries(state.boardRun, isNightNow(), AjunGame.Save.getPersist());
        if (reachable.some(function (en) { return en.node.id === selectedNodeId; }) && selectedPreviewZ === 0) {
          e.preventDefault();
          executeMove(selectedNodeId, 'default');
        }
      } else if (activeKind === 'quiz' && quizAnswered && e.key === 'Enter') {
        e.preventDefault();
        finishQuiz();
      }
    });
  }

  return {
    init: init,
    openExpeditionMap: openExpeditionMap,
    openQuiz: openQuiz,
    close: close,
    isOpen: function () { return activeKind !== null; },
    handleHotkeys: handleHotkeys
  };
})();
