# Moving accounts from the Google Sheet to Firebase

Decided with Seth on 2026-12-07. Status: built on the `build` branch (project "dailytogetherbibleapp"); waiting on the security rules and a real-device try before pushing.

## Why

Seth wants to promote the app beyond family and friends. The Google Sheet (Apps Script) back end is slow (1–2 s a sync), handles one save at a time, and makes forgotten PINs Seth's job. Firebase gives fast sync, a real database, and self-service sign-in, and stays free for a few thousand daily readers.

## Decisions

- **Back end:** Firebase, on the free Spark plan only. No Cloud Functions (they need the paid plan) and no Firebase Hosting.
- **Hosting:** stays on GitHub Pages at pastorseth.github.io/BibleReading for now. A `.bible` domain (registered at Porkbun or similar) comes in a few weeks, once Seth is happy, pointed at GitHub Pages.
- **Sign-in:** email and password, plus "Sign in with Google". Apple sign-in is left out for now (on the web it needs a $99/year Apple Developer account).
- **Usernames:** every account picks a unique username, separate from its email, the first time it signs in. Partners find each other by username, and only usernames are ever shown to other people. Case-insensitive, 3–20 letters, digits or underscores (the same rule as today), changeable later if the new one is free.
- **Forgot password:** Firebase emails a reset link. Nothing goes to Seth. (`HELP_EMAIL` retires.)
- **Data stays local-first.** Checkmarks save on the phone first and sync after, exactly as now; the app works offline.

## How it's built

- **Firebase code:** version 13.4.0 loaded from Google's CDN (`gstatic.com/firebasejs/13.4.0/`) as browser modules: `firebase-app`, `firebase-auth` and `firebase-firestore-lite`. "Lite" is a quarter of the size of the full Firestore (about 160 KB, not 700 KB) and has everything needed (reads, writes, transactions, queries); the app does its own offline storage already. The service worker caches these files so the app still opens offline.
- **One small module, `cloud.js`,** is the only file that talks to Firebase. It offers plain functions (sign up, sign in, sign in with Google, reset password, claim a username, load, save, add or remove a partner, sign out). `sync.js` keeps its current shape and state (`status`, `loading`, `partners`, `requests`), so the screens barely change.
- **Database (Firestore):**
  - `profiles/{uid}`: `{ username }`. Any signed-in person can read it (to show names and find partners).
  - `usernames/{lowercase name}`: `{ uid }`. Claimed in a transaction only if free; makes usernames unique.
  - `users/{uid}`: `{ partners: [uid, …], username, names: { uid: username } }`. The owner can read and change it; a person listed in someone's `partners` can see that doc (that's how "who added me" requests work, with an `array-contains` query). `username` is the owner's own (the rules check it against their profile when it changes), so the people they've added get it from the query without looking it up; `names` keeps the names of the people the owner added.
  - `progress/{uid}_{year}`: `{ year, readers: [uid, …], items: { "w01d1-nt": { done, t }, … } }`, one doc per person per year (Firestore charges per document read, so a year is one read, not 780). `readers` is a copy of the owner's `partners`. Saves run in a transaction that keeps the newest change for each reading, so two phones can't overwrite each other.
- **Security rules** (written by Claude, pasted by Seth): people can change only their own docs; a year of checkmarks is readable by its owner and by the people the owner has added (its `readers`), and the app shows it only to **mutual** partners; usernames can't be stolen or changed for someone else. (Until 2026-12-08 the rules checked mutual partners by reading both `users` docs, which cost two extra reads per partner per year.)
- **Google sign-in** uses a popup. `pastorseth.github.io` must be added to the project's authorized domains. Risk to check on Seth's phone: Google popups can be unreliable inside an *installed* iPhone web app. Email and password always works; if the popup misbehaves there, the fallback is opening sign-in in Safari.

## Starting fresh

Seth decided (2026-12-07) not to copy anything from the Google Sheet: Firebase starts empty. Current users make a new account and re-add partners. The checkmarks already on each phone still come along, because signing in uploads them. A phone still holding a Sheet-era account shows a short note that accounts have moved. The Apps Script and its tests were removed from the repo (they stay in git history); the Sheet itself can be archived.

## Screens that change (Account tab)

- Signed out: "Continue with Google" first, as the one solid button with Google's G, and "Signs you in, or makes your account if you're new." under it. Email waits behind "Use email instead": one form with Email and Password, then Sign in and Create account side by side, and Forgot your password? (Changed 2026-12-08, after Seth watched a new user miss the Google button: it had been a plain outline button above two full email forms. Mockups: `docs/mockups/sign-in.html`.)
- First sign-in: a "Pick a username" step (with a taken-name message).
- Signed in: username and email shown, Change username, partners and requests as now, Sign out.

## Testing

- No Node on this Mac, so Firebase's emulator isn't available. `sync.js` and the screens are tested in the existing browser harness against an in-memory fake of `cloud.js` (same functions, same rules about who can see what).
- Security rules are checked in the Firebase console's Rules Playground, then end to end against Seth's real project, with test accounts only if Seth says so.
- Then Seth tries it on his phone before anything is pushed.

## Rollout

1. Seth creates the Firebase project (steps below) and pastes the `firebaseConfig`.
2. Claude builds `cloud.js`, the new sync, the Account screens, the rules and the move-over step, with tests.
3. Seth pastes the rules, tries it in the browser pane and on his phone.
4. Push. Current users see the new sign-in and make a new account; the checkmarks on their phone come along.
5. In a few weeks: buy the domain, point it at GitHub Pages, and add a one-time bridge so people without accounts keep their checkmarks on the new address.

## Seth's setup steps

