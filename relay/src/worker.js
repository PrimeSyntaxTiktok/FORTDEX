/* Relais FortDex (Cloudflare Worker + Durable Object).
 * POST /ping  {id, kind: 'install'|'visit', platform: 'windows'|'android'|'web', version}
 *   - id : identifiant aléatoire et anonyme créé par l'appli (aucune donnée personnelle) ;
 *   - si cet identifiant n'a jamais été vu pour ce type, le compteur augmente et un message part sur Discord.
 * GET /stats → totaux publics.
 * Le webhook Discord est un secret (env.DISCORD_WEBHOOK), jamais exposé aux applications. */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const stub = env.STATS.get(env.STATS.idFromName('global'));
    if (url.pathname === '/stats' && req.method === 'GET') return stub.fetch('https://do/stats');
    if (url.pathname === '/admin/reset' && req.method === 'POST') {
      if (!env.ADMIN_KEY || req.headers.get('X-Admin-Key') !== env.ADMIN_KEY) return json({ error: 'forbidden' }, 403);
      return stub.fetch('https://do/reset', { method: 'POST' });
    }
    if (url.pathname === '/signup' && req.method === 'POST') {
      // Inscription vérifiée : jeton Firebase (compte Google) + fiche lue directement dans Firestore.
      const m = /^Bearer\s+(.+)$/.exec(req.headers.get('Authorization') || '');
      if (!m) return json({ error: 'auth' }, 401);
      let claims;
      try { claims = await verifyFirebaseToken(m[1], env.FIREBASE_PROJECT_ID); } catch (e) { return json({ error: 'token', detail: String(e.message || e) }, 401); }
      let body = {};
      try { body = await req.json(); } catch (e) { /* corps facultatif */ }
      const platform = PLATFORMS[body.platform] ? body.platform : null;
      if (!platform) return json({ error: 'platform' }, 400);
      const fs = (path) => fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`, { headers: { Authorization: 'Bearer ' + m[1] } });
      const [ur, pr, sr] = await Promise.all([fs('fortdexUsers/' + claims.sub), fs(`fortdexUsers/${claims.sub}/platforms/${platform}`), fs('fortdexStats/users')]);
      if (!ur.ok) return json({ error: 'profile', status: ur.status }, 409);
      if (!pr.ok) return json({ error: 'platform-doc', status: pr.status }, 409);
      const user = plain((await ur.json()).fields || {});
      const stats = sr.ok ? plain((await sr.json()).fields || {}) : {};
      return stub.fetch('https://do/signup', { method: 'POST', body: JSON.stringify({ uid: claims.sub, email: claims.email || '', platform, version: String(body.version || '').slice(0, 20), user, stats }) });
    }
    if (url.pathname === '/ping' && req.method === 'POST') {
      let body;
      try { body = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
      const ip = req.headers.get('CF-Connecting-IP') || '';
      return stub.fetch('https://do/ping', { method: 'POST', body: JSON.stringify({ ...body, ip, country: req.cf && req.cf.country }) });
    }
    return json({ app: 'FortDex relay', ok: true });
  },
};

const PLATFORMS = { windows: 'Windows (PC)', android: 'Android', web: 'Site web' };

/* ── Vérification d'un jeton d'identité Firebase (RS256, clés publiques Google) ── */
const JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let JWKS = null, JWKS_AT = 0;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function verifyFirebaseToken(token, projectId) {
  if (!projectId) throw new Error('projet non configuré');
  const parts = String(token).split('.');
  if (parts.length !== 3) throw new Error('format');
  const header = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('alg');
  if (!JWKS || Date.now() - JWKS_AT > 3600e3) { const r = await fetch(JWK_URL); JWKS = (await r.json()).keys || []; JWKS_AT = Date.now(); }
  const jwk = JWKS.find(k => k.kid === header.kid);
  if (!jwk) throw new Error('kid');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('signature');
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId || payload.iss !== 'https://securetoken.google.com/' + projectId) throw new Error('audience');
  if (!payload.sub || payload.exp < now - 60 || payload.iat > now + 300) throw new Error('expiré');
  return payload;
}
/* Valeurs Firestore REST → objet simple */
function plain(fields) {
  const v = x => x == null ? null : 'stringValue' in x ? x.stringValue : 'integerValue' in x ? Number(x.integerValue) : 'doubleValue' in x ? x.doubleValue
    : 'booleanValue' in x ? x.booleanValue : 'timestampValue' in x ? x.timestampValue : 'mapValue' in x ? plain(x.mapValue.fields || {}) : null;
  const o = {}; for (const k in fields) o[k] = v(fields[k]); return o;
}
function ageOf(iso) {
  const d = new Date(iso + 'T12:00:00Z'); if (isNaN(d)) return null;
  const n = new Date(); let a = n.getUTCFullYear() - d.getUTCFullYear();
  if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
  return a;
}
const clip = (s, n = 80) => String(s == null ? '' : s).replace(/[@`*_~|>]/g, c => '\\' + c).slice(0, n) || '—';
const MAX_NEW_PER_IP_PER_DAY = 5;

