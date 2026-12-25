/**
 * Web Audio API 멀티 레이어 효과음 + 4성부 프로시저럴 BGM 엔진
 * - masterGain -> DynamicsCompressorNode 체인으로 과밀 전투에서도 클리핑 제로
 * - basecamp(오르골/패드) / stage(마림바/리듬) / boss(오스티나토/브라스) / boss_p2(고속 2페이즈)
 * - 콤보 피치 상승 타격음, 컵헤드식 패리 벨, 완벽 회피 슬로모 스윕, 차지 강타, 그로기, 클리어 팡파르
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Sound = (function () {
  var ctx = null;
  var masterGain = null;
  var bgmGain = null;
  var bgmFilter = null;
  var sfxGain = null;
  var compressor = null;
  var muted = false;
  var STORAGE_MUTE_KEY = 'ajun_game_muted_v1';
  var STORAGE_VOL_KEY = 'ajun_audio_prefs_v1';
  var volumes = { master: 0.85, bgm: 0.72, sfx: 0.85 };
  var bgmTimer = null;
  var bgmMode = 'basecamp';
  var bgmStep = 0;

  try {
    muted = localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
    var rawVol = localStorage.getItem(STORAGE_VOL_KEY);
    if (rawVol) {
      var pv = JSON.parse(rawVol);
      if (pv && typeof pv === 'object') {
        if (typeof pv.master === 'number') volumes.master = Math.max(0, Math.min(1, pv.master));
        if (typeof pv.bgm === 'number') volumes.bgm = Math.max(0, Math.min(1, pv.bgm));
        if (typeof pv.sfx === 'number') volumes.sfx = Math.max(0, Math.min(1, pv.sfx));
      }
    }
  } catch (e) {
    muted = false;
  }

  function applyVolumes() {
    if (!ctx) return;
    if (masterGain) masterGain.gain.value = muted ? 0 : volumes.master;
    if (bgmGain) bgmGain.gain.value = volumes.bgm;
    if (sfxGain) sfxGain.gain.value = volumes.sfx;
  }

  function saveVolumes() {
    try { localStorage.setItem(STORAGE_VOL_KEY, JSON.stringify(volumes)); } catch (e) {}
    applyVolumes();
  }

  var SCALES = {
    title: [261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 493.88, 440.0, 392.0, 329.63],
    basecamp: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66, 261.63, 329.63, 392.0, 440.0, 523.25, 493.88, 392.0, 329.63],
    stage_meadow: [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 349.23, 440.0, 523.25, 587.33, 659.25, 587.33, 440.0, 392.0],
    stage_canyon: [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 261.63, 246.94, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    stage_frost: [349.23, 440.0, 493.88, 659.25, 587.33, 493.88, 440.0, 392.0, 349.23, 440.0, 523.25, 659.25, 698.46, 659.25, 523.25, 440.0],
    stage_neon: [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0, 392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 440.0],
    boss: [196.0, 233.08, 293.66, 311.13, 293.66, 233.08, 196.0, 261.63, 196.0, 233.08, 293.66, 349.23, 311.13, 293.66, 261.63, 233.08],
    boss_p2: [233.08, 293.66, 349.23, 392.0, 349.23, 311.13, 293.66, 233.08, 261.63, 311.13, 392.0, 466.16, 392.0, 349.23, 311.13, 293.66]
  };
  var BASS_LINES = {
    basecamp: [130.81, 130.81, 110.0, 146.83],
    stage_meadow: [146.83, 174.61, 130.81, 196.0],
    stage_canyon: [110.0, 130.81, 146.83, 98.0],
    stage_frost: [174.61, 164.81, 146.83, 130.81],
    stage_neon: [164.81, 196.0, 146.83, 220.0],
    boss: [98.0, 98.0, 116.54, 130.81],
    boss_p2: [98.0, 116.54, 130.81, 146.83]
  };
  var PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.value = 2800;
      bgmFilter.Q.value = 0.7;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;

      bgmGain.connect(bgmFilter);
      bgmFilter.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function getOutNode(ac, bus) {
    if (bus === 'bgm' && bgmGain) return bgmGain;
    if (sfxGain) return sfxGain;
    return masterGain || ac.destination;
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
    gain.gain.linearRampToValueAtTime(opts.volume || 0.12, now + (opts.attack || 0.012));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);
    osc.connect(gain);
    gain.connect(getOutNode(ac, opts.bus));
    osc.start(now);
    osc.stop(now + opts.duration + 0.04);
  }

  function playNoiseBurst(duration, volume, filterFreq, delay, filterType, bus) {
    var ac = ensureContext();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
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
    filter.type = filterType || 'bandpass';
    filter.frequency.value = filterFreq || 900;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(getOutNode(ac, bus));
    src.start(now);
  }

  function tickBgm() {
    if (muted || !ctx || ctx.state !== 'running') return;
    var notes = SCALES[bgmMode] || SCALES.basecamp;
    var bass = BASS_LINES[bgmMode] || BASS_LINES.basecamp;
    var step = bgmStep;
    var freq = notes[step % notes.length];
    var bassFreq = bass[Math.floor(step / 4) % bass.length];

    if (bgmMode === 'basecamp' || bgmMode === 'title') {
      playTone({ bus: 'bgm', type: 'sine', freqStart: freq, duration: 0.56, volume: 0.036 });
      if (step % 2 === 0) {
        playTone({ bus: 'bgm', type: 'triangle', freqStart: freq * 2, duration: 0.24, volume: 0.011, delay: 0.06 });
      }
      if (step % 4 === 0) {
        playTone({ bus: 'bgm', type: 'sine', freqStart: bassFreq, duration: 1.5, volume: 0.028, attack: 0.08 });
        playTone({ bus: 'bgm', type: 'sine', freqStart: bassFreq * 1.5, duration: 1.4, volume: 0.016, attack: 0.09 });
      }
    } else if (bgmMode === 'stage_meadow') {
      playTone({ bus: 'bgm', type: 'triangle', freqStart: freq, duration: 0.22, volume: 0.04, attack: 0.006 });
      if (step % 2 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: freq * 1.25, duration: 0.14, volume: 0.015, delay: 0.19 });
      if (step % 2 === 0) playTone({ bus: 'bgm', type: 'triangle', freqStart: bassFreq, duration: 0.25, volume: 0.032 });
      if (step % 4 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: 120, freqEnd: 46, duration: 0.09, volume: 0.032 });
      else if (step % 2 === 1) playNoiseBurst(0.035, 0.02, 4200, 0, 'highpass', 'bgm');
    } else if (bgmMode === 'stage_canyon') {
      playTone({ bus: 'bgm', type: 'sawtooth', freqStart: freq, duration: 0.17, volume: 0.026, attack: 0.005 });
      if (step % 2 === 0) playTone({ bus: 'bgm', type: 'triangle', freqStart: bassFreq, duration: 0.24, volume: 0.038 });
      if (step % 4 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: 135, freqEnd: 48, duration: 0.11, volume: 0.04 });
      else if (step % 4 === 2) playNoiseBurst(0.06, 0.026, 1600, 0, 'bandpass', 'bgm');
    } else if (bgmMode === 'stage_frost') {
      playTone({ bus: 'bgm', type: 'sine', freqStart: freq, duration: 0.42, volume: 0.034, attack: 0.02 });
      if (step % 2 === 0) playTone({ bus: 'bgm', type: 'triangle', freqStart: freq * 2, duration: 0.28, volume: 0.012, delay: 0.08 });
      if (step % 4 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: bassFreq, duration: 1.2, volume: 0.028, attack: 0.1 });
    } else if (bgmMode === 'stage_neon') {
      playTone({ bus: 'bgm', type: 'square', freqStart: freq, duration: 0.15, volume: 0.022, attack: 0.004 });
      if (step % 2 === 0) playTone({ bus: 'bgm', type: 'triangle', freqStart: freq * 1.5, duration: 0.14, volume: 0.016, delay: 0.09 });
      playTone({ bus: 'bgm', type: 'sawtooth', freqStart: bassFreq, duration: 0.18, volume: 0.025 });
      if (step % 4 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: 145, freqEnd: 44, duration: 0.1, volume: 0.042 });
      else if (step % 2 === 1) playNoiseBurst(0.04, 0.024, 3800, 0, 'highpass', 'bgm');
    } else {
      var p2 = bgmMode === 'boss_p2';
      playTone({ bus: 'bgm', type: p2 ? 'sawtooth' : 'triangle', freqStart: freq, duration: p2 ? 0.14 : 0.2, volume: p2 ? 0.03 : 0.034, attack: 0.005 });
      if (p2 && step % 2 === 0) {
        playTone({ bus: 'bgm', type: 'triangle', freqStart: freq * 2, duration: 0.12, volume: 0.018, delay: 0.09 });
      }
      playTone({ bus: 'bgm', type: 'sawtooth', freqStart: bassFreq, duration: 0.18, volume: 0.025 });
      if (step % 4 === 0) playTone({ bus: 'bgm', type: 'sine', freqStart: 145, freqEnd: 42, duration: 0.11, volume: 0.046 });
      else if (step % 4 === 2) playNoiseBurst(0.07, p2 ? 0.04 : 0.03, 1750, 0, 'bandpass', 'bgm');
      if (p2 && step % 8 === 7) playNoiseBurst(0.05, 0.032, 2100, 0.08, 'bandpass', 'bgm');
    }
    bgmStep += 1;
  }

  function startBgmLoop() {
    if (bgmTimer) clearInterval(bgmTimer);
    var ms = bgmMode === 'boss_p2' ? 210 : bgmMode === 'boss' ? 260 : bgmMode === 'stage_neon' ? 270 : bgmMode === 'stage_canyon' ? 320 : bgmMode === 'stage_frost' ? 460 : bgmMode === 'stage_meadow' ? 380 : 620;
    bgmTimer = setInterval(tickBgm, ms);
  }

  function setMusicMode(mode, stageIndex) {
    var resolved = mode || 'basecamp';
    if (resolved === 'stage') {
      var idx = stageIndex || 0;
      if (idx <= 1) resolved = 'stage_meadow';
      else if (idx <= 4) resolved = 'stage_canyon';
      else if (idx <= 7) resolved = 'stage_frost';
      else resolved = 'stage_neon';
    }
    if (resolved === bgmMode && bgmTimer) return;
    bgmMode = resolved;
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
      applyVolumes();
      if (!muted) {
        this.unlock();
        this.ui();
      }
      return muted;
    },
    getVolumes: function () {
      return { master: volumes.master, bgm: volumes.bgm, sfx: volumes.sfx };
    },
    setMasterVolume: function (v) { volumes.master = Math.max(0, Math.min(1, Number(v) || 0)); saveVolumes(); },
    setBgmVolume: function (v) { volumes.bgm = Math.max(0, Math.min(1, Number(v) || 0)); saveVolumes(); },
    setSfxVolume: function (v) { volumes.sfx = Math.max(0, Math.min(1, Number(v) || 0)); saveVolumes(); },
    setMusicMode: setMusicMode,
    achievement: function () {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: i === 4 ? 0.5 : 0.2, volume: 0.11, delay: i * 0.065 });
      });
    },
    pauseOpen: function () {
      playTone({ type: 'triangle', freqStart: 420, freqEnd: 290, duration: 0.1, volume: 0.08 });
    },
    pauseClose: function () {
      playTone({ type: 'triangle', freqStart: 300, freqEnd: 460, duration: 0.1, volume: 0.08 });
    },
    bossPhase2: function () {
      playTone({ type: 'sawtooth', freqStart: 110, freqEnd: 220, duration: 0.45, volume: 0.13 });
      playTone({ type: 'triangle', freqStart: 220, freqEnd: 440, duration: 0.42, volume: 0.11, delay: 0.08 });
      playTone({ type: 'sine', freqStart: 120, freqEnd: 42, duration: 0.35, volume: 0.18 });
    },
    jump: function () { playTone({ type: 'triangle', freqStart: 290, freqEnd: 590, duration: 0.13, volume: 0.11 }); },
    land: function () { playTone({ type: 'sine', freqStart: 125, freqEnd: 62, duration: 0.08, volume: 0.08 }); },
    attack: function (comboStep, charId) {
      var cMult = comboStep === 2 ? 1.24 : comboStep === 1 ? 1.09 : 1.0;
      if (charId === 'kini') {
        playNoiseBurst(0.14, 0.1, 2400 * cMult, 0, 'highpass');
        playTone({ type: 'sine', freqStart: 420 * cMult, freqEnd: 780 * cMult, duration: 0.12, volume: 0.065 });
      } else if (charId === 'gramong') {
        playTone({ type: 'sine', freqStart: 155 * cMult, freqEnd: 62, duration: 0.15, volume: 0.14 });
        playTone({ type: 'triangle', freqStart: 320 * cMult, freqEnd: 160, duration: 0.08, volume: 0.07 });
      } else if (charId === 'lug') {
        var lugF = (comboStep === 2 ? 1397 : comboStep === 1 ? 1175 : 880);
        playTone({ type: 'sine', freqStart: lugF, freqEnd: lugF * 1.18, duration: 0.14, volume: 0.085 });
        playNoiseBurst(0.08, 0.055, 3600, 0, 'highpass');
      } else if (charId === 'tor') {
        playTone({ type: 'square', freqStart: 720 * cMult, freqEnd: 260, duration: 0.06, volume: 0.055 });
        playTone({ type: 'square', freqStart: 960 * cMult, freqEnd: 480, duration: 0.07, volume: 0.045, delay: 0.035 });
        playNoiseBurst(0.07, 0.09, 2800, 0, 'bandpass');
      } else if (charId === 'hani') {
        var haniF = comboStep === 2 ? 784 : comboStep === 1 ? 659.25 : 523.25;
        playTone({ type: 'triangle', freqStart: haniF, duration: 0.14, volume: 0.09 });
        playTone({ type: 'sine', freqStart: haniF * 1.5, duration: 0.12, volume: 0.045, delay: 0.025 });
      } else if (charId === 'atomy') {
        playTone({ type: 'square', freqStart: 340 * cMult, freqEnd: 580 * cMult, duration: 0.1, volume: 0.055 });
        playNoiseBurst(0.08, 0.08, 950, 0, 'bandpass');
      } else if (charId === 'heatraptor') {
        playNoiseBurst(0.16, 0.12, 650 * cMult, 0, 'bandpass');
        playTone({ type: 'sawtooth', freqStart: 220 * cMult, freqEnd: 98, duration: 0.14, volume: 0.075 });
      } else if (charId === 'timos') {
        playNoiseBurst(0.03, 0.1, 4200, 0, 'highpass');
        playTone({ type: 'triangle', freqStart: 1400, freqEnd: 980, duration: 0.04, volume: 0.065 });
        playTone({ type: 'sine', freqStart: 587 * cMult, freqEnd: 880 * cMult, duration: 0.14, volume: 0.05, delay: 0.02 });
      } else if (charId === 'makeobi') {
        playTone({ type: 'triangle', freqStart: 190 * cMult, freqEnd: 340 * cMult, duration: 0.14, volume: 0.095 });
        playNoiseBurst(0.06, 0.06, 1800, 0.03, 'bandpass');
      } else if (charId === 'enos') {
        playTone({ type: 'sine', freqStart: 440 * cMult, duration: 0.15, volume: 0.06 });
        playTone({ type: 'triangle', freqStart: 660 * cMult, duration: 0.14, volume: 0.05, delay: 0.015 });
        playTone({ type: 'sine', freqStart: 880 * cMult, duration: 0.16, volume: 0.04, delay: 0.03 });
      } else {
        var pitch = comboStep === 2 ? 540 : comboStep === 1 ? 450 : 380;
        playNoiseBurst(0.11, 0.1, pitch * 2.1);
        playTone({ type: 'sawtooth', freqStart: pitch, freqEnd: pitch * 0.42, duration: 0.1, volume: 0.06 });
      }
    },
    pogo: function () {
      playTone({ type: 'triangle', freqStart: 420, freqEnd: 920, duration: 0.12, volume: 0.12 });
      playNoiseBurst(0.06, 0.08, 2200);
    },
    hit: function () {
      playTone({ type: 'square', freqStart: 220, freqEnd: 90, duration: 0.08, volume: 0.085 });
      playNoiseBurst(0.06, 0.08, 1500);
    },
    hitCombo: function (comboCount) {
      var idx = Math.min(PENTATONIC.length - 1, Math.max(0, (comboCount || 1) - 1));
      playTone({ type: 'square', freqStart: 230, freqEnd: 95, duration: 0.075, volume: 0.08 });
      playTone({ type: 'triangle', freqStart: PENTATONIC[idx], duration: 0.11, volume: 0.07, delay: 0.01 });
      playNoiseBurst(0.05, 0.075, 1650);
    },
    crit: function () {
      playTone({ type: 'triangle', freqStart: 580, freqEnd: 1180, duration: 0.13, volume: 0.13 });
      playTone({ type: 'sawtooth', freqStart: 280, freqEnd: 110, duration: 0.11, volume: 0.07 });
    },
    parry: function () {
      playTone({ type: 'sine', freqStart: 1046.5, duration: 0.34, volume: 0.16 });
      playTone({ type: 'triangle', freqStart: 1318.5, duration: 0.3, volume: 0.13, delay: 0.02 });
      playTone({ type: 'sine', freqStart: 1568.0, duration: 0.38, volume: 0.12, delay: 0.05 });
      playNoiseBurst(0.06, 0.12, 3400, 0, 'highpass');
    },
    perfectDodge: function () {
      playTone({ type: 'sine', freqStart: 740, freqEnd: 220, duration: 0.24, volume: 0.12 });
      playTone({ type: 'triangle', freqStart: 880, freqEnd: 1760, duration: 0.18, volume: 0.08, delay: 0.06 });
      playNoiseBurst(0.16, 0.09, 1100, 0, 'bandpass');
    },
    chargeReady: function () {
      playTone({ type: 'triangle', freqStart: 659.25, duration: 0.12, volume: 0.09 });
      playTone({ type: 'triangle', freqStart: 987.77, duration: 0.2, volume: 0.11, delay: 0.07 });
    },
    chargeSlash: function () {
      playNoiseBurst(0.24, 0.15, 900);
      playTone({ type: 'sine', freqStart: 160, freqEnd: 52, duration: 0.26, volume: 0.18 });
      playTone({ type: 'sawtooth', freqStart: 640, freqEnd: 210, duration: 0.18, volume: 0.09 });
    },
    bossStagger: function () {
      playNoiseBurst(0.22, 0.15, 650);
      playTone({ type: 'sine', freqStart: 135, freqEnd: 48, duration: 0.28, volume: 0.18 });
      [784, 659, 523, 392].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.14, volume: 0.09, delay: 0.08 + i * 0.06 });
      });
    },
    bossRoar: function () {
      playTone({ type: 'sawtooth', freqStart: 118, freqEnd: 72, duration: 0.58, volume: 0.14, attack: 0.05 });
      playTone({ type: 'triangle', freqStart: 176, freqEnd: 92, duration: 0.55, volume: 0.12, delay: 0.04, attack: 0.05 });
      playNoiseBurst(0.45, 0.11, 520, 0.04);
    },
    bounce: function () {
      playTone({ type: 'sine', freqStart: 190, freqEnd: 620, duration: 0.18, volume: 0.13 });
      playTone({ type: 'triangle', freqStart: 380, freqEnd: 760, duration: 0.14, volume: 0.07, delay: 0.05 });
    },
    crateBreak: function () {
      playNoiseBurst(0.14, 0.12, 820);
      playTone({ type: 'square', freqStart: 165, freqEnd: 72, duration: 0.09, volume: 0.08 });
    },
    reroll: function () {
      [520, 680, 590, 810, 960].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: 0.065, volume: 0.08, delay: i * 0.04 });
      });
    },
    stageClearFanfare: function () {
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach(function (f, i) {
        playTone({ type: 'triangle', freqStart: f, duration: i === 4 ? 0.55 : 0.22, volume: 0.12, delay: i * 0.08 });
      });
      playTone({ type: 'sine', freqStart: 261.63, duration: 0.65, volume: 0.09, delay: 0.32 });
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
