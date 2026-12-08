const SETTINGS = { translation: 'esv', showLinks: true };
const NO_SYNC = { status: 'off', partners: [], requests: [] };
const done = (...ids) => Object.fromEntries(ids.map(id => [id, { done: true, t: 1 }]));
const partner = (username, progress = {}, status = 'mutual') => ({ username, status, progress });
const withPartners = (...ps) => ({ status: 'synced', partners: ps, requests: [] });
const rowFor = (el, ref) => [...el.querySelectorAll('li')].find(li => li.querySelector('.ref').textContent === ref);

// Accounts on (any url) or off (''), for a screen test. The email argument is left from the PIN days.
function withEndpoint(url, email, fn) {
  const saved = FIREBASE_CONFIG;
  FIREBASE_CONFIG = url ? { projectId: 'test' } : null;
  try { return fn(); } finally { FIREBASE_CONFIG = saved; }
}

test('app: parseRoute', () => {
  assertEqual(parseRoute(''), { name: 'today' });
  assertEqual(parseRoute('#/'), { name: 'today' });
  assertEqual(parseRoute('#/week/3'), { name: 'week', week: 3 });
  assertEqual(parseRoute('#/week/99'), { name: 'week', week: 52 });
  assertEqual(parseRoute('#/week/0'), { name: 'week', week: 1 });
  assertEqual(parseRoute('#/week/x'), { name: 'today' });
  assertEqual(parseRoute('#/week/2028/3'), { name: 'week', year: 2028, week: 3 });
  assertEqual(parseRoute('#/plan'), { name: 'plan' });
  assertEqual(parseRoute('#/plan/2028'), { name: 'plan', year: 2028 });
  assertEqual(parseRoute('#/plan/1999'), { name: 'plan', year: 2026 });
  assertEqual(parseRoute('#/catchup'), { name: 'catchup' });
  assertEqual(parseRoute('#/account'), { name: 'account' });
  assertEqual(parseRoute('#/extras'), { name: 'extras' });
  assertEqual(parseRoute('#/about'), { name: 'about' });
  assertEqual(parseRoute('#/print'), { name: 'print' });
  assertEqual(parseRoute('#/print/2028'), { name: 'print', year: 2028 });
  assertEqual(parseRoute('#/nope'), { name: 'today' });
});

test('app: today on a reading day', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, NO_SYNC);
  const text = el.textContent;
  ['Monday, January 4', 'Week 1, day 1', 'Luke 1', 'Genesis 1', 'Psalm 1'].forEach(s => assertIncludes(text, s));
  assertEqual(el.querySelector('.bar span').textContent, 'DailyTogether');
  assert(!/memory/i.test(text), 'no memory verse');
  const ticks = el.querySelectorAll('button.tick');
  assertEqual(ticks.length, 3);
  assertEqual(ticks[0].getAttribute('aria-label'), 'Mark Luke 1 read');
  assertEqual(ticks[0].getAttribute('aria-pressed'), 'false');
  el.querySelectorAll('.ref').forEach(r => assert(!r.closest('a'), 'reference text must not be a link'));
  assertEqual(el.querySelectorAll('a.read-online').length, 3);
  assertEqual(el.querySelector('a.read-online').getAttribute('href'), 'https://ref.ly/Lk1');
  const stale = renderToday(new Date(2027, 0, 4, 8), {}, { translation: 'kjv', showLinks: true }, NO_SYNC);
  assertEqual(stale.querySelector('a.read-online').getAttribute('href'), 'https://ref.ly/Lk1');
});

test('app: done readings show pressed', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), done('2027-w01d1-ot'), SETTINGS, NO_SYNC);
  assertEqual([...el.querySelectorAll('button.tick')].map(b => b.getAttribute('aria-pressed')), ['false', 'true', 'false']);
});

test('app: links hidden', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, { translation: 'esv', showLinks: false }, NO_SYNC);
  assertEqual(el.querySelectorAll('.read-online').length, 0);
});

test('app: weekend, before and after', () => {
  const sat = renderToday(new Date(2027, 0, 9), {}, SETTINGS, NO_SYNC).textContent;
  assertIncludes(sat, 'Weekend');
  assertIncludes(sat, 'Luke 6'); // a peek at Monday
  assertIncludes(renderToday(new Date(2027, 0, 2), {}, SETTINGS, NO_SYNC).textContent, 'January 4');
  assertIncludes(renderToday(new Date(2028, 0, 1), {}, SETTINGS, NO_SYNC).textContent, 'Starts Monday, January 3');
  const after = renderToday(new Date(2028, 11, 30),
    done('2028-w01d1-nt', '2028-w01d1-ot', '2028-w01d1-ps', '2028-w01d2-nt', '2027-w01d3-nt', '2027-w01d3-ot', '2027-w01d3-ps'), SETTINGS, NO_SYNC).textContent;
  assertIncludes(after, '1 of 260'); // only 2028's fully read days count
  assertIncludes(after, 'Monday, January 1');
});

test('app: catch-up wording', () => {
  const wed = new Date(2027, 0, 6, 9);
  assertIncludes(renderToday(wed, {}, SETTINGS, NO_SYNC).textContent, '2 readings to catch up'); // Monday and Tuesday
  const five = done('2027-w01d1-nt', '2027-w01d1-ot', '2027-w01d1-ps', '2027-w01d2-nt', '2027-w01d2-ot');
  assertIncludes(renderToday(wed, five, SETTINGS, NO_SYNC).textContent, '1 reading to catch up');
  const all = done('2027-w01d1-nt', '2027-w01d1-ot', '2027-w01d1-ps', '2027-w01d2-nt', '2027-w01d2-ot', '2027-w01d2-pr');
  assert(!/catch up/.test(renderToday(wed, all, SETTINGS, NO_SYNC).textContent), 'no catch-up line when caught up');
});

test('app: no partners hides partner bits', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, NO_SYNC);
  assertEqual(el.querySelectorAll('.partners .who').length, 0);
  assertEqual(el.querySelectorAll('.grid .her').length, 0);
  assertEqual(el.querySelectorAll('.name-tabs').length, 0);
});

test('app: one partner shows names', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS,
    withPartners(partner('Anna', done('2027-w01d1-nt')), partner('Wait', {}, 'waiting')));
  assertIncludes(rowFor(el, 'Luke 1').textContent, 'Anna');
  assert(!rowFor(el, 'Genesis 1').textContent.includes('Anna'), 'Anna has not read Genesis 1');
  assert(!el.textContent.includes('Wait'), 'waiting partners are not shown');
  assertEqual(el.querySelectorAll('.name-tabs').length, 0, 'no tabs with a single partner');
  assertEqual(el.querySelectorAll('.grid .her.on').length, 1);
});

test('app: many partners use initials and +N', () => {
  const ids = done('2027-w01d1-nt');
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS,
    withPartners(partner('Anna', ids), partner('Mark', ids), partner('Jo', ids), partner('Zed', ids)));
  const row = rowFor(el, 'Luke 1');
  assertEqual([...row.querySelectorAll('.who')].map(w => w.textContent), ['A', 'M', 'J', '+1']);
  assertEqual([...el.querySelectorAll('.name-tabs .name-tab')].map(b => b.textContent), ['Anna', 'Mark', 'Jo', 'Zed'], 'tabs with 2+ partners');
});

test('app: name tabs pick whose week the grid compares', () => {
  const ids = done('2027-w01d1-nt');
  const state = withPartners(partner('Anna', ids), partner('Mark', {}));
  const saved = selectedPartner;
  try {
    selectedPartner = 1;
    const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, state);
    const tabs = [...el.querySelectorAll('.name-tab')];
    assertEqual(tabs.map(b => b.dataset.partner), ['0', '1']);
    assertEqual(tabs.map(b => b.getAttribute('aria-pressed')), ['false', 'true']);
    assertEqual(tabs.map(b => b.classList.contains('on')), [false, true]);
    assertEqual(el.querySelector('.name-tabs').getAttribute('aria-label'), 'Whose week to show');
    assert(tabs[0].querySelector('.swatch.pat-dots') && tabs[1].querySelector('.swatch.pat-diag'), 'each tab shows its pattern');
    assertEqual(el.querySelectorAll('.grid .her.on').length, 0, 'Mark has read nothing');
    assertIncludes(el.querySelector('.key').textContent, 'Mark');
    assertEqual(el.querySelectorAll('.counts, .partner-switch').length, 0, 'tabs replace the dropdown and the counts line');
  } finally {
    selectedPartner = saved;
  }
});

test('app: partner names are text, not markup', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS,
    withPartners(partner('<img src=x onerror=alert(1)>', done('2027-w01d1-nt'))));
  assertEqual(el.querySelectorAll('img').length, 0);
});

test('app: week view', () => {
  const el = renderWeek(2027, 2, new Date(2027, 0, 4), {}, SETTINGS, NO_SYNC);
  assertIncludes(el.textContent, 'Week 2');
  assertIncludes(el.textContent, 'Luke 6');
  assertIncludes(el.textContent, 'Monday, January 11');
  assertEqual(el.querySelectorAll('button.tick').length, 15);
  assertEqual(el.querySelector('a.prev').getAttribute('href'), '#/week/2027/1');
  assertEqual(el.querySelector('a.next').getAttribute('href'), '#/week/2027/3');
  assertEqual(renderWeek(2027, 52, new Date(2027, 0, 4), {}, SETTINGS, NO_SYNC).querySelector('a.next').getAttribute('href'), '#/week/2028/1');
  assertEqual(renderWeek(2026, 1, new Date(2027, 0, 4), {}, SETTINGS, NO_SYNC).querySelectorAll('a.prev').length, 0);
  assertEqual(renderWeek(2027, 1, new Date(2027, 0, 4), {}, SETTINGS, NO_SYNC).querySelector('a.prev').getAttribute('href'), '#/week/2026/52');
  assertEqual(renderWeek(2028, 1, new Date(2028, 0, 4), {}, SETTINGS, NO_SYNC).querySelector('a.prev').getAttribute('href'), '#/week/2027/52');
  assertIncludes(renderWeek(2028, 1, new Date(2028, 0, 4), {}, SETTINGS, NO_SYNC).textContent, 'Monday, January 3');
});

test('app: plan view', () => {
  const el = renderPlan(2027, new Date(2027, 0, 13), done('2027-w01d1-nt', '2027-w01d1-ot', '2027-w01d1-ps', '2027-w01d2-nt'));
  const weeks = el.querySelectorAll('details');
  assertEqual(weeks.length, 52);
  assertEqual([...weeks].filter(d => d.open).length, 1);
  assert(weeks[1].open, 'the current week starts open');
  assertIncludes(weeks[0].textContent, '1 of 5');
});

test('app: plan year switch', () => {
  const el = renderPlan(2027, new Date(2028, 0, 5), done('2027-w01d1-nt'));
  assertEqual(el.querySelector('h1').textContent, 'The M260 Plan', 'the year shows in the switch, not the title');
  const years = [...el.querySelectorAll('.years a')].map(a => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]);
  assertEqual(years, [['2026', '#/plan/2026', null], ['2027', '#/plan/2027', 'page'], ['2028', '#/plan/2028', null]]);
  assertEqual(renderPlan(2026, new Date(2026, 5, 1), {}).querySelectorAll('.years').length, 0, 'no switch while there is only one year');
});

