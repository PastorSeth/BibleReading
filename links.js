/* ============================================================
   PASSAGE LINKS — turns a reading like "Exodus 13:17–14" into a
   ref.ly link (Faithlife's short links). These links are a quiet extra: the reading
   itself happens in a physical Bible.

   Link format: https://ref.ly/Ex13.17-14.31 — no version, so Biblia
   uses the reader's preferred Bible when they're signed in (ESV for
   everyone else). On an iPhone with Logos, Faithlife Study Bible or
   the Biblia app installed, ref.ly links open that app instead.
   - Books use Biblia's short names (BOOK_ABBR below), each checked
     against Biblia on 2026-11-26. Watch the look-alikes: Jud is Jude
     and Jdg is Judges; Jn John, Jon Jonah, Joe Joel, Jos Joshua.
   - In the plan data, an en dash (–) after a verse means "through
     the end of that chapter" ("Exodus 13:17–14"); a hyphen (-) is a
     verse range ("Genesis 25:19-34").
   - "Deuteronomy 32:48-52; 34" becomes two links, because Biblia
     would read it as one range from 32:48 straight through 34.
   ============================================================ */


const BOOK_ABBR = {
  'Genesis': 'Ge', 'Exodus': 'Ex', 'Leviticus': 'Le', 'Numbers': 'Nu', 'Deuteronomy': 'Dt',
  'Joshua': 'Jos', 'Judges': 'Jdg', 'Ruth': 'Ru', '1 Samuel': '1Sa', '2 Samuel': '2Sa',
  '1 Kings': '1Ki', '2 Kings': '2Ki', 'Ezra': 'Ezr', 'Nehemiah': 'Ne', 'Esther': 'Es', 'Job': 'Job',
  'Psalm': 'Ps', 'Proverbs': 'Pr', 'Isaiah': 'Is', 'Jeremiah': 'Je', 'Ezekiel': 'Eze', 'Daniel': 'Da',
  'Hosea': 'Ho', 'Joel': 'Joe', 'Amos': 'Am', 'Jonah': 'Jon', 'Micah': 'Mic', 'Zechariah': 'Zec',
  'Malachi': 'Mal', 'Matthew': 'Mt', 'Mark': 'Mk', 'Luke': 'Lk', 'John': 'Jn', 'Acts': 'Ac',
  'Romans': 'Ro', '1 Corinthians': '1Co', '2 Corinthians': '2Co', 'Galatians': 'Ga', 'Ephesians': 'Eph',
  'Philippians': 'Php', 'Colossians': 'Col', '1 Thessalonians': '1Th', '2 Thessalonians': '2Th',
  '1 Timothy': '1Ti', '2 Timothy': '2Ti', 'Titus': 'Tt', 'Philemon': 'Phm', 'Hebrews': 'Heb',
  'James': 'Jas', '1 Peter': '1Pe', '2 Peter': '2Pe', '1 John': '1Jn', '2 John': '2Jn', '3 John': '3Jn',
  'Jude': 'Jud', 'Revelation': 'Re',
};

// Last verse of each chapter that a "through the end of chapter" reading reaches.
const LAST_VERSE = { 'Exodus 14': 31, 'Joshua 6': 27, '1 Kings 17': 24 };

function displayRef(ref) {
  return ref.replace(/(\d)-(?=\d)/g, '$1–');
}

// "C", "C:A", "C:A-B", "C–D", "C–D:B", "C:A–D:B", "C:A–D" → Biblia's "C.A-D.B" form.
function bibliaPassage(book, rest) {
  if (!rest) return '';
  const chapterRange = rest.match(/^(\d+):(\d+)–(\d+)$/);
  if (chapterRange) {
    const [, c, a, d] = chapterRange;
    const last = LAST_VERSE[`${book} ${d}`];
    return last ? `${c}.${a}-${d}.${last}` : `${c}-${d}`;
  }
  return rest.replace(/–/g, '-').replace(/:/g, '.');
}

// A reading in its pieces, one per link: "Deuteronomy 32:48-52; 34" is
// { book: 'Deuteronomy', rest: '32:48-52' } and { book: 'Deuteronomy', rest: '34' }.
function passagePieces(ref) {
  const pieces = [];
  let book = '';
  ref.split(';').map(p => p.trim()).filter(Boolean).forEach(piece => {
    const named = piece.match(/^((?:[1-3] )?[A-Za-z]+(?: [A-Za-z]+)*)(?: (.+))?$/);
    const rest = named ? named[2] || '' : piece;
    if (named) book = named[1];
    pieces.push({ book, rest, label: displayRef(rest ? `${book} ${rest}` : book) });
  });
  return pieces;
}

