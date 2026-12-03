// שכבת נתונים: משתמשים, התחברות והתקדמות.
// גרסה זו שומרת הכול ב-localStorage של הדפדפן. כדי לעבור לשרת אמיתי
// מחליפים רק את הפונקציות load/save ואת register/login בקריאות API.
import { COURSES, BADGES, RANKS } from './data.js';

const KEY = 'madregot.v1';
let mem = null;

function load() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY)) || null; } catch { mem = null; }
  if (!mem || typeof mem !== 'object') mem = { users: {}, session: null, waitlist: [] };
  mem.users ||= {}; mem.waitlist ||= [];
  return mem;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* מצב פרטי: נשאר בזיכרון */ } }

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

export const store = {
  user() { const d = load(); return d.session ? d.users[d.session] || null : null; },
  async register(name, email, pass) {
    const d = load(); email = email.trim().toLowerCase();
    if (d.users[email]) throw new Error('כבר קיים חשבון עם המייל הזה. נסו להתחבר.');
    d.users[email] = { ...blank(name.trim(), email), pass: await hash(pass) };
    d.session = email; save(); return d.users[email];
  },
  async login(email, pass) {
    const d = load(); email = email.trim().toLowerCase();
    const u = d.users[email];
    if (!u || u.pass !== await hash(pass)) throw new Error('המייל או הסיסמה לא נכונים.');
    d.session = email; save(); return u;
  },
  logout() { const d = load(); d.session = null; save(); },
  update(fn) { const u = this.user(); if (!u) return; fn(u); save(); },
  waitlist(entry) { const d = load(); d.waitlist.push({ ...entry, at: Date.now() }); save(); },

  // ---- התקדמות ----
  lessonKey: (c, s, l) => `${c}-${s}-${l}`,
  stepKey: (c, s) => `${c}-${s}`,
  isDone(c, s, l) { return !!this.user()?.done[this.lessonKey(c, s, l)]; },
  quizScore(c, s) { return this.user()?.quiz[this.stepKey(c, s)] ?? null; },
  stepPassed(c, s) { const q = this.quizScore(c, s); return q !== null && q >= 0.7; },
  stepUnlocked(c, s) { return s === 0 || (!!this.user() && this.stepPassed(c, s - 1)); },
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
  completeLesson(c, s, l) {
    this.update(u => {
      const k = this.lessonKey(c, s, l);
      if (!u.done[k]) { u.done[k] = Date.now(); u.xp += 10; }
      this._touch(u); this._checkBadges(u);
    });
  },
  saveQuiz(c, s, score) {
    this.update(u => {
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
