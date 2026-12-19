/* Rendering of icons, wallpapers, widgets; iOS profile builder; storage; Android bridge helpers. */
(function () {
  'use strict';
  var RT = (window.RT = window.RT || {});

  /* ================= Android bridge helpers ================= */
  RT.hasAndroid = typeof window.Android !== 'undefined';

  function b64of(canvas) {
    return canvas.toDataURL('image/png').split(',')[1];
  }
  function strToB64(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  RT.b64of = b64of;
  RT.strToB64 = strToB64;

  RT.saveImage = function (name, canvas) {
    if (RT.hasAndroid) return window.Android.saveImage(name, b64of(canvas));
    var a = document.createElement('a');
    a.href = canvas.toDataURL('image/png'); a.download = name; a.click();
    return 'ok';
  };
  RT.saveFile = function (name, b64, mime) {
    if (RT.hasAndroid) return window.Android.saveFile(name, b64, mime);
    var a = document.createElement('a');
    a.href = 'data:' + mime + ';base64,' + b64; a.download = name; a.click();
    return 'ok';
  };
  RT.shareFile = function (name, b64, mime) {
    if (RT.hasAndroid) return window.Android.share(name, b64, mime);
    return RT.saveFile(name, b64, mime);
  };
  /** Publish on the local server; returns base URL or 'ERR:...' */
  RT.serve = function (name, b64, mime) {
    if (RT.hasAndroid) return window.Android.serve(name, b64, mime);
    return 'http://192.168.1.50:8080/';
  };
  RT.toast = function (t) {
    if (RT.hasAndroid) window.Android.toast(t);
  };

  /* ================= Storage: localStorage (settings) + IndexedDB (images) ================= */
  var LS_KEY = 'rintema.v1';
  RT.loadState = function () {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; }
  };
  RT.saveState = function (s) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  };

  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open('rintema', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('img'); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  RT.idbPut = function (key, blob) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var tx = d.transaction('img', 'readwrite');
        tx.objectStore('img').put(blob, key);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      });
    }).catch(function () {});
  };
  RT.idbGet = function (key) {
    return db().then(function (d) {
      return new Promise(function (res) {
        var rq = d.transaction('img').objectStore('img').get(key);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { res(null); };
      });
    }).catch(function () { return null; });
  };
  RT.idbDel = function (key) {
    return db().then(function (d) {
      return new Promise(function (res) {
        var tx = d.transaction('img', 'readwrite');
        tx.objectStore('img').delete(key);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { res(); };
      });
    }).catch(function () {});
  };

  /** Decode a File/Blob into a canvas no larger than maxSide; returns Promise<canvas>. */
  RT.blobToCanvas = function (blob, maxSide) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight;
        var k = Math.min(1, maxSide / Math.max(w, h));
        var cv = RT.mk(w * k, h * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        resolve(cv);
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      im.src = url;
    });
  };
  RT.canvasToBlob = function (cv, type, q) {
    return new Promise(function (res) { cv.toBlob(res, type || 'image/png', q); });
  };

  /* ================= Shapes & painting ================= */
  function platePath(g, S, shape, inset) {
    inset = inset || 0;
    g.beginPath();
    if (shape === 'circle') {
      g.arc(S / 2, S / 2, (S - 2 * inset) / 2, 0, Math.PI * 2);
    } else if (shape === 'square') {
      g.rect(inset, inset, S - 2 * inset, S - 2 * inset);
    } else {
      var n = 5, N = 96, r = (S - 2 * inset) / 2, c = S / 2;
      for (var i = 0; i <= N; i++) {
        var t = i / N * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
        var x = c + r * Math.sign(co) * Math.pow(Math.abs(co), 2 / n);
        var y = c + r * Math.sign(si) * Math.pow(Math.abs(si), 2 / n);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.closePath();
    }
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  RT.roundRect = roundRect;

  function grain(g, W, H, alpha) {
    var step = Math.max(2, Math.round(Math.min(W, H) / 160));
    g.save();
    for (var y = 0; y < H; y += step) {
      for (var x = 0; x < W; x += step) {
        var r = RT.noise.hash(x, y, 7);
        if (r > 0.55) {
          g.fillStyle = r > 0.8 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(0,0,0,' + alpha + ')';
          g.fillRect(x, y, step, step);
        }
      }
    }
    g.restore();
  }

  /**
   * Paints a background into a W x H area.
   * style: glass | texture | clear | solid. opt: {wall:{canvas,rect}, texScale}
   */
  function paintBackground(g, W, H, style, th, opt) {
    var m = Math.min(W, H);
    var scale = (opt && opt.texScale) || m / 150;
    var accent = RT.hexToRgb(th.accent);
    if (style === 'texture') {
      g.drawImage(RT.texture(th, W, H, { scale: scale }), 0, 0, W, H);
      var gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,255,255,0.07)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0)');
      gr.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else if (style === 'glass') {
      var tex = RT.texture(th, W, H, { scale: scale * 1.6, vignette: 0 });
      g.save();
      g.filter = 'blur(' + (m * 0.03).toFixed(1) + 'px) brightness(1.45) saturate(1.15)';
      g.drawImage(tex, -m * 0.05, -m * 0.05, W + m * 0.1, H + m * 0.1);
      g.restore();
      g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(0, 0, W, H);
      var tint = g.createLinearGradient(0, H, W, 0);
      tint.addColorStop(0, RT.rgb(accent, 0.2)); tint.addColorStop(0.6, RT.rgb(accent, 0));
      g.fillStyle = tint; g.fillRect(0, 0, W, H);
      var sp = g.createLinearGradient(0, 0, W * 0.9, H * 0.9);
      sp.addColorStop(0, 'rgba(255,255,255,0.34)');
      sp.addColorStop(0.42, 'rgba(255,255,255,0.07)');
      sp.addColorStop(0.43, 'rgba(255,255,255,0)');
      g.fillStyle = sp; g.fillRect(0, 0, W, H);
      grain(g, W, H, 0.035);
    } else if (style === 'wall') {
      var wl = opt && opt.wall;
      if (wl) {
        var rr = wl.rect, ee = Math.max(rr.w, rr.h) * 0.5, cw = wl.canvas.width, ch = wl.canvas.height;
        var sx = Math.max(0, rr.x - ee), sy = Math.max(0, rr.y - ee);
        var ex = Math.min(cw, rr.x + rr.w + ee), ey = Math.min(ch, rr.y + rr.h + ee);
        var kx = W / rr.w, ky = H / rr.h;
        g.save();
        g.filter = 'blur(' + (m * 0.045).toFixed(1) + 'px) saturate(1.3) brightness(0.92)';
        g.drawImage(wl.canvas, sx, sy, ex - sx, ey - sy, (sx - rr.x) * kx, (sy - rr.y) * ky, (ex - sx) * kx, (ey - sy) * ky);
        g.restore();
      } else {
        g.drawImage(RT.texture(th, W, H, { scale: scale }), 0, 0, W, H);
      }
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 0, W, H);
      var hl = g.createLinearGradient(0, 0, W * 0.8, H * 0.8);
      hl.addColorStop(0, 'rgba(255,255,255,0.26)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.fillStyle = hl; g.fillRect(0, 0, W, H);
      grain(g, W, H, 0.03);
    } else if (style === 'clear') {
      var w = opt && opt.wall;
      if (w) {
        g.drawImage(w.canvas, w.rect.x, w.rect.y, w.rect.w, w.rect.h, 0, 0, W, H);
      } else {
        g.drawImage(RT.texture(th, W, H, { scale: scale }), 0, 0, W, H);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, W, H);
      }
    } else { // solid
      var sg = g.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, RT.rgb([th.c0[0] + (th.c1[0] - th.c0[0]) * 0.34, th.c0[1] + (th.c1[1] - th.c0[1]) * 0.34, th.c0[2] + (th.c1[2] - th.c0[2]) * 0.34]));
      sg.addColorStop(1, RT.rgb([th.c0[0] + (th.c1[0] - th.c0[0]) * 0.06, th.c0[1] + (th.c1[1] - th.c0[1]) * 0.06, th.c0[2] + (th.c1[2] - th.c0[2]) * 0.06]));
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
    }
  }
  RT.paintBackground = paintBackground;

  function tintCanvas(src, color) {
    var t = RT.mk(src.width, src.height), g = t.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color; g.fillRect(0, 0, t.width, t.height);
    return t;
  }

  function autoColor(cv) {
    var t = RT.mk(8, 8), tg = t.getContext('2d');
    tg.drawImage(cv, 0, 0, 8, 8);
    var d = tg.getImageData(2, 2, 4, 4).data, s = 0;
    for (var i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    return s / 16 > 0.56 ? '#14161A' : '#F4F1E8';
  }

  function fitText(g, text, maxW, startPx, fontStack) {
    var px = startPx;
    g.font = px + 'px ' + fontStack;
    while (g.measureText(text).width > maxW && px > 6) {
      px -= 1;
      g.font = px + 'px ' + fontStack;
    }
    return px;
  }

  /* ================= Icon ================= */
  /**
   * spec: {img: canvas|null, label, themeId, fontId, style, shape, tint, scale, labelInside}
   * opt: {bleed: bool (opaque, for iOS profile), wall: {canvas, rect}}
   */
  RT.renderIcon = function (spec, S, opt) {
    opt = opt || {};
    var th = RT.theme(spec.themeId), accent = th.accent;
    var cv = RT.mk(S, S), g = cv.getContext('2d');
    var shape = spec.shape;
    if (opt.bleed) {
      g.fillStyle = RT.rgb(th.c0); g.fillRect(0, 0, S, S);
      if (shape === 'squircle') shape = 'square';
    }
    g.save();
    platePath(g, S, shape, 0);
    g.clip();
    paintBackground(g, S, S, spec.style, th, { wall: opt.wall });
    g.restore();

    // rim light
    if (spec.style !== 'clear') {
      g.save();
      platePath(g, S, shape, S * 0.006);
      var rim = g.createLinearGradient(0, 0, S, S);
      rim.addColorStop(0, 'rgba(255,255,255,0.42)');
      rim.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      rim.addColorStop(1, 'rgba(0,0,0,0.45)');
      g.strokeStyle = rim; g.lineWidth = Math.max(1, S * 0.012);
      g.stroke();
      g.restore();
    }

    var autoCol = spec.tint === 'auto' ? autoColor(cv) : null;
    var inside = !!spec.labelInside && !!spec.label;
    var cx = S / 2, cy = S / 2 + (inside ? -S * 0.065 : 0);
    var box = S * (spec.scale / 100) * (inside ? 0.84 : 1);
    var light = '#F2EEE4';

    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = S * 0.035;
    g.shadowOffsetY = S * 0.015;
    if (spec.img) {
      var iw = spec.img.width, ih = spec.img.height, r = iw / ih;
      var gw = r >= 1 ? box : box * r, gh = r >= 1 ? box / r : box;
      var gc = RT.mk(gw, gh);
      gc.getContext('2d').drawImage(spec.img, 0, 0, gc.width, gc.height);
      if (spec.tint === 'light') gc = tintCanvas(gc, light);
      else if (spec.tint === 'accent') gc = tintCanvas(gc, accent);
      else if (autoCol) gc = tintCanvas(gc, autoCol);
      g.drawImage(gc, cx - gc.width / 2, cy - gc.height / 2);
    } else {
      var letter = ((spec.label || '?').trim()[0] || '?').toUpperCase();
      g.fillStyle = spec.tint === 'accent' ? accent : (autoCol || light);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = Math.round(box * 0.78) + 'px ' + RT.fontStack(spec.fontId);
      g.fillText(letter, cx, cy + box * 0.03);
    }
    g.restore();

    if (inside) {
      g.save();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      var stack = RT.fontStack(spec.fontId);
      var px = fitText(g, spec.label, S * 0.8, S * 0.115, stack);
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = S * 0.03; g.shadowOffsetY = S * 0.01;
      g.fillStyle = autoCol || light;
      g.fillText(spec.label, S / 2, S * 0.845);
      g.restore();
    }
    return cv;
  };

  /* ================= Wallpaper ================= */
  /** ws: {mode:'theme'|'image', img:canvas|null, dim, blur, vig}; f = size factor */
  RT.renderWallpaper = function (ws, themeId, model, f, textureCanvas) {
    var W = Math.round(model.px[0] * f), H = Math.round(model.px[1] * f);
    var th = RT.theme(themeId);
    var cv = RT.mk(W, H), g = cv.getContext('2d');
    if (ws.mode === 'image' && ws.img) {
      var iw = ws.img.width, ih = ws.img.height;
      var k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
      g.save();
      if (ws.blur > 0) g.filter = 'blur(' + (ws.blur * W / 390).toFixed(1) + 'px)';
      var ext = ws.blur > 0 ? W * 0.04 : 0;
      g.drawImage(ws.img, (W - dw) / 2 - ext, (H - dh) / 2 - ext, dw + 2 * ext, dh + 2 * ext);
      g.restore();
      if (ws.vig > 0) {
        var rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
        rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,' + (ws.vig / 100 * 0.85).toFixed(2) + ')');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
    } else {
      var tex = textureCanvas || RT.texture(th, W, H, { scale: W / 390, vignette: ws.vig / 100 });
      g.drawImage(tex, 0, 0, W, H);
    }
    if (ws.dim > 0) {
      g.fillStyle = 'rgba(0,0,0,' + (ws.dim / 100).toFixed(2) + ')';
      g.fillRect(0, 0, W, H);
    }
    return cv;
  };

  /** Draws numbered icon-cell outlines (for calibration). */
  RT.renderGridTest = function (model, grid, themeId, f) {
    var W = Math.round(model.px[0] * f), H = Math.round(model.px[1] * f), k = W / model.pt[0];
    var cv = RT.mk(W, H), g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    var th = RT.theme(themeId);
    g.strokeStyle = th.accent; g.fillStyle = th.accent; g.lineWidth = Math.max(2, k);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = Math.round(20 * k) + 'px sans-serif';
    var n = 1;
    for (var row = 0; row < 6; row++) {
      for (var col = 0; col < 4; col++) {
        var r = RT.iconRect(model, grid, col, row);
        roundRect(g, r.x * k, r.y * k, r.w * k, r.h * k, 14 * k);
        g.stroke();
        g.fillText(String(n++), (r.x + r.w / 2) * k, (r.y + r.h / 2) * k);
      }
    }
    return cv;
  };

  /* ================= Widgets ================= */
  function wrapText(g, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      var words = para.split(/\s+/), line = '';
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }

  /**
   * ws: {size:'s'|'m'|'l', kind:'text'|'list'|'photo'|'clear', style, title, text, sub, lines, img, col, row}
   * Output: opaque full-bleed rectangle (iOS clips the corners itself).
   */
  RT.renderWidget = function (ws, themeId, fontId, model, grid, f, wallCanvas) {
    var d = model.w[ws.size], k = model.k * f;
    var W = Math.round(d[0] * k), H = Math.round(d[1] * k);
    var th = RT.theme(themeId), acc = th.accent, stack = RT.fontStack(fontId);
    var cv = RT.mk(W, H), g = cv.getContext('2d');
    var kind = ws.kind, style = ws.style;
    if (kind === 'clear') style = 'clear';

    var wall = null;
    if ((style === 'clear' || style === 'wall') && wallCanvas) {
      var r = RT.widgetRect(model, grid, ws.size, ws.col || 0, ws.row || 0);
      var q = wallCanvas.width / model.pt[0];
      wall = { canvas: wallCanvas, rect: { x: r.x * q, y: r.y * q, w: r.w * q, h: r.h * q } };
    }
    if (kind === 'photo' && ws.img) {
      var iw = ws.img.width, ih = ws.img.height, kk = Math.max(W / iw, H / ih);
      g.drawImage(ws.img, (W - iw * kk) / 2, (H - ih * kk) / 2, iw * kk, ih * kk);
      var sh = g.createLinearGradient(0, H * 0.45, 0, H);
      sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.7)');
      g.fillStyle = sh; g.fillRect(0, 0, W, H);
    } else {
      paintBackground(g, W, H, style, th, { wall: wall, texScale: model.k * f * 0.5 });
    }
    if (style !== 'clear' || kind === 'photo') {
      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = Math.max(1, k * 0.8);
      roundRect(g, k * 0.5, k * 0.5, W - k, H - k, 22 * k);
      g.stroke();
      g.restore();
    }

    var pad = 16 * k, light = '#F2EEE4';
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    function shadowOn() { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 5 * k; g.shadowOffsetY = 1.5 * k; }
    if (kind === 'text' || (kind === 'photo' && ws.img)) {
      var big = ws.size === 's' ? 26 : 32;
      var title = (ws.title || '').toUpperCase();
      var hasTitle = kind === 'text' && title;
      if (hasTitle) {
        g.save();
        g.fillStyle = acc; g.font = Math.round(12 * k) + 'px ' + stack;
        if (g.letterSpacing !== undefined) g.letterSpacing = Math.round(2 * k) + 'px';
        g.fillText(title, pad, pad + 12 * k);
        g.restore();
        g.fillStyle = acc; g.fillRect(pad, pad + 20 * k, 28 * k, Math.max(1, 1.5 * k));
      }
      var text = ws.text || '';
      if (text) {
        var maxLines = ws.size === 's' ? 3 : (ws.size === 'm' ? 3 : 6), px = big * k, lines;
        for (;;) {
          g.font = Math.round(px) + 'px ' + stack;
          lines = wrapText(g, text, W - 2 * pad);
          if (lines.length <= maxLines || px < 11 * k) break;
          px -= 1 * k;
        }
        var lh = px * 1.18, total = lines.length * lh;
        var top = hasTitle ? pad + 34 * k : pad;
        var avail = H - top - pad - (ws.sub ? 20 * k : 0);
        var y0 = kind === 'photo' ? H - pad - (ws.sub ? 22 * k : 0) - total + px * 0.85 : top + Math.max(0, (avail - total) / 2) + px * 0.85;
        g.save(); shadowOn(); g.fillStyle = light;
        lines.slice(0, maxLines).forEach(function (ln, i) { g.fillText(ln, pad, y0 + i * lh); });
        g.restore();
      }
      if (ws.sub) {
        g.save(); shadowOn();
        g.fillStyle = 'rgba(242,238,228,0.7)'; g.font = Math.round(13 * k) + 'px ' + stack;
        g.fillText(ws.sub, pad, H - pad);
        g.restore();
      }
    } else if (kind === 'list') {
      var t2 = (ws.title || '').toUpperCase();
      if (t2) {
        g.save();
        g.fillStyle = acc; g.font = Math.round(12 * k) + 'px ' + stack;
        if (g.letterSpacing !== undefined) g.letterSpacing = Math.round(2 * k) + 'px';
        g.fillText(t2, pad, pad + 12 * k);
        g.restore();
        g.fillStyle = acc; g.fillRect(pad, pad + 20 * k, 28 * k, Math.max(1, 1.5 * k));
      }
      var items = String(ws.lines || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      var startY = pad + (t2 ? 46 * k : 14 * k), step = 24 * k;
      var maxItems = Math.max(1, Math.floor((H - startY - pad + 6 * k) / step));
      g.font = Math.round(15 * k) + 'px ' + stack;
      items.slice(0, maxItems).forEach(function (it, i) {
        var y = startY + i * step;
        g.fillStyle = acc; g.fillRect(pad, y - 8 * k, 5 * k, 5 * k);
        g.save(); shadowOn(); g.fillStyle = light;
        var s = it;
        while (g.measureText(s).width > W - 2 * pad - 16 * k && s.length > 1) s = s.slice(0, -1);
        g.fillText(s === it ? s : s + '…', pad + 16 * k, y);
        g.restore();
      });
    }
    return cv;
  };

  /* ================= iOS profile (.mobileconfig) ================= */
  function xmlEsc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID().toUpperCase();
    var s = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
    return s.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 3 | 8);
      return v.toString(16);
    }).toUpperCase();
  }
  /** clips: [{label, url, pngB64}] */
  RT.buildProfile = function (name, clips) {
    var rootId = 'com.rin.tema.' + uuid().slice(0, 8).toLowerCase();
    var x = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
      '<plist version="1.0">\n<dict>\n\t<key>PayloadContent</key>\n\t<array>\n';
    clips.forEach(function (c, i) {
      x += '\t\t<dict>\n' +
        '\t\t\t<key>FullScreen</key>\n\t\t\t<true/>\n' +
        '\t\t\t<key>Icon</key>\n\t\t\t<data>' + c.pngB64 + '</data>\n' +
        '\t\t\t<key>IsRemovable</key>\n\t\t\t<true/>\n' +
        '\t\t\t<key>Label</key>\n\t\t\t<string>' + xmlEsc(c.label) + '</string>\n' +
        '\t\t\t<key>PayloadDescription</key>\n\t\t\t<string>Web Clip</string>\n' +
        '\t\t\t<key>PayloadDisplayName</key>\n\t\t\t<string>' + xmlEsc(c.label.trim() || ('Icon ' + (i + 1))) + '</string>\n' +
        '\t\t\t<key>PayloadIdentifier</key>\n\t\t\t<string>' + rootId + '.clip' + (i + 1) + '</string>\n' +
        '\t\t\t<key>PayloadType</key>\n\t\t\t<string>com.apple.webClip.managed</string>\n' +
        '\t\t\t<key>PayloadUUID</key>\n\t\t\t<string>' + uuid() + '</string>\n' +
        '\t\t\t<key>PayloadVersion</key>\n\t\t\t<integer>1</integer>\n' +
        '\t\t\t<key>Precomposed</key>\n\t\t\t<true/>\n' +
        '\t\t\t<key>URL</key>\n\t\t\t<string>' + xmlEsc(c.url) + '</string>\n' +
        '\t\t</dict>\n';
    });
    x += '\t</array>\n' +
      '\t<key>PayloadDescription</key>\n\t<string>Иконки темы, созданные в Rin-tema</string>\n' +
      '\t<key>PayloadDisplayName</key>\n\t<string>' + xmlEsc(name) + '</string>\n' +
      '\t<key>PayloadIdentifier</key>\n\t<string>' + rootId + '</string>\n' +
      '\t<key>PayloadOrganization</key>\n\t<string>Rin-tema</string>\n' +
      '\t<key>PayloadRemovalDisallowed</key>\n\t<false/>\n' +
      '\t<key>PayloadType</key>\n\t<string>Configuration</string>\n' +
      '\t<key>PayloadUUID</key>\n\t<string>' + uuid() + '</string>\n' +
      '\t<key>PayloadVersion</key>\n\t<integer>1</integer>\n' +
      '</dict>\n</plist>\n';
    return x;
  };

  /* ================= Preset apps (URL schemes known on iOS) ================= */
  RT.PRESETS = [
    { label: 'Telegram', url: 'tg://' },
    { label: 'WhatsApp', url: 'whatsapp://' },
    { label: 'Instagram', url: 'instagram://' },
    { label: 'YouTube', url: 'youtube://' },
    { label: 'ВКонтакте', url: 'vk://' },
    { label: 'Карты', url: 'maps://' },
    { label: 'Почта', url: 'message://' },
    { label: 'Телефон', url: 'tel://' },
    { label: 'Сообщения', url: 'sms://' },
    { label: 'Заметки', url: 'mobilenotes://' },
    { label: 'Фото', url: 'photos-redirect://' },
    { label: 'Музыка', url: 'music://' },
    { label: 'Календарь', url: 'calshow://' },
    { label: 'FaceTime', url: 'facetime://' },
    { label: 'Файлы', url: 'shareddocuments://' },
    { label: 'Команды', url: 'shortcuts://' },
    { label: 'Safari', url: 'https://www.google.com/' }
  ];
})();
