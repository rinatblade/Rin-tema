/* Rin-tema UI */
(function () {
  'use strict';
  var RT = window.RT;

  /* ---------- tiny DOM helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function h(tag, props) {
    var e = document.createElement(tag), after = null;
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'value') after = v;
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v);
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(e, arguments[i]);
    if (after !== null) e.value = after;
    return e;
  }
  function append(e, kid) {
    if (kid === null || kid === undefined || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { append(e, k); }); return; }
    e.appendChild(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  /* ---------- state ---------- */
  function isWall(st) { return st === 'clear' || st === 'wall'; }
  var S, IMG = {}, WALL = { img: null, ver: 0 }, WID = { img: null }, showGrid = false;

  function defaults() {
    return {
      themeId: 'carbon', fontId: 'montserrat', tab: 'icons',
      icons: [],
      istyle: { style: 'glass', shape: 'squircle', tint: 'none', scale: 62, labelInside: false, hideLabel: false, startRow: 0 },
      wall: { model: 'i15', mode: 'theme', dim: 15, blur: 0, vig: 35 },
      widget: { size: 's', kind: 'text', style: 'glass', title: 'Цитата', text: 'Строго. Красиво. Удобно.', sub: '', lines: 'Купить хлеб\nПозвонить\nОтправить файл', col: 0, row: 0 },
      grid: { dx: 0, dy: 0, pitch: 0 },
      auto: { sel: RT.GLYPH_DEFAULT.slice() },
      profileName: 'Rin-tema', pubWall: true, pubIcons: false
    };
  }
  function merge(dst, src) {
    Object.keys(src || {}).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) dst[k] = merge(dst[k] || {}, v);
      else dst[k] = v;
    });
    return dst;
  }
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { RT.saveState(S); }, 250); }

  /* ---------- feedback widgets ---------- */
  var toastT = 0;
  function toast(t) {
    var el = $('#toast'); el.textContent = t; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3200);
  }
  function busy(text) {
    $('#busy-t').textContent = text; $('#busy-i').style.width = '0%'; $('#busy').hidden = false;
    return {
      set: function (p, t) { if (t) $('#busy-t').textContent = t; $('#busy-i').style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; },
      done: function () { $('#busy').hidden = true; }
    };
  }
  var sheetOnClose = null;
  function openSheet(title, node, onClose) {
    $('#sh-title').textContent = title;
    var b = $('#sh-body'); b.innerHTML = ''; b.appendChild(node);
    $('#shade').hidden = false; $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
    sheetOnClose = onClose || null;
  }
  function closeSheet() {
    if ($('#sheet').hidden) return false;
    $('#sheet').hidden = true; $('#shade').hidden = true;
    var f = sheetOnClose; sheetOnClose = null; if (f) f();
    return true;
  }
  window.rinBack = function () {
    if (closeSheet()) return true;
    if (S && S.tab !== 'icons') { go('icons'); return true; }
    return false;
  };
  function pickImages(multiple) {
    return new Promise(function (res) {
      var inp = $('#file'); inp.multiple = !!multiple; inp.value = '';
      inp.onchange = function () { res(Array.prototype.slice.call(inp.files || [])); };
      inp.click();
    });
  }

  /* ---------- reusable controls ---------- */
  function chips(opts, value, onPick) {
    var row = h('div', { class: 'row' });
    opts.forEach(function (o) {
      row.appendChild(h('button', { class: 'chip' + (o[0] === value ? ' on' : ''), onClick: function () { onPick(o[0]); } }, o[1]));
    });
    return row;
  }
  function slider(name, min, max, val, unit, onInput, step) {
    var out = h('output', null, val + (unit || ''));
    var inp = h('input', { type: 'range', min: min, max: max, step: step || 1, value: val });
    inp.addEventListener('input', function () { out.textContent = inp.value + (unit || ''); onInput(Number(inp.value)); });
    return h('div', { class: 'sl' }, h('span', { class: 'n' }, name), inp, out);
  }
  function toggle(name, note, checked, onChange) {
    var inp = h('input', { type: 'checkbox' }); inp.checked = !!checked;
    inp.addEventListener('change', function () { onChange(inp.checked); });
    return h('label', { class: 'sw' }, h('div', null, name, note ? h('small', null, note) : null), inp, h('span', { class: 'k' }));
  }
  function card(title) {
    var c = h('section', { class: 'card' });
    if (title) c.appendChild(h('h3', null, title));
    for (var i = 1; i < arguments.length; i++) append(c, arguments[i]);
    return c;
  }
  function lbl(t) { return h('div', { class: 'lbl' }, t); }

  /* ---------- rendering context helpers ---------- */
  function wallSettings() { return { mode: S.wall.mode, img: WALL.img, dim: S.wall.dim, blur: S.wall.blur, vig: S.wall.vig }; }
  var wcache = {};
  function wallCanvas(f, tex) {
    var key = [S.themeId, S.wall.model, S.wall.mode, S.wall.dim, S.wall.blur, S.wall.vig, WALL.ver, f].join('|');
    if (wcache[key]) return wcache[key];
    var cv = RT.renderWallpaper(wallSettings(), S.themeId, RT.model(S.wall.model), f, tex);
    wcache[key] = cv;
    var ks = Object.keys(wcache); if (ks.length > 4) delete wcache[ks[0]];
    return cv;
  }
  async function wallFull(b, part) {
    var m = RT.model(S.wall.model), W = m.px[0], H = m.px[1], tex = null;
    if (!(S.wall.mode === 'image' && WALL.img)) {
      tex = await RT.textureAsync(RT.theme(S.themeId), W, H, { scale: W / 390, vignette: S.wall.vig / 100 }, function (p) { if (b) b.set(p * (part || 1)); });
    }
    return wallCanvas(1, tex);
  }
  function iconSpec(ic) {
    var st = S.istyle;
    return { img: IMG[ic.id] || null, label: ic.label, themeId: S.themeId, fontId: S.fontId, style: st.style, shape: st.shape, tint: st.tint, scale: st.scale, labelInside: st.labelInside };
  }
  function cellWall(idx, wc) {
    if (!isWall(S.istyle.style) || !wc) return null;
    var m = RT.model(S.wall.model), c = S.istyle.startRow * 4 + idx;
    var r = RT.iconRect(m, S.grid, c % 4, Math.floor(c / 4)), q = wc.width / m.pt[0];
    return { canvas: wc, rect: { x: r.x * q, y: r.y * q, w: r.w * q, h: r.h * q } };
  }
  function safeName(s) { return String(s || 'x').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'x'; }

  /* ---------- look: theme + font ---------- */
  var bgToken = 0;
  function applyLook() {
    var th = RT.theme(S.themeId);
    document.documentElement.style.setProperty('--acc', th.accent);
    document.documentElement.style.setProperty('--font', RT.fontStack(S.fontId));
    var my = ++bgToken;
    RT.textureAsync(th, 390, 844, { scale: 1, vignette: 0.55 }).then(function (tex) {
      if (my !== bgToken) return;
      var cv = $('#bg'); cv.getContext('2d').drawImage(tex, 0, 0);
    });
  }

  /* ---------- tabs ---------- */
  var TABS = [
    { id: 'icons', name: 'Иконки', svg: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>' },
    { id: 'wall', name: 'Обои', svg: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.3"/><path d="M7 16l3.4-3.4 3 3 2-2L17 16"/>' },
    { id: 'widgets', name: 'Виджеты', svg: '<rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13.5" width="7.5" height="6.5" rx="2"/><rect x="13" y="13.5" width="7.5" height="6.5" rx="2"/>' },
    { id: 'phone', name: 'iPhone', svg: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M10.5 5.8h3M11 18.4h2"/>' },
    { id: 'style', name: 'Стиль', svg: '<path d="M5 8h14M5 16h14"/><circle cx="9" cy="8" r="2.3"/><circle cx="15" cy="16" r="2.3"/>' }
  ];
  function buildTabs() {
    var nav = $('#tabs'); nav.innerHTML = '';
    TABS.forEach(function (t) {
      var b = h('button', { class: 'tab' + (S.tab === t.id ? ' on' : ''), onClick: function () { go(t.id); } },
        h('span', { html: '<svg viewBox="0 0 24 24">' + t.svg + '</svg>' }), t.name);
      nav.appendChild(b);
    });
  }
  function go(id) { S.tab = id; save(); buildTabs(); render(); $('#main').scrollTop = 0; }

  var frame = 0;
  function later(fn) { cancelAnimationFrame(frame); frame = requestAnimationFrame(fn); }

  function render(keepScroll) {
    var main = $('#main'), y = main.scrollTop;
    main.innerHTML = '';
    var t = TABS.filter(function (x) { return x.id === S.tab; })[0];
    $('#ttl').textContent = t ? t.name : '';
    var node;
    if (S.tab === 'icons') node = screenIcons();
    else if (S.tab === 'wall') node = screenWall();
    else if (S.tab === 'widgets') node = screenWidgets();
    else if (S.tab === 'phone') node = screenPhone();
    else node = screenStyle();
    main.appendChild(node);
    if (keepScroll !== false) main.scrollTop = y;
  }


  /* ---------- auto icons from wallpaper ---------- */
  async function pickWall() {
    var f = await pickImages(false); if (!f.length) return false;
    try {
      WALL.img = await RT.blobToCanvas(f[0], 2800); WALL.ver++;
      S.wall.mode = 'image'; save();
      RT.idbPut('wall', await RT.canvasToBlob(WALL.img, 'image/jpeg', 0.9));
      return true;
    } catch (e) { toast('Не удалось прочитать картинку'); return false; }
  }

  function autoCard() {
    var a = S.auto, c = card('Иконки из обоев');
    var thumb = h('canvas', { width: 90, height: 195, style: 'width:90px;height:195px;border-radius:14px;border:1px solid var(--line2);background:#0b0c0e;flex:none' });
    if (WALL.img) {
      var g = thumb.getContext('2d'), iw = WALL.img.width, ih = WALL.img.height, k = Math.max(90 / iw, 195 / ih);
      g.drawImage(WALL.img, (90 - iw * k) / 2, (195 - ih * k) / 2, iw * k, ih * k);
    }
    c.append(h('div', { class: 'row', style: 'flex-wrap:nowrap;align-items:center' }, thumb,
      h('div', { class: 'stack', style: 'flex:1' },
        h('p', { class: 'hint', style: 'margin:0' }, WALL.img ? 'Картинка обоев загружена. Иконки возьмут из неё цвета и фон.' : 'Загрузите картинку, которая будет на обоях iPhone. Иконки сделаются в её стиле.'),
        h('button', {
          class: 'btn ' + (WALL.img ? 'dim' : 'fill'), onClick: async function () { if (await pickWall()) render(); }
        }, WALL.img ? 'Заменить картинку' : 'Загрузить картинку'))));
    c.append(lbl('Какие приложения у вас на iPhone'));
    var row = h('div', { class: 'row' });
    RT.GLYPHS.forEach(function (gl) {
      var on = a.sel.indexOf(gl.id) >= 0;
      row.appendChild(h('button', {
        class: 'chip' + (on ? ' on' : ''), onClick: function () {
          var i = a.sel.indexOf(gl.id); if (i >= 0) a.sel.splice(i, 1); else a.sel.push(gl.id);
          save(); render();
        }
      }, gl.label));
    });
    c.append(row,
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('button', { class: 'chip', onClick: function () { a.sel = RT.GLYPHS.map(function (x) { return x.id; }); save(); render(); } }, 'Выбрать все'),
        h('button', { class: 'chip', onClick: function () { a.sel = []; save(); render(); } }, 'Снять все')),
      h('div', { style: 'height:12px' }),
      h('button', { class: 'btn fill wide', onClick: autoGenerate }, 'Создать иконки'),
      h('p', { class: 'hint' }, 'Приложение не видит, что установлено на iPhone, поэтому отметьте нужные. Иконки получаются по порядку слева направо, сверху вниз. Расставьте их на экране iPhone в таком же порядке, а картинку поставьте на обои: тогда фон каждой иконки совпадёт с обоями. Своих значков можно добавить ниже.'));
    return c;
  }

  async function autoGenerate() {
    if (!WALL.img) { toast('Сначала загрузите картинку обоев'); return; }
    var ids = RT.GLYPHS.filter(function (g) { return S.auto.sel.indexOf(g.id) >= 0; });
    if (!ids.length) { toast('Отметьте хотя бы одно приложение'); return; }
    var b = busy('Создаю иконки…');
    try {
      await RT.ensureFont(S.fontId);
      S.icons.filter(function (i) { return i.glyph; }).forEach(function (i) { delete IMG[i.id]; });
      var rest = S.icons.filter(function (i) { return !i.glyph; });
      var stamp = Date.now().toString(36);
      var fresh = ids.map(function (g) {
        var ic = { id: 'g-' + g.id + '-' + stamp, label: g.label, url: g.url, glyph: g.id };
        IMG[ic.id] = RT.glyphCanvas(g.id, 512, S.fontId);
        return ic;
      });
      S.icons = fresh.concat(rest);
      S.wall.mode = 'image'; S.istyle.style = 'wall'; S.istyle.tint = 'auto'; S.istyle.scale = 70; S.istyle.startRow = 0;
      save(); b.done(); render();
      toast('Готово: ' + fresh.length + ' иконок. Теперь вкладка «iPhone».');
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }

  /* ================= SCREEN: icons ================= */
  var tileRefs = [];
  function drawTile(cv, ic, idx, wc) {
    var N = 192; cv.width = cv.height = N;
    var g = cv.getContext('2d'); g.clearRect(0, 0, N, N);
    g.drawImage(RT.renderIcon(iconSpec(ic), N, { wall: cellWall(idx, wc) }), 0, 0);
  }
  function redrawTiles() {
    var wc = isWall(S.istyle.style) ? wallCanvas(0.25) : null;
    tileRefs.forEach(function (r, i) { if (S.icons[i]) drawTile(r, S.icons[i], i, wc); });
  }

  function screenIcons() {
    var st = S.istyle, root = h('div');
    root.appendChild(autoCard());
    var c1 = card('Материал иконок');
    c1.append(
      chips([['wall', 'Как обои'], ['glass', 'Стекло'], ['texture', 'Фактура'], ['clear', 'Прозрачный'], ['solid', 'Однотонный']], st.style, function (v) { st.style = v; save(); render(); }),
      lbl('Форма'),
      chips([['squircle', 'Скруглённый'], ['circle', 'Круг'], ['square', 'Квадрат']], st.shape, function (v) { st.shape = v; save(); render(); }),
      lbl('Цвет значка'),
      chips([['auto', 'Авто'], ['none', 'Как есть'], ['light', 'Светлый'], ['accent', 'Акцент темы']], st.tint, function (v) { st.tint = v; save(); render(); }),
      lbl('Размер значка'),
      slider('Размер', 40, 90, st.scale, '%', function (v) { st.scale = v; save(); later(redrawTiles); }),
      toggle('Подпись на иконке', 'Название рисуется шрифтом, выбранным на вкладке «Стиль»', st.labelInside, function (v) { st.labelInside = v; save(); render(); }),
      toggle('Скрыть подпись iOS', 'Под иконкой на iPhone не будет текста', st.hideLabel, function (v) { st.hideLabel = v; save(); })
    );
    if (isWall(st.style)) {
      c1.append(
        lbl(st.style === 'wall' ? 'Фон иконки = размытый кусочек ваших обоев' : 'Прозрачный фон = кусочек ваших обоев'),
        slider('Начать со строки', 1, 6, st.startRow + 1, '', function (v) { st.startRow = v - 1; save(); later(redrawTiles); }),
        h('p', { class: 'hint' }, 'Расставьте иконки на экране iPhone в том же порядке, что на сетке во вкладке «Обои». Подгонка положения — там же.')
      );
    }
    root.appendChild(c1);

    var c2 = card('Значки');
    c2.append(h('div', { class: 'row' },
      h('button', { class: 'btn fill', onClick: onAddImages }, '+ Картинки'),
      h('button', { class: 'btn dim', onClick: onAddPresets }, '+ Приложения')));
    c2.append(h('p', { class: 'hint' }, 'Добавляйте скачанные значки (лучше PNG с прозрачным фоном). Нажмите на значок, чтобы указать ссылку или заменить картинку.'));
    tileRefs = [];
    if (!S.icons.length) {
      c2.append(h('div', { class: 'empty', style: 'margin-top:12px' }, 'Пока пусто. Нажмите «+ Картинки» и выберите значки из галереи.'));
    } else {
      var grid = h('div', { class: 'grid', style: 'margin-top:14px' });
      S.icons.forEach(function (ic, i) {
        var cv = h('canvas', { width: 192, height: 192 });
        tileRefs.push(cv);
        grid.appendChild(h('button', { class: 'tile', onClick: function () { editIcon(i); } }, cv,
          h('span', null, ic.label || '—'),
          (ic.url && ic.url.trim()) ? null : h('span', { class: 'no' }, 'нет ссылки')));
      });
      c2.appendChild(grid);
    }
    root.appendChild(c2);

    root.appendChild(card('Результат',
      h('div', { class: 'stack' },
        h('button', { class: 'btn fill wide', onClick: function () { go('phone'); } }, 'Собрать профиль для iPhone'),
        h('button', { class: 'btn dim wide', onClick: exportIconPngs }, 'Сохранить PNG в галерею'))));
    later(redrawTiles);
    RT.ensureFont(S.fontId).then(function () { later(redrawTiles); });
    return root;
  }

  async function onAddImages() {
    var files = await pickImages(true);
    if (!files.length) return;
    var b = busy('Добавляю значки…'), n = 0;
    for (var i = 0; i < files.length; i++) {
      try {
        var cv = await RT.blobToCanvas(files[i], 1024);
        var id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        IMG[id] = cv;
        RT.idbPut('icon:' + id, await RT.canvasToBlob(cv));
        var nm = String(files[i].name || '').replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').trim().slice(0, 20);
        S.icons.push({ id: id, label: nm || 'Иконка', url: '' });
        n++;
      } catch (e) { /* skip bad file */ }
      b.set((i + 1) / files.length);
    }
    b.done(); save(); render();
    if (n) toast('Добавлено: ' + n + '. Нажмите на значок и укажите ссылку.');
    else toast('Не удалось прочитать картинки');
  }

  function onAddPresets() {
    var box = h('div', { class: 'row' });
    RT.PRESETS.forEach(function (p) {
      box.appendChild(h('button', {
        class: 'chip', onClick: function () {
          S.icons.push({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: p.label, url: p.url });
          save(); closeSheet(); render(); toast('Добавлено: ' + p.label + '. Картинку можно задать, нажав на значок.');
        }
      }, p.label));
    });
    openSheet('Приложения', h('div', null,
      h('p', { class: 'hint', style: 'margin-top:0' }, 'Готовые ссылки для открытия приложений на iPhone. Нужное приложение должно быть установлено.'), box));
  }

  function editIcon(i) {
    var ic = S.icons[i]; if (!ic) return;
    var prev = h('canvas', { width: 192, height: 192, style: 'width:132px;height:132px;display:block;margin:0 auto 14px' });
    function redraw() { drawTile(prev, ic, i, isWall(S.istyle.style) ? wallCanvas(0.25) : null); }
    redraw();
    var nameIn = h('input', { type: 'text', value: ic.label, maxlength: 24 });
    nameIn.addEventListener('input', function () { ic.label = nameIn.value; save(); redraw(); });
    var urlIn = h('input', { type: 'text', value: ic.url, placeholder: 'например tg:// или https://…', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
    urlIn.addEventListener('input', function () { ic.url = urlIn.value; save(); });
    var sel = h('select', null, h('option', { value: '' }, 'Подставить приложение…'));
    RT.PRESETS.forEach(function (p) { sel.appendChild(h('option', { value: p.url }, p.label + '  ' + p.url)); });
    sel.addEventListener('change', function () { if (sel.value) { urlIn.value = sel.value; ic.url = sel.value; save(); } });
    var body = h('div', null, prev,
      lbl('Название'), nameIn,
      lbl('Ссылка при нажатии'), urlIn, h('div', { style: 'height:8px' }), sel,
      h('p', { class: 'hint' }, 'Ссылка открывает приложение (схема вида tg://) или сайт (https://). Без ссылки иконка не попадёт в профиль.'),
      h('div', { class: 'row', style: 'margin-top:14px' },
        h('button', {
          class: 'btn dim', onClick: async function () {
            var f = await pickImages(false); if (!f.length) return;
            try {
              var cv = await RT.blobToCanvas(f[0], 1024); IMG[ic.id] = cv; delete ic.glyph;
              RT.idbPut('icon:' + ic.id, await RT.canvasToBlob(cv)); redraw();
            } catch (e) { toast('Не удалось прочитать картинку'); }
          }
        }, 'Заменить картинку'),
        h('button', {
          class: 'btn danger', onClick: function () {
            S.icons.splice(i, 1); delete IMG[ic.id]; RT.idbDel('icon:' + ic.id); save(); closeSheet(); render();
          }
        }, 'Удалить')),
      h('button', { class: 'btn fill wide', style: 'margin-top:12px', onClick: closeSheet }, 'Готово'));
    openSheet('Значок', body, function () { render(); });
  }

  async function exportIconPngs() {
    if (!S.icons.length) { toast('Сначала добавьте значки'); return; }
    var b = busy('Сохраняю PNG…');
    try {
      await RT.ensureFont(S.fontId);
      var m = RT.model(S.wall.model), clear = isWall(S.istyle.style);
      var wc = clear ? await wallFull(b, 0.5) : null, size = clear ? 60 * m.k : 512, ok = 0;
      for (var i = 0; i < S.icons.length; i++) {
        var cv = RT.renderIcon(iconSpec(S.icons[i]), size, { wall: cellWall(i, wc) });
        var r = RT.saveImage('Rin-icon-' + (i + 1) + '-' + safeName(S.icons[i].label) + '.png', cv);
        if (r === 'ok') ok++;
        b.set(0.5 + 0.5 * (i + 1) / S.icons.length); await tick();
      }
      b.done();
      toast(ok ? 'Сохранено в Галерею, альбом Rin-tema: ' + ok : 'Не удалось сохранить');
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }

  /* ================= SCREEN: wallpaper ================= */
  function screenWall() {
    var w = S.wall, root = h('div');
    var pcv = h('canvas');
    function drawPrev() {
      var wc = wallCanvas(0.22);
      pcv.width = wc.width; pcv.height = wc.height;
      var g = pcv.getContext('2d'); g.drawImage(wc, 0, 0);
      if (showGrid) {
        var m = RT.model(w.model), q = wc.width / m.pt[0], th = RT.theme(S.themeId);
        g.strokeStyle = th.accent; g.fillStyle = th.accent; g.lineWidth = Math.max(1, q * 0.9);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = Math.round(11 * q) + 'px sans-serif';
        var n = 1;
        for (var r = 0; r < 6; r++) for (var c = 0; c < 4; c++) {
          var rc = RT.iconRect(m, S.grid, c, r);
          RT.roundRect(g, rc.x * q, rc.y * q, rc.w * q, rc.h * q, 13 * q); g.stroke();
          g.fillText(String(n++), (rc.x + 30) * q, (rc.y + 30) * q);
        }
      }
    }
    drawPrev();
    root.appendChild(h('div', { class: 'phone' }, pcv));

    var sel = h('select', null);
    RT.MODELS.forEach(function (m) { sel.appendChild(h('option', { value: m.id }, m.name + '  ' + m.px[0] + '×' + m.px[1])); });
    sel.value = w.model;
    sel.addEventListener('change', function () { w.model = sel.value; save(); render(); });

    var c1 = card('Обои');
    c1.append(lbl('Модель iPhone'), sel, lbl('Основа'),
      chips([['theme', 'Фактура темы'], ['image', 'Своя картинка']], w.mode, function (v) { w.mode = v; save(); render(); }));
    if (w.mode === 'image') {
      c1.append(h('div', { style: 'margin-top:12px' }, h('button', {
        class: 'btn dim wide', onClick: async function () {
          var f = await pickImages(false); if (!f.length) return;
          try {
            WALL.img = await RT.blobToCanvas(f[0], 2800); WALL.ver++;
            RT.idbPut('wall', await RT.canvasToBlob(WALL.img, 'image/jpeg', 0.9)); render();
          } catch (e) { toast('Не удалось прочитать картинку'); }
        }
      }, WALL.img ? 'Заменить картинку' : 'Выбрать картинку')));
    }
    c1.append(lbl('Эффекты'),
      slider('Затемнение', 0, 70, w.dim, '%', function (v) { w.dim = v; save(); later(drawPrev); }));
    if (w.mode === 'image') c1.append(slider('Размытие', 0, 24, w.blur, '', function (v) { w.blur = v; save(); later(drawPrev); }));
    c1.append(slider('Виньетка', 0, 100, w.vig, '%', function (v) { w.vig = v; save(); later(drawPrev); }));
    root.appendChild(c1);

    var c2 = card('Сетка иконок');
    c2.append(
      toggle('Показать сетку на обоях', 'Нумерация ячеек для «Прозрачного» стиля', showGrid, function (v) { showGrid = v; later(drawPrev); }),
      slider('Сдвиг по X', -30, 30, S.grid.dx, ' pt', function (v) { S.grid.dx = v; save(); later(drawPrev); }),
      slider('Сдвиг по Y', -40, 40, S.grid.dy, ' pt', function (v) { S.grid.dy = v; save(); later(drawPrev); }),
      slider('Шаг строк', -12, 12, S.grid.pitch, ' pt', function (v) { S.grid.pitch = v; save(); later(drawPrev); }),
      h('p', { class: 'hint' }, 'Сетка рассчитана по размерам экрана и может немного отличаться на вашем iPhone. Нажмите «Тестовые обои с сеткой», поставьте их на iPhone и подгоните сдвиги так, чтобы ячейки совпали с иконками.'),
      h('button', { class: 'btn dim wide', style: 'margin-top:10px', onClick: exportGridTest }, 'Тестовые обои с сеткой'));
    root.appendChild(c2);

    root.appendChild(card('Результат', h('div', { class: 'stack' },
      h('button', { class: 'btn fill wide', onClick: function () { exportWallpaper(false); } }, 'Сохранить в галерею'),
      h('button', { class: 'btn dim wide', onClick: function () { exportWallpaper(true); } }, 'Передать на iPhone'))));
    return root;
  }

  async function exportWallpaper(toPhone) {
    var b = busy('Рисую обои…');
    try {
      var wc = await wallFull(b, 0.9), name = 'Rin-tema-wallpaper.png';
      if (toPhone) {
        var base = RT.serve(name, RT.b64of(wc), 'image/png');
        b.done(); showTransfer(base);
      } else {
        var r = RT.saveImage(name, wc); b.done();
        toast(r === 'ok' ? 'Сохранено в Галерею, альбом Rin-tema' : 'Не удалось сохранить: ' + r);
      }
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }
  async function exportGridTest() {
    var m = RT.model(S.wall.model), cv = RT.renderGridTest(m, S.grid, S.themeId, 1);
    var r = RT.saveImage('Rin-tema-grid-test.png', cv);
    toast(r === 'ok' ? 'Тестовые обои сохранены в Галерею' : 'Не удалось сохранить: ' + r);
  }

  /* ================= SCREEN: widgets ================= */
  function screenWidgets() {
    var ws = S.widget, root = h('div');
    var pcv = h('canvas');
    function drawPrev() {
      var m = RT.model(S.wall.model);
      var wc = ws.kind === 'clear' || isWall(ws.style) ? wallCanvas(0.5) : null;
      var cv = RT.renderWidget(ws2(), S.themeId, S.fontId, m, S.grid, 0.5, wc);
      pcv.width = cv.width; pcv.height = cv.height;
      pcv.style.borderRadius = (22 * m.k * 0.5 * (cv.width < 400 ? 1 : 1)) + 'px';
      pcv.getContext('2d').drawImage(cv, 0, 0);
      pcv.style.width = cv.width > 330 ? '100%' : cv.width + 'px';
    }
    function ws2() { return { size: ws.size, kind: ws.kind, style: ws.style, title: ws.title, text: ws.text, sub: ws.sub, lines: ws.lines, img: WID.img, col: ws.col, row: ws.row }; }
    drawPrev();
    RT.ensureFont(S.fontId).then(function () { later(drawPrev); });
    root.appendChild(h('div', { class: 'wprev' }, pcv));

    var c1 = card('Виджет');
    c1.append(lbl('Размер'),
      chips([['s', 'Малый'], ['m', 'Средний'], ['l', 'Большой']], ws.size, function (v) { ws.size = v; if (v !== 's') ws.col = 0; save(); render(); }),
      lbl('Тип'),
      chips([['text', 'Надпись'], ['list', 'Список'], ['photo', 'Фото'], ['clear', 'Прозрачный фон']], ws.kind, function (v) { ws.kind = v; save(); render(); }));
    if (ws.kind === 'text' || ws.kind === 'list') {
      c1.append(lbl('Материал'), chips([['wall', 'Как обои'], ['glass', 'Стекло'], ['texture', 'Фактура'], ['clear', 'Прозрачный'], ['solid', 'Однотонный']], ws.style, function (v) { ws.style = v; save(); render(); }));
    }
    root.appendChild(c1);

    var c2 = card('Содержимое');
    function field(name, key, multiline, ph) {
      var inp = multiline ? h('textarea', { placeholder: ph || '' }) : h('input', { type: 'text', placeholder: ph || '', maxlength: 60 });
      inp.value = ws[key] || '';
      inp.addEventListener('input', function () { ws[key] = inp.value; save(); later(drawPrev); });
      c2.append(lbl(name), inp);
    }
    if (ws.kind === 'text') { field('Заголовок', 'title', false, 'Например: Цитата'); field('Основной текст', 'text', true, 'Текст на виджете'); field('Подпись', 'sub', false, ''); }
    else if (ws.kind === 'list') { field('Заголовок', 'title', false, 'Например: Дела'); field('Строки списка (каждая с новой строки)', 'lines', true, ''); }
    else if (ws.kind === 'photo') {
      c2.append(h('button', {
        class: 'btn dim wide', onClick: async function () {
          var f = await pickImages(false); if (!f.length) return;
          try { WID.img = await RT.blobToCanvas(f[0], 1600); RT.idbPut('widget', await RT.canvasToBlob(WID.img, 'image/jpeg', 0.9)); later(drawPrev); }
          catch (e) { toast('Не удалось прочитать картинку'); }
        }
      }, WID.img ? 'Заменить фото' : 'Выбрать фото'));
      field('Надпись', 'text', true, 'Подпись на фото'); field('Мелкая подпись', 'sub', false, '');
    } else {
      c2.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Фон виджета вырезается из ваших обоев. Подходит как подложка для виджетов Widgy, Scriptable и др. — и как «невидимый» фон.'));
    }
    if (ws.kind === 'clear' || ((ws.kind === 'text' || ws.kind === 'list') && isWall(ws.style))) {
      c2.append(lbl('Положение на экране'));
      if (ws.size === 's') c2.append(slider('Колонка', 1, 2, ws.col + 1, '', function (v) { ws.col = v - 1; save(); later(drawPrev); }));
      c2.append(slider('Строка', 1, 4, ws.row + 1, '', function (v) { ws.row = v - 1; save(); later(drawPrev); }));
    }
    root.appendChild(c2);

    root.appendChild(card('Результат', h('div', { class: 'stack' },
      h('button', { class: 'btn fill wide', onClick: function () { exportWidget(false); } }, 'Сохранить в галерею'),
      h('button', { class: 'btn dim wide', onClick: function () { exportWidget(true); } }, 'Передать на iPhone'),
      h('p', { class: 'hint', style: 'margin:0' }, 'Свой виджет iOS не принимает как программу. Картинку ставят через виджет «Фото» или в Widgy: добавьте её как фон и наложите живые часы, погоду и т.д.'))));
    return root;
  }
  async function exportWidget(toPhone) {
    var b = busy('Рисую виджет…');
    try {
      await RT.ensureFont(S.fontId);
      var ws = S.widget, m = RT.model(S.wall.model), needWall = ws.kind === 'clear' || isWall(ws.style);
      var wc = needWall ? await wallFull(b, 0.9) : null;
      var cv = RT.renderWidget({ size: ws.size, kind: ws.kind, style: ws.style, title: ws.title, text: ws.text, sub: ws.sub, lines: ws.lines, img: WID.img, col: ws.col, row: ws.row }, S.themeId, S.fontId, m, S.grid, 1, wc);
      var name = 'Rin-widget-' + ws.kind + '-' + ws.size + '.png';
      if (toPhone) { var base = RT.serve(name, RT.b64of(cv), 'image/png'); b.done(); showTransfer(base); }
      else { var r = RT.saveImage(name, cv); b.done(); toast(r === 'ok' ? 'Сохранено в Галерею, альбом Rin-tema' : 'Не удалось сохранить: ' + r); }
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }

  /* ================= SCREEN: iPhone transfer ================= */
  var LAST = { profile: null };
  async function makeProfile(b) {
    var withUrl = S.icons.map(function (ic, i) { return { ic: ic, i: i }; }).filter(function (x) { return x.ic.url && x.ic.url.trim(); });
    if (!S.icons.length) { toast('Сначала добавьте значки на вкладке «Иконки»'); return null; }
    if (!withUrl.length) { toast('Укажите ссылку хотя бы у одной иконки: нажмите на значок'); return null; }
    await RT.ensureFont(S.fontId);
    var wc = isWall(S.istyle.style) ? await wallFull(b, 0.4) : null, clips = [];
    for (var k = 0; k < withUrl.length; k++) {
      var x = withUrl[k], cv = RT.renderIcon(iconSpec(x.ic), 180, { bleed: true, wall: cellWall(x.i, wc) });
      clips.push({ label: S.istyle.hideLabel ? '\u2800' : (x.ic.label || ' '), url: x.ic.url.trim(), pngB64: RT.b64of(cv) });
      if (b) b.set(0.4 + 0.5 * (k + 1) / withUrl.length);
      if (k % 3 === 2) await tick();
    }
    var xml = RT.buildProfile(S.profileName || 'Rin-tema', clips);
    LAST.profile = RT.strToB64(xml);
    return { b64: LAST.profile, count: clips.length, skipped: S.icons.length - withUrl.length };
  }

  async function prepareForPhone() {
    var b = busy('Собираю профиль…');
    try {
      var p = await makeProfile(b);
      if (!p) { b.done(); return; }
      var base = RT.serve('Rin-tema.mobileconfig', p.b64, 'application/x-apple-aspen-config');
      if (S.pubWall && base.indexOf('ERR') !== 0) {
        b.set(0.92, 'Рисую обои…');
        var wc = await wallFull(null, 1);
        RT.serve('Rin-tema-wallpaper.png', RT.b64of(wc), 'image/png');
      }
      if (S.pubIcons && base.indexOf('ERR') !== 0) {
        b.set(0.96, 'Готовлю иконки PNG…');
        for (var i = 0; i < S.icons.length; i++) {
          var cv = RT.renderIcon(iconSpec(S.icons[i]), 512, { wall: cellWall(i, isWall(S.istyle.style) ? wallCanvas(1) : null) });
          RT.serve('Rin-icon-' + (i + 1) + '-' + safeName(S.icons[i].label) + '.png', RT.b64of(cv), 'image/png');
        }
      }
      b.done();
      if (p.skipped) toast('Без ссылки пропущено иконок: ' + p.skipped);
      showTransfer(base);
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }

  async function profileToFile(share) {
    var b = busy('Собираю профиль…');
    try {
      var p = await makeProfile(b); b.done();
      if (!p) return;
      var r = share ? RT.shareFile('Rin-tema.mobileconfig', p.b64, 'application/x-apple-aspen-config')
        : RT.saveFile('Rin-tema.mobileconfig', p.b64, 'application/x-apple-aspen-config');
      if (r !== 'ok') toast('Не удалось: ' + r); else if (!share) toast('Сохранено в Загрузки, папка Rin-tema');
    } catch (e) { b.done(); toast('Ошибка: ' + e.message); }
  }

  function screenPhone() {
    var root = h('div');
    var nameIn = h('input', { type: 'text', value: S.profileName, maxlength: 30 });
    nameIn.addEventListener('input', function () { S.profileName = nameIn.value; save(); });
    root.appendChild(card('Профиль с иконками',
      lbl('Название профиля'), nameIn,
      h('p', { class: 'hint' }, 'В профиль попадут иконки, у которых указана ссылка: ' + S.icons.filter(function (i) { return i.url && i.url.trim(); }).length + ' из ' + S.icons.length + '.'),
      toggle('Добавить обои', 'Будут доступны для скачивания на iPhone', S.pubWall, function (v) { S.pubWall = v; save(); }),
      toggle('Добавить иконки в PNG', 'Для ярлыков в «Командах» или «Фото»', S.pubIcons, function (v) { S.pubIcons = v; save(); }),
      h('div', { class: 'stack', style: 'margin-top:12px' },
        h('button', { class: 'btn fill wide', onClick: prepareForPhone }, 'Передать на iPhone'),
        h('div', { class: 'row' },
          h('button', { class: 'btn dim', style: 'flex:1', onClick: function () { profileToFile(false); } }, 'В Загрузки'),
          h('button', { class: 'btn dim', style: 'flex:1', onClick: function () { profileToFile(true); } }, 'Отправить…')))));
    root.appendChild(card('Как установить',
      h('ol', { class: 'steps' },
        h('li', null, 'Подключите iPhone к той же Wi-Fi сети, что и этот телефон.'),
        h('li', null, 'Нажмите «Передать на iPhone» и наведите камеру iPhone на QR-код.'),
        h('li', null, 'В Safari откройте «Rin-tema.mobileconfig», нажмите «Разрешить».'),
        h('li', null, 'На iPhone: Настройки → «Профиль загружен» → Установить.'),
        h('li', null, 'Иконки появятся на экране «Домой». Старые иконки уберите в Библиотеку приложений.'),
        h('li', null, 'Обои: откройте картинку в Safari, удерживайте, «Сохранить в Фото», затем Обои → Добавить.')),
      h('p', { class: 'hint', style: 'margin:0' }, 'Профиль не подписан Apple, поэтому iOS покажет предупреждение — для своих профилей это нормально. Иконки открывают приложения по ссылке, поэтому при запуске на мгновение мелькает заставка. Если Wi-Fi нет, нажмите «Отправить…» и передайте файл любым мессенджером, затем откройте его на iPhone.')));
    return root;
  }

  function showTransfer(base) {
    var body = h('div');
    if (!base || base.indexOf('ERR') === 0) {
      var nowifi = base === 'ERR:NOWIFI';
      body.append(
        h('p', { class: 'hint', style: 'margin-top:0' }, nowifi ? 'Телефон не подключён к Wi-Fi. Подключитесь к той же сети, что и iPhone (или включите точку доступа и подключите к ней iPhone), и повторите.' : 'Не удалось запустить передачу: ' + base),
        h('button', { class: 'btn fill wide', onClick: closeSheet }, 'Понятно'));
      openSheet('Нет сети', body); return;
    }
    var copy = h('button', {
      class: 'btn dim', onClick: function () {
        try { navigator.clipboard.writeText(base).then(function () { toast('Адрес скопирован'); }, function () { toast('Выделите адрес и скопируйте'); }); }
        catch (e) { toast('Выделите адрес и скопируйте'); }
      }
    }, 'Копировать адрес');
    body.append(
      h('p', { class: 'hint', style: 'margin:0 0 12px' }, 'Наведите камеру iPhone на код или введите адрес в Safari. Оставьте это приложение открытым, пока файл не скачается.'),
      h('div', { class: 'qr' }, RT.qrCanvas(base, 432)),
      h('div', { class: 'url' }, base),
      h('div', { class: 'row', style: 'margin-top:12px' },
        copy,
        h('button', {
          class: 'btn danger', onClick: function () { if (RT.hasAndroid) window.Android.stopServer(); closeSheet(); toast('Передача остановлена'); }
        }, 'Остановить')));
    openSheet('Передача на iPhone', body);
  }

  /* ================= SCREEN: style (themes + fonts) ================= */
  function screenStyle() {
    var root = h('div');
    var tg = h('div', { class: 'themes' });
    RT.THEMES.forEach(function (th) {
      var cv = h('canvas', { width: 240, height: 144 });
      cv.getContext('2d').drawImage(RT.texture(th, 240, 144, { scale: 240 / 190, vignette: 0.3 }), 0, 0);
      tg.appendChild(h('button', {
        class: 'theme' + (th.id === S.themeId ? ' on' : ''), onClick: function () {
          S.themeId = th.id; save(); applyLook(); render();
        }
      }, cv, h('div', { class: 't' }, h('i', { style: 'background:' + th.accent }), th.name)));
    });
    root.appendChild(card('Тема оформления', tg,
      h('p', { class: 'hint' }, 'Тема задаёт фактуру и цвет акцента приложения, а также материал иконок, обоев и виджетов.')));

    var fl = h('div', { class: 'fonts' });
    RT.FONTS.forEach(function (f) {
      fl.appendChild(h('button', {
        class: 'fnt' + (f.id === S.fontId ? ' on' : ''), onClick: function () {
          S.fontId = f.id; save(); applyLook(); RT.ensureFont(f.id).then(function () { render(); }); render();
        }
      }, h('div', null,
        h('span', { class: 'a', style: 'font-family:"' + f.family + '",sans-serif' }, 'Строгий стиль · Rin-tema 0123'),
        h('span', { class: 'b' }, f.family + ' — ' + f.note))));
    });
    root.appendChild(card('Русский шрифт', fl,
      h('p', { class: 'hint' }, 'Шрифт применяется в приложении, на подписях иконок и на виджетах.')));
    return root;
  }

  /* ================= boot ================= */
  async function loadImages() {
    for (var i = 0; i < S.icons.length; i++) {
      var ic = S.icons[i];
      if (ic.glyph && RT.GLYPH[ic.glyph]) { IMG[ic.id] = RT.glyphCanvas(ic.glyph, 512, S.fontId); continue; }
      var blob = await RT.idbGet('icon:' + ic.id);
      if (blob) { try { IMG[ic.id] = await RT.blobToCanvas(blob, 1024); } catch (e) { /* ignore */ } }
    }
    var wb = await RT.idbGet('wall');
    if (wb) { try { WALL.img = await RT.blobToCanvas(wb, 2800); WALL.ver++; } catch (e) { /* ignore */ } }
    var xb = await RT.idbGet('widget');
    if (xb) { try { WID.img = await RT.blobToCanvas(xb, 1600); } catch (e) { /* ignore */ } }
  }

  async function boot() {
    S = merge(defaults(), RT.loadState() || {});
    if (!Array.isArray(S.icons)) S.icons = [];
    $('#shade').onclick = closeSheet;
    $('#sh-x').onclick = closeSheet;
    buildTabs(); applyLook(); render();
    await loadImages();
    render();
    RT.ensureFont(S.fontId).then(function () { render(); });
  }
  window.RinApp = { get state() { return S; }, IMG: IMG, go: go, render: render, wallFull: wallFull, makeProfile: makeProfile, iconSpec: iconSpec, showTransfer: showTransfer, busy: busy };
  boot();
})();
