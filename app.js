/* ============================================================
   THE APP — draws the screens (Today, Week, Plan, Catch up,
   Account) and handles taps. Everything here is built with
   plain DOM calls; names people type (usernames) are always set
   as text, never as HTML.
   ============================================================ */

const APP_NAME = 'Daily Together Bible App'; // the plan it follows is the M260
const APP_SHORT = 'Daily Together'; // the short name in plain text (on screen it's the italic wordmark, no space)
// The short name as shown on screen: "Daily" upright, "Together" in italics.
const wordmark = () => h('span', { class: 'wordmark' }, 'Daily', h('i', { text: 'Together' }));
const PATTERNS = ['pat-dots', 'pat-diag', 'pat-lines'];
const READING_DAYS = 260; // a "reading" in counts the person sees = one day's set of passages
const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  check: ['0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7.5"/>'],
  link: ['0 0 16 16', '<path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5"/>'],
  clock: ['0 0 16 16', '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.5"/>'],
  today: ['0 0 24 24', '<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
  week: ['0 0 24 24', '<path d="M4 6h16M4 12h16M4 18h16"/>'],
  plan: ['0 0 24 24', '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/>'],
  account: ['0 0 24 24', '<circle cx="12" cy="9" r="4"/><path d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5"/>'],
  extras: ['0 0 24 24', '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r="0.9"/><circle cx="12" cy="12" r="0.9"/><circle cx="16" cy="12" r="0.9"/>'],
  prev: ['0 0 24 24', '<path d="M15 5l-7 7 7 7"/>'],
  next: ['0 0 24 24', '<path d="M9 5l7 7-7 7"/>'],
  up: ['0 0 24 24', '<path d="M5 15l7-7 7 7"/>'],
  down: ['0 0 24 24', '<path d="M5 9l7 7 7-7"/>'],
  // Book introductions: the "Info Message Bubble Set" artwork, filled shapes (not lines like
  // the rest). The outline bubble is the button; the solid one shows while it's pressed.
  info: ['0 0 24 24', '<path fill-rule="evenodd" d="M5.57 20.91C5.68 20.91 5.79 20.94 5.89 21C7.69 22.23 9.81 22.88 12 22.88C13.47 22.88 14.9 22.6 16.24 22.03C17.53 21.48 18.7 20.7 19.7 19.69C20.7 18.7 21.48 17.53 22.03 16.23C22.59 14.9 22.88 13.47 22.88 12C22.88 10.53 22.59 9.1 22.03 7.76C21.48 6.47 20.7 5.31 19.7 4.3C18.7 3.31 17.53 2.52 16.24 1.97C14.9 1.41 13.47 1.12 12 1.12C10.53 1.12 9.1 1.41 7.77 1.97C6.47 2.52 5.3 3.31 4.3 4.3C3.3 5.31 2.52 6.47 1.97 7.76C1.41 9.1 1.12 10.53 1.12 12C1.12 14.19 1.77 16.31 3 18.11C3.1 18.27 3.12 18.46 3.05 18.63L1.55 22.45L5.37 20.95C5.43 20.92 5.5 20.91 5.57 20.91ZM12 24C9.68 24 7.44 23.34 5.51 22.09L1.83 23.54C1.43 23.7 0.99 23.61 0.69 23.31C0.4 23.01 0.3 22.57 0.46 22.17L1.91 18.49C0.66 16.56 0 14.32 0 12C0 10.38 0.32 8.81 0.94 7.33C1.55 5.9 2.41 4.62 3.51 3.51C4.62 2.41 5.9 1.55 7.33 0.94C8.81 0.32 10.38 0 12 0C13.62 0 15.19 0.32 16.67 0.94C18.1 1.55 19.38 2.41 20.49 3.51C21.59 4.62 22.45 5.9 23.06 7.33C23.68 8.81 24 10.38 24 12C24 13.62 23.68 15.19 23.06 16.67C22.45 18.1 21.59 19.38 20.49 20.49C19.38 21.59 18.1 22.45 16.67 23.06C15.19 23.68 13.62 24 12 24Z"/><path d="M10.72 6.93C10.72 5.99 11.47 5.23 12.41 5.23C13.35 5.23 14.11 5.99 14.11 6.93C14.11 7.87 13.35 8.63 12.41 8.63C11.47 8.63 10.72 7.87 10.72 6.93Z"/><path d="M14.93 17.44C14.62 17.88 13.76 18.77 11.74 18.77C10.09 18.77 9.42 17.59 9.62 16.39L10.48 11.26C10.54 10.86 10.24 10.5 9.84 10.5L9.52 10.5C9.24 10.5 9.02 10.28 9.02 10C9.02 9.86 9.07 9.73 9.16 9.65C9.25 9.55 9.38 9.5 9.52 9.5L12.92 9.5C13.58 9.5 14.08 10.1 13.96 10.76L12.82 16.66C12.75 17.04 13.04 17.38 13.42 17.38C13.68 17.38 13.89 17.33 14.06 17.26C14.24 17.19 14.37 17.1 14.46 17.02C14.58 16.92 14.76 16.92 14.87 17.02C15 17.12 15.02 17.3 14.93 17.44Z"/>'],
  infoPressed: ['0 0 24 24', '<path fill-rule="evenodd" d="M12 24C9.68 24 7.44 23.34 5.51 22.09L1.83 23.54C1.43 23.7 0.99 23.61 0.69 23.31C0.4 23.01 0.3 22.57 0.46 22.17L1.91 18.49C0.66 16.56 0 14.32 0 12C0 10.38 0.32 8.81 0.94 7.33C1.55 5.9 2.41 4.62 3.51 3.51C4.62 2.41 5.9 1.55 7.33 0.94C8.81 0.32 10.38 0 12 0C13.62 0 15.19 0.32 16.67 0.94C18.1 1.55 19.38 2.41 20.49 3.51C21.59 4.62 22.45 5.9 23.06 7.33C23.68 8.81 24 10.38 24 12C24 13.62 23.68 15.19 23.06 16.67C22.45 18.1 21.59 19.38 20.49 20.49C19.38 21.59 18.1 22.45 16.67 23.06C15.19 23.68 13.62 24 12 24ZM10.72 6.93C10.72 5.99 11.47 5.23 12.41 5.23C13.35 5.23 14.11 5.99 14.11 6.93C14.11 7.87 13.35 8.63 12.41 8.63C11.47 8.63 10.72 7.87 10.72 6.93ZM14.93 17.44C14.62 17.88 13.76 18.77 11.74 18.77C10.09 18.77 9.42 17.59 9.62 16.39L10.48 11.26C10.54 10.86 10.24 10.5 9.84 10.5L9.52 10.5C9.24 10.5 9.02 10.28 9.02 10C9.02 9.86 9.07 9.73 9.16 9.65C9.25 9.55 9.38 9.5 9.52 9.5L12.92 9.5C13.58 9.5 14.08 10.1 13.96 10.76L12.82 16.66C12.75 17.04 13.04 17.38 13.42 17.38C13.68 17.38 13.89 17.33 14.06 17.26C14.24 17.19 14.37 17.1 14.46 17.02C14.58 16.92 14.76 16.92 14.87 17.02C15 17.12 15.02 17.3 14.93 17.44Z"/>'],
};

const ERROR_MESSAGES = {
  bad_credentials: "That email and password don't match. New here? Tap Create account instead.",
  email_taken: 'An account already uses that email. Tap Sign in instead.',
  bad_email: "That doesn't look like an email address.",
  weak_password: 'Use at least 6 characters.',
  too_many: 'Too many tries. Wait a few minutes, then try again.',
  popup_closed: 'The Google window closed before signing in finished.',
  popup_blocked: 'Your browser blocked the Google window. Allow pop-ups for this site, or use email.',
  need_email: 'Type your email above first.',
  username_taken: 'That username is taken.',
  invalid_username: 'Use 3–20 letters, numbers or _.',
  no_such_user: 'No account with that username.',
  bad_request: "You can't add yourself.",
  bad_token: 'Please sign in again.',
  busy: 'The server is busy. Try again in a moment.',
  server_error: 'Something went wrong on the server. Your checkmarks are saved on this phone.',
  network: "Couldn't reach the server. Your checkmarks are saved on this phone.",
};

let selectedPartner = 0;
let confirmingCatchUp = false; // the "Catch me up" confirm step is showing
let reordering = false; // the Account page's "Change order" view is showing
let emailOpen = false; // signed out: "Use email instead" has opened the email form
let celebratedWeek = null; // the week whose "all caught up" card has already arrived (so redraws don't replay it)
let stayOnPage = new Set(); // weekend catch-up readings ticked here: they stay (so they can be unticked) until you leave
let keptOnToday = {};   // Today's catch-up readings just ticked, by row (0 NT, 1 OT, 2 Psalm/Proverbs): they stay until "Keep catching up"
let bookBack = null;    // the screen a book's introduction was opened from (its #/ address), for the back link
const introCache = new Map(); // book slug → its introduction, or 'loading' / 'error'
let deeperOpen = null;  // the book whose "Go deeper" part is open (folded shut again on leaving the page)

/* ---------- Small DOM helpers ---------- */

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  });
  kids.flat(Infinity).forEach(kid => {
    if (kid === null || kid === undefined || kid === false) return;
    el.append(kid instanceof Node ? kid : String(kid));
  });
  return el;
}

// Like el.append, but skips null/false (Element.append would print "null").
function append(el, ...kids) {
  kids.flat(Infinity).forEach(kid => {
    if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  });
  return el;
}

// Google's "G", in its own colours (Google's sign-in guidelines ask for it unchanged),
// on a square of paper inside the ink button.
const GOOGLE_G = '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
  + '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
  + '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
  + '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>';

function googleMark() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.innerHTML = GOOGLE_G; // fixed markup above, never user text
  return h('span', { class: 'g-mark', 'aria-hidden': 'true' }, svg);
}

function icon(name, cls) {
  const [viewBox, paths] = ICONS[name];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  svg.innerHTML = paths; // fixed markup from ICONS above, never user text
  return svg;
}