1. console.firebase.google.com → **Create a project** (e.g. "M260 Bible Reading"); Google Analytics can be off.
2. Project page → **web icon `</>`** → app name "M260", Firebase Hosting **unchecked** → copy the `firebaseConfig` block.
3. **Build → Authentication → Get started** → turn on **Email/Password** and **Google** (Google asks for a support email; pick yours).
4. **Authentication → Settings → Authorized domains** → **Add domain** → `pastorseth.github.io`.
5. **Build → Firestore Database → Create database** → a location near you (e.g. `us-central1`) → **production mode**.

## Free-plan limits (Spark, approximate)

50,000 document reads, 20,000 writes and 20,000 deletes a day; 1 GiB stored. On the free plan, going over the limit doesn't cost money: Firestore refuses requests until the quota resets at midnight Pacific. Checkmarks still save on each phone, but nothing syncs and partners' progress stops updating. Past the free plan, reads cost a few cents per 100,000.

The earlier estimate here ("about 10 reads a day") was too low. The real counts are below (worked out 2026-12-08).

## Read costs before the 2026-12-08 changes

Kept for the record; the next section is what's built now.

**Checking off a reading:** 1 read and 1 write. The save is a transaction: it reads the year's document, merges, then writes. Ticks within 1.5 seconds go together in one save.

**A full refresh** (`load` in cloud.js) runs when the app opens, **every time it comes back on screen** (including returning from a reading link), when the phone comes back online, on opening the Account tab or the requests page, and after adding or removing a partner. Each refresh reads, with Y = the number of plan years fetched (every year from 2026 through next year: 2 now, 3 in 2027, 4 in 2028, …):

| Read | Cost |
|---|---|
| Your own progress | Y |
| Your partner list (`users/{uid}`) | 1 |
| "Who added me" query | 1 per person who added you (at least 1) |
| Each partner's username (`profiles/{uid}`) | 1 per partner |
| Each mutual partner's progress | Y × 3: the document, plus 2 the security rules read to check that you're mutual (`users/{them}` and `users/{you}`; rule lookups are billed as reads, once per document per request) |
| Each pending request's username | 1 each |

In 2027 (Y = 3), per refresh: a solo reader is 5 reads; with 2 mutual partners, 26; with 3, 37; with 15, 169; with 20, 224.

**A small group** (an idea being explored: a leader adds 15 students; each student adds the leader and two friends), per day in 2027, with the leader refreshing about 4 times and each student about 3 times: leader ≈ 680, students ≈ 15 × 3 × 37 ≈ 1,670, so **about 2,350 reads per group per day**. The free plan fits roughly 20 such groups, and fewer each year as Y grows.

### Ways to bring it down

1. **Fetch only the current year**: Y = 1 (2 during the January spill).
2. **Let rules check without extra reads:** keep a copy of the owner's partner list in each progress document (say `readers`), so the rule is `me() in resource.data.readers` (no `get()`). The owner adding you is their consent for you to see their progress; the app can still show only mutual partners.
3. **Stop re-fetching usernames:** put `username` in `users/{uid}`, so the "who added me" query already carries the names, and keep the names of the people you've added in it too.

With 1–3, a refresh is 1 + 1 + (people who added you) + (mutual partners): the leader of 15 is 32, a student with three partners is 8. A group of 15 comes to about 500 reads a day, about 100 groups free (more with 4, below).

## Read costs now (2026-12-08, after changes 1–4)

Seth chose changes 1–3 above, then 4. Counts measured by running `cloud.js` against an in-memory Firestore that bills like the real one:

- **What's fetched:** the current plan year only (`syncYears` in sync.js), plus last year's until 28 days after its last reading day. A plan can end on January 1 or 2 (2026's ends January 1, 2027), and people finish that last week, and see partners finish it, early in the new one. Signing in on a phone still brings every year once (`allSyncYears`). Partners' checkmarks for older years aren't fetched, so an old week's grid shows only your own.
- **A refresh:** 1 (your year) + 1 (your `users` doc) + 1 per person who added you (at least 1) + 1 per mutual partner. A solo reader is 3; a student with three partners, 8; a leader of 15, 32. During the January spill each year counts twice (the leader of 15: 48).
- **A tick:** 1 read, 1 write (2 reads the first time a year's document is made, to copy in the readers).
- **Catching up old documents:** the first refresh after this change writes `readers` into your year documents and names into your `users` doc (a write or two, once). A partner's progress shows once *their* app has done the same. The same catch-up handles a new partner, a removed partner (they lose access at your next refresh) and a changed username.
- **A group of 15** (leader ~4 refreshes a day, students ~3): about 4 × 32 + 15 × 3 × 8 ≈ 500 reads a day, so about 100 groups on the free plan, and the count no longer grows each year.
- **A gap between refreshes (change 4, also built 2026-12-08):** after a refresh, the app's own refreshes wait 5 minutes (`REFRESH_GAP_MS` in sync.js). Coming back to the app (from the Bible App, say), going online, or opening the Account tab within that time only sends this phone's changes, which costs a read only if there are any. Adding or removing a partner, a new username and signing in always refresh. The gap is kept in memory, so opening the app fresh always refreshes. A reader who flips to the Bible App and back several times while reading now costs one refresh, not one per return.
- **Rollout order matters:** publish the new rules *before* pushing the code. The new code writes `readers`, which the old rules refuse; the new rules accept what the old code writes.

## Not built yet

5. **For groups, a group document:** each member also writes a small summary of their own progress (this week's count, last day read) into `groups/{id}` when they tick. The leader reads one document for the whole group instead of one per student. That makes a group about 150–200 reads a day (300+ groups free), at the cost of a second write per tick (writes, at 20,000 a day free, then become the limit at around 300 groups).
