// sync.js against tests/fake-cloud.js (a stand-in for Firebase with the same rules).

const tick = (id, done, t) => ({ [id]: { done, t } });

// An account on this phone that's ready to sync.
async function readyPhone(fake, username = 'Seth') {
  await signUp(`${username.toLowerCase()}@example.test`, 'secret1');
  await chooseUsername(username);
  fake.calls.length = 0;
  return getAccount();
}

test('sync: off with no Firebase config', async () => {
  const config = FIREBASE_CONFIG;
  FIREBASE_CONFIG = null;
  try {
    assertEqual(syncEnabled(), false);
    assertEqual((await syncNow()).status, 'off');
  } finally {
    FIREBASE_CONFIG = config;
  }
});

test('sync: creating an account remembers it, then waits for a username', () => withFakeCloud(async fake => {
  const res = await signUp(' new@example.test ', 'secret1');
  assertEqual(res.ok, true);
  assertEqual(getAccount(), { uid: res.uid, email: 'new@example.test', username: null });
  assert(!fake.calls.includes('save'), 'nothing syncs before a username');
}));

test('sync: sign-up errors come back as reasons', () => withFakeCloud(async () => {
  assertEqual((await signUp('not-an-email', 'secret1')).error, 'bad_email');
  assertEqual((await signUp('a@example.test', '123')).error, 'weak_password');
  await signUp('a@example.test', 'secret1');
  assertEqual((await signUp('a@example.test', 'secret2')).error, 'email_taken');
}));

test('sync: picking a username uploads this phone\'s checkmarks', () => withFakeCloud(async fake => {
  setDone('2027-w01d1-nt', true, 10);
  const { uid } = (await signUp('seth@example.test', 'secret1'));
  const res = await chooseUsername('Seth');
  assertEqual(res.ok, true);
  assertEqual(getAccount().username, 'Seth');
  assertEqual(fake.db.progress[uid]['2027-w01d1-nt'], { done: true, t: 10 });
  assertEqual(getPending(), {});
  assertEqual(getSyncState().status, 'synced');
}));

test('sync: usernames follow the rules and are unique', () => withFakeCloud(async fake => {
  fake.makeAccount('anna@example.test', 'secret1', 'Anna');
  await signUp('seth@example.test', 'secret1');
  fake.calls.length = 0;
  assertEqual((await chooseUsername('no spaces')).error, 'invalid_username');
  assertEqual((await chooseUsername('ab')).error, 'invalid_username');
  assertEqual(fake.calls.includes('claimUsername'), false, 'checked on the phone first');
  assertEqual((await chooseUsername('anna')).error, 'username_taken', 'case doesn\'t matter');
  assertEqual((await chooseUsername('Seth')).ok, true);
  assertEqual((await chooseUsername('Seth_P')).ok, true, 'changing it later');
  assertEqual(getAccount().username, 'Seth_P');
  assertEqual(fake.db.usernames.seth, undefined, 'the old name is free again');
}));

test('sync: signing in brings this account\'s checkmarks to the phone', () => withFakeCloud(async fake => {
  const uid = fake.makeAccount('seth@example.test', 'secret1', 'Seth');
  fake.db.progress[uid] = tick('2027-w01d2-ot', true, 20);
  setDone('2027-w01d1-nt', true, 10);
  const res = await signIn('seth@example.test', 'secret1');
  assertEqual(res.ok, true);
  assertEqual(getAccount(), { uid, email: 'seth@example.test', username: 'Seth' });
  assertEqual(Object.keys(getProgress()).sort(), ['2027-w01d1-nt', '2027-w01d2-ot']);
  assertEqual(Object.keys(fake.db.progress[uid]).sort(), ['2027-w01d1-nt', '2027-w01d2-ot'], 'and this phone\'s go up');
}));

test('sync: a wrong password saves no account', () => withFakeCloud(async fake => {
  fake.makeAccount('seth@example.test', 'secret1', 'Seth');
  assertEqual((await signIn('seth@example.test', 'nope!!')).error, 'bad_credentials');
  assertEqual(getAccount(), null);
}));

test('sync: signing in with Google', () => withFakeCloud(async fake => {
  fake.googleEmail = 'seth@gmail.test';
  const res = await signInWithGoogle();
  assertEqual(res.ok, true);
  assertEqual(getAccount(), { uid: res.uid, email: 'seth@gmail.test', username: null });
}));

test('sync: a password reset needs an email', () => withFakeCloud(async fake => {
  assertEqual((await resetPassword('  ')).error, 'need_email');
  assertEqual(fake.calls.includes('resetPassword'), false);
  assertEqual((await resetPassword('seth@example.test')).ok, true);
}));

test('sync: a tick goes up quietly, without fetching partners', () => withFakeCloud(async fake => {
  const { uid } = await readyPhone(fake);
  setDone('2027-w01d1-nt', true, 10);
  const states = [];
  onSyncChange(s => states.push(s.loading));
  await syncNow({ saveOnly: true });
  assertEqual(fake.calls, ['currentUid', 'save']);
  assertEqual(fake.db.progress[uid]['2027-w01d1-nt'], { done: true, t: 10 });
  assertEqual(getPending(), {});
  assertEqual(getSyncState().status, 'synced');
  assert(!states.includes(true), 'no "loading" for a quiet save');
}));

