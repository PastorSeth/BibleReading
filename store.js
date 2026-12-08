/* ============================================================
   LOCAL PROGRESS — checkmarks, settings and the optional account,
   all kept in this phone's localStorage. Every checkmark is saved
   here first; syncing to the Google Sheet happens afterwards.

   Progress = { itemId: { done: true|false, t: time-in-ms } }
   When two copies disagree, the newer change wins; a tie counts
   as done.
   ============================================================ */

const KEYS = {
  progress: 'br27.progress',
  pending: 'br27.pending',
  account: 'br27.account',
  settings: 'br27.settings',
  partnerOrder: 'br27.partnerOrder', // { account: [partner, ...] }, lowercased
  dismissed: 'br27.dismissed',       // { account: [requester, ...] }, lowercased
  broughtOver: 'br27.broughtOver',   // [uid, ...]: accounts that brought over their Google Sheet checkmarks
  weekDone: 'br27.weekDone',         // { weeks: ['2027-12', ...], last: 'check' }: see "Finished weeks" below
};

const DEFAULT_SETTINGS = { showLinks: true, bibleApp: false, hideBehind: true, ntOnly: false };

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function mergeProgress(a, b) {
  const out = Object.assign({}, a);
  Object.keys(b || {}).forEach(id => {
    const mine = out[id], theirs = b[id];
    if (!mine || theirs.t > mine.t || (theirs.t === mine.t && theirs.done)) out[id] = theirs;
  });
  return out;
}

// Checkmarks saved before years existed ("w01d1-nt") belong to 2027.
function withYears(p) {
  const out = {};
  Object.keys(p).forEach(id => {
    const full = /^w\d\dd[1-5]-/.test(id) ? `2027-${id}` : id;
    out[full] = out[full] ? mergeProgress({ x: out[full] }, { x: p[id] }).x : p[id];
  });
  return out;
}

function readProgressKey(key) {
  const p = readJSON(key, {});
  if (!isPlainObject(p)) return {};
  const fixed = withYears(p);
  if (Object.keys(fixed).some(id => !(id in p))) writeJSON(key, fixed);
  return fixed;
}

function getProgress() {
  return readProgressKey(KEYS.progress);
}

function replaceProgress(p) {
  writeJSON(KEYS.progress, p);
}

function getPending() {
  return readProgressKey(KEYS.pending);
}

function setDone(id, done, now = Date.now()) {
  const entry = { done, t: now };
  const progress = getProgress();
  progress[id] = entry;
  replaceProgress(progress);
  const pending = getPending();
  pending[id] = entry;
  writeJSON(KEYS.pending, pending);
  return progress;
}

// Mark many readings at once (one write, not hundreds) and queue them to sync.
function setManyDone(ids, done, now = Date.now()) {
  const progress = getProgress(), pending = getPending();
  ids.forEach(id => { progress[id] = pending[id] = { done, t: now }; });
  replaceProgress(progress);
  writeJSON(KEYS.pending, pending);
  return progress;
}

// Drop the pending changes the server has now seen (anything newer stays queued).
function clearPending(sent) {
  const pending = getPending();
  Object.keys(sent || {}).forEach(id => {
    if (pending[id] && pending[id].t <= sent[id].t) delete pending[id];
  });
  writeJSON(KEYS.pending, pending);
}

// Only known settings come back; anything older (like a translation choice) is ignored.
function getSettings() {
  const s = readJSON(KEYS.settings, {});
  const stored = isPlainObject(s) ? s : {};
  const out = {};
  Object.keys(DEFAULT_SETTINGS).forEach(k => { out[k] = typeof stored[k] === 'boolean' ? stored[k] : DEFAULT_SETTINGS[k]; });
  return out;
}

function saveSettings(partial) {
  writeJSON(KEYS.settings, Object.assign(getSettings(), partial));
}

// The account on this phone (Firebase): { uid, email, username }; username is null
// until they pick one.
function getAccount() {
  const a = readJSON(KEYS.account, null);
  return isPlainObject(a) && typeof a.uid === 'string' && a.uid !== '' && typeof a.email === 'string'
    && (a.username === null || typeof a.username === 'string') ? a : null;
}

function saveAccount(a) {
  writeJSON(KEYS.account, { uid: a.uid, email: a.email || '', username: a.username || null });
}

// An account from before accounts moved to Firebase (December 2026): a username and token, no uid.
function hadOldAccount() {
  const a = readJSON(KEYS.account, null);
  return isPlainObject(a) && typeof a.token === 'string' && !a.uid;
}

// Merge checkmarks from elsewhere (the old Google Sheet) into this phone, newest change
// winning, and queue whatever changed to sync. Returns how many changed.
function queueChanges(entries) {
  const progress = getProgress(), pending = getPending();
  let changed = 0;
  Object.keys(entries || {}).forEach(id => {
    const merged = mergeProgress({ x: progress[id] }, { x: entries[id] }).x;
    if (merged !== progress[id]) { progress[id] = pending[id] = merged; changed++; }
  });
  replaceProgress(progress);
  writeJSON(KEYS.pending, pending);
  return changed;
}

