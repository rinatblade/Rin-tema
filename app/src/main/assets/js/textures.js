/* Themes, Russian fonts, iPhone models and procedural textures. */
(function () {
  'use strict';
  var RT = (window.RT = window.RT || {});

  /* ---------- Themes: 10 strict dark themes with textures ---------- */
  RT.THEMES = [
    { id: 'carbon',   name: 'Карбон',       tex: 'carbon',   c0: [7, 8, 10],   c1: [74, 78, 88],  accent: '#C8A45C', seed: 11 },
    { id: 'graphite', name: 'Графит',       tex: 'brushed',  c0: [13, 14, 17], c1: [98, 103, 112], accent: '#8FA3B8', seed: 23 },
    { id: 'leather',  name: 'Чёрная кожа',  tex: 'leather',  c0: [12, 9, 8],   c1: [84, 62, 52],  accent: '#C98B5A', seed: 37 },
    { id: 'concrete', name: 'Бетон',        tex: 'concrete', c0: [15, 16, 17], c1: [92, 94, 96],  accent: '#D8D4C8', seed: 41 },
    { id: 'marble',   name: 'Мрамор',       tex: 'marble',   c0: [7, 8, 9],    c1: [118, 122, 124], accent: '#7FB8A4', seed: 53 },
    { id: 'wood',     name: 'Тёмное дерево', tex: 'wood',    c0: [13, 8, 5],   c1: [96, 60, 34],  accent: '#D9A441', seed: 67 },
    { id: 'hex',      name: 'Соты',         tex: 'hex',      c0: [5, 7, 9],    c1: [52, 62, 72],  accent: '#4DB6C6', seed: 71 },
    { id: 'linen',    name: 'Лён',          tex: 'linen',    c0: [13, 13, 12], c1: [92, 90, 80],  accent: '#B4A98A', seed: 83 },
    { id: 'knurl',    name: 'Рифление',     tex: 'knurl',    c0: [9, 9, 12],   c1: [82, 80, 98],  accent: '#9C8CD8', seed: 97 },
    { id: 'obsidian', name: 'Обсидиан',     tex: 'obsidian', c0: [3, 3, 5],    c1: [66, 68, 80],  accent: '#C45C5C', seed: 101 }
  ];
  RT.theme = function (id) {
    for (var i = 0; i < RT.THEMES.length; i++) if (RT.THEMES[i].id === id) return RT.THEMES[i];
    return RT.THEMES[0];
  };

  /* ---------- 15 Russian fonts (files are fetched at build time) ---------- */
  RT.FONTS = [
    { id: 'montserrat', family: 'Montserrat', note: 'строгий гротеск' },
    { id: 'oswald', family: 'Oswald', note: 'узкий плакатный' },
    { id: 'playfair', family: 'Playfair Display', note: 'контрастная антиква' },
    { id: 'pt-serif', family: 'PT Serif', note: 'классическая антиква' },
    { id: 'roboto-condensed', family: 'Roboto Condensed', note: 'узкий рабочий' },
    { id: 'russo-one', family: 'Russo One', note: 'мощный' },
    { id: 'philosopher', family: 'Philosopher', note: 'гуманистический' },
    { id: 'exo-2', family: 'Exo 2', note: 'техно' },
    { id: 'jura', family: 'Jura', note: 'тонкий геометричный' },
    { id: 'cormorant', family: 'Cormorant Garamond', note: 'изящный' },
    { id: 'tenor-sans', family: 'Tenor Sans', note: 'элегантный' },
    { id: 'forum', family: 'Forum', note: 'римский' },
    { id: 'rubik', family: 'Rubik', note: 'мягкий' },
    { id: 'play', family: 'Play', note: 'цифровой' },
    { id: 'marck', family: 'Marck Script', note: 'рукописный' }
  ];
  RT.font = function (id) {
    for (var i = 0; i < RT.FONTS.length; i++) if (RT.FONTS[i].id === id) return RT.FONTS[i];
    return RT.FONTS[0];
  };
  RT.fontStack = function (id) {
    return '"' + RT.font(id).family + '", "Roboto", "Arial", sans-serif';
  };
  RT.ensureFont = function (id) {
    var fam = RT.font(id).family;
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var p = Promise.all([
      document.fonts.load('32px "' + fam + '"', 'АБВабв'),
      document.fonts.load('32px "' + fam + '"', 'Aa0')
    ]).catch(function () {});
    var t = new Promise(function (r) { setTimeout(r, 2500); });
    return Promise.race([p, t]);
  };

  /* ---------- iPhone models (points, pixels, widgets, grid) ---------- */
  RT.MODELS = [
    { id: 'i15',  name: 'iPhone 15 / 15 Pro / 16', pt: [393, 852], px: [1179, 2556], k: 3, top: 96, w: { s: [170, 170], m: [364, 170], l: [364, 382] } },
    { id: 'i13',  name: 'iPhone 12 / 13 / 14', pt: [390, 844], px: [1170, 2532], k: 3, top: 91, w: { s: [158, 158], m: [338, 158], l: [338, 354] } },
    { id: 'i14p', name: 'iPhone 14 Plus / 13 Pro Max', pt: [428, 926], px: [1284, 2778], k: 3, top: 98, w: { s: [170, 170], m: [364, 170], l: [364, 382] } },
    { id: 'i15m', name: 'iPhone 15 Plus / Pro Max / 16 Plus', pt: [430, 932], px: [1290, 2796], k: 3, top: 100, w: { s: [170, 170], m: [364, 170], l: [364, 382] } },
    { id: 'ix',   name: 'iPhone X / XS / 11 Pro', pt: [375, 812], px: [1125, 2436], k: 3, top: 90, w: { s: [155, 155], m: [329, 155], l: [329, 345] } },
    { id: 'i11',  name: 'iPhone XR / 11', pt: [414, 896], px: [828, 1792], k: 2, top: 96, w: { s: [169, 169], m: [360, 169], l: [360, 379] } },
    { id: 'ise',  name: 'iPhone SE / 8', pt: [375, 667], px: [750, 1334], k: 2, top: 38, w: { s: [148, 148], m: [321, 148], l: [321, 324] } }
  ];
  RT.model = function (id) {
    for (var i = 0; i < RT.MODELS.length; i++) if (RT.MODELS[i].id === id) return RT.MODELS[i];
    return RT.MODELS[0];
  };

  /** Icon cell rectangle in points. col 0..3, row 0.. */
  RT.iconRect = function (model, grid, col, row) {
    var W = model.pt[0];
    var gap = (W - 240) / 5;
    var gapY = model.w.m[0] - 2 * model.w.s[0];
    var pitch = (model.w.s[1] + (gapY > 0 ? gapY : 22)) / 2 + (grid.pitch || 0);
    return {
      x: gap + col * (60 + gap) + (grid.dx || 0),
      y: model.top + row * pitch + (grid.dy || 0),
      w: 60, h: 60
    };
  };
  /** Widget rectangle in points. size 's'|'m'|'l', col 0..1 (small only), row 0.. */
  RT.widgetRect = function (model, grid, size, col, row) {
    var sw = model.w.s, mw = model.w.m;
    var gapX = mw[0] - 2 * sw[0];
    var gapY = gapX > 0 ? gapX : 22;
    var left = (model.pt[0] - mw[0]) / 2;
    var d = model.w[size];
    return {
      x: left + (size === 's' ? col * (sw[0] + gapX) : 0) + (grid.dx || 0),
      y: model.top + row * (sw[1] + gapY) + (grid.dy || 0),
      w: d[0], h: d[1]
    };
  };

  /* ---------- noise helpers ---------- */
  function hash(ix, iy, seed) {
    var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function sm(t) { return t * t * (3 - 2 * t); }
  function vnoise(x, y, seed) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    var a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed);
    var c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
    var u = sm(fx), v = sm(fy);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, seed, oct) {
    var s = 0, a = 0.5, f = 1, n = 0;
    for (var i = 0; i < oct; i++) {
      s += a * vnoise(x * f, y * f, seed + i * 17);
      n += a; a *= 0.5; f *= 2;
    }
    return s / n;
  }
  RT.noise = { hash: hash, vnoise: vnoise, fbm: fbm };

  var SQ3 = Math.sqrt(3);

  /* Each texture returns brightness 0..1 for design-pixel coords (u,v) and normalized (nx,ny). */
  var TEX = {
    carbon: function (u, v, nx, ny, seed) {
      var C = 5, cx = Math.floor(u / C), cy = Math.floor(v / C);
      var fx = u / C - cx, fy = v / C - cy;
      var horiz = (((cx + (cy >> 1)) & 1) === 0);
      var L = horiz ? 0.22 + 0.55 * Math.sin(Math.PI * fy) : 0.14 + 0.45 * Math.sin(Math.PI * fx);
      L *= 0.78 + 0.22 * Math.sin(Math.PI * (horiz ? fx : fy));
      L += 0.16 * (vnoise(u / 70, v / 70, seed) - 0.5);
      var sheen = Math.sin(nx * 4.2 + ny * 2.4 + 0.5);
      return L + 0.07 * sheen;
    },
    brushed: function (u, v, nx, ny, seed) {
      var row = hash(0, Math.floor(v * 1.7), seed);
      var lng = vnoise(u / 260, v * 0.9, seed + 1);
      var mid = vnoise(u / 40, v * 2.3, seed + 2);
      var sheen = 0.5 + 0.5 * Math.sin(nx * 5.2 + ny * 1.2 + 0.6);
      return 0.22 + 0.2 * row + 0.28 * lng + 0.12 * mid + 0.22 * sheen * sheen;
    },
    leather: function (u, v, nx, ny, seed) {
      var a = 1 - Math.abs(2 * vnoise(u / 7.5, v / 7.5, seed) - 1);
      var b = 1 - Math.abs(2 * vnoise(u / 4.1 + 13, v / 4.1 + 7, seed + 5) - 1);
      var cell = Math.pow(a * 0.65 + b * 0.35, 1.8);
      return 0.1 + 0.6 * (1 - cell) + 0.16 * fbm(u / 90, v / 90, seed + 2, 3);
    },
    concrete: function (u, v, nx, ny, seed) {
      var L = 0.28 + 0.55 * fbm(u / 55, v / 55, seed, 4);
      var pore = vnoise(u / 2.2, v / 2.2, seed + 7);
      if (pore > 0.8) L -= (pore - 0.8) * 2.4;
      L += (hash(Math.floor(u * 1.5), Math.floor(v * 1.5), seed) - 0.5) * 0.16;
      return L;
    },
    marble: function (u, v, nx, ny, seed) {
      var w = fbm(u / 140, v / 140, seed, 4);
      var t = (u * 0.9 + v * 0.5) / 90 + w * 4.2;
      var v1 = Math.pow(1 - Math.abs(Math.sin(t * Math.PI)), 14);
      var t2 = (u * 0.35 - v * 0.8) / 160 + w * 6.0 + 1.7;
      var v2 = Math.pow(1 - Math.abs(Math.sin(t2 * Math.PI)), 22);
      return 0.1 + 0.24 * fbm(u / 70, v / 70, seed + 3, 4) + 0.55 * v1 + 0.3 * v2;
    },
    wood: function (u, v, nx, ny, seed) {
      var warp = fbm(u / 120, v / 320, seed, 3);
      var g = u / 16 + warp * 6;
      var ring = 0.5 + 0.5 * Math.sin(g * Math.PI);
      var fiber = vnoise(u * 1.3, v / 14, seed + 9);
      return 0.16 + 0.42 * ring * ring + 0.24 * fiber + 0.1 * fbm(u / 40, v / 200, seed + 4, 2);
    },
    hex: function (u, v, nx, ny, seed) {
      var size = 9;
      var q = (SQ3 / 3 * u - v / 3) / size, r = (2 / 3 * v) / size;
      var x = q, z = r, y = -x - z;
      var rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
      var dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
      if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
      var cx = size * SQ3 * (rx + rz / 2), cy = size * 1.5 * rz;
      var ox = u - cx, oy = v - cy;
      var ax = Math.abs(ox), ay = Math.abs(oy);
      var m = Math.max(ax / (0.866 * size), (0.5 * ax + 0.866 * ay) / (0.866 * size));
      var edge = Math.min(1, Math.max(0, (m - 0.8) / 0.18));
      var cellv = hash(rx, rz, seed);
      var bevel = 0.5 + 0.5 * ((-ox * 0.4 - oy * 0.9) / (size * 1.2));
      var L = 0.26 + 0.2 * cellv + 0.18 * bevel * (1 - edge);
      return L * (1 - 0.92 * edge) + 0.05 * Math.sin(nx * 4 + ny * 3);
    },
    linen: function (u, v, nx, ny, seed) {
      var th = 0.5 + 0.5 * Math.sin(v * 2.1 + 3 * vnoise(u / 9, v / 2, seed));
      var tv = 0.5 + 0.5 * Math.sin(u * 2.1 + 3 * vnoise(u / 2, v / 9, seed + 5));
      var sel = ((Math.floor(u / 3) + Math.floor(v / 3)) & 1) ? th : tv;
      return 0.28 + 0.42 * sel + 0.22 * (fbm(u / 40, v / 40, seed + 3, 3) - 0.5);
    },
    knurl: function (u, v, nx, ny, seed) {
      var a = 0.5 + 0.5 * Math.sin((u + v) * 0.95);
      var b = 0.5 + 0.5 * Math.sin((u - v) * 0.95);
      var pyr = Math.pow(a * b, 0.7);
      var sheen = 0.6 + 0.4 * Math.sin(nx * 4 + ny * 2);
      return (0.12 + 0.7 * pyr) * (0.65 + 0.35 * sheen);
    },
    obsidian: function (u, v, nx, ny, seed) {
      var t = nx * 0.62 + ny * 0.38;
      var streak = Math.exp(-Math.pow((t - 0.34) * 6.5, 2)) * 0.32 + Math.exp(-Math.pow((t - 0.78) * 11, 2)) * 0.14;
      var L = 0.1 + 0.22 * fbm(u / 230, v / 230, seed, 3) + streak;
      var sp = hash(Math.floor(u * 0.9), Math.floor(v * 0.9), seed);
      if (sp > 0.9975) L += 0.35;
      return L;
    }
  };

  /* ---------- rendering ---------- */
  RT.mk = function (w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  var cache = new Map();
  function cacheKey(th, w, h, o) {
    return [th.id, w, h, (o.scale || 0).toFixed(3), (o.vignette === undefined ? 0.35 : o.vignette).toFixed(2)].join('|');
  }
  function cacheSet(k, cv) {
    cache.set(k, cv);
    if (cache.size > 14) cache.delete(cache.keys().next().value);
  }

  function fillRows(d, w, h, y0, y1, th, s, vig) {
    var fn = TEX[th.tex], c0 = th.c0, c1 = th.c1, seed = th.seed;
    var p = y0 * w * 4;
    for (var y = y0; y < y1; y++) {
      var ny = y / h, v = y / s, dy = ny - 0.5;
      for (var x = 0; x < w; x++) {
        var nx = x / w;
        var L = fn(x / s, v, nx, ny, seed);
        var dx = nx - 0.5;
        L *= 1 - vig * (dx * dx + dy * dy) * 2.2;
        if (L < 0) L = 0; else if (L > 1) L = 1;
        d[p++] = c0[0] + (c1[0] - c0[0]) * L;
        d[p++] = c0[1] + (c1[1] - c0[1]) * L;
        d[p++] = c0[2] + (c1[2] - c0[2]) * L;
        d[p++] = 255;
      }
    }
  }

  /** Synchronous texture canvas (cached). o.scale = pixels per design pixel. */
  RT.texture = function (th, w, h, o) {
    o = o || {};
    w = Math.round(w); h = Math.round(h);
    var key = cacheKey(th, w, h, o);
    if (cache.has(key)) return cache.get(key);
    var cv = RT.mk(w, h), ctx = cv.getContext('2d');
    var img = ctx.createImageData(w, h);
    fillRows(img.data, w, h, 0, h, th, o.scale || w / 390, o.vignette === undefined ? 0.35 : o.vignette);
    ctx.putImageData(img, 0, 0);
    cacheSet(key, cv);
    return cv;
  };

  /** Chunked texture for big sizes; calls onProgress(0..1). */
  RT.textureAsync = function (th, w, h, o, onProgress) {
    o = o || {};
    w = Math.round(w); h = Math.round(h);
    var key = cacheKey(th, w, h, o);
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    return new Promise(function (resolve) {
      var cv = RT.mk(w, h), ctx = cv.getContext('2d');
      var img = ctx.createImageData(w, h);
      var s = o.scale || w / 390, vig = o.vignette === undefined ? 0.35 : o.vignette;
      var rowsPer = Math.max(8, Math.floor(160000 / w));
      var y = 0;
      (function step() {
        var y1 = Math.min(h, y + rowsPer);
        fillRows(img.data, w, h, y, y1, th, s, vig);
        y = y1;
        if (onProgress) onProgress(y / h);
        if (y < h) { setTimeout(step, 0); }
        else { ctx.putImageData(img, 0, 0); cacheSet(key, cv); resolve(cv); }
      })();
    });
  };

  RT.rgb = function (c, a) {
    return a === undefined ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'
      : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')';
  };
  RT.hexToRgb = function (h) {
    var n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
})();
