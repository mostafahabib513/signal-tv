'use strict';
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const D = require('./db');
const sync = require('./sync');
const { seed } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;
const DAY = 86400000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

/* ------------------------------ helpers ------------------------------ */
const nowISO = D.nowISO;
const dayLeft = (isoDate) => {
  if (!isoDate) return null;
  return Math.ceil((new Date(isoDate).getTime() - Date.now()) / DAY);
};
const parseIds = (raw) => {
  try { const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v.map(Number) : []; } catch (e) { return []; }
};
const cookies = (req) => {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
};
const save = () => sync.scheduleSave();
// strips credentials and source URLs out of anything we send back or log
function safeErr(e, cfg) {
  let msg = String((e && e.message) || 'خطأ غير معروف');
  const bits = [cfg && cfg.password, cfg && cfg.username].filter((v) => v && String(v).length >= 3).map(String);
  for (const b of bits) msg = msg.split(b).join('***');
  msg = msg.replace(/https?:\/\/[^\s'"]+/gi, '[رابط المصدر]');
  return msg.slice(0, 200);
}

function publicUser(row) {
  if (!row) return null;
  const pkg = row.package_id ? D.db.prepare('SELECT id,name FROM packages WHERE id = ?').get(row.package_id) : null;
  const days = dayLeft(row.expires_at);
  const active = row.role === 'admin' ? true : (row.status === 'active' && (days === null || days > 0));
  return {
    id: row.id, username: row.username, name: row.name, role: row.role,
    package: pkg ? { id: pkg.id, name: pkg.name } : null,
    expires_at: row.expires_at, days_left: days, status: row.status, active,
    created_at: row.created_at, last_login: row.last_login, note: row.note,
  };
}

function auth(req, res, next) {
  const sid = cookies(req).sid;
  if (!sid) return res.status(401).json({ error: 'unauthenticated' });
  const s = D.db.prepare('SELECT * FROM sessions WHERE token = ?').get(sid);
  if (!s) return res.status(401).json({ error: 'unauthenticated' });
  if (new Date(s.expires_at).getTime() < Date.now()) {
    D.db.prepare('DELETE FROM sessions WHERE token = ?').run(sid);
    return res.status(401).json({ error: 'session_expired' });
  }
  const u = D.db.prepare('SELECT * FROM users WHERE id = ?').get(s.user_id);
  if (!u) return res.status(401).json({ error: 'unauthenticated' });
  req.user = u; req.session = s;
  next();
}
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  next();
}
function requireActive(req, res, next) {
  const u = publicUser(req.user);
  if (!u.active) return res.status(402).json({ error: 'subscription_expired', message: 'انتهى الاشتراك — يلزم التجديد للمشاهدة.' });
  next();
}

/* ------------------------------ generated artwork ------------------------------ */
function wrapTitle(t, max) {
  const words = String(t || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= max) cur = (cur + ' ' + w).trim();
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

function artSVG(seedStr, w, h, opts = {}) {
  const hsh = crypto.createHash('md5').update(String(seedStr)).digest();
  const hue = Math.round((hsh[0] / 255) * 360);
  const hue2 = (hue + 40 + (hsh[1] % 90)) % 360;
  const hue3 = (hue + 190 + (hsh[2] % 60)) % 360;
  const id = 'g' + hsh.slice(0, 4).toString('hex');
  const num = opts.num || '';
  const title = opts.title || '';
  const sub = opts.sub || '';
  const cx1 = 55 + (hsh[3] % 35);
  const cy1 = 12 + (hsh[4] % 30);
  const lines = title ? wrapTitle(title, h > w ? 14 : 26) : [];
  const isPoster = h > w;
  const fs = isPoster ? Math.round(w * 0.082) : Math.round(w * 0.042);
  const baseY = h - (isPoster ? 92 : 54);
  const lineGap = Math.round(fs * 1.34);
  const textBlock = lines.map((ln, i) =>
    `<text x="${w - 22}" y="${baseY - (lines.length - 1 - i) * lineGap}" text-anchor="end" font-family="'Noto Sans Arabic','Segoe UI',Tahoma,sans-serif" font-size="${fs}" font-weight="700" fill="#FFFFFF" fill-opacity=".96">${ln.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</text>`).join('');
  const subEl = sub
    ? `<text x="${w - 22}" y="${h - (isPoster ? 52 : 24)}" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="${Math.round(fs * 0.42)}" letter-spacing="1.5" fill="#E4B45F" fill-opacity=".9">${sub.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  <linearGradient id="base${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="hsl(${hue} 34% 13%)"/>
    <stop offset="1" stop-color="#06070A"/>
  </linearGradient>
  <radialGradient id="b1${id}" cx="${cx1}%" cy="${cy1}%" r="72%">
    <stop offset="0" stop-color="hsl(${hue} 74% 54%)" stop-opacity=".9"/>
    <stop offset="1" stop-color="hsl(${hue} 74% 54%)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="b2${id}" cx="${15 + (hsh[5] % 40)}%" cy="${72 + (hsh[6] % 22)}%" r="62%">
    <stop offset="0" stop-color="hsl(${hue2} 70% 48%)" stop-opacity=".6"/>
    <stop offset="1" stop-color="hsl(${hue2} 70% 48%)" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="beam${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="hsl(${hue3} 80% 80%)" stop-opacity="0"/>
    <stop offset=".45" stop-color="hsl(${hue3} 80% 80%)" stop-opacity=".16"/>
    <stop offset="1" stop-color="hsl(${hue3} 80% 80%)" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="scrim${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#05060A" stop-opacity="0"/>
    <stop offset=".55" stop-color="#05060A" stop-opacity=".72"/>
    <stop offset="1" stop-color="#05060A" stop-opacity=".96"/>
  </linearGradient>
  <radialGradient id="vig${id}" cx="50%" cy="45%" r="72%">
    <stop offset="0.4" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".68"/>
  </radialGradient>
  <filter id="blur${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${Math.round(w / 9)}"/></filter>
  <filter id="grain${id}">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#base${id})"/>
<g filter="url(#blur${id})">
  <rect width="${w}" height="${h}" fill="url(#b1${id})"/>
  <rect width="${w}" height="${h}" fill="url(#b2${id})"/>
</g>
<rect width="${w}" height="${h}" fill="url(#beam${id})"/>
<g opacity=".16" stroke="hsl(${hue3} 65% 78%)" stroke-width="1">
  ${Array.from({ length: 6 }, (_, i) => `<line x1="${-h + i * (w / 4.2)}" y1="${h}" x2="${i * (w / 4.2) + h * 0.35}" y2="0"/>`).join('')}
</g>
<circle cx="${w * 0.76}" cy="${h * 0.24}" r="${h * 0.3}" fill="none" stroke="hsl(${hue3} 72% 80%)" stroke-opacity=".2" stroke-width="${Math.max(1, w / 240)}"/>
<circle cx="${w * 0.76}" cy="${h * 0.24}" r="${h * 0.19}" fill="none" stroke="hsl(${hue3} 72% 80%)" stroke-opacity=".12" stroke-width="${Math.max(1, w / 240)}"/>
${num ? `<text x="${w * 0.07}" y="${h * 0.82}" font-family="ui-monospace, Menlo, monospace" font-size="${h * 0.36}" font-weight="600" fill="#fff" fill-opacity=".13" letter-spacing="-2">${num}</text>` : ''}
<rect width="${w}" height="${h}" fill="url(#vig${id})"/>
${title ? `<rect x="0" y="${h * (isPoster ? 0.58 : 0.42)}" width="${w}" height="${h * (isPoster ? 0.42 : 0.58)}" fill="url(#scrim${id})"/>
<rect x="${w - 20}" y="${baseY - fs * 1.02 - (lines.length - 1) * lineGap}" width="2" height="${fs * 1.02 + (lines.length - 1) * lineGap + (sub ? fs * 1.25 : 0)}" fill="#E4B45F" fill-opacity=".55"/>
${textBlock}${subEl}` : ''}
<rect width="${w}" height="${h}" filter="url(#grain${id})" opacity=".07"/>
</svg>`;
}

app.get('/art/:seed.svg', (req, res) => {
  const w = Math.min(1600, Math.max(64, Number(req.query.w) || 640));
  const h = Math.min(1600, Math.max(64, Number(req.query.h) || 360));
  const num = (req.query.n || '').toString().slice(0, 4);
  const title = (req.query.t || '').toString().slice(0, 60);
  const sub = (req.query.s || '').toString().slice(0, 40);
  res.set('Content-Type', 'image/svg+xml');
  res.set('Cache-Control', 'public, max-age=604800');
  res.send(artSVG(req.params.seed, w, h, { num, title, sub }));
});

/* ------------------------------ auth ------------------------------ */
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'missing_fields', message: 'أدخل اسم المستخدم وكلمة المرور.' });
  const u = D.db.prepare('SELECT * FROM users WHERE lower(username) = lower(?)').get(String(username).trim());
  if (!u || !D.verifyPassword(password, u.pass_hash)) {
    D.log(String(username).slice(0, 40), 'login_failed', '');
    return res.status(401).json({ error: 'bad_credentials', message: 'بيانات الدخول غير صحيحة.' });
  }
  if (u.status !== 'active') return res.status(403).json({ error: 'blocked', message: 'الحساب موقوف — تواصل مع الشبكة.' });
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + 30 * DAY).toISOString();
  D.db.prepare('INSERT INTO sessions(token,user_id,created_at,expires_at,ua) VALUES(?,?,?,?,?)')
    .run(token, u.id, nowISO(), exp, String(req.headers['user-agent'] || '').slice(0, 200));
  D.db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(nowISO(), u.id);
  D.log(u.username, 'login', '');
  save();
  const secure = (req.headers['x-forwarded-proto'] || req.protocol) === 'https';
  res.setHeader('Set-Cookie', `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}${secure ? '; Secure' : ''}`);
  res.json({ user: publicUser(u) });
});

