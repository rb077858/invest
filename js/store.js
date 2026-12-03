// שכבת נתונים: משתמשים, התחברות והתקדמות.
// שני מצבים:
//  firebase – כשקיים firebaseConfig בקובץ js/firebase-config.js: התחברות ב-Firebase Auth
//             (מייל+סיסמה וגוגל) והתקדמות במסמך users/{uid} ב-Firestore.
//  local    – בלי קונפיגורציה: הכול נשמר ב-localStorage של הדפדפן (מצב הדגמה).
import { COURSES, BADGES, RANKS, FREE } from './data.js';

const KEY = 'madregot.v1';
const GKEY = 'madregot.guest';
let guestMem = null;
function guest() {
  if (guestMem) return guestMem;
  try { guestMem = JSON.parse(localStorage.getItem(GKEY)) || null; } catch { guestMem = null; }
  guestMem ||= { done: {}, quiz: {}, notes: {}, days: [], badges: {}, xp: 0 };
  return guestMem;
}
function saveGuest() { try { localStorage.setItem(GKEY, JSON.stringify(guestMem)); } catch {} }
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
let mem = null, fb = null, saveTimer = null;

function load() {
  if (mem) return mem;
  if (!fb) { try { mem = JSON.parse(localStorage.getItem(KEY)) || null; } catch { mem = null; } }
  if (!mem || typeof mem !== 'object') mem = { users: {}, session: null, waitlist: [] };
  mem.users ||= {}; mem.waitlist ||= [];
  return mem;
}
function save() {
  if (fb) {
    const u = store.user(); if (!u) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const { pass, ...data } = u;
      fb.setDoc(fb.doc(fb.db, 'users', mem.session), { ...data, updated: Date.now() }).catch(e => console.error('שמירה נכשלה', e));
    }, 300);
    return;
  }
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* מצב פרטי: נשאר בזיכרון */ }
}

async function hash(s) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('madregot:' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'f' + h; }
}

const blank = (name, email) => ({
  name, email, created: Date.now(), done: {}, quiz: {}, notes: {}, days: [], badges: {},
  profile: { goal: '', monthly: 1000, risk: null }, xp: 0
});

const FB_ERR = {
  'auth/email-already-in-use': 'כבר קיים חשבון עם המייל הזה. נסו להתחבר.',
  'auth/invalid-credential': 'המייל או הסיסמה לא נכונים.',
  'auth/wrong-password': 'המייל או הסיסמה לא נכונים.',
  'auth/user-not-found': 'המייל או הסיסמה לא נכונים.',
  'auth/weak-password': 'הסיסמה צריכה לפחות 6 תווים.',
  'auth/invalid-email': 'כתובת המייל לא תקינה.',
  'auth/too-many-requests': 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',
  'auth/popup-closed-by-user': 'חלון ההתחברות נסגר לפני שהסתיים.',
  'auth/requires-recent-login': 'מטעמי אבטחה צריך להתחבר מחדש ואז לנסות שוב.',
  'auth/user-mismatch': 'התחברתם עם חשבון אחר. בחרו את החשבון שאותו רוצים למחוק.',
  'auth/missing-password': 'כתבו את הסיסמה.',
  'auth/network-request-failed': 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.'
};
const fbErr = e => new Error(FB_ERR[e?.code] || 'משהו השתבש. נסו שוב.');

// טוען את המסמך של המשתמש המחובר אל הזיכרון
async function adopt(fu) {
  const d = load();
  if (!fu) { d.session = null; return; }
  const snap = await fb.getDoc(fb.doc(fb.db, 'users', fu.uid));
  if (!snap.exists() && d.users[fu.uid]) { d.session = fu.uid; return; } // נוצר הרגע ב-register
  const base = blank(fu.displayName || (fu.email || '').split('@')[0] || 'משקיע', fu.email || '');
  const data = snap.exists() ? snap.data() : {};
  d.users[fu.uid] = { ...base, ...data, profile: { ...base.profile, ...(data.profile || {}) } };
  d.session = fu.uid;
  if (!snap.exists()) save();
}

