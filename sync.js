'use strict';
/*
 * Durable backup.
 *
 * Hosting containers can be replaced on every deploy, so the database file alone
 * is not durable. Every write schedules a snapshot of the whole database which is
 * committed to the project's private repository. On boot the newest snapshot is
 * restored before the app starts serving, so settings, channels, films and users
 * survive restarts and redeploys.
 */
const { dumpAll, restoreAll, getRev } = require('./db');

const TOKEN = process.env.GITHUB_TOKEN || '';
const REPO = process.env.GITHUB_REPO || '';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const FILE = process.env.SNAPSHOT_PATH || 'data/snapshot.json';

const enabled = Boolean(TOKEN && REPO);
let timer = null;
let running = false;
let pending = false;

async function gh(pathname, opts = {}) {
  const url = 'https://api.github.com' + pathname;
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: 'Bearer ' + TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'signal-app',
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (e) { json = { raw: text }; }
  return { ok: res.ok, status: res.status, json };
}

async function pullSnapshot() {
  if (!enabled) return null;
  const r = await gh(`/repos/${REPO}/contents/${FILE}?ref=${BRANCH}`);
  if (!r.ok || !r.json || !r.json.content) return null;
  try {
    const raw = Buffer.from(r.json.content, 'base64').toString('utf8');
    return { sha: r.json.sha, snapshot: JSON.parse(raw) };
  } catch (e) { return null; }
}

async function pushSnapshot() {
  if (!enabled) return { ok: false, reason: 'backup-not-configured' };
  const snap = dumpAll();
  const body = JSON.stringify(snap, null, 1);
  const content = Buffer.from(body, 'utf8').toString('base64');
  let sha = null;
  const head = await gh(`/repos/${REPO}/contents/${FILE}?ref=${BRANCH}`);
  if (head.ok && head.json && head.json.sha) sha = head.json.sha;
  const put = await gh(`/repos/${REPO}/contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: `data: snapshot rev ${snap.rev}`,
      content,
      branch: BRANCH,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!put.ok) return { ok: false, reason: 'github ' + put.status, detail: put.json && put.json.message };
  return { ok: true, rev: snap.rev };
}

function scheduleSave(delay = 2500) {
  if (!enabled) return;
  if (timer) return;
  timer = setTimeout(async () => {
    timer = null;
    if (running) { pending = true; return; }
    running = true;
    try {
      const res = await pushSnapshot();
      if (!res.ok) console.error('[backup] failed:', res.reason, res.detail || '');
    } catch (e) { console.error('[backup] error:', e.message); }
    running = false;
    if (pending) { pending = false; scheduleSave(500); }
  }, delay);
}

async function restoreNewest() {
  if (!enabled) return { restored: false, reason: 'backup-not-configured' };
  const got = await pullSnapshot();
  if (!got) return { restored: false, reason: 'no-snapshot' };
  const remoteRev = Number(got.snapshot && got.snapshot.rev) || 0;
  const localRev = getRev();
  if (remoteRev <= localRev) return { restored: false, reason: 'local-newer', remoteRev, localRev };
  const ok = restoreAll(got.snapshot);
  return { restored: ok, remoteRev, localRev };
}

module.exports = { enabled, scheduleSave, restoreNewest, pushSnapshot, pullSnapshot };
