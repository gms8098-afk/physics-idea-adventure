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
};

AjunGame.Camera.prototype.setViewport = function (viewWidth, viewHeight) {
  this.viewWidth = viewWidth;
  this.viewHeight = viewHeight;
};

AjunGame.Camera.prototype.addShake = function (intensity, durationSec) {
  this.shakeMag = Math.max(this.shakeMag, intensity);
  this.shakeTimer = Math.max(this.shakeTimer, durationSec);
};

AjunGame.Camera.prototype.snapTo = function (target) {
  var desiredX = target.x + target.w / 2 - this.viewWidth * 0.42;
  var desiredY = target.y + target.h / 2 - this.viewHeight * 0.62;
  this.x = Math.max(0, Math.min(Math.max(0, this.worldWidth - this.viewWidth), desiredX));
  this.y = Math.max(0, Math.min(Math.max(0, this.worldHeight - this.viewHeight), desiredY));
};

AjunGame.Camera.prototype.update = function (dt, target) {
  var targetLook = target.facing * 88;
  this.lookAhead += (targetLook - this.lookAhead) * Math.min(1, dt * 4.5);

  var desiredX = target.x + target.w / 2 + this.lookAhead - this.viewWidth * 0.46;
  var desiredY = target.y + target.h / 2 - this.viewHeight * 0.64;

  var maxX = Math.max(0, this.worldWidth - this.viewWidth);
  var maxY = Math.max(0, this.worldHeight - this.viewHeight);
  desiredX = Math.max(0, Math.min(maxX, desiredX));
  desiredY = Math.max(0, Math.min(maxY, desiredY));

  var lerpX = Math.min(1, dt * 7.2);
  var lerpY = Math.min(1, dt * 5.0);
  this.x += (desiredX - this.x) * lerpX;
  this.y += (desiredY - this.y) * lerpY;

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
