/**
 * 입력 매니저 — PC 표준 조작 프리셋 + 커스텀 키 리바인딩 + 아이패드 멀티터치/매직키보드 완벽 호환
 * - 프리셋 1(기본): 방향키 + Z/X/C (할로우 나이트 · 컵헤드 표준)
 * - 프리셋 2: WASD + J/K/L (양손 액션 표준)
 * - ↑/W 점프 겸용 토글(기본 OFF): 끄면 위쪽 베기 & 거점/문 열기가 깔끔하게 분리됩니다.
 * - e.code → e.key(영문·한글 두벌식 자모·iOS UIKeyInput*Arrow) → e.keyCode 3중 판별
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Input = (function () {
  var STORAGE_KEY = 'ajun_keybinds_v2';

  var ACTIONS = [
    'left', 'right', 'up', 'down',
    'jump', 'attack', 'dash', 'spell', 'focus', 'tag',
    'interact', 'inventory', 'potion', 'cancel', 'pause',
    'choice1', 'choice2', 'choice3'
  ];

  var REBINDABLE_ACTIONS = [
    'left', 'right', 'up', 'down',
    'jump', 'attack', 'dash', 'focus',
    'spell', 'tag', 'potion', 'interact', 'inventory'
  ];

  var MODAL_ALLOWED = { cancel: true, pause: true, choice1: true, choice2: true, choice3: true, inventory: true };

  // 표준 키 코드 메타데이터 (라벨 · 한글 두벌식 자모 · iOS UIKeyInput · keyCode)
  var CODE_INFO = {
    ArrowLeft:  { label: '←',     keys: ['arrowleft', 'uikeyinputleftarrow'],   kc: 37 },
    ArrowRight: { label: '→',     keys: ['arrowright', 'uikeyinputrightarrow'], kc: 39 },
    ArrowUp:    { label: '↑',     keys: ['arrowup', 'uikeyinputuparrow'],       kc: 38 },
    ArrowDown:  { label: '↓',     keys: ['arrowdown', 'uikeyinputdownarrow'],   kc: 40 },
    Space:      { label: 'Space', keys: [' ', 'spacebar', 'space'],             kc: 32 },
    ShiftLeft:  { label: 'Shift', keys: ['shift'],                              kc: 16 },
    ShiftRight: { label: 'RShift',keys: ['shift'],                              kc: 16 },
    Tab:        { label: 'Tab',   keys: ['tab'],                                kc: 9 },
    Enter:      { label: 'Enter', keys: ['enter'],                              kc: 13 },
    NumpadEnter:{ label: 'Enter', keys: ['enter'],                              kc: 13 },
    ControlLeft:{ label: 'Ctrl',  keys: ['control'],                            kc: 17 },
    ControlRight:{label: 'RCtrl', keys: ['control'],                            kc: 17 },
    AltLeft:    { label: 'Alt',   keys: ['alt'],                                kc: 18 },
    AltRight:   { label: 'RAlt',  keys: ['alt'],                                kc: 18 },
    KeyA: { label: 'A', keys: ['a', 'ㅁ'],        kc: 65 },
    KeyB: { label: 'B', keys: ['b', 'ㅠ'],        kc: 66 },
    KeyC: { label: 'C', keys: ['c', 'ㅊ'],        kc: 67 },
    KeyD: { label: 'D', keys: ['d', 'ㅇ'],        kc: 68 },
    KeyE: { label: 'E', keys: ['e', 'ㄷ', 'ㄸ'],  kc: 69 },
    KeyF: { label: 'F', keys: ['f', 'ㄹ'],        kc: 70 },
    KeyG: { label: 'G', keys: ['g', 'ㅎ'],        kc: 71 },
    KeyH: { label: 'H', keys: ['h', 'ㅗ'],        kc: 72 },
    KeyI: { label: 'I', keys: ['i', 'ㅑ'],        kc: 73 },
    KeyJ: { label: 'J', keys: ['j', 'ㅓ'],        kc: 74 },
    KeyK: { label: 'K', keys: ['k', 'ㅏ'],        kc: 75 },
    KeyL: { label: 'L', keys: ['l', 'ㅣ'],        kc: 76 },
    KeyM: { label: 'M', keys: ['m', 'ㅡ'],        kc: 77 },
    KeyN: { label: 'N', keys: ['n', 'ㅜ'],        kc: 78 },
    KeyO: { label: 'O', keys: ['o', 'ㅐ', 'ㅒ'],  kc: 79 },
    KeyP: { label: 'P', keys: ['p', 'ㅔ', 'ㅖ'],  kc: 80 },
    KeyQ: { label: 'Q', keys: ['q', 'ㅂ', 'ㅃ'],  kc: 81 },
    KeyR: { label: 'R', keys: ['r', 'ㄱ', 'ㄲ'],  kc: 82 },
    KeyS: { label: 'S', keys: ['s', 'ㄴ'],        kc: 83 },
    KeyT: { label: 'T', keys: ['t', 'ㅅ', 'ㅆ'],  kc: 84 },
    KeyU: { label: 'U', keys: ['u', 'ㅕ'],        kc: 85 },
    KeyV: { label: 'V', keys: ['v', 'ㅍ'],        kc: 86 },
    KeyW: { label: 'W', keys: ['w', 'ㅈ', 'ㅉ'],  kc: 87 },
    KeyX: { label: 'X', keys: ['x', 'ㅌ'],        kc: 88 },
    KeyY: { label: 'Y', keys: ['y', 'ㅛ'],        kc: 89 },
    KeyZ: { label: 'Z', keys: ['z', 'ㅋ'],        kc: 90 },
    Digit0: { label: '0', keys: ['0'], kc: 48 },
    Digit4: { label: '4', keys: ['4'], kc: 52 },
    Digit5: { label: '5', keys: ['5'], kc: 53 },
    Digit6: { label: '6', keys: ['6'], kc: 54 },
    Digit7: { label: '7', keys: ['7'], kc: 55 },
    Digit8: { label: '8', keys: ['8'], kc: 56 },
    Digit9: { label: '9', keys: ['9'], kc: 57 },
    Comma:        { label: ',', keys: [','], kc: 188 },
    Period:       { label: '.', keys: ['.'], kc: 190 },
    Slash:        { label: '/', keys: ['/'], kc: 191 },
    Semicolon:    { label: ';', keys: [';'], kc: 186 },
    Quote:        { label: "'", keys: ["'"], kc: 222 },
    BracketLeft:  { label: '[', keys: ['['], kc: 219 },
    BracketRight: { label: ']', keys: [']'], kc: 221 }
  };

  var FIXED_CODE_MAP = {
    Escape: 'cancel',
    Digit1: 'choice1',
    Digit2: 'choice2',
    Digit3: 'choice3'
  };
  var FIXED_KEY_MAP = {
    escape: 'cancel',
    esc: 'cancel',
    '1': 'choice1',
    '2': 'choice2',
    '3': 'choice3'
  };
  var FIXED_KEYCODE_MAP = {
    27: 'cancel',
    49: 'choice1',
    50: 'choice2',
    51: 'choice3'
  };

  var PRESETS = {
    hk_arrows: {
      id: 'hk_arrows',
      name: '방향키 + Z / X / C',
      desc: '할로우 나이트 · 컵헤드 표준 (추천)',
      summary: '←→ 이동 · ↑ 위/문 · ↓ 포고 · Z/Space 점프 · X 공격 · C/Shift 회피 · A 회복 · S 필살기',
      bindings: {
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
        up: ['ArrowUp'],
        down: ['ArrowDown'],
        jump: ['KeyZ', 'Space'],
        attack: ['KeyX'],
        dash: ['KeyC', 'ShiftLeft', 'ShiftRight'],
        focus: ['KeyA'],
        spell: ['KeyS'],
        tag: ['KeyR', 'KeyV'],
        potion: ['KeyQ'],
        interact: ['KeyF', 'KeyE'],
        inventory: ['Tab', 'KeyI']
      }
    },
    wasd_jkl: {
      id: 'wasd_jkl',
      name: 'WASD + J / K / L',
      desc: '양손 액션 · PC 플랫포머 표준',
      summary: 'A/D 이동 · W 위/문 · S 포고 · Space 점프 · J 공격 · K/Shift 회피 · L 필살기 · R 교대 · U 회복',
      bindings: {
        left: ['KeyA', 'ArrowLeft'],
        right: ['KeyD', 'ArrowRight'],
        up: ['KeyW', 'ArrowUp'],
        down: ['KeyS', 'ArrowDown'],
        jump: ['Space'],
        attack: ['KeyJ'],
        dash: ['KeyK', 'ShiftLeft', 'ShiftRight'],
        focus: ['KeyU'],
        spell: ['KeyL'],
        tag: ['KeyR', 'KeyV'],
        potion: ['KeyQ'],
        interact: ['KeyE', 'KeyF'],
        inventory: ['Tab', 'KeyI']
      }
    }
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  var config = {
    preset: 'hk_arrows',
    upAsJump: false,
    bindings: clone(PRESETS.hk_arrows.bindings)
  };

  var CODE_MAP = {};
  var KEY_MAP = {};
  var KEYCODE_MAP = {};

  function rebuildMaps() {
    CODE_MAP = Object.assign({}, FIXED_CODE_MAP);
    KEY_MAP = Object.assign({}, FIXED_KEY_MAP);
    KEYCODE_MAP = Object.assign({}, FIXED_KEYCODE_MAP);

    REBINDABLE_ACTIONS.forEach(function (action) {
      var list = (config.bindings && config.bindings[action]) || [];
      list.forEach(function (code) {
        if (!CODE_MAP[code]) CODE_MAP[code] = action;
        var info = CODE_INFO[code];
        if (info) {
          (info.keys || []).forEach(function (k) {
            if (!KEY_MAP[k]) KEY_MAP[k] = action;
          });
          if (info.kc && !KEYCODE_MAP[info.kc]) KEYCODE_MAP[info.kc] = action;
        }
      });
    });
  }

  function loadConfig() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          var presetId = (parsed.preset === 'wasd_jkl' || parsed.preset === 'custom') ? parsed.preset : 'hk_arrows';
          var base = presetId === 'wasd_jkl' ? clone(PRESETS.wasd_jkl.bindings) : clone(PRESETS.hk_arrows.bindings);
          if (parsed.bindings && typeof parsed.bindings === 'object') {
            REBINDABLE_ACTIONS.forEach(function (a) {
              if (Array.isArray(parsed.bindings[a]) && parsed.bindings[a].length) {
                base[a] = parsed.bindings[a].filter(function (c) { return typeof c === 'string' && !FIXED_CODE_MAP[c]; });
              }
            });
          }
          config = {
            preset: presetId,
            upAsJump: Boolean(parsed.upAsJump),
            bindings: base
          };
        }
      }
    } catch (e) {}
    rebuildMaps();
  }

  var configChangeCallbacks = [];
  function notifyConfigChange() {
    configChangeCallbacks.forEach(function (cb) {
      try { cb(getConfig()); } catch (e) {}
    });
  }

  function saveConfig() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (e) {}
    rebuildMaps();
    notifyConfigChange();
  }

  function getConfig() {
    return clone(config);
  }

  function getCodeLabel(code) {
    if (CODE_INFO[code]) return CODE_INFO[code].label;
    if (typeof code === 'string') {
      return code.replace(/^Key/, '').replace(/^Digit/, '');
    }
    return '?';
  }

  function getBindingLabel(action, maxKeys) {
    var list = (config.bindings && config.bindings[action]) || [];
    var seen = {};
    var labels = [];
    for (var i = 0; i < list.length; i++) {
      var lbl = getCodeLabel(list[i]);
      if (lbl === 'RShift') lbl = 'Shift';
      if (lbl === 'RCtrl') lbl = 'Ctrl';
      if (lbl === 'RAlt') lbl = 'Alt';
      if (!seen[lbl]) {
        seen[lbl] = true;
        labels.push(lbl);
      }
      if (maxKeys && labels.length >= maxKeys) break;
    }
    if (action === 'interact' && !config.upAsJump) {
      var upLbl = getBindingLabel('up', 1);
      if (upLbl && !seen[upLbl]) labels.unshift(upLbl);
    }
    return labels.slice(0, maxKeys || 2).join(' · ');
  }

  function applyPreset(presetId) {
    var p = PRESETS[presetId];
    if (!p) return false;
    config.preset = p.id;
    config.bindings = clone(p.bindings);
    keySources = {};
    saveConfig();
    return true;
  }

  function setUpAsJump(flag) {
    config.upAsJump = Boolean(flag);
    saveConfig();
  }

  var rebindState = null; // { action, onFinish }

  function startRebind(action, onFinish) {
    if (REBINDABLE_ACTIONS.indexOf(action) === -1) return false;
    rebindState = { action: action, onFinish: onFinish };
    return true;
  }

  function cancelRebind() {
    var prev = rebindState;
    rebindState = null;
    if (prev && typeof prev.onFinish === 'function') prev.onFinish(null, true);
  }

  function isRebinding() {
    return rebindState !== null;
  }

  function bindKeyToAction(action, code) {
    if (!code || FIXED_CODE_MAP[code] || code === 'Unidentified') return false;
    // 다른 조작 키와 충돌 시 기존 액션에서 제거
    REBINDABLE_ACTIONS.forEach(function (a) {
      if (a === action) return;
      var arr = config.bindings[a] || [];
      var idx = arr.indexOf(code);
      if (idx >= 0) {
        arr.splice(idx, 1);
        config.bindings[a] = arr;
      }
    });
    config.bindings[action] = [code];
    config.preset = 'custom';
    keySources = {};
    saveConfig();
    return true;
  }

  var PREVENT_ACTIONS = {
    left: true, right: true, up: true, down: true,
    jump: true, inventory: true
  };

  var keySources = {};      // token -> action
  var touchSources = {};    // pointerId -> action
  var gamepadSources = {};  // action -> true
  var connectedPadName = '';
  var gamepadCallbacks = [];
  var padPointerIds = {};
  var prevDown = {};
  var state = {};
  var buttonEls = {};
  var anyActionCallback = null;
  var hardwareKeyCallback = null;
  var focusChangeCallback = null;
  var hasHardwareKey = false;
  var modalLocked = false;
  var canvasEl = null;

  ACTIONS.forEach(function (a) {
    prevDown[a] = false;
    state[a] = { down: false, pressed: false, released: false };
  });

  function resolveAction(e) {
    if (!e) return null;
    if (e.code && CODE_MAP[e.code]) return CODE_MAP[e.code];
    if (e.key) {
      var k = String(e.key).toLowerCase();
      if (KEY_MAP[k]) return KEY_MAP[k];
    }
    var kc = e.keyCode || e.which || 0;
    if (kc && KEYCODE_MAP[kc]) return KEYCODE_MAP[kc];
    return null;
  }

  function makeToken(e, action) {
    if (e && e.code && e.code !== 'Unidentified') return 'c:' + e.code;
    var kc = (e && (e.keyCode || e.which)) || 0;
    if (kc) return 'kc:' + kc;
    if (e && e.key) return 'k:' + String(e.key).toLowerCase();
    return 'a:' + action;
  }

  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
  }

  function isActionDownRaw(action) {
    var k;
    for (k in keySources) {
      if (Object.prototype.hasOwnProperty.call(keySources, k) && keySources[k] === action) {
        return true;
      }
    }
    for (k in touchSources) {
      if (Object.prototype.hasOwnProperty.call(touchSources, k) && touchSources[k] === action) {
        return true;
      }
    }
    if (gamepadSources[action]) return true;
    return false;
  }

  function isActionDown(action) {
    if (modalLocked && !MODAL_ALLOWED[action]) return false;
    if (action === 'jump') {
      return isActionDownRaw('jump') || (config.upAsJump && isActionDownRaw('up'));
    }
    return isActionDownRaw(action);
  }

  function syncButtonVisuals() {
    ACTIONS.forEach(function (action) {
      var el = buttonEls[action];
      if (!el) return;
      el.classList.toggle('is-pressed', isActionDown(action));
    });
  }

  function triggerAnyAction() {
    if (AjunGame.Sound) AjunGame.Sound.unlock();
    if (typeof anyActionCallback === 'function') anyActionCallback();
  }

  function handleKeyDown(e) {
    if (e.__ajunHandled) return;

    // 클릭-투-리바인드 대기 모드
    if (rebindState) {
      e.__ajunHandled = true;
      if (e.cancelable) e.preventDefault();
      if (e.code === 'Escape' || (e.key && String(e.key).toLowerCase() === 'escape')) {
        cancelRebind();
        return;
      }
      var rb = rebindState;
      if (bindKeyToAction(rb.action, e.code)) {
        rebindState = null;
        if (typeof rb.onFinish === 'function') rb.onFinish(e.code, false);
      }
      return;
    }

    if (isTypingTarget(e.target)) return;
    var action = resolveAction(e);
    if (!action) return;

    e.__ajunHandled = true;
    if (PREVENT_ACTIONS[action] || (action === 'attack' && e.code === 'Enter')) {
      if (e.cancelable) e.preventDefault();
    }

    if (document.activeElement && document.activeElement.tagName === 'BUTTON' && action !== 'cancel') {
      document.activeElement.blur();
    }

    if (!hasHardwareKey) {
      hasHardwareKey = true;
      if (typeof hardwareKeyCallback === 'function') hardwareKeyCallback();
    }

    if (!modalLocked || MODAL_ALLOWED[action]) {
      triggerAnyAction();
    }

    var token = makeToken(e, action);
    keySources[token] = action;
    syncButtonVisuals();
  }

  function handleKeyUp(e) {
    if (e.__ajunHandled) return;
    var action = resolveAction(e);
    if (!action) return;
    e.__ajunHandled = true;

    var token = makeToken(e, action);
    if (keySources[token]) {
      delete keySources[token];
    }
    // 한글 IME 전환 중 code/key가 달라져도 키가 안 빠지는 현상 방지
    Object.keys(keySources).forEach(function (k) {
      if (keySources[k] === action) delete keySources[k];
    });
    syncButtonVisuals();
  }

  function clearAllInputs() {
    keySources = {};
    touchSources = {};
    gamepadSources = {};
    padPointerIds = {};
    syncButtonVisuals();
  }

  function focusGame() {
    try {
      window.focus();
      if (canvasEl && canvasEl.focus) {
        canvasEl.focus({ preventScroll: true });
      }
    } catch (err) {}
    if (typeof focusChangeCallback === 'function') {
      focusChangeCallback(document.hasFocus ? document.hasFocus() : true);
    }
  }

  function setModalLocked(locked) {
    modalLocked = Boolean(locked);
    if (modalLocked) {
      keySources = {};
      touchSources = {};
      padPointerIds = {};
      syncButtonVisuals();
    } else {
      cancelRebind();
      focusGame();
    }
  }

  function bindActionButton(el, action) {
    if (!el) return;
    buttonEls[action] = el;

    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (el.setPointerCapture) {
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      triggerAnyAction();
      touchSources[e.pointerId] = action;
      syncButtonVisuals();
    }, { passive: false });

    function release(e) {
      if (touchSources[e.pointerId] === action) {
        delete touchSources[e.pointerId];
        syncButtonVisuals();
      }
    }
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindMovePad(padEl, leftEl, rightEl) {
    if (!padEl) return;
    buttonEls.left = leftEl;
    buttonEls.right = rightEl;

    function dirFromEvent(e) {
      var rect = padEl.getBoundingClientRect();
      var midX = rect.left + rect.width / 2;
      return e.clientX < midX ? 'left' : 'right';
    }

    padEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (padEl.setPointerCapture) {
        try { padEl.setPointerCapture(e.pointerId); } catch (err) {}
      }
      triggerAnyAction();
      padPointerIds[e.pointerId] = true;
      touchSources[e.pointerId] = dirFromEvent(e);
      syncButtonVisuals();
    }, { passive: false });

    padEl.addEventListener('pointermove', function (e) {
      if (!padPointerIds[e.pointerId]) return;
      e.preventDefault();
      var nextDir = dirFromEvent(e);
      if (touchSources[e.pointerId] !== nextDir) {
        touchSources[e.pointerId] = nextDir;
        syncButtonVisuals();
      }
    }, { passive: false });

    function release(e) {
      if (padPointerIds[e.pointerId]) {
        delete padPointerIds[e.pointerId];
        delete touchSources[e.pointerId];
        syncButtonVisuals();
      }
    }
    padEl.addEventListener('pointerup', release);
    padEl.addEventListener('pointercancel', release);
    padEl.addEventListener('lostpointercapture', release);
    padEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function init(options) {
    options = options || {};
    anyActionCallback = options.onFirstAction || null;
    hardwareKeyCallback = options.onHardwareKey || null;
    focusChangeCallback = options.onFocusChange || null;
    canvasEl = document.getElementById('game-canvas');

    if (canvasEl) {
      canvasEl.setAttribute('tabindex', '0');
      canvasEl.addEventListener('pointerdown', function () {
        if (!modalLocked) focusGame();
      });
      canvasEl.addEventListener('click', function () {
        if (!modalLocked) focusGame();
      });
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true, passive: false });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    document.addEventListener('keydown', handleKeyDown, { capture: true, passive: false });
    document.addEventListener('keyup', handleKeyUp, { capture: true });

    window.addEventListener('focus', function () {
      if (typeof focusChangeCallback === 'function') focusChangeCallback(true);
    });
    window.addEventListener('blur', function () {
      clearAllInputs();
      if (typeof focusChangeCallback === 'function') focusChangeCallback(false);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearAllInputs();
    });

    bindActionButton(document.getElementById('btn-attack'), 'attack');
    bindActionButton(document.getElementById('btn-jump'), 'jump');
    bindActionButton(document.getElementById('btn-dash'), 'dash');
    bindActionButton(document.getElementById('btn-spell'), 'spell');
    bindActionButton(document.getElementById('btn-tag'), 'tag');
    bindActionButton(document.getElementById('btn-focus'), 'focus');
    bindMovePad(
      document.getElementById('move-pad'),
      document.getElementById('btn-left'),
      document.getElementById('btn-right')
    );

    window.addEventListener('gamepadconnected', function (e) {
      var nm = (e.gamepad && e.gamepad.id) || '게임패드';
      if (connectedPadName !== nm) {
        connectedPadName = nm;
        gamepadCallbacks.forEach(function (cb) { try { cb(nm, true); } catch (err) {} });
      }
    });
    window.addEventListener('gamepaddisconnected', function () {
      connectedPadName = '';
      gamepadSources = {};
      gamepadCallbacks.forEach(function (cb) { try { cb('', false); } catch (err) {} });
    });

    setTimeout(focusGame, 150);
  }

  function pollGamepads() {
    var next = {};
    var gp = null;
    try {
      var pads = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
      for (var i = 0; i < (pads ? pads.length : 0); i++) {
        if (pads[i] && pads[i].connected !== false) { gp = pads[i]; break; }
      }
    } catch (e) { gp = null; }

    var name = gp ? (gp.id || '게임패드') : '';
    if (name !== connectedPadName) {
      connectedPadName = name;
      gamepadCallbacks.forEach(function (cb) { try { cb(name, Boolean(name)); } catch (err) {} });
    }
    if (!gp) {
      gamepadSources = next;
      return;
    }
    var btns = gp.buttons || [];
    var axes = gp.axes || [];
    function bDown(idx) {
      var b = btns[idx];
      return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)));
    }
    var ax = axes[0] || 0;
    var ay = axes[1] || 0;
    if (ax < -0.28 || bDown(14)) next.left = true;
    if (ax > 0.28 || bDown(15)) next.right = true;
    if (ay < -0.28 || bDown(12)) next.up = true;
    if (ay > 0.28 || bDown(13)) next.down = true;
    if (bDown(0)) next.jump = true;
    if (bDown(2)) next.attack = true;
    if (bDown(1) || bDown(7)) next.dash = true;
    if (bDown(3)) next.spell = true;
    if (bDown(4) || bDown(6)) next.focus = true;
    if (bDown(5)) next.potion = true;
    if (bDown(9)) next.pause = true;
    if (bDown(8)) next.inventory = true;

    if (modalLocked) {
      if (bDown(14)) next.choice1 = true;
      if (bDown(13) || bDown(0)) next.choice2 = true;
      if (bDown(15)) next.choice3 = true;
      if (bDown(1)) next.cancel = true;
    }
    gamepadSources = next;
  }

  function rumble(strong, weak, durationMs) {
    if (AjunGame.Comfort && AjunGame.Comfort.isRumbleEnabled && !AjunGame.Comfort.isRumbleEnabled()) return;
    try {
      var pads = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
      for (var i = 0; i < (pads ? pads.length : 0); i++) {
        var gp = pads[i];
        if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
          gp.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: durationMs || 90,
            strongMagnitude: Math.max(0, Math.min(1, strong || 0.35)),
            weakMagnitude: Math.max(0, Math.min(1, weak || 0.2))
          });
          break;
        }
      }
    } catch (e) {}
  }

  function update() {
    pollGamepads();
    ACTIONS.forEach(function (action) {
      var down = isActionDown(action);
      state[action].down = down;
      state[action].pressed = down && !prevDown[action];
      state[action].released = !down && prevDown[action];
      prevDown[action] = down;
    });
    return state;
  }

  loadConfig();

  return {
    PRESETS: PRESETS,
    REBINDABLE_ACTIONS: REBINDABLE_ACTIONS,
    init: init,
    update: update,
    focusGame: focusGame,
    setModalLocked: setModalLocked,
    resolveAction: resolveAction,
    handleKeyDown: handleKeyDown,
    handleKeyUp: handleKeyUp,
    getState: function () { return state; },
    clear: clearAllInputs,
    hasHardwareKey: function () { return hasHardwareKey; },
    hasGamepad: function () { return Boolean(connectedPadName); },
    getGamepadName: function () { return connectedPadName; },
    onGamepadChange: function (cb) { if (typeof cb === 'function') gamepadCallbacks.push(cb); },
    rumble: rumble,
    getConfig: getConfig,
    getCodeLabel: getCodeLabel,
    getBindingLabel: getBindingLabel,
    applyPreset: applyPreset,
    setUpAsJump: setUpAsJump,
    startRebind: startRebind,
    cancelRebind: cancelRebind,
    isRebinding: isRebinding,
    bindKeyToAction: bindKeyToAction,
    onConfigChange: function (cb) { if (typeof cb === 'function') configChangeCallbacks.push(cb); }
  };
})();
