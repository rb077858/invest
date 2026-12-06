import { COURSES, LEVELS, GLOSSARY, BADGES, TRIAL, FREE, TOOLS_META } from './data.js';
import { DAILY } from './ai.js';
import { QUESTIONS, order, why, nextStep, remaining, pace, isKid, isAdult, localAnswer } from './plan.js';
import { store } from './store.js';
import { compoundTool, feesTool, monteCarloTool, timeMachine, fireTool, riskTool, cleanupFigs, growth, ils, short, vt, countTo } from './sims.js';

{
const main = document.getElementById('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => COURSES.find(c => c.id === id);
const lessonCount = c => c.steps.reduce((n, s) => n + s.lessons.length, 0);
const minutes = c => c.steps.reduce((n, s) => n + s.lessons.reduce((m, l) => m + l.m, 0), 0);
const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

const RUN = {
  compound: el => compoundTool(el, () => store.user() && store.award('calc')),
  timemachine: timeMachine,
  montecarlo: el => { let mix = 80; try { mix = +(sessionStorage.getItem('mix') || store.user()?.profile.risk || 80); } catch {} monteCarloTool(el, mix); },
  fees: feesTool,
  fire: fireTool,
  risk: el => riskTool(el, pct => { store.update(u => { u.profile.risk = pct; }); store.award('risk'); toastBadge(); })
};
const TOOLS = TOOLS_META.map(t => ({ ...t, run: RUN[t.id] }));

// ---------- רכיבים ----------
function stairsIcon(color, p = 0, n = 5) {
  const f = Math.round(p * n);
  return `<svg class="stairs" viewBox="0 0 100 60" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<rect x="${100 - (i + 1) * 20}" y="${60 - (i + 1) * 12}" width="${i === n - 1 ? 20 : 19}" height="${(i + 1) * 12}" fill="${i < f ? (color || 'currentColor') : 'currentColor'}" opacity="${i < f ? 1 : .13}"/>`).join('')}</svg>`;
}
function courseCard(c) {
  const p = store.canLearn(c.id) ? store.courseProgress(c) : 0;
  const free = c.id === store.trial() && !store.user();
  return `<a class="ccard" href="#course-${c.id}" style="--c:${c.color}">
    <span class="cc-ix">${stairsIcon(c.color, p)}</span>
    <span class="cc-main"><h3>${c.title}</h3><p>${c.short}</p></span>
    <span class="cc-side">
      <span class="tag ${free ? 'free' : ''}">${free ? 'לנסות בלי הרשמה' : LEVELS[c.level]}</span>
      <span class="meta"><span>${c.steps.length} מדרגות</span><span>${lessonCount(c)} שיעורים</span><span>${minutes(c)} דק׳</span></span>
      ${p ? `<span class="bar"><span style="width:${Math.round(p * 100)}%"></span></span><small class="pct">${Math.round(p * 100)}% הושלמו</small>` : ''}
    </span>
  </a>`;
}
function toast(html) {
  const t = document.createElement('div'); t.className = 'toast'; t.style.bottom = (20 + 84 * document.querySelectorAll('.toast').length) + 'px'; t.innerHTML = html; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3800);
}
function toastBadge() { const b = store.popBadge(); if (b) toast(`<b>תג חדש: ${b.t}</b><span>${b.d}</span>`); }
function needLogin(msg) {
  return `<div class="gate"><p>${msg}</p><div class="row"><a class="btn" href="#signup">הרשמה חינם</a><a class="btn ghost" href="#login">כבר יש לי חשבון</a></div></div>`;
}

// מה רואה מי שאין לו חשבון בקורס נעול: למה, ומה כן פתוח לו
function lockedNote() {
  const t = byId(store.trial());
  return `<div class="gate"><p><b>הקורס הזה נפתח עם חשבון חינם.</b> בלי חשבון אפשר לעבור קורס התנסות אחד במלואו: <a href="#course-${t.id}">${t.title}</a>. חשבון שומר את ההתקדמות, פותח את כל הקורסים ונותן תעודות${isKid(store.path()) ? '' : ' ומדריך חכם'}.</p>
    <div class="row"><a class="btn hot" href="#signup">הרשמה חינם</a><a class="btn ghost" href="#login">כבר יש לי חשבון</a></div></div>`;
}

// ---------- איור הפתיחה: מדרגות שצומחות בריבית דריבית ----------
function heroArt(svg) {
  const rows = growth({ p0: 0, pm: 1000, years: 30, r: 7 });
  const labels = ['קרן ביטחון', 'מדד ראשון', 'הפקדה קבועה', 'איזון', 'שקט נפשי'];
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const n = 10, pad = Math.max(16, W * .04), base = 26, sw = (W - pad * 2) / n, top = 96;
    const max = rows[30].bal; const hOf = i => 18 + (H - base - top - 18) * rows[(i + 1) * 3].bal / max;
    let s = `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="h-bg"/><line x1="0" y1="0" x2="0" y2="6" class="h-ln"/></pattern></defs>`;
    s += `<line x1="0" x2="${W}" y1="${H - base}" y2="${H - base}" class="h-ground"/>`;
    const tops = [];
    for (let i = 0; i < n; i++) {
      const x = W - pad - (i + 1) * sw, h = hOf(i), y = H - base - h;
      tops.push([x + sw / 2, y]);
      s += `<rect x="${x}" y="${y}" width="${sw}" height="${h - base * 0 }" fill="url(#hatch)" class="h-step"/>`;
      s += `<path d="M${x} ${y + h} V${y} H${x + sw}" class="h-edge"/>`;
      if (W >= 640 && i % 2 === 0) s += `<text x="${x + sw / 2}" y="${y - 12}" text-anchor="middle" class="hl">${labels[i / 2]}</text>`;
    }
    const [fx, fy] = tops[n - 1];
    s += `<line x1="${fx}" y1="${fy}" x2="${fx}" y2="${fy - 46}" class="h-pole"/><path d="M${fx} ${fy - 46} l-28 9 l28 9z" class="h-flag"/>`;
    s += `<text x="${Math.max(fx, 84)}" y="${fy - 58}" text-anchor="middle" class="hs">${short(rows[30].bal).replace(' מ׳', ' מיליון')} ₪</text>`;
    const path = tops.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y - 14}`).join(' ');
    const climber = `<g class="climber"><circle r="7" cy="-15" class="h-man"/><path d="M-6 -2 Q0 -12 6 -2 Z" class="h-man"/></g>`;
    if (isReduced()) s += `<g transform="translate(${fx + sw * .25},${fy})">${climber}</g>`;
    else s += `<g>${climber}<animateMotion dur="4.2s" fill="freeze" calcMode="linear" path="${path.replace(/(\d)L/g, '$1 L')}" keyPoints="0;1" keyTimes="0;1"/></g>`;
    svg.innerHTML = s;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg); heroArt.ro = ro;
}

// ---------- עמודים ----------
const V = {};

