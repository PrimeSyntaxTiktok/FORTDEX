/* FortDex — thèmes animés (canvas unique, léger) et animation de lancement. */
(function () {
  'use strict';

  /* [nom FR, nom EN, fond, accent, second, effets par-dessus l'image] */
  const BR = [
    ['Île sous la tempête', 'Stormy island', '#04121a', '#2fd3c8', '#b07bff', 'mist flash'],
    ['Pluie de ravitaillement', 'Supply rain', '#041416', '#ff9a3d', '#4dc3ff', 'drift mist'],
    ['Forêt au butin', 'Loot forest', '#040c08', '#ffc23d', '#5cff8a', 'fireflies'],
    ['Grotte aux trésors', 'Treasure cave', '#08090a', '#ffc23d', '#4de0ff', 'sparkle drift'],
    ['Saut au crépuscule', 'Sunset dive', '#120814', '#ff8a3d', '#c77bff', 'mist drift'],
    ['Chantier', 'Building site', '#0a0a10', '#4d8cff', '#ffb347', 'dust'],
    ['Ciel fracturé', 'Fractured sky', '#040818', '#3d8bff', '#b07bff', 'stars flash'],
    ['Ville sous l’orage', 'Storm city', '#0a0614', '#b05bff', '#ff5a9a', 'rain flash'],
    ['Tornade du désert', 'Desert twister', '#140804', '#ff8a3d', '#ffd08a', 'dust'],
    ['Base des glaces', 'Ice base', '#040a14', '#4dc3ff', '#dbe8ff', 'snow'],
    ['Marais lumineux', 'Glowing swamp', '#030c0a', '#5cffb0', '#b6ff5c', 'fireflies mist'],
    ['Île volcanique', 'Volcanic island', '#120504', '#ff5a1f', '#ffc23d', 'embers'],
    ['Plage des planeurs', 'Glider beach', '#140a0a', '#ff9a4d', '#2fd3c8', 'drift'],
    ['Laboratoire', 'Laboratory', '#08061a', '#b07bff', '#3de0ff', 'bubbles'],
    ['Après la bataille', 'Aftermath', '#0c0610', '#c77bff', '#ff6a3d', 'embers mist'],
    ['Décollage nocturne', 'Night launch', '#040616', '#4d8cff', '#ff9a4d', 'stars'],
    ['Vallée des ruines', 'Ruins valley', '#04100a', '#5cd67a', '#ffd08a', 'drift mist'],
    ['Port au crépuscule', 'Dusk harbor', '#0c0816', '#ff7a3d', '#9a6bff', 'rain'],
    ['Podium', 'Podium', '#0a0804', '#ffc23d', '#fff0b8', 'confetti sparkle'],
    ['Dernière zone', 'Final zone', '#070616', '#2fe6d8', '#7a6bff', 'zone stars'],
  ];

  const THEMES = [
    { id: 'nuit', fr: 'Nuit', en: 'Night', sw: ['#0c1424', '#3d8bff'] },
    { id: 'noel', fr: 'Noël', en: 'Christmas', sw: ['#3a0d14', '#e8384f'] },
    { id: 'galaxie', fr: 'Galaxie', en: 'Galaxy', sw: ['#160b2e', '#a46bff'] },
    { id: 'aurore', fr: 'Aurore boréale', en: 'Northern lights', sw: ['#04161c', '#2ff0b0'] },
    { id: 'neon', fr: 'Néon', en: 'Neon', sw: ['#14041f', '#ff3fd2'] },
    { id: 'sunset', fr: 'Coucher de soleil', en: 'Sunset', sw: ['#2a0c12', '#ff8a3d'] },
    { id: 'glace', fr: 'Glace', en: 'Ice', sw: ['#071a26', '#7fe3ff'] },
    /* Fonds « Battle royale réaliste » : images (img/shop/fond-NN-*.webp) + effet de la scène */
    ...BR.map(([fr, en, bg, a, b], i) => ({ id: 'br' + String(i + 1).padStart(2, '0'), fr, en, sw: [bg, a], pal: [bg, a, b], lock: true, set: 'br' })),
  ];
  const isDecember = () => new Date().getMonth() === 11;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  let canvas = null, ctx = null, W = 0, H = 0, DPR = 1;
  let theme = 'nuit', motion = true, effect = null, raf = 0, last = 0, running = false;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.id = 'fxCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    ctx = canvas.getContext('2d');
    window.addEventListener('resize', debounce(resize, 150));
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  }
  function debounce(fn, ms) { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function resize() {
    if (!canvas) return;
    const mobile = Math.min(innerWidth, innerHeight) < 600;
    DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (effect) { effect.init(W, H); drawOnce(); }
  }
  const density = (per100k, min, max) => Math.max(min, Math.min(max, Math.round((W * H) / 100000 * per100k)));

  /* ───────────── Effets ───────────── */
  function starsLayer(n, tw) {
    const s = [];
    for (let i = 0; i < n; i++) s.push({ x: Math.random(), y: Math.random(), r: rnd(.4, 1.5), p: rnd(0, TAU), v: rnd(.4, 1.6) * tw, a: rnd(.25, .9) });
    return s;
  }
  function drawStars(stars, t, color) {
    ctx.fillStyle = color || '#fff';
    for (const s of stars) {
      ctx.globalAlpha = s.a * (.55 + .45 * Math.sin(s.p + t * s.v));
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function snowFlakes(n) {
    const f = [];
    for (let i = 0; i < n; i++) { const z = Math.random(); f.push({ x: Math.random() * W, y: Math.random() * H, z, r: .8 + z * 2.8, vy: 18 + z * 55, sw: rnd(10, 40), p: rnd(0, TAU), ps: rnd(.4, 1.2) }); }
    return f;
  }
  function stepSnow(f, dt, t) {
    ctx.fillStyle = '#fff';
    for (const s of f) {
      s.y += s.vy * dt;
      if (s.y - s.r > H) { s.y = -6; s.x = Math.random() * W; }
      const x = s.x + Math.sin(s.p + t * s.ps) * s.sw;
      ctx.globalAlpha = .35 + s.z * .55;
      ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const EFFECTS = {
    nuit: () => {
      let stars;
      return {
        init() { stars = starsLayer(density(5, 40, 110), .6); },
        frame(t) { ctx.clearRect(0, 0, W, H); drawStars(stars, t, '#cfe0ff'); },
      };
    },
    noel: () => {
      let flakes, bokeh, stars;
      return {
        init() {
          flakes = snowFlakes(density(9, 60, 170));
          stars = starsLayer(density(2, 20, 50), .8);
          bokeh = Array.from({ length: 7 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(40, 110), c: Math.random() < .5 ? '232,56,79' : Math.random() < .5 ? '255,207,74' : '61,220,140', p: rnd(0, TAU) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (const b of bokeh) {
            const g = ctx.createRadialGradient(b.x * W, b.y * H, 0, b.x * W, b.y * H, b.r);
            const a = .06 + .04 * Math.sin(b.p + t * .5);
            g.addColorStop(0, `rgba(${b.c},${a})`); g.addColorStop(1, `rgba(${b.c},0)`);
            ctx.fillStyle = g; ctx.fillRect(b.x * W - b.r, b.y * H - b.r, b.r * 2, b.r * 2);
          }
          drawStars(stars, t, '#fff6d8');
          stepSnow(flakes, dt, t);
        },
      };
    },
    galaxie: () => {
      let stars, neb, shoot = null, nextShoot = 2;
      return {
        init() {
          stars = starsLayer(density(10, 80, 220), 1);
          neb = document.createElement('canvas'); neb.width = Math.max(1, W / 2 | 0); neb.height = Math.max(1, H / 2 | 0);
          const c = neb.getContext('2d');
          [[.2, .3, '164,107,255'], [.8, .2, '61,139,255'], [.65, .8, '255,63,210'], [.3, .85, '92,200,255']].forEach(([x, y, col]) => {
            const r = Math.max(neb.width, neb.height) * .55;
            const g = c.createRadialGradient(x * neb.width, y * neb.height, 0, x * neb.width, y * neb.height, r);
            g.addColorStop(0, `rgba(${col},.22)`); g.addColorStop(1, `rgba(${col},0)`);
            c.fillStyle = g; c.fillRect(0, 0, neb.width, neb.height);
          });
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.globalAlpha = .85 + .15 * Math.sin(t * .2);
          ctx.drawImage(neb, 0, 0, W, H);
          ctx.globalAlpha = 1;
          drawStars(stars, t, '#fff');
          if (!motion) return;
          nextShoot -= dt;
          if (!shoot && nextShoot <= 0) { shoot = { x: rnd(.1, .9) * W, y: rnd(0, .4) * H, vx: rnd(-1, 1) > 0 ? 900 : -900, vy: 380, life: 0 }; nextShoot = rnd(3, 7); }
          if (shoot) {
            shoot.life += dt; shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt;
            const tail = 120;
            const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - Math.sign(shoot.vx) * tail, shoot.y - tail * .42);
            g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - Math.sign(shoot.vx) * tail, shoot.y - tail * .42); ctx.stroke();
            if (shoot.life > 1.2) shoot = null;
          }
        },
      };
    },
    aurore: () => {
      let stars;
      const bands = [['47,240,176', .0, 1], ['92,200,255', 1.7, .8], ['164,107,255', 3.1, .6]];
      return {
        init() { stars = starsLayer(density(5, 40, 120), .7); },
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          drawStars(stars, t, '#e6fff7');
          ctx.globalCompositeOperation = 'lighter';
          for (const [col, ph, amp] of bands) {
            const base = H * (.18 + ph * .05);
            const g = ctx.createLinearGradient(0, base - 140, 0, base + 160);
            g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.45, `rgba(${col},${.16 * amp})`); g.addColorStop(1, `rgba(${col},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, base + 160);
            for (let x = 0; x <= W + 20; x += 24) {
              const y = base + Math.sin(x * .004 + t * .35 + ph) * 46 * amp + Math.sin(x * .011 - t * .5 + ph * 2) * 18;
              ctx.lineTo(x, y - 120);
            }
            ctx.lineTo(W + 20, base + 160);
            ctx.closePath(); ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    neon: () => {
      let stars;
      return {
        init() { stars = starsLayer(density(3, 25, 70), .9); },
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          drawStars(stars, t, '#ffd6f6');
          const hz = H * .68;
          const sun = ctx.createRadialGradient(W / 2, hz, 0, W / 2, hz, Math.min(W, H) * .42);
          sun.addColorStop(0, 'rgba(255,63,210,.32)'); sun.addColorStop(.5, 'rgba(255,63,210,.08)'); sun.addColorStop(1, 'rgba(255,63,210,0)');
          ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(0,229,255,.28)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
          const off = (t * .35) % 1;
          for (let i = 0; i < 14; i++) {
            const k = (i + off) / 14;
            const y = hz + (H - hz) * k * k;
            ctx.globalAlpha = .12 + .5 * k;
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
          }
          ctx.globalAlpha = .35;
          for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 26, hz); ctx.lineTo(W / 2 + i * W * .16, H); ctx.stroke(); }
          ctx.globalAlpha = 1;
        },
      };
    },
    sunset: () => {
      let embers;
      return {
        init() { embers = Array.from({ length: density(4, 30, 90) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(.8, 2.6), vy: rnd(12, 40), p: rnd(0, TAU), a: rnd(.3, .9) })); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const sx = W * .78, sy = H * .16, R = Math.min(W, H) * .5;
          const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
          g.addColorStop(0, 'rgba(255,170,80,.30)'); g.addColorStop(.35, 'rgba(255,90,110,.12)'); g.addColorStop(1, 'rgba(255,90,110,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          for (const e of embers) {
            e.y -= e.vy * dt; if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; }
            ctx.globalAlpha = e.a * (.6 + .4 * Math.sin(e.p + t * 2));
            ctx.fillStyle = '#ffb35c';
            ctx.beginPath(); ctx.arc(e.x + Math.sin(e.p + t * .8) * 12, e.y, e.r, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    glace: () => {
      let crystals, stars;
      const drawCrystal = (x, y, r, rot, a) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); ctx.moveTo(Math.cos(ang) * r * .55, Math.sin(ang) * r * .55); ctx.lineTo(Math.cos(ang + .5) * r * .8, Math.sin(ang + .5) * r * .8); }
        ctx.stroke(); ctx.restore();
      };
      return {
        init() {
          stars = starsLayer(density(4, 30, 90), .8);
          crystals = Array.from({ length: density(2.2, 14, 40) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(4, 12), rot: rnd(0, TAU), vr: rnd(-.3, .3), vy: rnd(6, 20), a: rnd(.15, .45) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          drawStars(stars, t, '#dff7ff');
          ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 1.1;
          for (const c of crystals) {
            c.y += c.vy * dt; c.rot += c.vr * dt;
            if (c.y - c.r > H) { c.y = -c.r; c.x = Math.random() * W; }
            drawCrystal(c.x, c.y, c.r, c.rot, c.a);
          }
          ctx.globalAlpha = 1;
        },
      };
    },
  };

  /* Halo réutilisable (un canvas par couleur et taille). */
  const GLOWS = new Map();
  function glow(c, r) {
    r = Math.max(2, Math.round(r));
    const k = c + '|' + r;
    let g = GLOWS.get(k);
    if (!g) {
      if (GLOWS.size > 400) GLOWS.clear();
      g = document.createElement('canvas'); g.width = g.height = r * 2;
      const x = g.getContext('2d'), gr = x.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, `rgba(${c},.55)`); gr.addColorStop(.35, `rgba(${c},.2)`); gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2);
      GLOWS.set(k, g);
    }
    return g;
  }

  /* Palette de l'interface tirée des couleurs d'un fond (pal : [fond, accent, second]). */
  const PAL_KEYS = ['--bg', '--surface', '--surface2', '--surface3', '--solid', '--accent', '--accent-soft', '--cyan', '--grad', '--glow', '--glow2', '--side', '--side-m'];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgb = (c, a) => a == null ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a})`;
  function palette([bg, a, b]) {
    const B = hex(bg), A = hex(a), S = hex(b), Wt = [255, 255, 255];
    return {
      '--bg': bg, '--surface': rgb(mix(B, A, .1), .86), '--surface2': rgb(mix(B, A, .15), .92), '--surface3': rgb(mix(B, A, .3)),
      '--solid': rgb(mix(B, A, .07)), '--accent': rgb(mix(A, B, .12)), '--accent-soft': rgb(A, .15), '--cyan': rgb(mix(S, Wt, .15)),
      '--grad': `linear-gradient(110deg, ${rgb(mix(A, Wt, .55))} 0%, ${a} 50%, ${b} 100%)`, '--glow': rgb(A, .13), '--glow2': rgb(S, .07),
      '--side': rgb(B, .55), '--side-m': rgb(B, .94),
    };
  }

  /* Fonds photo : l'image respire (zoom et dérive lents), un voile garde l'interface lisible,
     puis l'effet de la scène (braises, pluie, lucioles…) par-dessus. Petites tailles = miniature. */
  const IMGS = new Map();
  function pic(src) {
    let i = IMGS.get(src);
    if (!i) { i = new Image(); i.decoding = 'async'; i.src = src; IMGS.set(src, i); }
    return i;
  }
  function photo(n, [, , bg, a, b, kinds]) {
    const K = kinds.split(' '), has = k => K.includes(k);
    const B = hex(bg), A = hex(a).join(','), S = hex(b).join(','), seed = rnd(0, 100);
    let im = null, big = true, shade = null, ps = [], stars = [], mist = [], flash = 0, nextFlash = 0;
    const add = (k, o) => ps.push(Object.assign({ k, x: Math.random(), y: Math.random(), p: rnd(0, TAU) }, o));
    return {
      init() {
        big = Math.max(W, H) > 700;
        im = pic(`img/shop/fond-${n}-${big ? (W >= H ? 'pc' : 'tel') : 'mini'}.webp`);
        if (!im.complete) { const c0 = ctx; im.addEventListener('load', () => { if (!motion && canvas && c0 === ctx) drawOnce(); }, { once: true }); }
        shade = ctx.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .15, W / 2, H / 2, Math.hypot(W, H) * .62);
        shade.addColorStop(0, rgb(B, big ? .34 : .05)); shade.addColorStop(1, rgb(B, big ? .8 : .4));
        ps = []; const m = big ? 1 : .3, N = (d, lo, hi) => Math.max(3, Math.round(density(d, lo, hi) * m));
        if (has('embers')) for (let i = N(2.4, 24, 80); i--;) add('em', { r: rnd(.8, 2.4), v: rnd(25, 75), sw: rnd(8, 30) });
        if (has('fireflies')) for (let i = N(1.4, 16, 46); i--;) add('ff', { r: rnd(1, 2.2), v: rnd(.3, .9) });
        if (has('rain')) for (let i = N(9, 70, 300); i--;) add('rn', { l: rnd(12, 26), v: rnd(650, 950) });
        if (has('snow')) for (let i = N(4, 40, 160); i--;) add('sn', { r: rnd(.7, 2.6), v: rnd(18, 60), sw: rnd(8, 30) });
        if (has('dust')) for (let i = N(4, 40, 150); i--;) add('du', { r: rnd(.5, 1.6), v: rnd(30, 110) });
        if (has('drift')) for (let i = N(1.6, 18, 60); i--;) add('dr', { r: rnd(.8, 2), v: rnd(6, 20) });
        if (has('confetti')) for (let i = N(2, 24, 80); i--;) add('cf', { w: rnd(3, 6), h: rnd(6, 11), v: rnd(40, 95), rs: rnd(-3, 3), c: ['255,200,61', '255,240,184', '255,255,255', A][i % 4] });
        if (has('sparkle')) for (let i = N(1, 10, 34); i--;) add('sp', { r: rnd(5, 12), v: rnd(.4, 1) });
        if (has('bubbles')) for (let i = N(1.6, 16, 56); i--;) add('bu', { r: rnd(2, 6), v: rnd(18, 50), sw: rnd(6, 20) });
        stars = has('stars') ? starsLayer(N(5, 40, 180), 1.2).map(s => (s.y *= .55, s)) : [];
        mist = has('mist') ? [0, 1, 2].map(i => ({ x: rnd(0, 1), y: .35 + i * .22, v: rnd(.006, .014) * (i % 2 ? -1 : 1) })) : [];
      },
      frame(t, dt) {
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        if (im.complete && im.naturalWidth) {
          const iw = im.naturalWidth, ih = im.naturalHeight, z = 1.07 + .04 * Math.sin(t * .06 + seed);
          const s = Math.max(W / iw, H / ih) * z, dw = iw * s, dh = ih * s;
          ctx.drawImage(im, (W - dw) / 2 + Math.sin(t * .045 + seed) * (dw - W) * .4, (H - dh) / 2 + Math.cos(t * .037 + seed) * (dh - H) * .4, dw, dh);
        }
        ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
        if (stars.length) drawStars(stars, t);
        for (const g of mist) {
          g.x += g.v * dt; if (g.x > 1.4) g.x = -.4; if (g.x < -.4) g.x = 1.4;
          const r = Math.max(W, H) * .42; ctx.globalAlpha = .16;
          ctx.drawImage(glow('230,235,255', r), g.x * W - r, g.y * H - r);
        }
        ctx.globalAlpha = 1;
        if (has('rain')) { ctx.strokeStyle = 'rgba(205,215,255,.26)'; ctx.lineWidth = 1; ctx.beginPath(); }
        for (const q of ps) {
          switch (q.k) {
            case 'em': {
              q.y -= q.v * dt / H; if (q.y < -.05) { q.y = 1.05; q.x = Math.random(); }
              const x = q.x * W + Math.sin(t * .9 + q.p) * q.sw, y = q.y * H, f = .5 + .5 * Math.sin(t * 3 + q.p);
              ctx.globalAlpha = .35 + .5 * f * Math.min(1, q.y * 2); ctx.drawImage(glow('255,140,50', q.r * 6), x - q.r * 6, y - q.r * 6);
              ctx.fillStyle = '#ffd08a'; ctx.fillRect(x - q.r / 2, y - q.r / 2, q.r, q.r); break;
            }
            case 'ff': {
              const x = (q.x + Math.sin(t * q.v * .3 + q.p) * .04) * W, y = (q.y + Math.cos(t * q.v * .23 + q.p * 2) * .04) * H;
              ctx.globalAlpha = Math.max(0, Math.sin(t * q.v * 2 + q.p)) * .9; ctx.drawImage(glow(S, q.r * 7), x - q.r * 7, y - q.r * 7); break;
            }
            case 'rn': {
              q.y += q.v * dt / H; if (q.y > 1.05) { q.y = -.05; q.x = Math.random(); }
              const x = q.x * W, y = q.y * H; ctx.moveTo(x, y); ctx.lineTo(x - q.l * .18, y + q.l); break;
            }
            case 'sn': {
              q.y += q.v * dt / H; if (q.y > 1.02) { q.y = -.02; q.x = Math.random(); }
              ctx.globalAlpha = .4 + q.r * .18; ctx.fillStyle = '#fff';
              ctx.beginPath(); ctx.arc(q.x * W + Math.sin(t * .8 + q.p) * q.sw, q.y * H, q.r, 0, TAU); ctx.fill(); break;
            }
            case 'du': {
              q.x += q.v * dt / W; if (q.x > 1.02) { q.x = -.02; q.y = Math.random(); }
              ctx.globalAlpha = .3; ctx.fillStyle = '#ffd6a0'; ctx.fillRect(q.x * W, q.y * H + Math.sin(t + q.p) * 6, q.r * 2, q.r); break;
            }
            case 'dr': {
              q.y -= q.v * dt / H; if (q.y < -.03) { q.y = 1.03; q.x = Math.random(); }
              ctx.globalAlpha = .25 + .35 * (.5 + .5 * Math.sin(t * 1.5 + q.p));
              ctx.drawImage(glow('255,236,200', q.r * 4), q.x * W + Math.sin(t * .4 + q.p) * 14 - q.r * 4, q.y * H - q.r * 4); break;
            }
            case 'cf': {
              q.y += q.v * dt / H; if (q.y > 1.03) { q.y = -.03; q.x = Math.random(); }
              ctx.save(); ctx.translate(q.x * W + Math.sin(t * 1.3 + q.p) * 18, q.y * H); ctx.rotate(t * q.rs + q.p);
              ctx.globalAlpha = .85; ctx.fillStyle = `rgb(${q.c})`; ctx.fillRect(-q.w / 2, -q.h / 2 * Math.abs(Math.cos(t * 3 + q.p)), q.w, q.h * Math.abs(Math.cos(t * 3 + q.p)));
              ctx.restore(); break;
            }
            case 'sp': {
              const f = Math.pow(Math.max(0, Math.sin(t * q.v + q.p)), 8); if (f < .02) { if (f === 0 && Math.sin(t * q.v + q.p) < -.99) { q.x = Math.random(); q.y = rnd(.3, 1); } break; }
              const x = q.x * W, y = q.y * H, r = q.r * f; ctx.globalAlpha = f;
              ctx.drawImage(glow('255,220,140', r * 2.5), x - r * 2.5, y - r * 2.5);
              ctx.fillStyle = '#fff6dc'; ctx.fillRect(x - r, y - .6, r * 2, 1.2); ctx.fillRect(x - .6, y - r, 1.2, r * 2); break;
            }
            case 'bu': {
              q.y -= q.v * dt / H; if (q.y < -.03) { q.y = 1.03; q.x = Math.random(); }
              const x = q.x * W + Math.sin(t * 1.1 + q.p) * q.sw, y = q.y * H; ctx.globalAlpha = .55;
              ctx.strokeStyle = `rgba(${q.p > 3 ? A : S},.8)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, q.r, 0, TAU); ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - q.r * .45, y - q.r * .5, 1.5, 1.5); break;
            }
          }
        }
        if (has('rain')) ctx.stroke();
        ctx.globalAlpha = 1;
        if (has('zone')) {
          const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .34, k = (t * .25) % 1;
          ctx.strokeStyle = `rgba(${A},${.5 + .2 * Math.sin(t * 2)})`; ctx.lineWidth = 2;
          ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = `rgba(${A},${.45 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R * (1.9 - k * .9), 0, TAU); ctx.stroke();
        }
        if (has('flash')) {
          if (!nextFlash || t < nextFlash - 20) nextFlash = t + rnd(1, 4);
          if (t > nextFlash) { flash = 1; nextFlash = t + rnd(3.5, 8); }
          if (flash > .01) {
            const f = flash * (.6 + .4 * Math.sin(t * 40));
            ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${S},${f * .22})`; ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'source-over'; flash *= Math.exp(-dt * 4.5);
          }
        }
      },
    };
  }
  BR.forEach((row, i) => { const n = String(i + 1).padStart(2, '0'); EFFECTS['br' + n] = () => photo(n, row); });

  /* Aperçus animés de la boutique : chaque petit canvas fait tourner son propre fond. */
  const PREVIEWS = new Set();
  let pvRaf = 0, pvLast = 0, pvIO = null;
  function withCanvas(p, fn) {
    const sc = ctx, sw = W, sh = H;
    ctx = p.x; W = p.w; H = p.h;
    try { fn(); } catch (e) { /* aperçu ignoré */ }
    ctx = sc; W = sw; H = sh;
  }
  function pvLoop(now) {
    pvRaf = 0;
    const live = [...PREVIEWS].filter(p => p.c.isConnected);
    PREVIEWS.forEach(p => { if (!p.c.isConnected) PREVIEWS.delete(p); });
    if (!live.length) return;
    const dt = Math.min(.05, (now - pvLast) / 1000 || .016); pvLast = now;
    if (motion && !document.hidden) live.forEach(p => { if (p.vis) withCanvas(p, () => p.e.frame(now / 1000, dt)); });
    pvRaf = requestAnimationFrame(pvLoop);
  }
  function preview(c, id) {
    if (!EFFECTS[id] || c.dataset.fxOn) return;
    c.dataset.fxOn = '1';
    const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(40, r.width || 160), h = Math.max(30, r.height || 84);
    c.width = Math.round(w * d); c.height = Math.round(h * d);
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    const p = { c, x, w, h, e: EFFECTS[id](), vis: true };
    withCanvas(p, () => { p.e.init(w, h); p.e.frame(performance.now() / 1000, 0); });
    if (window.IntersectionObserver) {
      if (!pvIO) pvIO = new IntersectionObserver(es => es.forEach(en => { const q = [...PREVIEWS].find(z => z.c === en.target); if (q) q.vis = en.isIntersecting; }));
      pvIO.observe(c);
    }
    PREVIEWS.add(p);
    if (!pvRaf) { pvLast = performance.now(); pvRaf = requestAnimationFrame(pvLoop); }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    try { effect.frame(now / 1000, dt); } catch (e) { stop(); return; }
    raf = requestAnimationFrame(loop);
  }
  function drawOnce() { if (effect && ctx) { try { effect.frame(performance.now() / 1000, 0); } catch (e) { /* ignoré */ } } }
  function start() {
    if (!effect || !motion || document.hidden || running) { if (!motion) drawOnce(); return; }
    running = true; last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function apply(id, withMotion) {
    if (!THEMES.some(t => t.id === id)) id = 'nuit';
    ensureCanvas();
    const changed = id !== theme || !effect;
    theme = id; motion = withMotion !== false;
    document.body.dataset.theme = id;
    const th = THEMES.find(t => t.id === id), st = document.body.style;
    PAL_KEYS.forEach(k => st.removeProperty(k));
    if (th.pal) Object.entries(palette(th.pal)).forEach(([k, v]) => st.setProperty(k, v));
    document.body.classList.toggle('no-motion', !motion);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#090b10';
    stop();
    if (changed) { effect = EFFECTS[id](); resize(); }
    start();
  }

  /* ───────────── Animation de lancement ───────────── */
  function splash(opts) {
    opts = opts || {};
    const anim = opts.motion !== false;
    const el = document.createElement('div');
    el.className = 'splash' + (anim ? '' : ' still') + (opts.snow ? ' xmas' : '');
    el.innerHTML = `<canvas class="splash-snow"></canvas>
      <div class="splash-core">
        <div class="splash-glow"></div>
        <div class="splash-ring"></div>
        <img class="splash-icon" src="img/brand/icon.webp" alt="">
        <img class="splash-word" src="img/brand/wordmark.webp" alt="FortDex">
        <div class="splash-bar"><i></i></div>
      </div>`;
    document.body.appendChild(el);
    let stopSnow = () => {};
    if (opts.snow && anim) {
      const c = el.querySelector('canvas'), x = c.getContext('2d');
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      let w = innerWidth, h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
      const flakes = Array.from({ length: Math.min(180, Math.round(w * h / 7000)) }, () => { const z = Math.random(); return { x: Math.random() * w, y: Math.random() * h - h, z, r: .8 + z * 3, vy: 40 + z * 90, p: rnd(0, TAU) }; });
      let on = true, l = performance.now();
      const f = now => {
        if (!on) return;
        const dt = Math.min(.05, (now - l) / 1000); l = now;
        x.clearRect(0, 0, w, h); x.fillStyle = '#fff';
        for (const s of flakes) { s.y += s.vy * dt; if (s.y > h + 5) { s.y = -5; s.x = Math.random() * w; } x.globalAlpha = .4 + s.z * .6; x.beginPath(); x.arc(s.x + Math.sin(s.p + now / 900) * 14, s.y, s.r, 0, TAU); x.fill(); }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      stopSnow = () => { on = false; };
    }
    const minTime = new Promise(r => setTimeout(r, anim ? 1700 : 500));
    return {
      minTime,
      hide() {
        el.classList.add('out');
        setTimeout(() => { stopSnow(); el.remove(); }, anim ? 650 : 50);
      },
    };
  }

  window.FX = { THEMES, apply, splash, preview, isDecember, get theme() { return theme; } };
})();