app.post('/api/auth/logout', auth, (req, res) => {
  D.db.prepare('DELETE FROM sessions WHERE token = ?').run(req.session.token);
  save();
  res.setHeader('Set-Cookie', 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/me', auth, (req, res) => {
  res.json({
    user: publicUser(req.user),
    operator: {
      name: D.getSetting('operator_name', 'SIGNAL'),
      tagline: D.getSetting('operator_tagline', ''),
      logo: D.getSetting('operator_logo', ''),
      support_phone: D.getSetting('support_phone', ''),
      support_whatsapp: D.getSetting('support_whatsapp', ''),
    },
  });
});

/* ------------------------------ content ------------------------------ */
function nowPlaying(ch) {
  const shows = {
    'أخبار': ['نشرة الأخبار', 'موجز الساعة', 'تحليل الأحداث', 'لقاء خاص'],
    'رياضة': ['مباراة اليوم', 'استوديو التحليل', 'أهداف الأسبوع', 'بطولة الدوري'],
    'أفلام': ['سهرة السينما', 'فيلم الليلة', 'كلاسيكيات', 'عرض أول'],
    'دراما': ['مسلسل الساعة', 'حلقة جديدة', 'دراما بلس', 'ملخص الأسبوع'],
    'أطفال': ['صباح الخير', 'مغامرات', 'رسم وألوان', 'حكايات'],
    'وثائقي': ['عالم الحيوان', 'أعماق البحار', 'حضارات', 'رحلة حول الأرض'],
    'موسيقى': ['أغاني الصباح', 'كلاسيك', 'طرب', 'مباشر من الاستوديو'],
    'منوعات': ['برنامج المساء', 'ضيوف', 'تحديات', 'على الهواء'],
    'لايف ستايل': ['وصفات', 'بيت ومطبخ', 'رحلات', 'نصائح'],
  };
  const list = shows[ch.category] || shows['منوعات'];
  const slot = Math.floor(Date.now() / (30 * 60 * 1000)) + (ch.number || 0);
  return list[slot % list.length];
}

app.get('/api/channels', auth, requireActive, (req, res) => {
  const me = publicUser(req.user);
  const rows = D.db.prepare('SELECT * FROM channels WHERE active = 1 ORDER BY sort, number').all();
  const list = rows
    .filter((c) => me.role === 'admin' || !me.package || parseIds(c.package_ids).includes(me.package.id))
    .map((c) => ({
      id: c.id, name: c.name, number: c.number, category: c.category,
      logo: `/art/ch-${c.id}.svg?w=640&h=360&n=${c.number || ''}`,
      now: nowPlaying(c),
    }));
  const cats = ['الكل', ...Array.from(new Set(list.map((c) => c.category).filter(Boolean)))];
  res.json({ channels: list, categories: cats, total: list.length });
});

app.get('/api/library', auth, requireActive, (req, res) => {
  const me = publicUser(req.user);
  const type = req.query.type === 'series' ? 'series' : 'movie';
  const rows = D.db.prepare("SELECT * FROM library WHERE kind = 'vod' AND type = ? ORDER BY sort, id").all(type);
  const list = rows
    .filter((r) => me.role === 'admin' || !me.package || parseIds(r.package_ids).includes(me.package.id))
    .map((r) => ({
      id: r.id, type: r.type, title: r.title, year: r.year, genre: r.genre, rating: r.rating,
      duration: r.duration, description: r.description,
      poster: `/art/po-${r.id}.svg?w=400&h=600&n=${String(r.id).padStart(2, '0')}&t=${encodeURIComponent(r.title)}&s=${encodeURIComponent([r.year, r.genre].filter(Boolean).join(' · '))}`,
      backdrop: `/art/bd-${r.id}.svg?w=1200&h=675`,
      episodes: parseIds(r.episodes).length,
    }));
  res.json({ items: list });
});

app.get('/api/library/:id', auth, requireActive, (req, res) => {
  const r = D.db.prepare('SELECT * FROM library WHERE id = ?').get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: 'not_found' });
  const me = publicUser(req.user);
  if (me.role !== 'admin' && me.package && !parseIds(r.package_ids).includes(me.package.id)) {
    return res.status(403).json({ error: 'not_in_package', message: 'العمل ده مش ضمن باقتك.' });
  }
  res.json({
    item: {
      id: r.id, type: r.type, kind: r.kind, title: r.title, year: r.year, genre: r.genre, rating: r.rating,
      duration: r.duration, description: r.description, channel_name: r.channel_name,
      expires_at: r.expires_at, recorded_at: r.recorded_at,
      poster: `/art/po-${r.id}.svg?w=400&h=600&n=${String(r.id).padStart(2, '0')}&t=${encodeURIComponent(r.title)}&s=${encodeURIComponent([r.year, r.genre].filter(Boolean).join(' · '))}`,
      backdrop: `/art/bd-${r.id}.svg?w=1200&h=675`,
      episodes: JSON.parse(r.episodes || '[]'),
    },
  });
});