const longDate = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const shortDate = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
const dayName = d => d.toLocaleDateString('en-US', { weekday: 'short' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const trackClass = track => (track === 'ps' || track === 'pr' ? 'wis' : track);

/* ---------- Routes ---------- */

function parseRoute(hash) {
  const path = String(hash || '').replace(/^#/, '');
  const clampWeek = n => Math.min(WEEKS, Math.max(1, Number(n)));
  const yearWeek = path.match(/^\/week\/(\d{4})\/(\d+)$/);
  if (yearWeek) return { name: 'week', year: Math.max(FIRST_YEAR, Number(yearWeek[1])), week: clampWeek(yearWeek[2]) };
  const week = path.match(/^\/week\/(\d+)$/);
  if (week) return { name: 'week', week: clampWeek(week[1]) };
  const planYear = path.match(/^\/plan\/(\d{4})$/);
  if (planYear) return { name: 'plan', year: Math.max(FIRST_YEAR, Number(planYear[1])) };
  const printYear = path.match(/^\/print\/(\d{4})$/);
  if (printYear) return { name: 'print', year: Math.max(FIRST_YEAR, Number(printYear[1])) };
  const book = path.match(/^\/books\/([a-z0-9-]+)$/);
  if (book) return bookForSlug(book[1]) ? { name: 'book', book: book[1] } : { name: 'books' };
  if (['/plan', '/catchup', '/account', '/extras', '/print', '/about', '/gospel', '/hear', '/maps', '/requests', '/books'].includes(path)) return { name: path.slice(1) };
  return { name: 'today' };
}

function currentWeek(now) {
  const day = planDayForDate(now);
  if (day.status === 'before') return 1;
  if (day.status === 'after') return WEEKS;
  return day.week;
}

const currentYear = now => planDayForDate(now).year;

// "January 4 to December 31", or "January 5 to January 1, 2027" when the plan ends next January.
function planRange(year) {
  const end = dateFor(year, WEEKS, 5);
  return `${shortDate(planStart(year))} to ${shortDate(end)}${end.getFullYear() !== year ? `, ${end.getFullYear()}` : ''}`;
}

/* ---------- Partners ---------- */

// The sync state as this phone shows it: partners in the order saved on this
// phone, and requests you've dismissed here set aside (as "dismissed").
function shapePartners(state, account) {
  if (!account) return state;
  const hidden = getDismissed(account.username);
  const requests = state.requests || [];
  return Object.assign({}, state, {
    partners: orderPartners(state.partners || [], getPartnerOrder(account.username)),
    requests: requests.filter(n => !hidden.includes(n.toLowerCase())),
    dismissed: requests.filter(n => hidden.includes(n.toLowerCase())),
  });
}

// The partner order after moving one name up (-1) or down (+1).
function movedOrder(names, name, delta) {
  const list = names.map(n => n.toLowerCase());
  const i = list.indexOf(name.toLowerCase()), j = i + delta;
  if (i !== -1 && j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]];
  return list;
}

function mutualPartners(syncState) {
  return ((syncState && syncState.partners) || [])
    .filter(p => p.status === 'mutual')
    .map((p, i) => ({ name: p.username, progress: withYears(p.progress || {}), pattern: PATTERNS[i % PATTERNS.length] }));
}

// Who else read this: names with one or two partners, initials with more, "+N" past three.
function partnerTags(partners, id) {
  const readers = partners.filter(p => isDone(p.progress, id));
  if (!readers.length) return null;
  const short = partners.length >= 3;
  const shown = readers.slice(0, 3).map(p =>
    h('span', { class: 'who', title: `${p.name} read this` }, h('i', { class: `swatch ${p.pattern}` }), short ? p.name[0].toUpperCase() : p.name));
  if (readers.length > 3) shown.push(h('span', { class: 'who more', title: readers.slice(3).map(p => p.name).join(', ') }, `+${readers.length - 3}`));
  return h('span', { class: 'partners' }, shown);
}

/* ---------- Shared pieces ---------- */

function topBar(syncState) {
  const status = syncState && syncState.status;
  let marker = null;
  if (status === 'offline') {
    marker = h('span', { class: 'sync' }, icon('clock'), 'Not synced yet');
  } else if (status === 'signed-out-expired') {
    marker = h('a', { class: 'sync', href: '#/account' }, 'Please sign in again');
  }
  return h('div', { class: 'bar' }, wordmark(), marker);
}

// The info button for a book's introduction (the setting "Turn on book introductions").
// With a name it's the weekend heading's version: "Genesis" and the bubble.
function bookInfo(book, withName = false) {
  return h('a', { class: withName ? 'info named' : 'info', href: `#/books/${bookSlug(book)}`, 'aria-label': `About ${book}` },
    withName ? h('span', { text: book }) : null, icon('info', 'info-line'), icon('infoPressed', 'info-solid'));
}

// New and Old Testament readings get the info button, once book introductions are on.
const showsInfo = (item, settings) => !!(settings && settings.bookIntros) && (item.track === 'nt' || item.track === 'ot');

// opts.when: which day an earlier reading is from ("Monday’s reading"), after the track name;
// opts.label: a line in place of the track name; opts.more: something under the reference;
// opts.noInfo: no info button (the weekend list has them on its headings instead, and the
// Week view has none).
function readingRow(item, done, partners, settings, opts = {}) {
  const links = settings.showLinks
    ? readingLinks(item.ref, { bibleApp: !!settings.bibleApp, android: !!settings.android }).map(l =>
      h('a', { class: 'read-online', href: l.url, target: '_blank', rel: 'noopener', 'aria-label': `Read ${l.label} ${l.app ? `in the ${l.app}` : 'online'}` }, icon('link')))
    : [];
  const book = !opts.noInfo && showsInfo(item, settings) ? bookOfRef(item.ref) : null;
  return h('li', { class: trackClass(item.track) },
    h('button', { class: 'tick', type: 'button', 'aria-pressed': String(done), 'aria-label': `Mark ${displayRef(item.ref)} read`, dataset: { id: item.id } },
      icon('check')),
    h('div', { class: 'what' },
      h('div', { class: 'ref', text: displayRef(item.ref) }),
      h('div', { class: 'track' }, h('span', { text: opts.label || (opts.when ? `${item.label} · ${opts.when}` : item.label) }), links),
      opts.more || null),
    partnerTags(partners, item.id),
    book ? bookInfo(book) : null);
}

function readingList(items, progress, partners, settings, opts = {}) {
  return h('ul', { class: 'readings' }, items.map(item => readingRow(item, isDone(progress, item.id), partners, settings, opts)));
}

/* Today's rows. For each reading (New Testament, Old Testament, Psalm/Proverbs),
   the earliest one still unread this week, Monday through today; once you're
   caught up, today's. Every Monday starts fresh: earlier weeks stay on the
   catch-up line. A catch-up reading ticked on Today stays put (so it can be
   unticked) until you tap "Keep catching up", which brings the next one. */
function todaysRows(year, week, weekday, progress, kept = {}) {
  return [0, 1, 2].map(slot => {
    const days = [];
    for (let d = 1; d <= weekday; d++) days.push(readingsFor(year, week, d)[slot]);
    const unread = days.find(r => !isDone(progress, r.id));
    const item = days.find(r => r.id === kept[slot]) || unread || days[days.length - 1];
    const next = isDone(progress, item.id) && unread && unread.id !== item.id ? unread : null;
    return { slot, item, day: parseItemId(item.id).weekday, next };
  });
}

function shownRows(day, progress, settings, kept) {
  return todaysRows(day.year, day.week, day.weekday, progress, kept).filter(r => inTracks(r.item.id, tracksFor(settings)));
}

// "Monday’s reading", for a reading's own day.
function dayOfReading(item) {
  const p = parseItemId(item.id);
  return `${dateFor(p.year, p.week, p.weekday).toLocaleDateString('en-US', { weekday: 'long' })}’s reading`;
}

/* The weekend's "To catch up": only this week's readings still unread,
   grouped by reading (New Testament, Old Testament, Psalms and Proverbs),
   each in day order. One ticked here stays until you leave the page. */
function weekendCatchUp(day, progress, partners, settings, stay) {
  const groups = [[0, 'New Testament'], [1, 'Old Testament'], [2, 'Psalms and Proverbs']].map(([slot, title]) => {
    const items = [1, 2, 3, 4, 5].map(d => readingsFor(day.year, day.week, d)[slot])
      .filter(r => inTracks(r.id, tracksFor(settings)) && (!isDone(progress, r.id) || stay.has(r.id)));
    if (!items.length) return null;
    // Book introductions on: the heading carries one info button per book ("Genesis ⓘ Job ⓘ"),
    // so a pile of the same book's chapters doesn't repeat the button on every row.
    const books = showsInfo(items[0], settings) ? [...new Set(items.map(i => bookOfRef(i.ref)).filter(Boolean))] : [];
    const head = books.length
      ? h('h3', { class: 'day-head with-info' }, h('span', { text: title }), h('span', { class: 'books' }, books.map(b => bookInfo(b, true))))
      : h('h3', { class: 'day-head', text: title });
    return h('section', { class: 'catch-group' }, head,
      h('ul', { class: 'readings' }, items.map(item => {
        const row = readingRow(item, isDone(progress, item.id), partners, settings, { label: dayOfReading(item), noInfo: true });
        row.querySelector('.tick').dataset.stay = '';
        return row;
      })));
  }).filter(Boolean);
  return groups.length ? [h('h2', { text: 'To catch up' }), groups] : null;
}

const stillMotion = () => !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Every reading of a week read (just the New Testament with "New Testament only").
function weekComplete(progress, year, week, tracks = null) {
  return weekItemIds(year, week).filter(id => inTracks(id, tracks)).every(id => isDone(progress, id));
}

// After ticking id: the week it just finished, as { year, week }, or null.
// Finishing a week plays one of the little celebrations in week-done.js.
function justFinishedWeek(id, progress, tracks = null) {
  const p = parseItemId(id);
  if (!p || !inTracks(id, tracks) || !isDone(progress, id)) return null;
  return weekComplete(progress, p.year, p.week, tracks) ? { year: p.year, week: p.week } : null;
}

/* ---------- The year, finished ----------
   Ticking the last unread reading of a plan year (just the New Testament with
   "New Testament only") brings up a full-screen celebration. The finished
   screen is built first (and is all you see with Reduce Motion): a cross made
   of the year's 260 day squares, sixteen ochre lines around it, the words and
   a Close button. Then, with motion, it plays as "your year, replayed": the
   days fill the cross from the foot up, January to December at a steady
   pace, that day's New or Old Testament reading riffling past, the whole cross flashes like a
   tick, the lines draw out, the words arrive, and fireworks keep going
   behind it all until Close. Designed in docs/mockups/year-done.html. */
const YEAR_STAGE = { width: 360, height: 640, cell: 9, cols: 23, rows: 34, top: 20 };

function yearComplete(progress, year, tracks = null) {
  for (let w = 1; w <= WEEKS; w++) if (!weekComplete(progress, year, w, tracks)) return false;
  return true;
}

// After ticking id: the year it just finished, or null.
function justFinishedYear(id, progress, tracks = null) {
  const p = parseItemId(id);
  if (!p || !inTracks(id, tracks) || !isDone(progress, id)) return null;
  return yearComplete(progress, p.year, tracks) ? p.year : null;
}

// When each of the 260 days lands in the replay: a smooth, steady pace from START to END (ms).
const REPLAY = { start: 420, end: 3420 };
function replayTimes() {
  return Array.from({ length: 260 }, (_, k) => REPLAY.start + (REPLAY.end - REPLAY.start) * k / 259);
}

// The cross's 260 squares, in the order they fill: from the foot up, each row from the middle out.
function crossSlots() {
  const { cols, rows } = YEAR_STAGE;
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if ((x >= 9 && x <= 13) || (y >= 8 && y <= 12)) cells.push([x, y]);
  return cells.sort((a, b) => (b[1] - a[1]) || (Math.abs(a[0] - 11) - Math.abs(b[0] - 11)) || (a[0] - b[0]));
}

// What the riffle shows for each day: its New or Old Testament reading, picked at
// random (always the New Testament with "New Testament only").
function riffleRefs(order, year, ntOnly, random = Math.random) {
  return order.map(o => displayRef(readingsFor(year, o.week, o.weekday)[ntOnly || random() < 0.5 ? 0 : 1].ref));
}

function namesTogether(names) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function yearCelebration(year, settings, partners = []) {
  const nt = !!(settings && settings.ntOnly);
  const { cell, cols, top } = YEAR_STAGE;
  const ox = (YEAR_STAGE.width - cols * cell) / 2;
  const at = (x, y) => `left:${ox + x * cell}px;top:${top + y * cell}px`;
  const titleId = `year-done-${year}`;
  const order = [];
  for (let w = 1; w <= WEEKS; w++) for (let d = 1; d <= 5; d++) order.push({ week: w, weekday: d });
  const slots = crossSlots();
  const back = (x, y, w, hgt) => h('i', { class: 'backing', style: `left:${ox + x * cell - 1}px;top:${top + y * cell - 1}px;width:${w * cell + 1}px;height:${hgt * cell + 1}px` });
  const cross = h('div', { class: 'year-cross', 'aria-hidden': 'true' }, back(9, 0, 5, 34), back(0, 8, 23, 5),
    slots.map(([x, y], k) => h('i', { class: `day ${['nt', 'ot', 'wis'][(x + y) % 3]}`, style: at(x, y), dataset: { k: String(k), week: String(order[k].week), weekday: String(order[k].weekday) } })));
  const cx = ox + 11.5 * cell, cy = top + 10.5 * cell;
  const rays = Array.from({ length: 16 }, (_, k) => h('i', { class: 'year-ray', 'aria-hidden': 'true', style: `left:${cx}px;top:${cy - 1.5}px;--deg:${k * 22.5}deg` }));
  const finished = partners.filter(p => yearComplete(p.progress || {}, year));
  const first = readingsFor(year + 1, 1, 1).filter(r => !nt || r.track === 'nt').map(r => displayRef(r.ref)).join(' · ');
  const close = h('button', { type: 'button', class: 'btn primary year-done-close', text: 'Close' });
  const words = h('div', { class: 'year-words' },
    h('h2', { id: titleId, text: 'You finished the M260 plan!' }),
    h('p', { class: 'year-done-sub', text: nt ? `All 260 New Testament readings of ${year}, read.` : `All 260 days of ${year}, read.` }),
    finished.length ? h('p', { class: 'year-done-together' },
      finished.map(p => h('i', { class: `swatch ${p.pattern}`, 'aria-hidden': 'true' })), `${namesTogether(finished.map(p => p.name))} finished too.`) : null,
    h('p', { class: 'year-done-next' }, `The ${year + 1} plan starts ${longDate(planStart(year + 1))}: `, h('b', { text: first }), '.'),
    close);
  const screen = h('div', { class: 'year-done', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
    h('div', { class: 'year-stage' }, h('div', { class: 'year-sky', 'aria-hidden': 'true' }), rays, cross, words));
  const shut = () => screen.remove();
  close.addEventListener('click', shut);
  screen.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  return screen;
}

/* The replay, laid over the finished screen. Every effect only hides or briefly
   changes what's already there, so finishing (or skipping) leaves the finished screen.
   Timings in ms: the days fill at a steady pace from REPLAY.start to REPLAY.end. */
function playYearCelebration(screen, year, settings) {
  const END = REPLAY.end;
  const stage = screen.querySelector('.year-stage');
  const days = [...screen.querySelectorAll('.year-cross .day')];
  const order = days.map(d => ({ week: Number(d.dataset.week), weekday: Number(d.dataset.weekday) }));
  const when = replayTimes();
  const hide = (el, until) => el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: until });
  const ink = 'var(--ink)';

  screen.animate([{ background: ink }, { background: 'var(--paper)' }], { duration: 260, easing: 'steps(2, end)' });
  const cross = screen.querySelector('.year-cross');
  days.forEach((d, k) => {
    cross.insertBefore(h('i', { class: 'ghost', style: d.getAttribute('style') }), cross.querySelector('.day'));
    hide(d, when[k]);
    d.animate([{ background: ink }, { background: ink }], { duration: 110, delay: when[k] }); // each day lands with a tiny tick flash
  });
  cross.querySelectorAll('.ghost').forEach(g => hide(g, 260));
  cross.animate([{ filter: 'brightness(0)' }, { filter: 'brightness(0)' }], { duration: 150, delay: END + 220 }); // the whole cross ticks
  screen.querySelectorAll('.year-ray').forEach((ray, k) => {
    const deg = `rotate(${k * 22.5}deg) translateX(124px)`;
    ray.animate([
      { opacity: 1, transform: `${deg} scaleX(0)` },
      { opacity: 1, offset: 0.3, transform: `${deg} scaleX(1)` },
      { opacity: 0.25, offset: 0.55, transform: `${deg} scaleX(1)` },
      { opacity: 1, offset: 0.8, transform: `${deg} scaleX(1)` },
      { opacity: 1, transform: `${deg} scaleX(1)` },
    ], { duration: 1400, delay: END + 420 + (k % 2) * 80, easing: 'steps(8, end)', fill: 'backwards' });
  });
  const words = screen.querySelector('.year-words');
  hide(words, END + 700);
  words.querySelector('h2').animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], { duration: 330, delay: END + 700, easing: 'steps(3, end)', fill: 'backwards' });
  [...words.children].slice(1).forEach((el, i) => hide(el, END + 1080 + i * 200));

  // The riffle: that day's reading and the count, while the cross fills.
  const riffle = h('p', { class: 'year-riffle', 'aria-hidden': 'true' });
  const count = h('p', { class: 'year-count', 'aria-hidden': 'true' });
  stage.append(riffle, count);
  const refs = riffleRefs(order, year, !!(settings && settings.ntOnly));
  const begin = performance.now();
  let skipped = false;
  const done = () => {
    riffle.remove();
    count.remove();
    setTimeout(() => yearFireworks(screen), skipped ? 0 : 500);
  };
  const frame = now => {
    if (!screen.isConnected) return;
    const e = skipped ? Infinity : now - begin;
    let n = 0;
    while (n < when.length && when[n] <= e) n++;
    if (n > 0) { riffle.textContent = refs[n - 1]; count.textContent = `${n} of 260`; }
    if (e < END + 700) requestAnimationFrame(frame);
    else done();
  };
  requestAnimationFrame(frame);
  // Tap anywhere (but Close) to skip to the end.
  screen.addEventListener('click', e => {
    if (e.target.closest('.year-done-close') || skipped) return;
    skipped = true;
    screen.getAnimations({ subtree: true }).forEach(anim => anim.finish());
  });
}