V.home = () => ({
  html: `
  <section class="hero band">
    <div class="hero-txt">
      <h1>להשקיע צעד אחר צעד, ולראות את הכסף מטפס.</h1>
      <p class="lead">קורסים קצרים בשלבים: כל מדרגה היא שיעור קצר ובוחן, והבאה נפתחת רק כשהבנתם. בלי ז׳רגון, בלי טיפים חמים, עם סימולציות שמראות איך זה מרגיש באמת.</p>
      <div class="hero-cta">${store.path() ? nextCard(store.path()) : `<div class="row"><a class="btn hot" href="#start">לבנות לי מסלול אישי</a><a class="btn line" href="#course-${store.trial()}">לנסות קורס בלי הרשמה</a></div><p class="note">ארבע שאלות, דקה אחת. מתאים מגיל 9.</p>`}</div>
    </div>
    <div class="hero-art"><svg id="hero-svg" role="img" aria-label="מדרגות שגדלות לפי ריבית דריבית: 1,000 ₪ בחודש במשך 30 שנה"></svg>
    <small class="hero-note">כל מדרגה היא 3 שנים של 1,000 ₪ בחודש בתשואה של 7%. חישוב להמחשה.</small></div>
  </section>

  <section class="band ages">
    <h2>לכל גיל יש מדרגה ראשונה</h2>
    <div class="age-grid">
      <a href="#course-kids" style="--c:#b45309"><b>ילדים, 9–12</b><span>מה זה כסף, איך חוסכים לאופניים, ולמה כסף גדל כמו כדור שלג. שיעורים של 3 דקות, בלי הרשמה ובלי מייל.</span><i>לקורס הילדים</i></a>
      <a href="#start" style="--c:#1e4d8c"><b>נוער, 13–17</b><span>הזמן הוא היתרון הכי גדול שלכם. מסלול שמתחיל מהבסיס ומגיע להשקעה פשוטה לטווח ארוך.</span><i>לבנות מסלול</i></a>
      <a href="#start" style="--c:#0b6e3f"><b>מבוגרים</b><span>מתיק ראשון ועד פנסיה וגמל להשקעה, עם מדריך חכם שעונה על שאלות ומתאים לכם את הסדר.</span><i>לבנות מסלול</i></a>
    </div>
  </section>

  <section class="band how">
    <h2>ככה עולים במדרגות</h2>
    <div class="how-grid">
      ${[['שיעור קצר', 'חמש דקות קריאה, דוגמה מספרית ומשימה אחת לביצוע.'], ['בוחן של שתי דקות', '70% ומעלה פותח את המדרגה הבאה. טעיתם? מקבלים הסבר.'], ['סימולציה', 'מרגישים את החומר: משברים, דמי ניהול, ריבית דריבית.'], ['אזור אישי', 'נקודות, תגים, רצף ימים, הערות ותעודת סיום.']]
        .map(([t, d], i) => `<div class="how-i">${stairsIcon('', (i + 1) / 4, 4)}<h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </section>

  <section class="band">
    <div class="sec-h"><h2>הקורסים</h2><a href="#courses">לכל הקורסים</a></div>
    <div class="cgrid">${COURSES.map(courseCard).join('')}</div>
  </section>

  <section class="band dark">
    <div class="sec-h"><h2>מכונת הזמן: הייתם שורדים את 2008?</h2><a href="#tools">לכל הסימולטורים</a></div>
    <p class="lead">שלושים שנה של S&P 500 אמיתי. בתחילת כל שנה אתם מחליטים: נשארים בשוק או בורחים למזומן. מולכם משקיע סבלני שלא נוגע בכלום.</p>
    <div id="home-tm"></div>
  </section>

  <section class="band split2">
    <div>
      <h2>ליווי אישי, בקרוב</h2>
      <p class="lead">מפגשים אחד על אחד לבניית אסטרטגיה, בדיקת תיק ושאלות שלא נכנסות לקורס. נרשמים לרשימת ההמתנה ומקבלים עדיפות בהשקה.</p>
      <a class="btn" href="#mentoring">לפרטים ולרשימת ההמתנה</a>
    </div>
    <div class="tools-mini">${TOOLS.map(t => `<a href="#tool-${t.id}"><b>${t.t}</b><span>${t.d}</span></a>`).join('')}</div>
  </section>`,
  mount() { heroArt(document.getElementById('hero-svg')); timeMachine(document.getElementById('home-tm')); }
});

V.courses = () => ({
  html: `<section class="band">
    <h1>כל הקורסים</h1>
    <div class="filters" role="group" aria-label="סינון לפי רמה">
      ${[['all-x', 'הכול'], ...Object.entries(LEVELS)].map(([k, v], i) => `<button type="button" class="pill ${i ? '' : 'on'}" data-lv="${k}">${v}</button>`).join('')}
      <input id="csearch" type="search" placeholder="חיפוש קורס" aria-label="חיפוש קורס">
    </div>
    <div class="cgrid" id="clist">${COURSES.map(courseCard).join('')}</div>
  </section>`,
  mount() {
    let lv = 'all-x', q = '';
    const apply = () => vt(() => {
      const list = COURSES.filter(c => (lv === 'all-x' || c.level === lv) && (c.title + c.short).includes(q));
      document.getElementById('clist').innerHTML = list.length ? list.map(courseCard).join('') : '<p class="empty">לא נמצא קורס. נסו מילה אחרת.</p>';
    });
    document.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('[data-lv]').forEach(x => x.classList.toggle('on', x === b)); lv = b.dataset.lv; apply();
    }));
    document.getElementById('csearch').addEventListener('input', e => { q = e.target.value.trim(); apply(); });
  }
});

V.course = id => {
  const c = byId(id); if (!c) return V.notfound();
  const u = store.canLearn(c.id); const nx = u ? store.nextLesson(c) : { s: 0, l: 0 };
  const cta = !u ? `<a class="btn hot" href="#signup">לפתוח חשבון חינם ולהתחיל</a>` : !nx ? `<a class="btn hot" href="#cert-${c.id}">לתעודת הסיום</a>`
    : nx.quiz ? `<a class="btn hot" href="#quiz-${c.id}-${nx.s}">לבוחן של מדרגה ${nx.s + 1}</a>`
    : `<a class="btn hot" href="#lesson-${c.id}-${nx.s}-${nx.l}">${u && store.courseProgress(c) ? 'להמשיך מאיפה שעצרתי' : 'להתחיל את הקורס'}</a>`;
  const p = u ? store.courseProgress(c) : 0;
  return { html: `
  <section class="band chead" style="--c:${c.color}">
    <a class="back" href="#courses">כל הקורסים</a>
    <h1>${c.title}</h1><p class="lead">${c.short}</p>
    <p><b>בסוף הקורס:</b> ${c.outcome}</p>
    <div class="row">${cta}<span class="meta light"><span>${LEVELS[c.level]}</span><span>${lessonCount(c)} שיעורים</span><span>${minutes(c)} דקות</span></span></div>
    ${u ? `<div class="bar wide"><span style="width:${Math.round(p * 100)}%"></span></div>` : ''}
  </section>
  <section class="band">
    <h2>המדרגות</h2>
    ${store.isGuestTrial(c.id) ? '<p class="hint">זה קורס ההתנסות שלכם: אפשר לעבור את כולו בלי הרשמה, כולל הבחנים. ההתקדמות נשמרת בדפדפן, ועוברת לחשבון ברגע שנרשמים.</p>' : u ? '' : lockedNote()}
    <ol class="flight" style="--c:${c.color}">
      ${c.steps.map((st, s) => {
        const open = store.stepUnlocked(c.id, s), passed = store.stepPassed(c.id, s), sc = store.quizScore(c.id, s);
        return `<li class="stp ${open ? '' : 'locked'} ${passed ? 'passed' : ''}" style="--i:${s}">
          <div class="stp-h"><span class="stp-n">מדרגה ${s + 1}</span><h3>${st.title}</h3>
          <span class="stp-s">${passed ? `עברתם · ${Math.round(sc * 100)}%` : open ? 'פתוחה' : 'נעולה'}</span></div>
          <ul>${st.lessons.map((l, i) => `<li>${open ? `<a href="#lesson-${c.id}-${s}-${i}">` : '<span>'}<i class="ck ${store.isDone(c.id, s, i) ? 'on' : ''}"></i>${l.t}<small>${l.m} דק׳</small>${open ? '</a>' : '</span>'}</li>`).join('')}
          <li>${open ? `<a href="#quiz-${c.id}-${s}">` : '<span>'}<i class="ck q ${passed ? 'on' : ''}"></i>בוחן המדרגה<small>${st.quiz.length} שאלות</small>${open ? '</a>' : '</span>'}</li></ul>
        </li>`;
      }).join('')}
    </ol>
  </section>` };
};

V.lesson = (id, s, l) => {
  const c = byId(id); s = +s; l = +l; const st = c?.steps[s]; const ls = st?.lessons[l];
  if (!ls) return V.notfound();
  if (!store.stepUnlocked(id, s)) return { html: `<section class="band narrow"><h1>${store.canLearn(id) ? 'המדרגה הזו עוד נעולה' : c.title}</h1>${store.canLearn(id) ? `<p>עברו את הבוחן של מדרגה ${s} כדי לפתוח אותה.</p><a class="btn" href="#course-${id}">חזרה לקורס</a>` : lockedNote()}</section>` };
  const u = store.user(); const can = store.canLearn(id); const key = store.lessonKey(id, s, l);
  const nextHref = l + 1 < st.lessons.length ? `#lesson-${id}-${s}-${l + 1}` : `#quiz-${id}-${s}`;
  const prevHref = l > 0 ? `#lesson-${id}-${s}-${l - 1}` : `#course-${id}`;
  return { html: `
  <section class="band lesson" style="--c:${c.color}">
    <aside class="side">
      <a class="back" href="#course-${id}">${c.title}</a>
      <p class="side-h">מדרגה ${s + 1}: ${st.title}</p>
      <ol>${st.lessons.map((x, i) => `<li class="${i === l ? 'cur' : ''}"><a href="#lesson-${id}-${s}-${i}"><i class="ck ${store.isDone(id, s, i) ? 'on' : ''}"></i>${x.t}</a></li>`).join('')}
      <li><a href="#quiz-${id}-${s}"><i class="ck q ${store.stepPassed(id, s) ? 'on' : ''}"></i>בוחן המדרגה</a></li></ol>
    </aside>
    <article class="body">
      <p class="crumb">שיעור ${l + 1} מתוך ${st.lessons.length} · ${ls.m} דקות</p>
      <h1>${ls.t}</h1>
      <div class="lsn-tools">${'speechSynthesis' in window ? '<button type="button" class="pill" id="say" aria-pressed="false">הקראה בקול</button>' : ''}<a class="pill" href="#ask" id="ask-l">יש לי שאלה על השיעור</a></div>
      <div class="prose">${ls.b}</div>
      <div class="key"><b>השורה התחתונה</b><p>${ls.k}</p></div>
      <div class="task"><b>משימה</b><p>${ls.a}</p></div>
      ${u ? `<label class="notes" for="note"><span>ההערות שלי לשיעור</span><textarea id="note" rows="3" placeholder="מה לקחתי מהשיעור הזה?">${esc(u.notes[key] || '')}</textarea><small id="note-s"></small></label>` : ''}
      <div class="row end">
        <a class="btn ghost" href="${prevHref}">הקודם</a>
        ${can ? `<button class="btn hot" id="done" type="button">${store.isDone(id, s, l) ? 'להמשיך' : 'סיימתי, הלאה'}</button>` : ''}
      </div>
      ${store.path() && can && store.isDone(id, s, l) ? `<p class="hint">המסלול שלכם ממשיך מכאן: <a href="#plan">לראות את המסלול</a>.</p>` : ''}
      ${u ? '' : can ? '<p class="hint guest">הקורס הזה פתוח בלי הרשמה. ההתקדמות נשמרת בדפדפן הזה. <a href="#signup">פתחו חשבון חינם</a> כדי לשמור אותה, לכתוב הערות ולקבל תעודה.</p>' : needLogin('רוצים לשמור התקדמות, לצבור נקודות ולפתוח את המדרגה הבאה? פתחו חשבון חינם. את הקורסים "הצעד הראשון" ו"כסף בגובה העיניים" אפשר לעבור במלואם גם בלי הרשמה.')}
    </article>
  </section>`,
  mount() {
    const d = document.getElementById('done');
    if (d) d.addEventListener('click', () => { store.completeLesson(id, s, l); toastBadge(); speechSynthesis?.cancel?.(); location.hash = nextHref; });
    document.getElementById('ask-l').addEventListener('click', () => { try { sessionStorage.setItem('madregot.ask.ctx', JSON.stringify({ t: ls.t, c: c.title, k: ls.k })); } catch {} });
    const say = document.getElementById('say');
    if (say) say.addEventListener('click', () => {
      const ss = window.speechSynthesis; if (ss.speaking) { ss.cancel(); return; }
      const text = [ls.t, ...[...document.querySelectorAll('.prose p, .prose li')].map(x => x.textContent), 'השורה התחתונה: ' + ls.k].join('. ');
      const ut = new SpeechSynthesisUtterance(text); ut.lang = 'he-IL'; ut.rate = 0.95;
      const v = ss.getVoices().find(x => /^he|^iw/i.test(x.lang)); if (v) ut.voice = v;
      else if (ss.getVoices().length) toast('<b>אין קול בעברית במכשיר הזה</b><span>אפשר להוסיף קול עברי בהגדרות הנגישות של המכשיר.</span>');
      ut.onend = ut.onerror = () => { say.setAttribute('aria-pressed', 'false'); say.textContent = 'הקראה בקול'; };
      say.setAttribute('aria-pressed', 'true'); say.textContent = 'עצירת ההקראה'; ss.speak(ut);
    });
    const n = document.getElementById('note'); let t;
    if (n) n.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { store.update(u => { u.notes[key] = n.value; }); document.getElementById('note-s').textContent = 'נשמר'; }, 400); });
  } };
};

