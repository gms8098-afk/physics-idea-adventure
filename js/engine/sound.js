/**
 * Web Audio API 효과음 + 동화풍 프로시저럴 BGM 엔진
 * 외부 MP3 없이도 오르골·하프 느낌의 은은한 배경음악과 찰진 전투 효과음을 들려줍니다.
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Sound = (function () {
  var ctx = null;
  var muted = false;
  var STORAGE_MUTE_KEY = 'ajun_game_muted_v1';
  var bgmTimer = null;
  var bgmMode = 'basecamp';
  var bgmStep = 0;

  try {
    muted = localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
  } catch (e) {
    muted = false;
  }

  var SCALES = {
    title: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0],
    basecamp: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 220.0, 293.66],
    stage: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
    boss: [196.0, 233.08, 293.66, 311.13, 293.66, 233.08, 196.0, 261.63]
  };

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(opts) {
    var ac = ensureContext();
    if (!ac) return;
    var now = ac.currentTime + (opts.delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freqStart, now);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + opts.duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.volume || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + opts.duration + 0.03);
  }

  function playNoiseBurst(duration, volume, filterFreq) {
    var ac = ensureContext();
    if (!ac) return;
    var sampleRate = ac.sampleRate;
    var length = Math.max(1, Math.floor(sampleRate * duration));
    var buffer = ac.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.09, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  function tickBgm() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var notes = SCALES[bgmMode] || SCALES.basecamp;
    var freq = notes[bgmStep % notes.length];
    var isBoss = bgmMode === 'boss';
    playTone({
      type: isBoss ? 'triangle' : 'sine',
      freqStart: freq,
      duration: isBoss ? 0.24 : 0.62,
      volume: isBoss ? 0.036 : 0.028
    });
    if (bgmStep % 4 === 0) {
      playTone({
        type: 'triangle',
        freqStart: freq * 0.5,
        duration: isBoss ? 0.42 : 0.9,
        volume: isBoss ? 0.032 : 0.02
      });
    }
    bgmStep += 1;
  }

  function startBgmLoop() {
    if (bgmTimer) clearInterval(bgmTimer);
    var ms = bgmMode === 'boss' ? 270 : (bgmMode === 'stage' ? 430 : 620);
    bgmTimer = setInterval(tickBgm, ms);
  }

  function setMusicMode(mode) {
    if (mode === bgmMode && bgmTimer) return;
    bgmMode = mode || 'basecamp';
    if (ctx && !muted) startBgmLoop();
  }

  return {
    unlock: function () {
      var ac = ensureContext();
      if (ac && !bgmTimer) startBgmLoop();
    },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem(STORAGE_MUTE_KEY, String(muted)); } catch (e) {}
      if (!muted) {
        this.unlock();
        this.ui();
      }
      return muted;
    },
    setMusicMode: setMusicMode,
    jump: function () { playTone({ type: 'triangle', freqStart: 290, freqEnd: 590, duration: 0.13, volume: 0.11 }); },
    land: function () { playTone({ type: 'sine', freqStart: 125, freqEnd: 65, duration: 0.08, volume: 0.08 }); },
    attack: function (comboStep) {
      var pitch = comboStep === 2 ? 540 : comboStep === 1 ? 450 : 380;
      playNoiseBurst(0.11, 0.1, pitch * 2.1);
      playTone({ type: 'sawtooth', freqStart: pitch, freqEnd: pitch * 0.42, duration: 0.1, volume: 0.065 });
    },
    pogo: function () {
      playTone({ type: 'triangle', freqStart: 420, freqEnd: 880, duration: 0.12, volume: 0.12 });
      playNoiseBurst(0.06, 0.08, 2200);
    },
    hit: function () {
      playTone({ type: 'square', freqStart: 220, freqEnd: 90, duration: 0.08, volume: 0.09 });
      playNoiseBurst(0.06, 0.08, 1500);
    },
    crit: function () {
      playTone({ type: 'triangle', freqStart: 580, freqEnd: 1120, duration: 0.13, volume: 0.13 });
      playTone({ type: 'sawtooth', freqStart: 280, freqEnd: 110, duration: 0.11, volume: 0.07 });
    },
    dash: function () {
      playNoiseBurst(0.15, 0.11, 1650);
      playTone({ type: 'sine', freqStart: 660, freqEnd: 240, duration: 0.15, volume: 0.08 });
    },
    focusStart: function () { playTone({ type: 'sine', freqStart: 320, freqEnd: 460, duration: 0.25, volume: 0.05 }); },
    focusHeal: function () {
      playTone({ type: 'triangle', freqStart: 523, freqEnd: 659, duration: 0.14, volume: 0.11 });
      playTone({ type: 'triangle', freqStart: 784, freqEnd: 1046, duration: 0.22, volume: 0.11, delay: 0.08 });
    },
    spell: function () {
      playNoiseBurst(0.22, 0.13, 1100);
      playTone({ type: 'sawtooth', freqStart: 260, freqEnd: 740, duration: 0.22, volume: 0.09 });
    },
    coin: function () {
      playTone({ type: 'sine', freqStart: 988, freqEnd: 1318, duration: 0.11, volume: 0.08 });
    },
    star: function () {
      playTone({ type: 'triangle', freqStart: 659, freqEnd: 988, duration: 0.14, volume: 0.1 });
      playTone({ type: 'triangle', freqStart: 1318, freqEnd: 1568, duration: 0.16, volume: 0.08, delay: 0.07 });
    },
    gem: function () {
      playTone({ type: 'sine', freqStart: 784, freqEnd: 1175, duration: 0.18, volume: 0.1 });
    },
    potion: function () {
      playTone({ type: 'sine', freqStart: 420, freqEnd: 780, duration: 0.16, volume: 0.11 });
    },
    craft: function () {
      playTone({ type: 'triangle', freqStart: 440, freqEnd: 880, duration: 0.12, volume: 0.12 });
      playTone({ type: 'triangle', freqStart: 660, freqEnd: 1320, duration: 0.18, volume: 0.12, delay: 0.09 });
    },
    upgrade: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.18, volume: 0.09, delay: i * 0.06 });
      });
    },
    boonOpen: function () {
      [392, 494, 587, 784].forEach(function (f, i) {
        playTone({ type: 'sine', freqStart: f, duration: 0.28, volume: 0.08, delay: i * 0.07 });
      });
    },
    boonPick: function () {
      [587, 784, 1174].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.22, volume: 0.11, delay: i * 0.06 });
      });
    },
    doorOpen: function () {
      playTone({ type: 'triangle', freqStart: 220, freqEnd: 440, duration: 0.26, volume: 0.11 });
    },
    monsterDie: function () {
      playTone({ type: 'square', freqStart: 290, freqEnd: 110, duration: 0.14, volume: 0.09 });
      playNoiseBurst(0.11, 0.08, 1200);
    },
    playerHurt: function () {
      playTone({ type: 'sawtooth', freqStart: 190, freqEnd: 78, duration: 0.22, volume: 0.12 });
    },
    deathDefiance: function () {
      [330, 440, 659, 880].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.32, volume: 0.13, delay: i * 0.07 });
      });
    },
    bossIntro: function () {
      playTone({ type: 'sawtooth', freqStart: 146, freqEnd: 110, duration: 0.45, volume: 0.1 });
      playTone({ type: 'triangle', freqStart: 220, freqEnd: 146, duration: 0.5, volume: 0.09, delay: 0.22 });
    },
    bossSlam: function () {
      playTone({ type: 'sine', freqStart: 110, freqEnd: 42, duration: 0.28, volume: 0.16 });
      playNoiseBurst(0.2, 0.12, 420);
    },
    bossDefeat: function () {
      [392, 523, 659, 784, 1046].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.35, volume: 0.12, delay: i * 0.09 });
      });
    },
    ui: function () {
      playTone({ type: 'triangle', freqStart: 540, freqEnd: 720, duration: 0.07, volume: 0.07 });
    }
  };
})();
