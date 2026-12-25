/**
 * 드랍 전리품(탐험 코인 50원 / 임시 재료 / 영구 별조각 / 영구 머니 / 하트 / 에너지) 물리 & 자석 흡수 엔진
 * - RAW OS 이모지 전면 제거
 * - 난이도 보상 배수(아빠 챌린지 +50%) 적용
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Loot = (function () {
  var items = [];
  var nextId = 1;

  function spawnDrop(kind, x, y, amount, itemId, label) {
    items.push({
      id: 'loot_' + (nextId++),
      kind: kind, // 'coin' | 'star' | 'gem' | 'item' | 'heart' | 'soul'
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 180,
      vy: -260 - Math.random() * 140,
      amount: amount || 1,
      itemId: itemId || null,
      label: label || '',
      life: 24,
      bobPhase: Math.random() * Math.PI * 2
    });
  }

  function spawnMonsterLoot(monster, isNight) {
    var d = monster.data;
    var cx = monster.x + monster.w / 2;
    var cy = monster.y + monster.h / 2;
    var boon = AjunGame.Save.getBoonEffects();
    var luckLv = AjunGame.Save.getUpgradeLevel('loot_luck');
    var nightMult = isNight ? (window.GAME_CONFIG.DAY_NIGHT.nightPermanentDropMultiplier || 1.8) : 1.0;
    var dropMult = (1 + luckLv * 0.1) * (boon.dropRateMult || 1);
    var rewMult = (AjunGame.Save.getRewardMult && AjunGame.Save.getRewardMult()) || 1;

    // 탐험 코인 (50원 감성)
    var coinMin = d.coinDrop ? d.coinDrop.min : 25;
    var coinMax = d.coinDrop ? d.coinDrop.max : 50;
    var coinTotal = coinMin + Math.floor(Math.random() * (coinMax - coinMin + 1));
    spawnDrop('coin', cx, cy, coinTotal);

    // 영구 별조각
    if (Math.random() < (d.starShardChance || 0.2) * dropMult * nightMult) {
      spawnDrop('star', cx + 10, cy, Math.max(1, Math.round((isNight ? 2 : 1) * rewMult)));
    }
    // 영구 게임 머니
    if (Math.random() < (d.permGoldChance || 0.25) * dropMult * nightMult) {
      spawnDrop('gem', cx - 10, cy, Math.round((isNight ? 40 : 25) * rewMult));
    }
    // 가끔 회복 하트 / 이데아 에너지 드랍
    if (Math.random() < 0.16) spawnDrop('heart', cx - 6, cy - 8, 18);
    else if (Math.random() < 0.18) spawnDrop('soul', cx + 6, cy - 8, 20);

    // 재료 아이템 확률 드랍
    (d.drops || []).forEach(function (dr) {
      if (Math.random() < dr.chance * dropMult) {
        spawnDrop('item', cx, cy, 1, dr.itemId);
      }
    });
  }

  function spawnBossLoot(boss) {
    var r = boss.data.rewards || { runCoins: 240, starShards: 8, permGold: 120 };
    var rewMult = (AjunGame.Save.getRewardMult && AjunGame.Save.getRewardMult()) || 1;
    var cx = boss.x + boss.w / 2;
    var cy = boss.y + boss.h / 2;
    for (var i = 0; i < 4; i++) spawnDrop('coin', cx, cy, Math.round(r.runCoins / 4));
    for (var s = 0; s < 3; s++) spawnDrop('star', cx, cy, Math.max(1, Math.round((r.starShards * rewMult) / 3)));
    for (var g = 0; g < 3; g++) spawnDrop('gem', cx, cy, Math.max(10, Math.round((r.permGold * rewMult) / 3)));
  }

  function pullAllToward(tx, ty, speed) {
    var spd = speed || 720;
    items.forEach(function (it) {
      var dx = tx - it.x;
      var dy = ty - it.y;
      var dist = Math.max(1, Math.hypot(dx, dy));
      it.vx = (dx / dist) * spd;
      it.vy = (dy / dist) * spd;
    });
  }

  function update(dt, world, player) {
    var boon = AjunGame.Save.getBoonEffects();
    var charMag = (player.character && player.character.bonus && player.character.bonus.magnetRadius) || 0;
    var magnetR = 115 + charMag + (boon.magnetRadiusBonus || 0);
    var pcx = player.x + player.w / 2;
    var pcy = player.y + player.h / 2;

    items = items.filter(function (it) {
      it.life -= dt;
      var dx = pcx - it.x;
      var dy = pcy - it.y;
      var dist = Math.hypot(dx, dy);

      if (dist < magnetR) {
        var pull = 620;
        it.vx = (dx / Math.max(1, dist)) * pull;
        it.vy = (dy / Math.max(1, dist)) * pull;
      } else {
        it.vy += 1080 * dt;
        it.vx *= 0.96;
      }

      var prevY = it.y;
      it.x += it.vx * dt;
      it.y += it.vy * dt;

      // 지형 언덕/바닥/발판 위 안착 (관통 방지)
      var landed = false;
      var solids = world.solids || [];
      for (var si = 0; si < solids.length; si++) {
        var s = solids[si];
        if (it.x > s.x - 4 && it.x < s.x + s.w + 4 && prevY <= s.y - 4 && it.y >= s.y - 16) {
          it.y = s.y - 16;
          it.vy = -Math.abs(it.vy) * 0.25;
          if (Math.abs(it.vy) < 40) it.vy = 0;
          it.vx *= 0.85;
          landed = true;
          break;
        }
      }
      if (!landed && it.vy >= 0) {
        var plats = world.platforms || [];
        for (var pi = 0; pi < plats.length; pi++) {
          var p = plats[pi];
          if (it.x > p.x - 4 && it.x < p.x + p.w + 4 && prevY <= p.y - 2 && it.y >= p.y - 16) {
            it.y = p.y - 16;
            it.vy = -Math.abs(it.vy) * 0.25;
            if (Math.abs(it.vy) < 40) it.vy = 0;
            it.vx *= 0.85;
            landed = true;
            break;
          }
        }
      }
      if (!landed && it.y > world.groundY - 16) {
        it.y = world.groundY - 16;
        it.vy = -Math.abs(it.vy) * 0.25;
        if (Math.abs(it.vy) < 40) it.vy = 0;
      }

      if (dist < 38) {
        if (it.kind === 'coin') {
          AjunGame.Save.addRunCoins(it.amount);
          player.spawnPopup(it.x, it.y - 16, '+' + it.amount + '원', '#ffd43b', 0.92);
          if (AjunGame.Sound) AjunGame.Sound.coin();
        } else if (it.kind === 'star') {
          AjunGame.Save.addStarShards(it.amount);
          player.spawnPopup(it.x, it.y - 20, '별조각 +' + it.amount, '#74c0fc', 1.02);
          if (AjunGame.Sound) AjunGame.Sound.star();
        } else if (it.kind === 'gem') {
          AjunGame.Save.addPermGold(it.amount);
          player.spawnPopup(it.x, it.y - 20, '영구 머니 +' + it.amount, '#69db7c', 1.02);
          if (AjunGame.Sound) AjunGame.Sound.gem();
        } else if (it.kind === 'heart') {
          var healAmt = it.amount || 18;
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          player.spawnPopup(it.x, it.y - 18, '체력 +' + healAmt, '#ff8787', 0.96);
          if (AjunGame.Sound) AjunGame.Sound.potion();
        } else if (it.kind === 'soul') {
          var soulAmt = it.amount || 20;
          player.gainSoul(soulAmt);
          player.spawnPopup(it.x, it.y - 18, '에너지 +' + soulAmt, '#74c0fc', 0.96);
          if (AjunGame.Sound) AjunGame.Sound.star();
        } else if (it.kind === 'item' && it.itemId) {
          AjunGame.Save.addRunItem(it.itemId, it.amount);
          var info = (AjunGame.DATA.ITEMS || []).find(function (x) { return x.id === it.itemId; });
          player.spawnPopup(it.x, it.y - 18, (info ? info.name : '재료') + ' +1', '#ffa94d', 0.92);
          if (AjunGame.Sound) AjunGame.Sound.coin();
        }
        return false;
      }
      return it.life > 0;
    });
  }

  function clear() { items = []; }

  return {
    getAll: function () { return items; },
    spawnDrop: spawnDrop,
    spawnMonsterLoot: spawnMonsterLoot,
    spawnBossLoot: spawnBossLoot,
    pullAllToward: pullAllToward,
    update: update,
    clear: clear
  };
})();