V.quiz = (id, s) => {
  const c = byId(id); s = +s; const st = c?.steps[s]; if (!st) return V.notfound();
  if (!store.canLearn(id)) return { html: `<section class="band narrow"><h1>בוחן מדרגה ${s + 1}</h1>${lockedNote()}</section>` };
  if (!store.stepUnlocked(id, s)) return { html: `<section class="band narrow"><h1>הבוחן עוד נעול</h1><a class="btn" href="#course-${id}">חזרה לקורס</a></section>` };
  if (!store.stepLessonsDone(c, s)) return { html: `<section class="band narrow"><h1>כמעט</h1><p>סיימו קודם את כל השיעורים של המדרגה, ואז הבוחן.</p><a class="btn" href="#course-${id}">לשיעורים</a></section>` };
  return { html: `<section class="band narrow quiz" style="--c:${c.color}"><a class="back" href="#course-${id}">${c.title}</a><div id="qz"></div></section>`,
  mount() {
    const box = document.getElementById('qz'); let i = 0, right = 0, picked = null;
    const q = () => {
      const it = st.quiz[i];
      box.innerHTML = `<p class="crumb">בוחן מדרגה ${s + 1} · שאלה ${i + 1} מתוך ${st.quiz.length}</p>
        <div class="qbar">${st.quiz.map((_, k) => `<span class="${k < i ? 'on' : ''}"></span>`).join('')}</div>
        <h1>${it.q}</h1>
        <div class="answers">${it.o.map((o, k) => `<button type="button" class="ans ${picked === null ? '' : k === it.c ? 'good' : k === picked ? 'bad' : ''}" data-k="${k}" ${picked === null ? '' : 'disabled'}>${o}</button>`).join('')}</div>
        ${picked === null ? '' : `<div class="explain ${picked === it.c ? 'good' : 'bad'}"><b>${picked === it.c ? 'נכון.' : 'לא בדיוק.'}</b> ${it.e}</div>
        <div class="row end"><button class="btn hot" id="qn" type="button">${i + 1 < st.quiz.length ? 'לשאלה הבאה' : 'לתוצאה'}</button></div>`}`;
      box.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { picked = +b.dataset.k; if (picked === it.c) right++; vt(q); }));
      const n = document.getElementById('qn'); if (n) { n.focus({ preventScroll: true }); n.addEventListener('click', () => { i++; picked = null; vt(i < st.quiz.length ? q : end); }); }
    };
    const end = () => {
      const sc = right / st.quiz.length; store.saveQuiz(id, s, sc); toastBadge();
      const pass = sc >= 0.7, last = s + 1 >= c.steps.length;
      box.innerHTML = `<div class="result ${pass ? 'pass' : ''}">
        ${stairsIcon(c.color, pass ? 1 : sc, 5)}
        <h1>${pass ? (last ? 'סיימתם את הקורס.' : `מדרגה ${s + 2} נפתחה.`) : 'עוד קצת.'}</h1>
        <p class="big-n">${right} / ${st.quiz.length}</p>
        <p>${pass ? (last ? 'התעודה מחכה לכם באזור האישי.' : 'הרווחתם 30 נקודות. ממשיכים לטפס.') : 'צריך 70% כדי לעבור. עברו שוב על ההסברים ונסו שוב.'}</p>
        <div class="row">${pass ? (last ? `<a class="btn hot" href="#cert-${id}">לתעודה</a>` : `<a class="btn hot" href="#lesson-${id}-${s + 1}-0">למדרגה הבאה</a>`) : `<button class="btn hot" id="again" type="button">לנסות שוב</button>`}
        <a class="btn ghost" href="#course-${id}">לעמוד הקורס</a></div></div>`;
      const a = document.getElementById('again'); if (a) a.addEventListener('click', () => { i = 0; right = 0; picked = null; vt(q); });
    };
    q();
  } };
};

V.tools = () => ({
  html: `<section class="band"><h1>סימולטורים ומחשבונים</h1><p class="lead">לשחק עם המספרים זו הדרך הכי מהירה להבין אותם. הכול רץ בדפדפן, בלי הרשמה.</p>
  <div class="tgrid">${TOOLS.map(t => `<a class="tcard" href="#tool-${t.id}"><h3>${t.t}</h3><p>${t.d}</p><span class="go">לפתוח</span></a>`).join('')}</div></section>`
});
V.tool = id => {
  const t = TOOLS.find(x => x.id === id); if (!t) return V.notfound();
  return { html: `<section class="band"><a class="back" href="#tools">כל הסימולטורים</a><h1>${t.t}</h1><p class="lead">${t.d}</p><div id="tool"></div>
    <nav class="tnav" aria-label="סימולטורים נוספים">${TOOLS.filter(x => x.id !== id).map(x => `<a href="#tool-${x.id}">${x.t}</a>`).join('')}</nav></section>`,
    mount() { t.run(document.getElementById('tool')); } };
};

V.mentoring = () => ({
  html: `<section class="band split2 ment">
    <div>
      <h1>ליווי אישי</h1>
      <p class="lead">הקורסים נותנים את הידע. הליווי עוזר להפוך אותו לתוכנית שלכם: עם המספרים שלכם, המטרות שלכם והשאלות שמעסיקות אתכם.</p>
      <ul class="plans">
        <li><b>שיחת התאמה</b><span>חצי שעה כדי להבין איפה אתם עומדים ואיזה מסלול מתאים לכם.</span></li>
        <li><b>מסלול ליווי בשלבים</b><span>מפגשים לאורך כמה שבועות, משימות בין מפגש למפגש, ומשוב על אסטרטגיית ההשקעה שכתבתם.</span></li>
        <li><b>בדיקת תיק שנתית</b><span>פנסיה, השתלמות ותיק עצמאי: דמי ניהול, מסלולים ואיזון.</span></li>
      </ul>
      <p class="note">השירות בהקמה. המחירים והמועדים יפורסמו עם ההשקה. הליווי הוא לימודי ואינו ייעוץ השקעות אישי.</p>
    </div>
    <form class="card form" id="wl">
      <h2>הצטרפות לרשימת ההמתנה</h2>
      <label class="fld" for="wl-n"><span>שם</span><input id="wl-n" required value="${esc(store.user()?.name || '')}"></label>
      <label class="fld" for="wl-e"><span>מייל</span><input id="wl-e" type="email" required value="${esc(store.user()?.email || '')}"></label>
      <label class="fld" for="wl-g"><span>מה הכי חשוב לכם לפתור?</span><textarea id="wl-g" rows="3"></textarea></label>
      <button class="btn hot" type="submit">להצטרף</button>
      <p id="wl-m" class="note" role="status"></p>
    </form>
  </section>`,
  mount() {
    document.getElementById('wl').addEventListener('submit', e => {
      e.preventDefault();
      const btn = e.target.querySelector('button'), msg = document.getElementById('wl-m'); btn.disabled = true;
      store.waitlist({ name: document.getElementById('wl-n').value, email: document.getElementById('wl-e').value, goal: document.getElementById('wl-g').value })
        .then(() => { msg.textContent = store.mode === 'firebase' ? 'נרשמתם. נחזור אליכם לפני ההשקה.' : 'הפרטים נשמרו. במצב ההדגמה ההרשמה נשמרת בדפדפן הזה בלבד.'; })
        .catch(() => { msg.textContent = 'השמירה נכשלה. נסו שוב.'; btn.disabled = false; });
    });
  }
});

