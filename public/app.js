'use strict';
/* SIGNAL — subscriber app */

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const I = {
  tv: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M8 2.8 12 6l4-3.2"/></svg>',
  rec: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none"/></svg>',
  grid: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>',
  user: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.3-3.6 4.2-5.4 7.5-5.4s6.2 1.8 7.5 5.4"/></svg>',
  search: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2c0-.8.9-1.3 1.6-.9l9 6.1c.6.4.6 1.3 0 1.7l-9 6.1c-.7.4-1.6-.1-1.6-.9z"/></svg>',
  pause: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  fwd: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 8-8"/><path d="M12 1.5 8.5 5 12 8.5"/></svg>',
  full: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9"/><path d="M20 9V5.5A1.5 1.5 0 0 0 18.5 4H15"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20H9"/><path d="M20 15v3.5A1.5 1.5 0 0 1 18.5 20H15"/></svg>',
  vol: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3L12 5v14L7 14.5H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
  gear: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/></svg>',
  download: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>',
  logout: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8"/><path d="m17 8 4 4-4 4"/><path d="M21 12H9"/></svg>',
  shield: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/></svg>',
  film: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 4.5v15M17 4.5v15M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/></svg>',
  wifi: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9a13 13 0 0 1 17 0"/><path d="M6.5 12.4a8.6 8.6 0 0 1 11 0"/><path d="M9.5 15.8a4.2 4.2 0 0 1 5 0"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/></svg>',
};

const state = { me: null, operator: { name: 'SIGNAL', tagline: '' }, route: '', channels: [], installEvent: null };

/* ------------------------------ api ------------------------------ */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (res.status === 401) {
    if (state.route !== 'login') { state.me = null; location.hash = '#/login'; }
    throw Object.assign(new Error('unauth'), { status: 401, data });
  }
  if (!res.ok) throw Object.assign(new Error((data && (data.message || data.error)) || 'error'), { status: res.status, data });
  return data;
}

/* ------------------------------ ui bits ------------------------------ */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function brandMark(size = 30) {
  return `<svg class="brand-mark" viewBox="0 0 40 40" fill="none" style="width:${size}px;height:${size}px">
    <rect x="1" y="1" width="38" height="38" rx="11" stroke="url(#bg1)" stroke-opacity=".5"/>
    <path d="M12 26.5a8 8 0 0 1 0-13" stroke="#E4B45F" stroke-width="2" stroke-linecap="round"/>
    <path d="M16.5 23.4a3.8 3.8 0 0 1 0-6.8" stroke="#F5D9A6" stroke-width="2" stroke-linecap="round"/>
    <circle cx="24.5" cy="20" r="4.2" fill="url(#bg2)"/>
    <defs>
      <linearGradient id="bg1" x1="0" y1="0" x2="40" y2="40"><stop stop-color="#E4B45F"/><stop offset="1" stop-color="#E4B45F" stop-opacity="0"/></linearGradient>
      <linearGradient id="bg2" x1="20" y1="15" x2="29" y2="25"><stop stop-color="#F5D9A6"/><stop offset="1" stop-color="#D9A24A"/></linearGradient>
    </defs>
  </svg>`;
}

function topbar(active) {
  const me = state.me;
  const initials = (me && (me.name || me.username) || 'S').trim().slice(0, 1);
  const pkg = me && me.package ? me.package.name : '';
  const days = me ? me.days_left : null;
  return `<header class="topbar">
    <div class="right">
      <div class="brand">${brandMark(28)}<div class="wordmark">${esc(state.operator.name || 'SIGNAL')}<small>${esc(state.operator.tagline || 'شبكة البث')}</small></div></div>
    </div>
    <div class="right" style="gap:8px">
      ${pkg ? `<span class="pill">${esc(pkg)}</span>` : ''}
      ${days !== null && days !== undefined ? `<span class="pill ${days > 7 ? 'gold' : 'danger'}"><span class="dot"></span>${days > 0 ? days + ' يوم' : 'منتهي'}</span>` : ''}
      <a href="#/account" class="avatar">${esc(initials)}</a>
    </div>
  </header>`;
}

