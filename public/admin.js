'use strict';
/* SIGNAL — admin console */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const state = { me: null, tab: 'dash', packages: [], settings: null };

async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opts });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (res.status === 401) { location.href = '/'; throw new Error('unauth'); }
  if (!res.ok) throw Object.assign(new Error((data && (data.message || data.error)) || 'error'), { status: res.status, data });
  return data;
}

let toastTimer;
function toast(msg, kind) {
  const t = $('#toast');
  t.textContent = msg;
  t.style.borderColor = kind === 'err' ? 'rgba(255,77,77,.4)' : 'var(--line2)';
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

const fmtDate = (iso) => {
  if (!iso) return '—';
  try { return new Intl.DateTimeFormat('ar-EG', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso)); } catch (e) { return iso.slice(0, 10); }
};

function modal(title, bodyHtml, onSubmit, submitLabel = 'حفظ') {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg" id="mb"><div class="modal" style="border-radius:18px;margin-bottom:0;max-width:560px">
    <h3>${esc(title)}</h3>
    <form id="mf">${bodyHtml}
      <div class="modal-actions">
        <button type="button" class="btn ghost" id="mc">إلغاء</button>
        <button type="submit" class="btn gold">${esc(submitLabel)}</button>
      </div>
    </form>
  </div></div>`;
  $('#mc').onclick = () => { root.innerHTML = ''; };
  $('#mb').onclick = (e) => { if (e.target.id === 'mb') root.innerHTML = ''; };
  $('#mf').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const obj = {};
    fd.forEach((v, k) => { obj[k] = v; });
    try { await onSubmit(obj); root.innerHTML = ''; } catch (err) { toast(err.message || 'خطأ', 'err'); }
  };
}

const field = (label, name, value = '', type = 'text', extra = '') =>
  `<div class="field"><label>${esc(label)}</label><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;

function shell(content) {
  return `<header class="admin-top">
    <div style="display:flex;align-items:center;gap:12px">
      <div class="wordmark" style="font-size:13px">SIGNAL<small>لوحة الإدارة</small></div>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <a class="btn sm ghost" href="/" target="_blank">التطبيق</a>
      <span class="pill">${esc(state.me.name || state.me.username)}</span>
      <button class="btn sm" id="logout">خروج</button>
    </div>
  </header>
  <nav class="admin-nav">
    ${[['dash', 'لوحة'], ['users', 'المشتركين'], ['channels', 'القنوات'], ['library', 'المكتبة'], ['recs', 'التسجيلات'], ['packages', 'الباقات'], ['settings', 'الإعدادات']]
      .map(([k, l]) => `<a class="anav ${state.tab === k ? 'active' : ''}" href="#${k}">${l}</a>`).join('')}
  </nav>
  <div class="admin-body">${content}</div>`;
}

/* ------------------------------ sections ------------------------------ */
async function dash() {
  const d = await api('/api/admin/stats');
  const lg = await api('/api/admin/logs').catch(() => ({ logs: [] }));
  const act = (lg.logs || []).slice(0, 8);
  return shell(`
    <div class="stats">
      <div class="stat"><div class="n">${d.counts.active}</div><div class="l">اشتراك ساري</div></div>
      <div class="stat"><div class="n">${d.counts.expired}</div><div class="l">اشتراك منتهي</div></div>
      <div class="stat"><div class="n">${d.counts.channels}</div><div class="l">قناة</div></div>
      <div class="stat"><div class="n">${d.counts.library}</div><div class="l">فيلم ومسلسل</div></div>
      <div class="stat"><div class="n">${d.counts.recordings}</div><div class="l">تسجيل</div></div>
    </div>
    <div class="panel">
      <div class="panel-head"><h3>اشتراكات قربت تخلص</h3><a class="btn sm ghost" href="#users">كل المشتركين</a></div>
      ${d.expiring.length ? `<table class="table"><thead><tr><th>المشترك</th><th>الباقة</th><th>ينتهي</th><th>متبقي</th><th></th></tr></thead><tbody>
        ${d.expiring.map((u) => `<tr><td>${esc(u.name || u.username)}<div class="note mono">${esc(u.username)}</div></td>
          <td>${esc(u.package ? u.package.name : '—')}</td><td class="mono">${fmtDate(u.expires_at)}</td>
          <td><span class="badge warn">${u.days_left} يوم</span></td>
          <td class="row-actions"><button class="btn sm" data-renew="${u.id}">تجديد</button></td></tr>`).join('')}
      </tbody></table>` : `<div class="note">مفيش اشتراكات هتنتهي خلال ٧ أيام.</div>`}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>آخر نشاط</h3></div>
      ${act.length ? `<table class="table"><tbody>${act.map((l) => `<tr><td class="mono" style="color:var(--dim2);white-space:nowrap">${esc((l.ts || '').slice(11, 16))}</td><td>${esc(l.action || '')}</td><td class="note">${esc(l.detail || '')}</td><td class="mono" style="color:var(--dim2)">${esc(l.actor || '')}</td></tr>`).join('')}</tbody></table>` : `<div class="note">مفيش نشاط مسجّل بعد.</div>`}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>المصدر</h3><a class="btn sm" href="#settings">ضبط المصدر</a></div>
      ${d.source.type ? `<div class="note">النوع: <b>${esc(d.source.type === 'm3u' ? 'ملف M3U' : 'Xtream Codes')}</b> · السيرفر: <span class="mono">${esc(d.source.url || '—')}</span> · آخر مزامنة: <span class="mono">${esc(d.source.last_sync ? fmtDate(d.source.last_sync) : 'لم تتم')}</span></div>`
        : `<div class="note">المصدر مش متظبط — القنوات الحالية يدوية. ضبط المصدر يخلي كل المشتركين يشتركوا في نفس القنوات والأفلام تلقائيًا.</div>`}
    </div>`);
}

async function users() {
  const { users } = await api('/api/admin/users');
  return shell(`
    <div class="panel">
      <div class="panel-head"><h3>المشتركين (${users.length})</h3><button class="btn sm gold" id="add-user">+ مشترك جديد</button></div>
      <table class="table"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الباقة</th><th>الانتهاء</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${users.map((u) => `<tr>
        <td>${esc(u.name || '—')}${u.role === 'admin' ? ' <span class="badge">إدارة</span>' : ''}</td>
        <td class="mono">${esc(u.username)}</td>
        <td>${esc(u.package ? u.package.name : '—')}</td>
        <td class="mono">${u.expires_at ? fmtDate(u.expires_at) : '—'}</td>
        <td>${u.active ? `<span class="badge ok">ساري</span>` : `<span class="badge bad">منتهي</span>`}</td>
        <td class="row-actions">
          ${u.role === 'admin' ? '' : `<button class="btn sm" data-renew="${u.id}">+٣٠ يوم</button>
          <button class="btn sm ghost" data-edit="${u.id}">تعديل</button>
          <button class="btn sm danger" data-del="${u.id}">حذف</button>`}
        </td></tr>`).join('')}
      </tbody></table>
    </div>`);
}

async function channels() {
  const { channels } = await api('/api/admin/channels');
  const badge = (c) => {
    if (c.health === 'ok') return `<span class="badge ok">شغالة</span>`;
    if (c.health === 'fail') return `<span class="badge bad" title="${esc(c.health_note || '')}">مش متاحة</span><div class="note" style="margin-top:3px">${esc(c.health_note || '')}</div>`;
    return `<span class="badge">لم تُفحص</span>`;
  };
  const checked = channels.filter((c) => c.health_checked_at).length;
  return shell(`
    <div class="panel">
      <div class="panel-head">
        <h3>القنوات (${channels.length})</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn sm gold" id="add-ch">+ قناة</button>
          <button class="btn sm" id="bulk-ch">إضافة عدة قنوات</button>
          <button class="btn sm" id="check-ch">فحص الروابط</button>
        </div>
      </div>
      <div class="note" style="margin-bottom:12px">رابط البث لكل قناة بيتحط في خانة «رابط البث (m3u8)» — من «+ قناة» وقت الإضافة، أو من «تعديل» على أي قناة موجودة. لو عندك ID من سيرفر المصدر، الرابط بيبقى بالشكل: <span class="mono" style="direction:ltr;display:inline-block">http://server:port/live/user/pass/ID.m3u8</span> — أو تدخل بيانات المصدر مرة واحدة في الإعدادات وتعمل مزامنة.</div>
      <table class="table"><thead><tr><th>#</th><th>الاسم</th><th>التصنيف</th><th>رابط البث</th><th>الباقات</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${channels.map((c) => `<tr>
        <td class="mono">${String(c.number || '').padStart(2, '0')}</td>
        <td>${esc(c.name)}</td><td>${esc(c.category || '')}</td>
        <td class="mono" style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr">${esc((c.stream_url || '').slice(0, 44))}</td>
        <td class="mono">${(c.package_ids || []).join(', ')}</td>
        <td>${c.active ? badge(c) : '<span class="badge">موقوفة</span>'}</td>
        <td class="row-actions"><button class="btn sm ghost" data-edit-ch="${c.id}">تعديل</button><button class="btn sm danger" data-del-ch="${c.id}">حذف</button></td>
      </tr>`).join('')}
      </tbody></table>
      <div class="note" style="margin-top:10px">اتفحص ${checked} من ${channels.length} قناة.</div>
    </div>`);
}

async function library() {
  const { items } = await api('/api/admin/library');
  return shell(`
    <div class="panel">
      <div class="panel-head"><h3>المكتبة (${items.length})</h3><button class="btn sm gold" id="add-lib">+ عمل جديد</button></div>
      <table class="table"><thead><tr><th>العنوان</th><th>النوع</th><th>السنة</th><th>الحلقات</th><th>الرابط</th><th></th></tr></thead><tbody>
      ${items.map((m) => `<tr>
        <td>${esc(m.title)}</td><td>${m.type === 'series' ? 'مسلسل' : 'فيلم'}</td><td class="mono">${esc(m.year || '')}</td>
        <td class="mono">${(m.episodes || []).length || '—'}</td>
        <td class="mono" style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr">${esc((m.stream_url || '').slice(0, 40))}</td>
        <td class="row-actions"><button class="btn sm ghost" data-edit-lib="${m.id}">تعديل</button><button class="btn sm danger" data-del-lib="${m.id}">حذف</button></td>
      </tr>`).join('')}
      </tbody></table>
    </div>`);
}

async function recs() {
  const { items } = await api('/api/admin/recordings');
  return shell(`
    <div class="panel">
      <div class="panel-head"><h3>التسجيلات (${items.length})</h3><button class="btn sm gold" id="add-rec">+ تسجيل</button></div>
      <div class="note" style="margin-bottom:12px">التسجيلات تظهر للمشترك مع عدّاد المسح، وبتختفي تلقائيًا بعد وقت الحفظ.</div>
      <table class="table"><thead><tr><th>العنوان</th><th>القناة</th><th>سُجّل</th><th>يُمسح</th><th></th></tr></thead><tbody>
      ${items.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.channel_name || '')}</td>
        <td class="mono">${fmtDate(r.recorded_at)}</td><td class="mono">${fmtDate(r.expires_at)}</td>
        <td class="row-actions"><button class="btn sm danger" data-del-rec="${r.id}">حذف</button></td></tr>`).join('')}
      </tbody></table>
    </div>`);
}

async function packages() {
  const { packages } = await api('/api/admin/packages');
  return shell(`
    <div class="panel">
      <div class="panel-head"><h3>الباقات (${packages.length})</h3><button class="btn sm gold" id="add-pkg">+ باقة</button></div>
      <table class="table"><thead><tr><th>الاسم</th><th>السعر</th><th>ملاحظة</th><th></th></tr></thead><tbody>
      ${packages.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.price || '')}</td><td class="note">${esc(p.note || '')}</td>
        <td class="row-actions"><button class="btn sm danger" data-del-pkg="${p.id}">حذف</button></td></tr>`).join('')}
      </tbody></table>
    </div>`);
}