V.glossary = () => ({
  html: `<section class="band narrow"><h1>מילון מונחים</h1><input id="gq" type="search" placeholder="חיפוש מונח" aria-label="חיפוש מונח">
    <dl class="gloss" id="gl"></dl></section>`,
  mount() {
    const r = q => { const l = GLOSSARY.filter(([t, d]) => (t + d).includes(q)); document.getElementById('gl').innerHTML = l.length ? l.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('') : '<p class="empty">אין תוצאה.</p>'; };
    document.getElementById('gq').addEventListener('input', e => r(e.target.value.trim())); r('');
  }
});

V.about = () => ({
  html: `<section class="band narrow prose-page"><h1>על מדרגות</h1>
  <p class="lead">מדרגות היא פלטפורמת לימוד להשקעות לטווח ארוך בשוק ההון, בעברית, לאנשים שאין להם זמן או סבלנות לז׳רגון.</p>
  <h2>העקרונות שלנו</h2>
  <ul><li><b>צעד אחד בכל פעם.</b> כל שיעור קצר, וכל מדרגה נפתחת רק כשהקודמת ברורה.</li><li><b>פשוט, זול, ארוך.</b> הבסיס הוא השקעה פאסיבית במדדים רחבים, עלות נמוכה וסבלנות.</li><li><b>להרגיש את זה.</b> סימולציות של משברים ושל ריבית דריבית מלמדות יותר מעוד פסקה.</li><li><b>בלי למכור לכם מוצר.</b> אנחנו לא ממליצים על ניירות ערך ספציפיים.</li></ul>
  <h2>גילוי נאות</h2>
  <p>התוכן באתר הוא לימודי וכללי בלבד, ואינו מהווה ייעוץ השקעות, שיווק השקעות או ייעוץ מס המותאם לנתוניו ולצרכיו של כל אדם. כל השקעה כרוכה בסיכון, ותשואות עבר אינן מבטיחות תשואות בעתיד. לפני החלטה מהותית מומלץ להתייעץ עם בעל רישיון.</p>
  <h2>על הגרסה הזו</h2>
  <p>${store.mode === 'firebase' ? 'החשבונות, ההתקדמות וההערות נשמרים בענן ומסונכרנים בין מכשירים.' : 'מצב הדגמה: החשבונות, ההתקדמות וההערות נשמרים בדפדפן שבו נרשמתם.'} תשלומים וליווי אישי יתווספו בהמשך.</p></section>`
});

