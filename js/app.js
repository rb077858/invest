import { COURSES, LEVELS, GLOSSARY, BADGES, TRIAL } from './data.js?v=__V__';
import { store } from './store.js?v=__V__';
import { compoundTool, feesTool, monteCarloTool, timeMachine, fireTool, riskTool, cleanupFigs, growth, ils, short, vt, countTo } from './sims.js?v=__V__';

{
const main = document.getElementById('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => COURSES.find(c => c.id === id);
const lessonCount = c => c.steps.reduce((n, s) => n + s.lessons.length, 0);
const minutes = c => c.steps.reduce((n, s) => n + s.lessons.reduce((m, l) => m + l.m, 0), 0);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TOOLS = [
  { id: 'compound', t: 'מחשבון ריבית דריבית', d: 'כמה יצטבר מהפקדה חודשית, עם דמי ניהול ואינפלציה.', run: el => compoundTool(el, () => store.user() && store.award('calc')) },
  { id: 'timemachine', t: 'מכונת הזמן 1995–2024', d: 'שלושים שנה של בורסה אמיתית. תחליטו בכל שנה: בשוק או במזומן. תנצחו את מי שפשוט נשאר בשוק?', run: timeMachine },
  { id: 'montecarlo', t: 'סימולציית 1,000 עתידים', d: 'מונטה קרלו: מה הסיכוי להגיע ליעד, ומה קורה בתרחישים הגרועים.', run: el => { let mix = 80; try { mix = +(sessionStorage.getItem('mix') || store.user()?.profile.risk || 80); } catch {} monteCarloTool(el, mix); } },
  { id: 'fees', t: 'כמה עולים דמי הניהול', d: 'שתי קרנות על אותו מדד, הפרש קטן באחוזים וגדול בשקלים.', run: feesTool },
  { id: 'fire', t: 'מחשבון עצמאות כלכלית', d: 'כמה צריך כדי שהתיק יממן את החיים, ומתי תגיעו לשם.', run: fireTool },
  { id: 'risk', t: 'שאלון סובלנות סיכון', d: 'שש שאלות, ופרופיל מניות-אג"ח שמתאים לכם.', run: el => riskTool(el, pct => { store.update(u => { u.profile.risk = pct; }); store.award('risk'); toastBadge(); }) }
];

// ---------- רכיבים ----------
function stairsIcon(color, p = 0, n = 5) {
  const f = Math.round(p * n);
  return `<svg class="stairs" viewBox="0 0 100 60" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<rect x="${100 - (i + 1) * 20}" y="${60 - (i + 1) * 12}" width="20" height="${(i + 1) * 12}" fill="${i < f ? color : 'currentColor'}" opacity="${i < f ? 1 : .14}"/>`).join('')}</svg>`;
}
function courseCard(c) {
  const p = store.canLearn(c.id) ? store.courseProgress(c) : 0;
  return `<a class="ccard" href="#course-${c.id}" style="--c:${c.color}">
    <div class="ccard-top">${stairsIcon(c.color, p)}<span class="tag ${c.id === TRIAL && !store.user() ? 'free' : ''}">${c.id === TRIAL && !store.user() ? 'לנסות בלי הרשמה' : LEVELS[c.level]}</span></div>
    <h3>${c.title}</h3><p>${c.short}</p>
    <div class="meta"><span>${c.steps.length} מדרגות</span><span>${lessonCount(c)} שיעורים</span><span>${minutes(c)} דק׳</span></div>
    ${p ? `<div class="bar"><span style="width:${Math.round(p * 100)}%"></span></div><small class="pct">${Math.round(p * 100)}% הושלמו</small>` : ''}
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

// ---------- איור הפתיחה: מדרגות שצומחות בריבית דריבית ----------
function heroArt(svg) {
  const rows = growth({ p0: 0, pm: 1000, years: 30, r: 7 });
  const labels = ['קרן ביטחון', 'מדד ראשון', 'הפקדה קבועה', 'איזון', 'שקט נפשי'];
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const n = 10, pad = Math.max(16, W * .04), base = 26, sw = (W - pad * 2) / n, top = 96;
    const max = rows[30].bal; const hOf = i => 18 + (H - base - top - 18) * rows[(i + 1) * 3].bal / max;
    let s = `<defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".98"/><stop offset="1" stop-color="#cfd5ff" stop-opacity=".9"/></linearGradient></defs>`;
    s += `<rect x="0" y="${H - base}" width="${W}" height="${base}" fill="#0f1aa0"/>`;
    const tops = [];
    for (let i = 0; i < n; i++) {
      const x = W - pad - (i + 1) * sw, h = hOf(i), y = H - base - h;
      tops.push([x + sw / 2, y]);
      s += `<rect x="${x + 6}" y="${y + 6}" width="${sw}" height="${h}" fill="#0a137a" opacity=".45"/>`;
      s += `<rect x="${x}" y="${y}" width="${sw - 2}" height="${h}" fill="url(#hg)"/>`;
      s += `<rect x="${x}" y="${y}" width="${sw - 2}" height="5" fill="#00a862"/>`;
      if (W >= 640 && i % 2 === 1) s += `<text x="${x + sw / 2}" y="${y + 26}" text-anchor="middle" class="hl">${labels[(i - 1) / 2]}</text>`;
    }
    const [fx, fy] = tops[n - 1];
    s += `<line x1="${fx}" y1="${fy}" x2="${fx}" y2="${fy - 46}" stroke="#fff" stroke-width="2"/><path d="M${fx} ${fy - 46} l-26 8 l26 8z" fill="#ff7a1a"/>`;
    s += `<text x="${Math.max(fx, 84)}" y="${fy - 58}" text-anchor="middle" class="hs">${short(rows[30].bal).replace(' מ׳', ' מיליון')} ₪</text>`;
    const path = tops.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y - 14}`).join(' ');
    const climber = `<g class="climber"><circle r="8" cy="-14" fill="#ff7a1a"/><rect x="-7" y="-6" width="14" height="10" rx="5" fill="#ff7a1a"/></g>`;
    if (reduced) s += `<g transform="translate(${fx + sw * .25},${fy})">${climber}</g>`;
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
      <div class="row"><a class="btn hot" href="${store.user() ? '#me' : '#course-' + TRIAL}">${store.user() ? 'להמשיך ללמוד' : 'לנסות קורס בלי הרשמה'}</a><a class="btn line" href="#tool-timemachine">לנסות את מכונת הזמן</a></div>
    </div>
    <div class="hero-art"><svg id="hero-svg" role="img" aria-label="מדרגות שגדלות לפי ריבית דריבית: 1,000 ₪ בחודש במשך 30 שנה"></svg>
    <small class="hero-note">כל מדרגה היא 3 שנים של 1,000 ₪ בחודש בתשואה של 7%. חישוב להמחשה.</small></div>
  </section>

  <section class="band how">
    <h2>ככה עולים במדרגות</h2>
    <div class="how-grid">
      ${[['שיעור קצר', 'חמש דקות קריאה, דוגמה מספרית ומשימה אחת לביצוע.'], ['בוחן של שתי דקות', '70% ומעלה פותח את המדרגה הבאה. טעיתם? מקבלים הסבר.'], ['סימולציה', 'מרגישים את החומר: משברים, דמי ניהול, ריבית דריבית.'], ['אזור אישי', 'נקודות, תגים, רצף ימים, הערות ותעודת סיום.']]
        .map(([t, d], i) => `<div class="how-i">${stairsIcon('#1d2bd8', (i + 1) / 4, 4)}<h3>${t}</h3><p>${d}</p></div>`).join('')}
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
  const cta = !nx ? `<a class="btn hot" href="#cert-${c.id}">לתעודת הסיום</a>`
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
    ${store.isGuestTrial(c.id) ? '<p class="hint">זה קורס ההתנסות: אפשר לעבור את כולו בלי הרשמה, כולל הבחנים. ההתקדמות נשמרת בדפדפן, ועוברת לחשבון ברגע שנרשמים.</p>' : u ? '' : '<p class="hint">המדרגה הראשונה פתוחה לכולם. כדי לשמור התקדמות ולפתוח את הבאות, הירשמו בחינם. את הקורס "הצעד הראשון" אפשר לעבור כולו גם בלי הרשמה.</p>'}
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
  if (!store.stepUnlocked(id, s)) return { html: `<section class="band narrow"><h1>המדרגה הזו עוד נעולה</h1>${store.canLearn(id) ? `<p>עברו את הבוחן של מדרגה ${s} כדי לפתוח אותה.</p><a class="btn" href="#course-${id}">חזרה לקורס</a>` : needLogin('כדי לפתוח מדרגות מתקדמות צריך חשבון. זה חינם ולוקח חצי דקה.')}</section>` };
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
      <div class="prose">${ls.b}</div>
      <div class="key"><b>השורה התחתונה</b><p>${ls.k}</p></div>
      <div class="task"><b>משימה</b><p>${ls.a}</p></div>
      ${u ? `<label class="notes" for="note"><span>ההערות שלי לשיעור</span><textarea id="note" rows="3" placeholder="מה לקחתי מהשיעור הזה?">${esc(u.notes[key] || '')}</textarea><small id="note-s"></small></label>` : ''}
      <div class="row end">
        <a class="btn ghost" href="${prevHref}">הקודם</a>
        ${can ? `<button class="btn hot" id="done" type="button">${store.isDone(id, s, l) ? 'להמשיך' : 'סיימתי, הלאה'}</button>` : ''}
      </div>
      ${u ? '' : can ? '<p class="hint guest">אתם בקורס ההתנסות. ההתקדמות נשמרת בדפדפן הזה. <a href="#signup">פתחו חשבון חינם</a> כדי לשמור אותה, לכתוב הערות ולקבל תעודה.</p>' : needLogin('רוצים לשמור התקדמות, לצבור נקודות ולפתוח את המדרגה הבאה? פתחו חשבון חינם. את הקורס "הצעד הראשון" אפשר לעבור כולו גם בלי הרשמה.')}
    </article>
  </section>`,
  mount() {
    const d = document.getElementById('done');
    if (d) d.addEventListener('click', () => { store.completeLesson(id, s, l); toastBadge(); location.hash = nextHref; });
    const n = document.getElementById('note'); let t;
    if (n) n.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { store.update(u => { u.notes[key] = n.value; }); document.getElementById('note-s').textContent = 'נשמר'; }, 400); });
  } };
};

