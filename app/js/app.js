/* FortDex — application principale (partagée Windows / Android / Web). */
(function () {
  'use strict';

  const REMOTE_BASE = 'https://raw.githubusercontent.com/PrimeSyntaxTiktok/FORTDEX/main/app/';
  const LS = { data: 'fortdex.data', coll: 'fortdex.collection', prefs: 'fortdex.prefs', filters: 'fortdex.filters' };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
  const fmtNum = n => n == null ? '—' : Number(n).toLocaleString('fr-FR');
  const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } },
  };

  const ICON = {
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 17.3 6.2 3.7-1.6-7 5.4-4.7-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z"/></svg>',
    starO: '<svg viewBox="0 0 24 24"><path d="m22 9.2-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7L12 17.3l6.2 3.7-1.6-7zM12 15.4l-3.8 2.3 1-4.3-3.3-2.9 4.4-.4L12 6.1l1.7 4 4.4.4-3.3 2.9 1 4.3z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M3 5h4v4H3zm6 1h12v2H9zM3 10h4v4H3zm6 1h12v2H9zm-6 4h4v4H3zm6 1h12v2H9z"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M11 4h2v9l3.5-3.5 1.4 1.4L12 16.8 6.1 10.9l1.4-1.4L11 13zM5 18h14v2H5z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M17.7 6.3A8 8 0 1 0 20 12h-2a6 6 0 1 1-1.8-4.2L13 11h7V4z"/></svg>',
    windows: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10 4.5v7H3zm8-1.1L21 3v8.5H11zM3 12.5h7v7l-7-1zm8 0h10V21l-10-1.4z"/></svg>',
    android: '<svg viewBox="0 0 24 24"><path d="M17.6 9.5 19.4 6.4l-.9-.5-1.8 3.1A10.8 10.8 0 0 0 12 8a10.8 10.8 0 0 0-4.7 1L5.5 5.9l-.9.5 1.8 3.1A9.9 9.9 0 0 0 2 17h20a9.9 9.9 0 0 0-4.4-7.5zM7 14.3a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3zm10 0a1.1 1.1 0 1 1 0-2.3 1.1 1.1 0 0 1 0 2.3z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.4 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M11 20h2v-9l3.5 3.5 1.4-1.4L12 7.2l-5.9 5.9 1.4 1.4L11 11zM5 4h14v2H5z"/></svg>',
  };
  const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="rgba(255,255,255,.22)" d="M50 12c18 0 30 13 30 30v40l-8-5-7 5-8-5-7 5-8-5-7 5-8-5-7 5V42c0-17 12-30 30-30z"/><text x="50" y="58" font-size="30" font-family="Arial" font-weight="900" text-anchor="middle" fill="rgba(255,255,255,.55)">?</text></svg>');

  /* ───────────── Données ───────────── */
  let DB = null;
  const IDX = { season: {}, rarity: {}, variant: {}, sprite: {} };

  function indexData(d) {
    DB = d;
    IDX.season = {}; IDX.rarity = {}; IDX.variant = {}; IDX.sprite = {};
    d.seasons.forEach((s, i) => { s.order = i; IDX.season[s.id] = s; });
    d.rarities.forEach((r, i) => { r.order = i; IDX.rarity[r.id] = r; });
    d.variants.forEach(v => { IDX.variant[v.id] = v; });
    d.sprites.forEach(sp => {
      IDX.sprite[sp.id] = sp;
      sp._search = norm([sp.name, sp.name_en, sp.effect, (sp.obtain || []).join(' '), (sp.tags || []).join(' '), seasonName(sp.season), IDX.rarity[sp.rarity] && IDX.rarity[sp.rarity].name].join(' '));
    });
    d.seasons.forEach(s => { s.sprites = d.sprites.filter(sp => sp.season === s.id); s.available = d.sprites.filter(sp => sp.seasons.includes(s.id)); });
  }
  const seasonName = id => { const s = IDX.season[id]; return s ? s.name : id; };
  const seasonShort = id => { const s = IDX.season[id]; return s ? `${s.chapter.replace('Chapitre ', 'Ch. ')} · ${s.label}` : id; };
  const seasonTitle = s => s.name.startsWith(s.chapter) || s.name.startsWith('Infinite') ? s.name : `${s.label} — ${s.name}`;
  const rarityName = id => (IDX.rarity[id] || {}).name || '—';
  const isLive = sp => !sp.vaulted && sp.seasons.includes(DB.current);

  async function loadData() {
    let bundled = null;
    try { const r = await fetch('data/esprits.json', { cache: 'no-cache' }); bundled = await r.json(); } catch (e) { console.warn('données locales indisponibles', e); }
    const cached = store.get(LS.data, null);
    let d = bundled;
    if (cached && cached.schema === 1 && (!bundled || String(cached.dataVersion) > String(bundled.dataVersion))) d = cached;
    if (!d) d = await fetchRemoteData();
    indexData(d);
  }
  async function fetchRemoteData() {
    const r = await fetch(REMOTE_BASE + 'data/esprits.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function refreshRemote(manual) {
    try {
      const d = await fetchRemoteData();
      if (!d || d.schema !== 1 || !Array.isArray(d.sprites)) throw new Error('format inattendu');
      if (String(d.dataVersion) > String(DB.dataVersion)) {
        const before = new Set(DB.sprites.map(s => s.id));
        store.set(LS.data, d);
        indexData(d);
        const added = d.sprites.filter(s => !before.has(s.id));
        toast(added.length ? `Base mise à jour : ${added.length} nouvel${added.length > 1 ? 's' : ''} esprit${added.length > 1 ? 's' : ''} !` : 'Base de données des esprits mise à jour.', 'ok');
        render();
      } else if (manual) toast('La base de données est déjà à jour.', 'ok');
    } catch (e) {
      if (manual) toast('Actualisation impossible : vérifie ta connexion.', 'err');
    }
  }

  /* ───────────── Collection & préférences ───────────── */
  let COLL = store.get(LS.coll, { v: 1, sprites: {} });
  if (!COLL.sprites) COLL = { v: 1, sprites: {} };
  let PREFS = Object.assign({ showEn: true, reduceMotion: false, view: 'grid', autoUpdate: true }, store.get(LS.prefs, {}));
  const saveColl = () => { COLL.updated = new Date().toISOString(); store.set(LS.coll, COLL); };
  const savePrefs = () => store.set(LS.prefs, PREFS);
  const entry = id => COLL.sprites[id] || { forms: {} };
  const ensure = id => (COLL.sprites[id] = COLL.sprites[id] || { forms: {} });
  const ownedForms = sp => sp.variants.filter(v => entry(sp.id).forms[v.id]).length;
  const isOwned = sp => ownedForms(sp) > 0;
  const isFav = sp => !!entry(sp.id).fav;
  const isMastered = sp => !!entry(sp.id).mastered;
  function toggleForm(id, vid) { const e = ensure(id); e.forms[vid] = !e.forms[vid]; if (!e.forms[vid]) delete e.forms[vid]; saveColl(); }
  function setAllForms(id, on) { const sp = IDX.sprite[id]; const e = ensure(id); e.forms = {}; if (on) sp.variants.forEach(v => { e.forms[v.id] = true; }); saveColl(); }

  function stats(list) {
    list = list || DB.sprites;
    const forms = list.reduce((a, sp) => a + sp.variants.length, 0);
    const ownedF = list.reduce((a, sp) => a + ownedForms(sp), 0);
    const owned = list.filter(isOwned).length;
    return { total: list.length, owned, forms, ownedF, mastered: list.filter(isMastered).length, p: pct(owned, list.length), pf: pct(ownedF, forms) };
  }

  /* ───────────── Rendu commun ───────────── */
  const imgSrc = key => key ? `img/sprites/${key}.webp` : PLACEHOLDER;
  window.__fdImgFail = function (img) {
    const key = img.getAttribute('data-key');
    if (key && !img.dataset.remote) { img.dataset.remote = '1'; img.src = REMOTE_BASE + `img/sprites/${key}.webp`; return; }
    img.onerror = null; img.src = PLACEHOLDER;
  };
  function art(sp, key, cls = '') {
    key = key || sp.img;
    return `<div class="art rc-${sp.rarity} ${cls}"><img loading="lazy" decoding="async" alt="${esc(sp.name)}" src="${imgSrc(key)}" data-key="${esc(key || '')}" onerror="__fdImgFail(this)"></div>`;
  }
  const rarityPill = id => `<span class="pill r-${id}">${esc(rarityName(id))}</span>`;
  const numStr = n => '#' + String(n).padStart(3, '0');

  function card(sp, i = 0) {
    const of = ownedForms(sp), tot = sp.variants.length;
    const live = isLive(sp);
    return `<article class="card ${of ? '' : 'missing'}" data-open="${sp.id}" style="--rcol: var(--${sp.rarity}); animation-delay:${Math.min(i, 24) * 18}ms">
      ${of ? `<span class="owned" title="Collecté">${ICON.check}</span>` : ''}
      ${isFav(sp) ? `<span class="fav" title="Favori">${ICON.star}</span>` : ''}
      <div style="position:relative">${art(sp)}<span class="vaulted-tag ${live ? 'live' : ''}">${live ? 'Disponible' : sp.vaulted ? 'Retiré' : ''}</span></div>
      <div class="rarity-bar"></div>
      <div class="card-body">
        <span class="card-num">${numStr(sp.num)} · ${esc(rarityName(sp.rarity))}</span>
        <span class="card-name">${esc(sp.name)}</span>
        <div class="card-sub"><span>${esc(seasonShort(sp.season))}</span>${tot > 1 ? `<span class="card-forms">${of}/${tot} formes</span>` : (of ? '<span class="card-forms" style="color:var(--ok)">Collecté</span>' : '')}</div>
      </div>
    </article>`;
  }
  function row(sp) {
    const of = ownedForms(sp), tot = sp.variants.length;
    return `<div class="row" data-open="${sp.id}">${art(sp)}<span class="num">${numStr(sp.num)}</span>
      <div class="nm"><b>${esc(sp.name)}</b><small>${esc(seasonShort(sp.season))}${PREFS.showEn && sp.name_en !== sp.name ? ' · ' + esc(sp.name_en) : ''}</small></div>
      <div class="fx">${esc(sp.effect)}</div><div class="rr">${rarityPill(sp.rarity)}</div>
      <div class="st ${of ? 'ok' : ''}">${of ? `${of}/${tot} ✓` : `0/${tot}`}</div></div>`;
  }
  function mini(sp) { return `<div class="mini" data-open="${sp.id}">${art(sp)}<span>${esc(sp.name)}</span></div>`; }

  /* ───────────── Vues ───────────── */
  const views = {};

  views.home = function () {
    const st = stats();
    const cur = IDX.season[DB.current];
    const seasonsWith = DB.seasons.filter(s => s.sprites.length).length;
    const end = cur ? new Date(cur.end + 'T08:00:00') : null;
    const days = end ? Math.max(0, Math.ceil((end - Date.now()) / 86400000)) : 0;
    const d = new Date(); const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    const daily = DB.sprites[(seed * 7919) % DB.sprites.length];
    const latest = DB.sprites.slice().sort((a, b) => IDX.season[b.season].order - IDX.season[a.season].order || b.num - a.num).slice(0, 12);
    return `
    <section class="hero">
      <div class="hero-text">
        <span class="pill live">${esc(cur ? cur.chapter + ' · ' + cur.label : '')} en cours</span>
        <h1 class="h-display" style="margin-top:14px">Tous les esprits.<br><span class="grad-text">Saison par saison.</span></h1>
        <p>Le FortDex répertorie chaque esprit apparu dans Fortnite depuis leur arrivée en décembre 2024 : effets, rareté, formes spéciales, comment les obtenir… et ta propre collection.</p>
        <div class="hero-actions">
          <a class="btn primary" href="#/saisons">Explorer les saisons</a>
          <a class="btn" href="#/esprits">Voir les ${st.total} esprits</a>
          <a class="btn ghost" href="#/collection">Ma collection</a>
        </div>
      </div>
      <img class="hero-logo" src="img/brand/logo-full.webp" alt="FortDex — Explore. Découvre. Collectionne.">
    </section>
    <div class="stats">
      <div class="panel stat"><b class="grad-text">${st.total}</b><span>esprits répertoriés</span></div>
      <div class="panel stat"><b>${st.forms}</b><span>formes à collectionner</span></div>
      <div class="panel stat"><b>${seasonsWith}</b><span>saisons avec des esprits</span></div>
      <div class="panel stat"><b>${st.p}%</b><span>de ta collection (${st.owned}/${st.total})</span></div>
    </div>
    ${cur ? `<section class="section">
      <div class="section-title"><h2 class="h-display">Saison en cours</h2><a href="#/saison/${cur.id}">Tout voir →</a></div>
      <div class="panel current">
        <div class="current-info">
          <span class="pill live">En jeu</span>
          <h3 class="h-display">${esc(cur.name)}</h3>
          <span class="muted small">${esc(cur.chapter)} · ${esc(cur.label)} · ${esc(cur.map)}</span>
          <span class="muted small">${esc(cur.summary)}</span>
          <span class="countdown">${days > 0 ? `Encore ${days} jour${days > 1 ? 's' : ''}` : 'Fin de saison imminente'}</span>
        </div>
        <div class="current-strip">${cur.available.map(mini).join('')}</div>
      </div>
    </section>` : ''}
    <section class="section">
      <div class="section-title"><h2 class="h-display">Esprit du jour</h2></div>
      <div class="panel daily" data-open="${daily.id}">
        ${art(daily)}
        <div>
          <div class="tags">${rarityPill(daily.rarity)}<span class="pill">${esc(seasonShort(daily.season))}</span>${isLive(daily) ? '<span class="pill live">Disponible</span>' : ''}</div>
          <h3 class="h-display">${esc(daily.name)}</h3>
          <p>${esc(daily.effect)}</p>
          <span class="btn sm">Voir la fiche</span>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="section-title"><h2 class="h-display">Derniers ajouts</h2><a href="#/esprits">Tous les esprits →</a></div>
      <div class="grid">${latest.map(card).join('')}</div>
    </section>`;
  };

  views.saisons = function () {
    let html = `<div class="page-head"><div><h1 class="h-display">Les <span class="grad-text">saisons</span></h1>
      <p>Chronologie complète depuis l'apparition des esprits. Clique sur une saison pour voir ses esprits, ses formes spéciales et ta progression.</p></div></div><div class="timeline">`;
    let chapter = '';
    DB.seasons.slice().reverse().forEach(s => {
      if (s.chapter !== chapter) { chapter = s.chapter; html += `<div class="chapter-label">${esc(chapter)}</div>`; }
      const list = s.available;
      const isCur = s.id === DB.current;
      if (!s.sprites.length && !list.length) {
        html += `<div class="panel season none"><div class="season-top"><h3 class="h-display" style="font-size:18px">${esc(seasonTitle(s))}</h3><span class="meta">${fmtDate(s.start)} → ${fmtDate(s.end)}</span><span class="count" style="font-size:14px;color:var(--dim)">Aucun esprit</span></div></div>`;
        return;
      }
      const st = stats(list);
      const byR = DB.rarities.map(r => ({ r, n: list.filter(x => x.rarity === r.id).length })).filter(x => x.n);
      html += `<div class="panel season has ${isCur ? 'current-s' : ''}" data-href="#/saison/${s.id}">
        <div class="season-top">
          <h3 class="h-display">${esc(seasonTitle(s))}</h3>
          ${isCur ? '<span class="pill live">En cours</span>' : ''}
          <span class="meta">${fmtDate(s.start)} → ${fmtDate(s.end)} · ${esc(s.map)} · ${esc(s.version)}</span>
          <span class="count">${s.sprites.length}<small>${s.sprites.length > 1 ? 'nouveaux' : 'nouveau'}</small></span>
        </div>
        <p>${esc(s.summary)}</p>
        <div class="season-faces">${list.slice(0, 18).map(sp => art(sp)).join('')}${list.length > 18 ? `<span class="pill" style="height:46px">+${list.length - 18}</span>` : ''}</div>
        <div class="rbar">${byR.map(x => `<i style="width:${(x.n / list.length) * 100}%;background:${x.r.color}" title="${esc(x.r.name)} : ${x.n}"></i>`).join('')}</div>
        <div class="small muted" style="margin-top:8px">${list.length} esprit${list.length > 1 ? 's' : ''} disponible${list.length > 1 ? 's' : ''} · ta collection : ${st.owned}/${st.total} (${st.p} %)</div>
      </div>`;
    });
    return html + '</div>';
  };

  views.saison = function (id) {
    const s = IDX.season[id];
    if (!s) return notFound();
    const list = s.available;
    const st = stats(list);
    const i = s.order;
    const prev = DB.seasons.slice(0, i).reverse().find(x => x.available.length);
    const next = DB.seasons.slice(i + 1).find(x => x.available.length);
    const vids = [...new Set(s.sprites.flatMap(sp => sp.variants.map(v => v.id)))].filter(v => v !== 'base');
    const returning = list.filter(sp => sp.season !== s.id);
    let html = `<section class="season-hero">
      <div class="crumbs"><a href="#/saisons">Saisons</a> › ${esc(s.chapter)} › ${esc(s.label)}</div>
      <h1 class="h-display">${esc(s.name)}</h1>
      <p>${esc(s.summary)}</p>
      <div class="facts">
        ${s.id === DB.current ? '<span class="pill live">En cours</span>' : ''}
        <span class="pill">${fmtDate(s.start)} → ${fmtDate(s.end)}</span>
        <span class="pill">Carte : ${esc(s.map)}</span><span class="pill">${esc(s.version)}</span>
        <span class="pill">${s.sprites.length} nouveaux esprits</span>
        <span class="pill" style="color:var(--ok)">Collection : ${st.owned}/${st.total} · formes ${st.ownedF}/${st.forms}</span>
      </div>
      <div class="season-nav">
        ${prev ? `<a class="btn sm" href="#/saison/${prev.id}">${ICON.left} ${esc(prev.chapter.replace('Chapitre', 'Ch.'))} ${esc(prev.label)}</a>` : ''}
        ${next ? `<a class="btn sm" href="#/saison/${next.id}">${esc(next.chapter.replace('Chapitre', 'Ch.'))} ${esc(next.label)} ${ICON.right}</a>` : ''}
        <a class="btn sm ghost" href="#/esprits?season=${s.id}">Filtrer dans le Dex</a>
      </div>
    </section>`;
    if (vids.length) {
      html += `<div class="section-title"><h2 class="h-display">Formes spéciales de la saison</h2></div>
      <div class="variants-strip">${vids.map(v => `<div class="vchip"><b>${esc(IDX.variant[v].name)} <span class="dim small">· ${esc(IDX.variant[v].name_en)}</span></b><span>${esc(IDX.variant[v].effect)}</span></div>`).join('')}</div>`;
    }
    DB.rarities.forEach(r => {
      const g = s.sprites.filter(sp => sp.rarity === r.id);
      if (!g.length) return;
      html += `<div class="rarity-group"><h3 class="h-display" style="--c:${r.color}"><i></i>${esc(r.name)} <span class="dim small">(${g.length})</span></h3><div class="grid">${g.map(card).join('')}</div></div>`;
    });
    if (returning.length) html += `<div class="rarity-group"><h3 class="h-display" style="--c:var(--cyan)"><i></i>Toujours disponibles <span class="dim small">(${returning.length})</span></h3><div class="grid">${returning.map(card).join('')}</div></div>`;
    return html;
  };

  /* Dex avec filtres */
  const DEF_F = { q: '', era: 'all', season: 'all', rarity: [], status: 'all', tag: 'all', sort: 'num' };
  let F = Object.assign({}, DEF_F, store.get(LS.filters, {}));
  function eraOf(sp) { const c = IDX.season[sp.season].chapter; return c.startsWith('Chapitre 6') ? 'c6' : c.startsWith('Chapitre 7') ? 'c7' : 'inf'; }
  function filtered() {
    const q = norm(F.q).trim();
    const terms = q ? q.split(/\s+/) : [];
    let list = DB.sprites.filter(sp => {
      if (terms.length && !terms.every(t => sp._search.includes(t) || numStr(sp.num).includes(t))) return false;
      if (F.era !== 'all' && eraOf(sp) !== F.era) return false;
      if (F.season !== 'all' && !sp.seasons.includes(F.season)) return false;
      if (F.rarity.length && !F.rarity.includes(sp.rarity)) return false;
      if (F.tag !== 'all' && !(sp.tags || []).includes(F.tag)) return false;
      switch (F.status) {
        case 'owned': if (!isOwned(sp)) return false; break;
        case 'missing': if (isOwned(sp)) return false; break;
        case 'incomplete': if (ownedForms(sp) === sp.variants.length) return false; break;
        case 'fav': if (!isFav(sp)) return false; break;
        case 'mastered': if (!isMastered(sp)) return false; break;
        case 'live': if (!isLive(sp)) return false; break;
      }
      return true;
    });
    const R = id => (IDX.rarity[id] || {}).order || 0;
    const sorts = {
      num: (a, b) => a.num - b.num,
      recent: (a, b) => IDX.season[b.season].order - IDX.season[a.season].order || b.num - a.num,
      name: (a, b) => a.name.localeCompare(b.name, 'fr'),
      rarity: (a, b) => R(b.rarity) - R(a.rarity) || a.num - b.num,
      cost: (a, b) => (b.cost || 0) - (a.cost || 0) || a.num - b.num,
      forms: (a, b) => b.variants.length - a.variants.length || a.num - b.num,
    };
    return list.sort(sorts[F.sort] || sorts.num);
  }
  views.esprits = function (_, params) {
    if (params) {
      if (params.get('season')) { Object.assign(F, DEF_F, { season: params.get('season') }); }
      if (params.has('q')) F.q = params.get('q');
      if (params.get('status')) F.status = params.get('status');
      if (params.get('rarity')) F.rarity = [params.get('rarity')];
    }
    const tags = [...new Set(DB.sprites.flatMap(s => s.tags || []))].sort((a, b) => a.localeCompare(b, 'fr'));
    const chip = (key, val, label, extra = '') => `<button class="chip ${F[key] === val ? 'on' : ''}" data-f="${key}" data-v="${val}">${extra}${esc(label)}</button>`;
    return `<div class="page-head"><div><h1 class="h-display">Le <span class="grad-text">Dex</span></h1><p>Tous les esprits, toutes saisons confondues. Filtre, trie, coche ceux que tu possèdes.</p></div></div>
    <div class="panel filters" id="filters">
      <div class="filter-row"><span class="label">Époque</span>
        ${chip('era', 'all', 'Toutes')}${chip('era', 'c6', 'Chapitre 6')}${chip('era', 'c7', 'Chapitre 7')}${chip('era', 'inf', 'Infinite')}
        <select class="select" data-fsel="season"><option value="all">Toutes les saisons</option>${DB.seasons.filter(s => s.available.length).map(s => `<option value="${s.id}" ${F.season === s.id ? 'selected' : ''}>${esc(s.chapter)} · ${esc(s.label)} — ${esc(s.name)}</option>`).join('')}</select>
      </div>
      <div class="filter-row"><span class="label">Rareté</span>
        ${DB.rarities.filter(r => DB.sprites.some(s => s.rarity === r.id)).map(r => `<button class="chip ${F.rarity.includes(r.id) ? 'on' : ''}" data-rar="${r.id}" style="--c:${r.color}"><i class="sw"></i>${esc(r.name)}</button>`).join('')}
        <select class="select" data-fsel="tag"><option value="all">Tous les thèmes</option>${tags.map(t => `<option ${F.tag === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
      </div>
      <div class="filter-row"><span class="label">Statut</span>
        ${chip('status', 'all', 'Tous')}${chip('status', 'live', 'Disponibles en jeu')}${chip('status', 'owned', 'Collectés')}${chip('status', 'missing', 'Manquants')}${chip('status', 'incomplete', 'Formes manquantes')}${chip('status', 'fav', 'Favoris')}${chip('status', 'mastered', 'Maîtrisés')}
      </div>
      <div class="filter-row">
        <select class="select" data-fsel="sort">
          ${[['num', 'Numéro FortDex'], ['recent', 'Plus récents'], ['name', 'Nom (A → Z)'], ['rarity', 'Rareté'], ['cost', "Coût d'invocation"], ['forms', 'Nombre de formes']].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>Tri : ${l}</option>`).join('')}
        </select>
        <div class="seg"><button data-viewmode="grid" class="${PREFS.view === 'grid' ? 'on' : ''}" title="Grille">${ICON.grid}</button><button data-viewmode="list" class="${PREFS.view === 'list' ? 'on' : ''}" title="Liste">${ICON.list}</button></div>
        <button class="btn sm ghost" data-reset-filters>Réinitialiser</button>
        <span class="result-count" id="resultCount"></span>
      </div>
    </div>
    <div id="dexResults"></div>`;
  };
  function renderDexResults() {
    const box = $('#dexResults'); if (!box) return;
    const list = filtered();
    $('#resultCount').textContent = `${list.length} esprit${list.length > 1 ? 's' : ''}${F.q ? ` pour « ${F.q} »` : ''}`;
    if (!list.length) { box.innerHTML = `<div class="empty"><b>Aucun esprit trouvé</b>Essaie d'autres filtres ou une autre recherche.</div>`; return; }
    box.innerHTML = PREFS.view === 'list' ? `<div class="list">${list.map(row).join('')}</div>` : `<div class="grid">${list.map(card).join('')}</div>`;
    VIEW_LIST = list.map(s => s.id);
  }

  views.collection = function () {
    const st = stats();
    const C = 2 * Math.PI * 80;
    const seasonRows = DB.seasons.filter(s => s.sprites.length).map(s => { const x = stats(s.sprites); return `<div class="bar-row" data-href="#/saison/${s.id}"><span class="lbl">${esc(s.chapter.replace('Chapitre', 'Ch.'))} · ${esc(s.label)}<small>${esc(s.name)}</small></span><div class="track"><i style="width:${x.p}%"></i></div><span class="v">${x.owned}/${x.total}</span></div>`; }).join('');
    const rarRows = DB.rarities.map(r => { const l = DB.sprites.filter(s => s.rarity === r.id); if (!l.length) return ''; const x = stats(l); return `<div class="bar-row" data-href="#/esprits?rarity=${r.id}"><span class="lbl">${esc(r.name)}</span><div class="track"><i style="width:${x.p}%;--c:${r.color};background:${r.color}"></i></div><span class="v">${x.owned}/${x.total}</span></div>`; }).join('');
    const varRows = DB.variants.map(v => {
      const l = DB.sprites.filter(s => s.variants.some(x => x.id === v.id)); if (!l.length) return '';
      const own = l.filter(s => entry(s.id).forms[v.id]).length;
      return `<div class="bar-row"><span class="lbl">${esc(v.name)}</span><div class="track"><i style="width:${pct(own, l.length)}%"></i></div><span class="v">${own}/${l.length}</span></div>`;
    }).join('');
    const cur = IDX.season[DB.current];
    const missingCur = cur ? cur.available.filter(s => !isOwned(s)) : [];
    return `<div class="page-head"><div><h1 class="h-display">Ma <span class="grad-text">collection</span></h1><p>Ta progression est enregistrée sur cet appareil. Exporte-la pour la sauvegarder ou la transférer entre ton PC et ton téléphone.</p></div></div>
    <div class="coll-top">
      <div class="panel ring-card">
        <div class="ring"><svg viewBox="0 0 190 190"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34dcff"/><stop offset="1" stop-color="#1240ff"/></linearGradient></defs><circle class="bg" cx="95" cy="95" r="80"/><circle class="fg" cx="95" cy="95" r="80" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - st.p / 100)}"/></svg>
          <div class="val"><b>${st.p}%</b><span>${st.owned} / ${st.total} esprits</span></div></div>
        <div class="facts-grid" style="width:100%">
          <div class="fact"><small>Formes</small><b>${st.ownedF} / ${st.forms}</b></div>
          <div class="fact"><small>Maîtrisés</small><b>${st.mastered}</b></div>
          <div class="fact"><small>Favoris</small><b>${DB.sprites.filter(isFav).length}</b></div>
          <div class="fact"><small>Formes %</small><b>${st.pf} %</b></div>
        </div>
      </div>
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Par saison</h3>${seasonRows}</div>
    </div>
    <div class="two-col section" style="margin-top:16px">
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Par rareté</h3>${rarRows}</div>
      <div class="panel bars"><h3 class="h-display" style="font-size:20px;margin:0 0 4px">Par forme</h3>${varRows}</div>
    </div>
    ${missingCur.length ? `<section class="section"><div class="section-title"><h2 class="h-display">À attraper cette saison</h2><a href="#/esprits?status=missing&season=${cur.id}">Voir dans le Dex →</a></div><div class="grid">${missingCur.map(card).join('')}</div></section>` : ''}
    <section class="section"><div class="panel tools">
      <p><b>Sauvegarde.</b> Exporte ta collection dans un fichier (ou dans le presse-papiers sur Android), puis importe-la sur un autre appareil.</p>
      <button class="btn primary" data-act="export">${ICON.download} Exporter</button>
      <button class="btn" data-act="import">${ICON.upload} Importer un fichier</button>
      <button class="btn" data-act="paste">Coller une sauvegarde</button>
      <button class="btn danger" data-act="reset" style="margin-left:auto">Tout réinitialiser</button>
    </div></section>`;
  };

  views.guide = function () {
    const g = DB.guide || {};
    const variantsBySeason = DB.seasons.filter(s => s.sprites.length).map(s => {
      const v = [...new Set(s.sprites.flatMap(sp => sp.variants.map(x => x.id)))];
      return { s, v };
    });
    return `<div class="page-head"><div><h1 class="h-display">Le <span class="grad-text">guide</span></h1><p>Tout comprendre aux esprits : leur fonctionnement selon les époques, la progression, la poussière d'esprit et les formes spéciales.</p></div></div>
    <div class="guide">
      <nav class="panel toc"><a href="#g-intro" data-anchor>Qu'est-ce qu'un esprit ?</a><a href="#g-c6" data-anchor>Chapitre 6 : sanctuaires</a><a href="#g-c7" data-anchor>Chapitre 7 : collection</a><a href="#g-xp" data-anchor>Niveaux et XP</a><a href="#g-dust" data-anchor>Poussière d'esprit</a><a href="#g-forms" data-anchor>Formes spéciales</a><a href="#g-codes" data-anchor>Codes de triche</a><a href="#g-tips" data-anchor>Astuces</a></nav>
      <div>
        <section class="panel gsec" id="g-intro"><h2 class="h-display">Qu'est-ce qu'un esprit ?</h2>
          <p>Les esprits (<i>Sprites</i> en anglais) sont de petites créatures magiques apparues sur l'île au lancement du Chapitre 6, le 1<sup>er</sup> décembre 2024. Elles errent sur la carte, se cachent dans certains contenants et offrent des effets uniques : mobilité, soins, butin, combat…</p>
          <p>Le FortDex les classe par saison d'apparition et suit leur disponibilité : un esprit « retiré » n'est plus obtenable en jeu, un esprit « disponible » l'est dans la saison en cours.</p></section>
        <section class="panel gsec" id="g-c6"><h2 class="h-display">Chapitre 6 : esprits élémentaires et sanctuaires</h2>
          <ul><li>Les esprits de <b>l'eau</b> et de <b>l'air</b> fuient quand on les approche. Une fois attrapés, ils se portent dans le dos et s'utilisent 3 fois avant de devenir des fantômes d'esprit.</li>
          <li>Les déposer dans un <b>sanctuaire d'esprit</b> les libère et donne du butin épique ainsi qu'une <b>faveur</b> liée à leur élément.</li>
          <li>L'esprit de <b>la terre</b> ne bouge pas : offre-lui une arme et il rend une arme légendaire aléatoire.</li>
          <li>Saison Super : les esprits <b>Ruée</b> (3 utilisations) et <b>Superman</b> (75 tirs laser).</li></ul></section>
        <section class="panel gsec" id="g-c7"><h2 class="h-display">Chapitre 7 et après : la collection</h2>
          <ul><li>Depuis la Saison 3 du Chapitre 7, les esprits s'<b>équipent</b> dans un emplacement dédié (ils remplacent l'accessoire de dos) et donnent un effet passif. Tu peux en porter jusqu'à 5 de plus dans l'inventaire, mais seul l'esprit équipé est actif.</li>
          <li><b>Extraction</b> : via une zone d'extraction (caisse d'extraction), un extracteur portable ou une Victoire royale. L'esprit est alors débloqué <b>définitivement</b> dans ta collection et rapporte de la poussière d'esprit.</li>
          <li>Être éliminé ou quitter la partie fait perdre les esprits non extraits et ramène l'esprit équipé au niveau 1.</li>
          <li>Badges de collection : <b>1<sup>re</sup> édition</b> (trouvé naturellement, dans un coffre, sur un boss ou un PNJ — les échanges ne comptent pas) et <b>Victoire royale</b> (gagner avec l'esprit équipé).</li>
          <li>Saisons 3 et 4 : un esprit rare de départ au choix parmi trois. Infinite : l'esprit Nox est offert à la connexion.</li></ul></section>
        <section class="panel gsec" id="g-xp"><h2 class="h-display">Niveaux et XP</h2>
          <p>Chaque esprit commence au niveau 1 et peut atteindre le niveau 5, synonyme de <b>maîtrise</b>.</p>
          <table class="table"><tr><th>Palier</th><th>XP requise</th></tr>${(g.xp || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${fmtNum(b)} XP</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${fmtNum((g.xp || []).reduce((s, x) => s + x[1], 0))} XP</b></td></tr></table>
          <table class="table" style="margin-top:14px"><tr><th>Action</th><th>Gain</th></tr>${(g.xp_sources || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></section>
        <section class="panel gsec" id="g-dust"><h2 class="h-display">Poussière d'esprit</h2>
          <p>Monnaie gagnée en extrayant des esprits (à partir de 500, selon la rareté et le niveau) et via les récompenses de maîtrise. Elle sert dans les <b>stations de poussière</b> près des zones d'extraction et à ré-invoquer depuis le salon un esprit déjà débloqué.</p>
          <table class="table"><tr><th>Service</th><th>Coût</th></tr><tr><td>Invocation tier mythique</td><td>1 000</td></tr><tr><td>Invocation tier légendaire</td><td>2 500</td></tr><tr><td>Amélioration Commun → Inhabituel</td><td>250</td></tr><tr><td>Amélioration Inhabituel → Rare</td><td>500</td></tr><tr><td>Amélioration Rare → Épique</td><td>1 000</td></tr><tr><td>Amélioration Épique → Légendaire</td><td>2 000</td></tr></table>
          <p class="small muted">Maîtriser un esprit divise par deux son coût d'invocation. Les formes spéciales coûtent plus cher à invoquer.</p></section>
        <section class="panel gsec" id="g-forms"><h2 class="h-display">Formes spéciales</h2>
          ${variantsBySeason.map(({ s, v }) => v.length > 1 ? `<h3 class="h-display" style="font-size:16px;color:var(--cyan);margin:16px 0 6px">${esc(s.chapter)} · ${esc(s.label)} — ${esc(s.name)}</h3><table class="table">${v.filter(x => x !== 'base').map(x => `<tr><td style="width:200px"><b>${esc(IDX.variant[x].name)}</b><br><span class="dim small">${esc(IDX.variant[x].name_en)}</span></td><td>${esc(IDX.variant[x].effect)}</td></tr>`).join('')}</table>` : '').join('')}</section>
        <section class="panel gsec" id="g-codes"><h2 class="h-display">Codes de triche (Chapitre 7 · Saison 4)</h2>
          <p>Pendant la saison Système hacké, certains esprits s'obtenaient en tapant un code dans le salon :</p>
          <table class="table"><tr><th>Code</th><th>Récompense</th></tr>
          ${[['JonesyIsGolden', 'Esprit Jonesy (Or)'], ['GottaGoFast', 'Esprit Sonic (Maître de la triche)'], ['IWannaFlyHigh', 'Esprit Tails (Maître de la triche)'], ['8BitBlast', 'Esprit 8-Bit (Maître de la triche)'], ['Born2Play', 'Esprit Aventure (Maître de la triche)'], ['Play4All', 'Esprit Jonesy (Maître de la triche)'], ['GatherAndCraft', 'Esprit Buisson (Maître de la triche), après les quêtes associées']].map(([c, r]) => `<tr><td><code>${c}</code></td><td>${r}</td></tr>`).join('')}</table>
          <p class="small muted">Saison terminée : ces codes ne sont plus actifs.</p></section>
        <section class="panel gsec" id="g-tips"><h2 class="h-display">Astuces</h2>
          <ul><li>Les coffres à esprits garantissent un esprit (la forme reste aléatoire). Les zones autour des points d'extraction sont plus riches.</li>
          <li>Les formes <b>Coin-coin</b> et l'esprit <b>Specks</b> partagent leur XP : idéal pour monter plusieurs esprits à la fois.</li>
          <li>Dans le FortDex, touche une fiche puis coche chaque forme obtenue : ta progression par saison et par forme se met à jour toute seule.</li>
          <li>Raccourcis clavier (Windows) : <code>Ctrl K</code> ou <code>/</code> pour chercher, <code>←</code> <code>→</code> pour passer d'une fiche à l'autre, <code>Échap</code> pour fermer.</li></ul></section>
      </div>
    </div>`;
  };

  views.parametres = function () {
    const u = Platform.state;
    const plat = { windows: 'Windows', android: 'Android', web: 'Navigateur web' }[Platform.kind];
    return `<div class="page-head"><div><h1 class="h-display">Réglages</h1><p>Mises à jour, préférences et informations sur FortDex.</p></div></div>
    <div class="settings">
      <div class="panel setting"><h3 class="h-display">Application</h3>
        <div class="kv"><span>Version</span><b>${esc(Platform.version)}</b></div>
        <div class="kv"><span>Plateforme</span><b>${plat}</b></div>
        <div class="kv"><span>Mises à jour</span><b id="updState">${updText(u)}</b></div>
        <div class="btns">${Platform.kind !== 'web' ? `<button class="btn primary" data-act="check-update">${ICON.refresh} Rechercher une mise à jour</button>` : ''}
          ${(u.status === 'available' || u.status === 'ready') ? `<button class="btn" data-act="install-update">${u.status === 'ready' ? 'Redémarrer et installer' : 'Installer la mise à jour'}</button>` : ''}</div>
        <p class="small dim" style="margin-top:12px">${Platform.kind === 'windows' ? "FortDex vérifie GitHub au démarrage puis toutes les 4 h, télécharge la mise à jour en arrière-plan et l'installe au redémarrage." : Platform.kind === 'android' ? "FortDex vérifie GitHub à chaque ouverture et te propose d'installer la nouvelle version en un geste." : 'La version web est toujours à jour.'}</p>
      </div>
      <div class="panel setting"><h3 class="h-display">Base des esprits</h3>
        <div class="kv"><span>Esprits</span><b>${DB.sprites.length}</b></div>
        <div class="kv"><span>Version des données</span><b>${esc(DB.dataVersion)}</b></div>
        <div class="kv"><span>Dernière mise à jour</span><b>${fmtDate(DB.updated)}</b></div>
        <div class="btns"><button class="btn" data-act="refresh-data">${ICON.refresh} Actualiser maintenant</button></div>
        <p class="small dim" style="margin-top:12px">La liste des esprits se met à jour toute seule depuis GitHub, sans réinstaller l'application, dès qu'un nouvel esprit est ajouté.</p>
      </div>
      <div class="panel setting"><h3 class="h-display">Préférences</h3>
        <label class="switch"><span>Afficher les noms anglais<small>Sous le nom français, dans les fiches et la liste.</small></span><input type="checkbox" data-pref="showEn" ${PREFS.showEn ? 'checked' : ''}></label>
        <label class="switch"><span>Réduire les animations<small>Interface plus sobre et plus rapide.</small></span><input type="checkbox" data-pref="reduceMotion" ${PREFS.reduceMotion ? 'checked' : ''}></label>
        ${Platform.kind === 'android' ? `<label class="switch"><span>Vérifier les mises à jour au démarrage<small>Recommandé.</small></span><input type="checkbox" data-pref="autoUpdate" ${PREFS.autoUpdate ? 'checked' : ''}></label>` : ''}
      </div>
      <div class="panel setting"><h3 class="h-display">Télécharger FortDex</h3>
        <div class="downloads">
          <button class="btn" data-dl="exe">${ICON.windows} Windows</button>
          <button class="btn" data-dl="apk">${ICON.android} Android (APK)</button>
          <button class="btn" data-link="https://primesyntaxtiktok.github.io/FORTDEX/">${ICON.globe} Version web</button>
          <button class="btn ghost" data-link="https://github.com/${Platform.repo}">${ICON.github} GitHub</button>
        </div>
      </div>
      <div class="panel setting" style="grid-column:1/-1"><h3 class="h-display">À propos</h3>
        <p class="legal">FortDex est une application de fan, gratuite et non officielle. Elle n'est ni affiliée, ni sponsorisée, ni approuvée par Epic Games. Fortnite, les esprits et leurs visuels sont des marques et créations d'Epic Games, Inc. Données compilées à partir du <a href="#" data-link="https://fortnite.weirdgloop.org/w/Sprites" style="color:var(--cyan)">Fortnite Wiki</a> (CC BY-NC-SA) et de la presse spécialisée. Police Exo 2 sous licence SIL OFL.</p>
      </div>
    </div>`;
  };

  function notFound() { return `<div class="empty"><b>Page introuvable</b><a class="btn" href="#/">Retour à l'accueil</a></div>`; }
  function fmtDate(iso) { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }

  /* ───────────── Fiche détaillée ───────────── */
  let VIEW_LIST = [];
  let openId = null, selVariant = null;

  function detailHtml(sp) {
    const e = entry(sp.id);
    const v = sp.variants.find(x => x.id === selVariant) || sp.variants[0];
    const rel = sp.related && IDX.sprite[sp.related];
    const live = isLive(sp);
    const avail = sp.seasons.map(id => `<a class="pill" href="#/saison/${id}" data-closeafter>${esc(seasonShort(id))}</a>`).join('');
    const list = VIEW_LIST.length ? VIEW_LIST : DB.sprites.map(s => s.id);
    const i = list.indexOf(sp.id);
    const prev = i > 0 ? IDX.sprite[list[i - 1]] : null, next = i >= 0 && i < list.length - 1 ? IDX.sprite[list[i + 1]] : null;
    return `<button class="icon-btn modal-close" data-close title="Fermer (Échap)">${ICON.close}</button>
    <div class="detail">
      <div class="detail-art">
        ${art(sp, v.img || sp.img)}
        <div class="vname">${esc((IDX.variant[v.id] || {}).name || 'Normale')}${v.img ? '' : sp.variants.length > 1 ? ' <span class="dim">(visuel indisponible)</span>' : ''}</div>
        ${sp.variants.length > 1 ? `<div class="vthumbs">${sp.variants.map(x => `<button class="vthumb ${x.id === v.id ? 'sel' : ''}" data-variant="${x.id}" title="${esc(IDX.variant[x.id].name)}">${e.forms[x.id] ? `<span class="tick">${ICON.check}</span>` : ''}${art(sp, x.img || sp.img)}</button>`).join('')}</div>` : ''}
        ${sp.variants.length > 1 && v.id !== 'base' ? `<div class="vchip"><b>${esc(IDX.variant[v.id].name)}</b><span>${esc(IDX.variant[v.id].effect)}</span></div>` : ''}
      </div>
      <div class="detail-info">
        <div class="detail-head">
          <div><div class="num">${numStr(sp.num)}</div><h2 class="h-display">${esc(sp.name)}</h2>${PREFS.showEn && sp.name_en !== sp.name ? `<div class="en">${esc(sp.name_en)}</div>` : ''}</div>
          <div class="head-actions"><button class="icon-btn ${e.fav ? 'fav-on' : ''}" data-act="fav" title="Favori">${e.fav ? ICON.star : ICON.starO}</button></div>
        </div>
        <div class="tags">${rarityPill(sp.rarity)}${live ? '<span class="pill live">Disponible en jeu</span>' : `<span class="pill">Retiré${sp.vaulted ? ' depuis ' + esc(seasonShort(sp.vaulted)) : ''}</span>`}${(sp.tags || []).map(t => `<span class="pill">${esc(t)}</span>`).join('')}</div>
        <div class="block"><h4>Effet</h4><p>${esc(sp.effect)}</p></div>
        <div class="block"><h4>Comment l'obtenir</h4><ul>${(sp.obtain || []).map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>
        <div class="facts-grid">
          <div class="fact"><small>Apparition</small><b>${esc(seasonShort(sp.season))}</b></div>
          <div class="fact"><small>Ajouté</small><b>${esc(sp.date || '—')}</b></div>
          <div class="fact"><small>Coût d'invocation</small><b>${sp.cost ? fmtNum(sp.cost) + ' poussière' : '—'}</b></div>
          <div class="fact"><small>Formes</small><b>${sp.variants.length}</b></div>
        </div>
        <div class="block"><h4>Disponible pendant</h4><div class="tags">${avail}</div></div>
        ${rel ? `<div class="block"><h4>Autre version</h4><button class="btn sm" data-open="${rel.id}">${esc(rel.name)} · ${esc(seasonShort(rel.season))} ${ICON.right}</button></div>` : ''}
        <div class="collect-box">
          <b>Ma collection</b> <span class="muted small">— ${ownedForms(sp)}/${sp.variants.length} forme${sp.variants.length > 1 ? 's' : ''}</span>
          <div class="forms">${sp.variants.map(x => `<button class="form-toggle ${e.forms[x.id] ? 'on' : ''}" data-form="${x.id}"><span class="box">${ICON.check}</span>${esc(IDX.variant[x.id].name)}</button>`).join('')}</div>
          <div class="collect-actions">
            <button class="form-toggle ${e.mastered ? 'on' : ''}" data-act="mastered"><span class="box">${ICON.check}</span>Maîtrisé (niveau 5)</button>
            ${sp.variants.length > 1 ? `<button class="btn sm ghost" data-act="all-forms">Tout cocher</button><button class="btn sm ghost" data-act="no-forms">Tout décocher</button>` : ''}
          </div>
        </div>
        <div class="detail-nav">
          ${prev ? `<button class="btn sm ghost" data-open="${prev.id}">${ICON.left} ${esc(prev.name)}</button>` : '<span></span>'}
          ${next ? `<button class="btn sm ghost" data-open="${next.id}">${esc(next.name)} ${ICON.right}</button>` : '<span></span>'}
        </div>
      </div>
    </div>`;
  }
  function openDetail(id, keepVariant) {
    const sp = IDX.sprite[id]; if (!sp) return;
    if (openId !== id || !keepVariant) selVariant = sp.variants[0].id;
    openId = id;
    const panel = $('#modalPanel');
    const st = panel.scrollTop;
    panel.innerHTML = detailHtml(sp);
    if (keepVariant) panel.scrollTop = st; else panel.scrollTop = 0;
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; openId = null; $('#modalPanel').innerHTML = ''; refreshViewSoft(); }
  function refreshViewSoft() { if (ROUTE.name === 'esprits') renderDexResults(); else if (['home', 'saison', 'collection', 'saisons'].includes(ROUTE.name)) render(true); }

  function dialog(html) { openId = null; $('#modalPanel').innerHTML = `<button class="icon-btn modal-close" data-close>${ICON.close}</button><div class="dialog">${html}</div>`; $('#modal').hidden = false; }

  /* ───────────── Routeur ───────────── */
  let ROUTE = { name: 'home' };
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'home', arg: parts[1] ? decodeURIComponent(parts[1]) : null, params: new URLSearchParams(qs || '') };
  }
  function render(keepScroll) {
    const r = parseHash();
    if (r.name === 'esprit') { if (!ROUTE.rendered) { ROUTE = { name: 'esprits', rendered: true }; draw('esprits'); } openDetail(r.arg); return; }
    ROUTE = Object.assign(r, { rendered: true });
    draw(r.name, r.arg, r.params, keepScroll);
  }
  function draw(name, arg, params, keepScroll) {
    const view = $('#view');
    const fn = views[name] || notFound;
    const st = view.scrollTop;
    view.innerHTML = fn(arg, params && [...params.keys()].length ? params : null);
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === (name === 'saison' ? 'saisons' : name)));
    if (name === 'esprits') { renderDexResults(); const gs = $('#globalSearch'); if (document.activeElement !== gs) gs.value = F.q; }
    else VIEW_LIST = [];
    if (name === 'saison') VIEW_LIST = (IDX.season[arg] ? IDX.season[arg].available : []).map(s => s.id);
    view.scrollTop = keepScroll ? st : 0;
  }

  /* ───────────── Événements ───────────── */
  function onClick(ev) {
    const t = ev.target;
    const open = t.closest('[data-open]');
    if (open) { ev.preventDefault(); openDetail(open.dataset.open); return; }
    const href = t.closest('[data-href]');
    if (href && !t.closest('a')) { location.hash = href.dataset.href; return; }
    const link = t.closest('[data-link]');
    if (link) { ev.preventDefault(); Platform.openExternal(link.dataset.link); return; }
    const anchor = t.closest('[data-anchor]');
    if (anchor) { ev.preventDefault(); const el = document.querySelector(anchor.getAttribute('href')); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; }
    if (t.closest('[data-close]')) { closeModal(); return; }
    if (t.closest('[data-closeafter]')) { closeModal(); return; }

    // filtres
    const f = t.closest('[data-f]');
    if (f) { F[f.dataset.f] = f.dataset.v; saveFilters(); $$(`[data-f="${f.dataset.f}"]`).forEach(b => b.classList.toggle('on', b === f)); renderDexResults(); return; }
    const rar = t.closest('[data-rar]');
    if (rar) { const id = rar.dataset.rar; F.rarity = F.rarity.includes(id) ? F.rarity.filter(x => x !== id) : F.rarity.concat(id); rar.classList.toggle('on'); saveFilters(); renderDexResults(); return; }
    const vm = t.closest('[data-viewmode]');
    if (vm) { PREFS.view = vm.dataset.viewmode; savePrefs(); $$('[data-viewmode]').forEach(b => b.classList.toggle('on', b === vm)); renderDexResults(); return; }
    if (t.closest('[data-reset-filters]')) { F = Object.assign({}, DEF_F, { rarity: [] }); saveFilters(); $('#globalSearch').value = ''; draw('esprits'); return; }

    // fiche
    const vt = t.closest('[data-variant]');
    if (vt) { selVariant = vt.dataset.variant; openDetail(openId, true); return; }
    const ft = t.closest('[data-form]');
    if (ft && openId) { toggleForm(openId, ft.dataset.form); const on = entry(openId).forms[ft.dataset.form]; if (on) selVariant = ft.dataset.form; openDetail(openId, true); celebrate(on); return; }
    const act = t.closest('[data-act]');
    if (act) { action(act.dataset.act, act); return; }
    const dl = t.closest('[data-dl]');
    if (dl) { download(dl.dataset.dl); return; }
  }
  function celebrate(on) {
    if (!on) return;
    const sp = IDX.sprite[openId];
    if (sp && ownedForms(sp) === sp.variants.length && sp.variants.length > 1) toast(`Toutes les formes de ${sp.name} collectées !`, 'ok');
  }
  function saveFilters() { store.set(LS.filters, F); }

  async function action(a) {
    const sp = openId && IDX.sprite[openId];
    switch (a) {
      case 'fav': ensure(openId).fav = !entry(openId).fav; saveColl(); openDetail(openId, true); break;
      case 'mastered': ensure(openId).mastered = !entry(openId).mastered; saveColl(); openDetail(openId, true); break;
      case 'all-forms': setAllForms(openId, true); openDetail(openId, true); celebrate(true); break;
      case 'no-forms': setAllForms(openId, false); openDetail(openId, true); break;
      case 'export': exportColl(); break;
      case 'import': $('#importFile').click(); break;
      case 'paste': dialog(`<h2 class="h-display">Coller une sauvegarde</h2><p class="muted">Colle ici le texte exporté depuis un autre appareil.</p><textarea class="json" id="pasteBox" placeholder='{"app":"FortDex",...}'></textarea><div class="row-btns"><button class="btn" data-close>Annuler</button><button class="btn primary" data-act="paste-ok">Importer</button></div>`); break;
      case 'paste-ok': importColl($('#pasteBox').value); break;
      case 'copy-export': try { await navigator.clipboard.writeText($('#exportBox').value); toast('Copié dans le presse-papiers.', 'ok'); } catch (e) { $('#exportBox').select(); document.execCommand('copy'); toast('Copié.', 'ok'); } break;
      case 'reset': dialog(`<h2 class="h-display">Tout réinitialiser ?</h2><p class="muted">Ta collection, tes favoris et tes esprits maîtrisés seront effacés de cet appareil. Pense à exporter une sauvegarde avant.</p><div class="row-btns"><button class="btn" data-close>Annuler</button><button class="btn danger" data-act="reset-ok">Effacer ma collection</button></div>`); break;
      case 'reset-ok': COLL = { v: 1, sprites: {} }; saveColl(); closeModal(); render(); toast('Collection réinitialisée.'); break;
      case 'check-update': Platform.check(true); break;
      case 'install-update': Platform.install(); break;
      case 'update-later': closeModal(); break;
      case 'refresh-data': refreshRemote(true); break;
    }
    void sp;
  }

  function exportPayload() { return JSON.stringify({ app: 'FortDex', format: 1, exported: new Date().toISOString(), collection: COLL }, null, 1); }
  function exportColl() {
    const txt = exportPayload();
    if (Platform.kind === 'android') {
      dialog(`<h2 class="h-display">Exporter ma collection</h2><p class="muted">Copie ce texte et garde-le (notes, message à toi-même…). Colle-le ensuite dans « Coller une sauvegarde » sur l'autre appareil.</p><textarea class="json" id="exportBox" readonly>${esc(txt)}</textarea><div class="row-btns"><button class="btn primary" data-act="copy-export">Copier</button></div>`);
      return;
    }
    const blob = new Blob([txt], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fortdex-collection-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Sauvegarde exportée.', 'ok');
  }
  function importColl(text) {
    try {
      const d = JSON.parse(text);
      const c = d.collection || d;
      if (!c || typeof c.sprites !== 'object') throw new Error('format');
      const known = Object.keys(c.sprites).filter(id => IDX.sprite[id]).length;
      COLL = { v: 1, sprites: c.sprites, updated: c.updated };
      saveColl(); closeModal(); render();
      toast(`Collection importée (${known} esprits).`, 'ok');
    } catch (e) { toast('Fichier de sauvegarde invalide.', 'err'); }
  }

  async function download(kind) {
    try {
      const rel = await Platform.latestRelease();
      const url = Platform.assetUrl(rel, kind === 'apk' ? /\.apk$/i : /\.exe$/i) || rel.html_url;
      Platform.openExternal(url);
    } catch (e) { Platform.openExternal(`https://github.com/${Platform.repo}/releases/latest`); }
  }

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 3600);
  }

  /* ───────────── Mises à jour (UI) ───────────── */
  function updText(u) {
    switch (u.status) {
      case 'checking': return 'Recherche…';
      case 'available': return `Version ${esc(u.version)} disponible`;
      case 'downloading': return `Téléchargement… ${u.percent || 0} %`;
      case 'ready': return `Version ${esc(u.version)} prête`;
      case 'installing': return "Installation…";
      case 'permission': return 'Autorisation requise';
      case 'uptodate': return 'À jour ✓';
      case 'error': return 'Erreur';
      default: return Platform.kind === 'web' ? 'Toujours à jour' : 'Automatiques';
    }
  }
  let lastAndroidPrompt = null;
  function onUpdate(u) {
    const b = $('#updateBanner');
    const dot = $('#navUpdateDot');
    const s = $('#updState'); if (s) s.textContent = updText(u).replace(/&[^;]+;/g, '');
    dot.hidden = !['available', 'ready', 'downloading'].includes(u.status);
    if (u.status === 'downloading') {
      b.hidden = false;
      b.innerHTML = `<span>Mise à jour de FortDex en cours…</span><div class="bar"><i style="width:${u.percent || 0}%"></i></div><span>${u.percent || 0} %</span>`;
      const p = $('#dlProgress'); if (p) p.style.width = (u.percent || 0) + '%';
    } else if (u.status === 'ready') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} est prêt à être installé.</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Redémarrer maintenant</button>`;
    } else if (u.status === 'available' && Platform.kind === 'android') {
      b.hidden = false;
      b.innerHTML = `<span>FortDex ${esc(u.version)} est disponible.</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Mettre à jour</button>`;
      if (lastAndroidPrompt !== u.version && $('#modal').hidden) {
        lastAndroidPrompt = u.version;
        dialog(`<h2 class="h-display">Mise à jour <span class="grad-text">${esc(u.version)}</span></h2><p class="muted">Une nouvelle version de FortDex est disponible. Tu passes de la ${esc(Platform.version)} à la ${esc(u.version)}.</p>${u.notes ? `<div class="notes">${esc(u.notes)}</div>` : ''}<div class="progress"><i id="dlProgress"></i></div><div class="row-btns"><button class="btn" data-act="update-later">Plus tard</button><button class="btn primary" data-act="install-update">${ICON.download} Mettre à jour</button></div>`);
      }
    } else if (u.status === 'permission') {
      b.hidden = false;
      b.innerHTML = `<span>Autorise FortDex à installer des applications, puis reviens et appuie sur « Mettre à jour ».</span><span class="spacer"></span><button class="btn sm primary" data-act="install-update">Réessayer</button>`;
    } else if (u.status === 'installing') {
      b.hidden = false; b.innerHTML = `<span>Ouverture de l'installateur Android…</span>`;
    } else {
      b.hidden = true;
      if (u.manual && u.status === 'uptodate') toast(`FortDex est à jour (${Platform.version}).`, 'ok');
      if (u.manual && u.status === 'error') toast(u.message || 'Erreur de mise à jour.', 'err');
    }
  }

  /* ───────────── Démarrage ───────────── */
  async function init() {
    document.body.classList.toggle('reduce-motion', !!PREFS.reduceMotion);
    $('#sidebarFoot').innerHTML = `<b>FortDex ${esc(Platform.version)}</b><br>Application de fan non officielle.`;
    try { await loadData(); } catch (e) {
      $('#view').innerHTML = `<div class="empty"><b>Impossible de charger les esprits</b>Vérifie ta connexion puis relance FortDex.</div>`; return;
    }
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', () => { if (!$('#modal').hidden && !location.hash.startsWith('#/esprit/')) { $('#modal').hidden = true; openId = null; } render(); });
    const gs = $('#globalSearch');
    let deb;
    gs.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        F.q = gs.value; saveFilters();
        if (ROUTE.name !== 'esprits') { location.hash = '#/esprits'; } else renderDexResults();
      }, 120);
    });
    gs.addEventListener('keydown', e => { if (e.key === 'Enter') { const l = filtered(); if (l.length === 1) openDetail(l[0].id); } });
    document.addEventListener('change', e => {
      const sel = e.target.closest('[data-fsel]');
      if (sel) { F[sel.dataset.fsel] = sel.value; saveFilters(); renderDexResults(); return; }
      const pref = e.target.closest('[data-pref]');
      if (pref) { PREFS[pref.dataset.pref] = pref.checked; savePrefs(); document.body.classList.toggle('reduce-motion', !!PREFS.reduceMotion); if (pref.dataset.pref === 'showEn') render(true); }
    });
    $('#importFile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) importColl(await f.text()); e.target.value = ''; });
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); gs.focus(); gs.select(); return; }
      if ($('#modal').hidden) return;
      if (e.key === 'Escape') closeModal();
      if (!openId || typing) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const list = VIEW_LIST.length ? VIEW_LIST : DB.sprites.map(s => s.id);
        const i = list.indexOf(openId) + (e.key === 'ArrowRight' ? 1 : -1);
        if (list[i]) openDetail(list[i]);
      }
    });
    // Bouton retour Android : ferme la fiche plutôt que de quitter
    if (Platform.kind === 'android' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', () => {
        if (!$('#modal').hidden) closeModal();
        else if (location.hash && location.hash !== '#/') history.back();
        else window.Capacitor.Plugins.App.exitApp();
      });
    }
    render();
    Platform.onUpdate(onUpdate);
    setTimeout(() => refreshRemote(false), 1500);
    setInterval(() => refreshRemote(false), 3 * 3600 * 1000);
    if (Platform.kind === 'android' && PREFS.autoUpdate) { setTimeout(() => Platform.check(false), 2500); setInterval(() => Platform.check(false), 6 * 3600 * 1000); }
  }
  init();
})();
