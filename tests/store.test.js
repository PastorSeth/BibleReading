// Runs fn with every br27.* key removed, then puts the originals back.
function withCleanStore(fn) {
  const saved = {};
  Object.keys(localStorage).filter(k => k.startsWith('br27.')).forEach(k => {
    saved[k] = localStorage.getItem(k);
    localStorage.removeItem(k);
  });
  try {
    return fn();
  } finally {
    Object.keys(localStorage).filter(k => k.startsWith('br27.')).forEach(k => localStorage.removeItem(k));
    Object.keys(saved).forEach(k => localStorage.setItem(k, saved[k]));
  }
}

test('store: merge newest wins', () => {
  const older = { x: { done: true, t: 1 } }, newer = { x: { done: false, t: 2 } };
  assertEqual(mergeProgress(older, newer), { x: { done: false, t: 2 } });
  assertEqual(mergeProgress(newer, older), { x: { done: false, t: 2 } });
  assertEqual(mergeProgress({ a: { done: true, t: 1 } }, { b: { done: true, t: 1 } }),
    { a: { done: true, t: 1 }, b: { done: true, t: 1 } });
});

test('store: merge tie prefers done', () => {
  const no = { x: { done: false, t: 5 } }, yes = { x: { done: true, t: 5 } };
  assertEqual(mergeProgress(no, yes).x.done, true);
  assertEqual(mergeProgress(yes, no).x.done, true);
});

test('store: setDone queues pending', () => withCleanStore(() => {
  setDone('2027-w01d1-nt', true, 10);
  assertEqual(getProgress(), { '2027-w01d1-nt': { done: true, t: 10 } });
  assertEqual(getPending(), { '2027-w01d1-nt': { done: true, t: 10 } });
  clearPending({ '2027-w01d1-nt': { done: true, t: 10 } });
  assertEqual(getPending(), {});
  setDone('2027-w01d1-nt', true, 10);
  setDone('2027-w01d1-nt', false, 20);
  clearPending({ '2027-w01d1-nt': { done: true, t: 10 } });
  assertEqual(getPending(), { '2027-w01d1-nt': { done: false, t: 20 } });
  assertEqual(getProgress()['2027-w01d1-nt'], { done: false, t: 20 });
}));

test('store: corrupt storage', () => withCleanStore(() => {
  localStorage.setItem('br27.progress', '{oops');
  localStorage.setItem('br27.account', 'nope');
  assertEqual(getProgress(), {});
  assertEqual(getAccount(), null);
  assertEqual(readJSON('br27.missing', 7), 7);
}));

test('store: settings defaults', () => withCleanStore(() => {
  assertEqual(getSettings(), { showLinks: true, bibleApp: false, hideBehind: true, ntOnly: false }, 'hiding how far behind is on for a new phone; links go to Logos or Biblia');
  saveSettings({ showLinks: false });
  assertEqual(getSettings(), { showLinks: false, bibleApp: false, hideBehind: true, ntOnly: false });
  saveSettings({ hideBehind: false, ntOnly: true, bibleApp: true });
  assertEqual(getSettings(), { showLinks: false, bibleApp: true, hideBehind: false, ntOnly: true }, 'and stays off once someone turns it off');
}));

test('store: an old translation setting is ignored', () => withCleanStore(() => {
  localStorage.setItem('br27.settings', '{"translation":"kjv","showLinks":true}');
  assertEqual(getSettings(), { showLinks: true, bibleApp: false, hideBehind: true, ntOnly: false });
}));

test('store: account', () => withCleanStore(() => {
  assertEqual(getAccount(), null);
  saveAccount({ uid: 'u1', email: 'seth@example.test', username: 'Seth' });
  assertEqual(getAccount(), { uid: 'u1', email: 'seth@example.test', username: 'Seth' });
  saveAccount({ uid: 'u2', email: 'new@example.test' });
  assertEqual(getAccount(), { uid: 'u2', email: 'new@example.test', username: null }, 'no username picked yet');
  clearAccount();
  assertEqual(getAccount(), null);
}));

test('store: an account from the Google Sheet days is recognized, not used', () => withCleanStore(() => {
  localStorage.setItem('br27.account', '{"username":"Seth","token":"t1"}');
  assertEqual(getAccount(), null);
  assertEqual(hadOldAccount(), true);
  saveAccount({ uid: 'u1', email: 'a@example.test', username: 'Seth' });
  assertEqual(hadOldAccount(), false);
}));

test('store: brought-over checkmarks merge in, newest wins, and queue to sync', () => withCleanStore(() => {
  setDone('2027-w01d1-nt', true, 50);
  clearPending(getPending());
  const n = queueChanges({ '2027-w01d1-nt': { done: false, t: 10 }, '2027-w01d2-nt': { done: true, t: 20 }, '2027-w01d3-nt': { done: true, t: 30 } });
  assertEqual(n, 2, 'the older change to Monday loses');
  assertEqual(getProgress()['2027-w01d1-nt'], { done: true, t: 50 });
  assertEqual(Object.keys(getPending()).sort(), ['2027-w01d2-nt', '2027-w01d3-nt']);
  assertEqual(broughtOver('u1'), false);
  markBroughtOver('u1');
  assertEqual([broughtOver('u1'), broughtOver('u2')], [true, false]);
}));