function tabbar(active) {
  const items = [
    ['live', 'مباشر', I.tv, '#/live'],
    ['recordings', 'التسجيلات', I.rec, '#/recordings'],
    ['library', 'المكتبة', I.grid, '#/library'],
    ['account', 'حسابي', I.user, '#/account'],
  ];
  return `<nav class="tabbar"><div class="tabbar-inner">
    ${items.map(([k, label, icon, href]) => `<a class="tab ${active === k ? 'active' : ''}" href="${href}">${icon}<span>${label}</span></a>`).join('')}
  </div></nav>`;
}

function emptyState(icon, title, sub) {
  return `<div class="empty">${icon}<h3>${esc(title)}</h3><p>${esc(sub)}</p></div>`;
}

function renewModal() {
  const op = state.operator;
  const wa = (op.support_whatsapp || '').replace(/[^\d]/g, '');
  const phone = (op.support_phone || '').replace(/[^\d+]/g, '');
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg" id="renew-bg"><div class="modal">
    <h3>انتهى اشتراكك</h3>
    <p>لازم تجديد الاشتراك عشان تشغّل القنوات والمكتبة. جرّب تفتح التطبيق بعد التجديد وهتلاقي كل حاجة اشتغلت لوحدها.</p>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${wa ? `<a class="btn gold block" href="https://wa.me/${wa}" target="_blank" rel="noopener">تجديد الاشتراك — واتساب</a>` : ''}
      ${phone ? `<a class="btn block" href="tel:${phone}">اتصل بالشبكة</a>` : ''}
      ${!wa && !phone ? `<div class="alert warn">تواصل مع الشبكة لتجديد الاشتراك.</div>` : ''}
    </div>
    <div class="modal-actions"><button class="btn ghost" id="renew-close">إغلاق</button></div>
  </div></div>`;
  $('#renew-close').onclick = () => { root.innerHTML = ''; };
  $('#renew-bg').onclick = (e) => { if (e.target.id === 'renew-bg') root.innerHTML = ''; };
}

/* ------------------------------ screens ------------------------------ */
function loginScreen(err) {
  document.body.classList.remove('player-open');
  return `<div class="login">
    <div class="login-bg"><img src="/art/login.svg?w=900&h=1600" alt=""></div>
    <div class="login-inner">
      <div class="login-top">
        ${brandMark(34)}
        <div class="wordmark" style="font-size:15px">${esc((state.operator.name || 'SIGNAL').toUpperCase())}<small>${esc(state.operator.tagline || 'شبكة البث')}</small></div>
      </div>
      <div class="login-mid">
      <div class="login-hero">
        <div class="kicker">بث مباشر · مكتبة · اشتراك</div>
        <h2>كل قنواتك،<br>في مكان واحد.</h2>
        <p>ادخل بحساب اشتراكك عشان تشوف كل قنوات الباقة والأفلام.</p>
      </div>
      <form id="login-form">
        ${err ? `<div class="alert err">${esc(err)}</div>` : ''}
        <div class="field"><label>اسم المستخدم</label><input id="u" name="username" autocomplete="username" inputmode="text" placeholder="رقم الاشتراك أو اسم المستخدم" required></div>
        <div class="field"><label>كلمة المرور</label><input id="p" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required></div>
        <button class="btn gold block" type="submit" style="margin-top:6px;padding:14px">دخول</button>
      </form>
      </div>
      <div class="login-foot">حسابك بيتجدد من الشبكة · لو نسيت بياناتك تواصل مع الدعم</div>
    </div>
  </div>`;
}

function channelCard(c) {
  return `<article class="ch-card" data-channel="${c.id}">
    <div class="ch-thumb">
      <img src="${c.logo}" alt="" loading="lazy">
      <span class="ch-num">${String(c.number || '').padStart(2, '0')}</span>
      <span class="live ch-live"><span class="dot"></span>مباشر</span>
    </div>
    <div class="ch-body">
      <h3 class="ch-name">${esc(c.name)}</h3>
      <p class="ch-now">${esc(c.now)}</p>
    </div>
  </article>`;
}

async function liveScreen() {
  const data = await api('/api/channels');
  state.channels = data.channels;
  const feat = data.channels[0];
  const cats = data.categories;
  const app = $('#app');
  app.innerHTML = `<div class="shell">
    ${topbar('live')}
    <div class="content">
      <h1 class="page-title">البث المباشر</h1>
      <p class="page-sub">${data.total} قناة في باقتك — كلها شغالة على سيرفر الشبكة.</p>
      ${feat ? `<div class="hero" data-channel="${feat.id}">
        <div class="hero-media">
          <img src="${feat.logo.replace('w=640&h=360', 'w=900&h=506')}" alt="">
          <span class="corner tl"></span><span class="corner tr"></span>
          <div class="hero-body">
            <div class="hero-kicker"><span class="live"><span class="dot"></span>مباشر الآن</span><span class="pill">${esc(feat.category || '')}</span></div>
            <h2 class="hero-title">${esc(feat.name)}</h2>
            <p class="hero-now">${esc(feat.now)}</p>
            <div class="hero-actions"><button class="btn gold" data-channel="${feat.id}">${I.play}<span>شاهد الآن</span></button></div>
          </div>
        </div>
      </div>` : ''}
      <div class="search">${I.search}<input id="q" placeholder="دوّر على قناة" autocomplete="off"></div>
      <div class="chips" id="cats">${cats.map((c, i) => `<button class="chip ${i === 0 ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="sec"><h2>كل القنوات</h2><span class="meta" id="chcount">${data.total} CH</span></div>
      <div class="grid" id="chgrid">${data.channels.map(channelCard).join('')}</div>
    </div>
    ${tabbar('live')}
  </div>`;

  let cat = 'الكل';
  let q = '';
  const apply = () => {
    const list = state.channels.filter((c) => (cat === 'الكل' || c.category === cat) && (!q || c.name.includes(q) || (c.now || '').includes(q)));
    $('#chgrid').innerHTML = list.length ? list.map(channelCard).join('') : emptyState(I.tv, 'مفيش قنوات مطابقة', 'جرّب كلمة تانية أو صنف مختلف.');
    $('#chcount').textContent = list.length + ' CH';
  };
  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    cat = b.dataset.cat;
    $('#cats').querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === b));
    apply();
  });
  $('#q').addEventListener('input', (e) => { q = e.target.value.trim(); apply(); });
}

