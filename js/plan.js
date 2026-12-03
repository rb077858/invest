// המסלול האישי: שאלון קצר, תוכנית לימוד לפי גיל ומטרה, והצעד הבא.
// הכול כאן רץ בדפדפן, בלי בינה מלאכותית. המדריך החכם (ai.js) רק משפר את זה למבוגרים.
import { COURSES, GLOSSARY } from './data.js';

export const QUESTIONS = [
  { id: 'age', q: 'בן או בת כמה אתם?', o: [['kid', '9–12'], ['teen', '13–17'], ['young', '18–30'], ['adult', '31 ומעלה']] },
  { id: 'know', q: 'כמה אתם כבר יודעים על כסף והשקעות?', o: [[0, 'כמעט כלום, מתחילים מאפס'], [1, 'קצת: שמעתי על מניות ומדדים'], [2, 'כבר יש לי השקעות או קרן']] },
  { id: 'goal', q: 'מה הכי חשוב לכם עכשיו?', kid: [['save', 'לחסוך למשהו שאני רוצה'], ['understand', 'להבין איך כסף עובד'], ['start', 'לדעת איך כסף גדל']],
    o: [['understand', 'להבין סוף סוף איך זה עובד'], ['start', 'להתחיל להשקיע בפועל'], ['save', 'לחסוך למטרה בשנים הקרובות'], ['grow', 'פנסיה ועתיד רחוק']] },
  { id: 'time', q: 'כמה זמן יש לכם בשבוע?', o: [[10, '10 דקות'], [30, 'חצי שעה'], [60, 'שעה ויותר']] }
];

export const isKid = p => p?.age === 'kid' || p?.age === 'teen';
export const isAdult = p => p?.age === 'young' || p?.age === 'adult';
// שיעורים בשבוע לפי זמן פנוי (שיעור הוא 3–6 דקות, בוחן 2)
export const pace = p => ({ 10: 2, 30: 5, 60: 10 })[p?.time] || 3;

// סדר הקורסים לפי התשובות
export function order(p) {
  if (!p) return COURSES.map(c => c.id);
  if (p.age === 'kid') return ['kids', 'basics'];
  if (p.age === 'teen') return p.know === 0 ? ['kids', 'basics', 'mind', 'passive'] : ['basics', 'mind', 'passive', 'israel'];
  const by = {
    understand: ['basics', 'mind', 'passive', 'israel', 'savings', 'stocks'],
    start: ['basics', 'passive', 'israel', 'mind', 'savings', 'stocks'],
    save: ['basics', 'savings', 'passive', 'mind', 'israel'],
    grow: ['basics', 'savings', 'passive', 'israel', 'mind', 'stocks']
  };
  let o = [...(by[p.goal] || by.start)];
  if (p.know === 2) o = [...o.filter(x => x !== 'basics'), 'basics'];
  return o;
}

// הסבר קצר למה המסלול בנוי כך, בשפה שמתאימה לגיל
export function why(p) {
  if (!p) return '';
  if (p.age === 'kid') return 'מתחילים מקורס שנכתב במיוחד בשבילכם: מה זה כסף, איך חוסכים, ואיך כסף גדל כמו כדור שלג. כל שיעור לוקח 3–4 דקות. אחרי כל שלב יש חידון קצר, ומי שעונה נכון על רוב השאלות עולה מדרגה.';
  if (p.age === 'teen') return p.know === 0
    ? 'קודם יסודות בשפה פשוטה, ואז הצעד הראשון בשוק ההון. מי שמתחיל ללמוד על כסף בגיל שלכם מקבל את המשאב הכי חזק שיש: זמן.'
    : 'אתם כבר יודעים משהו, אז מתחילים מהיסודות של שוק ההון וממשיכים לפסיכולוגיה של משקיעים: הטעויות שכדאי להכיר לפני שיש כסף על השולחן.';
  return ({
    understand: 'בונים הבנה מלמטה למעלה: יסודות, ואז הפסיכולוגיה של ההחלטות, ורק אחר כך המוצרים עצמם.',
    start: 'המסלול הקצר מהבנה לפעולה: יסודות, תיק פאסיבי פשוט, ואז איך פותחים תיק בישראל וקונים בפועל.',
    save: 'כשיש מטרה בעוד כמה שנים, חשוב להבין קודם מה מתאים לטווח קצר ומה לטווח ארוך, ואיפה כדאי לחסוך.',
    grow: 'לעתיד רחוק הכלים הכי חזקים הם פנסיה, השתלמות ותיק פאסיבי. נבין קודם אותם, ואז נעמיק.'
  })[p.goal] + (p.know === 2 ? ' כי כבר יש לכם ניסיון, קורס היסודות עבר לסוף, לחזרה.' : '');
}