test('app: catch-up view', () => {
  const wed = new Date(2027, 0, 6, 9);
  assertEqual(renderCatchUp(wed, {}, SETTINGS, NO_SYNC).querySelectorAll('button.tick').length, 6);
  assertIncludes(renderCatchUp(wed, {}, SETTINGS, NO_SYNC).textContent, '2 readings from earlier days');
  const all = done('2027-w01d1-nt', '2027-w01d1-ot', '2027-w01d1-ps', '2027-w01d2-nt', '2027-w01d2-ot', '2027-w01d2-pr');
  assertIncludes(renderCatchUp(wed, all, SETTINGS, NO_SYNC).textContent, 'all caught up');
});

test('app: account hidden when sync off', () => withEndpoint('', '', () => {
  const el = renderAccount(SETTINGS, null, NO_SYNC);
  assertEqual(el.querySelectorAll('input[name="email"], .google-signin').length, 0);
  assert(!el.querySelector('select[name="translation"]'), 'no translation choice: links are always ESV');
  assert(el.querySelector('input[name="showLinks"]'), 'link switch is always there');
}));

// Renders the signed-out Account page with "Use email instead" opened (or not).
function withEmailOpen(open, fn) {
  const saved = emailOpen;
  emailOpen = open;
  try { return fn(); } finally { emailOpen = saved; }
}

test('app: signed out, Google comes first and email waits behind a button', () => withEndpoint('https://example.test/exec', '', () => {
  const el = withEmailOpen(false, () => renderAccount(SETTINGS, null, NO_SYNC));
  const google = el.querySelector('button.google-signin');
  assertEqual(google.textContent, 'Continue with Google');
  assert(google.classList.contains('primary'), 'the one solid button');
  assert(google.querySelector('.g-mark svg'), "with Google's G");
  assertEqual(el.querySelectorAll('.btn.primary').length, 1);
  assertEqual(el.querySelector('.g-note').textContent, "Signs you in, or makes your account if you're new.");
  const use = el.querySelector('button.use-email');
  assertEqual([use.textContent, use.getAttribute('aria-expanded')], ['Use email instead', 'false']);
  assertEqual(el.querySelectorAll('input[name="email"], input[name="password"]').length, 0, 'no email boxes until asked');
  assertEqual(el.querySelectorAll('input[name="pin"]').length, 0, 'no PINs any more');
}));

test('app: "Use email instead" opens one form that signs in or makes an account', () => withEndpoint('https://example.test/exec', '', () => {
  const el = withEmailOpen(true, () => renderAccount(SETTINGS, null, NO_SYNC));
  const use = el.querySelector('button.use-email');
  assertEqual([use.textContent, use.getAttribute('aria-expanded'), use.getAttribute('aria-controls')], ['Hide email', 'true', 'email-signin']);
  const form = el.querySelector('form#email-signin.email-signin');
  assertEqual(el.querySelectorAll('form.email-signin').length, 1, 'one email form');
  assertEqual(form.querySelector('input[name="email"]').getAttribute('type'), 'email');
  assertEqual(form.querySelector('input[name="email"]').getAttribute('autocomplete'), 'email');
  assertEqual(form.querySelector('input[name="password"]').getAttribute('autocomplete'), 'current-password');
  assertEqual(form.querySelector('input[name="password"]').getAttribute('minlength'), '6');
  assertEqual([...form.querySelectorAll('button[type="submit"]')].map(b => [b.textContent, b.value]), [['Sign in', 'signin'], ['Create account', 'signup']]);
  assertEqual(form.querySelector('button.forgot').textContent, 'Forgot your password?');
  assertEqual(form.querySelectorAll('.btn.primary').length, 0, 'Google keeps the one solid button');
}));

test('app: the email form signs in or makes an account, by the button pressed', () => withFakeCloud(async fake => {
  fake.makeAccount('anna@example.test', 'secret1', 'Anna');
  const form = withEmailOpen(true, () => renderAccount(SETTINGS, null, NO_SYNC)).querySelector('form.email-signin');
  const [signInBtn, createBtn] = form.querySelectorAll('button[type="submit"]');
  form.querySelector('input[name="email"]').value = 'new@example.test';
  form.querySelector('input[name="password"]').value = 'secret1';
  await handleSubmit(form, signInBtn);
  assertEqual(fake.calls.includes('signIn'), true);
  assertEqual(form.querySelector('.error').textContent, "That email and password don't match. New here? Tap Create account instead.");
  await handleSubmit(form, createBtn);
  assertEqual(fake.calls.includes('signUp'), true);
  assertEqual(getAccount().email, 'new@example.test');
  assertEqual([signInBtn.disabled, createBtn.disabled], [false, false], 'both usable again after');
  await signOut();
  form.querySelector('input[name="email"]').value = 'anna@example.test';
  await handleSubmit(form); // Enter: the first button, Sign in
  assertEqual(getAccount().username, 'Anna');
}));

test('app: an account from the Google Sheet days gets a note about the move', () => withCleanStore(() => withEndpoint('https://example.test/exec', '', () => {
  assertEqual(renderAccount(SETTINGS, null, NO_SYNC).querySelector('.moved-note'), null);
  localStorage.setItem('br27.account', '{"username":"Seth","token":"t1"}');
  assertIncludes(renderAccount(SETTINGS, null, NO_SYNC).querySelector('.moved-note').textContent, 'Accounts have moved');
})));

test('app: after signing in, the first step is picking a username', () => withCleanStore(() => withEndpoint('https://example.test/exec', '', () => {
  const el = renderAccount(SETTINGS, { uid: 'u1', email: 'seth@example.test', username: null }, NO_SYNC);
  const form = el.querySelector('form.username');
  assert(form, 'a username form');
  assertEqual(form.querySelector('input[name="username"]').getAttribute('autocomplete'), 'username');
  assertIncludes(el.textContent, 'Pick a username');
  assertIncludes(el.textContent, 'seth@example.test');
  assertEqual(el.querySelectorAll('form.add-partner, form.email-signin, .google-signin').length, 0, 'no partners until there is a username');
  assert(el.querySelector('button.signout'), 'can still sign out');
})));

test('app: signed in: username, email, and changing the username', () => withCleanStore(() => withEndpoint('https://example.test/exec', '', () => {
  const el = renderAccount(SETTINGS, { uid: 'u1', email: 'seth@example.test', username: 'Seth' }, NO_SYNC);
  assertIncludes(el.textContent, 'Signed in as Seth');
  assertIncludes(el.textContent, 'seth@example.test');
  assertEqual(el.querySelector('details.rename form.username input[name="username"]').value, 'Seth');
  assertEqual(el.querySelectorAll('input[name="pin"], input[name="oldPin"]').length, 0, 'no PINs anywhere');
})));

test('app: signed-in account lists partners and requests', () => withEndpoint('https://example.test/exec', '', () => {
  const state = { status: 'synced', partners: [partner('Anna'), partner('Mark', undefined, 'waiting')], requests: ['Jo'] };
  const text = renderAccount(SETTINGS, { uid: 'u1', email: 'seth@example.test', username: 'Seth' }, state).textContent;
  ['Seth', 'Anna', 'Mark', 'Partner requests', '1 person added you', 'Sign out'].forEach(s => assertIncludes(text, s));
}));

test('app: sync marker', () => {
  const pending = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, { status: 'offline', partners: [], requests: [] });
  assertIncludes(pending.textContent, 'Not synced yet');
  assert(!renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, NO_SYNC).textContent.includes('Not synced'));
  const expired = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, { status: 'signed-out-expired', partners: [], requests: [] });
  assertIncludes(expired.textContent, 'Please sign in again');
});

test('app: ?date= previews another day', () => {
  const d = appNow('?date=2027-01-06', new Date(2026, 10, 26, 15, 30));
  assertEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2027, 0, 6, 15]);
  const real = new Date(2026, 10, 26, 15, 30);
  assertEqual(appNow('', real), real);
  assertEqual(appNow('?date=nonsense', real), real);
});

test('app: screens never show "null" or "undefined"', () => {
  const dates = [new Date(2026, 10, 26), new Date(2027, 0, 4, 8), new Date(2027, 0, 6, 8), new Date(2027, 0, 9),
    new Date(2027, 11, 31, 8), new Date(2028, 0, 3)];
  const states = [NO_SYNC, withPartners(partner('Anna', done('2027-w01d1-nt')))];
  dates.forEach(d => states.forEach(s => {
    [renderToday(d, {}, SETTINGS, s), renderWeek(2027, 1, d, {}, SETTINGS, s), renderCatchUp(d, {}, SETTINGS, s), renderPlan(2027, d, {})]
      .forEach(el => assert(!/\bnull\b|\bundefined\b/.test(el.textContent), `${d.toDateString()}: ${el.textContent.match(/.{0,30}(null|undefined).{0,10}/)}`));
  }));
});

test('app: the sync marker only shows when the sheet could not be reached', () => {
  const pending = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, { status: 'pending', partners: [], requests: [] });
  assert(!pending.textContent.includes('Not synced'), 'no flash after every tick');
});

test('app: preview banner', () => {
  const el = previewBanner(new Date(2027, 0, 4));
  assertIncludes(el.textContent, 'Previewing Monday, January 4');
  assertEqual(el.querySelector('a').getAttribute('href'), './');
});

test('app: formHasValues', () => {
  const box = document.createElement('div');
  box.innerHTML = '<form><input name="username" value=""></form>';
  assertEqual(formHasValues(box), false);
  box.querySelector('input').value = 'Seth';
  assertEqual(formHasValues(box), true);
});

test('install: Android gets a one-tap button', () => {
  const el = installPrompt({ standalone: false, dismissed: false, canPrompt: true, ios: false });
  assert(el.querySelector('button.install'), 'install button');
  assert(el.querySelector('button.install-dismiss'), 'not-now button');
});

test('install: iPhone gets Share then Add to Home Screen', () => {
  const el = installPrompt({ standalone: false, dismissed: false, canPrompt: false, ios: true });
  assertIncludes(el.textContent, 'Add to Home Screen');
  assert(!el.querySelector('button.install'), 'no install button on iPhone');
});

test('install: hidden when installed, dismissed, or not possible', () => {
  assertEqual(installPrompt({ standalone: true, dismissed: false, canPrompt: true, ios: true }), null);
  assertEqual(installPrompt({ standalone: false, dismissed: true, canPrompt: true, ios: false }), null);
  assertEqual(installPrompt({ standalone: false, dismissed: false, canPrompt: false, ios: false }), null);
});

test('app: a partner\'s year-less checkmarks count as 2027', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, SETTINGS, withPartners(partner('Anna', { 'w01d1-nt': { done: true, t: 1 } })));
  assertIncludes(rowFor(el, 'Luke 1').textContent, 'Anna');
});

