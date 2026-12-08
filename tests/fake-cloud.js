/* An in-memory stand-in for cloud.js, for tests: the same functions, the same answers,
   and the same rules about who can see what (firebase-setup/firestore.rules).
   Tests also use: fake.signInAs(uid), fake.down (everything answers "network"),
   fake.hang (nothing answers), fake.calls (method names, in order), fake.googleEmail,
   fake.loads (the arguments of each load). */
function makeFakeCloud() {
  const db = { accounts: {}, profiles: {}, usernames: {}, users: {}, progress: {} };
  let current = null;
  let nextId = 1;
  const fake = { db, calls: [], loads: [], down: false, hang: false, googleEmail: 'google@example.test' };
  const no = error => ({ ok: false, error });
  const newer = (have, change) => !have || change.t > have.t || (change.t === have.t && change.done);
  const yearOf = id => Number(String(id).slice(0, 4));
  const pick = (progress, years) => {
    const out = {};
    Object.keys(progress || {}).forEach(id => { if (years.includes(yearOf(id))) out[id] = progress[id]; });
    return out;
  };
  const who = uid => ({ ok: true, uid, email: db.accounts[uid].email, username: db.profiles[uid] ? db.profiles[uid].username : null });
  const partnersOf = uid => (db.users[uid] && db.users[uid].partners) || [];
  const method = (name, fn) => async (...args) => {
    fake.calls.push(name);
    if (fake.hang) return new Promise(() => {});
    if (fake.down) return no('network');
    return fn(...args);
  };
  const signedIn = fn => (...args) => (current ? fn(...args) : no('bad_token'));

  fake.signInAs = uid => { current = uid; };
  fake.makeAccount = (email, password, username) => {
    const uid = `u${nextId++}`;
    db.accounts[uid] = { email, password };
    if (username) { db.profiles[uid] = { username }; db.usernames[username.toLowerCase()] = uid; }
    return uid;
  };

  Object.assign(fake, {
    currentUid: method('currentUid', () => ({ ok: true, uid: current })),
    signUp: method('signUp', (email, password) => {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return no('bad_email');
      if (String(password).length < 6) return no('weak_password');
      if (Object.values(db.accounts).some(a => a.email === email)) return no('email_taken');
      current = fake.makeAccount(email, password);
      return who(current);
    }),
    signIn: method('signIn', (email, password) => {
      const uid = Object.keys(db.accounts).find(u => db.accounts[u].email === email && db.accounts[u].password === password);
      if (!uid) return no('bad_credentials');
      current = uid;
      return who(uid);
    }),
    signInWithGoogle: method('signInWithGoogle', () => {
      const uid = Object.keys(db.accounts).find(u => db.accounts[u].email === fake.googleEmail) || fake.makeAccount(fake.googleEmail, null);
      current = uid;
      return who(uid);
    }),
    resetPassword: method('resetPassword', () => ({ ok: true })),
    signOut: method('signOut', () => { current = null; return { ok: true }; }),
    claimUsername: method('claimUsername', signedIn(name => {
      const lower = name.toLowerCase();
      if (db.usernames[lower] && db.usernames[lower] !== current) return no('username_taken');
      const old = db.profiles[current] && db.profiles[current].username.toLowerCase();
      if (old && old !== lower) delete db.usernames[old];
      db.usernames[lower] = current;
      db.profiles[current] = { username: name };
      return { ok: true, username: name };
    })),
    save: method('save', signedIn(changes => {
      const mine = db.progress[current] = db.progress[current] || {};
      Object.keys(changes).forEach(id => { if (newer(mine[id], changes[id])) mine[id] = { done: !!changes[id].done, t: changes[id].t }; });
      const touched = [...new Set(Object.keys(changes).map(yearOf))];
      return { ok: true, progress: pick(mine, touched) };
    })),
    load: method('load', signedIn((years, partnerYears, myName) => {
      fake.loads.push({ years, partnerYears, myName });
      const mineList = partnersOf(current);
      const addedMe = Object.keys(db.users).filter(u => partnersOf(u).includes(current));
      const name = uid => (db.profiles[uid] ? db.profiles[uid].username : null);
      const partners = mineList.filter(name).map(p => (addedMe.includes(p)
        ? { username: name(p), status: 'mutual', progress: pick(db.progress[p], partnerYears) }
        : { username: name(p), status: 'waiting' }));
      const requests = addedMe.filter(u => !mineList.includes(u)).map(name).filter(Boolean);
      return { ok: true, progress: pick(db.progress[current], years), partners, requests };
    })),
    addPartner: method('addPartner', signedIn(username => {
      const them = db.usernames[String(username).toLowerCase()];
      if (!them) return no('no_such_user');
      if (them === current) return no('bad_request');
      const list = partnersOf(current);
      db.users[current] = { partners: list.includes(them) ? list : list.concat(them) };
      return { ok: true };
    })),
    removePartner: method('removePartner', signedIn(username => {
      const them = db.usernames[String(username).toLowerCase()];
      db.users[current] = { partners: partnersOf(current).filter(p => p !== them) };
      return { ok: true };
    })),
  });
  return fake;
}

// Runs async fn with empty storage, accounts on, a fresh fake cloud and no gap between
// refreshes (tests of the gap turn it on); then restores everything.
async function withFakeCloud(fn) {
  const saved = {};
  Object.keys(localStorage).filter(k => k.startsWith('br27.')).forEach(k => {
    saved[k] = localStorage.getItem(k);
    localStorage.removeItem(k);
  });
  const config = FIREBASE_CONFIG;
  FIREBASE_CONFIG = { projectId: 'test' };
  const fake = makeFakeCloud();
  setCloud(fake);
  const gap = REFRESH_GAP_MS;
  REFRESH_GAP_MS = 0;
  lastRefresh = 0;
  try {
    return await fn(fake);
  } finally {
    REFRESH_GAP_MS = gap;
    lastRefresh = 0;
    await signOutQuietly();
    setCloud(null);
    FIREBASE_CONFIG = config;
    Object.keys(localStorage).filter(k => k.startsWith('br27.')).forEach(k => localStorage.removeItem(k));
    Object.keys(saved).forEach(k => localStorage.setItem(k, saved[k]));
  }
}

// Clear any sync state a test left behind, without asking a cloud.
async function signOutQuietly() {
  clearTimeout(syncTimer);
  while (syncInFlight) await syncInFlight;
  setSyncState({ status: 'off', loading: false, partners: [], requests: [] });
}