V.signup = () => authView(true);
// אחרי השאלון: הצעה חכמה לפתוח חשבון, מותאמת לתשובות
V.join = () => {
  const p = store.path(); if (!p) return { html: '', mount() { location.hash = 'start'; } };
  if (store.user()) return { html: '', mount() { location.hash = 'plan'; } };
  const ids = order(p), list = ids.map(byId).filter(Boolean), t = byId(store.trial());
  const lessons = list.reduce((n, c) => n + lessonCount(c), 0), weeks = Math.max(1, Math.ceil(list.reduce((n, c) => n + remaining(store, c), 0) / pace(p)));
  const kid = p.age === 'kid', teen = p.age === 'teen';
    const perks = [
    [`${list.length} קורסים, ${lessons} שיעורים`, `כל המסלול שבנינו לכם נפתח, לפי הסדר: ${list.slice(0, 3).map(c => c.title.split(':')[0]).join(', ')}${list.length > 3 ? ' ועוד' : ''}.`],
    ['ההתקדמות נשמרת', 'בטלפון, במחשב ובכל מכשיר. ממשיכים בדיוק מאיפה שעצרתם.'],
    ...(isAdult(p) ? [['מדריך חכם אישי', 'עונה על שאלות במילים שלכם ומסדר לכם את המסלול לפי המטרה.']] : []),
    ['תעודה, נקודות ותגים', kid ? 'על כל קורס שמסיימים מקבלים תעודה עם השם שלכם.' : 'תעודת סיום לכל קורס, ורצף ימים שעוזר להתמיד.']
  ];
  const aside = `<div class="join-pitch">
    <p class="crumb">המסלול שלכם מוכן</p>
    <h1>${kid ? 'יופי! עכשיו שומרים את המסלול.' : `${list.length} קורסים, בערך ${weeks} שבועות, ואתם שם.`}</h1>
    <p class="lead">${kid || teen ? 'כדי לשמור את המסלול ולפתוח את כל המדרגות צריך חשבון. ' + (kid ? '<b>בקשו מאחד ההורים לפתוח אותו איתכם</b>, עם המייל שלו.' : 'זה חינם, ואפשר להירשם עם Google.') : 'חשבון חינם שומר את המסלול ופותח את כל הקורסים. לוקח חצי דקה.'}</p>
  </div>`;
  const tail = `<div class="join-more"><ul class="perks">${perks.map(([b, d]) => `<li><b>${b}</b><span>${d}</span></li>`).join('')}</ul>
    <p class="note">עוד לא? אפשר להתחיל בלי חשבון ב<a href="#course-${t.id}">${t.title}</a>, וכל מה שתעשו יעבור לחשבון כשתירשמו.</p></div>`;
  return authView(true, { after: 'plan', aside, tail, head: `<h2>${kid ? 'פתיחת חשבון (עם ההורים)' : 'פתיחת חשבון חינם'}</h2>` });
};
V.login = () => authView(false);
function authView(isNew, o = {}) {
  const after = o.after || (store.path() ? 'plan' : 'me');
  if (store.user()) return { html: '', mount() { location.hash = after; } };
  return { html: `<section class="band auth ${o.aside ? 'split2 join' : ''}">${o.aside || ''}
    <form class="card form" id="af">
      ${o.head || `<h1>${isNew ? 'פותחים חשבון' : 'שמחים לראות אתכם שוב'}</h1>`}
      ${isNew ? '<label class="fld" for="a-n"><span>שם</span><input id="a-n" required autocomplete="name"></label>' : ''}
      <label class="fld" for="a-e"><span>מייל</span><input id="a-e" type="email" required autocomplete="email"></label>
      <label class="fld" for="a-p"><span>סיסמה</span><input id="a-p" type="password" required minlength="6" autocomplete="${isNew ? 'new-password' : 'current-password'}"></label>
      <p class="err" id="a-err" role="alert"></p>
      <button class="btn hot" type="submit">${isNew ? 'להתחיל ללמוד' : 'כניסה'}</button>
      ${store.mode === 'firebase' ? `<div class="or"><span>או</span></div><button class="btn ghost gbtn" type="button" id="a-g"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffc107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#ff3d00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4caf50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976d2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>המשך עם Google</button>` : ''}
      ${!isNew && store.mode === 'firebase' ? '<button class="linkbtn" type="button" id="a-f">שכחתי סיסמה</button>' : ''}
      <p class="alt">${isNew ? 'כבר יש לכם חשבון? <a href="#login">כניסה</a>' : 'עוד אין חשבון? <a href="#signup">הרשמה חינם</a>'}</p>
      ${store.mode === 'firebase' ? '' : '<p class="note">מצב הדגמה: החשבון נשמר בדפדפן הזה בלבד.</p>'}
    </form>${o.tail || ''}</section>`,
  mount() {
    document.getElementById('af').addEventListener('submit', async e => {
      e.preventDefault(); const err = document.getElementById('a-err'); err.textContent = '';
      try {
        const em = document.getElementById('a-e').value, pw = document.getElementById('a-p').value;
        if (isNew) await store.register(document.getElementById('a-n').value, em, pw); else await store.login(em, pw);
        location.hash = after; route();
      } catch (x) { err.textContent = x.message; }
    });
    const g = document.getElementById('a-g');
    if (g) g.addEventListener('click', async () => { const err = document.getElementById('a-err'); err.textContent = ''; try { await store.google(); location.hash = after; route(); } catch (x) { err.textContent = x.message; } });
    const f = document.getElementById('a-f');
    if (f) f.addEventListener('click', async () => {
      const err = document.getElementById('a-err'), em = document.getElementById('a-e').value;
      if (!em) { err.textContent = 'כתבו את המייל שלכם ואז לחצו שוב על "שכחתי סיסמה".'; return; }
      try { await store.resetPassword(em); err.textContent = ''; toast('<b>שלחנו מייל לאיפוס הסיסמה</b>'); } catch (x) { err.textContent = x.message; }
    });
  } };
}

V.me = () => {
  const u = store.user(); if (!u) return { html: `<section class="band narrow"><h1>האזור האישי</h1>${needLogin('כאן תראו את ההתקדמות, התגים, ההערות והתעודות שלכם.')}</section>` };
  const rk = store.rank(u.xp), stk = store.streak(u);
  const pr = rk.to ? (u.xp - rk.from) / (rk.to - rk.from) : 1;
  const started = COURSES.filter(c => store.courseProgress(c) > 0);
  const cont = started.find(c => store.nextLesson(c)) || COURSES.find(c => store.nextLesson(c));
  const nx = cont && store.nextLesson(cont);
  const contHref = nx ? (nx.quiz ? `#quiz-${cont.id}-${nx.s}` : `#lesson-${cont.id}-${nx.s}-${nx.l}`) : '#courses';
  const contTitle = nx ? (nx.quiz ? `בוחן מדרגה ${nx.s + 1}` : cont.steps[nx.s].lessons[nx.l].t) : '';
  const days = new Set(u.days); const cells = []; const d0 = new Date(); d0.setDate(d0.getDate() - 7 * 12 + 1);
  for (let k = 0; k < 84; k++) { const d = new Date(d0); d.setDate(d0.getDate() + k); const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; cells.push(days.has(f)); }
  const notes = Object.entries(u.notes).filter(([, v]) => v.trim());
  const R = 54, C = 2 * Math.PI * R;
  return { html: `
  <section class="band me-top">
    <div class="me-hi">
      <h1>היי ${esc(u.name)}</h1>
      <p class="lead">${rk.nextName ? `עוד ${rk.to - u.xp} נקודות לדרגת "${rk.nextName}".` : 'הגעתם לפסגה. כל הכבוד.'}</p>
      ${store.path() ? nextCard(store.path()) + '<p><a href="#plan">למסלול המלא</a></p>' : cont && nx ? `<a class="cont" href="${contHref}" style="--c:${cont.color}"><small>להמשיך מאיפה שעצרתם</small><b>${contTitle}</b><span>${cont.title}</span></a>` : `<a class="cont" href="#courses"><small>מה עכשיו?</small><b>${started.length ? 'סיימתם הכול. אולי סימולציה?' : 'בחרו קורס ראשון'}</b></a>`}
    </div>
    <div class="ring"><svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="${R}" class="rbg"/><circle cx="70" cy="70" r="${R}" class="rfg" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - pr)}"/></svg>
      <div><b data-count="${u.xp}">0</b><small>נקודות</small><span>${rk.name}</span></div></div>
    <div class="stats">
      <div><b data-count="${stk}">0</b><small>ימים ברצף</small></div>
      <div><b data-count="${Object.keys(u.done).length}">0</b><small>שיעורים</small></div>
      <div><b data-count="${COURSES.filter(c => store.courseDone(c)).length}">0</b><small>קורסים הושלמו</small></div>
    </div>
  </section>
  <section class="band me-grid">
    <div class="card"><h2>הקורסים שלי</h2>
      <ul class="myc">${COURSES.map(c => { const p = store.courseProgress(c); return `<li><a href="#course-${c.id}" style="--c:${c.color}"><span>${c.title}</span><div class="bar"><span style="width:${Math.round(p * 100)}%"></span></div><small>${Math.round(p * 100)}%</small></a>${store.courseDone(c) ? `<a class="cert-l" href="#cert-${c.id}">תעודה</a>` : ''}</li>`; }).join('')}</ul>
    </div>
    <div class="card"><h2>פעילות ב-12 השבועות האחרונים</h2>
      <div class="heat" aria-label="ימי למידה">${cells.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>
      <h2>תגים</h2>
      <div class="badges">${BADGES.map(b => `<div class="bdg ${u.badges[b.id] ? 'on' : ''}" title="${b.d}">${stairsIcon('', u.badges[b.id] ? 1 : 0, 3)}<b>${b.t}</b><small>${b.d}</small></div>`).join('')}</div>
    </div>
    <div class="card"><h2>ההערות שלי</h2>
      ${notes.length ? `<ul class="notes-l">${notes.map(([k, v]) => { const [cid, s, l] = k.split('-'); const c = byId(cid); const ls = c?.steps[+s]?.lessons[+l]; return ls ? `<li><a href="#lesson-${k}">${ls.t}</a><p>${esc(v)}</p></li>` : ''; }).join('')}</ul>` : '<p class="empty">עוד אין הערות. בכל שיעור יש מקום לכתוב מה לקחתם ממנו.</p>'}
    </div>
    <form class="card form" id="pf"><h2>הפרופיל שלי</h2>
      <label class="fld" for="p-n"><span>שם</span><input id="p-n" value="${esc(u.name)}"></label>
      <label class="fld" for="p-g"><span>המטרה שלי</span><input id="p-g" value="${esc(u.profile.goal)}" placeholder="למשל: הון עצמי לדירה בעוד 8 שנים"></label>
      <label class="fld" for="p-m"><span>סכום חודשי להשקעה</span><span class="inp"><input id="p-m" type="number" min="0" step="100" value="${+u.profile.monthly || 0}"><i>₪</i></span></label>
      <p class="mrow"><span>פרופיל סיכון</span><span>${u.profile.risk ? `${u.profile.risk}% מניות` : '<a href="#tool-risk">למלא שאלון</a>'}</span></p>
      ${u.profile.monthly ? `<p class="mrow"><span>${ils(u.profile.monthly)} בחודש ל-20 שנה ב-6%</span><b>${ils(growth({ p0: 0, pm: +u.profile.monthly, years: 20, r: 6 })[20].bal)}</b></p>` : ''}
      <div class="row"><button class="btn" type="submit">שמירה</button><span id="pf-s" class="note" role="status"></span></div>
      <div class="row danger"><button class="btn ghost" type="button" id="lo">התנתקות</button><button class="btn ghost" type="button" id="rs">איפוס התקדמות</button><button class="linkbtn del-l" type="button" id="del">מחיקת החשבון</button></div>
      <div id="rs-c" hidden class="confirm"><p>למחוק את כל ההתקדמות, הנקודות והתגים? אי אפשר לבטל.</p><button class="btn hot" type="button" id="rs-y">כן, לאפס</button><button class="btn ghost" type="button" id="rs-n">ביטול</button></div>
      <div id="del-c" hidden class="confirm">
        <p><b>למחוק את החשבון לצמיתות?</b> יימחקו השם, המייל, ההתקדמות, ההערות, התגים, התעודות, המסלול וההרשמה לרשימת ההמתנה. אי אפשר לשחזר.</p>
        ${store.provider() === 'password' || (store.provider() === 'local' && u.pass) ? '<label class="fld" for="del-p"><span>כדי לאשר, כתבו את הסיסמה</span><input id="del-p" type="password" autocomplete="current-password"></label>' : store.provider() === 'google' ? '<p class="note">כדי לאשר, ייפתח חלון של Google להתחברות מחדש.</p>' : ''}
        <p class="err" id="del-e" role="alert"></p>
        <button class="btn danger-btn" type="button" id="del-y">כן, למחוק את החשבון</button><button class="btn ghost" type="button" id="del-n">ביטול</button>
      </div>
    </form>
  </section>`,
  mount() {
    requestAnimationFrame(() => requestAnimationFrame(() => { const r = document.querySelector('.rfg'); if (r) r.setAttribute('stroke-dashoffset', r.dataset.to); }));
    document.querySelectorAll('[data-count]').forEach(b => countTo(b, +b.dataset.count, v => String(Math.round(v)), 900));
    document.getElementById('pf').addEventListener('submit', e => {
      e.preventDefault();
      store.update(u => { u.name = document.getElementById('p-n').value.trim() || u.name; u.profile.goal = document.getElementById('p-g').value; u.profile.monthly = +document.getElementById('p-m').value || 0; });
      route();
      toast('<b>הפרופיל נשמר</b>');
    });
    document.getElementById('lo').addEventListener('click', () => { store.logout().then(() => { location.hash = ''; route(); }); });
    document.getElementById('rs').addEventListener('click', () => { vt(() => { document.getElementById('rs-c').hidden = false; }); });
    document.getElementById('rs-n').addEventListener('click', () => { vt(() => { document.getElementById('rs-c').hidden = true; }); });
    document.getElementById('rs-y').addEventListener('click', () => { store.resetProgress(); route(); });
    document.getElementById('del').addEventListener('click', () => { vt(() => { document.getElementById('del-c').hidden = false; }); document.getElementById('del-p')?.focus(); });
    document.getElementById('del-n').addEventListener('click', () => { vt(() => { document.getElementById('del-c').hidden = true; }); });
    document.getElementById('del-y').addEventListener('click', async e => {
      const btn = e.currentTarget, err = document.getElementById('del-e'); err.textContent = ''; btn.disabled = true; btn.textContent = 'מוחקים…';
      try { await store.deleteAccount(document.getElementById('del-p')?.value); location.hash = ''; route(); toast('<b>החשבון נמחק</b><span>כל המידע שלכם הוסר. תמיד אפשר לחזור.</span>'); }
      catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'כן, למחוק את החשבון'; }
    });
  } };
};

V.cert = id => {
  const c = byId(id); const u = store.user(); if (!c) return V.notfound();
  if (!u && store.isGuestTrial(id) && store.courseDone(c)) return { html: `<section class="band narrow"><h1>סיימתם את קורס ההתנסות</h1><p>כדי לקבל תעודה עם השם שלכם ולשמור את ההתקדמות, פתחו חשבון חינם. כל מה שעשיתם עד עכשיו יעבור אליו.</p><div class="row"><a class="btn hot" href="#signup">פתיחת חשבון</a><a class="btn ghost" href="#login">כבר יש לי חשבון</a></div></section>` };
  if (!u || !store.courseDone(c)) return { html: `<section class="band narrow"><h1>התעודה מחכה בסוף הקורס</h1><p>עברו את כל הבחנים של "${c.title}" כדי לקבל אותה.</p><a class="btn" href="#course-${id}">לקורס</a></section>` };
  const t = new Date(u.badges['done-' + id] || Date.now());
  return { html: `<section class="band"><div class="cert" style="--c:${c.color}">
    ${stairsIcon(c.color, 1, 6)}
    <p>תעודת סיום</p><h1>${esc(u.name)}</h1><p>השלימו בהצלחה את כל מדרגות הקורס</p><h2>${c.title}</h2>
    <p class="cdate">${t.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })} · מדרגות</p></div>
    <div class="row center"><button class="btn" id="pr" type="button">הדפסה</button><a class="btn ghost" href="#me">לאזור האישי</a></div></section>`,
    mount() { document.getElementById('pr').addEventListener('click', () => { try { window.print(); } catch {} }); } };
};

V.notfound = () => ({ html: `<section class="band narrow"><h1>הדף לא נמצא</h1><p>אולי המדרגה זזה. נחזור להתחלה?</p><a class="btn" href="#">לדף הבית</a></section>` });