test('app: catch-up lists the newest week first, days in order within a week', () => {
  const el = renderCatchUp(new Date(2027, 0, 13, 9), {}, SETTINGS, NO_SYNC); // Wednesday of week 2
  const heads = [...el.querySelectorAll('main h2, main h3')].map(x => `${x.tagName} ${x.textContent}`);
  assertEqual(heads, ['H2 Week 2', 'H3 Monday, January 11', 'H3 Tuesday, January 12',
    'H2 Week 1', 'H3 Monday, January 4', 'H3 Tuesday, January 5', 'H3 Wednesday, January 6', 'H3 Thursday, January 7', 'H3 Friday, January 8']);
});

test('app: the email form says the email stays private and a username comes next', () => withEndpoint('https://example.test/exec', '', () => {
  const form = withEmailOpen(true, () => renderAccount(SETTINGS, null, NO_SYNC)).querySelector('form.email-signin');
  const note = form.querySelector('.signup-note');
  assertEqual(note.textContent, "New here? Use a password of 6 or more characters, then tap Create account. You'll pick a username next. Your email is never shown to anyone.");
  assert(note.compareDocumentPosition(form.querySelector('button[type="submit"]')) & Node.DOCUMENT_POSITION_FOLLOWING, 'the note sits above the buttons');
}));

test('app: reading links use the Android form only on Android', () => {
  const href = s => renderToday(new Date(2027, 0, 4, 8), {}, s, NO_SYNC).querySelector('a.read-online').getAttribute('href');
  assertEqual(href({ showLinks: true, android: false }), 'https://ref.ly/Lk1');
  assert(href({ showLinks: true, android: true }).startsWith('intent://ref.ly/Lk1#Intent;'), 'Android link');
});

test('app: with the Bible App chosen, reading links go to bible.com and say so', () => {
  const link = s => renderToday(new Date(2027, 0, 4, 8), {}, s, NO_SYNC).querySelector('a.read-online');
  for (const android of [false, true]) {
    const a = link({ showLinks: true, bibleApp: true, android });
    assertEqual(a.getAttribute('href'), 'https://www.bible.com/bible/111/LUK.1');
    assertEqual(a.getAttribute('aria-label'), 'Read Luke 1 in the Bible App');
  }
  assertEqual(link({ showLinks: true, bibleApp: false }).getAttribute('aria-label'), 'Read Luke 1 online');
  assertEqual(link({ showLinks: false, bibleApp: true }), null, 'no links at all when they are switched off');
});

test('app: catch me up marks every reading before today as read', () => withCleanStore(() => {
  const wed = new Date(2027, 0, 6, 9);
  setDone('2027-w01d1-nt', true, 1);
  assertEqual(catchMeUp(wed), 5);
  assertEqual(catchUpIds(getProgress(), wed), []);
  assertEqual(isDone(getProgress(), '2027-w01d3-nt'), false, "today's readings are left alone");
  assertEqual(catchMeUp(wed), 0);
}));

test('app: catch me up setting shows the count and asks to confirm', () => withEndpoint('', '', () => {
  const el = renderAccount(SETTINGS, null, NO_SYNC, 6);
  assertEqual(el.querySelector('button.catch-me-up').textContent, 'Mark 6 readings as read');
  assertIncludes(renderAccount(SETTINGS, null, NO_SYNC, 1).querySelector('button.catch-me-up').textContent, 'Mark 1 reading as read');
  const confirm = renderAccount(SETTINGS, null, NO_SYNC, 6, true);
  assert(confirm.querySelector('button.catch-me-up-yes'), 'confirm button');
  assert(confirm.querySelector('button.catch-me-up-no'), 'cancel button');
  assertIncludes(confirm.textContent, 'untick');
  const none = renderAccount(SETTINGS, null, NO_SYNC, 0);
  assertEqual(none.querySelectorAll('button.catch-me-up').length, 0);
  assertIncludes(none.textContent, "You're all caught up");
}));

test('weekend: catch-up shows only this week, grouped by reading', () => {
  // Saturday after week 2. Week 1 is all unread (and must not appear). In week 2: New Testament read Monday,
  // Old Testament read Monday and Tuesday, Psalm/Proverbs read Monday to Thursday.
  const p = done('2027-w02d1-nt', '2027-w02d1-ot', '2027-w02d2-ot',
    '2027-w02d1-ps', '2027-w02d2-pr', '2027-w02d3-ps', '2027-w02d4-pr');
  const sat = renderToday(new Date(2027, 0, 16, 9), p, SETTINGS, NO_SYNC);
  const groups = [...sat.querySelectorAll('main .catch-group')];
  assertEqual(groups.map(g => g.querySelector('h3').textContent), ['New Testament', 'Old Testament', 'Psalms and Proverbs']);
  const refs = g => [...g.querySelectorAll('.ref')].map(r => r.textContent);
  assertEqual(refs(groups[0]), [2, 3, 4, 5].map(d => refOf(2, d, 0)));
  assertEqual(refs(groups[1]), [3, 4, 5].map(d => refOf(2, d, 1)));
  assertEqual(refs(groups[2]), [refOf(2, 5, 2)]);
  assertEqual([...groups[0].querySelectorAll('.track > span:first-child')].map(s => s.textContent),
    ['Tuesday’s reading', 'Wednesday’s reading', 'Thursday’s reading', 'Friday’s reading']);
  const lastWeek = [];
  for (let d = 1; d <= 5; d++) [0, 1, 2].forEach(slot => lastWeek.push(refOf(1, d, slot)));
  assert(![...sat.querySelectorAll('main .ref')].some(r => lastWeek.includes(r.textContent)), 'nothing from last week');
  assert(!sat.textContent.includes('See all'), 'no See all link');
});

test('weekend: a caught-up week, New Testament only, and readings ticked here staying put', () => {
  const all = [];
  for (let d = 1; d <= 5; d++) readingsFor(2027, 2, d).forEach(r => all.push(r.id));
  const caughtUp = renderToday(new Date(2027, 0, 16, 9), done(...all), SETTINGS, NO_SYNC);
  assert(!caughtUp.textContent.includes('To catch up'), 'nothing to catch up on this week');
  const nt = renderToday(new Date(2027, 0, 16, 9), {}, { showLinks: true, ntOnly: true }, NO_SYNC);
  assertEqual([...nt.querySelectorAll('main .catch-group h3')].map(x => x.textContent), ['New Testament']);
  const p = done('2027-w02d1-nt');
  const stayed = renderToday(new Date(2027, 0, 16, 9), p, SETTINGS, NO_SYNC, {}, new Set(['2027-w02d1-nt']));
  const first = stayed.querySelector('main .catch-group .readings li');
  assertEqual(first.querySelector('.ref').textContent, refOf(2, 1, 0), 'a reading ticked here stays so it can be unticked');
  assertEqual(first.querySelector('.tick').getAttribute('aria-pressed'), 'true');
  assertEqual(first.querySelector('.tick').dataset.stay, '');
});

test("app: the plan page counts a day's passages as one reading", () => {
  assertIncludes(renderPlan(2027, new Date(2027, 0, 13), {}).querySelector('.seq').textContent, '260 readings, Monday to Friday');
});

test('app: catch me up counts days', () => withEndpoint('', '', () => {
  const sync = NO_SYNC;
  // render() passes catchUpDays: Wednesday of week 1 with nothing read is 2 days behind
  assertEqual(catchUpDays({}, new Date(2027, 0, 6, 9)), 2);
  assertEqual(renderAccount(SETTINGS, null, sync, 2).querySelector('button.catch-me-up').textContent, 'Mark 2 readings as read');
}));

test('app: tab bar is Extras, Week, Today, Plan, Account', () => {
  const nav = tabBar({ name: 'today' }, new Date(2027, 0, 6));
  assertEqual([...nav.querySelectorAll('a')].map(a => a.textContent), ['Extras', 'Week', 'Today', 'Plan', 'Account']);
  assertEqual(nav.querySelector('a.on').textContent, 'Today');
  assertEqual(nav.querySelector('a').getAttribute('href'), '#/extras');
  assertEqual(tabBar({ name: 'print' }, new Date(2027, 0, 6)).querySelector('a.on').textContent, 'Extras');
  assertEqual(tabBar({ name: 'about' }, new Date(2027, 0, 6)).querySelector('a.on').textContent, 'Extras');
});

test('app: extras is a menu: About and the printable plan first, then HEAR, MAPS, the Gospel and book introductions', () => {
  const el = renderExtras(new Date(2027, 0, 6));
  const rows = [...el.querySelectorAll('a.extras-row')];
  assertEqual(rows.map(a => a.querySelector('.row-title').textContent), ['About this reading plan', 'Printable plan', 'HEAR Method for Bible Study', 'MAPS Method for Bible Study', 'The Gospel', 'Book introductions']);
  assertEqual(rows.map(a => a.getAttribute('href')), ['#/about', '#/print/2027', '#/hear', '#/maps', '#/gospel', '#/books']);
  assert(!el.textContent.includes('Replicate'), 'the about text lives on its own page now');
  assertEqual(el.querySelector('main h2').textContent, 'Share this app with a friend');
  assert(el.querySelector('button.share-app'), 'share button stays on Extras');
});

test('app: about page', () => {
  const el = renderAbout();
  assertEqual(el.querySelector('h1').textContent, 'About this reading plan');
  assertEqual([...el.querySelectorAll('main h2')].map(x => x.textContent),
    ['The M260 Reading Plan', 'Old Testament', 'New Testament', 'Psalms and Proverbs']);
  ['M’Cheyne', 'F260', 'Replicate Ministries', 'first Monday of January', 'Luke', 'Matthew', 'Psalm 119'].forEach(t => assertIncludes(el.textContent, t));
  assert(!/every book of the Old Testament/i.test(el.textContent), 'the OT readings skip some books');
  assertEqual(el.querySelector('a.back').getAttribute('href'), '#/extras');
});

test('app: printable plan lists every day of the year with tick boxes', () => {
  const el = renderPrint(2027, new Date(2027, 0, 6));
  assertEqual(el.querySelector('h1').textContent, 'M260 2027 Bible Reading Plan');
  assertEqual(el.querySelectorAll('.print-week').length, 52);
  assertEqual(el.querySelectorAll('.print-day').length, 260);
  assertEqual(el.querySelectorAll('.print-day .box').length, 780);
  assertIncludes(el.querySelector('.print-week').textContent, 'Luke 1');
  assertIncludes(el.querySelector('.print-week').textContent, 'January 4');
  assert(el.querySelector('button.print-now'), 'print button');
});

test('app: the shared link is the app address without previews or screens', () => {
  assertEqual(appShareUrl({ origin: 'https://pastorseth.github.io', pathname: '/BibleReading/' }), 'https://pastorseth.github.io/BibleReading/');
  assertEqual(appShareUrl({ origin: 'https://pastorseth.github.io', pathname: '/BibleReading/index.html' }), 'https://pastorseth.github.io/BibleReading/');
});

