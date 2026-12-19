/* Own vector glyphs for common iPhone apps (24x24 grid, line style) + URL schemes. */
(function () {
  'use strict';
  var RT = (window.RT = window.RT || {});

  function C(cx, cy, r) { return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0z'; }

  RT.GLYPHS = [
    { id: 'phone', label: 'Телефон', url: 'tel://', parts: [{ d: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z' }] },
    { id: 'messages', label: 'Сообщения', url: 'sms://', parts: [{ d: 'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' }] },
    { id: 'mail', label: 'Почта', url: 'message://', parts: [{ d: 'M3 6h18v12H3z' }, { d: 'M3 7l9 7 9-7' }] },
    { id: 'safari', label: 'Safari', url: 'https://www.google.com/', parts: [{ d: C(12, 12, 9) }, { d: 'M15.5 8.5l-2 5-5 2 2-5z' }] },
    { id: 'photos', label: 'Фото', url: 'photos-redirect://', parts: [{ d: 'M4 5h16v14H4z' }, { d: C(9.5, 10, 1.6) }, { d: 'M4 17l5-5 4 4 3-3 4 4' }] },
    { id: 'maps', label: 'Карты', url: 'maps://', parts: [{ d: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z' }, { d: C(12, 10, 2.5) }] },
    { id: 'music', label: 'Музыка', url: 'music://', parts: [{ d: 'M9 18V6l11-2v12' }, { d: C(6, 18, 3) }, { d: C(17, 16, 3) }] },
    { id: 'calendar', label: 'Календарь', url: 'calshow://', parts: [{ d: 'M4 6h16v14H4z' }, { d: 'M4 10h16M8 3v4M16 3v4' }] },
    { id: 'notes', label: 'Заметки', url: 'mobilenotes://', parts: [{ d: 'M6 3h9l4 4v14H6z' }, { d: 'M15 3v4h4M9 12h7M9 16h7' }] },
    { id: 'files', label: 'Файлы', url: 'shareddocuments://', parts: [{ d: 'M3 6h6l2 2h10v11H3z' }] },
    { id: 'weather', label: 'Погода', url: 'weather://', parts: [{ d: 'M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1A3.5 3.5 0 0 1 17 18z' }] },
    { id: 'wallet', label: 'Wallet', url: 'shoebox://', parts: [{ d: 'M3 7h16a2 2 0 0 1 2 2v9H5a2 2 0 0 1-2-2z' }, { d: 'M3 7l3-3h11M16 13h2' }] },
    { id: 'settings', label: 'Настройки', url: 'App-prefs:', parts: [{ d: C(12, 12, 6.5) }, { d: C(12, 12, 2.5) }, { d: 'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1' }] },
    { id: 'facetime', label: 'FaceTime', url: 'facetime://', parts: [{ d: 'M3 7h12v10H3z' }, { d: 'M15 11l6-3v8l-6-3' }] },
    { id: 'shortcuts', label: 'Команды', url: 'shortcuts://', parts: [{ d: 'M12 3l9 5-9 5-9-5z' }, { d: 'M3 13l9 5 9-5' }] },
    { id: 'telegram', label: 'Telegram', url: 'tg://', parts: [{ d: 'M21 4L3 11l6 2 2 6 3-4 5 3z' }, { d: 'M9 13l12-9' }] },
    { id: 'whatsapp', label: 'WhatsApp', url: 'whatsapp://', parts: [{ d: 'M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z' }, { d: 'M9 8.5c0 3.5 3 6.5 6.5 6.5l1-2-2-1-1 .8a5 5 0 0 1-2.3-2.3l.8-1-1-2z' }] },
    { id: 'instagram', label: 'Instagram', url: 'instagram://', parts: [{ d: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' }, { d: C(12, 12, 4) }, { d: C(17, 7, 0.6), fill: true }] },
    { id: 'youtube', label: 'YouTube', url: 'youtube://', parts: [{ d: 'M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z' }, { d: 'M10 9l5 3-5 3z', fill: true }] },
    { id: 'vk', label: 'ВКонтакте', url: 'vk://', text: 'VK' }
  ];
  RT.GLYPH = {};
  RT.GLYPHS.forEach(function (g) { RT.GLYPH[g.id] = g; });
  RT.GLYPH_DEFAULT = ['phone', 'messages', 'mail', 'safari', 'photos', 'maps', 'music', 'calendar', 'notes', 'settings', 'telegram', 'whatsapp'];

  /** White glyph on a transparent square canvas. */
  RT.glyphCanvas = function (id, S, fontId) {
    S = S || 512;
    var gl = RT.GLYPH[id], cv = RT.mk(S, S), g = cv.getContext('2d');
    if (!gl) return cv;
    g.fillStyle = g.strokeStyle = '#ffffff';
    if (gl.text) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 ' + Math.round(S * 0.42) + 'px ' + (fontId ? RT.fontStack(fontId) : 'sans-serif');
      g.fillText(gl.text, S / 2, S / 2 + S * 0.02);
      return cv;
    }
    g.scale(S / 24, S / 24);
    g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round';
    gl.parts.forEach(function (p) {
      var path = new Path2D(p.d);
      if (p.fill) g.fill(path); else g.stroke(path);
    });
    return cv;
  };
})();