function expiredScreen() {
  const me = state.me || {};
  const op = state.operator || {};
  const wa = (op.support_whatsapp || '').replace(/[^\d]/g, '');
  const phone = (op.support_phone || '').replace(/[^\d+]/g, '');
  $('#app').innerHTML = `<div class="shell">
    ${topbar('')}
    <div class="content">
      <div class="acct-card" style="margin-top:10px;text-align:center;padding:28px 18px">
        <div style="display:grid;place-items:center;margin-bottom:14px;color:#FF8A8A"><span style="display:block;width:44px;height:44px">${I.shield.replace('class="i"', 'style="width:44px;height:44px"')}</span></div>
        <div style="font-family:var(--mono);font-size:10px;letter-spacing:.2em;color:var(--dim2)">SUBSCRIPTION</div>
        <h1 style="font-size:22px;margin:8px 0 6px">اشتراكك انتهى</h1>
        <p style="color:var(--dim);font-size:13px;line-height:1.8;margin:0 0 6px">القنوات والمكتبة مقفولة لحد التجديد. جدد من الشبكة وبعدها افتح التطبيق وهتلاقي كل حاجة اشتغلت لوحدها.</p>
        <div style="font-size:11.5px;color:var(--dim2);margin-top:10px">انتهى في ${esc(formatDate(me.expires_at))}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
        ${wa ? `<a class="btn gold block" href="https://wa.me/${wa}" target="_blank" rel="noopener">تجديد عبر واتساب</a>` : ''}
        ${phone ? `<a class="btn block" href="tel:${phone}">اتصل بالشبكة</a>` : ''}
        ${!wa && !phone ? `<div class="alert warn" style="margin:0">التجديد من الشبكة — تواصل مع الدعم واطلب تجديد اشتراكك.</div>` : ''}
        <a class="btn ghost block" href="#/account">بيانات حسابي</a>
      </div>
      <div class="note" style="text-align:center;margin-top:18px">${esc(op.name || 'SIGNAL')} · ${esc(op.tagline || '')}</div>
    </div>
    ${tabbar('')}
  </div>`;
}