test('app: share falls back to copying the link and says so', async () => {
  const el = renderExtras(new Date(2027, 0, 6));
  document.body.appendChild(el);
  try {
    let copied = null;
    const nav = { clipboard: { writeText: async t => { copied = t; } } };
    await shareApp(el.querySelector('.share-app'), nav, { origin: 'https://example.test', pathname: '/BibleReading/' });
    assertEqual(copied, 'https://example.test/BibleReading/');
    assertIncludes(el.querySelector('.share-note').textContent, 'Link copied');
  } finally { el.remove(); }
});

test('app: share uses the phone share sheet when there is one', async () => {
  const el = renderExtras(new Date(2027, 0, 6));
  let shared = null;
  await shareApp(el.querySelector('.share-app'), { share: async d => { shared = d; } }, { origin: 'https://example.test', pathname: '/BibleReading/' });
  assertEqual(shared.url, 'https://example.test/BibleReading/');
});

test('app: printable plan has a this-year / next-year switch and a back link', () => {
  const el = renderPrint(2027, new Date(2027, 0, 6));
  const years = [...el.querySelectorAll('.years a')].map(a => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]);
  assertEqual(years, [['2027', '#/print/2027', 'page'], ['2028', '#/print/2028', null]]);
  assertEqual(el.querySelector('a.back').getAttribute('href'), '#/extras');
  assertEqual(renderPrint(2028, new Date(2027, 0, 6)).querySelector('.years a[aria-current="page"]').textContent, '2028');
});

test('app: a plan that ends next January says which year', () => {
  assertIncludes(renderPlan(2026, new Date(2026, 5, 1), {}).querySelector('.seq').textContent, 'January 5 to January 1, 2027');
  assertIncludes(renderPrint(2026, new Date(2026, 5, 1)).querySelector('.seq').textContent, 'January 5 to January 1, 2027');
  assertIncludes(renderPlan(2027, new Date(2027, 5, 1), {}).querySelector('.seq').textContent, 'January 4 to December 31.');
});

const NT_ONLY = { showLinks: true, ntOnly: true };
const HIDE = { showLinks: true, hideBehind: true };

test('settings: hide how far behind removes only the weekday catch-up line', () => {
  const wed = renderToday(new Date(2027, 0, 6, 9), {}, HIDE, NO_SYNC);
  assertEqual(wed.querySelectorAll('main .catch').length, 0, 'no "readings to catch up" line');
  const sat = renderToday(new Date(2027, 0, 16), {}, HIDE, NO_SYNC);
  assertIncludes(sat.textContent, 'To catch up', 'the weekend list (this week only) still shows');
  assertEqual(sat.querySelectorAll('main .catch-group .readings button.tick').length, 15);
});

test('settings: New Testament only on Today and Week', () => {
  const el = renderToday(new Date(2027, 0, 4, 8), {}, NT_ONLY, NO_SYNC);
  assertEqual([...el.querySelectorAll('.ref')].map(r => r.textContent), ['Luke 1']);
  assertEqual([...el.querySelectorAll('.grid .label')].map(l => l.textContent), ['New Test.']);
  assertEqual(renderWeek(2027, 1, new Date(2027, 0, 4), {}, NT_ONLY, NO_SYNC).querySelectorAll('button.tick').length, 5);
  const ntDone = done('2027-w01d1-nt', '2027-w01d2-nt');
  assert(!/catch up/.test(renderToday(new Date(2027, 0, 6, 9), ntDone, NT_ONLY, NO_SYNC).textContent), 'caught up on the NT');
});

test('settings: New Testament only on Plan, Catch up, print and Catch me up', () => {
  const plan = renderPlan(2027, new Date(2027, 0, 13), done('2027-w01d1-nt'), NT_ONLY);
  assert(!plan.textContent.includes('Genesis'), 'no Old Testament on the plan');
  assertIncludes(plan.querySelector('details').textContent, '1 of 5');
  assertEqual(renderCatchUp(new Date(2027, 0, 6, 9), {}, NT_ONLY, NO_SYNC).querySelectorAll('button.tick').length, 2);
  const print = renderPrint(2027, new Date(2027, 0, 6), NT_ONLY);
  assertEqual(print.querySelectorAll('.print-day .box').length, 260);
  assert(!print.textContent.includes('Genesis'), 'no Old Testament on paper');
  assertIncludes(print.querySelector('.seq').textContent, 'One New Testament chapter each day.');
  assertIncludes(renderPrint(2027, new Date(2027, 0, 6)).querySelector('.seq').textContent, 'New Testament, Old Testament, and a Psalm or Proverbs each day.');
  withCleanStore(() => {
    assertEqual(catchMeUp(new Date(2027, 0, 6, 9), ['nt']), 2);
    assertEqual(Object.keys(getProgress()).sort(), ['2027-w01d1-nt', '2027-w01d2-nt']);
  });
});

test('settings: the account page has both switches', () => withEndpoint('', '', () => {
  const el = renderAccount({ showLinks: true, hideBehind: true, ntOnly: false }, null, NO_SYNC);
  assertEqual(el.querySelector('input[name="hideBehind"]').checked, true);
  assertEqual(el.querySelector('input[name="ntOnly"]').checked, false);
  assertIncludes(el.textContent, 'Hide how far behind I am');
  assertIncludes(el.textContent, 'New Testament only');
}));

test('settings: the Bible App choice sits under the links switch, only while links are on', () => withEndpoint('', '', () => {
  const on = renderAccount({ showLinks: true, bibleApp: false, hideBehind: true, ntOnly: false }, null, NO_SYNC);
  const box = on.querySelector('input[name="bibleApp"]');
  assert(box, 'there with links on');
  assertEqual(box.checked, false, 'off by default: links go to Logos or Biblia');
  assertEqual(box.closest('label').textContent, 'Open them in the YouVersion Bible App');
  assert(on.querySelector('input[name="showLinks"]').closest('label').compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING, 'right under it');
  assertEqual(renderAccount({ showLinks: true, bibleApp: true, hideBehind: true, ntOnly: false }, null, NO_SYNC).querySelector('input[name="bibleApp"]').checked, true);
  assertEqual(renderAccount({ showLinks: false, bibleApp: true, hideBehind: true, ntOnly: false }, null, NO_SYNC).querySelector('input[name="bibleApp"]'), null, 'hidden with links off');
}));

// Buttons that wait on the server say so while they wait.
test('waiting: every server button says what it is doing', () => withEndpoint('https://example.test/exec', '', () => {
  const out = withEmailOpen(true, () => renderAccount(SETTINGS, null, NO_SYNC));
  const wait = sel => { const b = out.querySelector(sel); return [b.dataset.wait, b.dataset.waitLabel]; };
  assertEqual(wait('form.email-signin button[value=signin]'), ['signin', 'Signing in']);
  assertEqual(wait('form.email-signin button[value=signup]'), ['signup', 'Creating account']);
  assertEqual(wait('button.google-signin'), ['google', 'Opening Google']);
  const google = out.querySelector('button.google-signin');
  showWaiting(google, true);
  assertEqual([google.textContent, !!google.querySelector('.g-mark svg')], ['Opening Google', true], 'the G stays while it waits');
  showWaiting(google, false);
  assertEqual(google.textContent, 'Continue with Google');
  const state = { status: 'synced', partners: [partner('Anna')], requests: ['Jo'] };
  const inside = renderAccount(SETTINGS, { uid: 'u1', email: 'seth@example.test', username: 'Seth' }, state);
  const w = sel => { const b = inside.querySelector(sel); return [b.dataset.wait, b.dataset.waitLabel]; };
  assertEqual(w('form.add-partner button[type=submit]'), ['addPartner', 'Adding']);
  assertEqual(w('[data-remove="Anna"]'), ['remove:Anna', 'Removing']);
  const requests = renderRequests({ uid: 'u1', email: 'seth@example.test', username: 'Seth' }, state);
  assertEqual([requests.querySelector('[data-addback="Jo"]').dataset.wait, requests.querySelector('[data-addback="Jo"]').dataset.waitLabel], ['addback:Jo', 'Adding']);
  assertEqual(w('.signout'), ['signout', 'Signing out']);
}));

test('waiting: a button shows the wait and goes back after', () => {
  const b = h('button', { class: 'btn', dataset: { wait: 'addPartner', waitLabel: 'Adding' }, text: 'Add' });
  showWaiting(b, true);
  assertEqual(b.textContent, 'Adding');
  assertEqual(b.disabled, true);
  assertEqual(b.getAttribute('aria-busy'), 'true');
  assert(b.classList.contains('busy'), 'busy class');
  assertEqual(b.querySelectorAll('.wait i').length, 3);
  showWaiting(b, true);
  assertEqual(b.querySelectorAll('.wait').length, 1, 'a second call changes nothing');
  showWaiting(b, false);
  assertEqual(b.textContent, 'Add');
  assertEqual(b.disabled, false);
  assertEqual(b.getAttribute('aria-busy'), null);
  assert(!b.classList.contains('busy'), 'no busy class');
});

test('waiting: the wait lasts as long as the server call, even through a re-render', async () => {
  const doc = h('div');
  const make = () => h('button', { type: 'button', dataset: { wait: 'remove:Anna', waitLabel: 'Removing' }, text: 'Remove' });
  const first = make();
  doc.append(first);
  document.body.append(doc);
  let finish;
  const call = whileWaiting(first, () => new Promise(r => { finish = r; }));
  try {
    assertEqual(first.textContent, 'Removing');
    const rebuilt = waitButtonState(make());
    assertEqual(rebuilt.textContent, 'Removing', 'a button drawn mid-wait still shows it');
    first.replaceWith(rebuilt);
    finish({ ok: true });
    assertEqual(await call, { ok: true });
    assertEqual(rebuilt.textContent, 'Remove');
    assertEqual(rebuilt.disabled, false);
    const failing = whileWaiting(rebuilt, () => Promise.reject(new Error('nope')));
    let threw = false;
    try { await failing; } catch (e) { threw = true; }
    assert(threw, 'the error still reaches the caller');
    assertEqual(rebuilt.textContent, 'Remove', 'a failed call clears the wait too');
  } finally {
    doc.remove();
  }
});

test('partners: the account page shows when reading partners are loading', () => withEndpoint('https://example.test/exec', '', () => {
  const me = { uid: 'u1', email: 'seth@example.test', username: 'Seth' };
  const first = renderAccount(SETTINGS, me, { status: 'synced', loading: true, partners: [], requests: [] });
  const line = first.querySelector('.loading');
  assertIncludes(line.textContent, 'Loading reading partners');
  assertEqual(line.getAttribute('role'), 'status');
  assertEqual(line.querySelectorAll('.wait i').length, 3);
  const again = renderAccount(SETTINGS, me, { status: 'synced', loading: true, partners: [partner('Anna')], requests: [] });
  assertIncludes(again.querySelector('.loading').textContent, 'Checking for updates');
  assertIncludes(again.textContent, 'Anna', 'known partners stay on screen while it checks');
  const done = renderAccount(SETTINGS, me, { status: 'synced', loading: false, partners: [partner('Anna')], requests: [] });
  assertEqual(done.querySelector('.loading'), null);
}));