app.get('/api/recordings', auth, requireActive, (req, res) => {
  const me = publicUser(req.user);
  const rows = D.db.prepare("SELECT * FROM library WHERE kind = 'recording' ORDER BY recorded_at DESC").all();
  const list = rows
    .filter((r) => !r.expires_at || new Date(r.expires_at).getTime() > Date.now())
    .filter((r) => me.role === 'admin' || !me.package || parseIds(r.package_ids).includes(me.package.id))
    .map((r) => ({
      id: r.id, title: r.title, channel_name: r.channel_name, recorded_at: r.recorded_at, expires_at: r.expires_at,
      duration: r.duration, thumb: `/art/rc-${r.id}.svg?w=640&h=360&n=${encodeURIComponent((r.channel_name || '').slice(0, 2))}`,
    }));
  res.json({ items: list });
});

app.get('/api/stream/:kind/:id', auth, requireActive, (req, res) => {
  const { kind, id } = req.params;
  if (kind === 'channel') {
    const c = D.db.prepare('SELECT * FROM channels WHERE id = ?').get(Number(id));
    if (!c) return res.status(404).json({ error: 'not_found' });
    return res.json({ url: c.stream_url, title: c.name, live: true });
  }
  const r = D.db.prepare('SELECT * FROM library WHERE id = ?').get(Number(id));
  if (!r) return res.status(404).json({ error: 'not_found' });
  if (r.expires_at && new Date(r.expires_at).getTime() < Date.now()) {
    return res.status(410).json({ error: 'recording_expired', message: 'التسجيل ده اتمسح.' });
  }
  const ep = Number(req.query.ep || 0);
  const eps = JSON.parse(r.episodes || '[]');
  const url = eps.length && ep >= 0 && eps[ep] ? eps[ep].url : r.stream_url;
  res.json({ url, title: r.title, live: false });
});

