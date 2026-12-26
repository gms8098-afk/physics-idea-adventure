/**
 * 멀티 프레임 스프라이트 애니메이터 엔진 (AjunGame.Animator)
 * - 4×4 16프레임 영웅 시트(1024×1024, 셀 256×256) 완벽 지원
 * - 기존 1×4 4프레임 시트(1024×256) 자동 판별 및 하위 호환 폴백
 * - 접지 프레임 콜백(Contact Frame Hooks): 달리기 발 접지(2, 4)·착지(11)·급정지(6) 시 자동 발먼지 연동
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Animator = (function () {
  var HERO_CLIPS_16 = {
    idle:      { frames: [0, 1],       durations: [0.42, 0.38],              loop: true,  contactFrames: [] },
    run:       { frames: [2, 3, 4, 5], durations: [0.085, 0.085, 0.085, 0.085], loop: true, contactFrames: [2, 4] },
    skid:      { frames: [6],          durations: [0.16],                    loop: false, contactFrames: [6] },
    dash:      { frames: [7],          durations: [0.18],                    loop: false, contactFrames: [] },
    jump_rise: { frames: [8],          durations: [0.14],                    loop: false, contactFrames: [] },
    jump_apex: { frames: [9],          durations: [0.12],                    loop: false, contactFrames: [] },
    jump_fall: { frames: [10],         durations: [0.16],                    loop: true,  contactFrames: [] },
    land:      { frames: [11],         durations: [0.11],                    loop: false, contactFrames: [11] },
    attack:    { frames: [12, 13, 14], durations: [0.045, 0.095, 0.085],     loop: false, contactFrames: [13] },
    hurt:      { frames: [15],         durations: [0.20],                    loop: false, contactFrames: [] },
    cast:      { frames: [15],         durations: [0.22],                    loop: false, contactFrames: [] }
  };

  var LEGACY_4_MAP = {
    idle: 0,
    run: 1,
    skid: 1,
    dash: 1,
    land: 1,
    jump: 2,
    jump_rise: 2,
    jump_apex: 2,
    jump_fall: 2,
    attack: 3,
    hurt: 3,
    cast: 3
  };

  function mapLegacyFrame(clipName) {
    if (Object.prototype.hasOwnProperty.call(LEGACY_4_MAP, clipName)) {
      return LEGACY_4_MAP[clipName];
    }
    return 0;
  }

  function isSheet4x4(img) {
    if (!img) return false;
    var w = img.naturalWidth || img.width || 0;
    var h = img.naturalHeight || img.height || 0;
    if (!w || !h) return false;
    return h >= w * 0.75;
  }

  function getSourceRect(img, frameIdx, clipName) {
    var w = (img && (img.naturalWidth || img.width)) || 1024;
    var h = (img && (img.naturalHeight || img.height)) || 256;
    if (isSheet4x4(img)) {
      var idx16 = Math.max(0, Math.min(15, frameIdx || 0));
      var fw = w / 4;
      var fh = h / 4;
      return {
        is4x4: true,
        sx: (idx16 % 4) * fw,
        sy: Math.floor(idx16 / 4) * fh,
        sw: fw,
        sh: fh,
        frameIdx: idx16
      };
    }
    var legIdx = mapLegacyFrame(clipName);
    var lfw = w / 4;
    return {
      is4x4: false,
      sx: legIdx * lfw,
      sy: 0,
      sw: lfw,
      sh: h,
      frameIdx: legIdx
    };
  }

  function createController(customClips) {
    var clips = (customClips && typeof customClips === 'object') ? customClips : HERO_CLIPS_16;
    return {
      clips: clips,
      clip: 'idle',
      framePos: 0,
      timer: 0,
      lastContactFrame: -1,
      setClip: function (name, forceReset) {
        var target = this.clips[name] ? name : 'idle';
        if (this.clip === target && !forceReset) return;
        this.clip = target;
        this.framePos = 0;
        this.timer = 0;
        this.lastContactFrame = -1;
      },
      getClip: function () {
        return this.clip;
      },
      getFrameIndex: function () {
        var def = this.clips[this.clip] || this.clips.idle;
        var pos = Math.max(0, Math.min(def.frames.length - 1, this.framePos));
        return def.frames[pos];
      },
      update: function (dt, onContact) {
        var def = this.clips[this.clip] || this.clips.idle;
        var curFrame = def.frames[Math.min(this.framePos, def.frames.length - 1)];

        // 첫 진입 접지 프레임 발화 (skid, land 등 단발 1프레임 클립 대응)
        if (onContact && def.contactFrames && def.contactFrames.indexOf(curFrame) >= 0 && this.lastContactFrame !== curFrame) {
          this.lastContactFrame = curFrame;
          onContact(curFrame, this.clip);
        }

        if (def.frames.length <= 1) return curFrame;
        this.timer += Math.max(0, dt || 0);
        var dur = def.durations[this.framePos] || 0.1;
        while (this.timer >= dur) {
          this.timer -= dur;
          if (this.framePos + 1 < def.frames.length) {
            this.framePos += 1;
          } else if (def.loop) {
            this.framePos = 0;
            this.lastContactFrame = -1;
          } else {
            this.framePos = def.frames.length - 1;
            break;
          }
          dur = def.durations[this.framePos] || 0.1;
          var nextFrame = def.frames[this.framePos];
          if (onContact && def.contactFrames && def.contactFrames.indexOf(nextFrame) >= 0 && this.lastContactFrame !== nextFrame) {
            this.lastContactFrame = nextFrame;
            onContact(nextFrame, this.clip);
          }
        }
        return this.getFrameIndex();
      }
    };
  }

  return {
    HERO_CLIPS_16: HERO_CLIPS_16,
    LEGACY_4_MAP: LEGACY_4_MAP,
    mapLegacyFrame: mapLegacyFrame,
    isSheet4x4: isSheet4x4,
    getSourceRect: getSourceRect,
    createController: createController
  };
})();