function recCountdown(iso) {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'يُمسح';
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `يُمسح بعد <b>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}</b>`;
}

async function recordingsScreen() {
  const data = await api('/api/recordings');
  const app = $('#app');
  app.innerHTML = `<div class="shell">
    ${topbar('recordings')}
    <div class="content">
      <h1 class="page-title">التسجيلات</h1>
      <p class="page-sub">التسجيل التلقائي شغّال على سيرفر الشبكة — أي برنامج بيتسجل ويتاح لك هنا، وبيتمسح لوحده آخر اليوم.</p>
      <div class="panel" style="background:var(--s1);border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:10px;margin:14px 0 18px">
        <span style="color:var(--gold)">${I.clock}</span>
        <div style="flex:1"><div style="font-size:12.5px;font-weight:600">التسجيل التلقائي مفعّل</div><div style="font-size:11px;color:var(--dim2);margin-top:2px">مدة الحفظ ٢٤ ساعة لكل تسجيل</div></div>
        <span class="badge ok">يعمل</span>
      </div>
      ${data.items.length ? `<div class="list" id="reclist">${data.items.map((r) => `<article class="row" data-item="${r.id}">
        <div class="row-thumb"><img src="${r.thumb}" alt="" loading="lazy"></div>
        <div class="row-main">
          <h3 class="row-title">${esc(r.title)}</h3>
          <p class="row-sub">${esc(r.channel_name || '')} · ${esc((r.duration || '') )}</p>
          <div style="margin-top:7px"><span class="count" data-exp="${esc(r.expires_at || '')}">${recCountdown(r.expires_at)}</span></div>
        </div>
        <div class="row-end"><span class="btn icon sm">${I.play}</span></div>
      </article>`).join('')}</div>` : emptyState(I.rec, 'مفيش تسجيلات دلوقتي', 'التسجيلات بتظهر هنا أول ما تبدأ programs اليوم.')}
    </div>
    ${tabbar('recordings')}
  </div>`;
  setInterval(() => {
    document.querySelectorAll('.count[data-exp]').forEach((n) => {
      const html = recCountdown(n.dataset.exp);
      if (html) n.innerHTML = html;
    });
  }, 1000);
}

async function libraryScreen(tab = 'movie') {
  const data = await api('/api/library?type=' + tab);
  const app = $('#app');
  app.innerHTML = `<div class="shell">
    ${topbar('library')}
    <div class="content">
      <h1 class="page-title">المكتبة</h1>
      <p class="page-sub">أفلام ومسلسلات جاهزة تتفرج عليها في أي وقت.</p>
      <div class="chips" style="margin-top:12px" id="ltabs">
        <button class="chip ${tab === 'movie' ? 'active' : ''}" data-t="movie">أفلام</button>
        <button class="chip ${tab === 'series' ? 'active' : ''}" data-t="series">مسلسلات</button>
      </div>
      <div class="sec"><h2>${tab === 'movie' ? 'أفلام' : 'مسلسلات'}</h2><span class="meta">${data.items.length} TITLES</span></div>
      ${data.items.length ? `<div class="poster-grid">${data.items.map((m) => `<article class="po-card" data-title="${m.id}" title="${esc(m.title)}">
        <div class="po-art"><img src="${m.poster}" alt="${esc(m.title)}" loading="lazy"><span class="po-rate">${esc(m.rating || '—')}</span></div>
        <p class="po-sub">${esc([m.year, m.genre].filter(Boolean).join(' · '))}</p>
      </article>`).join('')}</div>` : emptyState(I.film, 'المكتبة فاضية', 'المحتوى بيتضاف من لوحة الإدارة.')}
    </div>
    ${tabbar('library')}
  </div>`;
  $('#ltabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (b) libraryScreen(b.dataset.t);
  });
}

