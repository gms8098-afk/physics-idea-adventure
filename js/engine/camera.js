/**
 * 횡스크롤 카메라 (부드러운 추적 + 시선 앞당김 + 미세 흔들림)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Camera = function (worldWidth, worldHeight) {
  this.worldWidth = worldWidth;
  this.worldHeight = worldHeight;
  this.x = 0;
  this.y = 0;
  this.viewWidth = 1180;
  this.viewHeight = 720;
  this.lookAhead = 0;
  this.shakeMag = 0;
  this.shakeTimer = 0;
  this.shakeOffsetX = 0;
  this.shakeOffsetY = 0;
  this.zoom = 1;
  this.targetZoom = 1;
  this.zoomTimer = 0;
  this.punchX = 0;
  this.punchY = 0;
};

AjunGame.Camera.prototype.setViewport = function (viewWidth, viewHeight) {
  this.viewWidth = viewWidth;
  this.viewHeight = viewHeight;
};

AjunGame.Camera.prototype.addShake = function (intensity, durationSec) {
  var scale = (AjunGame.Comfort && AjunGame.Comfort.get) ? AjunGame.Comfort.get().shakeScale : 1;
  var scaled = (intensity || 0) * scale;
  if (scaled <= 0.01) return;
  this.shakeMag = Math.max(this.shakeMag, scaled);
  this.shakeTimer = Math.max(this.shakeTimer, durationSec);
};

AjunGame.Camera.prototype.addZoom = function (amount, durationSec) {
  this.targetZoom = Math.min(1.12, Math.max(this.targetZoom, 1 + (amount || 0.035)));
  this.zoomTimer = Math.max(this.zoomTimer, durationSec || 0.18);
};

AjunGame.Camera.prototype.addPunch = function (dx, dy) {
  this.punchX = Math.max(-18, Math.min(18, this.punchX + (dx || 0)));
  this.punchY = Math.max(-14, Math.min(14, this.punchY + (dy || 0)));
};

AjunGame.Camera.prototype.addLandingBump = function (strength) {
  var scale = (AjunGame.Comfort && AjunGame.Comfort.get) ? AjunGame.Comfort.get().shakeScale : 1;
  var amt = Math.min(10, Math.max(0, (strength || 4) * scale));
  if (amt > 0.05) this.addPunch(0, amt);
};

AjunGame.Camera.prototype.snapTo = function (target, boss) {
  var focusX = target.x + target.w / 2;
  var frac = 0.42;
  if (boss && !boss.dead) {
    focusX = (target.x + target.w / 2) * 0.45 + (boss.x + boss.w / 2) * 0.55;
    frac = 0.5;
  }
  var desiredX = focusX - this.viewWidth * frac;
  var desiredY = target.y + target.h / 2 - this.viewHeight * 0.62;
  this.x = Math.max(0, Math.min(Math.max(0, this.worldWidth - this.viewWidth), desiredX));
  this.y = Math.max(0, Math.min(Math.max(0, this.worldHeight - this.viewHeight), desiredY));
  this.zoom = 1;
  this.targetZoom = 1;
  this.zoomTimer = 0;
  this.punchX = 0;
  this.punchY = 0;
};

AjunGame.Camera.prototype.update = function (dt, target, boss) {
  var targetLook = target.facing * (target.dashTimer > 0 ? 112 : 88);
  this.lookAhead += (targetLook - this.lookAhead) * Math.min(1, dt * 4.5);

  var focusX = target.x + target.w / 2 + this.lookAhead;
  var focusY = target.y + target.h / 2;
  var frac = 0.46;
  if (boss && !boss.dead) {
    var bossX = boss.x + boss.w / 2;
    focusX = (target.x + target.w / 2) * 0.45 + bossX * 0.55;
    frac = 0.5;
  }

  var desiredX = focusX - this.viewWidth * frac;
  var desiredY = focusY - this.viewHeight * 0.64;

  var maxX = Math.max(0, this.worldWidth - this.viewWidth);
  var maxY = Math.max(0, this.worldHeight - this.viewHeight);
  desiredX = Math.max(0, Math.min(maxX, desiredX));
  desiredY = Math.max(0, Math.min(maxY, desiredY));

  var lerpX = Math.min(1, dt * 7.2);
  var lerpY = Math.min(1, dt * 5.0);
  this.x += (desiredX - this.x) * lerpX;
  this.y += (desiredY - this.y) * lerpY;

  if (this.zoomTimer > 0) {
    this.zoomTimer = Math.max(0, this.zoomTimer - dt);
    if (this.zoomTimer === 0) this.targetZoom = 1;
  }
  this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 11);
  if (Math.abs(this.zoom - 1) < 0.0005 && this.targetZoom === 1) this.zoom = 1;

  this.punchX *= Math.pow(0.001, dt);
  this.punchY *= Math.pow(0.001, dt);
  if (Math.abs(this.punchX) < 0.1) this.punchX = 0;
  if (Math.abs(this.punchY) < 0.1) this.punchY = 0;

  if (this.shakeTimer > 0) {
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    var strength = this.shakeMag * (this.shakeTimer > 0 ? 1 : 0);
    this.shakeOffsetX = (Math.random() * 2 - 1) * strength;
    this.shakeOffsetY = (Math.random() * 2 - 1) * strength;
    if (this.shakeTimer <= 0) this.shakeMag = 0;
  } else {
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }
};