/* ------------------------------ admin ------------------------------ */
app.get('/api/admin/stats', auth, adminOnly, (req, res) => {
  const users = D.db.prepare('SELECT * FROM users WHERE role = ?').all('user').map(publicUser);
  const active = users.filter((u) => u.active).length;
  const expiring = users.filter((u) => u.days_left !== null && u.days_left > 0 && u.days_left <= 7);
  res.json({
    counts: {
      users: users.length, active, expired: users.length - active,
      channels: D.db.prepare('SELECT COUNT(*) c FROM channels').get().c,
      library: D.db.prepare("SELECT COUNT(*) c FROM library WHERE kind = 'vod'").get().c,
      recordings: D.db.prepare("SELECT COUNT(*) c FROM library WHERE kind = 'recording'").get().c,
    },
    expiring: expiring.slice(0, 6),
    source: {
      type: D.getSetting('source_type', ''), url: D.getSetting('source_url', ''),
      username: D.getSetting('source_username', ''),
      has_password: Boolean(D.getSetting('source_password_enc', '')),
      last_sync: D.getSetting('source_last_sync', ''),
    },
  });
});

app.get('/api/admin/users', auth, adminOnly, (req, res) => {
  const rows = D.db.prepare('SELECT * FROM users ORDER BY id').all();
  res.json({ users: rows.map(publicUser) });
});

function makeUsername() {
  let n = 0;
  do {
    n = 1000000 + Math.floor(Math.random() * 8999999);
  } while (D.db.prepare('SELECT 1 FROM users WHERE username = ?').get(String(n)));
  return String(n);
}

app.post('/api/admin/users', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const username = (b.username || makeUsername()).toString().trim();
  if (D.db.prepare('SELECT 1 FROM users WHERE lower(username) = lower(?)').get(username)) {
    return res.status(409).json({ error: 'exists', message: 'اسم المستخدم موجود بالفعل.' });
  }
  const generated = !b.password;
  const password = b.password || crypto.randomBytes(6).toString('hex');
  const days = Number(b.days || 30);
  const expires = b.expires_at || new Date(Date.now() + days * DAY).toISOString();
  const r = D.db.prepare('INSERT INTO users(username,pass_hash,name,role,package_id,expires_at,status,created_at,note) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(username, D.hashPassword(password), b.name || '', 'user', Number(b.package_id || 1), expires, 'active', nowISO(), b.note || '');
  D.log(req.user.username, 'user_create', username);
  save();
  res.json(Object.assign(
    { user: publicUser(D.db.prepare('SELECT * FROM users WHERE id = ?').get(Number(r.lastInsertRowid))) },
    generated ? { password } : {}
  ));
});

app.patch('/api/admin/users/:id', auth, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const u = D.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  const b = req.body || {};
  const fields = [];
  const vals = [];
  for (const k of ['name', 'note', 'status']) if (b[k] !== undefined) { fields.push(k + ' = ?'); vals.push(b[k]); }
  if (b.package_id !== undefined) { fields.push('package_id = ?'); vals.push(Number(b.package_id)); }
  if (b.expires_at !== undefined) { fields.push('expires_at = ?'); vals.push(b.expires_at || null); }
  if (b.username !== undefined && b.username !== u.username) {
    if (D.db.prepare('SELECT 1 FROM users WHERE lower(username) = lower(?) AND id <> ?').get(String(b.username), id)) {
      return res.status(409).json({ error: 'exists', message: 'اسم المستخدم موجود بالفعل.' });
    }
    fields.push('username = ?'); vals.push(String(b.username).trim());
  }
  let newPassword = null;
  if (b.password) { newPassword = String(b.password); fields.push('pass_hash = ?'); vals.push(D.hashPassword(newPassword)); }
  if (!fields.length) return res.json({ user: publicUser(u) });
  vals.push(id);
  D.db.prepare('UPDATE users SET ' + fields.join(', ') + ' WHERE id = ?').run(...vals);
  D.log(req.user.username, 'user_update', String(id));
  save();
  res.json({ user: publicUser(D.db.prepare('SELECT * FROM users WHERE id = ?').get(id)), password_changed: Boolean(newPassword) });
});

app.post('/api/admin/users/:id/renew', auth, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const u = D.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  const days = Number((req.body || {}).days || 30);
  const base = u.expires_at && new Date(u.expires_at).getTime() > Date.now() ? new Date(u.expires_at).getTime() : Date.now();
  const expires = new Date(base + days * DAY).toISOString();
  D.db.prepare('UPDATE users SET expires_at = ?, status = ? WHERE id = ?').run(expires, 'active', id);
  D.log(req.user.username, 'user_renew', id + ' +' + days + 'd');
  save();
  res.json({ user: publicUser(D.db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
});

app.delete('/api/admin/users/:id', auth, adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const u = D.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ error: 'not_found' });
  if (u.role === 'admin') return res.status(400).json({ error: 'cannot_delete_admin' });
  D.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  D.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  D.log(req.user.username, 'user_delete', String(id));
  save();
  res.json({ ok: true });
});