test('store: older year-less checkmarks are kept as 2027', () => withCleanStore(() => {
  localStorage.setItem('br27.progress', '{"w01d1-nt":{"done":true,"t":5},"2027-w01d1-ot":{"done":true,"t":6}}');
  localStorage.setItem('br27.pending', '{"w01d2-pr":{"done":true,"t":7}}');
  assertEqual(getProgress(), { '2027-w01d1-nt': { done: true, t: 5 }, '2027-w01d1-ot': { done: true, t: 6 } });
  assertEqual(getPending(), { '2027-w01d2-pr': { done: true, t: 7 } });
}));

test('store: catch-up', () => {
  const ids = catchUpIds({ '2027-w01d1-nt': { done: true, t: 1 } }, new Date(2027, 0, 6));
  assertEqual(ids.length, 5);
  assertEqual(ids[0], '2027-w01d1-ot');
  assertEqual(catchUpIds({ '2027-w01d1-nt': { done: false, t: 2 } }, new Date(2027, 0, 6)).length, 6);
});

test('store: weekDaysDone counts only fully read days', () => {
  const p = { '2027-w02d1-nt': { done: true, t: 1 }, '2027-w02d1-ot': { done: true, t: 1 }, '2027-w02d1-ps': { done: true, t: 1 },
    '2027-w02d3-ps': { done: true, t: 1 }, '2027-w02d4-pr': { done: false, t: 2 }, '2027-w01d1-nt': { done: true, t: 1 } };
  assertEqual(weekDaysDone(p, 2027, 2), 1);
  assertEqual(weekDaysDone({}, 2027, 2), 0);
});

test('store: resetLocal keeps settings', () => withCleanStore(() => {
  saveSettings({ showLinks: false });
  setDone('2027-w01d1-nt', true, 1);
  saveAccount({ uid: 'u1', email: 'a@example.test', username: 'Seth' });
  resetLocal();
  assertEqual(getProgress(), {});
  assertEqual(getPending(), {});
  assertEqual(getAccount(), null);
  assertEqual(getSettings().showLinks, false);
}));

test('store: setManyDone marks a batch at once and queues it to sync', () => withCleanStore(() => {
  setDone('2027-w01d1-nt', false, 5);
  setManyDone(['2027-w01d1-nt', '2027-w01d1-ot'], true, 50);
  assertEqual(getProgress(), { '2027-w01d1-nt': { done: true, t: 50 }, '2027-w01d1-ot': { done: true, t: 50 } });
  assertEqual(Object.keys(getPending()).sort(), ['2027-w01d1-nt', '2027-w01d1-ot']);
}));

test('store: catchUpDays counts days with anything unread', () => {
  const wed = new Date(2027, 0, 6, 9);
  assertEqual(catchUpDays({}, wed), 2);
  assertEqual(catchUpDays({ '2027-w01d1-nt': { done: true, t: 1 }, '2027-w01d1-ot': { done: true, t: 1 }, '2027-w01d1-ps': { done: true, t: 1 } }, wed), 1);
  assertEqual(catchUpDays({ '2027-w01d1-nt': { done: true, t: 1 } }, wed), 2, 'a part-read day still counts');
});

test('store: catch-up and day counts can look at the New Testament only', () => {
  const wed = new Date(2027, 0, 6, 9);
  const ntDone = { '2027-w01d1-nt': { done: true, t: 1 }, '2027-w01d2-nt': { done: true, t: 1 } };
  assertEqual(catchUpIds({}, wed, ['nt']), ['2027-w01d1-nt', '2027-w01d2-nt']);
  assertEqual(catchUpDays(ntDone, wed, ['nt']), 0);
  assertEqual(catchUpDays(ntDone, wed), 2, 'the full plan still counts the other readings');
  assertEqual(weekDaysDone(ntDone, 2027, 1, ['nt']), 2);
  assertEqual(weekDaysDone(ntDone, 2027, 1), 0);
});

test('store: partner order is kept per account on this phone', () => withCleanStore(() => {
  assertEqual(getPartnerOrder('Seth'), []);
  savePartnerOrder('Seth', ['Mark', 'anna']);
  assertEqual(getPartnerOrder('seth'), ['mark', 'anna']);
  assertEqual(getPartnerOrder('Kim'), [], 'another account on this phone has its own');
  const ps = [{ username: 'Anna' }, { username: 'Jo' }, { username: 'Mark' }];
  assertEqual(orderPartners(ps, ['mark', 'anna']).map(p => p.username), ['Mark', 'Anna', 'Jo'], 'new partners go at the end');
  assertEqual(orderPartners(ps, []).map(p => p.username), ['Anna', 'Jo', 'Mark']);
  localStorage.setItem('br27.partnerOrder', '{oops');
  assertEqual(getPartnerOrder('Seth'), []);
}));

test('store: dismissed requests are kept per account on this phone', () => withCleanStore(() => {
  dismissRequest('Seth', 'Jo');
  dismissRequest('Seth', 'jo');
  assertEqual(getDismissed('seth'), ['jo']);
  assertEqual(getDismissed('Kim'), []);
  forgetDismissed('Seth', 'JO');
  assertEqual(getDismissed('Seth'), []);
  dismissRequest('Seth', 'Jo');
  dismissRequest('Seth', 'Al');
  forgetDismissed('Seth');
  assertEqual(getDismissed('Seth'), [], 'with no name, all of them');
}));

test('store: signing out keeps the partner order and dismissals for next time', () => withCleanStore(() => {
  savePartnerOrder('Seth', ['mark']);
  dismissRequest('Seth', 'Jo');
  resetLocal();
  assertEqual(getPartnerOrder('Seth'), ['mark']);
  assertEqual(getDismissed('Seth'), ['jo']);
}));