function broughtOver(uid) {
  const list = readJSON(KEYS.broughtOver, []);
  return Array.isArray(list) && list.includes(uid);
}

function markBroughtOver(uid) {
  const list = readJSON(KEYS.broughtOver, []);
  writeJSON(KEYS.broughtOver, (Array.isArray(list) ? list : []).concat(uid));
}

function clearAccount() {
  localStorage.removeItem(KEYS.account);
}

/* ---------- Partners, as this phone shows them ----------
   The order of your partners and the partner requests you've dismissed
   are kept on this phone only, per account (so someone else signing in
   here has their own), and they stay through signing out. */

function perAccount(key, account) {
  const all = readJSON(key, {});
  const list = isPlainObject(all) ? all[String(account).toLowerCase()] : null;
  return Array.isArray(list) ? list.filter(n => typeof n === 'string') : [];
}

function savePerAccount(key, account, list) {
  const all = readJSON(key, {});
  const next = isPlainObject(all) ? all : {};
  next[String(account).toLowerCase()] = list.map(n => String(n).toLowerCase());
  writeJSON(key, next);
}

function getPartnerOrder(account) {
  return perAccount(KEYS.partnerOrder, account);
}

function savePartnerOrder(account, names) {
  savePerAccount(KEYS.partnerOrder, account, names);
}

// Partners in the saved order; anyone not in it yet (a new partner) goes at the end, as the server sent them.
function orderPartners(partners, order) {
  const at = p => { const i = order.indexOf(p.username.toLowerCase()); return i === -1 ? order.length : i; };
  return partners.map((p, i) => [p, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([p]) => p);
}

function getDismissed(account) {
  return perAccount(KEYS.dismissed, account);
}

function dismissRequest(account, name) {
  const list = getDismissed(account);
  if (!list.includes(name.toLowerCase())) list.push(name);
  savePerAccount(KEYS.dismissed, account, list);
}

// Bring back one dismissed request, or (with no name) all of them.
function forgetDismissed(account, name) {
  const list = name ? getDismissed(account).filter(n => n !== name.toLowerCase()) : [];
  savePerAccount(KEYS.dismissed, account, list);
}

/* ---------- Finished weeks, as this phone has celebrated them ----------
   Each finished week gets its little celebration once (unticking and
   ticking the last reading again doesn't replay it), and the next one
   is never the same as the last one shown. Kept on this phone only. */

function readWeekDone() {
  const v = readJSON(KEYS.weekDone, {});
  const d = isPlainObject(v) ? v : {};
  return { weeks: Array.isArray(d.weeks) ? d.weeks.filter(w => typeof w === 'string') : [], last: typeof d.last === 'string' ? d.last : null };
}

function weekCelebrated(year, week) {
  return readWeekDone().weeks.includes(`${year}-${week}`);
}

// Keeps the newest 120 (more than two years of weeks).
function noteWeekCelebrated(year, week) {
  const d = readWeekDone();
  if (!d.weeks.includes(`${year}-${week}`)) d.weeks.push(`${year}-${week}`);
  writeJSON(KEYS.weekDone, { weeks: d.weeks.slice(-120), last: d.last });
}

function lastWeekCelebration() {
  return readWeekDone().last;
}

function saveLastWeekCelebration(id) {
  const d = readWeekDone();
  writeJSON(KEYS.weekDone, { weeks: d.weeks, last: id });
}

// Back to a fresh, no-account phone. Settings (show online links) stay.
function resetLocal() {
  [KEYS.progress, KEYS.pending, KEYS.account].forEach(k => localStorage.removeItem(k));
}

function isDone(progress, id) {
  return !!(progress[id] && progress[id].done);
}

// tracks: null for the whole plan, or a list like ['nt'] ("New Testament only").
function inTracks(id, tracks) {
  return !tracks || tracks.includes(id.slice(-2));
}

function catchUpIds(progress, today, tracks = null) {
  return allItemIdsBefore(today).filter(id => inTracks(id, tracks) && !isDone(progress, id));
}

// How many plan days before today still have an unread passage (a "reading" = one day's set).
function catchUpDays(progress, today, tracks = null) {
  return new Set(catchUpIds(progress, today, tracks).map(id => id.replace(/-(nt|ot|ps|pr)$/, ''))).size;
}

// Days in a week with every passage read (a "reading" = one day's set).
function weekDaysDone(progress, year, week, tracks = null) {
  let n = 0;
  for (let d = 1; d <= 5; d++) {
    if (readingsFor(year, week, d).filter(r => inTracks(r.id, tracks)).every(r => isDone(progress, r.id))) n++;
  }
  return n;
}