/* packages */
app.get('/api/admin/packages', auth, adminOnly, (req, res) => {
  res.json({ packages: D.db.prepare('SELECT * FROM packages ORDER BY sort, id').all() });
});
app.post('/api/admin/packages', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const r = D.db.prepare('INSERT INTO packages(name,price,note,sort) VALUES(?,?,?,?)').run(b.name || 'باقة', b.price || '', b.note || '', Number(b.sort || 0));
  save();
  res.json({ package: D.db.prepare('SELECT * FROM packages WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/admin/packages/:id', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  D.db.prepare('UPDATE packages SET name = COALESCE(?,name), price = COALESCE(?,price), note = COALESCE(?,note), sort = COALESCE(?,sort) WHERE id = ?')
    .run(b.name ?? null, b.price ?? null, b.note ?? null, b.sort ?? null, Number(req.params.id));
  save();
  res.json({ ok: true });
});
app.delete('/api/admin/packages/:id', auth, adminOnly, (req, res) => {
  D.db.prepare('DELETE FROM packages WHERE id = ?').run(Number(req.params.id));
  save();
  res.json({ ok: true });
});

/* channel health */
const CATEGORIES = ['أخبار','رياضة','أفلام','دراما','أطفال','وثائقي','موسيقى','لايف ستايل','منوعات'];

async function checkStream(url) {
  if (!url || !/^https?:\/\//i.test(url)) return { ok: false, note: 'رابط غير صالح' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(url, {
      headers: { Range: 'bytes=0-4096', 'User-Agent': 'SignalApp/1.0' },
      signal: ctrl.signal, redirect: 'follow',
    });
    if (!r.ok && r.status !== 206) return { ok: false, note: 'HTTP ' + r.status };
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    const buf = await r.arrayBuffer();
    const head = Buffer.from(buf).toString('utf8').slice(0, 400);
    if (/mpegurl|m3u/i.test(ct) || /\.m3u8($|\?)/i.test(url)) {
      if (!head.includes('#EXTM3U')) return { ok: false, note: 'الملف مش قائمة تشغيل صحيحة' };
      return { ok: true, note: 'm3u8' };
    }
    if (!buf.byteLength) return { ok: false, note: 'مفيش بيانات من السيرفر' };
    return { ok: true, note: ct.split(';')[0] || 'stream' };
  } catch (e) {
    return { ok: false, note: e.name === 'AbortError' ? 'مفيش رد من السيرفر (timeout)' : 'تعذّر الاتصال بالرابط' };
  } finally {
    clearTimeout(timer);
  }
}
function saveHealth(id, res) {
  D.db.prepare('UPDATE channels SET health = ?, health_note = ?, health_checked_at = ? WHERE id = ?')
    .run(res.ok ? 'ok' : 'fail', res.note || '', nowISO(), id);
}