/* Fireworks that keep going behind everything until Close: a little rocket rises from
   the bottom and bursts into spinning squares, about every 1.3 seconds, on alternating
   sides of the cross. Paused while the app is in the background. */
function yearFireworks(screen) {
  const sky = screen.querySelector('.year-sky');
  const { width, height } = YEAR_STAGE;
  const colors = ['var(--nt)', 'var(--ot)', 'var(--wis)'];
  let side = Math.random() < 0.5;
  const spark = (x, y, size, color, tall = 1) => {
    const el = h('i', { class: 'spark', style: `left:${x}px;top:${y}px;width:${size}px;height:${size * tall}px;background:${color}` });
    sky.append(el);
    return el;
  };
  const next = () => {
    if (!screen.isConnected) return;
    if (!document.hidden) {
      side = !side;
      const x = side ? 45 + Math.random() * 70 : width - 115 + Math.random() * 70;
      const y = 50 + Math.random() * 230;
      const rocket = spark(x - 3, height, 6, 'var(--ink-2)', 2);
      rocket.animate([{ visibility: 'visible', top: `${height}px` }, { visibility: 'visible', offset: 0.99, top: `${y}px` }, { visibility: 'hidden', top: `${y}px` }],
        { duration: 360, easing: 'steps(6, end)' }).onfinish = () => rocket.remove();
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.35;
        const reach = 40 + Math.random() * 60;
        const x0 = x - 4, y0 = y - 4, x1 = x0 + Math.cos(angle) * reach, y1 = y0 + Math.sin(angle) * reach;
        const bit = spark(x0, y0, 8, i % 5 === 4 ? 'var(--pen)' : colors[i % 3]);
        bit.animate([
          { visibility: 'visible', left: `${x0}px`, top: `${y0}px`, width: '8px', height: '8px', transform: 'rotate(0deg)' },
          { visibility: 'visible', offset: 0.65, left: `${x1}px`, top: `${y1}px`, width: '8px', height: '8px', transform: 'rotate(90deg)' },
          { visibility: 'visible', offset: 0.99, left: `${x1 + 2}px`, top: `${y1 + 45}px`, width: '4px', height: '4px', transform: 'rotate(180deg)' },
          { visibility: 'hidden', left: `${x1 + 2}px`, top: `${y1 + 45}px`, width: '4px', height: '4px', transform: 'rotate(180deg)' },
        ], { duration: 1300, delay: 360, easing: 'steps(9, end)' }).onfinish = () => bit.remove();
      }
    }
    setTimeout(next, 950 + Math.random() * 700);
  };
  next();
}

function showYearCelebration(year, settings) {
  document.querySelectorAll('.year-done, .week-done').forEach(el => el.remove());
  const account = getAccount();
  const screen = yearCelebration(year, settings, mutualPartners(shapePartners(getSyncState(), account)));
  document.body.append(screen);
  const fit = () => screen.style.setProperty('--fit', String(Math.min(1, (window.innerHeight - 16) / YEAR_STAGE.height, (window.innerWidth - 8) / YEAR_STAGE.width)));
  fit();
  window.addEventListener('resize', fit);
  new MutationObserver((_, obs) => { if (!screen.isConnected) { window.removeEventListener('resize', fit); obs.disconnect(); } }).observe(document.body, { childList: true });
  screen.querySelector('.year-done-close').focus({ preventScroll: true });
  const still = !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still) playYearCelebration(screen, year, settings);
}

function todayList(day, rows, progress, partners, settings) {
  return h('ul', { class: 'readings' }, rows.map(r => {
    const when = r.day === day.weekday ? null : dayOfReading(r.item);
    const more = r.next ? h('button', { type: 'button', class: 'keep-going', dataset: { slot: String(r.slot) } },
      'Keep catching up', h('span', { class: 'muted', text: ` · ${displayRef(r.next.ref)}` }), icon('next')) : null;
    const row = readingRow(r.item, isDone(progress, r.item.id), partners, settings, { when, more });
    row.querySelector('.tick').dataset.slot = String(r.slot);
    return row;
  }));
}

// "New Testament only" shows just the NT track; otherwise null means the whole plan.
const tracksFor = settings => (settings && settings.ntOnly ? ['nt'] : null);
const visible = (items, settings) => items.filter(i => inTracks(i.id, tracksFor(settings)));

function catchUpLine(progress, now, settings) {
  if (settings && settings.hideBehind) return null;
  const n = catchUpDays(progress, now, tracksFor(settings));
  return n ? h('p', { class: 'catch' }, h('a', { href: '#/catchup', text: `${plural(n, 'reading')} to catch up` })) : null;
}

// shownIds: the readings shown on Today; their squares get an ink outline.
function weekGrid(year, week, now, progress, partners, settings, shownIds = []) {
  const tracks = tracksFor(settings);
  const day = planDayForDate(now);
  const today = day.status === 'reading' && day.year === year && day.week === week ? day.weekday : 0;
  if (selectedPartner >= partners.length) selectedPartner = 0;
  const shown = partners[selectedPartner];

  const head = [h('span')].concat([1, 2, 3, 4, 5].map(d =>
    h('span', { class: d === today ? 'day now' : 'day', text: dayName(dateFor(year, week, d)) })));
  const rows = [['nt', 'New Test.'], ['ot', 'Old Test.'], ['wis', 'Psalm/Prov.']].map(([cls, label], r) => (tracks && !tracks.includes(cls) ? [] : [
    h('span', { class: `label ${cls}`, text: label }),
    [1, 2, 3, 4, 5].map(d => {
      const id = readingsFor(year, week, d)[r].id;
      return h('span', { class: `cell ${cls}${shownIds.includes(id) ? ' shown' : ''}`, dataset: { id } },
        h('i', { class: isDone(progress, id) ? 'me on' : 'me' }),
        shown ? h('i', { class: `her ${shown.pattern}${isDone(shown.progress, id) ? ' on' : ''}` }) : null);
    }),
  ]));

  // With 2+ partners, a row of name tabs picks whose week sits beside yours.
  const tabs = partners.length >= 2
    ? h('div', { class: 'name-tabs', role: 'group', 'aria-label': 'Whose week to show' }, partners.map((p, i) =>
      h('button', { type: 'button', class: `name-tab${i === selectedPartner ? ' on' : ''}`, dataset: { partner: String(i) },
        'aria-pressed': String(i === selectedPartner) }, h('i', { class: `swatch ${p.pattern}` }), p.name)))
    : null;
  const key = shown
    ? h('div', { class: 'key' }, h('span', null, h('i', { class: 'solid' }), 'You'), h('span', null, h('i', { class: `swatch ${shown.pattern}` }), shown.name))
    : null;

  return h('section', { class: 'week-grid' },
    h('div', { class: 'grid-head' }, h('h2', { text: 'This week' })),
    tabs,
    h('div', { class: 'grid' }, head, rows),
    key);
}

function previewList(year, week, weekday, settings) {
  return h('ul', { class: 'preview' }, visible(readingsFor(year, week, weekday), settings).map(item =>
    h('li', { class: trackClass(item.track) }, h('i', { class: 'solid' }), h('span', { text: displayRef(item.ref) }), h('span', { class: 'muted', text: item.label }))));
}

function itemsForIds(ids) {
  const groups = [];
  ids.forEach(id => {
    const p = parseItemId(id);
    if (!p) return;
    const key = `${p.year}-${p.week}-${p.weekday}`;
    let g = groups.find(x => x.key === key);
    if (!g) groups.push(g = { key, year: p.year, week: p.week, weekday: p.weekday, items: [] });
    g.items.push(readingsFor(p.year, p.week, p.weekday).find(r => r.id === id));
  });
  return groups;
}