// ---------- המסלול האישי ----------
const AGE_LABEL = { kid: '9–12', teen: '13–17', young: '18–30', adult: '31+' };
function nextCard(p, big) {
  const ids = order(p); const n = nextStep(store, ids);
  if (!n) return `<div class="next done"><small>המסלול הושלם</small><b>סיימתם את כל המסלול. כל הכבוד!</b><a class="btn" href="#courses">לקורסים נוספים</a></div>`;
  return `<a class="next ${big ? 'big' : ''}" href="${n.href}" style="--c:${n.c.color}">
    <small>${isKid(p) ? 'מה עושים עכשיו?' : 'הצעד הבא שלכם'}</small>
    <b>${n.title}</b><span>${n.label}${n.min ? ` · ${n.min} דקות` : n.quiz ? ' · 2 דקות' : ''}</span>
    <i class="go-arrow" aria-hidden="true">←</i></a>`;
}

V.start = () => ({
  html: `<section class="band narrow start"><p class="crumb">המסלול שלי · דקה אחת</p><div id="sq"></div></section>`,
  mount() {
    const box = document.getElementById('sq'); const a = { ...(store.path() || {}) }; let i = 0;
    const show = () => {
      const q = QUESTIONS[i]; const opts = (a.age === 'kid' && q.kid) || q.o;
      box.innerHTML = `<div class="qbar">${QUESTIONS.map((_, k) => `<span class="${k <= i ? 'on' : ''}"></span>`).join('')}</div>
        <h1>${q.q}</h1>
        ${i === 0 ? '<p class="lead">כדי להתאים לכם מסלול. ילדים מגיל 9 מוזמנים, לבד או עם ההורים.</p>' : ''}
        <div class="answers big">${opts.map(([v, t]) => `<button type="button" class="ans ${a[q.id] === v ? 'sel' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
        <div class="row">${i ? '<button class="linkbtn" type="button" id="sq-b">חזרה לשאלה הקודמת</button>' : ''}</div>`;
      box.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
        const raw = b.dataset.v; a[q.id] = typeof opts[0][0] === 'number' ? +raw : raw;
        if (q.id === 'age' && a.age === 'kid' && !['save', 'understand', 'start'].includes(a.goal)) delete a.goal;
        if (i + 1 < QUESTIONS.length) { i++; document.documentElement.dataset.dir = 'fwd'; vt(show); }
        else { store.setPath({ age: a.age, know: a.know, goal: a.goal, time: a.time, at: Date.now() }); location.hash = store.user() ? 'plan' : 'join'; }
      }));
      const back = document.getElementById('sq-b'); if (back) back.addEventListener('click', () => { i--; document.documentElement.dataset.dir = 'back'; vt(show); });
      box.querySelector('.ans')?.focus({ preventScroll: true });
    };
    show();
  }
});

V.plan = () => {
  const p = store.path(); const u = store.user();
  if (!p) return { html: `<section class="band narrow"><h1>המסלול שלי</h1><p class="lead">ארבע שאלות קצרות, ומקבלים מסלול לימוד שמתאים לגיל, למטרה ולזמן שיש לכם. בסוף כל שיעור תדעו בדיוק מה הצעד הבא.</p><a class="btn hot" href="#start">לבנות לי מסלול</a></section>` };
  const ai = isAdult(p) && u?.profile.aiPlan; const ids = ai ? ai.order : order(p);
  const per = pace(p);
  const list = ids.map(id => byId(id)).filter(Boolean);
  const total = list.reduce((n, c) => n + remaining(store, c), 0);
  const weeks = Math.max(1, Math.ceil(total / per));
  const canAI = isAdult(p) && store.mode === 'firebase';
  return { html: `
  <section class="band plan-top">
    <div>
      <p class="crumb">המסלול ${u ? 'של ' + esc(u.name) : 'שלכם'} · גיל ${AGE_LABEL[p.age]} · ${p.time} דקות בשבוע</p>
      <h1>${isKid(p) && p.age === 'kid' ? 'המסלול שלכם מוכן!' : 'המסלול שלכם'}</h1>
      <p class="lead">${ai ? esc(ai.message) : why(p)}</p>
      ${nextCard(p, true)}
      ${u ? '' : `<p class="save-plan">המסלול שמור רק בדפדפן הזה. <a href="#join">פותחים חשבון חינם</a> ושומרים אותו, ונפתחים כל הקורסים.</p>`}
      <p class="note">${total ? `בקצב של ${per} שיעורים בשבוע, בערך ${weeks} ${weeks === 1 ? 'שבוע' : 'שבועות'} עד סוף המסלול.` : ''} ${ai?.weekly ? esc(ai.weekly) : ''}</p>
    </div>
  </section>
  <section class="band">
    <h2>${isKid(p) ? 'המדרגות שלכם' : 'הקורסים במסלול, לפי הסדר'}</h2>
    <ol class="route">${list.map((c, k) => { const pr = store.canLearn(c.id) ? store.courseProgress(c) : 0; const left = remaining(store, c);
      return `<li style="--c:${c.color}"><span class="rn">${k + 1}</span><a href="#course-${c.id}"><b>${c.title}</b><small>${c.short}</small>
        <span class="bar"><span style="width:${Math.round(pr * 100)}%"></span></span>
        <small class="pct">${pr >= 1 ? 'הושלם' : `${Math.round(pr * 100)}% · עוד ${left} שיעורים ובחנים`}${!store.canLearn(c.id) ? ' · דורש חשבון חינם' : ''}</small></a></li>`; }).join('')}</ol>
  </section>
  ${canAI ? `<section class="band split2 smart">
    <div><h2>התאמה חכמה</h2>
      <p>המדריך החכם (Gemini) קורא את התשובות, את המטרה שכתבתם בפרופיל ואת ההתקדמות, ומסדר לכם את המסלול מחדש עם הסבר אישי ושלושה צעדים לשבועיים הקרובים.</p>
      ${u ? `<button class="btn hot" type="button" id="ai-plan">${ai ? 'לעדכן את ההתאמה' : 'להתאים לי את המסלול'}</button><p class="note" id="ai-m" role="status"></p>` : needLogin('ההתאמה החכמה זמינה למשתמשים רשומים. ההרשמה חינם, והמסלול שבניתם יעבור איתכם.')}
    </div>
    <div>${ai?.tips?.length ? `<h3>הצעדים לשבועיים הקרובים</h3><ol class="tips">${ai.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : `<h3>אפשר גם לשאול</h3><p>יש שאלה שלא כתובה בשיעורים? <a href="#ask">שאלו את המדריך</a>.</p>`}</div>
  </section>` : ''}
  ${isKid(p) ? `<section class="band split2 kidnote"><div><h2>להורים</h2><p>הקורס לילדים פתוח בלי הרשמה ובלי מייל. ההתקדמות נשמרת בדפדפן. מומלץ לעבור יחד על המשימות שבסוף כל שיעור: הן בנויות לשיחה קצרה בבית.</p></div>
    <div><h3>רוצים לשאול משהו?</h3><p>ב<a href="#ask">מדריך</a> אפשר לחפש כל מילה שלא הבנתם, ולקבל הסבר והפניה לשיעור.</p></div></section>` : ''}
  <section class="band narrow"><div class="row"><a class="btn ghost" href="#start">לשנות את התשובות</a><a class="btn ghost" href="#courses">לכל הקורסים</a></div></section>`,
  mount() {
    const b = document.getElementById('ai-plan'); if (!b) return;
    b.addEventListener('click', async () => {
      const m = document.getElementById('ai-m');
      if (store.aiLeft('plan', DAILY.plan) <= 0) { m.textContent = 'הגעתם למכסה היומית של התאמות. נסו שוב מחר.'; return; }
      b.disabled = true; b.classList.add('loading'); m.textContent = 'המדריך חושב על המסלול שלכם…';
      try {
        const { smartPlan } = await import('./ai.js');
        const res = await smartPlan(store.app(), { u: store.user(), path: p, progress: progressText(), base: order(p) });
        store.aiUse('plan'); store.update(x => { x.profile.aiPlan = res; }); route();
      } catch (e) { console.error(e); b.disabled = false; b.classList.remove('loading'); m.textContent = aiErr(e); }
    });
  } };
};
const progressText = () => COURSES.filter(c => store.canLearn(c.id) && store.courseProgress(c) > 0).map(c => `${c.title} ${Math.round(store.courseProgress(c) * 100)}%`).join(', ') || 'עוד לא התחיל';
const aiErr = e => /auth|permission|403|401/i.test(String(e?.message || e)) ? 'המדריך החכם לא זמין כרגע לחשבון הזה. נסו להתחבר מחדש.'
  : /quota|429|exhausted/i.test(String(e?.message || e)) ? 'המדריך החכם עמוס מאוד היום. נסו שוב מאוחר יותר.' : 'לא הצלחנו לקבל תשובה כרגע. נסו שוב בעוד רגע.';

// ---------- שאלו את המדריך ----------
// טקסט מהמודל: מבריחים HTML, ואז מאפשרים רק הדגשה, רשימות והפניות לשיעורים ולסימולטורים
function md(t) {
  const link = (m, c, s, l, tool) => {
    if (tool) { const x = TOOLS_META.find(y => y.id === tool); return x ? `<a class="ref" href="#tool-${tool}">${x.t}</a>` : ''; }
    const ls = byId(c)?.steps[+s]?.lessons[+l]; return ls ? `<a class="ref" href="#lesson-${c}-${s}-${l}">${ls.t}</a>` : '';
  };
  const lines = esc(t).replace(/\[\[\s*(?:lesson-(\w+)-(\d+)-(\d+)|tool-(\w+))\s*\]\]/g, (m, c, s, l, tool) => link(m, c, s, l, tool))
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
  let h = '', inList = false;
  for (const raw of lines) {
    const ln = raw.trim(); const li = ln.match(/^(?:[-*•]|\d+[.)])\s+(.*)/);
    if (li) { if (!inList) { h += '<ul>'; inList = true; } h += `<li>${li[1]}</li>`; continue; }
    if (inList) { h += '</ul>'; inList = false; }
    if (ln) h += `<p>${ln.replace(/^#+\s*/, '')}</p>`;
  }
  return h + (inList ? '</ul>' : '');
}
function localReply(q, kid) {
  const r = localAnswer(q, kid);
  if (!r) return `<p>${kid ? 'לא מצאתי את זה במילון שלנו. נסו לכתוב מילה אחת, למשל "מניה" או "חיסכון".' : 'לא מצאתי תשובה במילון ובשיעורים. נסו מילת מפתח אחת, למשל "מדד" או "דמי ניהול".'}</p>`;
  return (r.terms.length ? r.terms.map(x => `<p><b>${x.t}:</b> ${x.d}</p>`).join('') : '')
    + (r.lessons.length ? `<p>${kid ? 'שיעורים שמסבירים את זה:' : 'שיעורים שיכולים לעזור:'}</p><ul>${r.lessons.map(x => `<li><a class="ref" href="#lesson-${x.c.id}-${x.s}-${x.i}">${x.l.t}</a> <small>${x.c.title}</small></li>`).join('')}</ul>` : '');
}
const ASK_KEY = 'madregot.ask';
// גיל לצורך המדריך החכם: מהשאלון, ואם לא מילאו אותו, מהתשובה הקצרה בצ'אט
function aiAge(u) {
  const p = store.path(); if (p) return isAdult(p) ? 'adult' : 'minor';
  const a = u?.profile?.adult; return a === true ? 'adult' : a === false ? 'minor' : null;
}
V.ask = () => {
  const p = store.path(), u = store.user(), fbOn = store.mode === 'firebase', age = aiAge(u);
  const kid = isKid(p) || age === 'minor';
  const smart = fbOn && !!u && age === 'adult';
  const needAge = fbOn && !!u && age === null;
  const guestAI = fbOn && !u && !kid;
  let ctx = null; try { ctx = JSON.parse(sessionStorage.getItem(ASK_KEY + '.ctx')); } catch {}
  const chips = kid ? ['מה זה מניה?', 'איך חוסכים לאופניים?', 'מה זה ריבית?', 'מה זה מדד?']
    : ['מה ההבדל בין קרן מחקה ל-ETF?', 'כמה לשים בקרן ביטחון?', 'למה דמי ניהול כל כך חשובים?', 'איך מתחילים עם 500 ₪ בחודש?'];
  const note = smart ? `עונה על שאלות לימודיות במילים שלו. לא נותן ייעוץ השקעות אישי, ויכול לטעות. נשארו לכם היום ${store.aiLeft('chat', DAILY.chat)} שאלות.`
    : needAge ? 'עוד שאלה אחת קטנה, ומפעילים את המדריך החכם.'
    : kid ? (u || age === 'minor' ? 'המדריך החכם זמין מגיל 18. בשבילכם אני מחפש הסברים במילון ובכל השיעורים באתר.' : 'המדריך מחפש בשבילכם במילון ובכל השיעורים באתר.')
    : guestAI ? 'כרגע: חיפוש במילון ובשיעורים. המדריך החכם (Gemini) נפתח עם חשבון חינם.'
    : 'המדריך מחפש בשבילכם במילון ובכל השיעורים באתר.';
  const tag = smart ? '<span class="ai-tag on" title="התשובות נכתבות על ידי Gemini">✦ Gemini</span>' : '<span class="ai-tag">חיפוש באתר</span>';
  return { html: `<section class="band narrow ask">
    <div class="ask-h"><h1>${kid ? 'יש לכם שאלה?' : 'שאלו את המדריך'} ${tag}</h1>${smart ? '<button class="linkbtn" type="button" id="clr">שיחה חדשה</button>' : ''}</div>
    <p class="note ask-note">${note}</p>
    <div class="chat" id="chat" aria-live="polite"></div>
    <div class="chips" id="chips">${chips.map(c => `<button type="button" class="pill">${c}</button>`).join('')}</div>
    <form class="askf" id="askf">
      ${ctx ? `<p class="ctx">שואלים על: <b>${esc(ctx.t)}</b> <button type="button" class="linkbtn" id="ctx-x" aria-label="בלי הקשר">✕</button></p>` : ''}
      <textarea id="askq" rows="1" readonly maxlength="600" placeholder="${kid ? 'כתבו כאן שאלה או מילה' : 'כתבו שאלה…'}" aria-label="השאלה שלכם" enterkeyhint="send"></textarea>
      <button class="btn hot" type="submit" id="asks">שליחה</button>
    </form>
  </section>`,
  mount() {
    const chat = document.getElementById('chat'), f = document.getElementById('askf'), q = document.getElementById('askq'), send = document.getElementById('asks');
    let hist = []; try { hist = JSON.parse(sessionStorage.getItem(ASK_KEY)) || []; } catch {}
    const persist = () => { try { sessionStorage.setItem(ASK_KEY, JSON.stringify(hist.slice(-20))); } catch {} };
    // גלילה רק בתוך חלון הצ'אט, אף פעם לא של העמוד. בזמן שהתשובה נכתבת, נגללים רק אם המשתמש כבר למטה.
    const near = () => chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
    const toEnd = smooth => chat.scrollTo({ top: chat.scrollHeight, behavior: smooth && !isReduced() ? 'smooth' : 'auto' });
    const bubble = (role, html) => { const d = document.createElement('div'); d.className = 'msg ' + role; d.innerHTML = html; chat.appendChild(d); toEnd(true); return d; };
    const hello = kid ? '<p>היי! אני המדריך. כתבו לי מילה או שאלה, ואחפש לכם הסבר פשוט ושיעור שמתאים.</p>'
      : smart ? `<p>היי${u ? ' ' + esc(u.name) : ''}. אפשר לשאול אותי כל דבר על חיסכון, השקעות לטווח ארוך, פנסיה או החומר בקורסים.</p>` : '<p>היי. כתבו שאלה או מונח, ואמצא לכם הסבר ושיעורים מתאימים.</p>';
    bubble('model', hello);
    // משתמש רשום שלא אמר בן כמה הוא: שואלים פעם אחת, ומפעילים
    if (needAge) {
      const g = bubble('model sys', `<p><b>המדריך החכם מבוסס Gemini</b> ועונה במילים שלו על כל שאלה. לפי תנאי השימוש של Google הוא מיועד לבני 18 ומעלה. בני כמה אתם?</p>
        <div class="row"><button type="button" class="btn hot sm" data-age="1">18 ומעלה</button><button type="button" class="btn ghost sm" data-age="0">מתחת ל-18</button></div>`);
      g.querySelectorAll('[data-age]').forEach(b => b.addEventListener('click', () => { store.update(x => { x.profile.adult = b.dataset.age === '1'; }); route(); }));
    }
    if (guestAI) bubble('model sys', `<p><b>רוצים תשובות אמיתיות, במילים של המדריך?</b> המדריך החכם (Gemini) מסביר כל שאלה על חיסכון, השקעות ופנסיה, ומכיר את החומר בקורסים. הוא פתוח למשתמשים רשומים, בחינם.</p>
      <div class="row"><a class="btn hot sm" href="#signup">פתיחת חשבון חינם</a><a class="btn ghost sm" href="#login">כניסה</a></div>`);
    hist.forEach(m => bubble(m.role, m.role === 'user' ? `<p>${esc(m.text)}</p>` : (m.html || md(m.text))));
    toEnd(false);
    // מקלדת בטלפון: הצ'אט ממלא בדיוק את החלק הגלוי של המסך, בלי שהעמוד יקפוץ
    const vv = window.visualViewport, root = document.documentElement;
    // המקלדת נפתחת רק כשנוגעים בתיבה עצמה, לא מנגיעה שנפלה עליה בטעות במעבר בין עמודים
    const arm = () => q.removeAttribute('readonly');
    q.addEventListener('touchstart', arm, { passive: true }); q.addEventListener('keydown', arm);
    // קורא מסך (הקשה כפולה) שולח רק click: מקבלים אותו, חוץ מבשבריר השנייה הראשונה שבה זו כנראה נגיעה שנפלה מהעמוד הקודם
    const born = Date.now();
    q.addEventListener('click', () => { if (q.readOnly && Date.now() - born > 700) { arm(); q.blur(); q.focus(); } });
    setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) arm(); }, 0);
    const fitVV = () => { if (!vv) return; root.style.setProperty('--vvh', vv.height + 'px'); root.style.setProperty('--vvtop', vv.offsetTop + 'px'); if (document.body.classList.contains('kb')) toEnd(false); };
    // בזמן שהמקלדת עולה מודדים שוב ושוב, כדי שכפתור השליחה יישאר תמיד מעליה
    let follow = 0;
    const track = until => { cancelAnimationFrame(follow); const t0 = performance.now(); const step = () => { fitVV(); if (performance.now() - t0 < until) follow = requestAnimationFrame(step); }; step(); };
    const kbOn = () => { if (q.readOnly) { q.blur(); return; } if (!matchMedia('(pointer: coarse)').matches) return; document.body.classList.add('kb'); track(900); };
    const kbOff = () => { cancelAnimationFrame(follow); document.body.classList.remove('kb'); window.scrollTo(0, 0); };
    q.addEventListener('focus', kbOn); q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) kbOff(); }, 120));
    if (vv) { vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); V.ask.off = () => { cancelAnimationFrame(follow); vv.removeEventListener('resize', fitVV); vv.removeEventListener('scroll', fitVV); kbOff(); }; }
    // לחיצה על שליחה לא סוגרת את המקלדת
    send.addEventListener('pointerdown', e => { if (document.activeElement === q) e.preventDefault(); });
    document.getElementById('chips').hidden = hist.length > 0;
    const fit = () => { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 160) + 'px'; };
    q.addEventListener('input', fit);
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
    document.getElementById('ctx-x')?.addEventListener('click', e => { sessionStorage.removeItem(ASK_KEY + '.ctx'); ctx = null; e.target.closest('.ctx').remove(); });
    document.getElementById('clr')?.addEventListener('click', () => { hist = []; persist(); route(); });
    document.querySelectorAll('#chips .pill').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; f.requestSubmit(); }));
    f.addEventListener('submit', async e => {
      e.preventDefault(); const text = q.value.trim(); if (!text || send.disabled) return;
      q.value = ''; fit(); document.getElementById('chips').hidden = true;
      bubble('user', `<p>${esc(text)}</p>`);
      if (!smart) {
        const html = localReply(text, kid); bubble('model', html);
        hist.push({ role: 'user', text }, { role: 'model', text: '', html }); persist(); return;
      }
      if (store.aiLeft('chat', DAILY.chat) <= 0) { bubble('model sys', '<p>הגעתם למכסת השאלות של היום. בינתיים, הנה מה שמצאתי באתר:</p>' + localReply(text, false)); return; }
      send.disabled = true; const out = bubble('model typing', '<p class="dots"><i></i><i></i><i></i></p>');
      try {
        const { chat: ask } = await import('./ai.js');
        const reply = await ask(store.app(), { u, path: p, progress: progressText(), context: ctx ? `${ctx.t} (${ctx.c}). השורה התחתונה של השיעור: ${ctx.k}` : '',
          history: hist.filter(m => m.text).slice(-12), text, onText: t => { const stick = near(); out.classList.remove('typing'); out.innerHTML = md(t); if (stick) toEnd(false); } });
        out.classList.remove('typing'); out.innerHTML = md(reply);
        store.aiUse('chat'); hist.push({ role: 'user', text }, { role: 'model', text: reply }); persist();
      } catch (x) {
        console.error(x); out.classList.remove('typing'); out.classList.add('sys');
        out.innerHTML = `<p>${aiErr(x)}</p>` + localReply(text, false);
      } finally { send.disabled = false; if (!matchMedia('(pointer: coarse)').matches) q.focus({ preventScroll: true }); }
    });
  } };
};

