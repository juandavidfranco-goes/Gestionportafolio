(function () {
  'use strict';
  var KEY = 'kiowa-discovery-v1';
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('#stage'), wrap = $('#wrap');

  function clean(o) {
    o = o && typeof o === 'object' ? o : {};
    var strings = function (x) {
      var r = {};
      if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { if (typeof x[k] === 'string') r[k] = x[k]; });
      return r;
    };
    var gembas = Array.isArray(o.gembas) && o.gembas.length ? o.gembas.map(strings) : [{}];
    var notes = (Array.isArray(o.notes) ? o.notes : []).filter(Boolean).map(function (n) {
      return { x: +n.x || 0, y: +n.y || 0, t: String(n.t || ''), star: !!n.star };
    });
    return { v: strings(o.v), gembas: gembas, cur: Math.min(Math.max(o.cur | 0, 0), gembas.length - 1), notes: notes };
  }
  function read() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return clean(); } }
  var S = read();

  function skipEl(k, v) { return k === 'el' ? undefined : v; }
  var savedEl = $('#saved'), savedT;
  function status(t) {
    savedEl.textContent = t; clearTimeout(savedT);
    savedT = setTimeout(function () { savedEl.textContent = 'Se guarda solo en este navegador'; }, 2500);
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(S, skipEl)); status('Guardado'); }
    catch (e) { status('No se pudo guardar; use «Guardar archivo»'); }
  }

  var sel = function () { return S.v['arb.sel'] || ''; };
  // Traduce la clave de un campo al lugar donde vive el dato
  function slot(k) {
    if (k.indexOf('g.') === 0) return [S.gembas[S.cur], k];
    if (k === '@opp') return [S.v, sel() ? 'arb.opp' + sel() : 'arb.oppfree'];
    return [S.v, k];
  }
  function get(k) { var s = slot(k); return s[0][s[1]]; }
  function set(k, v) { var s = slot(k); if (v === '') delete s[0][s[1]]; else s[0][s[1]] = v; }
  function visitKey(id) {
    var p = id.split('.'), n = p[0] === 'sel' ? (sel() || 'free') : p[0];
    return 'arb.vis' + n + p[1];
  }
  function auto(k) {
    if (k === 'outcome') return S.v['arb.outcome'] || '';
    if (k === 'beneficio') return get('@opp') || '';
    if (k === 'solucion') return [1, 2, 3].filter(function (n) { return S.v['exp' + n + '.dec'] === 'escalar'; })
      .map(function (n) { return S.v['sol' + n] || 'la solución ' + n; }).join(' y ');
    return '';
  }

  function fit(el) {
    if (el.tagName !== 'TEXTAREA' || el.dataset.h) return;
    var size = +el.dataset.size || 10;
    el.style.fontSize = size + 'px';
    while (el.scrollHeight > el.clientHeight + 1 && size > 6) { size -= .5; el.style.fontSize = size + 'px'; }
  }
  function fitBet() {
    var b = $('.bet'); if (!b) return;
    var size = 13; b.style.fontSize = size + 'px';
    while ($('p', b).offsetHeight > b.clientHeight && size > 8) { size -= .5; b.style.fontSize = size + 'px'; }
  }

  function render(skip) {
    $$('[data-k]').forEach(function (el) {
      if (el !== skip) { var v = get(el.dataset.k); el.value = v === undefined ? (el.dataset.default || '') : v; fit(el); }
    });
    $$('[data-visit]').forEach(function (el) { if (el !== skip) el.value = S.v[visitKey(el.dataset.visit)] || ''; });
    $$('[data-check]').forEach(function (b) { b.setAttribute('aria-pressed', get(b.dataset.check) === '1'); });
    $$('[data-radio]').forEach(function (b) { b.setAttribute('aria-pressed', get(b.dataset.radio) === b.dataset.val); });
    $$('[data-mirror]').forEach(function (m) {
      var k = m.dataset.mirror, t;
      if (k === '@gemba') t = String(S.cur + 1);
      else if (k === '@opptitle') t = 'Oportunidad ' + sel() + ' ●';
      else t = S.v[k] ? (m.classList.contains('foco') ? 'Foco: ' : '') + S.v[k] : m.dataset.empty;
      m.textContent = t; m.title = t;
    });
    $$('[data-slot]').forEach(function (el) {
      if (el === skip) return;
      el.textContent = S.v['bet.' + el.dataset.slot] || auto(el.dataset.slot);
    });
    fitBet();
    var g = $('#gsel');
    if (g) {
      g.textContent = '';
      S.gembas.forEach(function (x, i) {
        var o = document.createElement('option');
        o.value = i; o.textContent = 'Gemba ' + (i + 1) + (x['g.quien'] ? ' · ' + x['g.quien'].slice(0, 24) : '');
        g.appendChild(o);
      });
      g.value = S.cur;
    }
    // el consentimiento toma el nombre del producto
    $$('.t span').forEach(function (s) {
      if (!s.dataset.tpl) { if (s.textContent.indexOf('[producto]') < 0) return; s.dataset.tpl = s.textContent; }
      s.textContent = s.dataset.tpl.replace('[producto]', (S.v['meta.producto'] || '').trim() || '[producto]');
    });
  }

  document.addEventListener('input', function (e) {
    var el = e.target, d = el.dataset || {};
    if (d.k) { set(d.k, el.value); if (d.k === 'meta.portafolio' && el.value === '') S.v[d.k] = ''; fit(el); }
    else if (d.visit) set(visitKey(d.visit), el.value);
    else if (d.slot) set('bet.' + d.slot, el.textContent.trim());
    else return;
    persist(); render(el);
  });

  // las cajas pequeñas se agrandan mientras se escribe
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (el.tagName !== 'TEXTAREA' || !el.dataset.k || el.offsetHeight >= 34) return;
    el.dataset.h = el.style.height;
    el.style.height = '48px'; el.style.zIndex = 8; el.style.fontSize = el.dataset.size + 'px';
  });
  document.addEventListener('focusout', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.h) { el.style.height = el.dataset.h; el.style.zIndex = ''; delete el.dataset.h; fit(el); el.scrollTop = 0; }
  });
  window.addEventListener('beforeprint', function () { if (document.activeElement) document.activeElement.blur(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-check],[data-radio]');
    if (!b) return;
    if (b.dataset.check) set(b.dataset.check, get(b.dataset.check) === '1' ? '' : '1');
    else set(b.dataset.radio, get(b.dataset.radio) === b.dataset.val ? '' : b.dataset.val);
    persist(); render();
  });

  /* actores en el mapa (lienzo 1): clic en un círculo y se escribe el nombre */
  var CX = 446.45, CY = 221.05, R = 104.55;
  var measure = document.createElement('canvas').getContext('2d');
  function sizeName(input) {
    measure.font = '700 9px Carlito, Calibri, sans-serif';
    input.style.width = Math.min(Math.max(measure.measureText(input.value || input.placeholder).width + 4, 30), 110) + 'px';
  }
  function drawNotes() {
    if (page !== '1') return;
    $$('.note').forEach(function (n) { n.remove(); });
    S.notes.forEach(function (n) {
      var el = document.createElement('div');
      el.className = 'note'; el.style.left = n.x + 'px'; el.style.top = n.y + 'px';
      el.innerHTML = '<button type="button" class="star" title="Marcar a quién investigar">★</button><input aria-label="Nombre del actor" placeholder="actor" maxlength="60"><button type="button" class="del" title="Quitar">×</button>';
      var input = $('input', el), star = $('.star', el);
      input.value = n.t; sizeName(input); star.setAttribute('aria-pressed', n.star);
      function remove() { var i = S.notes.indexOf(n); if (i >= 0) S.notes.splice(i, 1); el.remove(); persist(); }
      input.addEventListener('input', function () { n.t = input.value; sizeName(input); persist(); });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'Escape') input.blur(); });
      el.addEventListener('focusout', function (e) { if (!el.contains(e.relatedTarget) && !n.t.trim()) remove(); });
      star.addEventListener('click', function () { n.star = !n.star; star.setAttribute('aria-pressed', n.star); persist(); });
      $('.del', el).addEventListener('click', remove);
      el.addEventListener('pointerdown', function (e) {
        if (e.target.tagName === 'BUTTON' || e.target === document.activeElement) return;
        var z = stage.getBoundingClientRect().width / 960, sx = e.clientX, sy = e.clientY, ox = n.x, oy = n.y, moved = false;
        function move(m) {
          if (!moved && Math.abs(m.clientX - sx) + Math.abs(m.clientY - sy) < 4) return;
          moved = true; m.preventDefault();
          n.x = Math.min(Math.max(ox + (m.clientX - sx) / z, 0), 960 - el.offsetWidth);
          n.y = Math.min(Math.max(oy + (m.clientY - sy) / z, 0), 540 - el.offsetHeight);
          el.style.left = n.x + 'px'; el.style.top = n.y + 'px';
        }
        function up() {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          if (moved) { input.blur(); persist(); }
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      stage.appendChild(el);
      n.el = el;
    });
  }
  function addNote(x, y) {
    var n = { x: x, y: y, t: '', star: false };
    S.notes.push(n); drawNotes(); $('input', n.el).focus();
  }
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }
  on('#zone', function (e) {
    var r = stage.getBoundingClientRect(), z = r.width / 960;
    var x = (e.clientX - r.left) / z, y = (e.clientY - r.top) / z;
    if (Math.hypot(x - CX, y - CY) > R) return;
    addNote(x - 27, y - 7);
  });
  on('#addnote', function () {
    var k = S.notes.length;
    addNote(354 + (k % 3) * 62, 132 + (Math.floor(k / 3) % 8) * 17);
  });

  /* varios Gembas (lienzo 2) */
  var gsel = $('#gsel');
  if (gsel) gsel.addEventListener('change', function () { S.cur = +gsel.value; persist(); render(); });
  on('#gadd', function () { S.gembas.push({}); S.cur = S.gembas.length - 1; persist(); render(); });
  function confirmClick(id, fn) {
    var b = $(id); if (!b) return;
    var label = b.textContent, t;
    function reset() { clearTimeout(t); b.textContent = label; delete b.dataset.armed; }
    b.addEventListener('click', function () {
      if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Confirmar'; t = setTimeout(reset, 4000); return; }
      reset(); fn();
    });
  }
  confirmClick('#gdel', function () {
    S.gembas.splice(S.cur, 1); if (!S.gembas.length) S.gembas = [{}];
    S.cur = Math.min(S.cur, S.gembas.length - 1); persist(); render();
  });
  confirmClick('#clear', function () {
    if (page === '2') S.gembas[S.cur] = {};
    else {
      $$('[data-k],[data-check],[data-radio]').forEach(function (el) {
        var d = el.dataset, k = d.k || d.check || d.radio;
        if (k.indexOf('meta.') !== 0) set(k, '');
      });
      $$('[data-visit]').forEach(function (el) { set(visitKey(el.dataset.visit), ''); });
      $$('[data-slot]').forEach(function (el) { set('bet.' + el.dataset.slot, ''); });
      if (page === '1') S.notes = [];
    }
    persist(); render(); drawNotes();
  });

  /* archivo: guarda y abre los cuatro lienzos juntos */
  on('#save', function () {
    var a = document.createElement('a');
    var name = (S.v['meta.producto'] || 'lienzos').trim().replace(/[^\wÀ-ÿ-]+/g, '_').slice(0, 40) || 'lienzos';
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, datos: S }, skipEl, 2)], { type: 'application/json' }));
    a.download = 'discovery-' + name + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  });
  on('#open', function () { $('#file').click(); });
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (t) {
      var o = JSON.parse(t);
      if (!o || o.app !== KEY || !o.datos) throw new Error('formato');
      S = clean(o.datos); persist(); render(); drawNotes(); status('Archivo abierto');
    }).catch(function () { status('Ese archivo no es de estos lienzos'); });
    e.target.value = '';
  });
  on('#print', function () { window.print(); });

  function scale() {
    var w = wrap.clientWidth - 24, h = window.innerHeight - $('.toolbar').offsetHeight - 24;
    var z = Math.max(Math.min(w / 960, Math.max(h / 540, 1.1)), .75);
    stage.style.transform = 'scale(' + z + ')';
    stage.style.marginLeft = Math.max((w - 960 * z) / 2, 0) + 'px';
    wrap.style.height = 540 * z + 4 + 'px';
  }
  window.addEventListener('resize', scale);
  window.addEventListener('beforeprint', function () { stage.style.marginLeft = '0'; });
  window.addEventListener('afterprint', scale);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { var c = S.cur; S = read(); S.cur = Math.min(c, S.gembas.length - 1); render(); drawNotes(); } });

  render(); drawNotes(); scale();
  if (document.fonts) document.fonts.ready.then(function () { render(); scale(); });
})();