// Catch-up order everywhere: newest week first; within a week, Monday to Friday.
function newestWeekFirst(groups) {
  return groups.slice().sort((a, b) => (b.year - a.year) || (b.week - a.week) || (a.weekday - b.weekday));
}

/* ---------- Screens ---------- */

function renderToday(now, progress, settings, syncState, kept = keptOnToday, stay = stayOnPage) {
  const day = planDayForDate(now);
  const partners = mutualPartners(syncState);
  const root = h('div', { class: 'screen' }, h('header', null, topBar(syncState)));
  const main = h('main');
  append(root, main);

  if (day.status === 'before') {
    append(root.querySelector('header'), h('h1', { text: `Starts ${longDate(planStart(day.year))}` }),
      h('p', { class: 'seq', text: `${plural(day.daysUntilStart, 'day')} to go` }));
    append(main, h('h2', { text: 'The first day' }), previewList(day.year, 1, 1, settings),
      h('p', { class: 'catch' }, h('a', { href: `#/week/${day.year}/1`, text: 'Preview week 1' })));
    return root;
  }
  if (day.status === 'after') {
    let read = 0;
    for (let w = 1; w <= WEEKS; w++) read += weekDaysDone(progress, day.year, w, tracksFor(settings));
    append(root.querySelector('header'), h('h1', { text: 'The year is done' }),
      h('p', { class: 'seq', text: `You read ${read} of ${READING_DAYS} readings in ${day.year}.` }));
    append(main, h('p', null, `The plan starts again ${longDate(planStart(day.year + 1))}.`),
      h('p', { class: 'catch' }, h('a', { href: `#/plan/${day.year}`, text: 'Look back over the year' })));
    return root;
  }

  append(root.querySelector('header'), h('h1', { text: longDate(now) }));
  if (day.status === 'weekend') {
    append(root.querySelector('header'), h('p', { class: 'seq', text: 'Weekend. Catch up or rest.' }));
    append(main, weekendCatchUp(day, progress, partners, settings, stay)); // just this week, so it shows even when hiding how far behind
    const nextMonday = shortDate(dateFor(day.year, day.nextWeek, 1));
    // The whole week read: a well done in place of Monday's readings. The first time it
    // shows (each time the week is finished) it arrives with an e-ink refresh, and if the
    // week hasn't had its celebration yet (finished on another phone, say) it gets it then.
    if (weekComplete(progress, day.year, day.week, tracksFor(settings))) {
      const arrive = celebratedWeek !== `${day.year}-${day.week}`;
      celebratedWeek = `${day.year}-${day.week}`;
      append(main, h('section', { class: `caught-up${arrive ? ' arrive' : ''}`, dataset: { year: String(day.year), week: String(day.week) } },
        h('p', { class: 'caught-up-label', text: `Week ${day.week} · done` }),
        h('p', { class: 'caught-up-title', text: 'Great job! You’re all caught up!' }),
        h('p', { class: 'muted', text: `The next readings start Monday, ${nextMonday}.` })));
    } else {
      celebratedWeek = null;
      append(main, h('h2', { text: `Monday, ${nextMonday}` }), previewList(day.year, day.nextWeek, 1, settings));
    }
    append(main, weekGrid(day.year, day.week, now, progress, partners, settings));
    return root;
  }

  append(root.querySelector('header'), h('p', { class: 'seq', text: `Week ${day.week}, day ${day.weekday}` }));
  const rows = shownRows(day, progress, settings, kept);
  append(main, todayList(day, rows, progress, partners, settings),
    weekGrid(day.year, day.week, now, progress, partners, settings, rows.map(r => r.item.id)),
    catchUpLine(progress, now, settings));
  return root;
}

function renderWeek(year, week, now, progress, settings, syncState) {
  const partners = mutualPartners(syncState);
  const today = planDayForDate(now);
  const prev = week > 1 ? [year, week - 1] : (year > FIRST_YEAR ? [year - 1, WEEKS] : null);
  const next = week < WEEKS ? [year, week + 1] : [year + 1, 1];
  const root = h('div', { class: 'screen' },
    h('header', null, topBar(syncState),
      h('div', { class: 'week-nav' },
        prev ? h('a', { class: 'prev', href: `#/week/${prev[0]}/${prev[1]}`, 'aria-label': `Week ${prev[1]}, ${prev[0]}` }, icon('prev')) : h('span'),
        h('h1', { text: `Week ${week}` }),
        h('a', { class: 'next', href: `#/week/${next[0]}/${next[1]}`, 'aria-label': `Week ${next[1]}, ${next[0]}` }, icon('next'))),
      h('p', { class: 'seq centered', text: `${shortDate(dateFor(year, week, 1))} to ${shortDate(dateFor(year, week, 5))}, ${year}` })));
  const main = h('main');
  for (let d = 1; d <= 5; d++) {
    const isToday = today.status === 'reading' && today.year === year && today.week === week && today.weekday === d;
    append(main, h('h2', { text: longDate(dateFor(year, week, d)) + (isToday ? ', today' : '') }),
      readingList(visible(readingsFor(year, week, d), settings), progress, partners, settings, { noInfo: true })); // no info buttons on Week
  }
  append(root, main);
  return root;
}

function renderPlan(year, now, progress, settings = {}) {
  const day = planDayForDate(now);
  const openWeek = day.year !== year ? 0 : (day.status === 'before' ? 1 : day.week || 0);
  const main = h('main');
  for (let w = 1; w <= WEEKS; w++) {
    const days = [1, 2, 3, 4, 5].map(d => h('li', null,
      h('span', { class: 'muted', text: dayName(dateFor(year, w, d)) }),
      visible(readingsFor(year, w, d), settings).map(r => h('span', { class: `${trackClass(r.track)}${isDone(progress, r.id) ? ' done' : ''}`, text: displayRef(r.ref) }))));
    append(main, h('details', { open: w === openWeek },
      h('summary', null, h('b', { text: `Week ${w}` }), h('span', { class: 'muted', text: `${shortDate(dateFor(year, w, 1))} to ${shortDate(dateFor(year, w, 5))}` }),
        h('span', { class: 'count', text: `${weekDaysDone(progress, year, w, tracksFor(settings))} of 5` })),
      h('ul', { class: 'plan-days' }, days),
      h('a', { class: 'open-week', href: `#/week/${year}/${w}`, text: `Open week ${w}` })));
  }
  const lastYear = Math.max(day.year, year);
  const years = [];
  for (let y = FIRST_YEAR; y <= lastYear; y++) years.push(y);
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, wordmark()),
      h('h1', { text: 'The M260 Plan' }),
      h('p', { class: 'seq', text: `${READING_DAYS} readings, Monday to Friday, ${planRange(year)}.` }),
      years.length > 1 ? h('nav', { class: 'years', 'aria-label': 'Years' }, years.map(y =>
        h('a', { href: `#/plan/${y}`, 'aria-current': y === year ? 'page' : null, text: String(y) }))) : null),
    main);
}

function renderCatchUp(now, progress, settings, syncState) {
  const ids = catchUpIds(progress, now, tracksFor(settings));
  const partners = mutualPartners(syncState);
  const main = h('main');
  if (!ids.length) {
    append(main, h('p', { class: 'empty', text: "You're all caught up." }), h('p', { class: 'catch' }, h('a', { href: '#/', text: 'Back to today' })));
  } else {
    // Newest week first; within a week, Monday to Friday.
    const groups = newestWeekFirst(itemsForIds(ids));
    let lastWeek = null;
    groups.forEach(g => {
      const weekKey = `${g.year}-${g.week}`;
      if (weekKey !== lastWeek) append(main, h('h2', { text: `Week ${g.week}` }));
      lastWeek = weekKey;
      append(main, h('h3', { class: 'day-head', text: longDate(dateFor(g.year, g.week, g.weekday)) }), readingList(g.items, progress, partners, settings));
    });
  }
  return h('div', { class: 'screen' },
    h('header', null, topBar(syncState), h('h1', { text: 'Catch up' }),
      ids.length ? h('p', { class: 'seq', text: `${plural(catchUpDays(progress, now, tracksFor(settings)), 'reading')} from earlier days` }) : null),
    main);
}

function field(label, name, extra) {
  return h('label', { class: 'field' }, h('span', { text: label }), h('input', Object.assign({ name, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }, extra)));
}


/* Buttons that wait on the server (sign in, partners, sign out) say what
   they're doing and show three small squares filling in turn until the
   server answers. The keys of the calls still running are kept here, so a
   button redrawn mid-wait keeps showing it. */
const waiting = new Set();

