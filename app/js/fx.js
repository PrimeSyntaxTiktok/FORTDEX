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
    /* Fonds de la boutique (lock : à débloquer ; pal : couleurs de l'interface [fond, accent, second]) */
    ...[
      ['abysses', 'Méduses', 'Jellyfish', '#020c14', '#1fb6ff', '#b07bff'],
      ['matrice', 'Circuit', 'Circuit', '#020a06', '#2ee87a', '#a8ffcb'],
      ['royal', 'Trésor', 'Treasure', '#0e0903', '#f2b632', '#fff0b8'],
      ['prisme', 'Hyperespace', 'Hyperspace', '#05040f', '#7a6bff', '#ff6bd5'],
      ['volcan', 'Volcan', 'Volcano', '#110503', '#ff5a1f', '#ffc23d'],
      ['orage', 'Orage', 'Thunderstorm', '#070a12', '#8fb3ff', '#e6f0ff'],
      ['lucioles', 'Lucioles', 'Fireflies', '#040d08', '#b6ff5c', '#5cffb0'],
      ['synthwave', 'Synthwave', 'Synthwave', '#0d0418', '#ff3fa4', '#3fe6ff'],
      ['sakura', 'Sakura', 'Sakura', '#140810', '#ff8cc6', '#ffd1e8'],
      ['vortex', 'Spirale', 'Spiral', '#04030c', '#5b8cff', '#ffb3f0'],
      ['constellations', 'Constellations', 'Constellations', '#050816', '#7fb4ff', '#dbe8ff'],
      ['bulles', 'Bulles', 'Bubbles', '#061018', '#5ce1ff', '#ff9ce8'],
      ['dunes', 'Dunes', 'Dunes', '#120805', '#ff9a4d', '#ffd08a'],
      ['plasma', 'Plasma', 'Plasma', '#0a0414', '#c84dff', '#4dffd8'],
      ['feux', 'Feu d’artifice', 'Fireworks', '#06050d', '#ff4d6d', '#ffd84d'],
      ['ruche', 'Ruche', 'Hive', '#0d0902', '#ffb020', '#ffe08a'],
      ['ondes', 'Ondes', 'Ripples', '#021214', '#2de0d0', '#9ffff4'],
      ['meteores', 'Pluie de météores', 'Meteor shower', '#04050d', '#6fd2ff', '#ffb36f'],
      ['spectres', 'Spectres', 'Specters', '#0a0612', '#a77bff', '#7bffc9'],
      ['glitch', 'Glitch', 'Glitch', '#08060c', '#ff2e88', '#2ef2ff'],
      ['pixels', 'Pixels', 'Pixels', '#0a0710', '#ff4fd8', '#4fffb0'],
      ['brume', 'Brume', 'Mist', '#07070c', '#9a8cff', '#d6d0ff'],
      ['concert', 'Concert', 'Concert', '#06030c', '#ff3df2', '#3dffec'],
    ].map(([id, fr, en, bg, a, b]) => ({ id, fr, en, sw: [bg, a], pal: [bg, a, b], lock: true })),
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
    /* ───── Fonds de la boutique ───── */
    abysses: () => { // Méduses
      let jelly, bubbles;
      return {
        init() {
          jelly = Array.from({ length: density(.5, 4, 9) }, () => ({ x: Math.random() * W, y: rnd(0, H), s: rnd(16, 40), p: rnd(0, TAU), v: rnd(8, 18), c: Math.random() < .5 ? '110,210,255' : '190,130,255' }));
          bubbles = Array.from({ length: density(3, 14, 60) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(1, 3.2), v: rnd(14, 40), p: rnd(0, TAU) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 4; i++) {
            const x = W * (.1 + .27 * i) + Math.sin(t * .2 + i) * W * .04;
            const g = ctx.createLinearGradient(x, 0, x + W * .08, H * .85);
            g.addColorStop(0, 'rgba(110,210,255,.08)'); g.addColorStop(1, 'rgba(110,210,255,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - W * .03, 0); ctx.lineTo(x + W * .03, 0); ctx.lineTo(x + W * .16, H); ctx.lineTo(x + W * .02, H); ctx.closePath(); ctx.fill();
          }
          for (const j of jelly) {
            const pulse = .5 + .5 * Math.sin(t * 1.7 + j.p);
            j.y -= j.v * (.3 + pulse) * dt; j.x += Math.sin(t * .4 + j.p) * 8 * dt;
            if (j.y < -j.s * 4) { j.y = H + j.s * 2; j.x = Math.random() * W; }
            const w = j.s * (1 + .18 * pulse), h = j.s * (.8 - .2 * pulse);
            const gl = glow(j.c, j.s * 2.4); ctx.drawImage(gl, j.x - j.s * 2.4, j.y - j.s * 2.4);
            ctx.fillStyle = `rgba(${j.c},.28)`; ctx.strokeStyle = `rgba(${j.c},.75)`; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(j.x, j.y, w, h, 0, Math.PI, 0); ctx.quadraticCurveTo(j.x, j.y + h * .35, j.x - w, j.y); ctx.fill(); ctx.stroke();
            ctx.globalAlpha = .45; ctx.lineWidth = 1;
            for (let k = 0; k < 5; k++) {
              const x0 = j.x - w * .7 + k * w * .35;
              ctx.beginPath(); ctx.moveTo(x0, j.y);
              for (let s = 1; s <= 9; s++) ctx.lineTo(x0 + Math.sin(t * 2.2 + j.p + k + s * .7) * 3.5 * (s / 4), j.y + s * j.s * .24);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = 'rgba(180,240,255,.55)'; ctx.lineWidth = 1;
          for (const b of bubbles) {
            b.y -= b.v * dt; if (b.y < -5) { b.y = H + 5; b.x = Math.random() * W; }
            ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 2 + b.p) * 3, b.y, b.r, 0, TAU); ctx.stroke();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    matrice: () => { // Circuit
      let traces, layer;
      const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      function along(p, f) {
        if (f < 0 || f > 1) return null;
        let d = f * p.len;
        for (let i = 1; i < p.pts.length; i++) {
          const [x0, y0] = p.pts[i - 1], [x1, y1] = p.pts[i], l = Math.abs(x1 - x0) + Math.abs(y1 - y0);
          if (d <= l) { const k = l ? d / l : 0; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; }
          d -= l;
        }
        return p.pts[p.pts.length - 1];
      }
      return {
        init() {
          const g = Math.max(14, Math.round(Math.min(W, H) / 22));
          traces = [];
          for (let i = 0, n = density(1.3, 8, 30); i < n; i++) {
            let x = Math.round(Math.random() * W / g) * g, y = Math.round(Math.random() * H / g) * g, dir = Math.random() * 4 | 0;
            const pts = [[x, y]];
            for (let s = 0; s < 6; s++) { const len = (2 + (Math.random() * 6 | 0)) * g; x += DIRS[dir][0] * len; y += DIRS[dir][1] * len; pts.push([x, y]); dir = (dir + (Math.random() < .5 ? 1 : 3)) % 4; }
            let len = 0; for (let k = 1; k < pts.length; k++) len += Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]);
            traces.push({ pts, len, d: Math.random(), v: rnd(.07, .18) * (600 / Math.max(300, len)) });
          }
          layer = document.createElement('canvas'); layer.width = Math.max(1, W | 0); layer.height = Math.max(1, H | 0);
          const c = layer.getContext('2d');
          c.strokeStyle = 'rgba(46,232,122,.11)'; c.lineWidth = 2; c.fillStyle = 'rgba(46,232,122,.2)';
          for (const p of traces) {
            c.beginPath(); p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
            for (const [x, y] of [p.pts[0], p.pts[p.pts.length - 1]]) { c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); }
          }
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.drawImage(layer, 0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter';
          const head = glow('80,255,150', 10);
          for (const p of traces) {
            p.d += p.v * dt; if (p.d > 1.3) p.d = -.15;
            ctx.lineWidth = 2;
            for (let k = 0; k < 10; k++) {
              const a = along(p, p.d - k * .012), b = along(p, p.d - (k + 1) * .012);
              if (!a || !b) continue;
              ctx.strokeStyle = `rgba(120,255,175,${.9 * (1 - k / 10)})`;
              ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
            }
            const h = along(p, p.d); if (h) ctx.drawImage(head, h[0] - 10, h[1] - 10);
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    royal: () => { // Trésor
      let coins, sparks;
      return {
        init() {
          coins = Array.from({ length: density(1.6, 10, 34) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(7, 15), vy: rnd(30, 75), s: rnd(0, TAU), vs: rnd(2, 5), sw: rnd(0, TAU) }));
          sparks = Array.from({ length: density(2.5, 14, 50) }, () => ({ x: Math.random(), y: Math.random(), p: rnd(0, TAU), v: rnd(1, 2.6), s: rnd(3, 7) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const g = ctx.createRadialGradient(W * .5, -H * .2, 0, W * .5, -H * .2, Math.max(W, H));
          g.addColorStop(0, 'rgba(242,182,50,.18)'); g.addColorStop(1, 'rgba(242,182,50,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          for (const c of coins) {
            c.y += c.vy * dt; c.s += c.vs * dt; if (c.y > H + 20) { c.y = -20; c.x = Math.random() * W; }
            const x = c.x + Math.sin(t + c.sw) * 10, w = Math.max(1.2, Math.abs(Math.cos(c.s)) * c.r);
            const cg = ctx.createLinearGradient(x - w, c.y - c.r, x + w, c.y + c.r);
            cg.addColorStop(0, '#fff3b8'); cg.addColorStop(.45, '#f2b632'); cg.addColorStop(1, '#8a5a0c');
            ctx.globalAlpha = .75; ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(x, c.y, w, c.r, 0, 0, TAU); ctx.fill();
            ctx.strokeStyle = 'rgba(120,70,5,.8)'; ctx.lineWidth = 1; ctx.stroke();
            if (w > c.r * .45) { ctx.strokeStyle = 'rgba(255,240,180,.7)'; ctx.beginPath(); ctx.ellipse(x, c.y, w * .62, c.r * .62, 0, 0, TAU); ctx.stroke(); }
          }
          ctx.fillStyle = '#fff6d6';
          for (const s of sparks) {
            const a = Math.max(0, Math.sin(s.p + t * s.v)); if (a < .05) continue;
            const x = s.x * W, y = s.y * H, r = s.s * a;
            ctx.globalAlpha = a * .9; ctx.beginPath();
            ctx.moveTo(x, y - r); ctx.lineTo(x + r * .22, y - r * .22); ctx.lineTo(x + r, y); ctx.lineTo(x + r * .22, y + r * .22);
            ctx.lineTo(x, y + r); ctx.lineTo(x - r * .22, y + r * .22); ctx.lineTo(x - r, y); ctx.lineTo(x - r * .22, y - r * .22); ctx.closePath(); ctx.fill();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    prisme: () => { // Hyperespace
      let stars;
      const reset = (s, far) => { s.x = rnd(-1, 1); s.y = rnd(-1, 1); s.z = far ? rnd(.6, 1) : rnd(.05, 1); s.h = rnd(0, 360); };
      return {
        init() { stars = Array.from({ length: density(9, 60, 260) }, () => { const s = {}; reset(s); return s; }); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const cx = W / 2, cy = H / 2, k = Math.max(W, H) * .5, sp = .32;
          const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, k * .7);
          cg.addColorStop(0, `hsla(${(t * 25) % 360},90%,70%,.14)`); cg.addColorStop(1, 'hsla(0,0%,0%,0)');
          ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          for (const s of stars) {
            const z0 = s.z; s.z -= sp * dt;
            if (s.z <= .03) { reset(s, true); continue; }
            const x1 = cx + s.x / s.z * k, y1 = cy + s.y / s.z * k, x0 = cx + s.x / (z0 + .04) * k, y0 = cy + s.y / (z0 + .04) * k;
            if (x1 < -50 || x1 > W + 50 || y1 < -50 || y1 > H + 50) { reset(s, true); continue; }
            const a = Math.min(1, (1 - s.z) * 1.4);
            ctx.strokeStyle = `hsla(${(s.h + t * 40) % 360},90%,75%,${a})`; ctx.lineWidth = Math.max(.6, (1 - s.z) * 3);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    volcan: () => {
      let embers;
      const mk = () => ({ x: Math.random() * W, y: H + rnd(0, H * .3), v: rnd(30, 90), r: rnd(1, 3.2), p: rnd(0, TAU), life: rnd(.5, 1), h: rnd(10, 45) });
      return {
        init() { embers = Array.from({ length: density(6, 40, 140) }, () => { const e = mk(); e.y = Math.random() * H; return e; }); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const pulse = .75 + .25 * Math.sin(t * 1.3);
          const g = ctx.createLinearGradient(0, H, 0, H * .45);
          g.addColorStop(0, `rgba(255,70,20,${.32 * pulse})`); g.addColorStop(.4, `rgba(255,120,30,${.1 * pulse})`); g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.fillStyle = g; ctx.fillRect(0, H * .45, W, H * .55);
          ctx.fillStyle = `rgba(255,150,40,${.5 * pulse})`; ctx.beginPath(); ctx.moveTo(0, H);
          for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, H - 6 - Math.sin(x * .02 + t * 1.5) * 4 - Math.sin(x * .05 - t) * 3);
          ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          for (const e of embers) {
            e.y -= e.v * dt; e.x += Math.sin(t * 1.5 + e.p) * 18 * dt; e.life -= dt * .12;
            if (e.y < -10 || e.life <= 0) Object.assign(e, mk());
            const f = .6 + .4 * Math.sin(t * 9 + e.p), a = Math.min(1, e.life * 1.5) * f;
            ctx.globalAlpha = a; ctx.drawImage(glow(`255,${120 + e.h * 2 | 0},40`, e.r * 4), e.x - e.r * 4, e.y - e.r * 4);
            ctx.fillStyle = `hsl(${e.h},100%,70%)`; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * .6, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    orage: () => {
      let drops, clouds, bolt = null, flash = 0, next = 2;
      function makeBolt() {
        const segs = []; let x = rnd(W * .15, W * .85), y = 0;
        const branch = (x, y, len, w) => {
          let cx = x, cy = y;
          for (let i = 0; i < len; i++) { const nx = cx + rnd(-28, 28), ny = cy + rnd(18, 42); segs.push([cx, cy, nx, ny, w]); if (w > 1 && Math.random() < .12) branch(nx, ny, len / 3 | 0, w * .5); cx = nx; cy = ny; if (cy > H * .8) break; }
        };
        branch(x, y, 22, 2.6);
        return segs;
      }
      return {
        init() {
          drops = Array.from({ length: density(10, 60, 260) }, () => ({ x: Math.random() * W, y: Math.random() * H, l: rnd(10, 22), v: rnd(500, 800) }));
          clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random() * W, y: rnd(-H * .05, H * .18), r: rnd(.25, .45) * Math.max(W, H), v: rnd(4, 12) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (const c of clouds) {
            c.x += c.v * dt; if (c.x - c.r > W) c.x = -c.r;
            const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
            g.addColorStop(0, `rgba(${60 + flash * 120},${70 + flash * 120},${100 + flash * 120},.22)`); g.addColorStop(1, 'rgba(40,50,80,0)');
            ctx.fillStyle = g; ctx.fillRect(c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
          }
          ctx.strokeStyle = 'rgba(170,195,255,.35)'; ctx.lineWidth = 1; ctx.beginPath();
          for (const d of drops) {
            d.y += d.v * dt; d.x -= d.v * .18 * dt;
            if (d.y > H) { d.y = -d.l; d.x = Math.random() * (W + 100); }
            ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * .18, d.y - d.l);
          }
          ctx.stroke();
          next -= dt;
          if (next <= 0 && motion) { bolt = makeBolt(); flash = 1; next = rnd(2.5, 6); }
          if (flash > 0) {
            ctx.fillStyle = `rgba(200,220,255,${flash * .13})`; ctx.fillRect(0, 0, W, H);
            if (bolt) {
              ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
              for (const [a, b, c, d, w] of bolt) {
                ctx.strokeStyle = `rgba(150,180,255,${flash * .5})`; ctx.lineWidth = w * 4; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
                ctx.strokeStyle = `rgba(255,255,255,${flash})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
              }
              ctx.globalCompositeOperation = 'source-over';
            }
            flash = Math.max(0, flash - dt * (flash > .5 ? 2.5 : 1.6));
          }
        },
      };
    },
    lucioles: () => {
      let flies, blades;
      return {
        init() {
          flies = Array.from({ length: density(3, 18, 60) }, () => ({ x: Math.random() * W, y: rnd(H * .2, H), p: rnd(0, TAU), q: rnd(0, TAU), s: rnd(.3, .9), f: rnd(.6, 1.6) }));
          blades = Array.from({ length: Math.ceil(W / 6) }, (_, i) => ({ x: i * 6 + rnd(-2, 2), h: rnd(H * .04, H * .13), p: rnd(0, TAU) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const mg = ctx.createRadialGradient(W * .8, H * .12, 0, W * .8, H * .12, Math.min(W, H) * .4);
          mg.addColorStop(0, 'rgba(210,255,180,.12)'); mg.addColorStop(1, 'rgba(210,255,180,0)');
          ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter';
          for (const f of flies) {
            f.x += Math.cos(t * f.s + f.p) * 22 * dt + Math.sin(t * .37 + f.q) * 8 * dt;
            f.y += Math.sin(t * f.s * 1.3 + f.q) * 16 * dt;
            if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20; if (f.y < H * .1) f.y = H * .1; if (f.y > H) f.y = H * .1;
            const a = Math.max(0, Math.sin(t * f.f + f.p)) ** 2;
            ctx.globalAlpha = a; ctx.drawImage(glow('190,255,110', 16), f.x - 16, f.y - 16);
            ctx.fillStyle = '#f4ffd0'; ctx.beginPath(); ctx.arc(f.x, f.y, 1.6, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(8,30,16,.95)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
          for (const b of blades) { const sw = Math.sin(t * 1.2 + b.p + b.x * .01) * b.h * .25; ctx.moveTo(b.x, H + 2); ctx.quadraticCurveTo(b.x, H - b.h * .6, b.x + sw, H - b.h); }
          ctx.stroke();
        },
      };
    },
    synthwave: () => {
      return {
        init() {},
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          const hor = H * .6, cx = W / 2, R = Math.min(W * .22, H * .26);
          const sky = ctx.createLinearGradient(0, 0, 0, hor);
          sky.addColorStop(0, 'rgba(13,4,24,0)'); sky.addColorStop(1, 'rgba(255,63,164,.22)');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hor);
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hor); ctx.clip();
          const sg = ctx.createLinearGradient(0, hor - R * 1.6, 0, hor);
          sg.addColorStop(0, 'rgba(255,230,90,.9)'); sg.addColorStop(1, 'rgba(255,60,160,.85)');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, hor - R * .35, R, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = 'destination-out';
          const gap = Math.max(6, R / 5), off = (t * gap * .8) % gap;
          for (let y = hor - R * .75 + off; y < hor; y += gap) { const h = gap * (.1 + .45 * (y - (hor - R)) / R); ctx.fillRect(cx - R - 2, y, R * 2 + 4, h); }
          ctx.restore();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(255,63,164,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
          for (let i = -14; i <= 14; i++) { ctx.moveTo(cx + i * W * .02, hor); ctx.lineTo(cx + i * W * .22, H); }
          const ph = (t * .35) % 1;
          for (let i = 0; i < 14; i++) { const z = (i + ph) / 14, y = hor + (H - hor) * z * z; ctx.moveTo(0, y); ctx.lineTo(W, y); }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(63,230,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, hor); ctx.lineTo(W, hor); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    sakura: () => {
      let petals, bok;
      const mk = top => ({ x: Math.random() * W, y: top ? -20 : Math.random() * H, s: rnd(4, 9), r: rnd(0, TAU), vr: rnd(-1.5, 1.5), f: rnd(0, TAU), vf: rnd(1.5, 3.5), vy: rnd(25, 55), vx: rnd(10, 35), p: rnd(0, TAU) });
      return {
        init() {
          petals = Array.from({ length: density(5, 30, 110) }, () => mk(false));
          bok = Array.from({ length: 6 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(50, 130), p: rnd(0, TAU) }));
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (const b of bok) { ctx.globalAlpha = .5 + .5 * Math.sin(t * .4 + b.p); ctx.drawImage(glow('255,140,198', b.r), b.x * W - b.r, b.y * H - b.r); }
          ctx.globalAlpha = 1;
          for (const p of petals) {
            p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.p) * 20) * dt; p.r += p.vr * dt; p.f += p.vf * dt;
            if (p.y > H + 20 || p.x > W + 20) Object.assign(p, mk(true), { x: Math.random() * W * 1.2 - W * .2 });
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.cos(p.f)) * .8 + .2);
            const g = ctx.createLinearGradient(-p.s, 0, p.s, 0); g.addColorStop(0, '#ffd1e8'); g.addColorStop(1, '#ff7ab8');
            ctx.globalAlpha = .85; ctx.fillStyle = g; ctx.beginPath();
            ctx.moveTo(-p.s, 0); ctx.quadraticCurveTo(-p.s * .2, -p.s * .9, p.s, -p.s * .15); ctx.lineTo(p.s * .7, 0); ctx.lineTo(p.s, p.s * .15); ctx.quadraticCurveTo(-p.s * .2, p.s * .9, -p.s, 0); ctx.fill();
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    vortex: () => { // Spirale (galaxie)
      let pts;
      return {
        init() {
          pts = Array.from({ length: Math.min(900, density(30, 260, 900)) }, () => {
            const r = Math.pow(Math.random(), .7), arm = Math.random() < .5 ? 0 : Math.PI;
            return { r, a: arm + r * 5.5 + rnd(-.35, .35) * (1.2 - r), s: rnd(.6, 1.8), h: r < .15 ? 45 : rnd(200, 320) };
          });
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const cx = W / 2, cy = H / 2, R = Math.max(W, H) * .55;
          ctx.drawImage(glow('255,220,200', R * .3), cx - R * .3, cy - R * .3);
          ctx.globalCompositeOperation = 'lighter';
          const tilt = .55, rot = t * .05;
          for (const p of pts) {
            p.a += (.18 / (.25 + p.r)) * dt * .3;
            const a = p.a + rot, x = cx + Math.cos(a) * p.r * R, y = cy + Math.sin(a) * p.r * R * tilt;
            ctx.globalAlpha = .35 + (1 - p.r) * .6;
            ctx.fillStyle = `hsl(${p.h},90%,${p.r < .15 ? 85 : 70}%)`;
            ctx.fillRect(x, y, p.s, p.s);
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    constellations: () => {
      let nodes;
      return {
        init() { nodes = Array.from({ length: density(4, 24, 80) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: rnd(-12, 12), vy: rnd(-12, 12), p: rnd(0, TAU) })); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const D = Math.max(90, Math.min(W, H) * .2);
          for (const n of nodes) { n.x += n.vx * dt; n.y += n.vy * dt; if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; }
          ctx.lineWidth = .8;
          for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < D) { ctx.strokeStyle = `rgba(127,180,255,${(1 - d / D) * .45})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
          }
          for (const n of nodes) {
            const a = .6 + .4 * Math.sin(t * 2 + n.p);
            ctx.globalAlpha = a; ctx.drawImage(glow('150,200,255', 9), n.x - 9, n.y - 9);
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(n.x, n.y, 1.6, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    bulles: () => {
      let bub;
      const mk = top => ({ x: Math.random() * W, y: top ? H + rnd(10, 80) : Math.random() * H, r: rnd(8, 30), v: rnd(18, 45), p: rnd(0, TAU), h: rnd(0, 360) });
      return {
        init() { bub = Array.from({ length: density(1.4, 10, 34) }, () => mk(false)); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (const b of bub) {
            b.y -= b.v * dt; if (b.y < -b.r * 2) Object.assign(b, mk(true));
            const x = b.x + Math.sin(t * 1.3 + b.p) * 10, y = b.y, r = b.r * (1 + .04 * Math.sin(t * 3 + b.p));
            const g = ctx.createRadialGradient(x, y, r * .2, x, y, r);
            g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.8, `hsla(${(b.h + t * 50) % 360},90%,70%,.12)`); g.addColorStop(1, `hsla(${(b.h + 120 + t * 50) % 360},90%,75%,.45)`);
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
            ctx.strokeStyle = `hsla(${(b.h + 200 + t * 50) % 360},90%,80%,.5)`; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x - r * .38, y - r * .4, r * .18, r * .1, -.7, 0, TAU); ctx.fill();
          }
        },
      };
    },
    dunes: () => {
      let sand;
      const L = [['120,50,30', .22, .55, .9], ['90,36,22', .3, .64, .6], ['62,24,16', .4, .74, .4], ['36,14,10', .55, .86, .25]];
      return {
        init() { sand = Array.from({ length: density(5, 30, 120) }, () => ({ x: Math.random() * W, y: rnd(H * .5, H), v: rnd(30, 90), r: rnd(.6, 1.6) })); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          const sky = ctx.createLinearGradient(0, 0, 0, H * .7);
          sky.addColorStop(0, 'rgba(18,8,5,0)'); sky.addColorStop(1, 'rgba(255,140,60,.25)');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
          ctx.drawImage(glow('255,190,110', Math.min(W, H) * .3), W * .7 - Math.min(W, H) * .3, H * .48 - Math.min(W, H) * .3);
          L.forEach(([c, amp, base, sp], i) => {
            ctx.fillStyle = `rgba(${c},.92)`; ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W + 16; x += 16) {
              const y = H * base + Math.sin(x / W * 4 + t * sp * .2 + i * 1.7) * H * amp * .12 + Math.sin(x / W * 9 - t * sp * .13 + i) * H * amp * .04;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          });
          ctx.fillStyle = 'rgba(255,200,140,.55)';
          for (const s of sand) { s.x += s.v * dt; s.y += Math.sin(t * 3 + s.x * .05) * 6 * dt; if (s.x > W + 5) { s.x = -5; s.y = rnd(H * .5, H); } ctx.fillRect(s.x, s.y, s.r * 2, s.r); }
        },
      };
    },
    plasma: () => {
      let pc, px, img;
      return {
        init() {
          pc = document.createElement('canvas'); pc.width = 64; pc.height = Math.max(24, Math.round(64 * H / Math.max(1, W)));
          px = pc.getContext('2d'); img = px.createImageData(pc.width, pc.height);
        },
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          const w = pc.width, h = pc.height, d = img.data;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = Math.sin(x * .16 + t * .9) + Math.sin(y * .2 - t * .7) + Math.sin((x + y) * .11 + t * .5) + Math.sin(Math.hypot(x - w / 2 + Math.sin(t * .3) * 10, y - h / 2) * .22 - t);
            const k = (v + 4) / 8, i = (y * w + x) * 4;
            d[i] = 120 + 120 * Math.sin(k * 6.28 + t * .4); d[i + 1] = 60 + 110 * Math.sin(k * 6.28 + 2.1 + t * .3); d[i + 2] = 170 + 85 * Math.sin(k * 6.28 + 4.2);
            d[i + 3] = 70 + 60 * k;
          }
          px.putImageData(img, 0, 0);
          ctx.imageSmoothingEnabled = true; ctx.globalAlpha = .55; ctx.drawImage(pc, 0, 0, W, H); ctx.globalAlpha = 1;
        },
      };
    },
    feux: () => { // Feu d'artifice
      let rockets = [], parts = [], next = .3;
      return {
        init() { rockets = []; parts = []; },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          next -= dt;
          if (next <= 0) { rockets.push({ x: rnd(W * .15, W * .85), y: H + 5, vy: -rnd(H * .7, H * 1.05), ty: rnd(H * .15, H * .45), h: rnd(0, 360) }); next = rnd(.5, 1.3); }
          if (!motion && !parts.length) { for (let k = 0; k < 3; k++) { const x = W * (.25 + .25 * k), y = H * (.3 + .1 * k), h = k * 120; for (let i = 0; i < 50; i++) { const a = i / 50 * TAU; parts.push({ x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, vx: 0, vy: 0, l: .9, h }); } } }
          ctx.globalCompositeOperation = 'lighter';
          for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i]; r.y += r.vy * dt; r.vy *= .985;
            ctx.drawImage(glow(`255,220,160`, 6), r.x - 6, r.y - 6);
            if (r.y <= r.ty) {
              rockets.splice(i, 1);
              const n = 60 + (Math.random() * 40 | 0), sp = rnd(70, 140), two = Math.random() < .4;
              for (let k = 0; k < n; k++) { const a = k / n * TAU + rnd(-.05, .05), v = sp * rnd(.7, 1); parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: two && k % 2 ? r.h + 140 : r.h }); }
            }
          }
          for (let i = parts.length - 1; i >= 0; i--) {
            const p = parts[i]; p.vx *= .985; p.vy = p.vy * .985 + 55 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * .55;
            if (p.l <= 0) { parts.splice(i, 1); continue; }
            ctx.globalAlpha = p.l; ctx.fillStyle = `hsl(${p.h},100%,${60 + p.l * 25}%)`;
            ctx.beginPath(); ctx.arc(p.x, p.y, 1.1 + p.l * 1.3, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    ruche: () => {
      let cells, R;
      return {
        init() {
          R = Math.max(14, Math.min(W, H) / 22); cells = [];
          const w = Math.sqrt(3) * R, h = R * 1.5;
          for (let row = -1; row * h < H + R; row++) for (let col = -1; col * w < W + w; col++) cells.push([col * w + (row % 2 ? w / 2 : 0), row * h]);
        },
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          const px = W * (.5 + .4 * Math.sin(t * .23)), py = H * (.5 + .4 * Math.cos(t * .17));
          ctx.lineWidth = 1.2;
          for (const [x, y] of cells) {
            const b = Math.max(0, Math.sin(Math.hypot(x - px, y - py) / (R * 3) - t * 2.2));
            ctx.beginPath();
            for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, xx = x + Math.cos(a) * R * .94, yy = y + Math.sin(a) * R * .94; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
            ctx.closePath();
            if (b > .6) { ctx.fillStyle = `rgba(255,176,32,${(b - .6) * .3})`; ctx.fill(); }
            ctx.strokeStyle = `rgba(255,190,60,${.05 + b * .3})`; ctx.stroke();
          }
        },
      };
    },
    ondes: () => {
      let rings = [], next = 0;
      return {
        init() { rings = []; for (let i = 0; i < 6; i++) rings.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(0, 120), m: rnd(90, 200) }); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          next -= dt; if (next <= 0) { rings.push({ x: Math.random() * W, y: Math.random() * H, r: 0, m: rnd(90, 220) }); next = rnd(.25, .6); }
          for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i]; r.r += 45 * dt; const k = r.r / r.m;
            if (k >= 1) { rings.splice(i, 1); continue; }
            for (let j = 0; j < 3; j++) {
              const rr = r.r - j * 14; if (rr <= 0) continue;
              ctx.strokeStyle = `rgba(45,224,208,${(1 - k) * (.5 - j * .14)})`; ctx.lineWidth = 1.5 - j * .3;
              ctx.beginPath(); ctx.ellipse(r.x, r.y, rr, rr * .55, 0, 0, TAU); ctx.stroke();
            }
            if (r.r < 10) { ctx.globalAlpha = 1 - r.r / 10; ctx.drawImage(glow('160,255,244', 12), r.x - 12, r.y - 12); ctx.globalAlpha = 1; }
          }
        },
      };
    },
    meteores: () => {
      let stars, mets = [], next = 0;
      return {
        init() { stars = starsLayer(density(7, 50, 160), .9); mets = []; },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          drawStars(stars, t, '#fff');
          next -= dt;
          if (next <= 0 && motion) { const v = rnd(500, 900); mets.push({ x: rnd(-W * .2, W), y: rnd(-H * .3, H * .3), vx: v * .8, vy: v * .6, len: rnd(80, 220), l: 1, h: Math.random() < .5 ? '111,210,255' : '255,179,111' }); next = rnd(.12, .45); }
          ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          for (let i = mets.length - 1; i >= 0; i--) {
            const m = mets[i]; m.x += m.vx * dt; m.y += m.vy * dt; m.l -= dt * .7;
            if (m.l <= 0 || m.x > W + 300 || m.y > H + 300) { mets.splice(i, 1); continue; }
            const n = Math.hypot(m.vx, m.vy), tx = m.x - m.vx / n * m.len, ty = m.y - m.vy / n * m.len;
            const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
            g.addColorStop(0, `rgba(${m.h},${m.l})`); g.addColorStop(1, `rgba(${m.h},0)`);
            ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
            ctx.globalAlpha = m.l; ctx.drawImage(glow(m.h, 9), m.x - 9, m.y - 9); ctx.globalAlpha = 1;
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    spectres: () => {
      let wisps;
      return {
        init() { wisps = Array.from({ length: density(.6, 4, 10) }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, p: rnd(0, TAU), q: rnd(0, TAU), s: rnd(.15, .35), c: i % 2 ? '167,123,255' : '123,255,201', tr: [] })); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter';
          for (const w of wisps) {
            w.x = W * (.5 + .42 * Math.sin(t * w.s + w.p) * Math.cos(t * w.s * .6 + w.q));
            w.y = H * (.5 + .4 * Math.sin(t * w.s * .8 + w.q));
            w.tr.unshift([w.x, w.y]); if (w.tr.length > 34) w.tr.pop();
            w.tr.forEach(([x, y], i) => {
              const k = 1 - i / w.tr.length, r = 6 + k * 22;
              ctx.globalAlpha = k * .35; ctx.drawImage(glow(w.c, r), x - r + Math.sin(t * 3 + i * .5) * i * .4, y - r);
            });
            ctx.globalAlpha = .9; ctx.fillStyle = 'rgba(10,6,18,.9)';
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          for (const w of wisps) { ctx.fillStyle = 'rgba(12,6,20,.85)'; ctx.beginPath(); ctx.ellipse(w.x - 5, w.y - 2, 2, 3.2, 0, 0, TAU); ctx.ellipse(w.x + 5, w.y - 2, 2, 3.2, 0, 0, TAU); ctx.fill(); }
        },
      };
    },
    glitch: () => {
      let lines, blocks = [], next = 0, band = 0;
      return {
        init() {
          lines = document.createElement('canvas'); lines.width = 4; lines.height = 4;
          const c = lines.getContext('2d'); c.fillStyle = 'rgba(255,255,255,.045)'; c.fillRect(0, 0, 4, 1);
          blocks = [];
        },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = ctx.createPattern(lines, 'repeat'); ctx.fillRect(0, 0, W, H);
          band = (band + dt * H * .18) % (H + 120);
          const bg = ctx.createLinearGradient(0, band - 120, 0, band);
          bg.addColorStop(0, 'rgba(46,242,255,0)'); bg.addColorStop(1, 'rgba(46,242,255,.08)');
          ctx.fillStyle = bg; ctx.fillRect(0, band - 120, W, 120);
          next -= dt;
          if (next <= 0) {
            const n = 2 + (Math.random() * 5 | 0), y = Math.random() * H;
            for (let i = 0; i < n; i++) blocks.push({ x: Math.random() * W, y: y + rnd(-40, 40), w: rnd(30, W * .35), h: rnd(2, 14), c: Math.random() < .5 ? '255,46,136' : '46,242,255', l: rnd(.08, .3) });
            next = rnd(.15, .9);
          }
          ctx.globalCompositeOperation = 'lighter';
          for (let i = blocks.length - 1; i >= 0; i--) {
            const b = blocks[i]; b.l -= dt; if (b.l <= 0) { blocks.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(${b.c},.22)`; ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = `rgba(${b.c === '255,46,136' ? '46,242,255' : '255,46,136'},.14)`; ctx.fillRect(b.x + 6, b.y + 2, b.w, b.h);
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    },
    pixels: () => {
      let on = [], S, next = 0;
      const COLS = ['255,79,216', '79,255,176', '255,214,79', '120,140,255'];
      return {
        init() { S = Math.max(12, Math.round(Math.min(W, H) / 30)); on = []; for (let i = 0; i < 40; i++) on.push({ i: Math.random() * W / S | 0, j: Math.random() * H / S | 0, l: Math.random(), c: COLS[i % 4] }); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          next -= dt;
          while (next <= 0) {
            const i = Math.random() * W / S | 0, j = Math.random() * H / S | 0, c = COLS[Math.random() * 4 | 0];
            on.push({ i, j, l: 1, c });
            if (Math.random() < .35) for (let k = 1; k < 4; k++) on.push({ i, j: j + k, l: 1 + k * .25, c });
            next += .045;
          }
          for (let k = on.length - 1; k >= 0; k--) {
            const p = on[k]; p.l -= dt * .7; if (p.l <= 0) { on.splice(k, 1); continue; }
            const a = Math.min(1, p.l) * .35;
            ctx.fillStyle = `rgba(${p.c},${a})`; ctx.fillRect(p.i * S + 1, p.j * S + 1, S - 2, S - 2);
            ctx.fillStyle = `rgba(255,255,255,${a * .5})`; ctx.fillRect(p.i * S + 1, p.j * S + 1, S - 2, 2);
          }
        },
      };
    },
    brume: () => {
      let blobs;
      return {
        init() { blobs = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(.3, .55) * Math.max(W, H), vx: rnd(-14, 14), vy: rnd(-6, 6), c: i % 3 === 0 ? '154,140,255' : i % 3 === 1 ? '214,208,255' : '120,100,200', p: rnd(0, TAU) })); },
        frame(t, dt) {
          ctx.clearRect(0, 0, W, H);
          for (const b of blobs) {
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.x < -b.r) b.x = W + b.r; if (b.x > W + b.r) b.x = -b.r; if (b.y < -b.r) b.y = H + b.r; if (b.y > H + b.r) b.y = -b.r;
            ctx.globalAlpha = .16 + .1 * Math.sin(t * .5 + b.p);
            ctx.drawImage(glow(b.c, b.r), b.x - b.r, b.y - b.r * .6, b.r * 2, b.r * 1.2);
          }
          ctx.globalAlpha = 1;
        },
      };
    },
    concert: () => {
      let beams;
      return {
        init() { beams = Array.from({ length: 6 }, (_, i) => ({ x: (i + .5) / 6, s: rnd(.4, .9), p: rnd(0, TAU), c: i % 2 ? '255,61,242' : '61,255,236' })); },
        frame(t) {
          ctx.clearRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'lighter';
          const len = Math.hypot(W, H);
          for (const b of beams) {
            const a = -Math.PI / 2 + Math.sin(t * b.s + b.p) * .6, x = b.x * W, y = H + 10, sp = .07;
            const g = ctx.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
            g.addColorStop(0, `rgba(${b.c},.32)`); g.addColorStop(1, `rgba(${b.c},0)`);
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(a - sp) * len, y + Math.sin(a - sp) * len); ctx.lineTo(x + Math.cos(a + sp) * len, y + Math.sin(a + sp) * len); ctx.closePath(); ctx.fill();
            ctx.drawImage(glow(b.c, 26), x - 26, y - 26 - 10);
          }
          const strobe = Math.max(0, Math.sin(t * 2.5)) ** 30;
          if (strobe > .02) { ctx.fillStyle = `rgba(255,255,255,${strobe * .06})`; ctx.fillRect(0, 0, W, H); }
          ctx.globalCompositeOperation = 'source-over';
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