test('partners: opening the Account tab asks the cloud for fresh partners', () => withFakeCloud(async fake => {
  assertEqual(screenOpened('account'), null, 'no account, nothing to ask');
  await readyPhone(fake);
  assertEqual(screenOpened('today'), null, 'other tabs do not ask');
  await screenOpened('account');
  assertEqual(fake.calls, ['currentUid', 'load']);
}));

// The Gospel page (Extras), from First Ten Days' Gospel bridge.
test('gospel: Extras links to it and the route opens it', () => {
  const extras = renderExtras(new Date(2027, 0, 6));
  const row = extras.querySelector('a.extras-row[href="#/gospel"]');
  assert(row, 'a Gospel row in Extras');
  assertIncludes(row.textContent, 'The Gospel');
  assertEqual(parseRoute('#/gospel'), { name: 'gospel' });
  assertEqual(tabBar({ name: 'gospel' }, new Date(2027, 0, 6)).querySelector('.on').textContent, 'Extras');
});

test('gospel: the page has the four parts, their verses, and the drawing', () => {
  const page = renderGospel();
  assertEqual(page.querySelector('h1').textContent, 'What is the Gospel?');
  assertEqual([...page.querySelectorAll('main > p')].map(p => p.textContent), [
    'The Gospel is the good news of Jesus Christ. This is the foundation of everything we believe as Christians.',
    'Use this as a tool to study and grow in your understanding of the Gospel. Feel free to use it as a tool for evangelism as well!',
  ]);
  assertEqual([...page.querySelectorAll('.bridge-part h2')].map(t => t.querySelector('.part-name').textContent), ['God', 'Man', 'Jesus', 'Response']);
  assertEqual([...page.querySelectorAll('.bridge-part h2 .part-n')].map(n => n.textContent), ['1 of 4', '2 of 4', '3 of 4', '4 of 4']);
  assertEqual([...page.querySelectorAll('.bridge-part blockquote cite')].map(c => c.textContent),
    ['Isaiah 6:5', 'Isaiah 59:2', '2 Corinthians 5:21', 'Romans 4:24–25']);
  assertEqual([...page.querySelectorAll('.bridge-part li b')].map(b => b.textContent), ['God is Glorious.', 'God is Just.', 'God is Holy.']);
  assert(!page.textContent.includes('few days'), 'no First Ten Days cross-reference');
  const art = page.querySelector('svg.bridge-art');
  assertEqual(art.getAttribute('role'), 'img');
  assertIncludes(art.getAttribute('aria-label'), 'cross of Jesus bridging it');
  assertEqual(art.querySelectorAll('[data-at]').length, 31);
  assertEqual([...page.querySelectorAll('.bridge-steps li')].map(li => li.textContent), ['God', 'Man', 'Jesus', 'Response']);
});

test('gospel: each part draws as it is read, and the end of the page finishes it', () => {
  // The drawing at the top ends at 300px; a part starts once its top slides 10px under it.
  const parts = [{ top: 300, height: 500 }, { top: 800, height: 500 }, { top: 1300, height: 500 }, { top: 1800, height: 500 }];
  assertEqual(bridgeProgress(300, 5000, parts), 0, 'at the top of the page nothing is drawn yet');
  assertEqual(bridgeProgress(300, 5000, [{ top: 900, height: 500 }]), 0, 'a part below the drawing has not started');
  assertClose(bridgeProgress(300, 5000, [{ top: 140, height: 500 }]), 0.5, 1e-9, 'halfway to 60% of the part');
  assertEqual(bridgeProgress(300, 5000, [{ top: -100, height: 500 }]), 1);
  // The last part gets only what's left of the page: here 150px of travel in all, 50px of it done.
  assertClose(bridgeProgress(300, 100, [{ top: 240, height: 500 }]), 1 / 3, 1e-9);
  const bottom = [{ top: -1300, height: 500 }, { top: -800, height: 500 }, { top: -300, height: 500 }, { top: 300, height: 450 }];
  assertEqual(bridgeProgress(300, 0, bottom), 4, 'scrolled to the bottom, the drawing is complete');
  assertEqual(bridgeProgress(300, 0, [{ top: 900, height: 500 }]), 1, 'even if the last part never reaches the drawing');
});

test('gospel: the last part draws over all the scrolling left once the part before it is done', () => {
  // Line at 290. Jesus (third) is 400px past it, done at 300, so 100px past done; 100px of page left.
  const parts = [{ top: -2000, height: 500 }, { top: -1500, height: 500 }, { top: -110, height: 500 }, { top: 400, height: 600 }];
  assertClose(bridgeProgress(300, 100, parts), 3.5, 1e-9, 'halfway through what is left');
  assertClose(bridgeProgress(300, 300, parts), 3.25, 1e-9);
  assertEqual(bridgeProgress(300, 0, parts), 4);
  const justDone = [{ top: -2000, height: 500 }, { top: -1500, height: 500 }, { top: -10, height: 500 }, { top: 500, height: 600 }];
  assertEqual(bridgeProgress(300, 400, justDone), 3, 'it starts only once the part before is finished');
});

test('gospel: drawing shows lines up to the reading point, and the person walks over at the end', () => {
  const fx = renderGospel().querySelector('.bridge');
  bridgeApply(fx, 0);
  const first = fx.querySelector('path[data-at="0,0.45"]');
  assertEqual(first.style.opacity, '0');
  assertEqual(fx.querySelector('text[data-at="0.22,0.42"]').style.opacity, '0', 'labels wait their turn too');
  assertEqual(fx.querySelector('[data-who]').getAttribute('transform'), 'translate(0.0,0.0)');
  bridgeApply(fx, 1);
  assertEqual(first.style.opacity, '1');
  assertEqual(first.style.strokeDashoffset, '0');
  assertEqual(fx.querySelector('.bridge-steps li.now').textContent, 'Man');
  bridgeApply(fx, 4);
  assertEqual(fx.querySelector('[data-who]').getAttribute('transform'), 'translate(218.0,0.0)');
  assertEqual(fx.querySelectorAll('.bridge-steps li.done').length, 4);
  assertEqual(fx.querySelector('text[data-at="0.22,0.42"]').style.getPropertyValue('--p'), '1.000');
});

test('gospel: with Reduce Motion the drawing is simply complete', () => {
  const real = window.matchMedia;
  const box = h('div', null, renderGospel());
  try {
    window.matchMedia = q => ({ matches: q.includes('reduce'), media: q });
    updateBridge(box);
    const fx = box.querySelector('.bridge');
    assert(!fx.classList.contains('drawing'), 'no drawing-in effect');
    assertEqual([...fx.querySelectorAll('[data-at]')].every(el => el.style.opacity === '1'), true);
    assertEqual(fx.querySelector('[data-who]').getAttribute('transform'), 'translate(218.0,0.0)');
  } finally {
    window.matchMedia = real;
  }
});

test('gospel: the drawing names its colored marks: God’s light, the cross, and the faith arrow and words', () => {
  const art = renderGospel().querySelector('svg.bridge-art');
  assertEqual(art.querySelectorAll('g.god path').length, 5, 'the lines around God');
  assertEqual(art.querySelectorAll('path.cross').length, 1);
  assertEqual(art.querySelectorAll('path.faith').length, 3, 'the arrow and its head');
  assertEqual(art.querySelector('text.faith').textContent, 'in faith');
  assertEqual([...art.querySelectorAll('.red')].map(el => el.textContent), ['SIN'], 'only SIN stays in red');
});

// HEAR Method for Bible Study (Extras), after Replicate's H.E.A.R. Journal.
test('hear: Extras links to it and the route opens it', () => {
  assertEqual(parseRoute('#/hear'), { name: 'hear' });
  assertEqual(tabBar({ name: 'hear' }, new Date(2027, 0, 6)).querySelector('.on').textContent, 'Extras');
  const row = renderExtras(new Date(2027, 0, 6)).querySelector('a.extras-row[href="#/hear"]');
  assertIncludes(row.querySelector('.row-detail').textContent, 'Highlight, Explain, Apply, Respond');
});

test('hear: the page walks through the four steps, with an example and its source', () => {
  const page = renderHear();
  assertEqual(page.querySelector('h1').textContent, 'HEAR Method for Bible Study');
  const steps = [...page.querySelectorAll('.step')];
  assertEqual(steps.map(s => s.querySelector('.step-letter').textContent), ['H', 'E', 'A', 'R']);
  assertEqual(steps.map(s => s.querySelector('h2').textContent), ['Highlight', 'Explain', 'Apply', 'Respond']);
  steps.forEach(s => assert(s.querySelectorAll('.prompts li').length >= 2, `${s.querySelector('h2').textContent} has questions to ask`));
  assertIncludes(page.querySelector('.before').textContent, 'Psalm 119:18');
  const example = page.querySelector('.journal');
  assertEqual([...example.querySelectorAll('.journal-letter')].map(l => l.textContent), ['H', 'E', 'A', 'R']);
  const source = page.querySelector('.source a');
  assertEqual(source.getAttribute('href'), 'https://replicate.org/resources/hear-journal');
  assertIncludes(source.textContent, 'H.E.A.R. Journal');
  assertIncludes(page.querySelector('.source').textContent, 'Replicate');
  assertEqual(source.getAttribute('rel'), 'noopener');
  assert(page.querySelector('.source') === page.querySelector('main').lastElementChild, 'the source is the last thing on the page');
});

// MAPS Method for Bible Study (Extras), after McLean Bible Church's MAPS guide.
test('maps: Extras links to it and the route opens it', () => {
  assertEqual(parseRoute('#/maps'), { name: 'maps' });
  assertEqual(tabBar({ name: 'maps' }, new Date(2027, 0, 6)).querySelector('.on').textContent, 'Extras');
  const row = renderExtras(new Date(2027, 0, 6)).querySelector('a.extras-row[href="#/maps"]');
  assertIncludes(row.querySelector('.row-detail').textContent, 'Meditate, Apply, Pray, Share');
});

test('maps: the page walks through the four steps, with an example and its source', () => {
  const page = renderMaps();
  assertEqual(page.querySelector('h1').textContent, 'MAPS Method for Bible Study');
  const steps = [...page.querySelectorAll('.step')];
  assertEqual(steps.map(s => s.querySelector('.step-letter').textContent), ['M', 'A', 'P', 'S']);
  assertEqual(steps.map(s => s.querySelector('h2').textContent), ['Meditate & Memorize', 'Apply', 'Pray', 'Share']);
  assertEqual([...steps[1].querySelectorAll('.prompts b')].map(b => b.textContent), ['Head:', 'Heart:', 'Hands:']);
  assertEqual([...steps[2].querySelectorAll('.prompts b')].map(b => b.textContent), ['Praise:', 'Repent:', 'Ask:', 'Yield:']);
  steps.forEach(s => assert(s.querySelectorAll('.prompts li').length >= 2, `${s.querySelector('h2').textContent} has questions to ask`));
  assertIncludes(page.querySelector('.before').textContent, 'Psalm 63:1');
  assertEqual([...page.querySelectorAll('.journal-letter')].map(l => l.textContent), ['M', 'A', 'P', 'S']);
  const source = page.querySelector('.source a');
  assertEqual(source.getAttribute('href'), 'https://mcleanbible.org/wp-content/uploads/2020/05/MAPS-GUIDE.pdf');
  assertIncludes(source.textContent, 'Guide to Personal Worship Using “MAPS”');
  assertIncludes(page.querySelector('.source').textContent, 'McLean Bible Church');
  assert(page.querySelector('.source') === page.querySelector('main').lastElementChild, 'the source is the last thing on the page');
});

