/* ============================================================
   CLOUD — the only file that talks to Firebase. sync.js loads it
   (only when someone has an account or opens the Account tab),
   calls connect(FIREBASE_CONFIG) and gets back plain functions
   that never throw: each answers { ok: true, … } or
   { ok: false, error: 'a_reason' }.

   Firebase 13.4.0 comes from Google's CDN: app, auth, and the
   "lite" Firestore (a quarter of the size; the app keeps its own
   offline copy of checkmarks, so it needs nothing more).

   The database (see firebase-setup/firestore.rules for who may
   read and write what):
     profiles/{uid}        { username }           anyone signed in can read
     usernames/{lowercase} { uid }                makes usernames unique
     users/{uid}           { partners: [uid, …] } who you've added
     progress/{uid}_{year} { year, items: { 'w01d1-nt': { d, t }, … } }
   ============================================================ */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, sendPasswordResetEmail, signOut as firebaseSignOut, onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, runTransaction, collection, query, where, getDocs, arrayUnion, arrayRemove,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js';

const REASONS = {
  'auth/email-already-in-use': 'email_taken',
  'auth/invalid-email': 'bad_email',
  'auth/missing-email': 'bad_email',
  'auth/weak-password': 'weak_password',
  'auth/missing-password': 'weak_password',
  'auth/invalid-credential': 'bad_credentials',
  'auth/invalid-login-credentials': 'bad_credentials',
  'auth/wrong-password': 'bad_credentials',
  'auth/user-not-found': 'bad_credentials',
  'auth/user-disabled': 'bad_credentials',
  'auth/too-many-requests': 'too_many',
  'auth/network-request-failed': 'network',
  'auth/popup-closed-by-user': 'popup_closed',
  'auth/cancelled-popup-request': 'popup_closed',
  'auth/popup-blocked': 'popup_blocked',
  unavailable: 'network',
  'deadline-exceeded': 'network',
  username_taken: 'username_taken',
};
const fail = err => ({ ok: false, error: REASONS[err && err.code] || 'server_error' });

// "2027-w01d1-nt" <-> year 2027, key "w01d1-nt" (the year is in the document's name).
const splitId = id => [Number(id.slice(0, 4)), id.slice(5)];

