// המדריך החכם: Gemini דרך Firebase AI Logic.
// אין מפתח API בקוד: הבקשות עוברות דרך Firebase, ורק משתמשים מחוברים יכולים לשלוח אותן
// (ההגדרה "firebaseAuthRequired" בפרויקט). זמין רק למשתמשים בני 18 ומעלה, בגלל תנאי השימוש של Gemini API.
import { COURSES, TOOLS_META } from './data.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
// מודל מהיר וחכם קודם, ואם הוא עמוס או שנגמרה המכסה, מודל קל וזול יותר
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
export const DAILY = { chat: 30, plan: 6 };

let lib = null, ai = null;
async function boot(app) {
  if (ai) return;
  lib = await import(SDK + 'firebase-ai.js');
  ai = lib.getAI(app, { backend: new lib.GoogleAIBackend() });
}

const RETRY = e => /429|500|503|overload|high demand|quota|exhausted|not found|404|unavailable/i.test(String(e?.message || e) + (e?.code || ''));
async function withModels(cfg, fn) {
  let err;
  for (const model of MODELS) {
    try { return await fn(lib.getGenerativeModel(ai, { model, ...cfg })); }
    catch (e) { err = e; if (!RETRY(e)) break; }
  }
  throw err;
}

// רשימת השיעורים שהמודל יכול להפנות אליהם, בפורמט קצר
const catalog = () => COURSES.map(c => `${c.id}: ${c.title}\n` + c.steps.map((st, s) => st.lessons.map((l, i) => `  lesson-${c.id}-${s}-${i}: ${l.t}`).join('\n')).join('\n')).join('\n');

const RULES = `
- כתבו בעברית פשוטה וחמה, בגוף שני רבים ("אתם"), בלי ז'רגון. מונח מקצועי מסבירים במשפט.
- זה אתר לימודי. לא ממליצים על נייר ערך, קרן, חברה, בית השקעות או מוצר ספציפי לקנייה או למכירה, ולא נותנים ייעוץ השקעות אישי. מסבירים עקרונות, שיקולים ושאלות שכדאי לשאול. בהחלטה כספית מהותית מציינים בקצרה שכדאי להתייעץ עם בעל רישיון.
- לא ממציאים מספרים, חוקים או שיעורי מס. אם לא בטוחים, אומרים את זה ומציעים איפה לבדוק.
- שאלה שלא קשורה לכסף, חיסכון, השקעות או לאתר: עונים במשפט אחד בנימוס ומחזירים לנושא.
- לא מבקשים פרטים אישיים מזהים, ולא חוזרים עליהם.`;

function who(u, path, progress) {
  const ages = { young: '18–30', adult: '31+' };
  const goals = { understand: 'להבין איך זה עובד', start: 'להתחיל להשקיע', save: 'לחסוך למטרה בשנים הקרובות', grow: 'פנסיה ועתיד רחוק' };
  const know = ['מתחיל מאפס', 'יודע קצת', 'כבר משקיע'];
  return `גיל: ${ages[path?.age] || 'לא ידוע'}. ידע: ${know[path?.know] ?? 'לא ידוע'}. מטרה: ${goals[path?.goal] || 'לא צוינה'}. זמן בשבוע: ${path?.time || '?'} דקות.
מטרה במילים שלו: ${u?.profile?.goal || 'לא כתב'}. סכום חודשי שהוא חושב להשקיע: ${u?.profile?.monthly || 'לא ידוע'} ₪. פרופיל סיכון: ${u?.profile?.risk ? u.profile.risk + '% מניות' : 'לא מילא'}.
התקדמות בקורסים: ${progress}`;
}

// ---------- צ'אט ----------
export async function chat(app, { u, path, progress, context, history, text, onText }) {
  await boot(app);
  const systemInstruction = `אתם "המדריך" של מדרגות, אתר בעברית ללימוד השקעות לטווח ארוך בשלבים.
עונים קצר וברור: עד 120 מילים, אלא אם ביקשו פירוט. משפטים קצרים. אפשר רשימה קצרה עם "-" ומילים מודגשות עם **.
${RULES}
- כשיש שיעור באתר שמתאים לשאלה, מפנים אליו בפורמט [[lesson-קורס-מדרגה-שיעור]] בדיוק כפי שמופיע בקטלוג. לכל היותר שתי הפניות.
- אפשר להפנות לסימולטור בפורמט [[tool-מזהה]]. הסימולטורים: ${TOOLS_META.map(t => `${t.id} (${t.t})`).join(', ')}.

על המשתמש:
${who(u, path, progress)}
${context ? `המשתמש שואל מתוך השיעור: ${context}` : ''}

קטלוג השיעורים:
${catalog()}`;
  return withModels({ systemInstruction, generationConfig: { temperature: 0.6, maxOutputTokens: 900 } }, async model => {
    const c = model.startChat({ history: history.map(m => ({ role: m.role, parts: [{ text: m.text }] })) });
    const r = await c.sendMessageStream(text);
    let out = '';
    for await (const ch of r.stream) { const t = ch.text(); if (t) { out += t; onText(out); } }
    if (!out) throw new Error('empty');
    return out;
  });
}

// ---------- תוכנית אישית ----------
export async function smartPlan(app, { u, path, progress, base }) {
  await boot(app);
  const S = lib.Schema;
  const schema = S.object({
    properties: {
      message: S.string({ description: 'פסקה אישית של 2–4 משפטים: למה המסלול הזה מתאים לו, בהתייחס למטרה שלו' }),
      order: S.array({ items: S.enumString({ enum: COURSES.map(c => c.id) }), description: 'מזהי הקורסים בסדר המומלץ, 3 עד 6' }),
      weekly: S.string({ description: 'הצעה לקצב שבועי במשפט אחד, לפי הזמן שיש לו' }),
      tips: S.array({ items: S.string(), description: '3 צעדים מעשיים קטנים לשבועיים הקרובים, משפט כל אחד' })
    }
  });
  const prompt = `בנו מסלול לימוד אישי באתר "מדרגות".
${RULES}

על המשתמש:
${who(u, path, progress)}

הקורסים באתר (מזהה, שם, רמה, תיאור):
${COURSES.filter(c => c.id !== 'kids').map(c => `${c.id} | ${c.title} | ${c.level} | ${c.short}`).join('\n')}

המסלול הבסיסי שהאתר הציע: ${base.join(', ')}. אפשר לשנות את הסדר אם יש סיבה טובה, ולהשמיט קורס שלא רלוונטי.`;
  const res = await withModels({ generationConfig: { temperature: 0.4, responseMimeType: 'application/json', responseSchema: schema } },
    m => m.generateContent(prompt));
  const j = JSON.parse(res.response.text());
  const ids = COURSES.map(c => c.id);
  const order = [...new Set((j.order || []).filter(x => ids.includes(x) && x !== 'kids'))];
  if (order.length < 2) throw new Error('bad plan');
  return { message: String(j.message || '').slice(0, 900), order, weekly: String(j.weekly || '').slice(0, 300), tips: (j.tips || []).slice(0, 3).map(t => String(t).slice(0, 240)), at: Date.now() };
}