async function settings() {
  const d = await api('/api/admin/settings');
  state.settings = d.settings;
  const s = d.settings;
  return shell(`
    <div class="panel">
      <div class="panel-head"><h3>هوية الشبكة</h3></div>
      <form id="op-form" class="form-grid">
        ${field('اسم الشبكة', 'operator_name', s.operator_name)}
        ${field('الوصف المختصر', 'operator_tagline', s.operator_tagline)}
        ${field('رقم الدعم', 'support_phone', s.support_phone, 'tel')}
        ${field('واتساب التجديد (بصيغة دولية)', 'support_whatsapp', s.support_whatsapp, 'tel')}
        <div style="grid-column:1/-1"><button class="btn gold" type="submit">حفظ الهوية</button></div>
      </form>
    </div>

    <div class="panel">
      <div class="panel-head"><h3>بيانات المصدر (لكل المشتركين)</h3>
        <span class="badge ${s.has_password ? 'ok' : 'warn'}">${s.has_password ? 'الباسورد محفوظ ومشفّر' : 'مفيش باسورد محفوظ'}</span>
      </div>
      <div class="note" style="margin-bottom:12px">تدخل بيانات المصدر مرة واحدة هنا. كل المشتركين بيشتغلوا عليها، والباسورد بيتخزن مشفّر ومش بيظهر تاني في الواجهة.</div>
      <form id="src-form" class="form-grid">
        <div class="field"><label>نوع المصدر</label><select name="source_type">
          <option value="" ${!s.source_type ? 'selected' : ''}>بدون مصدر (قنوات يدوية)</option>
          <option value="xtream" ${s.source_type === 'xtream' ? 'selected' : ''}>Xtream Codes (رابط + يوزر + باسورد)</option>
          <option value="m3u" ${s.source_type === 'm3u' ? 'selected' : ''}>ملف M3U</option>
        </select></div>
        ${field('رابط السيرفر', 'source_url', s.source_url, 'url', 'placeholder="https://panel.example.com:8080"')}
        ${field('اسم المستخدم', 'source_username', s.source_username)}
        ${field('كلمة مرور المصدر', 'source_password', '', 'password', `placeholder="${s.has_password ? s.source_password_masked + ' (محفوظ)' : 'اكتب الباسورد'}" autocomplete="new-password"`)}
        <div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn gold" type="submit">حفظ بيانات المصدر</button>
          <button class="btn" type="button" id="test-src">اختبار الاتصال</button>
          <button class="btn" type="button" id="sync-src">مزامنة القنوات والأفلام</button>
          ${s.has_password ? `<button class="btn danger" type="button" id="clear-pw">مسح الباسورد</button>` : ''}
        </div>
      </form>
      <div id="src-out" style="margin-top:12px"></div>
      <div class="note" style="margin-top:10px">آخر مزامنة: <span class="mono">${esc(s.source_last_sync || '—')}</span></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h3>باسورد لوحة الإدارة</h3><span class="badge">${esc(state.me.username)}</span></div>
      <div class="note" style="margin-bottom:12px">غيّر باسورد حسابك هنا. الباسورد الجديد لازم ١٢ حرف على الأقل، ومش بيظهر تاني بعد الحفظ.</div>
      <form id="me-pw-form" class="form-grid">
        <div class="field"><label>الباسورد الجديد</label><input name="new_password" type="password" autocomplete="new-password" minlength="12" required></div>
        <div class="field"><label>تأكيد الباسورد</label><input name="confirm_password" type="password" autocomplete="new-password" minlength="12" required></div>
        <div style="grid-column:1/-1"><button class="btn gold" type="submit">تغيير الباسورد</button></div>
      </form>
      <div id="me-pw-out" style="margin-top:12px"></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h3>حفظ البيانات</h3><span class="badge ${d.backup.enabled ? 'ok' : 'warn'}">${d.backup.enabled ? 'النسخ السحابي شغّال' : 'نسخ محلي فقط'}</span></div>
      <div class="note">كل تعديل (مشتركين، قنوات، أفلام، إعدادات) بيتحفظ في قاعدة البيانات على السيرفر، وبيتعمل له نسخة احتياطية تلقائيًا، وبتترجع لوحدها بعد أي إعادة تشغيل أو نشر.</div>
      <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="backup-now">نسخة احتياطية الآن</button></div>
      <div class="note" style="margin-top:8px">إصدار البيانات: <span class="mono">${d.backup.rev}</span></div>
    </div>`);
}