function waitMark() {
  return h('span', { class: 'wait', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
}

function showWaiting(button, on) {
  if (on === button.classList.contains('busy')) return;
  const words = button.querySelector('.btn-label') || button; // a button with a logo keeps it
  if (on) {
    button.dataset.label = words.textContent;
    words.textContent = button.dataset.waitLabel;
    words.append(waitMark());
    button.setAttribute('aria-busy', 'true');
  } else {
    words.textContent = button.dataset.label;
    button.removeAttribute('aria-busy');
  }
  button.classList.toggle('busy', on);
  button.disabled = on;
}

function waitButtonState(button) {
  if (waiting.has(button.dataset.wait)) showWaiting(button, true);
  return button;
}

function waitButton(props, wait, waitLabel, ...kids) {
  return waitButtonState(h('button', Object.assign({}, props, { dataset: Object.assign({ wait, waitLabel }, props.dataset) }), ...kids));
}

async function whileWaiting(button, work) {
  const key = button.dataset.wait;
  waiting.add(key);
  showWaiting(button, true);
  try {
    return await work();
  } finally {
    waiting.delete(key);
    document.querySelectorAll('[data-wait]').forEach(b => { if (b.dataset.wait === key) showWaiting(b, false); });
    if (button.dataset.wait === key) showWaiting(button, false);
  }
}

function requestsDetail(n) {
  if (!n) return 'No requests right now';
  return n === 1 ? '1 person added you' : `${n} people added you`;
}

function partnerRow(p, i, count, ordering) {
  if (ordering) {
    const move = (dir, label, off) => h('button', { type: 'button', class: 'icon-btn', dataset: { move: dir, name: p.username },
      'aria-label': `Move ${p.username} ${label}`, disabled: off }, icon(dir));
    return h('li', { class: 'ordering' }, h('span', { class: 'name', text: p.username }),
      h('span', { class: 'move' }, move('up', 'up', i === 0), move('down', 'down', i === count - 1)));
  }
  return h('li', null,
    h('span', { class: 'name', text: p.username }),
    h('span', { class: 'muted', text: p.status === 'mutual' ? 'Reading together' : 'Waiting for them to add you' }),
    waitButton({ type: 'button', class: 'text-btn', dataset: { remove: p.username }, text: 'Remove' }, `remove:${p.username}`, 'Removing'));
}

function usernameForm(current) {
  return h('form', { class: 'username' },
    field('Username', 'username', { required: true, autocomplete: 'username', value: current || null }),
    h('p', { class: 'muted hint', text: '3–20 letters, numbers or _.' }),
    h('div', { class: 'actions' }, waitButton({ class: 'btn primary', type: 'submit', text: current ? 'Save username' : 'Save' }, 'username', 'Saving')),
    h('p', { class: 'error', role: 'alert' }));
}

function signOutSection() {
  return h('section', null,
    hasPending() ? h('p', { class: 'muted', text: "Some checkmarks haven't synced yet. Signing out now removes them from this phone." }) : null,
    waitButton({ type: 'button', class: 'btn signout', text: 'Sign out' }, 'signout', 'Signing out'));
}

function accountSection(account, syncState, ordering = false) {
  if (account && !account.username) {
    return [
      h('section', null, h('h2', { text: 'Pick a username' }),
        h('p', { text: 'This is the name reading partners use to find you, and the name they see. Your email stays private.' }),
        usernameForm(null)),
      h('p', { class: 'muted signed-in-as', text: `Signed in with ${account.email}.` }),
      signOutSection(),
    ];
  }
  if (account) {
    const list = syncState.partners || [];
    const partners = list.map((p, i) => partnerRow(p, i, list.length, ordering));
    const orderControl = list.length < 2 ? null : ordering
      ? h('div', { class: 'order-actions' }, h('button', { type: 'button', class: 'btn primary reorder-done', text: 'Done' }))
      : h('div', { class: 'order-actions' }, h('button', { type: 'button', class: 'text-btn reorder-start', text: 'Change order' }));
    return [
      h('section', null, h('h2', { text: 'Your account' }),
        h('p', null, 'Signed in as ', h('b', { text: account.username })),
        account.email ? h('p', { class: 'muted signed-in-as', text: account.email }) : null,
        h('details', { class: 'rename' }, h('summary', { text: 'Change username' }), usernameForm(account.username))),
      h('section', null, h('h2', { text: 'Reading partners' }),
        h('p', { class: 'muted', text: ordering ? 'Partners show in this order across the app, on this phone.' : "You see each other's checkmarks once you've both added each other." }),
        syncState.loading && !ordering ? h('p', { class: 'loading', role: 'status' },
          partners.length ? 'Checking for updates' : 'Loading reading partners', waitMark()) : null,
        partners.length ? h('ul', { class: 'people' }, partners) : null,
        orderControl,
        ordering ? null : h('nav', { class: 'requests-menu', 'aria-label': 'Partner requests' },
          extrasRow('#/requests', 'Partner requests', requestsDetail((syncState.requests || []).length))),
        ordering ? null : h('form', { class: 'add-partner' }, field('Add a partner', 'partner', { placeholder: 'Their username', required: true }),
          waitButton({ class: 'btn', type: 'submit', text: 'Add' }, 'addPartner', 'Adding'), h('p', { class: 'error', role: 'alert' }))),
      signOutSection(),
    ];
  }
  return [
    syncState.status === 'signed-out-expired'
      ? h('p', { class: 'notice', text: 'You were signed out. Sign in again to keep syncing; your checkmarks on this phone are safe.' }) : null,
    hadOldAccount()
      ? h('p', { class: 'notice moved-note', text: "Accounts have moved to a faster home. Make a new account below with Google or an email to keep syncing. Your checkmarks on this phone come with you." }) : null,
    // Google first: the one solid button, and it both signs in and makes accounts.
    // Email waits behind "Use email instead", then signs in or makes an account from one form.
    h('section', null, h('h2', { text: 'Optional account' }),
      h('p', { class: 'muted', text: "An account backs up your checkmarks and lets reading partners see them. You don't need one to use the plan." }),
      waitButton({ type: 'button', class: 'btn primary google-signin' }, 'google', 'Opening Google',
        googleMark(), h('span', { class: 'btn-label', text: 'Continue with Google' }), h('span')), // the empty span keeps the words centred
      h('p', { class: 'muted g-note', text: "Signs you in, or makes your account if you're new." }),
      h('p', { class: 'error google-error', role: 'alert' }),
      h('button', { type: 'button', class: 'btn use-email', 'aria-expanded': String(emailOpen), 'aria-controls': 'email-signin',
        text: emailOpen ? 'Hide email' : 'Use email instead' }),
      emailOpen ? h('form', { class: 'email-signin', id: 'email-signin', 'aria-label': 'Sign in or create an account with email' },
        field('Email', 'email', { type: 'email', inputmode: 'email', autocomplete: 'email', required: true }),
        field('Password', 'password', { type: 'password', autocomplete: 'current-password', minlength: '6', required: true }),
        h('p', { class: 'muted signup-note', text: "New here? Use a password of 6 or more characters, then tap Create account. You'll pick a username next. Your email is never shown to anyone." }),
        h('div', { class: 'two-btns' },
          waitButton({ class: 'btn', type: 'submit', value: 'signin', text: 'Sign in' }, 'signin', 'Signing in'),
          waitButton({ class: 'btn', type: 'submit', value: 'signup', text: 'Create account' }, 'signup', 'Creating account')),
        h('p', { class: 'forgot-line' }, waitButton({ type: 'button', class: 'text-btn forgot', text: 'Forgot your password?' }, 'forgot', 'Sending')),
        h('p', { class: 'error', role: 'alert' }),
        h('p', { class: 'muted reset-note', role: 'status' })) : null),
  ];
}

// Marks every unread reading before today (this plan year) as read; returns how many.
function catchMeUp(now, tracks = null) {
  const ids = catchUpIds(getProgress(), now, tracks);
  if (ids.length) {
    setManyDone(ids, true);
    noteLocalChange();
  }
  return ids.length;
}

function catchMeUpSection(behind, confirming) {
  let body;
  if (!behind) {
    body = h('p', { class: 'muted', text: "You're all caught up." });
  } else if (confirming) {
    body = [
      h('p', { class: 'notice', text: `This marks all ${plural(behind, 'reading')} before today as read. You can untick any of them later.` }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary catch-me-up-yes', text: 'Yes, mark them read' }),
        h('button', { type: 'button', class: 'text-btn catch-me-up-no', text: 'Cancel' })),
    ];
  } else {
    body = h('button', { type: 'button', class: 'btn catch-me-up', text: `Mark ${plural(behind, 'reading')} as read` });
  }
  return h('section', { class: 'catch-me-up-section' }, h('h2', { text: 'Catch me up' }),
    h('p', { class: 'muted', text: "Starting partway through the year? Mark every reading before today as read. Today's readings stay unticked." }),
    body);
}

function renderAccount(settings, account, syncState, behind = 0, confirming = false, ordering = false) {
  const standalone = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  return h('div', { class: 'screen' },
    h('header', null, topBar(syncState), h('h1', { text: 'Account and settings' })),
    h('main', { class: 'account' },
      syncEnabled() ? accountSection(account, syncState, ordering) : null,
      h('section', null, h('h2', { text: 'Settings' }),
        h('label', { class: 'check-field' }, h('input', { type: 'checkbox', name: 'hideBehind', checked: settings.hideBehind }),
          h('span', { text: 'Hide how far behind I am' })),
        h('label', { class: 'check-field' }, h('input', { type: 'checkbox', name: 'ntOnly', checked: settings.ntOnly }),
          h('span', { text: 'New Testament only' })),
        h('label', { class: 'check-field' }, h('input', { type: 'checkbox', name: 'showLinks', checked: settings.showLinks }),
          h('span', { text: 'Show links to read online' })),
        // Where those links go: Logos or Biblia (ref.ly), or else the YouVersion Bible App. Only with links on.
        settings.showLinks ? h('label', { class: 'check-field sub' }, h('input', { type: 'checkbox', name: 'bibleApp', checked: settings.bibleApp }),
          h('span', { text: 'Open them in the YouVersion Bible App' })) : null,
        h('label', { class: 'check-field' }, h('input', { type: 'checkbox', name: 'bookIntros', checked: settings.bookIntros }),
          h('span', { text: 'Turn on book introductions (experimental)' }))),
      catchMeUpSection(behind, confirming),
      standalone ? null : h('p', { class: 'muted tip', text: 'Tip: add this app to your home screen. Your checkmarks are kept safest there.' })));
}

/* ---------- Extras ---------- */

// The app's own address to share: no ?date= preview, no #/screen.
function appShareUrl(loc) {
  return loc.origin + loc.pathname.replace(/index\.html$/, '');
}

async function shareApp(button, nav = navigator, loc = location) {
  const url = appShareUrl(loc);
  const note = button.closest('section').querySelector('.share-note');
  try {
    if (nav.share) {
      await nav.share({ title: APP_NAME, text: 'A daily Bible reading plan I use. Have a look:', url });
      return;
    }
    await nav.clipboard.writeText(url);
    note.textContent = 'Link copied. Paste it into a message to a friend.';
  } catch (err) {
    if (err && err.name === 'AbortError') return; // they closed the share sheet
    note.textContent = `Copy this link: ${url}`;
  }
}

function backLink(href = '#/extras', label = 'Extras') {
  return h('a', { class: 'back', href }, icon('prev'), label);
}

/* ---------- Partner requests (from the Account page) ----------
   People who added you but you haven't added back. Dismissing one hides
   it on this phone only; they aren't told, and still see "Waiting for
   them to add you". */
function renderRequests(account, syncState) {
  const requests = syncState.requests || [];
  const dismissed = syncState.dismissed || [];
  const main = h('main', { class: 'requests' });
  if (!account) {
    append(main, h('p', { class: 'muted intro', text: 'Sign in on the Account tab to see who has added you as a reading partner.' }));
  } else {
    append(main,
      h('p', { class: 'muted intro', text: 'These people added you as a reading partner. Add them back to see each other’s checkmarks.' }),
      syncState.loading ? h('p', { class: 'loading', role: 'status' }, 'Checking for requests', waitMark()) : null,
      requests.length ? h('ul', { class: 'people' }, requests.map(name => h('li', null,
        h('span', { class: 'name', text: name }), h('span', { class: 'muted', text: 'added you' }),
        h('span', { class: 'request-actions' },
          h('button', { type: 'button', class: 'text-btn', dataset: { dismiss: name }, text: 'Dismiss' }),
          waitButton({ type: 'button', class: 'btn', dataset: { addback: name }, text: 'Add back' }, `addback:${name}`, 'Adding')))))
        : syncState.loading ? null : h('p', { class: 'empty', text: 'No one is waiting on you right now.' }),
      dismissed.length ? h('p', { class: 'muted dismissed-note' }, `You dismissed ${plural(dismissed.length, 'request')}. `,
        h('button', { type: 'button', class: 'text-btn undismiss', text: dismissed.length === 1 ? 'Show it again' : 'Show them again' })) : null);
  }
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink('#/account', 'Account')), h('h1', { text: 'Partner requests' })),
    main);
}

function extrasRow(href, title, detail) {
  return h('a', { class: 'extras-row', href },
    h('span', null, h('span', { class: 'row-title', text: title }), h('span', { class: 'row-detail', text: detail })),
    icon('next'));
}

function renderExtras(now) {
  const year = currentYear(now);
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, wordmark()), h('h1', { text: 'Extras' })),
    h('main', { class: 'extras' },
      h('nav', { class: 'extras-menu', 'aria-label': 'Extras' },
        extrasRow('#/about', 'About this reading plan', 'Where the readings come from and how the year works.'),
        extrasRow(`#/print/${year}`, 'Printable plan', 'The whole year on paper, with a box for every reading.'),
        extrasRow('#/hear', 'HEAR Method for Bible Study', 'A simple way to journal through a reading: Highlight, Explain, Apply, Respond.'),
        extrasRow('#/maps', 'MAPS Method for Bible Study', 'Meditate, Apply, Pray, Share: a guide for your time alone with God.'),
        extrasRow('#/gospel', 'The Gospel', 'The good news of Jesus in four parts: God, Man, Jesus and our response.'),
        extrasRow('#/books', 'Book introductions', 'Background on all 66 books of the Bible: who wrote each one, when, and why.')),
      h('section', null, h('h2', { text: 'Share this app with a friend' }),
        h('p', { text: "Send a friend the link. Accounts are optional, and you can add each other as reading partners to see each other's progress." }),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary share-app', text: 'Share the app' })),
        h('p', { class: 'muted share-note', role: 'status' }))));
}