async function detailScreen(id) {
  const { item } = await api('/api/library/' + id);
  const more = await api('/api/library?type=' + (item.type === 'series' ? 'series' : 'movie')).catch(() => ({ items: [] }));
  const related = (more.items || []).filter((x) => x.id !== item.id).slice(0, 8);
  const app = $('#app');
  const isSeries = item.type === 'series' && item.episodes.length;
  app.innerHTML = `<div class="shell">
    <div class="content" style="padding-top:0">
      <div class="detail-hero">
        <img src="${item.backdrop}" alt="">
        <button class="btn icon back" onclick="history.back()">${I.back}</button>
      </div>
      <div class="detail-body">
        <div class="detail-head">
          <img class="detail-poster" src="${item.poster}" alt="${esc(item.title)}">
          <div style="min-width:0;padding-bottom:4px">
            <h1 class="detail-title">${esc(item.title)}</h1>
            <div class="meta-row">
              ${item.year ? `<span class="meta-chip mono">${esc(item.year)}</span>` : ''}
              ${item.genre ? `<span class="meta-chip">${esc(item.genre)}</span>` : ''}
              ${item.duration ? `<span class="meta-chip">${esc(item.duration)}</span>` : ''}
              ${item.rating ? `<span class="meta-chip mono" style="color:var(--gold2)">★ ${esc(item.rating)}</span>` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin:16px 0">
          <button class="btn gold" id="play-main" style="flex:1;padding:13px">${I.play}<span>${isSeries ? 'ابدأ من الحلقة ١' : 'تشغيل'}</span></button>
          <button class="btn icon" style="width:46px;height:46px" title="تنزيل">${I.download}</button>
        </div>
        <p class="desc">${esc(item.description || '')}</p>
        ${isSeries ? `<div class="sec"><h2>الحلقات</h2><span class="meta">${item.episodes.length} EP</span></div>
          <div class="eps">${item.episodes.map((e, i) => `<div class="ep" data-ep="${i}">
            <span class="ep-n">${String(i + 1).padStart(2, '0')}</span>
            <span class="ep-t">${esc(e.title || 'الحلقة ' + (i + 1))}</span>
            <span class="ep-d">${esc(e.duration || '')}</span>
            <span style="color:var(--gold)">${I.play}</span>
          </div>`).join('')}</div>` : ''}
        ${related.length ? `<div class="sec"><h2>كمان في المكتبة</h2><span class="meta">${related.length} TITLES</span></div>
          <div class="rail">${related.map((m) => `<article class="po-card" data-title="${m.id}">
            <div class="po-art"><img src="${m.poster}" alt="${esc(m.title)}" loading="lazy"></div>
            <p class="po-sub">${esc([m.year, m.genre].filter(Boolean).join(' · '))}</p>
          </article>`).join('')}</div>` : ''}
        <div style="height:24px"></div>
      </div>
    </div>
    ${tabbar('library')}
  </div>`;
  const go = (ep) => { location.hash = `#/watch/item/${item.id}${ep !== undefined ? '?ep=' + ep : ''}`; };
  $('#play-main').onclick = () => go(isSeries ? 0 : undefined);
  document.querySelectorAll('.ep').forEach((n) => { n.onclick = () => go(Number(n.dataset.ep)); });
}