export const store = {
  mode: 'local',

  // נקרא פעם אחת בעליית האתר. onChange נקרא כשמצב ההתחברות משתנה.
  async init(onChange) {
    let cfg = null;
    try { cfg = (await import('./firebase-config.js')).firebaseConfig; } catch { cfg = null; }
    if (!cfg?.apiKey) return;
    try {
      const [app, auth, fs] = await Promise.all([
        import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')
      ]);
      const a = app.initializeApp(cfg);
      fb = { ...auth, ...fs, app: a, auth: auth.getAuth(a), db: fs.getFirestore(a) };
      fb.auth.languageCode = 'he';
      mem = null; load(); this.mode = 'firebase';
      let first = true;
      await new Promise(res => auth.onAuthStateChanged(fb.auth, async fu => {
        try { await adopt(fu); } catch (e) { console.error(e); }
        if (first) { first = false; res(); } else onChange && onChange();
      }));
    } catch (e) {
      console.error('Firebase לא נטען, עוברים למצב מקומי', e);
      fb = null; mem = null; this.mode = 'local';
    }
  },

  user() { const d = load(); return d.session ? d.users[d.session] || null : null; },
  async register(name, email, pass) {
    if (fb) {
      try {
        const c = await fb.createUserWithEmailAndPassword(fb.auth, email.trim(), pass);
        await fb.updateProfile(c.user, { displayName: name.trim() });
        load().users[c.user.uid] = blank(name.trim(), c.user.email); mem.session = c.user.uid; save();
        this._mergeGuest(); return this.user();
      } catch (e) { throw fbErr(e); }
    }
    const d = load(); email = email.trim().toLowerCase();
    if (d.users[email]) throw new Error('כבר קיים חשבון עם המייל הזה. נסו להתחבר.');
    d.users[email] = { ...blank(name.trim(), email), pass: await hash(pass) };
    d.session = email; save(); this._mergeGuest(); return d.users[email];
  },
  async login(email, pass) {
    if (fb) {
      try { const c = await fb.signInWithEmailAndPassword(fb.auth, email.trim(), pass); await adopt(c.user); this._mergeGuest(); return this.user(); }
      catch (e) { throw fbErr(e); }
    }
    const d = load(); email = email.trim().toLowerCase();
    const u = d.users[email];
    if (!u || u.pass !== await hash(pass)) throw new Error('המייל או הסיסמה לא נכונים.');
    d.session = email; save(); this._mergeGuest(); return u;
  },
  async google() {
    if (!fb) throw new Error('התחברות עם גוגל זמינה רק כשהאתר מחובר ל-Firebase.');
    try { const c = await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider()); await adopt(c.user); this._mergeGuest(); return this.user(); }
    catch (e) { throw fbErr(e); }
  },
  async resetPassword(email) {
    if (!fb) throw new Error('איפוס סיסמה זמין רק כשהאתר מחובר ל-Firebase.');
    try { await fb.sendPasswordResetEmail(fb.auth, email.trim()); } catch (e) { throw fbErr(e); }
  },
  async logout() {
    if (fb) { await fb.signOut(fb.auth); load().session = null; return; }
    const d = load(); d.session = null; save();
  },
  // ספק ההתחברות של המשתמש: 'password', 'google' או 'local'
  provider() { if (!fb) return 'local'; const p = fb.auth.currentUser?.providerData?.map(x => x.providerId) || []; return p.includes('password') ? 'password' : 'google'; },
  // מחיקת חשבון לצמיתות: המסמך ב-Firestore, ההרשמות לרשימת ההמתנה, המשתמש ב-Auth וכל מה שנשמר בדפדפן
  async deleteAccount(pass) {
    const wipeLocal = () => {
      guestMem = { done: {}, quiz: {}, notes: {}, days: [], badges: {}, xp: 0 }; saveGuest();
      try { sessionStorage.removeItem('madregot.ask'); sessionStorage.removeItem('madregot.ask.ctx'); } catch {}
    };
    if (!fb) {
      const d = load(); if (!d.session) return;
      const u = d.users[d.session];
      if (u?.pass && u.pass !== await hash(pass || '')) throw new Error('הסיסמה לא נכונה.');
      delete d.users[d.session]; d.waitlist = d.waitlist.filter(w => w.email !== u?.email); d.session = null; save(); wipeLocal(); return;
    }
    const cu = fb.auth.currentUser; if (!cu) return;
    try {
      // פעולה רגישה: Firebase דורש התחברות טרייה, אז מאמתים שוב לפני המחיקה
      if (this.provider() === 'password') await fb.reauthenticateWithCredential(cu, fb.EmailAuthProvider.credential(cu.email, pass || ''));
      else await fb.reauthenticateWithPopup(cu, new fb.GoogleAuthProvider());
    } catch (e) { throw /invalid-credential|wrong-password|missing-password/.test(e?.code) ? new Error('הסיסמה לא נכונה.') : fbErr(e); }
    clearTimeout(saveTimer);
    const q = await fb.getDocs(fb.query(fb.collection(fb.db, 'waitlist'), fb.where('uid', '==', cu.uid)));
    await Promise.all(q.docs.map(x => fb.deleteDoc(x.ref)));
    await fb.deleteDoc(fb.doc(fb.db, 'users', cu.uid));
    const d = load(); delete d.users[cu.uid]; d.session = null;
    try { await fb.deleteUser(cu); } catch (e) { throw fbErr(e); }
    wipeLocal();
  },
  update(fn) { const u = this.user(); if (!u) return; fn(u); save(); },
  async waitlist(entry) {
    if (fb) { await fb.addDoc(fb.collection(fb.db, 'waitlist'), { ...entry, at: Date.now(), uid: load().session || null }); return; }
    const d = load(); d.waitlist.push({ ...entry, at: Date.now() }); save();
  },

  // ---- המסלול האישי ----
  app() { return fb?.app || null; },
  path() { const u = this.user(); return (u ? u.profile.path : guest().path) || null; },
  setPath(p) {
    if (this.user()) this.update(u => { u.profile.path = p; delete u.profile.aiPlan; });
    else { guest().path = p; saveGuest(); }
  },
  // מונה שימוש יומי במדריך החכם (נשמר בפרופיל, מתאפס כל יום)
  aiLeft(kind, max) {
    const u = this.user(); if (!u) return 0;
    const t = new Date().toDateString(), a = u.profile.ai;
    return max - (a && a.day === t ? a[kind] || 0 : 0);
  },
  aiUse(kind) {
    this.update(u => { const t = new Date().toDateString(); if (u.profile.ai?.day !== t) u.profile.ai = { day: t }; u.profile.ai[kind] = (u.profile.ai[kind] || 0) + 1; });
  },

  // ---- התקדמות ----
  lessonKey: (c, s, l) => `${c}-${s}-${l}`,
  stepKey: (c, s) => `${c}-${s}`,
  // מי "מחזיק" את ההתקדמות בקורס: המשתמש המחובר, או אורח בקורס ההתנסות
  // בלי חשבון פתוח קורס התנסות אחד בלבד: לילדים ולנוער קורס הילדים, ולכל השאר קורס היסודות
  trial() { const a = this.path()?.age; return a === 'kid' || a === 'teen' ? FREE[1] : FREE[0]; },
  _who(c) { return this.user() || (c === this.trial() ? guest() : null); },
  isGuestTrial(c) { return !this.user() && c === this.trial(); },
  canLearn(c) { return !!this._who(c); },
  isDone(c, s, l) { return !!this._who(c)?.done[this.lessonKey(c, s, l)]; },
  quizScore(c, s) { return this._who(c)?.quiz[this.stepKey(c, s)] ?? null; },
  stepPassed(c, s) { const q = this.quizScore(c, s); return q !== null && q >= 0.7; },
  stepUnlocked(c, s) { return this.canLearn(c) && (s === 0 || this.stepPassed(c, s - 1)); },
  stepLessonsDone(course, s) { return course.steps[s].lessons.every((_, l) => this.isDone(course.id, s, l)); },

  courseProgress(course) {
    let total = 0, got = 0;
    course.steps.forEach((st, s) => {
      st.lessons.forEach((_, l) => { total++; if (this.isDone(course.id, s, l)) got++; });
      total++; if (this.stepPassed(course.id, s)) got++;
    });
    return total ? got / total : 0;
  },
  courseDone(course) { return course.steps.every((_, s) => this.stepPassed(course.id, s)); },
  nextLesson(course) {
    for (let s = 0; s < course.steps.length; s++) {
      for (let l = 0; l < course.steps[s].lessons.length; l++) if (!this.isDone(course.id, s, l)) return { s, l };
      if (!this.stepPassed(course.id, s)) return { s, quiz: true };
    }
    return null;
  },

  _touch(u) {
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    if (!u.days.includes(day)) u.days.push(day);
  },
  _badge(u, id) { if (!u.badges[id]) { u.badges[id] = Date.now(); this._newBadge = BADGES.find(b => b.id === id); } },
  _checkBadges(u) {
    if (Object.keys(u.done).length) this._badge(u, 'first');
    if (Object.values(u.quiz).some(v => v === 1)) this._badge(u, 'quiz100');
    if (Object.values(u.quiz).some(v => v >= 0.7)) this._badge(u, 'step');
    if (this.streak(u) >= 3) this._badge(u, 'streak3');
    const fin = COURSES.filter(c => this.courseDone(c)).length;
    if (fin) this._badge(u, 'course');
    if (fin === COURSES.length) this._badge(u, 'all');
  },
  _edit(c, fn) {
    if (this.user()) return this.update(fn);
    if (c === this.trial()) { fn(guest()); saveGuest(); }
  },
  // מעביר את ההתקדמות של האורח לחשבון שנכנס עכשיו
  _mergeGuest() {
    const g = guest(), u = this.user();
    if (g.path && u && !u.profile.path) { u.profile = { ...u.profile, path: g.path }; save(); }
    if (!u || (!Object.keys(g.done).length && !Object.keys(g.quiz).length)) return;
    for (const [k, t] of Object.entries(g.done)) if (!u.done[k]) { u.done[k] = t; u.xp += 10; }
    for (const [k, v] of Object.entries(g.quiz)) { const p = u.quiz[k] ?? 0; if (v >= 0.7 && p < 0.7) u.xp += 30; u.quiz[k] = Math.max(p, v); }
    for (const [k, v] of Object.entries(g.notes)) if (v && !u.notes[k]) u.notes[k] = v;
    for (const d of g.days) if (!u.days.includes(d)) u.days.push(d);
    for (const id of FREE) {
      const course = COURSES.find(x => x.id === id);
      if (course && this.courseDone(course) && !u.badges['done-' + id]) { u.badges['done-' + id] = Date.now(); u.xp += 100; }
    }
    this._checkBadges(u); this._newBadge = null;
    guestMem = { done: {}, quiz: {}, notes: {}, days: [], badges: {}, xp: 0 }; saveGuest();
    save();
  },
  completeLesson(c, s, l) {
    this._edit(c, u => {
      const k = this.lessonKey(c, s, l);
      if (!u.done[k]) { u.done[k] = Date.now(); u.xp += 10; }
      this._touch(u); this._checkBadges(u);
    });
  },
  saveQuiz(c, s, score) {
    this._edit(c, u => {
      const k = this.stepKey(c, s); const prev = u.quiz[k] ?? 0;
      if (score >= 0.7 && prev < 0.7) u.xp += 30;
      u.quiz[k] = Math.max(prev, score);
      this._touch(u); this._checkBadges(u);
      const course = COURSES.find(x => x.id === c);
      if (course && this.courseDone(course) && !u.badges['done-' + c]) { u.badges['done-' + c] = Date.now(); u.xp += 100; }
    });
  },
  award(id) { this.update(u => this._badge(u, id)); },
  popBadge() { const b = this._newBadge; this._newBadge = null; return b; },

  streak(u = this.user()) {
    if (!u?.days.length) return 0;
    const set = new Set(u.days); let n = 0; const d = new Date();
    const f = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (!set.has(f(d))) d.setDate(d.getDate() - 1);
    while (set.has(f(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  rank(xp) {
    let cur = RANKS[0], next = null;
    for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][0]) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
    return { name: cur[1], from: cur[0], to: next ? next[0] : null, nextName: next ? next[1] : null };
  },
  resetProgress() { this.update(u => { Object.assign(u, { done: {}, quiz: {}, badges: {}, days: [], xp: 0 }); }); }
};
