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
  - `users/{uid}`: `{ partners: [uid, …] }`. The owner can read and change it; a person listed in someone's `partners` can see that doc (that's how "who added me" requests work, with an `array-contains` query).
  - `progress/{uid}_{year}`: `{ items: { "w01d1-nt": { done, t }, … } }`, one doc per person per year (Firestore charges per document read, so a year is one read, not 780). Saves run in a transaction that keeps the newest change for each reading, so two phones can't overwrite each other.
- **Security rules** (written by Claude, pasted by Seth): people can change only their own docs; a year of checkmarks is readable by its owner and by **mutual** partners only (each lists the other); usernames can't be stolen or changed for someone else.
- **Google sign-in** uses a popup. `pastorseth.github.io` must be added to the project's authorized domains. Risk to check on Seth's phone: Google popups can be unreliable inside an *installed* iPhone web app. Email and password always works; if the popup misbehaves there, the fallback is opening sign-in in Safari.

## Moving the current accounts

The Sheet's PINs are stored scrambled, so they can't be copied. Instead, after creating a new account and picking a username, a person taps **"Bring over my old checkmarks"** and enters their old username and PIN once. The app asks the old Apps Script for that account's checkmarks and merges them in (newest wins). Partners are added again by username. The Sheet and its script stay untouched as a read-only backup during the trial weeks.

## Screens that change (Account tab)

- Signed out: "Sign in" (email, password, Forgot password?), "Create an account" (email, password), and "Continue with Google". The disclaimer about PINs changes to fit passwords.
- First sign-in: a "Pick a username" step (with a taken-name message).
- Signed in: username and email shown, Change username, Bring over my old checkmarks (until used), partners and requests as now, Sign out.

## Testing

- No Node on this Mac, so Firebase's emulator isn't available. `sync.js` and the screens are tested in the existing browser harness against an in-memory fake of `cloud.js` (same functions, same rules about who can see what).
- Security rules are checked in the Firebase console's Rules Playground, then end to end against Seth's real project, with test accounts only if Seth says so.
- Then Seth tries it on his phone before anything is pushed.

## Rollout

1. Seth creates the Firebase project (steps below) and pastes the `firebaseConfig`.
2. Claude builds `cloud.js`, the new sync, the Account screens, the rules and the move-over step, with tests.
3. Seth pastes the rules, tries it in the browser pane and on his phone.
4. Push. Current users see the new sign-in and bring their checkmarks over. The Sheet stays as a backup.
5. In a few weeks: buy the domain, point it at GitHub Pages, and add a one-time bridge so people without accounts keep their checkmarks on the new address.

## Seth's setup steps

1. console.firebase.google.com → **Create a project** (e.g. "M260 Bible Reading"); Google Analytics can be off.
2. Project page → **web icon `</>`** → app name "M260", Firebase Hosting **unchecked** → copy the `firebaseConfig` block.
3. **Build → Authentication → Get started** → turn on **Email/Password** and **Google** (Google asks for a support email; pick yours).
4. **Authentication → Settings → Authorized domains** → **Add domain** → `pastorseth.github.io`.
5. **Build → Firestore Database → Create database** → a location near you (e.g. `us-central1`) → **production mode**.

## Free-plan limits (Spark, approximate)

50,000 document reads, 20,000 writes and 20,000 deletes a day; 1 GiB stored. With one year-doc per person, an active reader costs roughly 10 reads and 3 writes a day, so about 5,000 daily readers fit free. Past that, the paid plan costs pennies.