/* ------------------------------ actions ------------------------------ */
async function openUserModal(user) {
  const pk = state.packages;
  const body = `
    ${field('الاسم', 'name', user ? user.name || '' : '')}
    ${field('اسم المستخدم', 'username', user ? user.username : '')}
    ${field('كلمة المرور', 'password', '', 'text', user ? 'placeholder="اتركه فاضي من غير تغيير"' : '')}
    <div class="field"><label>الباقة</label><select name="package_id">
      ${pk.map((p) => `<option value="${p.id}" ${user && user.package && user.package.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
    </select></div>
    ${user ? '' : field('مدة الاشتراك (أيام)', 'days', '30', 'number')}
    <div class="field"><label>ملاحظة</label><input name="note" value="${esc(user ? user.note || '' : '')}"></div>`;
  modal(user ? 'تعديل مشترك' : 'مشترك جديد', body, async (o) => {
    if (user) {
      await api('/api/admin/users/' + user.id, { method: 'PATCH', body: JSON.stringify(o) });
      toast('تم التعديل');
    } else {
      const r = await api('/api/admin/users', { method: 'POST', body: JSON.stringify(o) });
      toast('تم إنشاء المشترك');
      if (r.password) showCredentials(r.user.username, r.password);
    }
    render();
  });
}

function showCredentials(username, password) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg"><div class="modal">
    <h3>بيانات الدخول</h3>
    <p>ابعت البيانات دي للمشترك. الباسورد مش هيظهر تاني، فانسخه دلوقتي.</p>
    <div class="panel" style="margin:0">
      <div class="kv"><span class="k">اسم المستخدم</span><span class="v mono">${esc(username)}</span></div>
      <div class="kv"><span class="k">كلمة المرور</span><span class="v mono">${esc(password)}</span></div>
    </div>
    <div class="modal-actions"><button class="btn gold" id="ok">تم</button></div>
  </div></div>`;
  $('#ok').onclick = () => { root.innerHTML = ''; };
}

function bindActions() {
  const root = $('#app');
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.id === 'logout') { await api('/api/auth/logout', { method: 'POST' }); location.href = '/'; }
    if (t.dataset.renew) {
      try { const r = await api(`/api/admin/users/${t.dataset.renew}/renew`, { method: 'POST', body: JSON.stringify({ days: 30 }) }); toast('تم التجديد'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.dataset.del) {
      if (!confirm('حذف المشترك؟')) return;
      try { await api('/api/admin/users/' + t.dataset.del, { method: 'DELETE' }); toast('تم الحذف'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.dataset.edit) {
      const { users } = await api('/api/admin/users');
      openUserModal(users.find((u) => u.id === Number(t.dataset.edit)));
    }
    if (t.id === 'add-user') openUserModal(null);
    if (t.id === 'add-ch') openChannelModal(null);
    if (t.id === 'bulk-ch') openBulkChannels();
    if (t.id === 'check-ch') {
      t.disabled = true; t.textContent = 'جارٍ الفحص…';
      try {
        const r = await api('/api/admin/channels/check', { method: 'POST', body: '{}' });
        toast(`اتفحص ${r.total} — شغالة ${r.ok} / مش متاحة ${r.fail}`, r.fail ? 'err' : '');
      } catch (err) { toast(err.message, 'err'); }
      render();
    }
    if (t.dataset.editCh) {
      const { channels } = await api('/api/admin/channels');
      openChannelModal(channels.find((c) => c.id === Number(t.dataset.editCh)));
    }
    if (t.dataset.delCh) {
      if (!confirm('حذف القناة؟')) return;
      try { await api('/api/admin/channels/' + t.dataset.delCh, { method: 'DELETE' }); toast('تم الحذف'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.id === 'add-lib') openLibModal(null);
    if (t.dataset.editLib) {
      const { items } = await api('/api/admin/library');
      openLibModal(items.find((m) => m.id === Number(t.dataset.editLib)));
    }
    if (t.dataset.delLib) {
      if (!confirm('حذف العمل؟')) return;
      try { await api('/api/admin/library/' + t.dataset.delLib, { method: 'DELETE' }); toast('تم الحذف'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.id === 'add-rec') openRecModal();
    if (t.dataset.delRec) {
      try { await api('/api/admin/recordings/' + t.dataset.delRec, { method: 'DELETE' }); toast('تم الحذف'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.id === 'add-pkg') {
      modal('باقة جديدة', field('الاسم', 'name') + field('السعر', 'price') + field('ملاحظة', 'note'), async (o) => {
        await api('/api/admin/packages', { method: 'POST', body: JSON.stringify(o) }); toast('تمت الإضافة'); render();
      });
    }
    if (t.dataset.delPkg) {
      if (!confirm('حذف الباقة؟')) return;
      try { await api('/api/admin/packages/' + t.dataset.delPkg, { method: 'DELETE' }); toast('تم الحذف'); render(); } catch (err) { toast(err.message, 'err'); }
    }
    if (t.id === 'test-src') {
      const out = $('#src-out');
      out.innerHTML = '<div class="alert warn">جارٍ الاختبار…</div>';
      try {
        const r = await api('/api/admin/source/test', { method: 'POST', body: '{}' });
        out.innerHTML = `<div class="alert ok">الاتصال ناجح${r.kind === 'm3u' ? ' — ' + r.channels + ' قناة في الملف' : r.account ? ' — الاشتراك: ' + (r.account.status || '') + ' · ينتهي: ' + (r.account.expires || '—') : ''}</div>`;
      } catch (err) { out.innerHTML = `<div class="alert err">${esc(err.message)}</div>`; }
    }
    if (t.id === 'sync-src') {
      const out = $('#src-out');
      out.innerHTML = '<div class="alert warn">جارٍ المزامنة… ممكن تاخد شوية.</div>';
      try {
        const r = await api('/api/admin/source/sync', { method: 'POST', body: '{}' });
        out.innerHTML = `<div class="alert ok">تمت المزامنة — ${r.channels} قناة، ${r.movies} فيلم، ${r.series} مسلسل.</div>`;
      } catch (err) { out.innerHTML = `<div class="alert err">${esc(err.message)}</div>`; }
    }
    if (t.id === 'clear-pw') {
      if (!confirm('مسح باسورد المصدر؟')) return;
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ clear_password: true }) });
      toast('تم المسح'); render();
    }
    if (t.id === 'backup-now') {
      try { const r = await api('/api/admin/backup', { method: 'POST', body: '{}' }); toast(r.ok ? 'تم حفظ نسخة (إصدار ' + r.rev + ')' : 'النسخ غير متاح', r.ok ? '' : 'err'); }
      catch (err) { toast(err.message, 'err'); }
    }
  });

  root.addEventListener('submit', async (e) => {
    if (e.target.id === 'op-form') {
      e.preventDefault();
      const o = Object.fromEntries(new FormData(e.target));
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(o) });
      toast('تم حفظ الهوية');
      render();
    }
    if (e.target.id === 'me-pw-form') {
      e.preventDefault();
      const out = $('#me-pw-out');
      const f = new FormData(e.target);
      const pw = String(f.get('new_password') || '');
      const confirm = String(f.get('confirm_password') || '');
      if (pw.length < 12) { out.innerHTML = '<div class="alert err">الباسورد لازم ١٢ حرف على الأقل.</div>'; return; }
      if (pw !== confirm) { out.innerHTML = '<div class="alert err">التأكيد مش مطابق.</div>'; return; }
      try {
        await api('/api/admin/users/' + state.me.id, { method: 'PATCH', body: JSON.stringify({ password: pw }) });
        e.target.reset();
        out.innerHTML = '<div class="alert ok">تم تغيير الباسورد.</div>';
      } catch (err) {
        out.innerHTML = `<div class="alert err">${esc(err.message)}</div>`;
      }
      return;
    }
    if (e.target.id === 'src-form') {
      e.preventDefault();
      const o = Object.fromEntries(new FormData(e.target));
      if (!o.source_password) delete o.source_password;
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(o) });
      toast('تم حفظ بيانات المصدر');
      render();
    }
  });
}