async function accountScreen() {
  const me = state.me;
  const op = state.operator;
  const days = me.days_left;
  const pct = Math.max(0, Math.min(1, (days || 0) / 30));
  const circ = 2 * Math.PI * 44;
  const app = $('#app');
  const wa = (op.support_whatsapp || '').replace(/[^\d]/g, '');
  app.innerHTML = `<div class="shell">
    ${topbar('account')}
    <div class="content">
      <h1 class="page-title">حسابي</h1>
      <p class="page-sub">حالة الاشتراك وبيانات الدخول.</p>
      <div class="acct-card" style="margin-top:14px">
        <div style="display:flex;gap:16px;align-items:center;position:relative;z-index:1">
          <div class="ring">
            <svg width="104" height="104">
              <circle cx="52" cy="52" r="44" stroke="rgba(255,255,255,.08)" stroke-width="7" fill="none"/>
              <circle cx="52" cy="52" r="44" stroke="${days > 7 ? '#E4B45F' : '#FF6B6B'}" stroke-width="7" fill="none"
                stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}"/>
            </svg>
            <div class="ring-num"><div><b>${days > 0 ? days : 0}</b><span>يوم متبقي</span></div></div>
          </div>
          <div style="flex:1;min-width:0">
            <div style="font-size:11px;color:var(--dim2);letter-spacing:.14em;font-family:var(--mono)">SUBSCRIPTION</div>
            <div style="font-size:17px;font-weight:600;margin:4px 0 6px">${me.active ? 'الاشتراك ساري' : 'الاشتراك منتهي'}</div>
            <span class="badge ${me.active ? 'ok' : 'bad'}">${me.active ? 'نشط' : 'يحتاج تجديد'}</span>
            <div style="font-size:11.5px;color:var(--dim);margin-top:8px">ينتهي في ${esc(formatDate(me.expires_at))}</div>
          </div>
        </div>
      </div>
      ${!me.active ? `<div class="alert warn" style="margin-top:14px">اشتراكك انتهى — جدد عشان القنوات والمكتبة تشتغل تاني.</div>
        <div style="display:flex;gap:8px;margin-top:4px">${wa ? `<a class="btn gold block" href="https://wa.me/${wa}" target="_blank" rel="noopener">تجديد عبر واتساب</a>` : `<button class="btn gold block" onclick="window.__renew()">إزاي أجدد؟</button>`}</div>` : ''}
      <div class="panel" style="margin-top:16px">
        <div class="kv"><span class="k">الاسم</span><span class="v ar">${esc(me.name || '—')}</span></div>
        <div class="kv"><span class="k">اسم المستخدم</span><span class="v mono">${esc(me.username)}</span></div>
        <div class="kv"><span class="k">الباقة</span><span class="v ar">${esc(me.package ? me.package.name : '—')}</span></div>
        <div class="kv"><span class="k">تاريخ الانتهاء</span><span class="v ar">${esc(formatDate(me.expires_at))}</span></div>
      </div>
      <div class="panel">
        <div class="kv" style="padding-top:0"><span class="k">التطبيق على الشاشة الرئيسية</span><button class="btn sm" id="install">تثبيت</button></div>
        ${op.support_phone ? `<div class="kv"><span class="k">الدعم</span><span class="v mono">${esc(op.support_phone)}</span></div>` : ''}
        ${me.role === 'admin' ? `<div class="kv"><span class="k">لوحة الإدارة</span><a class="btn sm" href="/admin">فتح</a></div>` : ''}
        <div class="kv"><span class="k">تسجيل الخروج</span><button class="btn sm danger" id="logout">${I.logout}<span>خروج</span></button></div>
      </div>
      <div class="note" style="text-align:center;margin-top:18px">${esc(op.name || 'SIGNAL')} · ${esc(op.tagline || '')}</div>
    </div>
    ${tabbar('account')}
  </div>`;
  $('#logout').onclick = async () => { await api('/api/auth/logout', { method: 'POST' }); state.me = null; location.hash = '#/login'; };
  const inst = $('#install');
  if (inst) inst.onclick = async () => {
    if (state.installEvent) { state.installEvent.prompt(); state.installEvent = null; }
    else toast('من قائمة المتصفح: إضافة إلى الشاشة الرئيسية');
  };
  window.__renew = renewModal;
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG', { day: '2-digit', month: 'long', year: 'numeric' }).format(d);
  } catch (e) { return iso.slice(0, 10); }
}

/* ------------------------------ player ------------------------------ */
let playerState = null;

