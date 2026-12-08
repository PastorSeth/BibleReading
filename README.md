# Bible Reading

A companion app for a yearly Bible reading plan, installable on any phone as a "PWA". It doesn't show Bible text. It tells you what to open your own Bible to today, remembers what you've read, and, if you want, lets reading partners see each other's checkmarks.

**The plan:** the same plan every year. It starts on the first Monday of January and runs 52 weeks, Monday to Friday: 780 readings. 2026 runs as a practice year (it started Monday, January 5, 2026, and its last reading falls on Friday, January 1, 2027); the real first year is 2027 (Monday, January 4 to Friday, December 31). When a year starts late in the first week of January, its last few readings fall in the next January. Each weekday has:

- **New Testament:** Foundations NT260, one chapter a day.
- **Old Testament:** the F260 Old Testament selection, one reading a day.
- **Psalms (Mon/Wed/Fri) or Proverbs (Tue/Thu):** all 150 Psalms (Psalm 119 in 7 parts) and all of Proverbs in 104 short readings.

Weekends are left open for catching up or rest. Each year keeps its own checkmarks, so January starts fresh; the Plan screen has a year switch for looking back.

## What's in this folder

- `readings.js`: **every reading in the plan**, in order. Change a reading here and the app follows.
- `plan.js`: works out which readings fall on which day.
- `links.js`: builds the small "read online" links. They're ref.ly short links (like `https://ref.ly/Lk3`): on an iPhone with Logos or the Biblia app they open the app, otherwise Biblia.com in the reader's preferred Bible (ESV if they aren't signed in). On Android phones the link is a Chrome "intent" link that tries the Logos app (`com.logos.androidlogos`) and falls back to the same ref.ly link if Logos isn't installed or doesn't accept it. With "Open them in the YouVersion Bible App" on in settings, they're bible.com links in the NIV (like `https://www.bible.com/bible/111/LUK.3`), which open the Bible App on iPhone and Android when it's installed; bible.com links have to name a translation and can't run into a second chapter, so a reading that does links to the chapter it starts in.
- `store.js`: saves checkmarks and settings on the phone.
- `sync.js`, `cloud.js` and `sync-config.js`: the optional accounts. `cloud.js` is the only file that talks to Firebase; `sync-config.js` holds the Firebase settings.
- `firebase-setup/firestore.rules`: who may read and write what in the Firebase database. Paste it into the Firebase console whenever it changes.
- `app.js`, `index.html`, `style.css`: the screens and the look.
- `manifest.json`, `service-worker.js`, `icons/`: what makes it installable and work offline.
- `gospel.js`: the words and the hand-drawn bridge for Extras → The Gospel (from the First Ten Days study, Day 5).
- `books.js` and `intros/`: **book introductions** (Extras → Book introductions, and the info buttons on readings with "Turn on book introductions" on in settings). `intros/` holds one file per book of the Bible, from the [Tyndale Open Study Notes](https://tyndaleopenresources.com) (CC BY-SA 4.0, Tyndale House Publishers; the credit and the changes we made are at the foot of every book page). To rebuild them from a fresh download: `node tools/build-intros.js "<the folder with BookIntros.xml>"`. The app fetches a book's file the first time it's opened, and the phone keeps it after that. The info button's speech-bubble artwork is the "Info Message Bubble Set" (Callum Smith).
- `week-done.js`: the small celebration for finishing a week (12 bursts from the tick box, then 13 tricks on a slip, picked at random). To try any pair, serve the folder as for the tests (below) and open `http://localhost:8790/docs/mockups/week-done.html`.
- `fonts/`: Vollkorn and Alegreya Sans for the app, and Biró Script for the handwriting in the Gospel bridge (see `fonts/README.md`).
- `tests/` and `tools/run-tests.sh`: automated checks.
- `docs/`: the design, the build plan and the mockups.

## Previewing a day

Before the plan starts each January, the app only shows a countdown. To see any day of the plan, add `?date=` to the address:

```
https://<your-site>/?date=2027-03-15
```

This only changes what that page displays; it doesn't change anyone's checkmarks.

## Accounts and reading partners (optional)

Accounts run on **Firebase** (Google), on its free plan. People sign in with **Google** or with an **email and password**, then pick a **username**: the name partners use to find them and the only thing other people ever see. Forgotten passwords reset themselves: "Forgot your password?" emails a link. With `FIREBASE_CONFIG` set to `null` in `sync-config.js`, there are no accounts at all and the account screens are hidden.

Setting it up (done once, December 2026):

1. In [console.firebase.google.com](https://console.firebase.google.com), create a project, then add a **web app** (the `</>` icon; leave Firebase Hosting unchecked). Copy its `firebaseConfig` into `sync-config.js` as `FIREBASE_CONFIG`. These values aren't secret.
2. **Authentication → Get started**: turn on **Email/Password** and **Google**. In **Authentication → Settings → Authorized domains**, add the site's domain (`pastorseth.github.io`, and later the .bible domain).
3. **Firestore Database → Create database**, in production mode.
4. **Firestore Database → Rules**: paste all of `firebase-setup/firestore.rules` and click **Publish**. Do this again whenever that file changes. The rules are what keep people's checkmarks private: only the people you've added can read yours (and the app shows them only to mutual partners), and nobody can change anyone else's.
5. Bump `CACHE_NAME` in `service-worker.js` (see below) and upload to GitHub.

What's stored (Firestore Database → Data):

- **profiles:** each account's username. **usernames:** which account holds each name (this keeps them unique).
- **users:** who each person has added as a partner.
- **progress:** each person's checkmarks, one document per person per year (named like `abc123_2027`).

Reading partners only see each other once **both** have added each other's username. More than two people can read together.

### Everyday admin

- **Someone forgot their password:** they tap "Forgot your password?" on the Account tab. Nothing to do.
- **Signing someone out everywhere (a lost phone), or disabling an account:** Authentication → Users → the ⋮ menu on their row.
- **Deleting an account:** delete them in Authentication → Users, then their documents in Firestore (their `profiles`, `usernames`, `users` and `progress` entries).
- **Seeing how much of the free plan is used:** the project's Usage and billing page. The free plan allows about 50,000 reads and 20,000 writes a day.

### The old Google Sheet

Before December 2026, accounts lived in a Google Sheet with an Apps Script. Firebase started fresh, so nothing was copied over: people make a new account, and the checkmarks already on their phone come with them when they sign in. The Sheet and its script aren't used any more and can be archived; the script is in this repo's history if it's ever needed.

## IMPORTANT: after changing any app file

The app works offline, so phones keep a copy of every file. After changing any file in this folder (except `docs/` and `tests/`), open `service-worker.js` and bump the number:

```js
const CACHE_NAME = 'bible-reading-2027-v2';
```

Otherwise people who already opened the app may keep seeing the old version.

## Running the tests on the Mac

```bash
tools/run-tests.sh
```

It serves the folder, runs the checks in headless Chrome, and prints any failures plus a line like `67 passed, 0 failed`. You can also run `python3 -m http.server 8790` in this folder and open `http://localhost:8790/tests/` in a browser.

## Publishing on GitHub Pages

Push this folder to a GitHub repository, then in the repository go to **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save. The site appears at `https://<your-username>.github.io/<repo-name>/`.