function renderAbout() {
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink()), h('h1', { text: 'About this reading plan' })),
    h('main', { class: 'extras about' },
      h('section', null, h('h2', { text: 'The M260 Reading Plan' }),
        h('p', { text: 'I love the Bible, but I also have crippling ADHD. I’ve always struggled to find a reading plan that works for me. So I made one!' }),
        h('p', { text: 'The M260 combines my favorite parts of two plans. It has the organized structure of the M’Cheyne plan, reading from different parts of the Bible each day, and the steady pace and outline of the F260 plan from Replicate Ministries. I believe the result is the perfect Bible reading plan.' }),
        h('p', { text: 'Each weekday has three short readings: one from the New Testament, one from the Old Testament, and a Psalm or Proverbs. That’s 260 days a year, Monday to Friday. Weekends are left open for catching up or resting, and the plan starts again on the first Monday of January each year.' })),
      h('section', null, h('h2', { text: 'Old Testament' }),
        h('p', { text: 'Following the F260 outline, the Old Testament readings take about one chapter a day and walk through the story of the Old Testament in the order it happened, from Genesis to Malachi.' }),
        h('p', { text: 'To keep that one-chapter-a-day pace, the Replicate Ministries team carefully left some chapters and books out, so the plan hits the meatiest chapters and helps you take in the big story of the Old Testament every year.' })),
      h('section', null, h('h2', { text: 'New Testament' }),
        h('p', { text: 'The New Testament readings go through every chapter of the New Testament, one a day, in roughly the order things happened and were written. Acts is woven in with the letters Paul and the other apostles wrote along the way.' }),
        h('p', { text: 'The one exception is the Gospels. Instead of reading all four back to back at the start, you read one Gospel each quarter: Luke in January, Mark in May, John in September and Matthew to finish the year.' })),
      h('section', null, h('h2', { text: 'Psalms and Proverbs' }),
        h('p', { text: 'The third reading each day comes from the Bible’s wisdom books:' }),
        h('ul', { class: 'about-list' },
          h('li', null, h('b', { text: 'Monday, Wednesday and Friday: ' }), 'a Psalm. You read all 150 Psalms in order over the year. Psalm 119, the longest, is split into seven parts.'),
          h('li', null, h('b', { text: 'Tuesday and Thursday: ' }), 'a short passage from Proverbs, about nine verses. You read the whole book over the year, a little at a time.')))));
}

/* ---------- Bible study methods (Extras): HEAR and MAPS ----------
   Two ways to journal through a reading, each written in our own words
   after its source, which is credited and linked at the bottom of the
   page. Both pages share one layout: a short note on how to begin, four
   steps under big boxed letters with questions to ask (a question can
   have a bold lead, like "Head:"), a sample entry set as a notebook page,
   and the source. */

const HEAR_METHOD = {
  title: 'HEAR Method for Bible Study',
  intro: [
    'HEAR is a simple way to journal through a passage, so a reading becomes more than a box to tick. Grab a notebook, write H, E, A and R down the side of a page, and work through them in order.',
    'With three readings a day, pick the one that stood out most and HEAR that one.',
  ],
  before: ['Pray first', 'Ask God to help you understand what you read. Psalm 119:18 is a good prayer to borrow:',
    'Psalm 119:18', '“Open my eyes, that I may behold wondrous things out of your law.”'],
  steps: [
    ['H', 'Highlight', 'Read the passage slowly. When a verse stands out to you, copy it down. Note the book, chapter and verse, and give the passage a short title of your own so you can find it again.',
      ['Which verse caught my attention?', 'What title sums up this passage?']],
    ['E', 'Explain', 'Before asking what it means for you, work out what it meant for the people who first heard it. Then sum it up in a sentence or two.',
      ['Who was this written to, and why?', 'How does it fit with the verses around it?', 'What is God showing about Himself here?']],
    ['A', 'Apply', 'This is the heart of it. Ask what this truth looks like in your life right now, and write a few sentences.',
      ['What would change if I took this seriously?', 'Where does this meet my week?', 'What is God saying to me through it?']],
    ['R', 'Respond', 'Answer God. Write a short prayer, or one thing you will do differently because of what you read.',
      ['What do I want to say to God about this?', 'What is one step I can take this week?']],
  ],
  example: [
    ['H', 'Psalm 1:3, “Planted by the stream”', '“He is like a tree planted by streams of water that yields its fruit in its season, and its leaf does not wither.”'],
    ['E', null, 'Psalm 1 opens the Psalms with two ways to live. The person who keeps coming back to God’s word is like a tree with its roots in a stream: steady, alive and fruitful, even in a dry season.'],
    ['A', null, 'When I’m worn out, I reach for my phone to refill. This says lasting strength comes from staying rooted in God’s word, day after day.'],
    ['R', null, 'Lord, plant me by your stream. Help me open your word before anything else tomorrow morning.'],
  ],
  source: ['https://replicate.org/resources/hear-journal', 'H.E.A.R. Journal', ' by Replicate Ministries, the team behind the F260 reading plan.'],
};

const MAPS_METHOD = {
  title: 'MAPS Method for Bible Study',
  intro: [
    'MAPS is a guide for your time alone with God: Meditate, Apply, Pray and Share. It moves from understanding a passage, to letting it change you, to talking with God about it, to passing it on.',
    'You can walk through MAPS with one of the day’s readings or with all three together. You don’t have to answer every question; they’re there to help you think.',
  ],
  before: ['Before you start', 'Find a quiet place, and bring your Bible and something to write with. Start by praising God and telling Him you want to know Him more, then ask Him to teach you as you read. Keep it from becoming a routine: the point is time with Him.',
    'Psalm 63:1', '“O God, you are my God; earnestly I seek you; my soul thirsts for you; my flesh faints for you, as in a dry and weary land where there is no water.”'],
  steps: [
    ['M', 'Meditate & Memorize', 'To meditate is to reflect. Read slowly, then think about what the passage says and means, and write down a few thoughts. If a verse stands out, start memorizing it, and go back over the ones you’ve already learned.',
      ['What is happening here: who, what, where, when and why?', 'Which words or ideas seem most important?', 'What does it show about God, about us, and about following Jesus?', 'What is the main point? Is there anything to look into further?']],
    ['A', 'Apply', 'Let the passage change you in three ways, then make a plan to follow through.',
      [['Head:', 'How should I think differently about God, others, myself or the world?'], ['Heart:', 'How does this change what I want?'], ['Hands:', 'What does this call me to do, or stop doing?']]],
    ['P', 'Pray', 'Pray through what you read and how you want to apply it, asking God to change your mind, heart and life. Then let your prayer widen out:',
      [['Praise:', 'What does this show about God’s character? Praise Him for it.'], ['Repent:', 'Where does it show your sin or unbelief? Confess it.'], ['Ask:', 'Pray one thing for yourself and one for someone else.'], ['Yield:', 'Tell God how you want to live this out.']]],
    ['S', 'Share', 'Finish by choosing at least one person to tell what God showed you. Pray through your day, and ask Him for a chance, and the courage, to share the gospel.',
      ['Who could I tell about this today?', 'Where might God give me a chance to share the gospel?']],
  ],
  example: [
    ['M', 'Luke 5:1–11', 'Simon has fished all night and caught nothing, but he lets down the nets again because Jesus says so. The huge catch shows who Jesus is, and Simon falls at His feet. To memorize, Luke 5:5: “Master, we toiled all night and took nothing! But at your word I will let down the nets.”'],
    ['A', null, 'Head: Jesus is Lord over my ordinary work, too. Heart: I want to trust His word more than my own experience. Hands: do the thing I’ve been putting off because I doubted it would matter.'],
    ['P', null, 'Lord, you see where I’ve worked hard and come up empty. Help me trust your word and obey, even when it doesn’t make sense to me.'],
    ['S', null, 'Tell my small group about this passage on Thursday and ask them to pray for me.'],
  ],
  source: ['https://mcleanbible.org/wp-content/uploads/2020/05/MAPS-GUIDE.pdf', 'Guide to Personal Worship Using “MAPS”', ' by McLean Bible Church.'],
};

function renderMethod(m) {
  const [beforeTitle, beforeText, verseRef, verseText] = m.before;
  const [href, sourceTitle, sourceRest] = m.source;
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink()), h('h1', { text: m.title })),
    h('main', { class: 'extras about method' },
      m.intro.map(text => h('p', { text })),
      h('section', { class: 'before' }, h('h2', { text: beforeTitle }), h('p', { text: beforeText }),
        h('blockquote', { class: 'verse' }, h('p', { text: verseText }), h('cite', { text: verseRef }))),
      m.steps.map(([letter, word, what, prompts]) => h('section', { class: 'step' },
        h('span', { class: 'step-letter', 'aria-hidden': 'true', text: letter }),
        h('div', null, h('h2', { text: word }), h('p', { text: what }),
          h('ul', { class: 'prompts' }, prompts.map(q => (Array.isArray(q) ? h('li', null, h('b', { text: q[0] }), ` ${q[1]}`) : h('li', { text: q }))))))),
      h('section', null, h('h2', { text: 'An example' }),
        h('div', { class: 'journal' }, m.example.map(([letter, title, text]) => h('div', { class: 'journal-line' },
          h('span', { class: 'journal-letter', text: letter }),
          h('p', null, title ? h('b', { text: title }) : null, title ? h('br') : null, text))))),
      h('footer', { class: 'source' },
        h('span', { class: 'source-label', text: 'Source' }),
        h('p', null, 'Adapted from the ', h('a', { href, target: '_blank', rel: 'noopener', text: sourceTitle }), sourceRest))));
}

const renderHear = () => renderMethod(HEAR_METHOD);
const renderMaps = () => renderMethod(MAPS_METHOD);

/* ---------- The Gospel (Extras) ----------
   Content and drawing are in gospel.js. The drawing pins to the top of
   the screen while God, Man, Jesus and Response scroll up under it, and
   each part draws its piece of the bridge as it's read. */

function renderGospel() {
  const art = document.createElementNS(SVG_NS, 'svg');
  art.setAttribute('class', 'bridge-art');
  art.setAttribute('viewBox', '0 0 360 232');
  art.setAttribute('role', 'img');
  art.setAttribute('aria-label', BRIDGE_SUMMARY);
  art.innerHTML = BRIDGE_ART; // fixed markup from gospel.js, never user text
  const parts = GOSPEL_PARTS.map((part, i) => h('section', { class: 'bridge-part' },
    h('h2', null, h('span', { class: 'part-n', text: `${i + 1} of ${GOSPEL_PARTS.length}` }), h('span', { class: 'part-name', text: part.name })),
    part.paragraphs.map(text => h('p', { text })),
    part.list ? h('ul', { class: 'about-list' }, part.list.map(([lead, rest]) => h('li', null, h('b', { text: lead }), ` ${rest}`))) : null,
    h('blockquote', { class: 'verse' }, h('p', { text: part.verse[1] }), h('cite', { text: part.verse[0] }))));
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink()), h('h1', { text: 'What is the Gospel?' })),
    h('main', { class: 'extras about gospel' },
      GOSPEL_INTRO.map(text => h('p', { text })),
      h('div', { class: 'bridge' },
        h('div', { class: 'bridge-stage' }, art,
          h('ol', { class: 'bridge-steps', 'aria-hidden': 'true' }, GOSPEL_PARTS.map(part => h('li', { text: part.name })))),
        parts)));
}

const clamp01 = v => Math.min(1, Math.max(0, v));
const BRIDGE_WALK = 218; // how far the person walks, left cliff to right

/* How much of the bridge is drawn, 0 to 4: each part counts from 0 to 1,
   starting once its top has slid 10px under the drawing (so nothing is
   drawn until the drawing is pinned and you start reading) and done 60%
   of the way through. The last part has only the rest of the page: it
   also draws over whatever scrolling is left once the part before it is
   done, so it never rushes and always finishes at the end of the page. */
function bridgeProgress(stageBottom, remaining, parts) {
  const line = stageBottom - 10;
  const left = Math.max(0, remaining);
  return parts.reduce((s, part, i) => {
    const passed = line - part.top; // how far the part has slid up under the drawing
    const span = part.height * 0.6;
    if (i < parts.length - 1) return s + clamp01(passed / span);
    const total = passed + left; // how far it can ever slide
    const own = total <= 0 ? (left <= 1 ? 1 : 0) : clamp01(passed / Math.min(span, total));
    const before = parts[i - 1];
    const since = before ? (line - before.top) - before.height * 0.6 : 0; // scrolled since that part was done
    return s + Math.max(own, since > 0 ? since / (since + left) : 0);
  }, 0);
}