async function watchScreen(kind, id, ep) {
  let info;
  try {
    info = await api(`/api/stream/${kind}/${id}${ep !== undefined && ep !== null ? '?ep=' + ep : ''}`);
  } catch (e) {
    if (e.status === 402) { expiredScreen(); return; }
    toast(e.message || 'تعذّر تشغيل المحتوى');
    return;
  }
  document.body.classList.add('player-open');
  const root = $('#modal-root');
  root.innerHTML = `<div class="player ${info.live ? 'is-live' : ''}" id="player">
    <video id="video" playsinline preload="metadata"></video>
    <div class="player-top">
      <button class="pbtn" id="p-back">${I.back}</button>
      <div class="t"><h3>${esc(info.title)}</h3><p id="p-sub">${info.live ? 'بث مباشر · سيرفر الشبكة' : 'من المكتبة'}</p></div>
      ${info.live ? `<span class="live"><span class="dot"></span>مباشر</span>` : ''}
    </div>
    <div class="player-center" id="p-load"><div class="spinner"></div></div>
    <div class="player-bot">
      <div class="seek" id="seek"><div class="seek-track"><div class="seek-fill" id="fill"></div><div class="seek-knob" id="knob"></div></div></div>
      <div class="p-controls">
        <button class="pbtn play" id="p-play">${I.play}</button>
        ${info.live ? '<span class="live-tag"><span class="dot"></span>مباشر</span>' : `<span class="ptime" id="p-time">00:00</span><span class="ptime" style="color:rgba(255,255,255,.35)">/</span><span class="ptime" id="p-dur">00:00</span>`}
        <div class="spacer"></div>
        <button class="pbtn" id="p-vol">${I.vol}</button>
        <button class="pbtn" id="p-q">${I.gear}</button>
        <button class="pbtn" id="p-fs">${I.full}</button>
      </div>
    </div>
  </div>`;

  const video = $('#video');
  const player = $('#player');
  let hls = null;

  const hideLoad = () => { const l = $('#p-load'); if (l) l.remove(); };

  const fail = (msg) => {
    hideLoad();
    const m = el('div', 'player-msg', `<div class="box"><h3>تعذّر التشغيل</h3><p>${esc(msg)}</p><button class="btn gold" id="retry">إعادة المحاولة</button></div>`);
    player.appendChild(m);
    $('#retry').onclick = () => { m.remove(); start(); };
  };

  function start() {
    const url = info.url;
    if (window.Hls && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: info.live, backBufferLength: 30 });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); hideLoad(); });
      hls.on(Hls.Events.ERROR, (evt, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) { try { hls.startLoad(); return; } catch (e) {} }
          fail('المصدر مش متاح دلوقتي.');
        }
      });
    } else {
      video.src = url;
      video.addEventListener('loadedmetadata', hideLoad, { once: true });
      video.addEventListener('error', () => fail('المصدر مش متاح دلوقتي.'), { once: true });
      video.play().catch(() => {});
    }
  }
  start();

  /* controls */
  const fmt = (s) => {
    if (!isFinite(s)) return '00:00';
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? String(h).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  };
  const setPlayIcon = () => { $('#p-play').innerHTML = video.paused ? I.play : I.pause; };
  video.addEventListener('play', setPlayIcon);
  video.addEventListener('pause', setPlayIcon);
  $('#p-play').onclick = () => { if (video.paused) video.play().catch(() => {}); else video.pause(); };
  $('#p-back').onclick = () => { cleanup(); history.back(); };

  const fill = $('#fill'), knob = $('#knob');
  video.addEventListener('timeupdate', () => {
    const d = video.duration || 0;
    const p = d ? video.currentTime / d : 0;
    if (fill) fill.style.width = (p * 100) + '%';
    if (knob) knob.style.right = (p * 100) + '%';
    if ($('#p-time')) $('#p-time').textContent = fmt(video.currentTime);
    if ($('#p-dur') && d) $('#p-dur').textContent = fmt(d);
  });
  const seek = $('#seek');
  if (seek) seek.addEventListener('click', (e) => {
    const r = seek.getBoundingClientRect();
    const ratio = 1 - (e.clientX - r.left) / r.width; // RTL: right edge is 0
    if (video.duration) video.currentTime = Math.min(video.duration - 0.5, Math.max(0, ratio * video.duration));
  });

  $('#p-vol').onclick = () => { video.muted = !video.muted; toast(video.muted ? 'الصوت مكتوم' : 'الصوت شغّال'); };
  $('#p-fs').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await player.requestFullscreen();
    } catch (e) { toast('ملء الشاشة مش متاح في المتصفح ده'); }
  };

  $('#p-q').onclick = () => {
    if (!hls || !hls.levels || hls.levels.length < 2) { toast('المصدر ده بجودة واحدة'); return; }
    const existing = $('.qmenu');
    if (existing) { existing.remove(); return; }
    const menu = el('div', 'qmenu', hls.levels.map((l, i) => `<button data-l="${i}" class="${hls.currentLevel === i ? 'on' : ''}"><span>${l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + 'k'}</span><span class="mono">${Math.round(l.bitrate / 1000)}k</span></button>`).join('')
      + `<button data-l="-1"><span>تلقائي</span></button>`);
    player.appendChild(menu);
    menu.onclick = (e) => {
      const b = e.target.closest('[data-l]'); if (!b) return;
      hls.currentLevel = Number(b.dataset.l);
      menu.remove();
      toast('تم تغيير الجودة');
    };
  };

  let idle;
  const bump = () => {
    player.classList.remove('hide-ui');
    clearTimeout(idle);
    idle = setTimeout(() => player.classList.add('hide-ui'), 3200);
  };
  player.addEventListener('mousemove', bump);
  player.addEventListener('touchstart', bump);
  bump();

  function cleanup() {
    clearTimeout(idle);
    if (hls) { try { hls.destroy(); } catch (e) {} }
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
    root.innerHTML = '';
    document.body.classList.remove('player-open');
  }
  playerState = { cleanup };
}