// Partners: the order and dismissed requests are kept on this phone.
const ME = { uid: 'u1', email: 'seth@example.test', username: 'Seth' };

test('partners: the saved order and dismissals shape what every screen sees', () => withCleanStore(() => {
  savePartnerOrder('Seth', ['mark', 'anna']);
  dismissRequest('Seth', 'Al');
  const state = { status: 'synced', partners: [partner('Anna'), partner('Mark')], requests: ['Jo', 'Al'] };
  const shaped = shapePartners(state, ME);
  assertEqual(shaped.partners.map(p => p.username), ['Mark', 'Anna']);
  assertEqual(shaped.requests, ['Jo']);
  assertEqual(shaped.dismissed, ['Al'], 'dismissed requests that are still out there');
  assertEqual(mutualPartners(shaped).map(p => [p.name, p.pattern]), [['Mark', 'pat-dots'], ['Anna', 'pat-diag']]);
  assertEqual(shapePartners(state, null), state, 'signed out: unchanged');
}));

test('partners: moving a partner up or down', () => {
  assertEqual(movedOrder(['Anna', 'Mark', 'Jo'], 'Mark', -1), ['mark', 'anna', 'jo']);
  assertEqual(movedOrder(['Anna', 'Mark', 'Jo'], 'Mark', 1), ['anna', 'jo', 'mark']);
  assertEqual(movedOrder(['Anna', 'Mark'], 'Anna', -1), ['anna', 'mark'], 'the top one stays put');
  assertEqual(movedOrder(['Anna', 'Mark'], 'Mark', 1), ['anna', 'mark'], 'the bottom one stays put');
});

test('partners: the account page links to requests instead of listing them', () => withEndpoint('https://example.test/exec', '', () => {
  const page = requests => renderAccount(SETTINGS, ME, { status: 'synced', partners: [partner('Anna')], requests });
  const row = page(['Jo', 'Al']).querySelector('a.extras-row[href="#/requests"]');
  assertEqual(row.querySelector('.row-title').textContent, 'Partner requests');
  assertEqual(row.querySelector('.row-detail').textContent, '2 people added you');
  assertEqual(page(['Jo']).querySelector('a[href="#/requests"] .row-detail').textContent, '1 person added you');
  assertEqual(page([]).querySelector('a[href="#/requests"] .row-detail').textContent, 'No requests right now');
  assert(!page(['Jo']).querySelector('[data-addback]'), 'no Add back on the account page');
}));

test('partners: Change order shows up and down buttons, then Done', () => withEndpoint('https://example.test/exec', '', () => {
  const state = { status: 'synced', partners: [partner('Anna'), partner('Mark'), partner('Jo', undefined, 'waiting')], requests: [] };
  const normal = renderAccount(SETTINGS, ME, state);
  assertEqual(normal.querySelector('button.reorder-start').textContent, 'Change order');
  assertEqual(normal.querySelectorAll('[data-move]').length, 0);
  const one = renderAccount(SETTINGS, ME, { status: 'synced', partners: [partner('Anna')], requests: [] });
  assert(!one.querySelector('button.reorder-start'), 'nothing to order with one partner');
  const ordering = renderAccount(SETTINGS, ME, state, 0, false, true);
  const ups = [...ordering.querySelectorAll('button[data-move="up"]')];
  const downs = [...ordering.querySelectorAll('button[data-move="down"]')];
  assertEqual(ups.map(b => b.dataset.name), ['Anna', 'Mark', 'Jo']);
  assertEqual([ups[0].disabled, ups[1].disabled, downs[1].disabled, downs[2].disabled], [true, false, false, true]);
  assertEqual(ups[1].getAttribute('aria-label'), 'Move Mark up');
  assertEqual(ordering.querySelectorAll('[data-remove]').length, 0, 'no Remove while ordering');
  assertEqual(ordering.querySelector('button.reorder-done').textContent, 'Done');
  assert(!ordering.querySelector('button.reorder-start'));
}));

test('requests: the page lists requests with Add back and Dismiss', () => withEndpoint('https://example.test/exec', '', () => {
  const page = renderRequests(ME, { status: 'synced', partners: [], requests: ['Jo'], dismissed: ['Al'] });
  assertEqual(page.querySelector('h1').textContent, 'Partner requests');
  assertEqual(page.querySelector('a.back').getAttribute('href'), '#/account');
  assertEqual(page.querySelector('[data-addback="Jo"]').textContent, 'Add back');
  assertEqual(page.querySelector('button[data-dismiss="Jo"]').textContent, 'Dismiss');
  assertIncludes(page.querySelector('.dismissed-note').textContent, 'You dismissed 1 request.');
  assertEqual(page.querySelector('button.undismiss').textContent, 'Show it again');
  const two = renderRequests(ME, { status: 'synced', partners: [], requests: [], dismissed: ['Al', 'Bo'] });
  assertIncludes(two.querySelector('.dismissed-note').textContent, 'You dismissed 2 requests.');
  assertEqual(two.querySelector('button.undismiss').textContent, 'Show them again');
  assertIncludes(two.querySelector('main').textContent, 'No one is waiting on you right now.');
  const none = renderRequests(ME, { status: 'synced', partners: [], requests: [] });
  assertEqual(none.querySelector('.dismissed-note'), null);
  const loading = renderRequests(ME, { status: 'synced', loading: true, partners: [], requests: [] });
  assertIncludes(loading.querySelector('.loading').textContent, 'Checking for requests');
  assertIncludes(renderRequests(null, NO_SYNC).querySelector('main').textContent, 'Sign in');
  assertEqual(parseRoute('#/requests'), { name: 'requests' });
  assertEqual(tabBar({ name: 'requests' }, new Date(2027, 0, 6)).querySelector('.on').textContent, 'Account');
}));

test('requests: opening the requests page asks the cloud for fresh ones', () => withFakeCloud(async fake => {
  await readyPhone(fake);
  await screenOpened('requests');
  assertEqual(fake.calls, ['currentUid', 'load']);
}));

// Today shows, for each reading, the earliest one still unread this week (Monday to today).
const refOf = (week, d, slot) => displayRef(readingsFor(2027, week, d)[slot].ref);
const todayRefs = el => [...el.querySelectorAll('main .readings .ref')].map(r => r.textContent);
const todayLabels = el => [...el.querySelectorAll('main .readings .track > span:first-child')].map(s => s.textContent);

test('today: each reading is the earliest unread one this week', () => {
  // Thursday of week 1: Old Testament read Monday and Tuesday; Psalm/Proverbs read Monday to Wednesday.
  const p = done('2027-w01d1-ot', '2027-w01d2-ot', '2027-w01d1-ps', '2027-w01d2-pr', '2027-w01d3-ps');
  const el = renderToday(new Date(2027, 0, 7, 9), p, SETTINGS, NO_SYNC);
  assertEqual(todayRefs(el), [refOf(1, 1, 0), refOf(1, 3, 1), refOf(1, 4, 2)]);
  assertEqual(todayLabels(el), ['New Testament · Monday’s reading', 'Old Testament · Wednesday’s reading', 'Proverbs']);
  assertEqual(el.querySelectorAll('.keep-going').length, 0, 'no button until a catch-up reading is ticked');
});

test('today: each Monday starts fresh, and a skipped Monday carries into Tuesday', () => {
  const monday = renderToday(new Date(2027, 0, 11, 9), {}, SETTINGS, NO_SYNC);
  assertEqual(todayRefs(monday), [0, 1, 2].map(s => refOf(2, 1, s)), 'last week is never pulled in');
  assertEqual(todayLabels(monday), ['New Testament', 'Old Testament', 'Psalm']);
  const tuesday = renderToday(new Date(2027, 0, 12, 9), {}, SETTINGS, NO_SYNC);
  assertEqual(todayRefs(tuesday), [0, 1, 2].map(s => refOf(2, 1, s)));
  assertEqual(todayLabels(tuesday)[0], 'New Testament · Monday’s reading');
});

test('today: caught up shows today’s readings, ticked', () => {
  const ids = [];
  for (let d = 1; d <= 3; d++) readingsFor(2027, 1, d).forEach(r => ids.push(r.id));
  const el = renderToday(new Date(2027, 0, 6, 9), done(...ids), SETTINGS, NO_SYNC);
  assertEqual(todayRefs(el), [0, 1, 2].map(s => refOf(1, 3, s)));
  assertEqual([...el.querySelectorAll('main .readings .tick')].map(t => t.getAttribute('aria-pressed')), ['true', 'true', 'true']);
});

test('today: a catch-up reading ticked here stays, with a button to keep catching up', () => {
  const p = done('2027-w01d1-nt');
  const el = renderToday(new Date(2027, 0, 7, 9), p, SETTINGS, NO_SYNC, { 0: '2027-w01d1-nt' });
  assertEqual(todayRefs(el)[0], refOf(1, 1, 0), 'Monday’s stays so it can be unticked');
  assertEqual(el.querySelector('main .readings .tick').getAttribute('aria-pressed'), 'true');
  const keep = el.querySelector('.keep-going');
  assertEqual(keep.dataset.slot, '0');
  assertIncludes(keep.textContent, 'Keep catching up');
  assertIncludes(keep.textContent, refOf(1, 2, 0));
  assertEqual(el.querySelectorAll('.keep-going').length, 1);
  const moved = renderToday(new Date(2027, 0, 7, 9), p, SETTINGS, NO_SYNC, {});
  assertEqual(todayRefs(moved)[0], refOf(1, 2, 0), 'after Keep catching up, the next one');
  const caughtUp = renderToday(new Date(2027, 0, 4, 9), p, SETTINGS, NO_SYNC, { 0: '2027-w01d1-nt' });
  assertEqual(caughtUp.querySelectorAll('.keep-going').length, 0, 'nothing left to catch up on, no button');
  const elsewhere = renderToday(new Date(2027, 0, 14, 9), {}, SETTINGS, NO_SYNC, { 0: '2027-w01d1-nt' });
  assertEqual(todayRefs(elsewhere)[0], refOf(2, 1, 0), 'a kept reading from another week is ignored');
});

test('today: New Testament only shows just the New Testament row', () => {
  const el = renderToday(new Date(2027, 0, 7, 9), {}, { showLinks: true, ntOnly: true }, NO_SYNC);
  assertEqual(todayRefs(el), [refOf(1, 1, 0)]);
});

