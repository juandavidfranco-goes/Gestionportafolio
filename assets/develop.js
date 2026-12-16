(function () {
  'use strict';
  var KEY = 'kiowa-develop-v1', DKEY = 'kiowa-discovery-v1';
  var page = document.body.dataset.page;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stage = $('#stage'), wrap = $('#wrap');
  function strings(x) { var r = {}; if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { if (typeof x[k] === 'string') r[k] = x[k]; }); return r; }
  function read() { try { return strings(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return {}; } }
  var S = read();
  var savedEl = $('#saved'), savedT;
  function status(t) { savedEl.textContent = t; clearTimeout(savedT); savedT = setTimeout(function () { savedEl.textContent = 'Se guarda solo en este navegador'; }, 2500); }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); status('Guardado'); } catch (e) { status('No se pudo guardar; use «Guardar archivo»'); } }

  // datos de Discovery (mismo navegador), solo lectura
  function discovery() {
    try { var o = JSON.parse(localStorage.getItem(DKEY)) || {}; return strings(o.v); } catch (e) { return {}; }
  }
  function auto(name) {
    var d = discovery(), sel = d['arb.sel'];
    if (name === 'opp') return sel ? (d['arb.opp' + sel] || '') : (d['arb.oppfree'] || '');
    if (name === 'bet') {
      var g = function (k) { return d['bet.' + k] || ''; }, ben = g('beneficio') || auto('opp');
      if (!g('outcome') && !g('personas') && !ben && !g('solucion')) return '';
      return 'Creemos que lograremos ' + (g('outcome') || d['arb.outcome'] || '…') + ' si ' + (g('personas') || '…') + ' logran ' + (ben || '…') + ' con ' + (g('solucion') || '…') + '.';
    }
    if (name === 'wi.item' || name === 'wi.etapa') {
      for (var c = 1; c <= 4; c++) for (var r = 1; r <= 3; r++) if (S['dp.star' + c + r] === '1') {
        if (name === 'wi.item') return S['dp.c' + c + r] || '';
        var st = S['dp.stage' + c] || ['Preparar el pago', 'Subir al bus', 'Controlar el gasto', 'Resolver un problema'][c - 1];
        return 'V' + r + ' · ' + st;
      }
    }
    return '';
  }
  function fit(el) {
    if (el.tagName !== 'TEXTAREA' || el.dataset.h) return;
    var size = +el.dataset.size || 10; el.style.fontSize = size + 'px';
    while (el.scrollHeight > el.clientHeight + 1 && size > 6) { size -= .5; el.style.fontSize = size + 'px'; }
  }
  function render(skip) {
    $$('[data-k]').forEach(function (el) {
      if (el === skip) return;
      var v = S[el.dataset.k];
      if (v === undefined && el.dataset.k === 'meta.portafolio') v = 'Educación';
      if (v === undefined && el.dataset.k === 'meta.producto') v = discovery()['meta.producto'] || '';
      if (v === undefined && el.dataset.auto) { v = auto(el.dataset.auto); el.classList.toggle('auto', !!v); } else el.classList.remove('auto');
      el.value = v || ''; fit(el);
    });
    $$('[data-slot]').forEach(function (el) { if (el !== skip) el.textContent = S[el.dataset.slot] || ''; });
    $$('[data-check]').forEach(function (b) { b.setAttribute('aria-pressed', S[b.dataset.check] === '1'); });
  }
  document.addEventListener('input', function (e) {
    var el = e.target, d = el.dataset || {};
    if (d.k) { if (el.value) S[d.k] = el.value; else if (d.auto) S[d.k] = ''; else delete S[d.k]; fit(el); }
    else if (d.slot) { var t = el.textContent.trim(); if (t) S[d.slot] = t; else delete S[d.slot]; }
    else return;
    persist(); render(el);
  });
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (el.tagName !== 'TEXTAREA' || !el.dataset.k || el.offsetHeight >= 34) return;
    el.dataset.h = 1; el.dataset.sh = el.style.height; el.style.height = '48px'; el.style.zIndex = 8;
  });
  document.addEventListener('focusout', function (e) {
    var el = e.target; if (el.dataset && el.dataset.h) { el.style.height = el.dataset.sh; el.style.zIndex = ''; delete el.dataset.h; fit(el); el.scrollTop = 0; }
  });
  window.addEventListener('beforeprint', function () { if (document.activeElement) document.activeElement.blur(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-check]'); if (!b) return;
    var k = b.dataset.check, on = S[k] !== '1';
    if (on && /^dp\.star/.test(k)) $$('[data-check^="dp.star"]').forEach(function (o) { delete S[o.dataset.check]; }); // una sola ★
    if (on && /^wi\.tipo\./.test(k)) $$('[data-check^="wi.tipo."]').forEach(function (o) { delete S[o.dataset.check]; }); // un solo tipo
    if (on) S[k] = '1'; else delete S[k];
    persist(); render();
  });
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }
  var cb = $('#clear'), t, lab = cb.textContent;
  function reset() { clearTimeout(t); cb.textContent = lab; delete cb.dataset.armed; }
  cb.addEventListener('click', function () {
    if (!cb.dataset.armed) { cb.dataset.armed = 1; cb.textContent = 'Confirmar: borrar'; t = setTimeout(reset, 4000); return; }
    reset();
    $$('[data-k],[data-slot],[data-check]').forEach(function (el) { var k = el.dataset.k || el.dataset.slot || el.dataset.check; if (k.indexOf('meta.') !== 0) delete S[k]; });
    persist(); render();
  });
  on('#save', function () {
    var a = document.createElement('a'), name = (S['meta.producto'] || 'lienzos').trim().replace(/[^\wÀ-ÿ-]+/g, '_').slice(0, 40) || 'lienzos';
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, datos: S }, null, 2)], { type: 'application/json' }));
    a.download = 'producto-' + name + '.json'; document.body.appendChild(a); a.click(); a.remove();
  });
  on('#open', function () { $('#file').click(); });
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (x) { var o = JSON.parse(x); if (!o || o.app !== KEY || !o.datos) throw 0; S = strings(o.datos); persist(); render(); status('Archivo abierto'); })
      .catch(function () { status('Ese archivo no es de estos lienzos'); });
    e.target.value = '';
  });
  on('#print', function () { window.print(); });
  function scale() {
    var w = wrap.clientWidth - 24, h = window.innerHeight - $('.toolbar').offsetHeight - 24;
    var z = Math.max(Math.min(w / 960, Math.max(h / 540, 1.1)), .75);
    stage.style.transform = 'scale(' + z + ')'; stage.style.marginLeft = Math.max((w - 960 * z) / 2, 0) + 'px'; wrap.style.height = 540 * z + 4 + 'px';
  }
  window.addEventListener('resize', scale);
  window.addEventListener('beforeprint', function () { stage.style.marginLeft = '0'; });
  window.addEventListener('afterprint', scale);
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === DKEY) { S = read(); render(); } });
  render(); scale();
  if (document.fonts) document.fonts.ready.then(function () { render(); scale(); });
})();