// Draw every line and label whose data-at window the reading has reached.
function bridgeApply(fx, s) {
  fx.querySelectorAll('[data-at]').forEach(el => {
    const [a, b] = el.dataset.at.split(',').map(Number);
    const p = clamp01((s - a) / (b - a));
    if (el.tagName.toLowerCase() === 'path') el.style.strokeDashoffset = (1 - p).toFixed(3);
    else el.style.setProperty('--p', p.toFixed(3));
    // Nothing shows before its turn: a line's round pen tip or a letter's flourish would peek out.
    el.style.opacity = p > 0 ? '1' : '0';
  });
  // Response: the person walks across the cross, stepping up onto it.
  const who = fx.querySelector('[data-who]');
  if (who) {
    const dx = BRIDGE_WALK * clamp01((s - 3) / 0.7);
    const x = 55 + dx;
    const up = x < 98 ? 0 : x < 110 ? (x - 98) / 12 : x < 250 ? 1 : x < 262 ? (262 - x) / 12 : 0;
    who.setAttribute('transform', `translate(${dx.toFixed(1)},${(-up * Number(who.dataset.lift || 0) || 0).toFixed(1)})`);
  }
  const now = Math.min(3, Math.floor(s));
  fx.querySelectorAll('.bridge-steps li').forEach((li, i) => {
    li.classList.toggle('now', s > 0.05 && i === now && s < 3.95);
    li.classList.toggle('done', i < now || s >= 3.95);
  });
}

// Reads where the parts are on screen and draws to match. With Reduce Motion it's simply complete.
function updateBridge(root) {
  const fx = root.querySelector('.bridge');
  if (!fx) return;
  const still = !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  fx.classList.toggle('drawing', !still);
  if (still) { bridgeApply(fx, 4); return; }
  const remaining = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
  const parts = [...fx.querySelectorAll('.bridge-part')].map(el => { const r = el.getBoundingClientRect(); return { top: r.top, height: r.height }; });
  bridgeApply(fx, bridgeProgress(fx.querySelector('.bridge-stage').getBoundingClientRect().bottom, remaining, parts));
}

function renderPrint(year, now, settings = {}) {
  const thisYear = currentYear(now);
  const years = [thisYear, thisYear + 1];
  if (!years.includes(year)) years.push(year);
  const weeks = [];
  for (let w = 1; w <= WEEKS; w++) {
    weeks.push(h('section', { class: 'print-week' },
      h('h2', null, `Week ${w} `, h('span', { class: 'muted', text: `${shortDate(dateFor(year, w, 1))} to ${shortDate(dateFor(year, w, 5))}` })),
      h('ol', { class: 'print-days' }, [1, 2, 3, 4, 5].map(d => h('li', { class: 'print-day' },
        h('span', { class: 'print-dow', text: dayName(dateFor(year, w, d)) }),
        visible(readingsFor(year, w, d), settings).map(r => h('span', { class: 'print-ref' }, h('i', { class: 'box' }), displayRef(r.ref))))))));
  }
  return h('div', { class: 'screen print-screen' },
    h('header', null,
      h('div', { class: 'bar print-actions' }, backLink(),
        h('button', { type: 'button', class: 'btn primary print-now', text: 'Print' })),
      h('nav', { class: 'years print-actions', 'aria-label': 'Which year' }, years.map(y =>
        h('a', { href: `#/print/${y}`, 'aria-current': y === year ? 'page' : null, text: String(y) }))),
      h('h1', { text: `M260 ${year} Bible Reading Plan` }),
      h('p', { class: 'seq', text: `${READING_DAYS} readings, Monday to Friday, ${planRange(year)}. ${settings.ntOnly ? 'One New Testament chapter each day.' : 'New Testament, Old Testament, and a Psalm or Proverbs each day.'}` })),
    h('main', { class: 'print-weeks' }, weeks));
}

/* ---------- Book introductions (Extras, and the info buttons) ----------
   From the Tyndale Open Study Notes (CC BY-SA 4.0), one file per book in
   intros/, fetched the first time a book is opened (the service worker
   keeps it after that). Each page: four quick facts, the overview, then
   the full introduction, and the credit the license asks for. */

const TYNDALE_CREDIT = ['Adapted from Tyndale Open Study Notes. The original work by Tyndale House Publishers is available for free at ',
  ['https://tyndaleopenresources.com', 'tyndaleopenresources.com'], '. Licensed under ',
  ['https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'],
  '. Changes: reformatted for this app, with Bible references shown as plain text instead of links.'];

function tyndaleCredit() {
  return h('footer', { class: 'source' },
    h('span', { class: 'source-label', text: 'Source' }),
    h('p', null, TYNDALE_CREDIT.map(part => (typeof part === 'string' ? part
      : h('a', { href: part[0], target: '_blank', rel: 'noopener', text: part[1] })))));
}

// A book page's text: plain strings, and ["b" | "i" | "sc" | "sup", text] for styled words.
const introText = runs => runs.map(r => (typeof r === 'string' ? r
  : r[0] === 'sc' ? h('span', { class: 'sc', text: r[1] }) : h(r[0], { text: r[1] })));

function introBlock(block) {
  if (block.p) return h('p', null, introText(block.p));
  if (block.list) return h('ul', { class: 'about-list' }, block.list.map(item => h('li', null, introText(item))));
  if (block.poem) return h('blockquote', { class: 'poem' }, block.poem.map(([line, indent]) => h('p', { class: indent ? 'indent' : null }, introText(line))));
  if (block.quote) return h('blockquote', { class: 'verse' }, h('p', null, introText(block.quote)));
  return null;
}

// Where a book page's back link goes: back to the reading it was opened from, else the list.
function bookBackLink(hash) {
  const route = parseRoute(hash || '');
  const labels = { today: 'Today', week: 'Week', catchup: 'Catch up' };
  return hash && labels[route.name] ? [hash, labels[route.name]] : ['#/books', 'Book introductions'];
}

function loadIntro(slug, fetchJSON = url => fetch(url).then(res => { if (!res.ok) throw new Error(res.status); return res.json(); })) {
  if (introCache.has(slug) && introCache.get(slug) !== 'error') return;
  introCache.set(slug, 'loading');
  fetchJSON(`intros/${slug}.json`)
    .then(data => introCache.set(slug, data), () => introCache.set(slug, 'error'))
    .then(() => { const r = parseRoute(location.hash); if (r.name === 'book' && r.book === slug) render(); });
}

function renderBook(slug, intro, back = bookBackLink(null), open = deeperOpen === slug) {
  const name = bookForSlug(slug);
  const main = h('main', { class: 'extras about book' });
  if (intro && typeof intro === 'object') {
    // Two parts. The opening (the quick facts and the overview, in a card) is all you need
    // before reading; a way back sits right under it. "Go deeper" is the rest of the
    // introduction, folded shut until someone taps it open.
    const backButton = cls => h('div', { class: `actions ${cls}` },
      h('a', { class: 'btn', href: back[0], text: `Back to ${back[1] === 'Today' ? 'today' : back[1].toLowerCase()}` }));
    append(main,
      h('section', { class: 'essentials' },
        h('dl', { class: 'facts' }, intro.facts.map(([label, text]) => h('div', null, h('dt', { text: label }), h('dd', null, introText(text))))),
        h('p', { class: 'overview' }, introText(intro.overview))),
      backButton('stop-here'),
      h('section', { class: `deeper${open ? ' open' : ''}` },
        h('h2', null, h('button', { type: 'button', class: 'go-deeper', 'aria-expanded': String(open), 'aria-controls': 'deeper-text', dataset: { book: slug } },
          h('span', { class: 'deeper-title', text: 'Go deeper' }),
          h('span', { class: 'deeper-note', text: 'Extra background info, for anyone looking for all the details and context.' }),
          icon(open ? 'up' : 'down'))),
        open ? h('div', { id: 'deeper-text' }, intro.sections.map(s => h('section', null, s.h ? h('h3', { text: s.h }) : null, s.blocks.map(introBlock)))) : null),
      open ? backButton('book-done') : null,
      tyndaleCredit());
  } else if (intro === 'error') {
    append(main, h('p', { class: 'muted intro', text: 'This introduction didn’t load. Check your connection, then try again.' }),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn retry-intro', dataset: { book: slug }, text: 'Try again' })));
  } else {
    append(main, h('p', { class: 'loading', role: 'status' }, 'Loading the introduction', waitMark()));
  }
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink(back[0], back[1])),
      h('h1', { text: intro && typeof intro === 'object' ? intro.title : name }),
      h('p', { class: 'seq', text: intro && typeof intro === 'object' && intro.title !== name ? `About ${name}` : 'About the book' })),
    main);
}

function renderBooks(settings = {}) {
  const list = books => h('ul', { class: 'book-list' }, books.map(b => h('li', null, h('a', { href: `#/books/${bookSlug(b)}`, text: b }))));
  return h('div', { class: 'screen' },
    h('header', null, h('div', { class: 'bar' }, backLink()), h('h1', { text: 'Book introductions' })),
    h('main', { class: 'extras about books' },
      h('p', { text: 'Background on each book of the Bible: who wrote it, when, and what it’s about. Read one before you start a book, or any time you want the bigger picture.' }),
      settings.bookIntros ? null : h('p', { class: 'muted' }, 'Tip: turn on book introductions in ', h('a', { href: '#/account', text: 'Account' }),
        ' to get an info button beside each day’s New and Old Testament readings.'),
      h('h2', { text: 'Old Testament' }), list(BOOKS.slice(0, OT_BOOK_COUNT)),
      h('h2', { text: 'New Testament' }), list(BOOKS.slice(OT_BOOK_COUNT)),
      tyndaleCredit()));
}

function tabBar(route, now) {
  const tabs = [['extras', '#/extras', 'Extras'], ['week', `#/week/${currentYear(now)}/${currentWeek(now)}`, 'Week'],
    ['today', '#/', 'Today'], ['plan', '#/plan', 'Plan'], ['account', '#/account', 'Account']];
  // A book's introduction belongs to where it was opened from: Today's info button keeps Today lit.
  const bookFrom = { today: 'today', catchup: 'today', week: 'week' }[parseRoute(bookBackLink(bookBack)[0]).name] || 'extras';
  const active = { catchup: 'today', print: 'extras', about: 'extras', gospel: 'extras', hear: 'extras', maps: 'extras', books: 'extras',
    book: bookFrom, requests: 'account' }[route.name] || route.name;
  return h('nav', { class: 'tabs', 'aria-label': 'Sections' }, tabs.map(([name, href, label]) =>
    h('a', { href, class: name === active ? 'on' : null, 'aria-current': name === active ? 'page' : null }, icon(name), label)));
}

/* ---------- Running the app ---------- */

// "?date=2027-03-15" in the address previews that day (handy before January 4).
function appNow(search, real = new Date()) {
  const m = String(search || '').match(/[?&]date=(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return real;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), real.getHours(), real.getMinutes());
}

function previewBanner(now) {
  return h('p', { class: 'preview-note' }, `Previewing ${longDate(now)}. Checkmarks made here are real. `,
    h('a', { href: './', text: 'Back to today' }));
}

// True when someone has started typing in a form (so a re-render would wipe it).
function formHasValues(root) {
  return [...root.querySelectorAll('form input')].some(i => i.type !== 'checkbox' && i.type !== 'hidden' && i.value !== '');
}

/* ---------- Install prompt ---------- */

let deferredInstall = null; // Android/Chrome's saved install event