test('today: the week grid outlines the squares for the readings shown, and today stays bold', () => {
  const p = done('2027-w01d1-ot', '2027-w01d2-ot', '2027-w01d1-ps', '2027-w01d2-pr', '2027-w01d3-ps');
  const el = renderToday(new Date(2027, 0, 7, 9), p, SETTINGS, NO_SYNC);
  assertEqual([...el.querySelectorAll('.grid .cell.shown')].map(c => c.dataset.id), ['2027-w01d1-nt', '2027-w01d3-ot', '2027-w01d4-pr']);
  assertEqual([...el.querySelectorAll('.grid .day.now')].map(d => d.textContent), ['Thu']);
  assertEqual(el.querySelectorAll('.grid .cell.now').length, 0, 'the whole column is no longer outlined');
  const ntOnly = renderToday(new Date(2027, 0, 7, 9), p, { showLinks: true, ntOnly: true }, NO_SYNC);
  assertEqual([...ntOnly.querySelectorAll('.grid .cell.shown')].map(c => c.dataset.id), ['2027-w01d1-nt']);
  const weekend = renderToday(new Date(2027, 0, 9, 9), p, SETTINGS, NO_SYNC);
  assertEqual(weekend.querySelectorAll('.grid .cell.shown').length, 0, 'weekends show no readings, so nothing is outlined');
});

test('weekend: all caught up says so in place of Monday’s readings', () => {
  const week2 = [];
  for (let d = 1; d <= 5; d++) readingsFor(2027, 2, d).forEach(r => week2.push(r));
  const sat = new Date(2027, 0, 16, 9);
  const all = renderToday(sat, done(...week2.map(r => r.id)), SETTINGS, NO_SYNC);
  assertIncludes(all.querySelector('main .caught-up').textContent, 'Great job! You’re all caught up!');
  assertEqual(all.querySelector('main .caught-up .caught-up-label').textContent, 'Week 2 · done', 'a small label names the week');
  assertEqual(all.querySelectorAll('main .caught-up svg').length, 0, 'no check mark');
  assertEqual(all.querySelectorAll('main .preview').length, 0, 'no Monday preview');
  assert(all.querySelector('main .week-grid'), 'the week grid stays');
  const notYet = renderToday(sat, done('2027-w02d1-nt'), SETTINGS, NO_SYNC);
  assertEqual(notYet.querySelectorAll('main .caught-up').length, 0);
  assertEqual(notYet.querySelectorAll('main .preview').length, 1, 'Monday’s readings while there’s still catching up');
  const ntDone = done(...week2.filter(r => r.track === 'nt').map(r => r.id));
  assert(renderToday(sat, ntDone, { showLinks: true, ntOnly: true }, NO_SYNC).querySelector('main .caught-up'), 'New Testament only counts just the New Testament');
  assertEqual(renderToday(sat, {}, { showLinks: true, hideBehind: true }, NO_SYNC).querySelectorAll('main .caught-up').length, 0, 'not caught up stays quiet when hiding how far behind');
});

test('plan: the Plan tab is titled "The M260 Plan" whatever the year', () => {
  assertEqual(renderPlan(2026, new Date(2026, 10, 28), {}).querySelector('h1').textContent, 'The M260 Plan');
  assertEqual(renderPlan(2027, new Date(2027, 0, 6), {}).querySelector('h1').textContent, 'The M260 Plan');
});

test('weekend: the caught-up card arrives with an e-ink refresh, once', () => {
  const week2 = [];
  for (let d = 1; d <= 5; d++) readingsFor(2027, 2, d).forEach(r => week2.push(r.id));
  const sat = new Date(2027, 0, 16, 9);
  const saved = celebratedWeek;
  try {
    celebratedWeek = null;
    const first = renderToday(sat, done(...week2), SETTINGS, NO_SYNC).querySelector('.caught-up');
    assert(first.classList.contains('arrive'), 'the first time it shows, it arrives');
    assertEqual([first.dataset.year, first.dataset.week], ['2027', '2'], 'it says which week (for that week’s celebration)');
    assertEqual(first.querySelector('.burst'), null, 'the celebration plays on its own (week-done.js), not inside the card');
    const again = renderToday(sat, done(...week2), SETTINGS, NO_SYNC).querySelector('.caught-up');
    assert(!again.classList.contains('arrive') && !again.querySelector('.burst'), 'redrawing the page does not replay it');
    renderToday(sat, done(...week2.slice(1)), SETTINGS, NO_SYNC); // one reading unticked: no card
    const back = renderToday(sat, done(...week2), SETTINGS, NO_SYNC).querySelector('.caught-up');
    assert(back.classList.contains('arrive'), 'finishing the week again celebrates again');
  } finally {
    celebratedWeek = saved;
  }
});

// Finishing every reading of the year gets a full-screen celebration.
const yearIds = year => { const ids = []; for (let w = 1; w <= 52; w++) ids.push(...weekItemIds(year, w)); return ids; };

test('year: ticking the last reading of the year is noticed', () => {
  const all = yearIds(2027);
  const last = all[all.length - 1];
  assertEqual(yearComplete(done(...all), 2027), true);
  assertEqual(yearComplete(done(...all.slice(0, -1)), 2027), false);
  assertEqual(justFinishedYear(last, done(...all)), 2027);
  assertEqual(justFinishedYear(all[0], done(...all)), 2027, 'whichever reading was the last one left');
  assertEqual(justFinishedYear(last, done(...all.slice(1))), null, 'something still unread');
  const nt = all.filter(id => id.endsWith('-nt'));
  assertEqual(justFinishedYear(nt[nt.length - 1], done(...nt), ['nt']), 2027, 'New Testament only: the New Testament is the year');
  assertEqual(justFinishedYear(nt[nt.length - 1], done(...nt)), null);
  assertEqual(justFinishedYear(all[1], done(...all), ['nt']), null, 'an Old Testament tick under New Testament only');
});

test('year: the days fill the cross through the year in order, at a steady pace', () => {
  const times = replayTimes();
  assertEqual(times.length, 260);
  assertEqual([times[0], times[259]], [420, 3420]);
  const gaps = new Set(times.slice(1).map((t, k) => Math.round((t - times[k]) * 1000)));
  assertEqual(gaps.size, 1, 'every step the same');
  const days = [...yearCelebration(2027, {}, []).querySelectorAll('.year-cross .day')];
  assertEqual([days[0].dataset.week, days[0].dataset.weekday], ['1', '1'], 'January first, at the foot');
  assertEqual([days[259].dataset.week, days[259].dataset.weekday], ['52', '5'], 'the last day at the top');
});

test('year: the cross is 260 squares, filled from the foot up', () => {
  const slots = crossSlots();
  assertEqual(slots.length, 260);
  assertEqual(slots[0], [11, 33], 'the first day lands at the foot, in the middle');
  assertEqual(slots[259][1], 0, 'the last ones land at the top');
  assertEqual(new Set(slots.map(s => s.join())).size, 260, 'no square twice');
});

test('year: the celebration shows the finished cross, the words and what comes next', () => {
  const screen = yearCelebration(2027, {}, [{ name: 'Anna', pattern: 'pat-dots', progress: done(...yearIds(2027)) }, { name: 'Mark', pattern: 'pat-diag', progress: {} }]);
  assertEqual(screen.getAttribute('role'), 'dialog');
  assertEqual(screen.getAttribute('aria-modal'), 'true');
  assertEqual(screen.querySelector('h2').textContent, 'You finished the M260 plan!');
  assertEqual(screen.getAttribute('aria-labelledby'), screen.querySelector('h2').id);
  assertEqual(screen.querySelectorAll('.year-cross .day').length, 260, 'a square for every day of the plan');
  assertEqual(screen.querySelectorAll('.year-ray').length, 16);
  assertEqual(screen.querySelector('.year-done-sub').textContent, 'All 260 days of 2027, read.');
  assertEqual(screen.querySelector('.year-done-together').textContent, 'Anna finished too.', 'only partners who finished');
  assertEqual(screen.querySelector('.year-done-next').textContent, 'The 2028 plan starts Monday, January 3: Luke 1 · Genesis 1 · Psalm 1.');
  assertEqual(screen.querySelector('.year-done-label'), null, 'no label above the title');
  const nt = yearCelebration(2027, { ntOnly: true }, []);
  assertEqual(nt.querySelector('.year-done-sub').textContent, 'All 260 New Testament readings of 2027, read.');
  assertEqual(nt.querySelector('.year-done-next b').textContent, 'Luke 1');
  assertEqual(nt.querySelector('.year-done-together'), null);
  const two = yearCelebration(2027, {}, ['Anna', 'Mark', 'Jo'].map(name => ({ name, pattern: 'pat-dots', progress: done(...yearIds(2027)) })));
  assertEqual(two.querySelector('.year-done-together').textContent, 'Anna, Mark and Jo finished too.');
});

test('year: Close and Escape put the celebration away', () => {
  const a = yearCelebration(2027, {}, []);
  document.body.append(a);
  a.querySelector('.year-done-close').click();
  assert(!a.isConnected, 'Close');
  const b = yearCelebration(2027, {}, []);
  document.body.append(b);
  b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert(!b.isConnected, 'Escape');
});

test('year: the riffle shows each day’s New or Old Testament reading, picked at random', () => {
  const order = [{ week: 1, weekday: 1 }, { week: 1, weekday: 2 }, { week: 2, weekday: 5 }];
  const coin = [0.2, 0.8, 0.6];
  let i = 0;
  assertEqual(riffleRefs(order, 2027, false, () => coin[i++]), [refOf(1, 1, 0), refOf(1, 2, 1), refOf(2, 5, 1)]);
  assertEqual(riffleRefs(order, 2027, true, () => 0.9), [refOf(1, 1, 0), refOf(1, 2, 0), refOf(2, 5, 0)], 'New Testament only: always the New Testament');
});

test('app: the app is Daily Together Bible App, or Daily Together for short (DailyTogether, italic, on screen)', async () => {
  assertEqual([APP_NAME, APP_SHORT], ['Daily Together Bible App', 'Daily Together']);
  assertEqual(renderExtras(new Date(2027, 0, 6)).querySelector('.bar span').textContent, 'DailyTogether', 'the small header uses the short name');
  assertEqual(renderExtras(new Date(2027, 0, 6)).querySelector('.bar .wordmark i').textContent, 'Together', '"Together" is in italics');
  const html = await (await fetch('../index.html')).text();
  assertIncludes(html, '<title>Daily Together Bible App</title>');
  assertIncludes(html, '<meta name="apple-mobile-web-app-title" content="Daily Together">');
  let shared = null;
  const box = h('section', null, h('button'), h('p', { class: 'share-note' }));
  await shareApp(box.querySelector('button'), { share: async d => { shared = d; } }, { origin: 'https://example.test', pathname: '/' });
  assertEqual(shared.title, APP_NAME);
});

/* ---------- Book introductions ---------- */