/* ------------------------------ router ------------------------------ */
async function route() {
  const hash = location.hash.replace(/^#\/?/, '') || 'live';
  const [pathPart, queryPart] = hash.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const qs = new URLSearchParams(queryPart || '');
  state.route = parts[0] || 'live';

  if (playerState && parts[0] !== 'watch') { playerState.cleanup(); playerState = null; }

  try {
    if (parts[0] === 'login') {
      if (state.me) { location.hash = '#/live'; return; }
      $('#app').innerHTML = loginScreen();
      $('#login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = $('#u').value.trim();
        const password = $('#p').value;
        const btn = e.target.querySelector('button');
        btn.disabled = true; btn.textContent = 'جارٍ الدخول…';
        try {
          const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
          state.me = r.user;
          location.hash = '#/live';
          loadMe();
        } catch (err) {
          $('#app').innerHTML = loginScreen(err.data && err.data.message ? err.data.message : 'تعذّر الدخول');
          $('#login-form').addEventListener('submit', () => location.reload());
        }
      });
      return;
    }

    if (!state.me) { location.hash = '#/login'; return; }

    if (parts[0] === 'live') await liveScreen();
    else if (parts[0] === 'recordings') await recordingsScreen();
    else if (parts[0] === 'library') await libraryScreen('movie');
    else if (parts[0] === 'title') await detailScreen(parts[1]);
    else if (parts[0] === 'watch') await watchScreen(parts[1], parts[2], qs.has('ep') ? qs.get('ep') : undefined);
    else if (parts[0] === 'account') await accountScreen();
    else { location.hash = '#/live'; }
  } catch (e) {
    if (e.status === 402) { expiredScreen(); return; }
    if (e.status === 401) return;
    $('#app').innerHTML = `<div class="shell">${topbar('')}<div class="content">${emptyState(I.wifi, 'حصلت مشكلة', e.message || 'جرّب تاني بعد شوية.')}</div></div>`;
  }
}

/* global click delegation for cards */
document.addEventListener('click', (e) => {
  const ch = e.target.closest('[data-channel]');
  if (ch) { location.hash = '#/watch/channel/' + ch.dataset.channel; return; }
  const it = e.target.closest('[data-title]');
  if (it) { location.hash = '#/title/' + it.dataset.title; return; }
  const rec = e.target.closest('[data-item]');
  if (rec) { location.hash = '#/watch/item/' + rec.dataset.item; return; }
});

async function loadMe() {
  try {
    const r = await api('/api/me');
    state.me = r.user;
    state.operator = r.operator;
    return r;
  } catch (e) { return null; }
}

window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installEvent = e; });

(async function init() {
  await loadMe();
  if (!location.hash) location.hash = state.me ? '#/live' : '#/login';
  route();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