function installEnv() {
  const standalone = (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  return {
    standalone,
    dismissed: localStorage.getItem('br27.installDismissed') === '1',
    canPrompt: !!deferredInstall,
    ios: /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  };
}

function installPrompt(env) {
  if (env.standalone || env.dismissed || (!env.canPrompt && !env.ios)) return null;
  const dismiss = h('button', { type: 'button', class: 'text-btn install-dismiss', text: 'Not now' });
  if (env.canPrompt) {
    return h('div', { class: 'install-note' },
      h('p', { text: 'Install this app on your phone. It works offline and opens like any other app.' }),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary install', text: 'Install app' }), dismiss));
  }
  return h('div', { class: 'install-note' },
    h('p', null, 'Install this app: in Safari, tap ', h('b', { text: 'Share' }), ', then ', h('b', { text: 'Add to Home Screen' }), '.'),
    h('div', { class: 'actions' }, dismiss));
}

let renderTimer = null;

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const now = appNow(location.search);
  const route = parseRoute(location.hash);
  const progress = getProgress(), state = shapePartners(getSyncState(), getAccount());
  const settings = Object.assign(getSettings(), { android: isAndroid(navigator.userAgent) });
  const screens = {
    today: () => renderToday(now, progress, settings, state),
    week: () => renderWeek(route.year || currentYear(now), route.week, now, progress, settings, state),
    plan: () => renderPlan(route.year || currentYear(now), now, progress, settings),
    catchup: () => renderCatchUp(now, progress, settings, state),
    account: () => renderAccount(settings, getAccount(), state, catchUpDays(progress, now, tracksFor(settings)), confirmingCatchUp, reordering),
    requests: () => renderRequests(getAccount(), state),
    extras: () => renderExtras(now),
    print: () => renderPrint(route.year || currentYear(now), now, settings),
    about: () => renderAbout(),
    gospel: () => renderGospel(),
    hear: () => renderHear(),
    maps: () => renderMaps(),
    books: () => renderBooks(settings),
    book: () => {
      if (!introCache.has(route.book)) loadIntro(route.book); // after an error, "Try again" loads it again
      return renderBook(route.book, introCache.get(route.book), bookBackLink(bookBack));
    },
  };
  const focusedId = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.id : null;
  const previewing = /[?&]date=/.test(location.search);
  const screen = screens[route.name]();
  // The page title names a saved PDF of the printable plan.
  document.title = route.name === 'print' ? `M260 ${route.year || currentYear(now)} Bible Reading Plan` : APP_NAME;
  if (route.name === 'today') {
    const prompt = installPrompt(installEnv());
    if (prompt) screen.querySelector('header').after(prompt);
  }
  app.replaceChildren(...[previewing ? previewBanner(now) : null, screen, tabBar(route, now)].filter(Boolean));
  updateBridge(app);
  celebrateArrivingCard(app, settings);
  if (focusedId) {
    const again = app.querySelector(`.tick[data-id="${focusedId}"]`);
    if (again) again.focus();
  }
}

function renderSoon(ms) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, ms);
}

// The weekend card arriving for a week that hasn't had its celebration (finished on
// another phone, or with Catch me up): it gets one now, bursting from the card's top.
function celebrateArrivingCard(app, settings) {
  const card = app.querySelector('.caught-up.arrive');
  if (!card) return;
  const year = Number(card.dataset.year), week = Number(card.dataset.week);
  if (weekCelebrated(year, week)) return;
  noteWeekCelebrated(year, week);
  setTimeout(() => {
    if (card.isConnected) celebrateWeek(week, { ntOnly: !!settings.ntOnly, from: { kind: 'card', rect: card.getBoundingClientRect() }, still: stillMotion() });
  }, WD_TIME.afterCard); // after the card's own arrival, so the burst doesn't compete with its title
}

function toggleReading(button) {
  const id = button.dataset.id;
  if (button.dataset.slot !== undefined) keptOnToday[button.dataset.slot] = id; // a Today row: stays put
  if (button.dataset.stay !== undefined) stayOnPage.add(id); // a weekend catch-up row: stays put
  const nowDone = !isDone(getProgress(), id);
  setDone(id, nowDone);
  noteLocalChange();
  if (nowDone) {
    const settings = getSettings(), tracks = tracksFor(settings), progress = getProgress();
    const finished = justFinishedYear(id, progress, tracks);
    const week = justFinishedWeek(id, progress, tracks);
    if (finished) setTimeout(() => showYearCelebration(finished, settings), 450); // after the tick's own animation
    // Finishing a week: one little celebration, once (the year's own replaces it).
    if (week && !weekCelebrated(week.year, week.week)) {
      noteWeekCelebrated(week.year, week.week);
      const from = { kind: 'box', rect: button.getBoundingClientRect() }; // measured now, before the row redraws
      if (!finished) setTimeout(() => celebrateWeek(week.week, { ntOnly: settings.ntOnly, from, still: stillMotion() }), WD_TIME.afterTick);
    }
  }
  button.classList.remove('refresh');
  void button.offsetWidth; // restart the e-ink refresh animation
  button.classList.add('refresh');
  button.setAttribute('aria-pressed', String(nowDone));
  renderSoon(320);
}

function showError(form, res) {
  form.querySelector('.error').textContent = ERROR_MESSAGES[res.error] || ERROR_MESSAGES.network;
}

// `submitter`: the button that sent the form (the email form has two: Sign in and Create account;
// pressing Enter sends the first, Sign in).
async function handleSubmit(form, submitter) {
  const data = Object.fromEntries(new FormData(form));
  const button = submitter || form.querySelector('button[type="submit"]');
  const is = name => form.classList.contains(name);
  const others = [...form.querySelectorAll('button[type="submit"]')].filter(b => b !== button);
  others.forEach(b => { b.disabled = true; }); // one at a time
  const res = await whileWaiting(button, () => {
    if (is('email-signin')) return button.value === 'signup' ? signUp(data.email, data.password) : signIn(data.email, data.password);
    if (is('username')) return chooseUsername(data.username);
    return addPartner(data.partner);
  }).finally(() => others.forEach(b => { b.disabled = false; }));
  if (res.ok && is('add-partner') && getAccount()) forgetDismissed(getAccount().username, data.partner);
  if (res.ok) render();
  else showError(form, res);
}

// "Forgot your password?": Firebase emails a link (it says the same whether or not there's an account).
async function sendReset(button) {
  const form = button.closest('form');
  const email = form.querySelector('input[name="email"]').value;
  const res = await whileWaiting(button, () => resetPassword(email));
  form.querySelector('.error').textContent = res.ok ? '' : (ERROR_MESSAGES[res.error] || ERROR_MESSAGES.network);
  form.querySelector('.reset-note').textContent = res.ok ? `If there's an account for ${email.trim()}, a link to reset its password is on its way.` : '';
}

// Opening the Account tab or the requests page fetches fresh partners and requests.
function screenOpened(name) {
  if (!['account', 'requests'].includes(name) || !syncEnabled()) return null;
  if (!readyAccount()) { loadCloud(); return null; } // ready for "Continue with Google" to open straight away
  return syncNow();
}

// Move a partner up or down, save the order on this phone, and keep focus on the arrow pressed.
function movePartner(account, name, dir) {
  const names = shapePartners(getSyncState(), account).partners.map(p => p.username);
  savePartnerOrder(account.username, movedOrder(names, name, dir === 'up' ? -1 : 1));
  render();
  const same = [...document.querySelectorAll('[data-move]')].find(b => b.dataset.name === name && b.dataset.move === dir);
  const target = same && !same.disabled ? same : [...document.querySelectorAll('[data-move]')].find(b => b.dataset.name === name && !b.disabled);
  if (target) target.focus();
}

function formFocused() {
  const el = document.activeElement;
  return !!el && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
}

function boot() {
  const app = document.getElementById('app');
  if (!app) return;

  app.addEventListener('click', e => {
    const tick = e.target.closest('button.tick');
    if (tick) return toggleReading(tick);
    const remove = e.target.closest('[data-remove]');
    if (remove) return whileWaiting(remove, () => removePartner(remove.dataset.remove)).then(render);
    const addBack = e.target.closest('[data-addback]');
    if (addBack) return whileWaiting(addBack, () => addPartner(addBack.dataset.addback)).then(render);
    const keepGoing = e.target.closest('.keep-going');
    if (keepGoing) {
      delete keptOnToday[keepGoing.dataset.slot];
      render();
      const next = document.querySelector(`.tick[data-slot="${keepGoing.dataset.slot}"]`);
      return next && next.focus();
    }
    const nameTab = e.target.closest('.name-tab');
    if (nameTab) {
      selectedPartner = Number(nameTab.dataset.partner);
      render();
      const again = document.querySelector(`.name-tab[data-partner="${nameTab.dataset.partner}"]`);
      return again && again.focus();
    }
    const account = getAccount();
    if (e.target.closest('.reorder-start')) { reordering = true; return render(); }
    if (e.target.closest('.reorder-done')) { reordering = false; return render(); }
    const move = e.target.closest('[data-move]');
    if (move && account) return movePartner(account, move.dataset.name, move.dataset.move);
    const dismiss = e.target.closest('[data-dismiss]');
    if (dismiss && account) { dismissRequest(account.username, dismiss.dataset.dismiss); return render(); }
    if (e.target.closest('.undismiss') && account) { forgetDismissed(account.username); return render(); }
    const signout = e.target.closest('.signout');
    if (signout) return whileWaiting(signout, signOut).then(render);
    const google = e.target.closest('.google-signin');
    if (google) {
      return whileWaiting(google, signInWithGoogle).then(res => {
        if (res.ok) return render();
        if (res.error !== 'popup_closed') showError(google.closest('section'), res);
        return undefined;
      });
    }
    if (e.target.closest('.use-email')) {
      emailOpen = !emailOpen;
      render();
      const email = emailOpen && document.querySelector('#email-signin input[name="email"]');
      return email && email.focus();
    }
    const forgot = e.target.closest('.forgot');
    if (forgot) return sendReset(forgot);
    const share = e.target.closest('.share-app');
    if (share) return shareApp(share);
    if (e.target.closest('.print-now')) return window.print();
    const deeper = e.target.closest('.go-deeper');
    if (deeper) {
      deeperOpen = deeperOpen === deeper.dataset.book ? null : deeper.dataset.book;
      render();
      const again = document.querySelector('.go-deeper');
      return again && again.focus();
    }
    const retry = e.target.closest('.retry-intro');
    if (retry) { loadIntro(retry.dataset.book); return render(); }
    if (e.target.closest('.catch-me-up')) { confirmingCatchUp = true; return render(); }
    if (e.target.closest('.catch-me-up-no')) { confirmingCatchUp = false; return render(); }
    if (e.target.closest('.catch-me-up-yes')) { confirmingCatchUp = false; catchMeUp(appNow(location.search), tracksFor(getSettings())); return render(); }
    if (e.target.closest('.install-dismiss')) { localStorage.setItem('br27.installDismissed', '1'); return render(); }
    if (e.target.closest('button.install') && deferredInstall) {
      const ev = deferredInstall;
      deferredInstall = null;
      return ev.prompt().then(() => ev.userChoice).finally(render);
    }
    return undefined;
  });
  app.addEventListener('change', e => {
    if (['showLinks', 'bibleApp', 'hideBehind', 'ntOnly', 'bookIntros'].includes(e.target.name)) saveSettings({ [e.target.name]: e.target.checked });
    else return;
    render();
  });
  app.addEventListener('submit', e => {
    e.preventDefault();
    handleSubmit(e.target, e.submitter);
  });

  window.addEventListener('hashchange', e => {
    // Opening a book's introduction: remember where from, for its back link.
    const oldHash = e.oldURL ? new URL(e.oldURL).hash : '';
    if (parseRoute(location.hash).name === 'book' && parseRoute(oldHash).name !== 'book') bookBack = oldHash || '#/';
    deeperOpen = null;
    confirmingCatchUp = false;
    reordering = false;
    keptOnToday = {};
    stayOnPage = new Set();
    render();
    window.scrollTo(0, 0);
    screenOpened(parseRoute(location.hash).name);
  });
  const safeRender = () => { if (!formFocused() && !formHasValues(app)) render(); };
  onSyncChange(safeRender);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { safeRender(); scheduleSync(); }
  });
  window.addEventListener('online', scheduleSync);
  let bridgeFrame = 0;
  const drawBridge = () => { cancelAnimationFrame(bridgeFrame); bridgeFrame = requestAnimationFrame(() => updateBridge(app)); };
  window.addEventListener('scroll', drawBridge, { passive: true });
  window.addEventListener('resize', drawBridge);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; render(); });
  window.addEventListener('appinstalled', () => { deferredInstall = null; render(); });

  render();
  if (readyAccount()) syncNow();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => {});
}

document.addEventListener('DOMContentLoaded', boot);
