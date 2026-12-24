/**
 * 커스텀 핸드잉크 SVG 아이콘 레지스트리 (raw OS 이모지 전면 제거!)
 */
window.AjunGame = window.AjunGame || {};

AjunGame.Icons = (function () {
  var PATHS = {
    bag: '<path d="M8 8V6a4 4 0 0 1 8 0v2M5 8h14l1 12H4L5 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    camp: '<path d="M12 3L3 20h18L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 20L12 13l2.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    anvil: '<path d="M3 10h13l5 2-4 3v4H7v-4l-4-2v-3zM5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    mirror: '<path d="M7 20V10a5 5 0 0 1 10 0v10M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 11l3-3M10 15l4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    sparkles: '<path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" fill="currentColor"/>',
    home: '<path d="M3 11l9-7 9 7v9H5v-9M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.2 8.2 0 1 0 10 10z" fill="currentColor"/>',
    sun: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    gamepad: '<rect x="2.5" y="7" width="19" height="10" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 10v4M5.5 12h4M16 11h.01M18 13h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    sound: '<path d="M4 9.5h4l5-4v13l-5-4H4v-5z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h4l5-4v13l-5-4H4v-5z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    coin: '<circle cx="12" cy="12" r="9" fill="#e5b84b" stroke="#6e4b16" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff4d1" stroke-width="1.3"/><path d="M12 8.5v7M9.8 10.6h4.4" stroke="#5b3a0d" stroke-width="1.6" stroke-linecap="round"/>',
    star: '<path d="M12 2.5l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17l-5.7 3 1.1-6.3L2.8 9.2l6.4-.9L12 2.5z" fill="#52b2df" stroke="#184e6e" stroke-width="1.8" stroke-linejoin="round"/>',
    gem: '<path d="M6.5 4h11l4 5.5L12 20.5 2.5 9.5 6.5 4z" fill="#32a878" stroke="#0d4f34" stroke-width="1.8" stroke-linejoin="round"/><path d="M2.5 9.5h19M9 4l1.5 5.5L12 20.5" fill="none" stroke="#c3fae8" stroke-width="1.2"/>',
    potion: '<path d="M9.5 3h5M10.5 3v4.5L5.8 15.8A4 4 0 0 0 9.3 21h5.4a4 4 0 0 0 3.5-5.2L13.5 7.5V3" fill="#c94b5b" stroke="#541d26" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 14.5h8" stroke="#ffd8d8" stroke-width="1.5"/>',
    flame: '<path d="M12 2.5c2.2 3.2 6 5.8 6 11a6 6 0 0 1-12 0c0-3 1.7-5.4 3-7 .3 1.8 1.2 2.8 2 3 .3-2.6 1-4.8 1-7z" fill="#e28736" stroke="#612c0b" stroke-width="1.7" stroke-linejoin="round"/>',
    heart: '<path d="M12 20.5s-7.3-4.6-9.4-8.8C1 8.4 3 4.8 6.6 4.5c2-.2 3.7.8 5.4 2.7 1.7-1.9 3.4-2.9 5.4-2.7 3.6.3 5.6 3.9 4 7.2-2.1 4.2-9.4 8.8-9.4 8.8z" fill="#bf4337" stroke="#4d1812" stroke-width="1.9" stroke-linejoin="round"/>',
    sword: '<path d="M18.8 3.2l2 2-9.5 9.5-2.6-2.6 10.1-8.9zM6 12l6 6M7.5 16.5L4 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8 20h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    compass: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" fill="currentColor"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    scroll: '<path d="M6 4h12a2 2 0 0 1 0 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 10h6M8 14h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    shield: '<path d="M12 3l7.5 3.2v5.8c0 4.8-3.3 8.1-7.5 9.5C7.8 20.1 4.5 16.8 4.5 12V6.2L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    leaf: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    bolt: '<path d="M13 2L4.5 13H11l-1 9 8.5-11H12l1-9z" fill="currentColor"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4M6 8h4M14 8h4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
    hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v6.5c0 4-2.5 7-6.5 7H10a5 5 0 0 1-4.8-3.6L4 12.5a1.5 1.5 0 0 1 2.8-.9L8 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    item_drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="none" stroke="currentColor" stroke-width="2"/>',
    settings: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
    save: '<path d="M5 4h11l3 3v13H5V4zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 10h2M11 10h2M15.5 10h2M7.5 14h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    edit: '<path d="M14.5 5.5l4 4L8 20H4v-4L14.5 5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/>'
  };

  function svg(name, cls) {
    var body = PATHS[name] || PATHS.sparkles;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  }

  return { svg: svg };
})();
