/* ============================================================
   SYNC — the optional link between this phone and the cloud
   (Firebase, through cloud.js). Checkmarks are always saved on the
   phone first (store.js); this sends them up when it can, and
   brings back the person's own progress from other phones plus
   their reading partners' checkmarks. If the cloud can't be
   reached, nothing is lost: changes wait and go out next time.

   cloud.js (and Firebase with it) is only loaded when needed: when
   someone has an account, or opens the Account tab.
   ============================================================ */

let fetchImpl = null;
let API_TIMEOUT_MS = 20000; // give up on a request after 20 seconds
const SIGN_IN_TIMEOUT_MS = 180000; // the Google window waits for the person, not the network
// loading: true while the cloud is being asked for partners (the Account page shows it).
let syncState = { status: 'off', loading: false, partners: [], requests: [] };
const syncListeners = [];
let syncInFlight = null;
let syncTimer = null;
let cloudImpl = null;
let cloudLoading = null;

function setFetch(fn) {
  fetchImpl = fn;
}

// Tests swap in a stand-in for cloud.js.
function setCloud(fake) {
  cloudImpl = fake;
  cloudLoading = null;
}

function syncEnabled() {
  return !!FIREBASE_CONFIG;
}

function getSyncState() {
  return syncState;
}

function onSyncChange(fn) {
  syncListeners.push(fn);
}

function setSyncState(patch) {
  const next = Object.assign({}, syncState, patch);
  if (JSON.stringify(next) === JSON.stringify(syncState)) return; // nothing changed
  syncState = next;
  syncListeners.forEach(fn => fn(syncState));
}

function hasPending() {
  return Object.keys(getPending()).length > 0;
}

function withTimeout(promise, ms) {
  let timer;
  const late = new Promise(resolve => { timer = setTimeout(() => resolve({ ok: false, error: 'network' }), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

// Load cloud.js once. Answers null if it can't be loaded (offline, say); the next ask tries again.
function loadCloud() {
  if (cloudImpl) return Promise.resolve(cloudImpl);
  if (!syncEnabled()) return Promise.resolve(null);
  if (!cloudLoading) {
    cloudLoading = import('./cloud.js')
      .then(m => { cloudImpl = m.connect(FIREBASE_CONFIG); return cloudImpl; })
      .catch(() => { cloudLoading = null; return null; });
  }
  return cloudLoading;
}

// Ask the cloud. Never rejects: a failure, or no answer in time, counts as "network".
async function ask(method, ...args) {
  const limit = method === 'signInWithGoogle' ? SIGN_IN_TIMEOUT_MS : API_TIMEOUT_MS;
  try {
    // Already loaded: call straight away, so the Google window opens inside the tap
    // (browsers block windows opened after waiting).
    const cloud = cloudImpl || await withTimeout(loadCloud(), API_TIMEOUT_MS);
    if (!cloud || typeof cloud[method] !== 'function') return { ok: false, error: 'network' };
    const res = await withTimeout(Promise.resolve(cloud[method](...args)), limit);
    return res && typeof res === 'object' ? res : { ok: false, error: 'network' };
  } catch (err) {
    return { ok: false, error: 'network' };
  }
}

// The years whose checkmarks are fetched: every plan year so far, and next year's.
function syncYears(now = new Date()) {
  const years = [];
  for (let y = FIRST_YEAR; y <= now.getFullYear() + 1; y++) years.push(y);
  return years;
}

function handleSyncError(res) {
  if (res.error === 'bad_token') {
    clearAccount();
    setSyncState({ status: 'signed-out-expired', partners: [], requests: [] });
  } else {
    setSyncState({ status: hasPending() ? 'offline' : 'synced' });
  }
  return syncState;
}

// Sync works once there's an account with a username.
function readyAccount() {
  const account = getAccount();
  return syncEnabled() && account && account.username ? account : null;
}

async function runSync(uploadAll, saveOnly) {
  const account = readyAccount();
  if (!account) {
    if (syncState.status !== 'signed-out-expired') setSyncState({ status: 'off', partners: [], requests: [] });
    return syncState;
  }
  if (!saveOnly) setSyncState({ loading: true });
  try {
    await talkToCloud(account, uploadAll, saveOnly);
  } finally {
    setSyncState({ loading: false });
  }
  return syncState;
}

async function talkToCloud(account, uploadAll, saveOnly) {
  // If the person signed out (or in as someone else) while we waited, drop this result.
  const stillSameAccount = () => { const a = getAccount(); return !!a && a.uid === account.uid; };

  const who = await ask('currentUid');
  if (!stillSameAccount()) return syncState;
  if (!who.ok) return handleSyncError(who);
  if (who.uid !== account.uid) return handleSyncError({ error: 'bad_token' }); // the session ended

  const changes = uploadAll ? getProgress() : getPending();
  if (Object.keys(changes).length) {
    const saved = await ask('save', changes);
    if (!stillSameAccount()) return syncState;
    if (!saved.ok) return handleSyncError(saved);
    replaceProgress(mergeProgress(getProgress(), saved.progress || {}));
    clearPending(changes);
  }
  if (saveOnly) {
    setSyncState({ status: hasPending() ? 'pending' : 'synced' });
    return syncState;
  }

  const years = syncYears();
  const loaded = await ask('load', years, years);
  if (!stillSameAccount()) return syncState;
  if (!loaded.ok) return handleSyncError(loaded);
  replaceProgress(mergeProgress(getProgress(), loaded.progress || {}));
  setSyncState({
    status: hasPending() ? 'pending' : 'synced',
    loading: false,
    partners: loaded.partners || [],
    requests: loaded.requests || [],
  });
  return syncState;
}

// One sync at a time; a request made while one is running waits for it, then runs.
// saveOnly sends this phone's changes without fetching partners (after a tick).
async function syncNow({ uploadAll = false, saveOnly = false } = {}) {
  while (syncInFlight) await syncInFlight;
  syncInFlight = runSync(uploadAll, saveOnly);
  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

// A full sync soon (the app coming back to the screen, going online).
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncNow(); }, 1500);
}

// Called after a checkmark changes on this phone: send it soon, quietly.
function noteLocalChange() {
  if (readyAccount()) {
    setSyncState({ status: 'pending' });
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncNow({ saveOnly: true }); }, 1500);
  }
}