/* channels */
app.get('/api/admin/channels', auth, adminOnly, (req, res) => {
  const rows = D.db.prepare('SELECT * FROM channels ORDER BY sort, number').all();
  res.json({ channels: rows.map((c) => ({ ...c, package_ids: parseIds(c.package_ids) })) });
});
app.post('/api/admin/channels', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const number = Number(b.number) || (D.db.prepare('SELECT COALESCE(MAX(number),0)+1 n FROM channels').get().n);
  const r = D.db.prepare('INSERT INTO channels(name,number,category,stream_url,package_ids,active,sort,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(b.name || 'قناة جديدة', number, b.category || 'منوعات', b.stream_url || '', JSON.stringify(b.package_ids || [1]), b.active === false ? 0 : 1, number, nowISO());
  D.log(req.user.username, 'channel_create', b.name || '');
  save();
  res.json({ channel: D.db.prepare('SELECT * FROM channels WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/admin/channels/:id', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const cur = D.db.prepare('SELECT * FROM channels WHERE id = ?').get(Number(req.params.id));
  if (!cur) return res.status(404).json({ error: 'not_found' });
  D.db.prepare('UPDATE channels SET name=?, number=?, category=?, stream_url=?, package_ids=?, active=?, sort=? WHERE id = ?').run(
    b.name ?? cur.name, b.number ?? cur.number, b.category ?? cur.category,
    b.stream_url ?? cur.stream_url, b.package_ids ? JSON.stringify(b.package_ids) : cur.package_ids,
    b.active === undefined ? cur.active : (b.active ? 1 : 0), b.sort ?? cur.sort, cur.id);
  save();
  res.json({ ok: true });
});
app.post('/api/admin/channels/bulk', auth, adminOnly, async (req, res) => {
  const raw = String((req.body || {}).text || '');
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return res.status(400).json({ error: 'empty', message: 'الصق سطور القنوات الأول.' });
  if (lines.length > 300) return res.status(400).json({ error: 'too_many', message: 'الحد الأقصى ٣٠٠ سطر في المرة.' });
  const nextNum = Number(D.db.prepare('SELECT COALESCE(MAX(number),0) n FROM channels').get().n) + 1;
  const ins = D.db.prepare('INSERT INTO channels(name,number,category,stream_url,package_ids,active,sort,created_at,health) VALUES(?,?,?,?,?,1,?,?,?)');
  let added = 0;
  const failed = [];
  const created = [];
  const parsePkgs = (v) => (v ? v.split(/[,\s]+/).map(Number).filter(Boolean) : [1, 2]);
  lines.forEach((line, i) => {
    const parts = line.split('|').map((x) => x.trim());
    const name = parts[0] || '';
    const url = parts[1] || '';
    const p2 = parts[2] || '';
    const p3 = parts[3] || '';
    let pkgs = [1, 2];
    let category = 'منوعات';
    if (p3) {
      pkgs = parsePkgs(p2);
      category = CATEGORIES.includes(p3) ? p3 : 'منوعات';
    } else if (p2 && CATEGORIES.includes(p2)) {
      category = p2;
    } else {
      pkgs = parsePkgs(p2);
    }
    if (!name) return failed.push({ line: i + 1, text: line, reason: 'اسم القناة فاضي' });
    if (!url) return failed.push({ line: i + 1, text: line, reason: 'مفيش رابط بث' });
    if (!/^https?:\/\//i.test(url)) return failed.push({ line: i + 1, text: line, reason: 'الرابط لازم يبدأ بـ http أو https' });
    if (D.db.prepare('SELECT 1 FROM channels WHERE lower(name) = lower(?)').get(name)) {
      return failed.push({ line: i + 1, text: line, reason: 'الاسم موجود بالفعل' });
    }
    const r = ins.run(name, nextNum + added, category, url, JSON.stringify(pkgs.length ? pkgs : [1, 2]), nextNum + added, nowISO(), 'unknown');
    added++;
    created.push({ id: Number(r.lastInsertRowid), url });
  });
  D.log(req.user.username, 'channels_bulk', added + ' added / ' + failed.length + ' failed');
  save();
  // check the new links in the background so the admin sees real status
  (async () => {
    for (const c of created) {
      const out = await checkStream(c.url);
      saveHealth(c.id, out);
    }
    D.bumpRev(); save();
  })().catch(() => {});
  res.json({ added, failed });
});

app.post('/api/admin/channels/check', auth, adminOnly, async (req, res) => {
  const rows = D.db.prepare('SELECT id, stream_url FROM channels ORDER BY sort, number').all();
  const ids = (req.body || {}).id ? rows.filter((r) => r.id === Number(req.body.id)) : rows.slice(0, 80);
  const results = { ok: 0, fail: 0, total: ids.length };
  const queue = ids.slice();
  const workers = Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const c = queue.shift();
      const out = await checkStream(c.stream_url);
      saveHealth(c.id, out);
      if (out.ok) results.ok++; else results.fail++;
    }
  });
  await Promise.all(workers);
  D.bumpRev(); save();
  D.log(req.user.username, 'channels_check', results.ok + '/' + results.total);
  res.json(results);
});

app.delete('/api/admin/channels/:id', auth, adminOnly, (req, res) => {
  D.db.prepare('DELETE FROM channels WHERE id = ?').run(Number(req.params.id));
  D.log(req.user.username, 'channel_delete', req.params.id);
  save();
  res.json({ ok: true });
});

/* library */
app.get('/api/admin/library', auth, adminOnly, (req, res) => {
  const rows = D.db.prepare("SELECT * FROM library WHERE kind = 'vod' ORDER BY type, sort, id").all();
  res.json({ items: rows.map((r) => ({ ...r, package_ids: parseIds(r.package_ids), episodes: JSON.parse(r.episodes || '[]') })) });
});
app.post('/api/admin/library', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const r = D.db.prepare(`INSERT INTO library(type,title,description,year,genre,rating,duration,stream_url,poster,backdrop,episodes,package_ids,kind,sort,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?, 'vod', ?, ?)`).run(
    b.type === 'series' ? 'series' : 'movie', b.title || 'عمل جديد', b.description || '', b.year || '', b.genre || '',
    b.rating || '', b.duration || '', b.stream_url || '', 'art:' + Date.now(), 'art:' + Date.now(),
    JSON.stringify(b.episodes || []), JSON.stringify(b.package_ids || [1]), Number(b.sort || 0), nowISO());
  D.log(req.user.username, 'library_create', b.title || '');
  save();
  res.json({ item: D.db.prepare('SELECT * FROM library WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.patch('/api/admin/library/:id', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const cur = D.db.prepare('SELECT * FROM library WHERE id = ?').get(Number(req.params.id));
  if (!cur) return res.status(404).json({ error: 'not_found' });
  D.db.prepare('UPDATE library SET title=?, description=?, year=?, genre=?, rating=?, duration=?, stream_url=?, episodes=?, package_ids=?, sort=? WHERE id = ?').run(
    b.title ?? cur.title, b.description ?? cur.description, b.year ?? cur.year, b.genre ?? cur.genre,
    b.rating ?? cur.rating, b.duration ?? cur.duration, b.stream_url ?? cur.stream_url,
    b.episodes ? JSON.stringify(b.episodes) : cur.episodes,
    b.package_ids ? JSON.stringify(b.package_ids) : cur.package_ids, b.sort ?? cur.sort, cur.id);
  save();
  res.json({ ok: true });
});
app.delete('/api/admin/library/:id', auth, adminOnly, (req, res) => {
  D.db.prepare('DELETE FROM library WHERE id = ?').run(Number(req.params.id));
  save();
  res.json({ ok: true });
});

/* recordings */
app.get('/api/admin/recordings', auth, adminOnly, (req, res) => {
  const rows = D.db.prepare("SELECT * FROM library WHERE kind = 'recording' ORDER BY id DESC").all();
  res.json({ items: rows.map((r) => ({ ...r, package_ids: parseIds(r.package_ids) })) });
});
app.post('/api/admin/recordings', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const expires = b.expires_at || new Date(Date.now() + Number(b.keep_hours || 24) * 3600000).toISOString();
  const r = D.db.prepare(`INSERT INTO library(type,title,description,channel_name,recorded_at,expires_at,stream_url,poster,backdrop,package_ids,kind,sort,created_at)
    VALUES('movie',?,?,?,?,?,?,?,?,?, 'recording', 0, ?)`).run(
    b.title || 'تسجيل', b.description || '', b.channel_name || '', b.recorded_at || nowISO(), expires,
    b.stream_url || '', 'art:' + Date.now(), 'art:' + Date.now(), JSON.stringify(b.package_ids || [1]), nowISO());
  save();
  res.json({ item: D.db.prepare('SELECT * FROM library WHERE id = ?').get(Number(r.lastInsertRowid)) });
});
app.delete('/api/admin/recordings/:id', auth, adminOnly, (req, res) => {
  D.db.prepare('DELETE FROM library WHERE id = ?').run(Number(req.params.id));
  save();
  res.json({ ok: true });
});

/* settings + source */
app.get('/api/admin/settings', auth, adminOnly, (req, res) => {
  const encPw = D.getSetting('source_password_enc', '');
  const pw = D.decrypt(encPw);
  res.json({
    settings: {
      operator_name: D.getSetting('operator_name', 'SIGNAL'),
      operator_tagline: D.getSetting('operator_tagline', ''),
      support_phone: D.getSetting('support_phone', ''),
      support_whatsapp: D.getSetting('support_whatsapp', ''),
      source_type: D.getSetting('source_type', ''),
      source_url: D.getSetting('source_url', ''),
      source_username: D.getSetting('source_username', ''),
      source_password_masked: D.mask(pw),
      has_password: Boolean(pw),
      source_last_sync: D.getSetting('source_last_sync', ''),
    },
    backup: { enabled: sync.enabled, rev: D.getRev() },
  });
});

app.put('/api/admin/settings', auth, adminOnly, (req, res) => {
  const b = req.body || {};
  const plain = ['operator_name', 'operator_tagline', 'support_phone', 'support_whatsapp', 'source_type', 'source_url', 'source_username'];
  for (const k of plain) if (b[k] !== undefined) D.setSetting(k, String(b[k]).trim());
  if (b.source_password) {
    D.setSetting('source_password_enc', D.encrypt(String(b.source_password)));
    D.log(req.user.username, 'source_password_set', '');
  }
  if (b.clear_password) {
    D.setSetting('source_password_enc', '');
    D.log(req.user.username, 'source_password_clear', '');
  }
  D.bumpRev();
  save();
  res.json({ ok: true });
});

function sourceCfg() {
  return {
    type: D.getSetting('source_type', ''),
    url: D.getSetting('source_url', '').replace(/\/+$/, ''),
    username: D.getSetting('source_username', ''),
    password: D.decrypt(D.getSetting('source_password_enc', '')),
  };
}

async function xtreamCall(cfg, params) {
  const qs = new URLSearchParams({ username: cfg.username, password: cfg.password, ...params });
  const url = `${cfg.url}/player_api.php?${qs.toString()}`;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'SignalApp/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return j;
  } finally { clearTimeout(t); }
}

app.post('/api/admin/source/test', auth, adminOnly, async (req, res) => {
  const cfg = sourceCfg();
  if (!cfg.url || !cfg.username || !cfg.password) return res.status(400).json({ error: 'missing_source', message: 'أكمل بيانات المصدر الأول.' });
  try {
    if (cfg.type === 'm3u') {
      const r = await fetch(cfg.url, { headers: { 'User-Agent': 'SignalApp/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const text = await r.text();
      const count = (text.match(/#EXTINF/g) || []).length;
      return res.json({ ok: true, kind: 'm3u', channels: count });
    }
    const info = await xtreamCall(cfg, {});
    if (!info || !info.user_info) throw new Error('رد غير متوقع من السيرفر');
    if (String(info.user_info.auth) === '0') throw new Error('بيانات المصدر غير صحيحة');
    return res.json({
      ok: true, kind: 'xtream',
      account: {
        status: info.user_info.status, expires: info.user_info.exp_date,
        connections: info.user_info.max_connections, active: info.user_info.active_cons,
      },
    });
  } catch (e) {
    return res.status(502).json({ error: 'source_failed', message: 'تعذّر الاتصال بالمصدر: ' + safeErr(e, cfg) });
  }
});

function parseM3U(text) {
  const out = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('#EXTINF')) continue;
    const name = (line.split(',').pop() || '').trim();
    const logo = (line.match(/tvg-logo="([^"]*)"/) || [])[1] || '';
    const group = (line.match(/group-title="([^"]*)"/) || [])[1] || 'منوعات';
    const num = (line.match(/tvg-chno="([^"]*)"/) || [])[1];
    let j = i + 1;
    while (j < lines.length && (!lines[j] || lines[j].startsWith('#'))) j++;
    const url = (lines[j] || '').trim();
    if (url) out.push({ name, logo, group, url, number: num ? Number(num) : null });
  }
  return out;
}

app.post('/api/admin/source/sync', auth, adminOnly, async (req, res) => {
  const cfg = sourceCfg();
  if (!cfg.url) return res.status(400).json({ error: 'missing_source', message: 'أكمل بيانات المصدر الأول.' });
  try {
    let addedChannels = 0, addedVod = 0, addedSeries = 0;

    if (cfg.type === 'm3u') {
      const r = await fetch(cfg.url, { headers: { 'User-Agent': 'SignalApp/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = parseM3U(await r.text());
      D.db.prepare("DELETE FROM channels WHERE ext_id LIKE 'm3u:%'").run();
      const ins = D.db.prepare('INSERT INTO channels(name,number,category,logo,stream_url,package_ids,active,sort,ext_id,created_at) VALUES(?,?,?,?,?,?,1,?,?,?)');
      items.forEach((it, i) => {
        ins.run(it.name, it.number || i + 1, it.group, it.logo, it.url, '[1,2]', i + 1, 'm3u:' + i, nowISO());
        addedChannels++;
      });
    } else {
      const [liveCats, live, vod, seriesList] = await Promise.all([
        xtreamCall(cfg, { action: 'get_live_categories' }).catch(() => []),
        xtreamCall(cfg, { action: 'get_live_streams' }).catch(() => []),
        xtreamCall(cfg, { action: 'get_vod_streams' }).catch(() => []),
        xtreamCall(cfg, { action: 'get_series' }).catch(() => []),
      ]);
      const catName = {};
      (Array.isArray(liveCats) ? liveCats : []).forEach((c) => { catName[c.category_id] = c.category_name; });

      D.db.prepare("DELETE FROM channels WHERE ext_id LIKE 'xt:%'").run();
      const ins = D.db.prepare('INSERT INTO channels(name,number,category,logo,stream_url,package_ids,active,sort,ext_id,created_at) VALUES(?,?,?,?,?,?,1,?,?,?)');
      (Array.isArray(live) ? live : []).forEach((c, i) => {
        const url = `${cfg.url}/live/${encodeURIComponent(cfg.username)}/${encodeURIComponent(cfg.password)}/${c.stream_id}.m3u8`;
        ins.run(c.name, Number(c.num) || i + 1, catName[c.category_id] || 'منوعات', c.stream_icon || '', url, '[1,2]', i + 1, 'xt:' + c.stream_id, nowISO());
        addedChannels++;
      });

      D.db.prepare("DELETE FROM library WHERE ext_id LIKE 'xtv:%'").run();
      const insV = D.db.prepare(`INSERT INTO library(type,title,description,year,genre,rating,duration,stream_url,poster,backdrop,package_ids,kind,sort,ext_id,created_at)
        VALUES('movie',?,?,?,?,?,?,?,?,?,'[1,2]','vod',?,?,?)`);
      (Array.isArray(vod) ? vod : []).slice(0, 400).forEach((m, i) => {
        const ext = m.container_extension || 'mp4';
        const url = `${cfg.url}/movie/${encodeURIComponent(cfg.username)}/${encodeURIComponent(cfg.password)}/${m.stream_id}.${ext}`;
        insV.run(m.name, (m.plot || '').slice(0, 600), (m.year || '').toString(), '', m.rating || '', '', url, m.stream_icon || '', m.stream_icon || '', i + 1, 'xtv:' + m.stream_id, nowISO());
        addedVod++;
      });

      D.db.prepare("DELETE FROM library WHERE ext_id LIKE 'xts:%'").run();
      const insS = D.db.prepare(`INSERT INTO library(type,title,description,year,genre,rating,duration,stream_url,poster,backdrop,episodes,package_ids,kind,sort,ext_id,created_at)
        VALUES('series',?,?,?,?,?,?,?,?,?,?,'[1,2]','vod',?,?,?)`);
      const seriesArr = Array.isArray(seriesList) ? seriesList.slice(0, 200) : [];
      for (const s of seriesArr) {
        let eps = [];
        try {
          const info = await xtreamCall(cfg, { action: 'get_series_info', series_id: s.series_id });
          const seasons = info && info.episodes ? Object.values(info.episodes).flat() : [];
          eps = seasons.map((e, idx) => ({
            title: e.title || ('الحلقة ' + (e.episode_num || idx + 1)),
            duration: e.info && e.info.duration ? e.info.duration : '',
            url: `${cfg.url}/series/${encodeURIComponent(cfg.username)}/${encodeURIComponent(cfg.password)}/${e.id}.${e.container_extension || 'mp4'}`,
          }));
        } catch (e) { eps = []; }
        insS.run(s.name, (s.plot || '').slice(0, 600), (s.releaseDate || '').slice(0, 4), s.genre || '', s.rating || '',
          eps.length ? eps.length + ' حلقات' : '', '', s.cover || '', s.cover || '', JSON.stringify(eps), seriesArr.indexOf(s) + 1, 'xts:' + s.series_id, nowISO());
        addedSeries++;
      }
    }

    D.setSetting('source_last_sync', nowISO());
    D.bumpRev();
    save();
    D.log(req.user.username, 'source_sync', `${addedChannels}/${addedVod}/${addedSeries}`);
    res.json({ ok: true, channels: addedChannels, movies: addedVod, series: addedSeries });
  } catch (e) {
    res.status(502).json({ error: 'sync_failed', message: 'المزامنة فشلت: ' + safeErr(e, sourceCfg()) });
  }
});

app.post('/api/admin/backup', auth, adminOnly, async (req, res) => {
  if (!sync.enabled) return res.status(400).json({ error: 'backup_off', message: 'النسخ الاحتياطي غير مُهيّأ على السيرفر.' });
  const r = await sync.pushSnapshot();
  res.json(r);
});

app.get('/api/admin/logs', auth, adminOnly, (req, res) => {
  res.json({ logs: D.db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 60').all() });
});

/* ------------------------------ static + boot ------------------------------ */
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  setHeaders(res, filePath) {
    if (/\.(png|svg|ico|webmanifest)$/i.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=86400');
    else res.setHeader('Cache-Control', 'no-cache');
  },
}));
app.get('/healthz', (req, res) => res.json({ ok: true, rev: D.getRev() }));
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function boot() {
  const restored = await sync.restoreNewest().catch((e) => ({ restored: false, reason: safeErr(e) }));
  if (restored.restored) console.log('[boot] restored snapshot rev', restored.remoteRev);
  if (D.isEmpty()) {
    seed();
    console.log('[boot] seeded demo data');
  }
  app.listen(PORT, () => console.log('listening on ' + PORT));
}

boot();