// ---------- ניתוב ----------
const ROUTES = [
  [/^(home)?$/, V.home], [/^courses$/, V.courses], [/^course-(\w+)$/, V.course], [/^lesson-(\w+)-(\d+)-(\d+)$/, V.lesson],
  [/^quiz-(\w+)-(\d+)$/, V.quiz], [/^tools$/, V.tools], [/^tool-(\w+)$/, V.tool], [/^mentoring$/, V.mentoring],
  [/^glossary$/, V.glossary], [/^about$/, V.about], [/^signup$/, V.signup], [/^login$/, V.login], [/^me$/, V.me], [/^cert-(\w+)$/, V.cert],
  [/^start$/, V.start], [/^plan$/, V.plan], [/^ask$/, V.ask], [/^join$/, V.join]
];
let last = null, booted = false, busy = null;
const foot = document.querySelector('.foot');
// עומק של כל עמוד, כדי לדעת אם הולכים קדימה או אחורה
const depth = h => { const k = h.split('-')[0]; return !h || k === 'home' ? 0 : ({ course: 2, tool: 2, lesson: 3, quiz: 3, cert: 4, plan: 2 })[k] ?? 1; };
const swapPage = (els, cls) => els.forEach(e => { e.classList.remove('page-in', 'page-out'); void e.offsetWidth; e.classList.add(cls); });
// כל מעבר בין עמודים מונפש: View Transitions כשיש, ובלעדיו אותה תנועה ידנית על התוכן והפוטר יחד
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!booted) { booted = true; render(); swapPage([main, foot], 'page-in'); return; }
  if (isReduced()) { render(); return; }
  document.documentElement.dataset.dir = h === last ? 'same' : depth(h) < depth(last ?? '') ? 'back' : 'fwd';
  if (document.startViewTransition) { vt(render); return; }
  clearTimeout(busy); swapPage([main, foot], 'page-out');
  busy = setTimeout(() => { render(); swapPage([main, foot], 'page-in'); }, 240);
}
// קישורים פנימיים: בלי הגלילה האוטומטית של הדפדפן לפני המעבר
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip') || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const h = a.getAttribute('href').slice(1) || 'home';
  if (h === (location.hash.slice(1) || 'home')) { window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }); document.body.classList.remove('menu'); return; }
  location.hash = h;
});
function render() {
  const h = decodeURIComponent(location.hash.slice(1));
  cleanupFigs(); if (heroArt.ro) { heroArt.ro.disconnect(); heroArt.ro = null; }
  try { if (window.speechSynthesis?.speaking) speechSynthesis.cancel(); } catch {}
  if (V.ask.off) { V.ask.off(); V.ask.off = null; }
  let view = null;
  for (const [re, fn] of ROUTES) { const m = h.match(re); if (m) { view = fn(...m.slice(1)); break; } }
  view ||= V.notfound();
  main.innerHTML = view.html; view.mount && view.mount();
  if (last !== h) { window.scrollTo({ top: 0, behavior: 'instant' }); last = h; }
  const sec = h.split('-')[0];
  document.body.classList.toggle('chatmode', sec === 'ask');
  document.documentElement.style.setProperty('--toph', document.querySelector('.top').offsetHeight + 'px');
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.n === sec || (!sec && a.dataset.n === 'home') || (a.dataset.n === 'plan' && sec === 'start') || (a.dataset.n === 'courses' && ['course', 'lesson', 'quiz', 'cert'].includes(sec))));
  document.querySelectorAll('.nav a[data-n]').forEach(a => a.classList.toggle('on', a.dataset.n === sec || (a.dataset.n === 'courses' && ['course', 'lesson', 'quiz', 'cert'].includes(sec)) || (a.dataset.n === 'tools' && sec === 'tool')));
  const u = store.user();
  const acctHtml = u
    ? `<a class="me-btn ${sec === 'me' ? 'on' : ''}" href="#me"><span class="av">${esc(u.name.trim()[0] || '?')}</span><span>האזור האישי</span></a>`
    : `<a class="lnk" href="#login">כניסה</a><a class="btn sm hot" href="#signup">הרשמה</a>`;
  const acct = document.getElementById('acct'); if (acct.dataset.h !== acctHtml) { acct.innerHTML = acctHtml; acct.dataset.h = acctHtml; }
  document.body.classList.remove('menu');
  const t = main.querySelector('h1'); document.title = (t && h ? t.textContent.slice(0, 40) + ' · ' : '') + 'מדרגות';
}
window.addEventListener('hashchange', route);

