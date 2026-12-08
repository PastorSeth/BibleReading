/* ============================================================
   BOOK INTRODUCTIONS — the 66 books, in Bible order, and where
   each one's introduction lives: intros/<slug>.json, built by
   tools/build-intros.js from the Tyndale Open Study Notes
   (CC BY-SA 4.0, Tyndale House Publishers). The app fetches a
   book's file the first time it's opened.
   ============================================================ */

const BOOKS = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah',
  'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah',
  'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum',
  'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
  'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy',
  '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John',
  '3 John', 'Jude', 'Revelation',
];
const OT_BOOK_COUNT = 39; // Genesis to Malachi; the rest are the New Testament

const bookSlug = name => name.toLowerCase().replace(/\s+/g, '-');
const bookForSlug = slug => BOOKS.find(b => bookSlug(b) === slug) || null;

// The book a reading is from: "1 Samuel 24–25:1" → "1 Samuel", "Psalm 23" → "Psalms".
function bookOfRef(ref) {
  const m = String(ref).match(/^((?:\d )?[A-Za-z][A-Za-z ]*?)(?= \d|$)/);
  if (!m) return null;
  const name = m[1] === 'Psalm' ? 'Psalms' : m[1];
  return BOOKS.includes(name) ? name : null;
}
