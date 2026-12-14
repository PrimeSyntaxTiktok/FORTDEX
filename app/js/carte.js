/* FortDex — carte interactive de l'île (saison en cours).
   Image et lieux viennent de fortnite-api.com (mis à jour à chaque saison, sans nouvelle version de l'appli).
   Dernière carte reçue gardée sur l'appareil pour s'ouvrir tout de suite. */
(function () {
  'use strict';
  const API = 'https://fortnite-api.com/v1/map?language=';
  const CACHE = 'fortdex.map.';
  /* Coordonnées du jeu → position sur l'image (0 à 1), calées sur les noms imprimés de la carte officielle. */
  const K = 3.242e-6, U0 = 0.4785, V0 = 0.4965;
  const pos = l => ({ u: l.x * K + U0, v: l.y * K + V0 });

  let st = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function html(L) {
    return `<div class="map-page">
      <div class="map-bar">
        <h1 class="h-display">${L('Carte', 'Map')}</h1>
        <div class="map-tools">
          <div class="map-search"><input id="mapQ" type="search" autocomplete="off" placeholder="${L('Rechercher un lieu', 'Find a place')}"><div class="map-sugg" id="mapSugg" hidden></div></div>
          <button class="chip on" data-map-layer="poi">${L('Lieux', 'Places')}</button>
          <button class="chip on" data-map-layer="lm">${L('Repères', 'Landmarks')}</button>
        </div>
      </div>
      <div class="map-wrap" id="mapWrap">
        <div class="map-stage" id="mapStage"><img id="mapImg" alt="" draggable="false"><div class="map-pins" id="mapPins"></div></div>
        <div class="map-zoom"><button data-map-zoom="1" aria-label="+">+</button><button data-map-zoom="-1" aria-label="-">−</button><button data-map-zoom="0" aria-label="reset"><svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 3h-2.1A7 7 0 0 0 13 5.1V3h-2v2.1A7 7 0 0 0 5.1 11H3v2h2.1a7 7 0 0 0 5.9 5.9V21h2v-2.1a7 7 0 0 0 5.9-5.9H21z"/></svg></button></div>
        <div class="map-msg" id="mapMsg" hidden></div>
      </div>
    </div>`;
  }

  function mount(lang, L) {
    unmount();
    const wrap = document.getElementById('mapWrap'); if (!wrap) return;
    st = { lang, L, wrap, stage: document.getElementById('mapStage'), img: document.getElementById('mapImg'), pins: document.getElementById('mapPins'),
      s: 1, x: 0, y: 0, size: 0, pois: [], layers: { poi: true, lm: true }, ptr: new Map(), off: [] };
    const cached = (() => { try { return JSON.parse(localStorage.getItem(CACHE + lang)); } catch (e) { return null; } })();
    if (cached) show(cached);
    fetch(API + lang).then(r => r.json()).then(j => {
      if (!st || !j || !j.data) return;
      const d = { img: j.data.images.blank, pois: j.data.pois.map(p => ({ id: p.id, n: p.name, x: p.location.x, y: p.location.y })) };
      try { localStorage.setItem(CACHE + lang, JSON.stringify(d)); } catch (e) { /* plein */ }
      if (!cached || JSON.stringify(cached) !== JSON.stringify(d)) show(d);
    }).catch(() => { if (!cached) msg(L('Carte indisponible hors ligne.', 'Map unavailable offline.')); });
    bind();
  }
  function unmount() { if (!st) return; st.off.forEach(f => f()); st = null; }
  function msg(t) { const m = document.getElementById('mapMsg'); if (m) { m.textContent = t; m.hidden = !t; } }

  function show(d) {
    if (!st) return;
    msg('');
    st.pois = d.pois.map(p => Object.assign({ big: /\.POI\./.test(p.id) }, p, pos(p))).filter(p => p.u > 0 && p.u < 1 && p.v > 0 && p.v < 1);
    if (st.img.getAttribute('src') !== d.img) { st.img.onload = () => { if (st) fit(); }; st.img.src = d.img; }
    st.pins.innerHTML = st.pois.map((p, i) => `<button class="map-pin ${p.big ? 'poi' : 'lm'}" data-pin="${i}" style="left:${(p.u * 100).toFixed(3)}%;top:${(p.v * 100).toFixed(3)}%"><i></i><span>${esc(p.n)}</span></button>`).join('');
    paint();
  }

  /* Zoom et déplacement */
  const MIN = () => Math.min(st.wrap.clientWidth, st.wrap.clientHeight);
  function fit() { st.size = MIN(); st.s = 1; st.x = (st.wrap.clientWidth - st.size) / 2; st.y = (st.wrap.clientHeight - st.size) / 2; paint(); }
  function clamp() {
    const w = st.wrap.clientWidth, h = st.wrap.clientHeight, z = st.size * st.s, m = 80;
    st.x = z < w ? Math.min(Math.max(st.x, -z / 2), w - z / 2) : Math.min(Math.max(st.x, w - z - m), m);
    st.y = z < h ? Math.min(Math.max(st.y, -z / 2), h - z / 2) : Math.min(Math.max(st.y, h - z - m), m);
  }
  function paint(anim) {
    if (!st) return;
    if (!st.size) st.size = MIN();
    clamp();
    st.stage.style.transition = anim ? 'transform .35s ease' : '';
    st.stage.style.width = st.stage.style.height = st.size + 'px';
    st.stage.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.s})`;
    /* Noms à taille fixe à l'écran, un peu plus petits quand la carte affichée est petite (téléphone, dézoom). */
    st.wrap.style.setProperty('--inv', Math.min(1, Math.max(.6, st.size * st.s / 900)) / st.s);
    st.wrap.classList.toggle('far', st.s < 1.7);
    st.wrap.classList.toggle('no-poi', !st.layers.poi);
    st.wrap.classList.toggle('no-lm', !st.layers.lm);
  }
  function zoomAt(cx, cy, f, anim) {
    const s = Math.min(Math.max(st.s * f, 1), 8); f = s / st.s;
    st.x = cx - (cx - st.x) * f; st.y = cy - (cy - st.y) * f; st.s = s; paint(anim);
  }
  function focus(p) {
    const s = Math.max(st.s, 3);
    st.s = s; st.x = st.wrap.clientWidth / 2 - p.u * st.size * s; st.y = st.wrap.clientHeight / 2 - p.v * st.size * s;
    paint(true);
    st.pins.querySelectorAll('.map-pin.hit').forEach(e => e.classList.remove('hit'));
    const el = st.pins.querySelector(`[data-pin="${st.pois.indexOf(p)}"]`);
    if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 2400); }
  }

  function on(el, ev, fn, o) { el.addEventListener(ev, fn, o); st.off.push(() => el.removeEventListener(ev, fn, o)); }
  function bind() {
    const w = st.wrap, rect = () => w.getBoundingClientRect();
    on(w, 'wheel', e => { e.preventDefault(); const r = rect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
    let last = null, moved = 0;
    on(w, 'pointerdown', e => { if (e.target.closest('.map-zoom')) return; w.setPointerCapture(e.pointerId); st.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = null; moved = 0; });
    on(w, 'pointermove', e => {
      if (!st.ptr.has(e.pointerId)) return;
      const prev = st.ptr.get(e.pointerId); st.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (st.ptr.size === 1) { st.x += e.clientX - prev.x; st.y += e.clientY - prev.y; moved += Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y); paint(); }
      else if (st.ptr.size === 2) {
        const [a, b] = [...st.ptr.values()], r = rect(), d = Math.hypot(a.x - b.x, a.y - b.y);
        if (last) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / last);
        last = d; moved = 99;
      }
    });
    const up = e => { st.ptr.delete(e.pointerId); if (st.ptr.size < 2) last = null; };
    on(w, 'pointerup', up); on(w, 'pointercancel', up);
    on(w, 'click', e => {
      const z = e.target.closest('[data-map-zoom]');
      if (z) { const k = +z.dataset.mapZoom; if (!k) { fit(); return; } zoomAt(w.clientWidth / 2, w.clientHeight / 2, k > 0 ? 1.6 : 1 / 1.6, true); return; }
      const pin = e.target.closest('[data-pin]');
      if (pin && moved < 6) focus(st.pois[+pin.dataset.pin]);
    });
    on(w, 'dblclick', e => { const r = rect(); zoomAt(e.clientX - r.left, e.clientY - r.top, 2, true); });
    document.querySelectorAll('[data-map-layer]').forEach(b => on(b, 'click', () => { const k = b.dataset.mapLayer; st.layers[k] = !st.layers[k]; b.classList.toggle('on', st.layers[k]); paint(); }));
    const q = document.getElementById('mapQ'), sg = document.getElementById('mapSugg');
    const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const list = () => { const t = fold(q.value.trim()); if (!t) return []; const seen = new Set(); return st.pois.filter(p => fold(p.n).includes(t)).sort((a, b) => b.big - a.big).filter(p => !seen.has(p.n) && seen.add(p.n)).slice(0, 8); };
    on(q, 'input', () => { const l = list(); sg.innerHTML = l.map(p => `<button data-sugg="${st.pois.indexOf(p)}" class="${p.big ? 'poi' : ''}">${esc(p.n)}</button>`).join(''); sg.hidden = !l.length; });
    on(q, 'keydown', e => { if (e.key === 'Enter') { const l = list(); if (l[0]) { focus(l[0]); sg.hidden = true; q.blur(); } } if (e.key === 'Escape') { q.value = ''; sg.hidden = true; } });
    on(sg, 'click', e => { const b = e.target.closest('[data-sugg]'); if (!b) return; focus(st.pois[+b.dataset.sugg]); q.value = b.textContent; sg.hidden = true; });
    on(q, 'blur', () => setTimeout(() => { if (st) sg.hidden = true; }, 150));
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!st) return; const old = st.size; st.size = MIN(); if (old && old !== st.size) { st.x *= st.size / old; st.y *= st.size / old; } paint(); }); ro.observe(w); st.off.push(() => ro.disconnect()); }
  }

  window.Carte = { html, mount, unmount };
})();