// ---------- נגישות: גודל טקסט, ניגודיות, קישורים מודגשים, גופן קריא, בלי תנועה ----------
{
  const KEY = 'madregot.a11y', root = document.documentElement;
  const OPTS = [['fz', 'גודל טקסט', ['רגיל', 'גדול', 'גדול מאוד']], ['hc', 'ניגודיות גבוהה'], ['ul', 'הדגשת קישורים'], ['rd', 'גופן קריא ומרווח'], ['calm', 'עצירת אנימציות']];
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const apply = () => {
    root.style.setProperty('--fz', [1, 1.15, 1.3][st.fz || 0]);
    for (const [k] of OPTS.slice(1)) root.classList.toggle(k, !!st[k]);
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
  };
  const panel = document.getElementById('a11y'), btn = document.getElementById('a11y-b');
  const draw = () => {
    panel.innerHTML = `<h2>נגישות</h2>
      <div class="a-fz" role="group" aria-label="גודל טקסט">${OPTS[0][2].map((t, i) => `<button type="button" class="pill ${(st.fz || 0) === i ? 'on' : ''}" data-fz="${i}" style="font-size:${15 + i * 3}px">${t}</button>`).join('')}</div>
      ${OPTS.slice(1).map(([k, t]) => `<label class="a-sw"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      <button type="button" class="linkbtn" id="a-rs">איפוס</button>
      <p class="note">נתקלתם בבעיית נגישות? כתבו לנו דרך <a href="#mentoring">עמוד יצירת הקשר</a>.</p>`;
    panel.querySelectorAll('[data-fz]').forEach(b => b.addEventListener('click', () => { st.fz = +b.dataset.fz; apply(); draw(); }));
    panel.querySelectorAll('[data-k]').forEach(b => b.addEventListener('change', () => { st[b.dataset.k] = b.checked; apply(); }));
    panel.querySelector('#a-rs').addEventListener('click', () => { st = {}; apply(); draw(); });
  };
  const toggle = open => { open ??= panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', open); if (open) { draw(); panel.querySelector('button')?.focus(); } };
  btn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  document.addEventListener('click', e => { if (!panel.hidden && !e.composedPath().includes(panel)) toggle(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { toggle(false); btn.focus(); } });
  apply();
}
document.getElementById('burger').addEventListener('click', () => document.body.classList.toggle('menu'));
store.init(route).finally(route);
}