export function connect(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const ready = new Promise(resolve => { const stop = onAuthStateChanged(auth, () => { stop(); resolve(); }); });
  const me = () => (auth.currentUser ? auth.currentUser.uid : null);

  // After signing in: who they are, and their username if they've picked one.
  const signedIn = async cred => {
    const user = cred.user;
    const profile = await getDoc(doc(db, 'profiles', user.uid));
    return { ok: true, uid: user.uid, email: user.email || '', username: profile.exists() ? profile.data().username : null };
  };
  const whoAmI = cred => signedIn(cred).catch(fail);

  async function readYears(uid, years) {
    const out = {};
    await Promise.all(years.map(async year => {
      try {
        const snap = await getDoc(doc(db, 'progress', `${uid}_${year}`));
        const items = snap.exists() ? snap.data().items || {} : {};
        Object.keys(items).forEach(key => { out[`${year}-${key}`] = { done: !!items[key].d, t: Number(items[key].t) || 0 }; });
      } catch (err) { /* not allowed or missing: nothing to show */ }
    }));
    return out;
  }

  const usernameOf = async uid => {
    try {
      const snap = await getDoc(doc(db, 'profiles', uid));
      return snap.exists() ? snap.data().username : null;
    } catch (err) { return null; }
  };

  const uidOf = async username => {
    const snap = await getDoc(doc(db, 'usernames', String(username).trim().toLowerCase()));
    return snap.exists() ? snap.data().uid : null;
  };

  return {
    // Who Firebase says is signed in on this phone (null if no one: e.g. the session ended).
    async currentUid() {
      await ready;
      return { ok: true, uid: me() };
    },

    signUp: (email, password) => createUserWithEmailAndPassword(auth, email, password).then(whoAmI, fail),
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password).then(whoAmI, fail),
    signInWithGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()).then(whoAmI, fail),
    resetPassword: email => sendPasswordResetEmail(auth, email).then(() => ({ ok: true }), fail),
    signOut: () => firebaseSignOut(auth).then(() => ({ ok: true }), fail),

    // Claim a username (first time) or change to a new one. Case can change freely.
    async claimUsername(name) {
      const uid = me();
      if (!uid) return { ok: false, error: 'bad_token' };
      const lower = name.toLowerCase();
      try {
        await runTransaction(db, async tx => {
          const nameRef = doc(db, 'usernames', lower);
          const profileRef = doc(db, 'profiles', uid);
          const taken = await tx.get(nameRef);
          const profile = await tx.get(profileRef);
          if (taken.exists() && taken.data().uid !== uid) throw Object.assign(new Error('taken'), { code: 'username_taken' });
          const old = profile.exists() ? String(profile.data().username).toLowerCase() : null;
          if (!taken.exists()) tx.set(nameRef, { uid });
          tx.set(profileRef, { username: name });
          if (old && old !== lower) tx.delete(doc(db, 'usernames', old));
        });
        return { ok: true, username: name };
      } catch (err) { return fail(err); }
    },

    // Send changes; for each reading the newest change wins, on any phone. Answers the merged checkmarks.
    async save(changes) {
      const uid = me();
      if (!uid) return { ok: false, error: 'bad_token' };
      const byYear = {};
      Object.keys(changes).forEach(id => {
        const [year, key] = splitId(id);
        if (year) (byYear[year] = byYear[year] || {})[key] = changes[id];
      });
      const progress = {};
      try {
        for (const year of Object.keys(byYear)) {
          const items = await runTransaction(db, async tx => {
            const ref = doc(db, 'progress', `${uid}_${year}`);
            const snap = await tx.get(ref);
            const merged = Object.assign({}, snap.exists() ? snap.data().items : {});
            Object.entries(byYear[year]).forEach(([key, change]) => {
              const have = merged[key];
              if (!have || change.t > have.t || (change.t === have.t && change.done)) merged[key] = { d: !!change.done, t: change.t };
            });
            tx.set(ref, { year: Number(year), items: merged });
            return merged;
          });
          Object.keys(items).forEach(key => { progress[`${year}-${key}`] = { done: !!items[key].d, t: items[key].t }; });
        }
        return { ok: true, progress };
      } catch (err) { return fail(err); }
    },

    // Your checkmarks for `years`, your partners (with their checkmarks for `partnerYears`
    // when you've both added each other), and the people who've added you but you haven't added back.
    async load(years, partnerYears) {
      const uid = me();
      if (!uid) return { ok: false, error: 'bad_token' };
      try {
        const [progress, mine, addedMe] = await Promise.all([
          readYears(uid, years),
          getDoc(doc(db, 'users', uid)),
          getDocs(query(collection(db, 'users'), where('partners', 'array-contains', uid))),
        ]);
        const partnerUids = mine.exists() ? mine.data().partners || [] : [];
        const theyAddedMe = new Set(addedMe.docs.map(d => d.id));
        const partners = (await Promise.all(partnerUids.map(async p => {
          const username = await usernameOf(p);
          if (!username) return null; // their account is gone
          if (!theyAddedMe.has(p)) return { username, status: 'waiting' };
          return { username, status: 'mutual', progress: await readYears(p, partnerYears) };
        }))).filter(Boolean);
        const requests = (await Promise.all([...theyAddedMe].filter(p => !partnerUids.includes(p)).map(usernameOf))).filter(Boolean);
        return { ok: true, progress, partners, requests };
      } catch (err) { return fail(err); }
    },

    async addPartner(username) {
      const uid = me();
      if (!uid) return { ok: false, error: 'bad_token' };
      try {
        const them = await uidOf(username);
        if (!them) return { ok: false, error: 'no_such_user' };
        if (them === uid) return { ok: false, error: 'bad_request' };
        await setDoc(doc(db, 'users', uid), { partners: arrayUnion(them) }, { merge: true });
        return { ok: true };
      } catch (err) { return fail(err); }
    },

    async removePartner(username) {
      const uid = me();
      if (!uid) return { ok: false, error: 'bad_token' };
      try {
        const them = await uidOf(username);
        if (them) await setDoc(doc(db, 'users', uid), { partners: arrayRemove(them) }, { merge: true });
        return { ok: true };
      } catch (err) { return fail(err); }
    },
  };
}
