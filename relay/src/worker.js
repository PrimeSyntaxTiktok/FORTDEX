/* Relais FortDex (Cloudflare Worker + Durable Object).
 * POST /ping  {id, kind: 'install'|'visit', platform: 'windows'|'android'|'web', version}
 *   - id : identifiant aléatoire et anonyme créé par l'appli (aucune donnée personnelle) ;
 *   - si cet identifiant n'a jamais été vu pour ce type, le compteur augmente et un message part sur Discord.
 * GET /stats → totaux publics.
 * Le webhook Discord est un secret (env.DISCORD_WEBHOOK), jamais exposé aux applications. */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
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
    if (url.pathname === '/ping' && req.method === 'POST') {
      let body;
      try { body = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
      const ip = req.headers.get('CF-Connecting-IP') || '';
      return stub.fetch('https://do/ping', { method: 'POST', body: JSON.stringify({ ...body, ip, country: req.cf && req.cf.country }) });
    }
    return json({ app: 'FortDex relay', ok: true });
  },
};

const PLATFORMS = { windows: 'Windows', android: 'Android', web: 'Site web' };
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
}