// הצעד הבא במסלול: הקורס הראשון שלא נגמר, והשיעור או הבוחן הבא בו
export function nextStep(store, ids) {
  for (const id of ids) {
    const c = COURSES.find(x => x.id === id); if (!c) continue;
    if (!store.canLearn(id)) return { c, href: '#signup', title: 'פותחים חשבון חינם', label: `וממשיכים ל"${c.title}"`, locked: true };
    const nx = store.nextLesson(c); if (!nx) continue;
    if (nx.quiz) return { c, href: `#quiz-${id}-${nx.s}`, title: `בוחן מדרגה ${nx.s + 1}: ${c.steps[nx.s].title}`, label: c.title, quiz: true };
    return { c, href: `#lesson-${id}-${nx.s}-${nx.l}`, title: c.steps[nx.s].lessons[nx.l].t, label: `${c.title} · מדרגה ${nx.s + 1}`, min: c.steps[nx.s].lessons[nx.l].m };
  }
  return null;
}

// כמה שיעורים ובחנים נשארו בקורס
export function remaining(store, c) {
  let n = 0;
  c.steps.forEach((st, s) => { st.lessons.forEach((_, l) => { if (!store.isDone(c.id, s, l)) n++; }); if (!store.stepPassed(c.id, s)) n++; });
  return n;
}

// ---------- עוזר מקומי: מחפש במילון ובשיעורים ----------
// עובד לכל גיל, בלי שרת. מסיר אותיות שימוש בעברית (ה, ו, ב, ל, מ, ש, כ) כדי שגם "המדד" ימצא "מדד".
const clean = w => w.replace(/["'׳״?.,!:;()]/g, '');
const strip = w => w.replace(/^[והבלמשכ]{1,2}(?=[\u05d0-\u05ea]{3,})/, '');
// כל מילה נבדקת כמו שהיא, וגם בלי אותיות השימוש בתחילתה ("מניה" נשארת "מניה", "המדד" נבדק גם כ"מדד")
const words = s => s.split(/\s+/).map(clean).filter(w => w.length >= 2 && !STOP.has(w)).map(w => [...new Set([w, strip(w)])].filter(x => x.length >= 2));
const STOP = new Set(['מה', 'זה', 'איך', 'למה', 'של', 'את', 'אני', 'על', 'עם', 'יש', 'לי', 'כמה', 'הוא', 'היא', 'אם', 'או', 'גם', 'כל', 'לא', 'כן', 'אפשר', 'צריך', 'בכלל', 'אומר', 'זאת', 'מי', 'מתי', 'איפה', 'יותר', 'פחות']);
const plain = h => h.replace(/<[^>]+>/g, ' ');

export function localAnswer(q, kid) {
  const ws = words(q); if (!ws.length) return null;
  // מילה שלמה שווה יותר מחלק ממילה, ומילה ארוכה יותר ממילה קצרה
  const score = text => { const t = ' ' + plain(text) + ' '; return ws.reduce((n, vs) => n + Math.max(0, ...vs.map((w, k) => t.includes(w) ? (w.length > 3 ? 2 : 1) * (k ? 0.8 : 1) + (new RegExp('[\\s"(]' + w + '[\\s,.:;)"]').test(t) ? 1 : 0) : 0)), 0); };
  const flat = ws.flat();
  const terms = GLOSSARY.map(([t, d]) => ({ t, d, s: score(t) * 3 + score(d) + (flat.includes(t) || flat.join(' ').includes(t) && t.includes(' ') ? 10 : 0) }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 2);
  const lessons = [];
  for (const c of COURSES) c.steps.forEach((st, s) => st.lessons.forEach((l, i) => {
    const sc = score(l.t) * 4 + score(l.k) * 2 + score(l.b);
    if (sc > 0) lessons.push({ c, s, i, l, sc: sc * (c.id === 'kids' ? (kid ? 3 : 0.6) : 1) });
  }));
  lessons.sort((a, b) => b.sc - a.sc);
  if (!terms.length && !lessons.length) return null;
  return { terms, lessons: lessons.slice(0, 3) };
}
