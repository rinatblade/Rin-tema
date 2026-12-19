/* Minimal QR code generator: byte mode, ECC level L, versions 1-5 (single block). */
(function () {
  'use strict';
  var RT = (window.RT = window.RT || {});

  var DATA_CW = [0, 19, 34, 55, 80, 108];
  var ECC_CW = [0, 7, 10, 15, 20, 26];

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 255;
  }

  function rsDivisor(degree) {
    var res = [];
    for (var i = 0; i < degree; i++) res.push(0);
    res[degree - 1] = 1;
    var root = 1;
    for (var i2 = 0; i2 < degree; i2++) {
      for (var j = 0; j < res.length; j++) {
        res[j] = gfMul(res[j], root);
        if (j + 1 < res.length) res[j] ^= res[j + 1];
      }
      root = gfMul(root, 2);
    }
    return res;
  }

  function rsRemainder(data, divisor) {
    var res = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ res.shift();
      res.push(0);
      divisor.forEach(function (coef, i) { res[i] ^= gfMul(coef, factor); });
    });
    return res;
  }

  function utf8Bytes(str) {
    return Array.from(new TextEncoder().encode(str));
  }

  function bit(x, i) { return ((x >>> i) & 1) !== 0; }

  /** Returns {size, get(x,y)} for the text, or null if too long. */
  RT.qr = function (text, maskOverride) {
    var bytes = utf8Bytes(text);
    var ver = 0;
    for (var v = 1; v <= 5; v++) {
      if (bytes.length + 2 <= DATA_CW[v]) { ver = v; break; }
    }
    if (!ver) return null;
    var size = 17 + ver * 4;

    // data bit stream
    var bits = [];
    function push(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    push(4, 4);
    push(bytes.length, 8);
    bytes.forEach(function (b) { push(b, 8); });
    var cap = DATA_CW[ver] * 8;
    push(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    var pad = [0xec, 0x11], pi = 0;
    while (bits.length < cap) { push(pad[pi & 1], 8); pi++; }
    var data = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      data.push(b);
    }
    var ecc = rsRemainder(data, rsDivisor(ECC_CW[ver]));
    var all = data.concat(ecc);

    var mod = [], fn = [];
    for (var y = 0; y < size; y++) {
      mod.push(new Array(size).fill(false));
      fn.push(new Array(size).fill(false));
    }
    function setF(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      mod[y][x] = dark;
      fn[y][x] = true;
    }
    for (var t = 0; t < size; t++) { setF(6, t, t % 2 === 0); setF(t, 6, t % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        setF(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    if (ver >= 2) {
      var c = size - 7;
      for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) {
        setF(c + ax, c + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
    }
    function drawFormat(mask) {
      var d = (1 << 3) | mask; // ECC level L = 01
      var rem = d;
      for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var fb = ((d << 10) | rem) ^ 0x5412;
      for (var i1 = 0; i1 <= 5; i1++) setF(8, i1, bit(fb, i1));
      setF(8, 7, bit(fb, 6));
      setF(8, 8, bit(fb, 7));
      setF(7, 8, bit(fb, 8));
      for (var i2 = 9; i2 < 15; i2++) setF(14 - i2, 8, bit(fb, i2));
      for (var i3 = 0; i3 < 8; i3++) setF(size - 1 - i3, 8, bit(fb, i3));
      for (var i4 = 8; i4 < 15; i4++) setF(8, size - 15 + i4, bit(fb, i4));
      setF(8, size - 8, true);
    }
    drawFormat(0);

    // place data
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var yy = upward ? size - 1 - vert : vert;
          if (!fn[yy][x] && idx < all.length * 8) {
            mod[yy][x] = bit(all[idx >>> 3], 7 - (idx & 7));
            idx++;
          }
        }
      }
    }

    var mask = typeof maskOverride === 'number' ? maskOverride : 0;
    var inv;
    switch (mask) {
      case 0: inv = function (x, y) { return (x + y) % 2 === 0; }; break;
      case 1: inv = function (x, y) { return y % 2 === 0; }; break;
      case 2: inv = function (x, y) { return x % 3 === 0; }; break;
      case 3: inv = function (x, y) { return (x + y) % 3 === 0; }; break;
      case 4: inv = function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }; break;
      case 5: inv = function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; }; break;
      case 6: inv = function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; }; break;
      default: inv = function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; };
    }
    for (var my = 0; my < size; my++) for (var mx = 0; mx < size; mx++) {
      if (!fn[my][mx] && inv(mx, my)) mod[my][mx] = !mod[my][mx];
    }
    drawFormat(mask);

    return {
      size: size,
      get: function (x, y) { return mod[y][x]; }
    };
  };

  /** Draws the QR code on a canvas with a quiet zone; returns the canvas. */
  RT.qrCanvas = function (text, px, maskOverride) {
    var q = RT.qr(text, maskOverride);
    var cv = document.createElement('canvas');
    cv.width = cv.height = px;
    var g = cv.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, px, px);
    if (!q) return cv;
    var quiet = 4;
    var cell = Math.floor(px / (q.size + quiet * 2));
    var off = Math.floor((px - cell * q.size) / 2);
    g.fillStyle = '#000000';
    for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) {
      if (q.get(x, y)) g.fillRect(off + x * cell, off + y * cell, cell, cell);
    }
    return cv;
  };
})();
