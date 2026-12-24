/**
 * 입력 매니저 — 아이패드 멀티터치 + 매직키보드 완벽 호환
 * - e.code → e.key(영문·한글 두벌식 자모·iOS UIKeyInput*Arrow) → e.keyCode 3중 판별
 * - window/document 캡처 단계 동시 등록(중복 방지)으로 Safari/iframe 키 누락 해결
 * - 4방향 공격(좌/우/위/공중 아래 포고), 회피, 이데아 필살기(U/C), 집중 회복(Q/H) 지원
 * - 모달이 열려 있을 때 이동/공격은 잠그고 ESC · 1/2/3 단축키만 동작합니다.
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Input = (function () {
  var ACTIONS = [
    'left', 'right', 'up', 'down',
    'jump', 'attack', 'dash', 'spell', 'focus',
    'interact', 'inventory', 'potion', 'cancel',
    'choice1', 'choice2', 'choice3'
  ];

  var MODAL_ALLOWED = { cancel: true, choice1: true, choice2: true, choice3: true, inventory: true };

  var CODE_MAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    Space: 'jump',
    KeyJ: 'attack',
    KeyZ: 'attack',
    Enter: 'attack',
    NumpadEnter: 'attack',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
    KeyK: 'dash',
    KeyX: 'dash',
    KeyU: 'spell',
    KeyC: 'spell',
    KeyQ: 'focus',
    KeyH: 'focus',
    KeyE: 'interact',
    KeyF: 'interact',
    KeyI: 'inventory',
    Tab: 'inventory',
    KeyP: 'potion',
    Escape: 'cancel',
    Digit1: 'choice1',
    Digit2: 'choice2',
    Digit3: 'choice3'
  };

  var KEY_MAP = {
    arrowleft: 'left',
    uikeyinputleftarrow: 'left',
    a: 'left',
    'ㅁ': 'left',
    arrowright: 'right',
    uikeyinputrightarrow: 'right',
    d: 'right',
    'ㅇ': 'right',
    arrowup: 'up',
    uikeyinputuparrow: 'up',
    w: 'up',
    'ㅈ': 'up',
    'ㅉ': 'up',
    arrowdown: 'down',
    uikeyinputdownarrow: 'down',
    s: 'down',
    'ㄴ': 'down',
    ' ': 'jump',
    spacebar: 'jump',
    space: 'jump',
    j: 'attack',
    'ㅓ': 'attack',
    z: 'attack',
    'ㅋ': 'attack',
    enter: 'attack',
    shift: 'dash',
    k: 'dash',
    'ㅏ': 'dash',
    x: 'dash',
    'ㅌ': 'dash',
    u: 'spell',
    'ㅕ': 'spell',
    c: 'spell',
    'ㅊ': 'spell',
    q: 'focus',
    'ㅂ': 'focus',
    'ㅃ': 'focus',
    h: 'focus',
    'ㅗ': 'focus',
    e: 'interact',
    'ㄷ': 'interact',
    'ㄸ': 'interact',
    f: 'interact',
    'ㄹ': 'interact',
    i: 'inventory',
    'ㅑ': 'inventory',
    tab: 'inventory',
    p: 'potion',
    'ㅔ': 'potion',
    'ㅖ': 'potion',
    escape: 'cancel',
    esc: 'cancel',
    '1': 'choice1',
    '2': 'choice2',
    '3': 'choice3'
  };

  var KEYCODE_MAP = {
    37: 'left',
    65: 'left',
    39: 'right',
    68: 'right',
    38: 'up',
    87: 'up',
    40: 'down',
    83: 'down',
    32: 'jump',
    74: 'attack',
    90: 'attack',
    13: 'attack',
    16: 'dash',
    75: 'dash',
    88: 'dash',
    85: 'spell',
    67: 'spell',
    81: 'focus',
    72: 'focus',
    69: 'interact',
    70: 'interact',
    73: 'inventory',
    9: 'inventory',
    80: 'potion',
    27: 'cancel',
    49: 'choice1',
    50: 'choice2',
    51: 'choice3'
  };

  var PREVENT_ACTIONS = {
    left: true, right: true, up: true, down: true,
    jump: true, inventory: true
  };

  var keySources = {};      // token -> action
  var touchSources = {};    // pointerId -> action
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
    return false;
  }

  function isActionDown(action) {
    if (modalLocked && !MODAL_ALLOWED[action]) return false;
    // W / 위쪽 화살표는 점프와 위 방향 판정을 모두 겸함!
    if (action === 'jump') {
      return isActionDownRaw('jump') || isActionDownRaw('up');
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
      // 모달 오픈 시 이동 키 잔존 제거
      keySources = {};
      touchSources = {};
      padPointerIds = {};
      syncButtonVisuals();
    } else {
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
      // preventDefault() 호출하지 않음 -> iPadOS iframe/Safari 키보드 포커스 정상 획득!
      canvasEl.addEventListener('pointerdown', function () {
        if (!modalLocked) focusGame();
      });
      canvasEl.addEventListener('click', function () {
        if (!modalLocked) focusGame();
      });
    }

    // window + document 양쪽 capture 리스너 등록으로 키 이벤트 누락 방지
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
    bindActionButton(document.getElementById('btn-focus'), 'focus');
    bindMovePad(
      document.getElementById('move-pad'),
      document.getElementById('btn-left'),
      document.getElementById('btn-right')
    );

    setTimeout(focusGame, 150);
  }

  function update() {
    ACTIONS.forEach(function (action) {
      var down = isActionDown(action);
      state[action].down = down;
      state[action].pressed = down && !prevDown[action];
      state[action].released = !down && prevDown[action];
      prevDown[action] = down;
    });
    return state;
  }

  return {
    init: init,
    update: update,
    focusGame: focusGame,
    setModalLocked: setModalLocked,
    resolveAction: resolveAction,
    handleKeyDown: handleKeyDown,
    handleKeyUp: handleKeyUp,
    getState: function () { return state; },
    clear: clearAllInputs,
    hasHardwareKey: function () { return hasHardwareKey; }
  };
})();