async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export class Stats {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    const url = new URL(req.url);
    const S = this.state.storage;
    if (url.pathname === '/stats') {
      const keys = ['c:install', 'c:visit', 'c:install:windows', 'c:install:android'];
      const v = await S.get(keys);
      return json({ installs: v.get('c:install') || 0, visits: v.get('c:visit') || 0, windows: v.get('c:install:windows') || 0, android: v.get('c:install:android') || 0 });
    }
    if (url.pathname === '/reset') { await S.deleteAll(); return json({ reset: true }); }
    if (url.pathname === '/signup') return this.signup(await req.json());
    const b = await req.json();
    const id = String(b.id || '');
    const kind = b.kind === 'visit' ? 'visit' : b.kind === 'install' ? 'install' : null;
    const platform = PLATFORMS[b.platform] ? b.platform : null;
    const version = String(b.version || '').slice(0, 20).replace(/[^0-9A-Za-z.\-]/g, '');
    if (!/^[a-z0-9-]{16,64}$/.test(id) || !kind || !platform || (kind === 'visit') !== (platform === 'web')) return json({ error: 'invalid' }, 400);

    const seenKey = `u:${kind}:${id}`;
    const seen = await S.get(seenKey);
    if (seen) return json({ new: false, n: seen });

    // Anti-abus : nombre limité de nouvelles inscriptions par adresse IP et par jour (IP hachée, jamais stockée en clair).
    const day = new Date().toISOString().slice(0, 10);
    const ipKey = `ip:${day}:${(await sha256(day + '|' + b.ip)).slice(0, 24)}`;
    const ipCount = (await S.get(ipKey)) || 0;
    if (ipCount >= MAX_NEW_PER_IP_PER_DAY) return json({ error: 'rate' }, 429);

    const n = ((await S.get(`c:${kind}`)) || 0) + 1;
    const np = ((await S.get(`c:${kind}:${platform}`)) || 0) + 1;
    await S.put({ [`c:${kind}`]: n, [`c:${kind}:${platform}`]: np, [seenKey]: n, [ipKey]: ipCount + 1 });

    let discord = null;
    if (this.env.DISCORD_WEBHOOK) {
      const totals = await S.get(['c:install:windows', 'c:install:android', 'c:install', 'c:visit']);
      const embed = kind === 'install' ? {
        title: '🎉 Nouvelle installation de FortDex !',
        description: `C'est la **${n}${n === 1 ? 're' : 'e'} personne** à installer l'application.`,
        color: 0x1f7bff,
        fields: [
          { name: 'Plateforme', value: PLATFORMS[platform], inline: true },
          { name: 'Version', value: version || '—', inline: true },
          { name: 'Total', value: `Windows : ${totals.get('c:install:windows') || 0} · Android : ${totals.get('c:install:android') || 0}`, inline: false },
        ],
      } : {
        title: '👀 Nouveau visiteur sur le site FortDex',
        description: `C'est la **${n}${n === 1 ? 're' : 'e'} personne** à visiter le site.`,
        color: 0x2fd4ff,
        fields: [{ name: 'Installations de l\'appli', value: String(totals.get('c:install') || 0), inline: true }],
      };
      embed.timestamp = new Date().toISOString();
      embed.footer = { text: 'FortDex · compteur anonyme' };
      try {
        const dr = await fetch(this.env.DISCORD_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'FortDex', embeds: [embed] }) });
        discord = dr.status;
      } catch (e) { discord = 0; /* Discord indisponible : le compteur reste juste */ }
    }
    return json({ new: true, n, discord });
  }

  /* Une notification par compte Google à l'inscription, puis une par nouvelle plateforme. */
  async signup(b) {
    const S = this.state.storage;
    const u = b.user || {}, st = b.stats || {};
    if (!u.firstName || !u.regNumber) return json({ error: 'incomplete' }, 409);
    const sKey = `s:${b.uid}`, pKey = `p:${b.uid}:${b.platform}`;
    const [seenS, seenP] = [await S.get(sKey), await S.get(pKey)];
    const totals = `Web : **${st.web || 0}** · Android : **${st.android || 0}** · PC : **${st.windows || 0}**`;
    let embed = null;
    if (!seenS) {
      const n = u.regNumber, age = ageOf(u.birthDate);
      embed = {
        title: '🎉 Nouvelle inscription sur FortDex !',
        description: `**${clip(u.pseudo, 40)}** est la **${n}${n === 1 ? 're' : 'e'} personne** inscrite.`,
        color: 0x3ddc8c,
        fields: [
          { name: 'Prénom', value: clip(u.firstName), inline: true },
          { name: 'Nom', value: clip(u.lastName), inline: true },
          { name: 'Pseudo', value: clip(u.pseudo), inline: true },
          { name: 'Âge', value: age != null ? `${age} ans` : '—', inline: true },
          { name: 'Ville', value: clip(u.city), inline: true },
          { name: 'Pays', value: clip(u.country), inline: true },
          { name: 'Plateforme', value: PLATFORMS[b.platform], inline: true },
          { name: 'Langue', value: u.lang === 'en' ? 'English' : 'Français', inline: true },
          { name: 'Version', value: clip(b.version, 20), inline: true },
          { name: 'Inscrits', value: `Total : **${st.total || n}**\n${totals}`, inline: false },
        ],
      };
    } else if (!seenP) {
      embed = {
        title: '📲 FortDex sur un nouvel appareil',
        description: `**${clip(u.pseudo, 40)}** (inscrit n° ${u.regNumber}) utilise maintenant FortDex sur **${PLATFORMS[b.platform]}**.`,
        color: 0x3d8bff,
        fields: [{ name: 'Utilisateurs par plateforme', value: totals, inline: false }],
      };
    }
    await S.put({ [sKey]: u.regNumber, [pKey]: 1 });
    if (!embed) return json({ new: false, n: u.regNumber });
    embed.timestamp = new Date().toISOString();
    embed.footer = { text: 'FortDex · inscriptions vérifiées (compte Google)' };
    let discord = null;
    if (this.env.DISCORD_WEBHOOK) {
      try {
        const dr = await fetch(this.env.DISCORD_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'FortDex', embeds: [embed], allowed_mentions: { parse: [] } }) });
        discord = dr.status;
        if (!dr.ok) { await S.delete(seenS ? pKey : sKey); }
      } catch (e) { discord = 0; await S.delete(seenS ? pKey : sKey); }
    }
    return json({ new: true, n: u.regNumber, discord });
  }
}