/* ---------- Signing in ---------- */

// After any sign-in: remember who it is; with a username, bring this phone's checkmarks along.
async function afterSignIn(res) {
  if (!res.ok) return res;
  saveAccount({ uid: res.uid, email: res.email, username: res.username });
  if (res.username) await syncNow({ uploadAll: true });
  return res;
}

function signUp(email, password) {
  return ask('signUp', String(email).trim(), password).then(afterSignIn);
}

function signIn(email, password) {
  return ask('signIn', String(email).trim(), password).then(afterSignIn);
}

function signInWithGoogle() {
  return ask('signInWithGoogle').then(afterSignIn);
}

function resetPassword(email) {
  const address = String(email || '').trim();
  if (!address) return Promise.resolve({ ok: false, error: 'need_email' });
  return ask('resetPassword', address);
}

const USERNAME_RULE = /^[A-Za-z0-9_]{3,20}$/;

// Pick a username (the first time) or change it.
async function chooseUsername(name) {
  const account = getAccount();
  if (!account) return { ok: false, error: 'bad_token' };
  const wanted = String(name || '').trim();
  if (!USERNAME_RULE.test(wanted)) return { ok: false, error: 'invalid_username' };
  const first = !account.username;
  const res = await ask('claimUsername', wanted);
  if (res.error === 'bad_token') handleSyncError(res);
  if (!res.ok) return res;
  saveAccount(Object.assign({}, account, { username: res.username }));
  await syncNow({ uploadAll: first });
  return res;
}

async function signOut() {
  clearTimeout(syncTimer);
  while (syncInFlight) await syncInFlight; // let a running sync finish first
  if (getAccount()) await ask('signOut');
  resetLocal();
  setSyncState({ status: 'off', partners: [], requests: [] });
}

/* ---------- Partners ---------- */

async function partnerAction(method, name) {
  if (!readyAccount()) return { ok: false, error: 'bad_token' };
  const res = await ask(method, String(name || '').trim());
  if (res.error === 'bad_token') handleSyncError(res);
  if (res.ok) await syncNow();
  return res;
}

function addPartner(name) {
  return partnerAction('addPartner', name);
}

function removePartner(name) {
  return partnerAction('removePartner', name);
}

/* ---------- Bringing over the old Google Sheet account ---------- */

// The old Apps Script. Never rejects: anything other than a JSON reply counts as "network".
async function legacyApi(action, fields) {
  try {
    const doFetch = fetchImpl || ((url, opts) => window.fetch(url, opts));
    const controller = new AbortController();
    const res = await withTimeout(doFetch(LEGACY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, fields)),
      signal: controller.signal,
    }), API_TIMEOUT_MS);
    if (!res || typeof res.text !== 'function') { controller.abort(); return { ok: false, error: 'network' }; } // timed out
    if (!res.ok) return { ok: false, error: 'network' };
    const data = JSON.parse(await res.text());
    return data && typeof data === 'object' ? data : { ok: false, error: 'network' };
  } catch (err) {
    return { ok: false, error: 'network' };
  }
}

// Sign in to the old account once, copy its checkmarks onto this phone (newest wins),
// sign that old session out, and sync them up to the new account.
async function bringOver(username, pin) {
  const account = readyAccount();
  if (!account) return { ok: false, error: 'bad_token' };
  if (!LEGACY_ENDPOINT) return { ok: false, error: 'network' };
  const old = await legacyApi('signin', { username: String(username || '').trim(), pin: String(pin || '') });
  if (!old.ok) return old.error === 'bad_credentials' ? { ok: false, error: 'old_bad_credentials' } : old;
  const loaded = await legacyApi('load', { username: old.username, token: old.token });
  if (!loaded.ok) return loaded;
  legacyApi('signout', { username: old.username, token: old.token }); // tidy up; no need to wait
  const count = queueChanges(withYears(loaded.progress || {}));
  markBroughtOver(account.uid);
  await syncNow();
  return { ok: true, count, partners: (loaded.partners || []).map(p => p.username) };
}