function openBulkChannels() {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg" id="bb"><div class="modal" style="max-width:640px">
    <h3>إضافة عدة قنوات</h3>
    <p>كل سطر: <span class="mono">اسم القناة | رابط البث | الباقات | التصنيف</span> — الباقات والتصنيف اختياريين (الباقات مثال: <span class="mono">1,2</span> — التصنيف واحد من: أخبار، رياضة، أفلام، دراما، أطفال، وثائقي، موسيقى، لايف ستايل، منوعات). سطر واحد لكل قناة.</p>
    <div class="field">
      <textarea id="bulk-text" rows="12" dir="rtl" placeholder="قناة النيل | https://example.com/nile.m3u8 | 1,2 | أخبار&#10;قناة الصحراء | https://example.com/sahara.m3u8 | 1 | وثائقي&#10;قناة سيناء | https://example.com/sinai.m3u8 | 2"></textarea>
    </div>
    <div id="bulk-out"></div>
    <div class="modal-actions">
      <button type="button" class="btn ghost" id="bulk-cancel">إغلاق</button>
      <button type="button" class="btn gold" id="bulk-go">إضافة القنوات</button>
    </div>
  </div></div>`;
  const close = () => { root.innerHTML = ''; };
  $('#bulk-cancel').onclick = close;
  $('#bb').onclick = (e) => { if (e.target.id === 'bb') close(); };
  $('#bulk-go').onclick = async () => {
    const text = $('#bulk-text').value;
    const out = $('#bulk-out');
    if (!text.trim()) { out.innerHTML = '<div class="alert err">الصق سطور القنوات الأول.</div>'; return; }
    const btn = $('#bulk-go'); btn.disabled = true; btn.textContent = 'جارٍ الإضافة…';
    try {
      const r = await api('/api/admin/channels/bulk', { method: 'POST', body: JSON.stringify({ text }) });
      out.innerHTML = `<div class="alert ${r.failed.length ? 'warn' : 'ok'}">تمت إضافة ${r.added} قناة${r.failed.length ? ' — فشل ' + r.failed.length : ''}. الروابط الجديدة بتتفحص دلوقتي وهتظهر حالتها في الجدول.</div>`
        + (r.failed.length ? `<div class="note" style="max-height:160px;overflow:auto">${r.failed.map((f) => `سطر ${f.line}: ${esc(f.reason)} — <span class="mono">${esc((f.text || '').slice(0, 60))}</span>`).join('<br>')}</div>` : '');
      $('#bulk-text').value = '';
      render();
    } catch (err) {
      out.innerHTML = `<div class="alert err">${esc(err.message)}</div>`;
    } finally { btn.disabled = false; btn.textContent = 'إضافة القنوات'; }
  };
}

function openChannelModal(ch) {
  const body = `
    ${field('اسم القناة', 'name', ch ? ch.name : '')}
    ${field('رقم القناة', 'number', ch ? ch.number : '', 'number')}
    ${field('التصنيف', 'category', ch ? ch.category : 'منوعات')}
    ${field('رابط البث (m3u8)', 'stream_url', ch ? ch.stream_url : '', 'text', 'dir="ltr" placeholder="https://server:8080/live/user/pass/123.m3u8"')}
    <div class="note" style="margin:-6px 0 10px">لو عندك ID بس من سيرفر المصدر، ضيفه في آخر الرابط مكان 123، أو استخدم «بيانات المصدر + مزامنة» في الإعدادات.</div>
    <div class="field"><label>الباقات (أرقام مفصولة بفاصلة)</label><input name="package_ids" value="${ch ? (ch.package_ids || []).join(',') : '1,2'}"></div>
    <div class="field"><label>الحالة</label><select name="active"><option value="1" ${!ch || ch.active ? 'selected' : ''}>شغالة</option><option value="0" ${ch && !ch.active ? 'selected' : ''}>موقوفة</option></select></div>`;
  modal(ch ? 'تعديل قناة' : 'قناة جديدة', body, async (o) => {
    o.package_ids = String(o.package_ids || '').split(',').map((x) => Number(x.trim())).filter(Boolean);
    o.active = o.active === '1';
    if (ch) await api('/api/admin/channels/' + ch.id, { method: 'PATCH', body: JSON.stringify(o) });
    else await api('/api/admin/channels', { method: 'POST', body: JSON.stringify(o) });
    toast('تم الحفظ'); render();
  });
}

function openLibModal(item) {
  const body = `
    ${field('العنوان', 'title', item ? item.title : '')}
    <div class="field"><label>النوع</label><select name="type"><option value="movie" ${!item || item.type === 'movie' ? 'selected' : ''}>فيلم</option><option value="series" ${item && item.type === 'series' ? 'selected' : ''}>مسلسل</option></select></div>
    ${field('السنة', 'year', item ? item.year : '')}
    ${field('التصنيف', 'genre', item ? item.genre : '')}
    ${field('المدة', 'duration', item ? item.duration : '')}
    ${field('التقييم', 'rating', item ? item.rating : '')}
    ${field('رابط البث (m3u8/mp4)', 'stream_url', item ? item.stream_url : '', 'text', 'dir="ltr"')}
    <div class="field"><label>الوصف</label><textarea name="description" rows="3">${esc(item ? item.description : '')}</textarea></div>`;
  modal(item ? 'تعديل عمل' : 'عمل جديد', body, async (o) => {
    if (item) await api('/api/admin/library/' + item.id, { method: 'PATCH', body: JSON.stringify(o) });
    else await api('/api/admin/library', { method: 'POST', body: JSON.stringify(o) });
    toast('تم الحفظ'); render();
  });
}

function openRecModal() {
  const body = `${field('العنوان', 'title')}${field('القناة', 'channel_name')}
    ${field('رابط البث', 'stream_url', '', 'text', 'dir="ltr"')}
    ${field('مدة الحفظ (ساعات)', 'keep_hours', '24', 'number')}`;
  modal('تسجيل جديد', body, async (o) => {
    await api('/api/admin/recordings', { method: 'POST', body: JSON.stringify(o) });
    toast('تمت الإضافة'); render();
  });
}

/* ------------------------------ boot ------------------------------ */
async function render() {
  const map = { dash, users, channels, library, recs, packages, settings };
  const fn = map[state.tab] || dash;
  $('#app').innerHTML = '<div style="padding:40px;text-align:center" class="note">جارٍ التحميل…</div>';
  try {
    $('#app').innerHTML = await fn();
  } catch (e) {
    if (e.status === 403) { $('#app').innerHTML = '<div class="admin-body"><div class="alert err">الصفحة دي لحساب الإدارة بس.</div></div>'; return; }
    throw e;
  }
}

(async function init() {
  try {
    const me = await api('/api/me');
    state.me = me.user;
    if (me.user.role !== 'admin') { $('#app').innerHTML = '<div class="admin-body"><div class="alert err">الصفحة دي لحساب الإدارة بس. <a href="/">رجوع للتطبيق</a></div></div>'; return; }
    const pk = await api('/api/admin/packages');
    state.packages = pk.packages;
    const h = (location.hash || '#dash').replace('#', '');
    state.tab = ['dash', 'users', 'channels', 'library', 'recs', 'packages', 'settings'].includes(h) ? h : 'dash';
    await render();
    bindActions();
    window.addEventListener('hashchange', async () => {
      const t = location.hash.replace('#', '');
      state.tab = ['dash', 'users', 'channels', 'library', 'recs', 'packages', 'settings'].includes(t) ? t : 'dash';
      await render();
    });
  } catch (e) {
    if (e.message !== 'unauth') $('#app').innerHTML = `<div class="admin-body"><div class="alert err">${esc(e.message)}</div></div>`;
  }
})();
