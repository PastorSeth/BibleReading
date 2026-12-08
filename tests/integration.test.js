// Two phones, one account: sync.js through the fake cloud (tests/fake-cloud.js).
const phoneKeys = () => Object.keys(localStorage).filter(k => k.startsWith('br27.'));
const snapshotPhone = () => Object.fromEntries(phoneKeys().map(k => [k, localStorage.getItem(k)]));
function usePhone(snap) {
  phoneKeys().forEach(k => localStorage.removeItem(k));
  Object.entries(snap).forEach(([k, v]) => localStorage.setItem(k, v));
}

test('integration: signing out during a sync leaves an empty phone', () => withFakeCloud(async () => {
  await signUp('seth@example.test', 'secret1');
  await chooseUsername('Seth');
  setDone('2027-w01d1-nt', true, 10);
  const inFlight = syncNow();
  await signOut();
  await inFlight;
  assertEqual(getAccount(), null);
  assertEqual(getProgress(), {});
  assertEqual(getSyncState().status, 'off');
}));

test('integration: two phones converge on the newest change', () => withFakeCloud(async () => {
  const y = planYearFor(new Date()); // refreshes fetch the current plan year
  const nt = `${y}-w01d1-nt`, ot = `${y}-w01d1-ot`;
  await signUp('seth@example.test', 'secret1');
  await chooseUsername('Seth');
  setDone(nt, true, 100);
  await syncNow();
  const phoneA = snapshotPhone();

  usePhone({});
  await signIn('seth@example.test', 'secret1');
  assertEqual(getProgress()[nt].done, true, 'phone B gets phone A\'s tick');
  setDone(nt, false, 200); // B unticks while offline...
  const phoneB = snapshotPhone();

  usePhone(phoneA);
  setDone(ot, true, 300); // ...while A ticks something else
  await syncNow();
  const phoneA2 = snapshotPhone();

  usePhone(phoneB);
  await syncNow(); // B comes back online
  assertEqual(getProgress()[nt].done, false);
  assertEqual(getProgress()[ot].done, true);

  usePhone(phoneA2);
  await syncNow();
  assertEqual(getProgress()[nt].done, false, 'A gets B\'s later untick');
}));