function bibliaLinks(ref) {
  return passagePieces(ref).map(({ book, rest, label }) =>
    ({ label, url: `https://ref.ly/${BOOK_ABBR[book] || book.replace(/ /g, '')}${bibliaPassage(book, rest)}` }));
}

/* ---------- The Bible App (YouVersion), if chosen in settings ----------
   bible.com links. On an iPhone or Android phone with the Bible App, they open the
   app (bible.com's app-link files name it, checked 2026-12-07); otherwise bible.com.
   - They have to name a translation (bible.com won't take a link without one): NIV,
     which is 111 on bible.com.
   - Books use the standard three-letter codes (BIBLE_APP_BOOKS below).
   - A link can't run from one chapter into the next (bible.com says "not found"), so
     a reading that does ("Exodus 13:17–14", "Exodus 35–36:1") links to the chapter
     it starts in; the reader reads on from there. Verse ranges in one chapter
     ("Genesis 25:19-34") are kept. */
const BIBLE_APP_VERSION = 111; // NIV

const BIBLE_APP_BOOKS = {
  'Genesis': 'GEN', 'Exodus': 'EXO', 'Leviticus': 'LEV', 'Numbers': 'NUM', 'Deuteronomy': 'DEU',
  'Joshua': 'JOS', 'Judges': 'JDG', 'Ruth': 'RUT', '1 Samuel': '1SA', '2 Samuel': '2SA',
  '1 Kings': '1KI', '2 Kings': '2KI', 'Ezra': 'EZR', 'Nehemiah': 'NEH', 'Esther': 'EST', 'Job': 'JOB',
  'Psalm': 'PSA', 'Proverbs': 'PRO', 'Isaiah': 'ISA', 'Jeremiah': 'JER', 'Ezekiel': 'EZK', 'Daniel': 'DAN',
  'Hosea': 'HOS', 'Joel': 'JOL', 'Amos': 'AMO', 'Jonah': 'JON', 'Micah': 'MIC', 'Zechariah': 'ZEC',
  'Malachi': 'MAL', 'Matthew': 'MAT', 'Mark': 'MRK', 'Luke': 'LUK', 'John': 'JHN', 'Acts': 'ACT',
  'Romans': 'ROM', '1 Corinthians': '1CO', '2 Corinthians': '2CO', 'Galatians': 'GAL', 'Ephesians': 'EPH',
  'Philippians': 'PHP', 'Colossians': 'COL', '1 Thessalonians': '1TH', '2 Thessalonians': '2TH',
  '1 Timothy': '1TI', '2 Timothy': '2TI', 'Titus': 'TIT', 'Philemon': 'PHM', 'Hebrews': 'HEB',
  'James': 'JAS', '1 Peter': '1PE', '2 Peter': '2PE', '1 John': '1JN', '2 John': '2JN', '3 John': '3JN',
  'Jude': 'JUD', 'Revelation': 'REV',
};

// "C" → "C", "C:A" → "C.A", "C:A-B" → "C.A-B"; anything running into another chapter → "C".
function bibleAppPassage(rest) {
  if (!rest) return '1'; // a one-chapter book, named alone
  if (rest.includes('–')) return rest.split(/[–:]/)[0];
  return rest.replace(':', '.');
}

function bibleAppLinks(ref) {
  return passagePieces(ref).map(({ book, rest, label }) =>
    ({ label, url: `https://www.bible.com/bible/${BIBLE_APP_VERSION}/${BIBLE_APP_BOOKS[book]}.${bibleAppPassage(rest)}` }));
}

// The links for a reading, for where the reader has chosen to read: the Bible App, or ref.ly
// (in its Android form on Android). Each is { label, url, app } (app: which, for its name).
function readingLinks(ref, { bibleApp = false, android = false } = {}) {
  if (bibleApp) return bibleAppLinks(ref).map(l => Object.assign(l, { app: 'Bible App' }));
  return bibliaLinks(ref).map(l => ({ label: l.label, url: appLink(l.url, android), app: null }));
}

/* Android: plain ref.ly links don't open Logos there (no app-link file), so on
   Android we use Chrome's "intent" link: it opens the Logos app if it's
   installed and accepts the link, and otherwise goes to the normal web link. */
const LOGOS_ANDROID_PACKAGE = 'com.logos.androidlogos';

function isAndroid(userAgent) {
  return /Android/i.test(String(userAgent || ''));
}

function appLink(url, android) {
  if (!android) return url;
  return `intent://${url.replace(/^https:\/\//, '')}#Intent;scheme=https;package=${LOGOS_ANDROID_PACKAGE};` +
    `S.browser_fallback_url=${encodeURIComponent(url)};end`;
}
