/* FortDex — thèmes animés (canvas unique, léger) et animation de lancement. */
(function () {
  'use strict';

  const THEMES = [
    { id: 'nuit', fr: 'Nuit', en: 'Night', sw: ['#0c1424', '#3d8bff'] },
    { id: 'noel', fr: 'Noël', en: 'Christmas', sw: ['#3a0d14', '#e8384f'] },
    { id: 'galaxie', fr: 'Galaxie', en: 'Galaxy', sw: ['#160b2e', '#a46bff'] },
    { id: 'aurore', fr: 'Aurore boréale', en: 'Northern lights', sw: ['#04161c', '#2ff0b0'] },
    { id: 'neon', fr: 'Néon', en: 'Neon', sw: ['#14041f', '#ff3fd2'] },
    { id: 'sunset', fr: 'Coucher de soleil', en: 'Sunset', sw: ['#2a0c12', '#ff8a3d'] },
    { id: 'glace', fr: 'Glace', en: 'Ice', sw: ['#071a26', '#7fe3ff'] },
    /* Fonds à débloquer avec les récompenses (lock = id de l'objet dans Rewards) */
    { id: 'abysses', fr: 'Abysses', en: 'Abyss', sw: ['#021219', '#19d3c5'], lock: true },
    { id: 'matrice', fr: 'Matrice', en: 'Matrix', sw: ['#020d06', '#36f07a'], lock: true },
    { id: 'royal', fr: 'Royal', en: 'Royal', sw: ['#140d02', '#ffcf4a'], lock: true },
    { id: 'prisme', fr: 'Prisme', en: 'Prism', sw: ['#0d0a1c', '#ff6bd5'], lock: true },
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
    abysses: () => {
      let bubbles, motes;
      return {
        init() {
          bubbles = Array.from({ length: density(2.5, 16, 50) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(1.5, 6), vy: rnd(14, 38), p: rnd(0, TAU), a: rnd(.15, .45) }));
          motes = starsLayer(density(4, 30, 90), .5);
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (let i = 0; i < 4; i++) { /* rayons de lumière depuis la surface */
            const x = W * (.15 + i * .25) + Math.sin(t * .2 + i) * 60, w = 90 + 40 * Math.sin(t * .3 + i * 2);
            const g = ctx.createLinearGradient(0, 0, 0, H * .9);
            g.addColorStop(0, 'rgba(90,240,220,.10)'); g.addColorStop(1, 'rgba(90,240,220,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * .3, 0); ctx.lineTo(x + w * .3, 0); ctx.lineTo(x + w * 1.6, H * .9); ctx.lineTo(x - w * .6, H * .9); ctx.closePath(); ctx.fill();
          }
          drawStars(motes, t, '#8ff5ea');
          ctx.strokeStyle = '#aef8f0'; ctx.lineWidth = 1;
          for (const b of bubbles) {
            b.y -= b.vy * dt; if (b.y < -10) { b.y = H + 10; b.x = Math.random() * W; }
            ctx.globalAlpha = b.a; ctx.beginPath(); ctx.arc(b.x + Math.sin(b.p + t * 1.3) * 8, b.y, b.r, 0, TAU); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    matrice: () => {
      let cols, fs;
      const glyphs = 'アイウエオカキクケコサシスセソ0123456789FORTDEX';
      return {
        init() {
          fs = Math.max(12, Math.round(Math.min(W, H) / 55));
          cols = Array.from({ length: Math.ceil(W / (fs * 1.6)) }, (_, i) => ({ x: i * fs * 1.6, y: Math.random() * H, v: rnd(30, 90), len: Math.round(rnd(6, 18)), seed: Math.random() * 1000 }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.font = `${fs}px monospace`; ctx.textAlign = 'center';
          for (const c of cols) {
            c.y += c.v * dt; if (c.y - c.len * fs > H) { c.y = -rnd(0, H * .5); c.v = rnd(30, 90); }
            for (let k = 0; k < c.len; k++) {
              const y = c.y - k * fs; if (y < -fs || y > H + fs) continue;
              const g = glyphs[Math.floor(c.seed + k * 7 + t * (k === 0 ? 9 : 2)) % glyphs.length];
              ctx.globalAlpha = k === 0 ? .55 : .28 * (1 - k / c.len);
              ctx.fillStyle = k === 0 ? '#d8ffe4' : '#36f07a';
              ctx.fillText(g, c.x, y);
            }
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    royal: () => {
      let dust, stars;
      return {
        init() {
          stars = starsLayer(density(3, 24, 70), .7);
          dust = Array.from({ length: density(5, 36, 110) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(.6, 2.2), vy: rnd(6, 22), vx: rnd(-8, 8), p: rnd(0, TAU), a: rnd(.3, .9) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const g = ctx.createRadialGradient(W * .5, -H * .1, 0, W * .5, -H * .1, Math.max(W, H) * .8);
          g.addColorStop(0, 'rgba(255,207,74,.16)'); g.addColorStop(1, 'rgba(255,207,74,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          drawStars(stars, t, '#fff3c4');
          for (const d of dust) {
            d.y += d.vy * dt; d.x += d.vx * dt;
            if (d.y > H + 6) { d.y = -6; d.x = Math.random() * W; }
            const s = .5 + .5 * Math.sin(d.p + t * 3);
            ctx.globalAlpha = d.a * s; ctx.fillStyle = s > .9 ? '#fffbe6' : '#ffcf4a';
            ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    prisme: () => {
      let shards, stars;
      return {
        init() {
          stars = starsLayer(density(4, 30, 90), .8);
          shards = Array.from({ length: density(1.6, 10, 28) }, () => ({ x: Math.random() * W, y: Math.random() * H, s: rnd(10, 34), rot: rnd(0, TAU), vr: rnd(-.25, .25), vy: rnd(-12, -4), h: rnd(0, 360) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (let i = 0; i < 3; i++) {
            const x = W * (.2 + .3 * i) + Math.sin(t * .15 + i) * W * .1, y = H * (.3 + .2 * Math.cos(t * .12 + i * 2));
            const g = ctx.createRadialGradient(x, y, 0, x, y, Math.min(W, H) * .55);
            g.addColorStop(0, `hsla(${(t * 20 + i * 120) % 360},90%,65%,.10)`); g.addColorStop(1, 'hsla(0,0%,0%,0)');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          }
          drawStars(stars, t, '#fff');
          for (const s of shards) {
            s.y += s.vy * dt; s.rot += s.vr * dt; if (s.y < -s.s) { s.y = H + s.s; s.x = Math.random() * W; }
            ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
            ctx.globalAlpha = .18; ctx.fillStyle = `hsl(${(s.h + t * 30) % 360},90%,70%)`;
            ctx.beginPath(); ctx.moveTo(0, -s.s); ctx.lineTo(s.s * .5, 0); ctx.lineTo(0, s.s * .7); ctx.lineTo(-s.s * .45, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
  };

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

  window.FX = { THEMES, apply, splash, isDecember, get theme() { return theme; } };
})();
