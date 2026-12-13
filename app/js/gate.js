/* FortDex — écrans d'entrée : langue, connexion Google, profil obligatoire, verrouillage (code PIN / biométrie). */
(function () {
  'use strict';

  let C = null; // contexte fourni par app.js : { L, EN, PREFS, savePrefs, setLang, toast, ICON }
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const L = (fr, en) => (C && C.EN() ? en : fr);
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignoré */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } },
  };

  const FLAG = {
    fr: '<svg viewBox="0 0 3 2"><path fill="#002395" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#ED2939" d="M2 0h1v2H2z"/></svg>',
    en: '<svg viewBox="0 0 60 30"><clipPath id="gbA"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="gbB"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#gbA)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#gbB)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g></svg>',
  };
  const G_LOGO = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const I = {
    back: '<svg viewBox="0 0 24 24"><path d="M21 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H21z"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M22 5H8.4L2 12l6.4 7H22zm-4.4 10.2-1.4 1.4-2.6-2.6-2.6 2.6-1.4-1.4 2.6-2.6-2.6-2.6 1.4-1.4 2.6 2.6 2.6-2.6 1.4 1.4-2.6 2.6z"/></svg>',
    finger: '<svg viewBox="0 0 24 24"><path d="M17.8 4.5c-.1 0-.2 0-.4-.1A11.8 11.8 0 0 0 12 3.1c-1.9 0-3.8.5-5.4 1.3-.3.2-.6.1-.8-.2-.2-.3-.1-.6.2-.8A12.8 12.8 0 0 1 12 2c2.1 0 4 .5 5.9 1.4.3.2.4.5.3.8-.1.2-.2.3-.4.3zM3.5 9.7c-.1 0-.2 0-.3-.1-.3-.2-.3-.5-.1-.8a10.4 10.4 0 0 1 17.8 0c.2.3.1.6-.1.8-.3.2-.6.1-.8-.1a9.3 9.3 0 0 0-16 0c-.1.1-.3.2-.5.2zm6.2 12.1c-.2 0-.3-.1-.4-.2-.9-.9-1.4-1.5-2.1-2.8-.7-1.3-1.1-2.9-1.1-4.6 0-3.1 2.6-5.6 5.9-5.6s5.9 2.5 5.9 5.6c0 .3-.2.6-.6.6s-.6-.3-.6-.6c0-2.5-2.1-4.5-4.7-4.5s-4.8 2-4.8 4.5c0 1.5.3 2.9 1 4 .6 1.2 1 1.7 1.9 2.6.2.2.2.6 0 .8-.1.1-.3.2-.4.2zm8-2c-1.3 0-2.5-.3-3.5-1a5.9 5.9 0 0 1-2.7-4.9c0-.3.3-.6.6-.6s.6.3.6.6c0 1.5.8 3 2.1 3.9.8.5 1.7.8 2.9.8.3 0 .7 0 1-.1.3-.1.6.1.7.4.1.3-.1.6-.4.7-.5.1-1 .2-1.3.2zm-2.2 2.3h-.2c-1.7-.5-2.8-1.1-4-2.3a7.9 7.9 0 0 1-2.3-5.6c0-1.3 1-2.3 2.4-2.3s2.4 1 2.4 2.3c0 .8.7 1.4 1.5 1.4s1.5-.6 1.5-1.4c0-3-2.5-5.4-5.7-5.4a5.7 5.7 0 0 0-5.2 3.3c-.3.6-.5 1.4-.5 2.1 0 .6.1 1.6.6 2.9.1.3 0 .6-.3.7-.3.1-.6 0-.7-.3a9.3 9.3 0 0 1-.7-3.3c0-1 .2-1.9.6-2.7a6.8 6.8 0 0 1 6.2-3.9c3.8 0 6.9 2.9 6.9 6.5 0 1.3-1.2 2.4-2.6 2.4s-2.6-1.1-2.6-2.4c0-.8-.6-1.3-1.3-1.3s-1.3.6-1.3 1.3c0 1.8.7 3.5 2 4.8 1 1 2 1.6 3.5 2 .3.1.5.4.4.7 0 .3-.2.4-.4.4z"/></svg>',
    face: '<svg viewBox="0 0 24 24"><path d="M3 8V5a2 2 0 0 1 2-2h3v2H5v3zm13-5h3a2 2 0 0 1 2 2v3h-2V5h-3zM5 16v3h3v2H5a2 2 0 0 1-2-2v-3zm14 3v-3h2v3a2 2 0 0 1-2 2h-3v-2zM8.5 9.5h1.5V11H8.5zm5.5 0h1.5V11H14zM11.3 9.5h1.4v3.8h-1.4zm-2.6 5.3 1-1a3.3 3.3 0 0 0 4.6 0l1 1a4.7 4.7 0 0 1-6.6 0z"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h8V8a4 4 0 0 0-8 0zm-.5 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm4.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm4.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg>',
    later: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7z"/></svg>',
    windows: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10 4.5v7H3zm8-1.1L21 3v8.5H11zM3 12.5h7v7l-7-1zm8 0h10V21l-10-1.4z"/></svg>',
  };

  /* ───────────── Conteneur ───────────── */
  function root() {
    let g = document.getElementById('gate');
    if (!g) { g = document.createElement('div'); g.id = 'gate'; g.hidden = true; document.body.appendChild(g); }
    return g;
  }
  function show(html, cls = '') {
    const g = root();
    g.className = 'gate ' + cls;
    g.innerHTML = `<div class="gate-card" role="dialog" aria-modal="true">${html}</div>`;
    g.hidden = false;
    document.body.classList.add('gated');
    const card = g.firstElementChild;
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    return card;
  }
  function hide() {
    const g = root();
    g.hidden = true; g.innerHTML = '';
    document.body.classList.remove('gated');
  }
  const logo = (small) => `<div class="gate-logo ${small ? 'sm' : ''}"><img src="img/brand/icon.webp" alt=""><img src="img/brand/wordmark.webp" alt="FortDex"></div>`;

  /* ───────────── 1. Langue ───────────── */
  function langScreen() {
    return new Promise(resolve => {
      let sel = null;
      const paint = () => {
        const card = show(`${logo()}
          <h1 class="gate-title">${sel === 'en' ? 'Welcome' : sel === 'fr' ? 'Bienvenue' : 'Bienvenue <i>·</i> Welcome'}</h1>
          <p class="gate-sub">${sel === 'en' ? 'Which language is your game in?' : sel === 'fr' ? 'Dans quelle langue joues-tu ?' : 'Choisis ta langue · Choose your language'}</p>
          <div class="lang-pick">
            <button class="lang-opt ${sel === 'fr' ? 'on' : ''}" data-l="fr"><span class="flag">${FLAG.fr}</span><b>Français</b><small>Je suis français(e)</small><i class="lang-tick"></i></button>
            <button class="lang-opt ${sel === 'en' ? 'on' : ''}" data-l="en"><span class="flag">${FLAG.en}</span><b>English</b><small>I’m English</small><i class="lang-tick"></i></button>
          </div>
          <div class="gate-actions">
            <button class="btn ghost" data-a="cancel" ${sel ? '' : 'disabled'}>${sel === 'en' ? 'Cancel' : sel === 'fr' ? 'Annuler' : 'Annuler · Cancel'}</button>
            <button class="btn primary" data-a="ok" ${sel ? '' : 'disabled'}>${sel === 'en' ? 'Confirm' : sel === 'fr' ? 'Valider' : 'Valider · Confirm'}</button>
          </div>`, 'g-lang');
        card.onclick = e => {
          const o = e.target.closest('[data-l]');
          if (o) { sel = o.dataset.l; paint(); return; }
          const a = e.target.closest('[data-a]');
          if (!a) return;
          if (a.dataset.a === 'cancel') { sel = null; paint(); return; }
          if (a.dataset.a === 'ok' && sel) { C.setLang(sel); C.PREFS.langChosen = true; C.savePrefs(); resolve(sel); }
        };
      };
      paint();
    });
  }

  /* ───────────── 2. Connexion Google ───────────── */
  function errText(e) {
    const c = (e && e.code) || '';
    if (c === 'auth/network-request-failed' || c === 'unavailable') return L('Connexion Internet requise.', 'Internet connection required.');
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled' || c === 'auth/cancelled-popup-request') return '';
    if (c === 'auth/unauthorized-domain') return L('Ce domaine n’est pas autorisé pour la connexion.', 'This domain is not allowed to sign in.');
    if (c === 'timeout') return L('Le serveur ne répond pas. Réessaie.', 'The server is not responding. Try again.');
    return L('La connexion a échoué. Réessaie.', 'Sign-in failed. Please try again.');
  }
  function loginScreen() {
    return new Promise(resolve => {
      const external = Cloud.platform !== 'web' && !Cloud.mock;
      const paint = (waiting, err) => {
        const card = show(`${logo()}
          <h1 class="gate-title">${L('Connexion', 'Sign in')}</h1>
          <p class="gate-sub">${waiting ? L('Termine la connexion dans ton navigateur.', 'Finish signing in in your browser.') : L('Ta collection, sur tous tes appareils.', 'Your collection, on all your devices.')}</p>
          ${waiting ? '<div class="gate-spin"></div>' : `<button class="gbtn" data-a="google">${G_LOGO}<span>${L('Continuer avec Google', 'Continue with Google')}</span></button>`}
          <p class="gate-err" ${err ? '' : 'hidden'}>${esc(err || '')}</p>
          ${waiting ? `<div class="gate-actions one"><button class="btn ghost" data-a="cancel">${L('Annuler', 'Cancel')}</button></div>` : ''}`, 'g-login');
        card.onclick = async e => {
          const a = e.target.closest('[data-a]');
          if (!a) return;
          if (a.dataset.a === 'cancel') { Cloud.cancelSignIn(); paint(false); return; }
          if (a.dataset.a === 'google') {
            if (external) paint(true); else a.disabled = true;
            try {
              const u = await Cloud.signIn(C.PREFS.lang);
              if (u) resolve(u);
              else paint(false);
            } catch (er) { paint(false, errText(er)); }
          }
        };
      };
      paint(false, Cloud.lastError ? errText(Cloud.lastError) : '');
    });
  }

  /* ───────────── 3. Profil obligatoire ───────────── */
  const ISO = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
  let countryCache = null;
  function countries() {
    const lang = C.EN() ? 'en' : 'fr';
    if (countryCache && countryCache.lang === lang) return countryCache.list;
    let dn = null;
    try { dn = new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) { dn = null; }
    const list = ISO.map(code => ({ code, name: (dn && dn.of(code)) || code })).sort((a, b) => a.name.localeCompare(b.name, lang));
    const top = lang === 'fr' ? ['FR', 'BE', 'CH', 'CA', 'LU', 'MA', 'DZ', 'TN', 'SN', 'CI'] : ['GB', 'US', 'CA', 'AU', 'IE', 'NZ'];
    list.sort((a, b) => (top.indexOf(b.code) > -1) - (top.indexOf(a.code) > -1));
    countryCache = { lang, list };
    return list;
  }
  const flagEmoji = code => String.fromCodePoint(...code.split('').map(c => 127397 + c.charCodeAt(0)));

  function age(iso) {
    const d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return -1;
    const n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
    return a;
  }

  function profileScreen(existing, user, cancellable) {
    return new Promise(resolve => {
      const p = Object.assign({}, existing || {});
      if (!p.firstName && user && user.displayName) {
        const parts = user.displayName.trim().split(/\s+/);
        p.firstName = parts.shift() || ''; p.lastName = p.lastName || parts.join(' ');
      }
      const today = new Date();
      const maxD = `${today.getFullYear() - 4}-12-31`;
      const isNewAcc = !(existing && existing.regNumber);
      const field = (k, label, inner) => `<label class="pf ${k}"><span>${label}<em>*</em></span>${inner}<small class="pf-err" data-err="${k}"></small></label>`;
      const card = show(`${logo(true)}
        <h1 class="gate-title">${existing && existing.regNumber ? L('Mon profil', 'My profile') : L('Ton profil', 'Your profile')}</h1>
        <form class="pform" novalidate autocomplete="off">
          ${field('firstName', L('Prénom', 'First name'), `<input name="firstName" maxlength="40" value="${esc(p.firstName || '')}" autocomplete="given-name">`)}
          ${field('lastName', L('Nom', 'Last name'), `<input name="lastName" maxlength="40" value="${esc(p.lastName || '')}" autocomplete="family-name">`)}
          ${field('pseudo', L('Pseudo', 'Username'), `<input name="pseudo" maxlength="24" value="${esc(p.pseudo || '')}" autocomplete="nickname">`)}
          ${field('birthDate', L('Date de naissance', 'Date of birth'), `<input name="birthDate" type="date" min="1900-01-01" max="${maxD}" value="${esc(p.birthDate || '')}">`)}
          <div class="pf gender"><span>${L('Genre', 'Gender')}<em>*</em></span><input type="hidden" name="gender" value="${esc(p.gender === 'm' || p.gender === 'f' ? p.gender : '')}"><div class="pf-seg" role="radiogroup" aria-label="${L('Genre', 'Gender')}">${[['m', L('Homme', 'Male')], ['f', L('Femme', 'Female')]].map(([v, t]) => `<button type="button" role="radio" data-g="${v}" aria-checked="${p.gender === v}" class="${p.gender === v ? 'on' : ''}">${t}</button>`).join('')}</div><small class="pf-err" data-err="gender"></small></div>
          ${field('country', L('Pays', 'Country'), `<div class="combo"><input name="country" value="${esc(p.country || '')}" data-code="${esc(p.countryCode || '')}" placeholder="${L('Rechercher un pays…', 'Search a country…')}" role="combobox" aria-expanded="false"><div class="combo-list" hidden></div></div>`)}
          ${field('city', L('Ville', 'City'), `<div class="combo"><input name="city" value="${esc(p.city || '')}" data-ok="${p.city ? '1' : ''}" placeholder="${L('Rechercher une ville…', 'Search a city…')}" data-min="2" role="combobox" aria-expanded="false" ${p.countryCode ? '' : 'disabled'}><div class="combo-list" hidden></div></div>`)}
          ${isNewAcc ? `<label class="pf ref"><span>${L('Code d’invitation', 'Invite code')}</span><input name="ref" maxlength="8" inputmode="numeric" placeholder="#" value="${esc(Cloud.inviteCode() ? '#' + Cloud.inviteCode() : '')}"><small class="pf-err" data-err="ref"></small></label>` : ''}
          <p class="gate-err" hidden></p>
          <div class="gate-actions ${cancellable ? '' : 'one'}">
            ${cancellable ? `<button type="button" class="btn ghost" data-a="cancel">${L('Annuler', 'Cancel')}</button>` : ''}
            <button type="submit" class="btn primary" data-a="ok" disabled>${L('Valider', 'Confirm')}</button>
          </div>
        </form>`, 'g-profile');
      const form = $('.pform', card);
      const inp = n => form.elements[n];
      const touched = {};

      const checks = {
        firstName: v => v.trim().length >= 1 || L('Indique ton prénom.', 'Enter your first name.'),
        lastName: v => v.trim().length >= 1 || L('Indique ton nom.', 'Enter your last name.'),
        pseudo: v => v.trim().length >= 2 || L('2 caractères minimum.', 'At least 2 characters.'),
        gender: v => v === 'm' || v === 'f' || L('Choisis Homme ou Femme.', 'Choose Male or Female.'),
        birthDate: v => { if (!v) return L('Indique ta date de naissance.', 'Enter your date of birth.'); const a = age(v); return (a >= 4 && a <= 120) || L('Date invalide.', 'Invalid date.'); },
        country: () => !!inp('country').dataset.code || L('Choisis un pays dans la liste.', 'Pick a country from the list.'),
        city: () => !!inp('city').dataset.ok || L('Choisis une ville dans la liste.', 'Pick a city from the list.'),
      };
      if (isNewAcc) checks.ref = v => !v.trim() || /^#?\s*\d{1,7}$/.test(v.trim()) || L('Code invalide.', 'Invalid code.');
      function validate(show) {
        let ok = true;
        Object.keys(checks).forEach(k => {
          const r = checks[k](inp(k).value);
          const bad = r !== true;
          if (bad) ok = false;
          const el = form.querySelector(`[data-err="${k}"]`);
          const vis = bad && (show || touched[k]);
          el.textContent = vis ? r : '';
          inp(k).closest('.pf').classList.toggle('bad', !!vis);
          inp(k).closest('.pf').classList.toggle('good', !bad);
        });
        $('[data-a="ok"]', form).disabled = !ok;
        return ok;
      }
      form.addEventListener('input', e => { if (e.target.name) validate(false); });
      form.addEventListener('focusout', e => { if (e.target.name) { touched[e.target.name] = true; setTimeout(() => validate(false), 160); } });

      /* Liste déroulante avec recherche */
      function combo(input, source, onPick) {
        const list = input.parentElement.querySelector('.combo-list');
        let items = [], idx = -1, timer = null, seq = 0;
        const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); idx = -1; };
        const paintList = () => {
          if (!items.length) { list.innerHTML = `<div class="combo-empty">${L('Aucun résultat', 'No results')}</div>`; }
          else list.innerHTML = items.map((it, i) => `<button type="button" class="combo-item ${i === idx ? 'on' : ''}" data-i="${i}">${it.html}</button>`).join('');
          list.hidden = false; input.setAttribute('aria-expanded', 'true');
        };
        const run = () => {
          const my = ++seq;
          Promise.resolve(source(input.value)).then(r => { if (my !== seq) return; items = r || []; idx = items.length ? 0 : -1; if (!items.length && input.dataset.min && input.value.trim().length < +input.dataset.min) { close(); return; } if (document.activeElement === input) paintList(); }).catch(() => {});
        };
        input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 180); });
        input.addEventListener('focus', () => { if (!input.disabled) run(); });
        input.addEventListener('keydown', e => {
          if (list.hidden) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); paintList(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); paintList(); }
          else if (e.key === 'Enter') { if (items[idx]) { e.preventDefault(); onPick(items[idx]); close(); } }
          else if (e.key === 'Escape') close();
        });
        input.addEventListener('blur', () => setTimeout(close, 150));
        list.addEventListener('mousedown', e => e.preventDefault());
        list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { onPick(items[+b.dataset.i]); close(); } });
      }
      const cInput = inp('country'), vInput = inp('city');
      combo(cInput, q => {
        const n = norm(q).trim();
        if (cInput.dataset.code) cInput.dataset.code = '';
        return countries().filter(c => !n || norm(c.name).includes(n) || c.code.toLowerCase() === n).slice(0, 60)
          .map(c => ({ html: `<span class="cf">${flagEmoji(c.code)}</span>${esc(c.name)}`, c }));
      }, it => {
        const changed = cInput.dataset.code !== it.c.code;
        cInput.value = it.c.name; cInput.dataset.code = it.c.code;
        vInput.disabled = false;
        if (changed && p.countryCode !== it.c.code) { vInput.value = ''; vInput.dataset.ok = ''; }
        touched.country = true; validate(false);
        if (!vInput.value) setTimeout(() => vInput.focus(), 50);
      });
      combo(vInput, async q => {
        vInput.dataset.ok = '';
        validate(false);
        const n = q.trim();
        if (n.length < 2 || !cInput.dataset.code) return [];
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=12&language=${C.EN() ? 'en' : 'fr'}&format=json&countryCode=${cInput.dataset.code}`;
        const r = await fetch(url);
        const d = await r.json();
        const seen = new Set();
        return (d.results || []).filter(x => { const k = x.name + '|' + (x.admin1 || ''); if (seen.has(k)) return false; seen.add(k); return true; })
          .map(x => ({ html: `<b>${esc(x.name)}</b>${x.admin1 ? `<small>${esc(x.admin1)}</small>` : ''}`, name: x.name }));
      }, it => { vInput.value = it.name; vInput.dataset.ok = '1'; touched.city = true; validate(false); });

      card.addEventListener('click', e => {
        if (e.target.closest('[data-a="cancel"]')) { resolve(null); return; }
        const g = e.target.closest('[data-g]');
        if (g) {
          inp('gender').value = g.dataset.g; touched.gender = true;
          form.querySelectorAll('[data-g]').forEach(b => { const on = b === g; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
          validate(false);
        }
      });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (!validate(true)) return;
        const btn = $('[data-a="ok"]', form);
        const err = $('.gate-err', form);
        btn.disabled = true; btn.classList.add('busy'); err.hidden = true;
        let sponsor = null;
        if (isNewAcc && inp('ref').value.trim()) {
          try { sponsor = await Cloud.findByCode(inp('ref').value); } catch (e) { sponsor = undefined; }
          if (!sponsor || (Cloud.user && sponsor.uid === Cloud.user.uid)) {
            const el = form.querySelector('[data-err="ref"]');
            el.textContent = sponsor === undefined ? L('Vérification impossible, réessaie.', 'Could not check, try again.') : L('Code introuvable.', 'Code not found.');
            inp('ref').closest('.pf').classList.add('bad');
            btn.classList.remove('busy'); btn.disabled = false;
            return;
          }
        }
        try {
          const res = await Cloud.saveProfile({
            firstName: inp('firstName').value, lastName: inp('lastName').value, pseudo: inp('pseudo').value,
            birthDate: inp('birthDate').value, gender: inp('gender').value, country: cInput.value, countryCode: cInput.dataset.code, city: vInput.value,
            lang: C.PREFS.lang,
          });
          if (res.isNew && sponsor) Cloud.applyReferral(sponsor.uid).then(ok => { if (ok) C.toast(L(`Invitation de ${sponsor.pseudo} validée.`, `${sponsor.pseudo}'s invite confirmed.`), 'ok'); });
          if (res.isNew && res.profile.regNumber) C.toast(L(`Bienvenue ! Tu es le ${res.profile.regNumber}${res.profile.regNumber === 1 ? 'er' : 'e'} inscrit sur FortDex.`, `Welcome! You are FortDex member #${res.profile.regNumber}.`), 'ok');
          resolve(res.profile);
        } catch (er) {
          console.warn(er);
          err.textContent = (er && (er.code === 'unavailable' || er.code === 'timeout')) ? L('Connexion Internet requise pour enregistrer ton profil.', 'An Internet connection is required to save your profile.') : L('Enregistrement impossible. Réessaie.', 'Could not save. Please try again.');
          err.hidden = false; btn.classList.remove('busy'); validate(true);
        }
      });
      validate(false);
    });
  }

  /* ───────────── 4. Verrouillage ───────────── */
  const LOCK_KEY = 'fortdex.lock';
  const getLock = uid => { const l = ls.get(LOCK_KEY, null); return l && l.uid === uid ? l : null; };
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function hashPin(pin, saltB64, iter) {
    const salt = unb64(saltB64);
    if (crypto.subtle) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, key, 256);
      return b64(bits);
    }
    let h = 2166136261; const s = pin + saltB64; for (let i = 0; i < s.length * 997; i++) { h ^= s.charCodeAt(i % s.length); h = Math.imul(h, 16777619); } return String(h >>> 0);
  }
  async function makePinRecord(pin) {
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    return { salt, iter: 120000, hash: await hashPin(pin, salt, 120000) };
  }

  const isApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && (navigator.maxTouchPoints > 0 || /Mac/.test(navigator.platform || ''));
  function apk() { const cap = window.Capacitor; if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return null; return typeof cap.registerPlugin === 'function' ? cap.registerPlugin('ApkUpdater') : (cap.Plugins && cap.Plugins.ApkUpdater); }
  const Bio = {
    kind() {
      if (Platform.kind === 'windows') return 'windows';
      if (Platform.kind === 'android' || /Android/.test(navigator.userAgent)) return 'finger';
      if (isApple()) return 'apple';
      return 'device';
    },
    label() {
      return { windows: 'Windows Hello', finger: L('Empreinte digitale', 'Fingerprint'), apple: 'Face ID / Touch ID', device: L('Biométrie', 'Biometrics') }[Bio.kind()];
    },
    icon() { return { windows: I.windows, apple: I.face }[Bio.kind()] || I.finger; },
    async available() {
      try {
        if (Platform.kind === 'android') { const p = apk(); if (!p || !p.biometricInfo) return false; return !!(await p.biometricInfo()).available; }
        if (Platform.kind === 'windows') { const d = window.fortdexDesktop; return !!(d && d.hello) && (await d.hello('check')) === 'Available'; }
        return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
      } catch (e) { return false; }
    },
    async enroll(user) {
      if (Platform.kind !== 'web') return (await Bio.verify({})) ? {} : null;
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'FortDex' },
        user: { id: new TextEncoder().encode(user.uid.slice(0, 64)), name: user.email || 'FortDex', displayName: user.displayName || 'FortDex' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000,
      } });
      return cred ? { credId: b64(cred.rawId) } : null;
    },
    async verify(lock) {
      try {
        const msg = L('Déverrouiller FortDex', 'Unlock FortDex');
        if (Platform.kind === 'android') { const p = apk(); const r = await p.biometricAuth({ title: msg, cancel: L('Code PIN', 'PIN code') }); return !!(r && r.ok); }
        if (Platform.kind === 'windows') return (await window.fortdexDesktop.hello('verify', msg)) === 'Verified';
        const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: lock.credId ? [{ type: 'public-key', id: unb64(lock.credId) }] : [], userVerification: 'required', timeout: 60000 } });
        return !!a;
      } catch (e) { return false; }
    },
  };

  /* Pavé numérique (touches rondes) */
  const PIN_LEN = 4;
  function keypad(card, opts) {
    let val = '', busy = false;
    const dots = $('.pin-dots', card), msg = $('.pin-msg', card);
    const paint = () => { dots.innerHTML = Array.from({ length: PIN_LEN }, (_, i) => `<i class="${i < val.length ? 'on' : ''}"></i>`).join(''); };
    const setMsg = (t, bad) => { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
    const shake = () => { dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); if (navigator.vibrate) navigator.vibrate(120); };
    async function press(k) {
      if (busy) return;
      if (k === 'del') { val = val.slice(0, -1); paint(); return; }
      if (k === 'bio') { if (opts.onBio) opts.onBio(); return; }
      if (val.length >= PIN_LEN) return;
      val += k; paint();
      if (val.length === PIN_LEN) {
        busy = true;
        const r = await opts.onFull(val);
        busy = false;
        if (r === true) return;
        if (typeof r === 'string') { setMsg(r, true); shake(); }
        val = ''; setTimeout(paint, 180);
      }
    }
    card.querySelectorAll('[data-k]').forEach(b => {
      b.addEventListener('pointerdown', e => { b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); const r = b.getBoundingClientRect(); b.style.setProperty('--rx', (e.clientX - r.left) + 'px'); b.style.setProperty('--ry', (e.clientY - r.top) + 'px'); });
      b.addEventListener('click', () => press(b.dataset.k));
    });
    const onKey = e => {
      if (!document.body.contains(card)) { document.removeEventListener('keydown', onKey); return; }
      if (/^[0-9]$/.test(e.key)) { press(e.key); flash(e.key); }
      else if (e.key === 'Backspace') { press('del'); flash('del'); }
    };
    const flash = k => { const b = card.querySelector(`[data-k="${k}"]`); if (b) { b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); } };
    document.addEventListener('keydown', onKey);
    paint();
    return { setMsg, reset() { val = ''; paint(); } };
  }
  const padHtml = bioBtn => `<div class="pin-dots"></div><p class="pin-msg"></p>
    <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => `<button class="key" data-k="${n}"><b>${n}</b></button>`).join('')}
      ${bioBtn ? `<button class="key fn bio" data-k="bio" title="${esc(Bio.label())}">${Bio.icon()}</button>` : '<span></span>'}
      <button class="key" data-k="0"><b>0</b></button>
      <button class="key fn" data-k="del" title="${L('Effacer', 'Delete')}">${I.del}</button></div>`;

  function choosePin(title) {
    return new Promise(resolve => {
      let first = null;
      const paint = () => {
        const card = show(`${logo(true)}<h1 class="gate-title">${first ? L('Confirme ton code', 'Confirm your code') : esc(title)}</h1>
          <p class="gate-sub">${first ? L('Tape le même code une 2e fois.', 'Enter the same code again.') : L(`${PIN_LEN} chiffres`, `${PIN_LEN} digits`)}</p>
          ${padHtml(false)}
          <div class="gate-actions one"><button class="btn ghost" data-a="back">${L('Retour', 'Back')}</button></div>`, 'g-pin');
        $('[data-a="back"]', card).onclick = () => { if (first) { first = null; paint(); } else resolve(null); };
        keypad(card, {
          onFull(v) {
            if (!first) { first = v; setTimeout(paint, 160); return true; }
            if (v === first) { resolve(v); return true; }
            first = null; setTimeout(() => { paint(); const c = root().firstElementChild; $('.pin-msg', c).textContent = L('Les codes ne correspondent pas.', 'Codes do not match.'); $('.pin-msg', c).classList.add('bad'); }, 200);
            return L('Les codes ne correspondent pas.', 'Codes do not match.');
          },
        });
      };
      paint();
    });
  }

  async function lockSetupScreen(user, cancellable) {
    const bioOk = await Bio.available();
    for (;;) {
      const choice = await new Promise(resolve => {
        const card = show(`${logo(true)}
          <h1 class="gate-title">${L('Verrouillage', 'App lock')}</h1>
          <p class="gate-sub">${L('Protège l’accès à FortDex sur cet appareil.', 'Protect access to FortDex on this device.')}</p>
          <div class="lock-pick">
            <button class="lock-opt" data-c="pin">${I.pin}<b>${L('Code PIN', 'PIN code')}</b><small>${L(`${PIN_LEN} chiffres`, `${PIN_LEN} digits`)}</small></button>
            ${bioOk ? `<button class="lock-opt" data-c="bio">${Bio.icon()}<b>${esc(Bio.label())}</b><small>${L('+ code de secours', '+ backup code')}</small></button>` : ''}
            <button class="lock-opt ghost" data-c="none">${I.later}<b>${cancellable ? L('Aucun', 'None') : L('Plus tard', 'Later')}</b><small>${L('Sans verrouillage', 'No lock')}</small></button>
          </div>
          ${cancellable ? `<div class="gate-actions one"><button class="btn ghost" data-c="cancel">${L('Annuler', 'Cancel')}</button></div>` : ''}`, 'g-lockset');
        card.onclick = e => { const b = e.target.closest('[data-c]'); if (b) resolve(b.dataset.c); };
      });
      if (choice === 'cancel') return null;
      if (choice === 'none') { ls.set(LOCK_KEY, { uid: user.uid, method: 'none' }); return 'none'; }
      const pin = await choosePin(choice === 'bio' ? L('Code de secours', 'Backup code') : L('Choisis ton code', 'Choose your code'));
      if (!pin) continue;
      const rec = Object.assign({ uid: user.uid, method: 'pin' }, await makePinRecord(pin));
      if (choice === 'bio') {
        show(`${logo(true)}<h1 class="gate-title">${esc(Bio.label())}</h1><div class="bio-big">${Bio.icon()}</div><p class="gate-sub">${L('Confirme avec ton appareil.', 'Confirm with your device.')}</p>`, 'g-bio');
        let extra = null;
        try { extra = await Bio.enroll(user); } catch (e) { extra = null; }
        if (extra) { Object.assign(rec, extra, { method: 'bio' }); } else C.toast(L(`${Bio.label()} indisponible : code PIN activé.`, `${Bio.label()} unavailable: PIN enabled.`), 'err');
      }
      ls.set(LOCK_KEY, rec);
      C.toast(rec.method === 'bio' ? L(`${Bio.label()} activé.`, `${Bio.label()} enabled.`) : L('Code PIN activé.', 'PIN code enabled.'), 'ok');
      return rec.method;
    }
  }

  function lockScreen(user, profile) {
    return new Promise(resolve => {
      const lock = getLock(user.uid);
      if (!lock || lock.method === 'none' || !lock.hash) { resolve(true); return; }
      const name = (profile && (profile.pseudo || profile.firstName)) || (user.displayName || '').split(' ')[0] || '';
      const initials = ((profile && profile.firstName ? profile.firstName[0] : '') + (profile && profile.lastName ? profile.lastName[0] : '')).toUpperCase() || (name[0] || 'F').toUpperCase();
      const bio = lock.method === 'bio';
      const card = show(`<div class="lock-avatar">${esc(initials)}</div>
        <h1 class="gate-title">${L('Bonjour', 'Hello')} ${esc(name)}</h1>
        <p class="gate-sub">${L('Tape ton code', 'Enter your code')}</p>
        ${padHtml(bio)}
        <button class="link-btn" data-a="forgot">${L('Code oublié ?', 'Forgot your code?')}</button>`, 'g-lock');
      let fails = ls.get('fortdex.lockFails', 0), until = ls.get('fortdex.lockUntil', 0);
      const pad = keypad(card, {
        async onFull(v) {
          if (Date.now() < until) return L(`Réessaie dans ${Math.ceil((until - Date.now()) / 1000)} s`, `Try again in ${Math.ceil((until - Date.now()) / 1000)}s`);
          const h = await hashPin(v, lock.salt, lock.iter || 120000);
          if (h === lock.hash) { ls.set('fortdex.lockFails', 0); card.classList.add('unlocked'); setTimeout(() => resolve(true), 260); return true; }
          fails++; ls.set('fortdex.lockFails', fails);
          if (fails % 5 === 0) { until = Date.now() + 30000; ls.set('fortdex.lockUntil', until); return L('Trop d’essais : patiente 30 s.', 'Too many attempts: wait 30s.'); }
          return L('Code incorrect', 'Wrong code');
        },
        async onBio() {
          if (await Bio.verify(lock)) { ls.set('fortdex.lockFails', 0); card.classList.add('unlocked'); setTimeout(() => resolve(true), 260); }
        },
      });
      void pad;
      $('[data-a="forgot"]', card).onclick = () => {
        const box = document.createElement('div');
        box.className = 'forgot-box';
        box.innerHTML = `<p>${L('Pour réinitialiser ton code, reconnecte-toi avec Google. Ta collection est conservée sur ton compte.', 'To reset your code, sign in again with Google. Your collection stays on your account.')}</p>
          <div class="gate-actions"><button class="btn ghost" data-f="no">${L('Annuler', 'Cancel')}</button><button class="btn primary" data-f="yes">${L('Se reconnecter', 'Sign in again')}</button></div>`;
        card.appendChild(box);
        box.onclick = async e => {
          const b = e.target.closest('[data-f]'); if (!b) return;
          if (b.dataset.f === 'no') { box.remove(); return; }
          ls.del(LOCK_KEY); ls.set('fortdex.lockFails', 0);
          await Cloud.signOut();
          location.reload();
        };
      };
      if (bio) setTimeout(async () => { if (document.body.contains(card) && await Bio.verify(lock)) { card.classList.add('unlocked'); setTimeout(() => resolve(true), 260); } }, 350);
    });
  }

  function needConnection() {
    return new Promise(resolve => {
      const card = show(`${logo()}<h1 class="gate-title">${L('Hors ligne', 'Offline')}</h1><p class="gate-sub">${L('Connecte-toi à Internet pour terminer la configuration.', 'Connect to the Internet to finish setting up.')}</p><div class="gate-actions one"><button class="btn primary" data-a="retry">${L('Réessayer', 'Retry')}</button></div>`, 'g-off');
      $('[data-a="retry"]', card).onclick = () => resolve();
    });
  }

  /* ───────────── Enchaînement ───────────── */
  async function run(ctx) {
    C = ctx;
    if (!C.PREFS.langChosen) await langScreen();
    let user = await Cloud.whenReady();
    if (!user) user = await loginScreen();
    let profile = null;
    for (;;) {
      try { profile = await Cloud.loadProfile(); break; } catch (e) { await needConnection(); }
    }
    while (!Cloud.isComplete(profile)) {
      const p = await profileScreen(profile, user, false);
      if (p) profile = p;
    }
    if (!getLock(user.uid)) await lockSetupScreen(user, false);
    else await lockScreen(user, profile);
    hide();
    return { user, profile };
  }

  window.Gate = {
    run,
    langScreen: async ctx => { C = ctx || C; await langScreen(); hide(); },
    async editProfile() { const p = await profileScreen(Cloud.profile, Cloud.user, true); hide(); return p; },
    async setupLock() { const r = await lockSetupScreen(Cloud.user, true); hide(); return r; },
    async lockNow() { if (!Cloud.user) return; const l = getLock(Cloud.user.uid); if (!l || l.method === 'none') return; if (!root().hidden) return; await lockScreen(Cloud.user, Cloud.profile); hide(); },
    lockMethod() { const l = Cloud.user && getLock(Cloud.user.uid); return l ? l.method : null; },
    bioLabel: () => Bio.label(),
    bioAvailable: () => Bio.available(),
    clearLock() { ls.del(LOCK_KEY); },
    get open() { return !root().hidden; },
  };
})();