const INTROS = { showLinks: true, bookIntros: true };
const SAMPLE_INTRO = {
  name: 'Luke', title: 'The Gospel of Luke',
  facts: [['Purpose', ['To write a reliable account']], ['Author', ['Luke, a physician']]],
  overview: ['Luke describes the coming of Jesus as ', ['i', 'good news'], '.'],
  sections: [
    { h: 'Setting', blocks: [{ p: ['The ', ['sc', 'Lord'], ' sent him (AD 30).'] }, { list: [['one'], ['two']] }] },
    { h: 'Poetry', blocks: [{ poem: [[['First line,'], 0], [['second line.'], 1]] }, { quote: ['A quoted line.'] }] },
  ],
};

test('books: the 66 books and the book of a reading', () => {
  assertEqual(BOOKS.length, 66);
  assertEqual([BOOKS[0], BOOKS[OT_BOOK_COUNT - 1], BOOKS[OT_BOOK_COUNT], BOOKS[65]], ['Genesis', 'Malachi', 'Matthew', 'Revelation']);
  assertEqual(bookOfRef('Luke 6'), 'Luke');
  assertEqual(bookOfRef('1 Samuel 24–25:1'), '1 Samuel');
  assertEqual(bookOfRef('Genesis 25:19-34'), 'Genesis');
  assertEqual(bookOfRef('Psalm 119:1-24'), 'Psalms');
  assertEqual(bookOfRef('Philemon'), 'Philemon');
  assertEqual(bookOfRef('Nope 3'), null);
  assertEqual(bookSlug('Song of Songs'), 'song-of-songs');
  assertEqual(bookForSlug('1-thessalonians'), '1 Thessalonians');
  const plan = [...NT_READINGS, ...OT_READINGS, ...PSALM_READINGS, ...PROVERBS_READINGS];
  assertEqual(plan.filter(r => !bookOfRef(r)), [], 'every reading in the plan is from a known book');
});

test('books: routes for the list and a book', () => {
  assertEqual(parseRoute('#/books'), { name: 'books' });
  assertEqual(parseRoute('#/books/1-samuel'), { name: 'book', book: '1-samuel' });
  assertEqual(parseRoute('#/books/narnia'), { name: 'books' }, 'an unknown book goes to the list');
  assertEqual(tabBar({ name: 'books' }, new Date(2027, 0, 6)).querySelector('a.on').textContent, 'Extras');
});

test('books: the info button is off until the setting is on', () => {
  const off = renderToday(new Date(2027, 0, 11, 8), {}, SETTINGS, NO_SYNC);
  assertEqual(off.querySelectorAll('.info').length, 0);
  const on = renderToday(new Date(2027, 0, 11, 8), {}, INTROS, NO_SYNC);
  const info = [...on.querySelectorAll('.readings li')].map(li => li.querySelector('a.info'));
  assertEqual(info.map(a => a && a.getAttribute('href')), ['#/books/luke', '#/books/genesis', null], 'New and Old Testament only, not the Psalm');
  assertEqual(info[0].getAttribute('aria-label'), 'About Luke');
  assertEqual(info[0].querySelectorAll('svg').length, 2, 'the outline bubble, and the solid one for pressed');
});

test('books: no info buttons on the Week view', () => {
  const week = renderWeek(2027, 2, new Date(2027, 0, 11, 8), {}, INTROS, NO_SYNC);
  assert(week.querySelectorAll('.readings li').length > 0, 'the week has its readings');
  assertEqual(week.querySelectorAll('.info').length, 0);
});

test('books: on the weekend the info buttons move to the headings, one per book', () => {
  const sat = renderToday(new Date(2027, 0, 16, 9), {}, INTROS, NO_SYNC);
  const groups = [...sat.querySelectorAll('.catch-group')];
  assertEqual(groups.map(g => [...g.querySelectorAll('.day-head a.info')].map(a => a.textContent)),
    [['Luke'], ['Genesis', 'Job'], []], 'week 2: the Old Testament goes from Genesis to Job; the Psalms get none');
  assertEqual(groups[1].querySelector('.day-head a.info').getAttribute('href'), '#/books/genesis');
  assertEqual(sat.querySelectorAll('.catch-group li .info').length, 0, 'no buttons on the rows themselves');
  assertEqual(groups[0].querySelector('.day-head span').textContent, 'New Testament');
  const plain = renderToday(new Date(2027, 0, 16, 9), {}, SETTINGS, NO_SYNC);
  assertEqual(plain.querySelector('.catch-group .day-head').textContent, 'New Testament', 'setting off: the heading is as before');
});

test('books: the setting is on the Account page, and Extras lists all 66', () => {
  const box = renderAccount(SETTINGS, null, NO_SYNC).querySelector('input[name="bookIntros"]');
  assert(box && !box.checked, 'off at first');
  assertEqual(box.closest('label').textContent, 'Turn on book introductions (experimental)');
  const list = renderBooks({});
  assertEqual(list.querySelector('h1').textContent, 'Book introductions');
  const links = [...list.querySelectorAll('.book-list a')];
  assertEqual(links.length, 66);
  assertEqual([links[0].textContent, links[0].getAttribute('href'), links[21].getAttribute('href')], ['Genesis', '#/books/genesis', '#/books/song-of-songs']);
  assertEqual([...list.querySelectorAll('main h2')].map(x => x.textContent), ['Old Testament', 'New Testament']);
  assertIncludes(list.textContent, 'Tip: turn on book introductions');
  assert(!renderBooks(INTROS).textContent.includes('Tip:'), 'no tip once it is on');
  assertIncludes(list.querySelector('.source').textContent, 'Tyndale Open Study Notes');
});

test('books: a book page, with Go deeper open', () => {
  const el = renderBook('luke', SAMPLE_INTRO, ['#/', 'Today'], true);
  assertEqual(el.querySelector('h1').textContent, 'The Gospel of Luke');
  assertEqual(el.querySelector('.seq').textContent, 'About Luke');
  assertEqual([...el.querySelectorAll('.facts dt')].map(x => x.textContent), ['Purpose', 'Author']);
  assertEqual(el.querySelector('.overview i').textContent, 'good news');
  assert(el.querySelector('.essentials .facts') && el.querySelector('.essentials .overview'), 'the opening: facts and overview, together in one card');
  assertEqual(el.querySelector('.stop-here a').getAttribute('href'), '#/', 'a way back right under the opening');
  assertEqual(el.querySelector('main h2 .deeper-title').textContent, 'Go deeper');
  assertEqual(el.querySelector('.go-deeper').getAttribute('aria-expanded'), 'true');
  assertEqual([...el.querySelectorAll('.deeper h3')].map(x => x.textContent), ['Setting', 'Poetry'], 'the full introduction sits under Go deeper');
  assertEqual(el.querySelector('.sc').textContent, 'Lord');
  assertEqual(el.querySelectorAll('.about-list li').length, 2);
  assertEqual(el.querySelector('.poem .indent').textContent, 'second line.');
  assertEqual(el.querySelector('.deeper .deeper-note').textContent, 'Extra background info, for anyone looking for all the details and context.');
  assert(!/minute/.test(el.textContent), 'no reading-time estimate');
  assertEqual(el.querySelector('.bar .back').getAttribute('href'), '#/');
  assertEqual(el.querySelector('.book-done a').textContent, 'Back to today');
  const credit = el.querySelector('.source').textContent;
  ['Adapted from Tyndale Open Study Notes', 'Tyndale House Publishers', 'tyndaleopenresources.com', 'CC BY-SA 4.0', 'Changes:'].forEach(t => assertIncludes(credit, t));
});

test('books: Go deeper is folded shut at first', () => {
  const el = renderBook('luke', SAMPLE_INTRO, ['#/', 'Today'], false);
  const toggle = el.querySelector('button.go-deeper');
  assertEqual([toggle.getAttribute('aria-expanded'), toggle.dataset.book], ['false', 'luke']);
  assertIncludes(toggle.textContent, 'Extra background info');
  assertEqual(el.querySelectorAll('.deeper h3').length, 0, 'the full introduction stays folded away');
  assertEqual(el.querySelector('.book-done'), null, 'one way back, right under the opening');
  assert(el.querySelector('.stop-here a') && el.querySelector('.source'), 'the back button and the credit still show');
  deeperOpen = null;
  assertEqual(renderBook('luke', SAMPLE_INTRO).querySelector('.go-deeper').getAttribute('aria-expanded'), 'false', 'shut unless opened');
  deeperOpen = 'luke';
  assertEqual(renderBook('luke', SAMPLE_INTRO).querySelector('.go-deeper').getAttribute('aria-expanded'), 'true', 'stays open across redraws');
  assertEqual(renderBook('mark', SAMPLE_INTRO).querySelector('.go-deeper').getAttribute('aria-expanded'), 'false', 'only for that book');
  deeperOpen = null;
});

test('books: loading, and a book that did not load', () => {
  const loading = renderBook('luke', 'loading');
  assertEqual(loading.querySelector('h1').textContent, 'Luke');
  assert(loading.querySelector('.loading'), 'shows it is loading');
  const failed = renderBook('luke', 'error');
  assertIncludes(failed.textContent, 'didn’t load');
  assertEqual(failed.querySelector('.retry-intro').dataset.book, 'luke');
});

test('books: the back link goes where the book was opened from', () => {
  assertEqual(bookBackLink('#/'), ['#/', 'Today']);
  assertEqual(bookBackLink('#/week/2027/2'), ['#/week/2027/2', 'Week']);
  assertEqual(bookBackLink('#/books'), ['#/books', 'Book introductions']);
  assertEqual(bookBackLink(null), ['#/books', 'Book introductions'], 'opened straight from a link');
  const fromList = renderBook('luke', SAMPLE_INTRO, bookBackLink('#/books'), true);
  assertEqual(fromList.querySelector('.book-done a').textContent, 'Back to book introductions');
});

test('books: loadIntro fetches once and keeps it', async () => {
  introCache.clear();
  const asked = [];
  let finish;
  loadIntro('luke', url => { asked.push(url); return new Promise(res => { finish = res; }); });
  assertEqual(introCache.get('luke'), 'loading');
  loadIntro('luke', url => { asked.push(url); return Promise.resolve({}); });
  finish(SAMPLE_INTRO);
  await new Promise(r => setTimeout(r, 0));
  assertEqual(asked, ['intros/luke.json'], 'asked for once');
  assertEqual(introCache.get('luke').title, 'The Gospel of Luke');
  loadIntro('mark', () => Promise.reject(new Error('offline')));
  await new Promise(r => setTimeout(r, 0));
  assertEqual(introCache.get('mark'), 'error');
  introCache.clear();
});

test('books: every book has an introduction file', async () => {
  for (const b of BOOKS) {
    const res = await fetch(`../intros/${bookSlug(b)}.json`);
    assertEqual(res.status, 200, b);
    const intro = await res.json();
    assertEqual(intro.name, b);
    assert(intro.facts.length === 4 && intro.overview.length && intro.sections.length, `${b} has facts, an overview and sections`);
  }
});