V.quiz = (id, s) => {
  const c = byId(id); s = +s; const st = c?.steps[s]; if (!st) return V.notfound();
  if (!store.canLearn(id)) return { html: `<section class="band narrow"><h1>בוחן מדרגה ${s + 1}</h1>${needLogin('הבוחן פותח את המדרגה הבאה ושומר את הציון שלכם, ולכן צריך חשבון.')}</section>` };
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
V.login = () => authView(false);
function authView(isNew) {
  if (store.user()) return { html: '', mount() { location.hash = 'me'; } };
  return { html: `<section class="band auth">
    <form class="card form" id="af">
      <h1>${isNew ? 'פותחים חשבון' : 'שמחים לראות אתכם שוב'}</h1>
      ${isNew ? '<label class="fld" for="a-n"><span>שם</span><input id="a-n" required autocomplete="name"></label>' : ''}
      <label class="fld" for="a-e"><span>מייל</span><input id="a-e" type="email" required autocomplete="email"></label>
      <label class="fld" for="a-p"><span>סיסמה</span><input id="a-p" type="password" required minlength="6" autocomplete="${isNew ? 'new-password' : 'current-password'}"></label>
      <p class="err" id="a-err" role="alert"></p>
      <button class="btn hot" type="submit">${isNew ? 'להתחיל ללמוד' : 'כניסה'}</button>
      ${store.mode === 'firebase' ? `<div class="or"><span>או</span></div><button class="btn ghost gbtn" type="button" id="a-g"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffc107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#ff3d00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4caf50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976d2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>המשך עם Google</button>` : ''}
      ${!isNew && store.mode === 'firebase' ? '<button class="linkbtn" type="button" id="a-f">שכחתי סיסמה</button>' : ''}
      <p class="alt">${isNew ? 'כבר יש לכם חשבון? <a href="#login">כניסה</a>' : 'עוד אין חשבון? <a href="#signup">הרשמה חינם</a>'}</p>
      ${store.mode === 'firebase' ? '' : '<p class="note">מצב הדגמה: החשבון נשמר בדפדפן הזה בלבד.</p>'}
    </form></section>`,
  mount() {
    document.getElementById('af').addEventListener('submit', async e => {
      e.preventDefault(); const err = document.getElementById('a-err'); err.textContent = '';
      try {
        const em = document.getElementById('a-e').value, pw = document.getElementById('a-p').value;
        if (isNew) await store.register(document.getElementById('a-n').value, em, pw); else await store.login(em, pw);
        location.hash = 'me'; route();
      } catch (x) { err.textContent = x.message; }
    });
    const g = document.getElementById('a-g');
    if (g) g.addEventListener('click', async () => { const err = document.getElementById('a-err'); err.textContent = ''; try { await store.google(); location.hash = 'me'; route(); } catch (x) { err.textContent = x.message; } });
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
      ${cont && nx ? `<a class="cont" href="${contHref}" style="--c:${cont.color}"><small>להמשיך מאיפה שעצרתם</small><b>${contTitle}</b><span>${cont.title}</span></a>` : `<a class="cont" href="#courses"><small>מה עכשיו?</small><b>${started.length ? 'סיימתם הכול. אולי סימולציה?' : 'בחרו קורס ראשון'}</b></a>`}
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
      <div class="badges">${BADGES.map(b => `<div class="bdg ${u.badges[b.id] ? 'on' : ''}" title="${b.d}">${stairsIcon('#ff7a1a', u.badges[b.id] ? 1 : 0, 3)}<b>${b.t}</b><small>${b.d}</small></div>`).join('')}</div>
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
      <div class="row danger"><button class="btn ghost" type="button" id="lo">התנתקות</button><button class="btn ghost" type="button" id="rs">איפוס התקדמות</button></div>
      <div id="rs-c" hidden class="confirm"><p>למחוק את כל ההתקדמות, הנקודות והתגים? אי אפשר לבטל.</p><button class="btn hot" type="button" id="rs-y">כן, לאפס</button><button class="btn ghost" type="button" id="rs-n">ביטול</button></div>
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

// ---------- ניתוב ----------
const ROUTES = [
  [/^(home)?$/, V.home], [/^courses$/, V.courses], [/^course-(\w+)$/, V.course], [/^lesson-(\w+)-(\d+)-(\d+)$/, V.lesson],
  [/^quiz-(\w+)-(\d+)$/, V.quiz], [/^tools$/, V.tools], [/^tool-(\w+)$/, V.tool], [/^mentoring$/, V.mentoring],
  [/^glossary$/, V.glossary], [/^about$/, V.about], [/^signup$/, V.signup], [/^login$/, V.login], [/^me$/, V.me], [/^cert-(\w+)$/, V.cert]
];
let last = null, booted = false, busy = null;
const foot = document.querySelector('.foot');
// עומק של כל עמוד, כדי לדעת אם הולכים קדימה או אחורה
const depth = h => { const k = h.split('-')[0]; return !h || k === 'home' ? 0 : ({ course: 2, tool: 2, lesson: 3, quiz: 3, cert: 4 })[k] ?? 1; };
const swapPage = (els, cls) => els.forEach(e => { e.classList.remove('page-in', 'page-out'); void e.offsetWidth; e.classList.add(cls); });
// כל מעבר בין עמודים מונפש: View Transitions כשיש, ובלעדיו אותה תנועה ידנית על התוכן והפוטר יחד
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!booted) { booted = true; render(); swapPage([main, foot], 'page-in'); return; }
  if (reduced) { render(); return; }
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
  if (h === (location.hash.slice(1) || 'home')) { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); document.body.classList.remove('menu'); return; }
  location.hash = h;
});
function render() {
  const h = decodeURIComponent(location.hash.slice(1));
  cleanupFigs(); if (heroArt.ro) { heroArt.ro.disconnect(); heroArt.ro = null; }
  let view = null;
  for (const [re, fn] of ROUTES) { const m = h.match(re); if (m) { view = fn(...m.slice(1)); break; } }
  view ||= V.notfound();
  main.innerHTML = view.html; view.mount && view.mount();
  if (last !== h) { window.scrollTo({ top: 0, behavior: 'instant' }); last = h; }
  const sec = h.split('-')[0];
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
document.getElementById('burger').addEventListener('click', () => document.body.classList.toggle('menu'));
store.init(route).finally(route);
}