test('sync: a full sync brings partners and who added you', () => withFakeCloud(async fake => {
  const anna = fake.makeAccount('anna@example.test', 'secret1', 'Anna');
  const mark = fake.makeAccount('mark@example.test', 'secret1', 'Mark');
  const jo = fake.makeAccount('jo@example.test', 'secret1', 'Jo');
  const { uid } = await readyPhone(fake);
  fake.db.users[uid] = { partners: [anna, mark] };
  fake.db.users[anna] = { partners: [uid] };
  fake.db.users[jo] = { partners: [uid] };
  fake.db.progress[anna] = tick('2027-w01d1-nt', true, 5);
  const state = await syncNow();
  assertEqual(state.partners, [
    { username: 'Anna', status: 'mutual', progress: tick('2027-w01d1-nt', true, 5) },
    { username: 'Mark', status: 'waiting' },
  ]);
  assertEqual(state.requests, ['Jo']);
}));

test('sync: two phones, newest change wins', () => withFakeCloud(async fake => {
  const { uid } = await readyPhone(fake);
  fake.db.progress[uid] = tick('2027-w01d1-nt', true, 50); // the other phone, later
  setDone('2027-w01d1-nt', false, 20); // this phone, earlier
  await syncNow();
  assertEqual(fake.db.progress[uid]['2027-w01d1-nt'], { done: true, t: 50 });
  assertEqual(getProgress()['2027-w01d1-nt'], { done: true, t: 50 });
}));

test('sync: if the session ended, the phone signs out but keeps its checkmarks', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  setDone('2027-w01d1-nt', true, 10);
  fake.signInAs(null);
  const state = await syncNow();
  assertEqual(state.status, 'signed-out-expired');
  assertEqual(getAccount(), null);
  assertEqual(getProgress()['2027-w01d1-nt'], { done: true, t: 10 });
}));

test('sync: offline keeps changes waiting', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  setDone('2027-w01d1-nt', true, 10);
  fake.down = true;
  assertEqual((await syncNow()).status, 'offline');
  assertEqual(Object.keys(getPending()), ['2027-w01d1-nt']);
  fake.down = false;
  assertEqual((await syncNow()).status, 'synced');
  assertEqual(getPending(), {});
}));

test('sync: a request that never answers times out as offline', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  setDone('2027-w01d1-nt', true, 10);
  const saved = API_TIMEOUT_MS;
  API_TIMEOUT_MS = 30;
  fake.hang = true;
  try {
    assertEqual((await syncNow()).status, 'offline');
  } finally {
    API_TIMEOUT_MS = saved;
    fake.hang = false;
  }
}));

test('sync: loading is on while partners load, and off after, even when it fails', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  const seen = [];
  onSyncChange(s => seen.push(s.loading));
  await syncNow();
  assertEqual([seen.includes(true), getSyncState().loading], [true, false]);
  fake.down = true;
  await syncNow();
  assertEqual(getSyncState().loading, false);
}));

test('sync: signing out empties the phone', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  setDone('2027-w01d1-nt', true, 10);
  await signOut();
  assertEqual(fake.calls.includes('signOut'), true);
  assertEqual([getAccount(), getProgress(), getPending(), getSyncState().status], [null, {}, {}, 'off']);
}));

test('sync: adding and removing partners', () => withFakeCloud(async fake => {
  const anna = fake.makeAccount('anna@example.test', 'secret1', 'Anna');
  const { uid } = await readyPhone(fake);
  assertEqual((await addPartner('nobody')).error, 'no_such_user');
  assertEqual((await addPartner('seth')).error, 'bad_request');
  assertEqual((await addPartner(' anna ')).ok, true);
  assertEqual(fake.db.users[uid].partners, [anna]);
  assertEqual(getSyncState().partners.map(p => p.status), ['waiting'], 'synced after adding');
  assertEqual((await removePartner('Anna')).ok, true);
  assertEqual(fake.db.users[uid].partners, []);
}));

test('sync: listeners only hear real changes', () => {
  let n = 0;
  onSyncChange(() => { n++; });
  const before = getSyncState();
  setSyncState({ status: before.status, partners: before.partners, requests: before.requests });
  assertEqual(n, 0);
});

// The old Google Sheet, for "Bring over my old checkmarks".
const reply = (obj, status = 200) => ({ ok: status < 400, status, text: async () => JSON.stringify(obj) });
function oldSheet(sent) {
  return async (url, opts) => {
    const body = JSON.parse(opts.body);
    sent.push(body.action);
    if (body.action === 'signin') {
      return body.pin === '1234' ? reply({ ok: true, username: 'SethOld', token: 'tok' }) : reply({ ok: false, error: 'bad_credentials' });
    }
    if (body.action === 'load') {
      return reply({ ok: true, progress: { 'w01d1-nt': { done: true, t: 5 }, '2026-w10d1-ot': { done: true, t: 6 } }, partners: [{ username: 'Anna' }] });
    }
    return reply({ ok: true });
  };
}

test('sync: bringing over the old Google Sheet checkmarks', () => withFakeCloud(async fake => {
  const { uid } = await readyPhone(fake);
  const sent = [];
  setFetch(oldSheet(sent));
  try {
    assertEqual((await bringOver('SethOld', '9999')).error, 'old_bad_credentials');
    assertEqual(broughtOver(uid), false);
    const res = await bringOver(' SethOld ', '1234');
    assertEqual([res.ok, res.count, res.partners], [true, 2, ['Anna']]);
    assertEqual(Object.keys(fake.db.progress[uid]).sort(), ['2026-w10d1-ot', '2027-w01d1-nt'], 'old year-less ids land in 2027, and go up');
    assertEqual(broughtOver(uid), true);
    assertEqual(sent, ['signin', 'signin', 'load', 'signout']);
  } finally {
    setFetch(null);
  }
}));
