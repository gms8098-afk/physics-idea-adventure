/**
 * 18족 주기율표 보드게임 월드맵 그래프 & 원정 진행 엔진 (AjunGame.BoardMap)
 * - 1~10번 원소 거점 + 4종 특수 노드(과학자 실험실 2, 화합물 합성대 1, 밤 전용 별빛 이상현상 1)
 * - 가로 주기 인접 + 세로 1족(H↔Li) + 5대 화학 다리 양방향 연결
 * - 3~5개 원소 거점을 자유 루트로 클리어하면 한 판 원정 완주 (15~25분 목표)
 * - 소프트락 방지: 어떤 선택을 해도 남은 원소가 있다면 반드시 도달 가능 경로 보장
 */
window.AjunGame = window.AjunGame || {};

(function () {
  var ELEMENT_NODES = [];
  for (var z = 1; z <= 10; z++) {
    var el = (AjunGame.Elements && AjunGame.Elements.getByZ(z)) || { z: z, symbol: '?', name: '원소', row: 2, col: z, color: '#94a3b8' };
    ELEMENT_NODES.push({
      id: 'node_e' + z,
      kind: 'element_node',
      z: z,
      stageIndex: z - 1,
      symbol: el.symbol,
      label: z + '번 ' + el.name,
      sub: '2전투방 + 원소 보스',
      icon: 'sword',
      color: el.color,
      row: el.row,
      col: el.col
    });
  }

  var SPECIAL_NODES = [
    {
      id: 'node_lab_1',
      kind: 'scientist_lab',
      label: '실험실',
      sub: '축복·퀴즈',
      icon: 'flask',
      color: '#845ef7',
      row: 1,
      col: 5,
      connects: [1, 2, 3, 4, 5]
    },
    {
      id: 'node_forge_1',
      kind: 'compound_forge',
      label: '합성대',
      sub: '제작·회복',
      icon: 'anvil',
      color: '#f59f00',
      row: 1,
      col: 9,
      connects: [4, 5, 6, 7, 8]
    },
    {
      id: 'node_lab_2',
      kind: 'scientist_lab',
      label: '퀴즈소',
      sub: '퀴즈·듀오',
      icon: 'scroll',
      color: '#0ea5e9',
      row: 1,
      col: 13,
      connects: [6, 7, 8, 9, 10]
    },
    {
      id: 'node_night_1',
      kind: 'night_anomaly',
      label: '별빛 칸',
      sub: '밤 광맥',
      icon: 'moon',
      color: '#a855f7',
      row: 1,
      col: 16,
      nightOnly: true,
      connects: [2, 8, 9, 10]
    }
  ];

  var ALL_NODES = ELEMENT_NODES.concat(SPECIAL_NODES);
  var NODE_BY_ID = {};
  var NODE_BY_Z = {};
  ALL_NODES.forEach(function (n) {
    NODE_BY_ID[n.id] = n;
    if (n.kind === 'element_node') NODE_BY_Z[n.z] = n;
  });

  function clampTarget(count) {
    var n = parseInt(count, 10);
    if (isNaN(n)) return 4;
    return Math.max(3, Math.min(5, n));
  }

  function createRun(targetElements) {
    return {
      active: true,
      targetElements: clampTarget(targetElements),
      currentNodeId: 'camp_start',
      visitedNodeIds: [],
      clearedElementZs: [],
      traversedBridgeIds: [],
      elementsCleared: 0,
      stepsTaken: 0,
      finished: false
    };
  }

  function setTargetElements(boardRun, count) {
    if (!boardRun || boardRun.stepsTaken > 0) return false;
    boardRun.targetElements = clampTarget(count);
    boardRun.finished = boardRun.elementsCleared >= boardRun.targetElements;
    return true;
  }

  function hasCleared(boardRun, z) {
    return (boardRun.clearedElementZs || []).indexOf(Number(z)) >= 0;
  }

  function hasVisited(boardRun, nodeId) {
    return (boardRun.visitedNodeIds || []).indexOf(nodeId) >= 0;
  }

  function addEntry(list, seen, node, viaBridge, isNightBonus) {
    if (!node || seen[node.id]) return;
    seen[node.id] = true;
    list.push({
      node: node,
      viaBridge: viaBridge || null,
      isNightBonus: Boolean(isNightBonus)
    });
  }

  function getAdjacentElementZs(z) {
    var out = [];
    if (z === 1) out.push(2, 3);
    else if (z === 2) out.push(1);
    else if (z === 3) out.push(1, 4);
    else if (z >= 4 && z <= 9) out.push(z - 1, z + 1);
    else if (z === 10) out.push(9);
    return out;
  }

  function getReachableNodeEntries(boardRun, isNight, persist) {
    if (!boardRun || boardRun.finished) return [];
    var entries = [];
    var seen = {};
    var defeatedCount = (persist && Array.isArray(persist.defeatedBosses)) ? persist.defeatedBosses.length : 0;

    if (!boardRun.currentNodeId || boardRun.currentNodeId === 'camp_start') {
      addEntry(entries, seen, NODE_BY_Z[1], null, false);
      if (defeatedCount >= 1) addEntry(entries, seen, NODE_BY_Z[2], null, false);
      if (defeatedCount >= 2) addEntry(entries, seen, NODE_BY_Z[3], null, false);
      return entries;
    }

    var cur = NODE_BY_ID[boardRun.currentNodeId];
    if (cur && cur.kind === 'element_node') {
      // 1) 가로 주기 인접 & 1족(1↔3) 세로 엘리베이터
      getAdjacentElementZs(cur.z).forEach(function (nz) {
        if (!hasCleared(boardRun, nz)) {
          addEntry(entries, seen, NODE_BY_Z[nz], null, false);
        }
      });

      // 2) 5대 화학 다리 양방향 연결
      if (AjunGame.Compounds && AjunGame.Compounds.getAct1Bridges) {
        AjunGame.Compounds.getAct1Bridges().forEach(function (br) {
          var otherZ = br.req[0] === cur.z ? br.req[1] : (br.req[1] === cur.z ? br.req[0] : 0);
          if (otherZ > 0 && !hasCleared(boardRun, otherZ)) {
            addEntry(entries, seen, NODE_BY_Z[otherZ], br, false);
          }
        });
      }

      // 3) 연결된 특수 노드 (밤 전용 노드는 밤일 때만 개방)
      SPECIAL_NODES.forEach(function (sn) {
        if (hasVisited(boardRun, sn.id)) return;
        if (sn.connects.indexOf(cur.z) === -1) return;
        if (sn.nightOnly && !isNight) return;
        addEntry(entries, seen, sn, null, Boolean(sn.nightOnly));
      });
    } else if (cur && cur.connects) {
      // 특수 노드에서는 연결된 미정복 원소 거점으로 복귀
      cur.connects.forEach(function (tz) {
        if (!hasCleared(boardRun, tz)) {
          var br = null;
          addEntry(entries, seen, NODE_BY_Z[tz], br, false);
        }
      });
    }

    // 소프트락 방지: 남은 원소가 있어야 하는데 도달 가능한 원소 노드가 없으면 가장 가까운 미정복 원소 개방
    var hasElementTarget = entries.some(function (en) { return en.node.kind === 'element_node'; });
    if (!hasElementTarget && (boardRun.elementsCleared || 0) < (boardRun.targetElements || 4)) {
      var refZ = (cur && cur.z) ? cur.z : 1;
      var uncleared = ELEMENT_NODES.filter(function (en) { return !hasCleared(boardRun, en.z); });
      uncleared.sort(function (a, b) { return Math.abs(a.z - refZ) - Math.abs(b.z - refZ); });
      uncleared.slice(0, 2).forEach(function (en) {
        addEntry(entries, seen, en, null, false);
      });
    }

    return entries;
  }

  function moveToNode(boardRun, targetNodeId, isNight, persist) {
    if (!boardRun || !targetNodeId) return { ok: false, msg: '이동할 칸을 선택해 주세요.' };
    var reachable = getReachableNodeEntries(boardRun, isNight, persist);
    var match = reachable.find(function (en) { return en.node.id === targetNodeId; });
    if (!match) return { ok: false, msg: '지금은 갈 수 없는 칸이에요!' };

    boardRun.currentNodeId = match.node.id;
    boardRun.stepsTaken = (boardRun.stepsTaken || 0) + 1;
    if (!Array.isArray(boardRun.visitedNodeIds)) boardRun.visitedNodeIds = [];
    if (boardRun.visitedNodeIds.indexOf(match.node.id) === -1) {
      boardRun.visitedNodeIds.push(match.node.id);
    }
    if (match.viaBridge) {
      if (!Array.isArray(boardRun.traversedBridgeIds)) boardRun.traversedBridgeIds = [];
      if (boardRun.traversedBridgeIds.indexOf(match.viaBridge.id) === -1) {
        boardRun.traversedBridgeIds.push(match.viaBridge.id);
      }
    }
    return {
      ok: true,
      node: match.node,
      viaBridge: match.viaBridge || null,
      isNightBonus: match.isNightBonus
    };
  }

  function markElementCleared(boardRun, z) {
    var num = Number(z);
    if (!boardRun) return { elementsCleared: 0, targetElements: 4, finished: false };
    if (!Array.isArray(boardRun.clearedElementZs)) boardRun.clearedElementZs = [];
    if (num >= 1 && num <= 10 && boardRun.clearedElementZs.indexOf(num) === -1) {
      boardRun.clearedElementZs.push(num);
    }
    boardRun.elementsCleared = boardRun.clearedElementZs.length;
    boardRun.finished = boardRun.elementsCleared >= (boardRun.targetElements || 4);
    return {
      elementsCleared: boardRun.elementsCleared,
      targetElements: boardRun.targetElements || 4,
      finished: boardRun.finished
    };
  }

  AjunGame.BoardMap = {
    getAllNodes: function () { return ALL_NODES; },
    getElementNodes: function () { return ELEMENT_NODES; },
    getSpecialNodes: function () { return SPECIAL_NODES; },
    getNodeById: function (id) { return NODE_BY_ID[id] || null; },
    getElementNode: function (z) { return NODE_BY_Z[z] || null; },
    createRun: createRun,
    setTargetElements: setTargetElements,
    getReachableNodeEntries: getReachableNodeEntries,
    moveToNode: moveToNode,
    markElementCleared: markElementCleared
  };
})();
