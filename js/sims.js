// מחשבונים וסימולציות. כל פונקציה מקבלת אלמנט, בונה בו את הכלי ומחזירה כלום.
// הגרפים מצוירים ב-SVG לפי הגודל האמיתי של התיבה ומתעדכנים כשהיא משנה גודל.

export const nf = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
// מעבר רך בין שני מצבים של אותו מסך (View Transitions, ובלעדיו פשוט מחליפים)
export function vt(fn) {
  if (!document.startViewTransition || calm()) { fn(); return; }
  const t = document.startViewTransition(fn); // מעבר שנקטע ע"י מעבר חדש זה תקין, לא שגיאה
  for (const k of ['ready', 'finished', 'updateCallbackDone']) t[k]?.catch(() => {});
}
// מספר שסופר אל הערך החדש במקום לקפוץ אליו
export function countTo(el, to, fmt = ils, dur = 550) {
  if (!el) return;
  const from = el._v ?? 0; el._v = to; cancelAnimationFrame(el._raf);
  if (calm() || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const tick = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = fmt(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(tick); };
  el._raf = requestAnimationFrame(tick);
}
export const ils = v => '₪' + nf.format(Math.round(v));
export const short = v => {
  const a = Math.abs(v);
  if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' מ׳';
  if (a >= 1e3) return Math.round(v / 1e3) + ' א׳';
  return String(Math.round(v));
};

const observers = [];
export function cleanupFigs() { while (observers.length) observers.pop().disconnect(); }
function fig(svg, draw) {
  const ro = new ResizeObserver(() => { if (svg.clientWidth) draw(svg.clientWidth, svg.clientHeight); });
  ro.observe(svg); observers.push(ro);
  return () => { if (svg.clientWidth) draw(svg.clientWidth, svg.clientHeight); };
}
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)); const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
function yAxis(W, H, m, max, ticks = 4) {
  let s = '';
  for (let i = 0; i <= ticks; i++) {
    const v = max * i / ticks, y = H - m.b - (H - m.t - m.b) * i / ticks;
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" class="grid"/>`;
    s += `<text x="${m.l - 8}" y="${y + 4}" text-anchor="end" class="ax">${short(v)}</text>`;
  }
  return s;
}
function xAxis(W, H, m, n, label = i => i) {
  let s = ''; const step = W < 520 ? Math.ceil(n / 4) : Math.ceil(n / 8);
  for (let i = 0; i <= n; i += step) {
    const x = m.l + (W - m.l - m.r) * i / n;
    s += `<text x="${x}" y="${H - m.b + 18}" text-anchor="middle" class="ax">${label(i)}</text>`;
  }
  return s;
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

const field = (id, label, val, unit, attrs = '') =>
  `<label class="fld" for="${id}"><span>${label}</span><span class="inp"><input id="${id}" type="number" inputmode="decimal" value="${val}" ${attrs}><i>${unit}</i></span></label>`;
const range = (id, label, val, min, max, step, unit) =>
  `<label class="fld rng" for="${id}"><span>${label} <b id="${id}-v">${val}${unit}</b></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const num = (root, id) => { const v = parseFloat(root.querySelector('#' + id).value); return isFinite(v) ? v : 0; };

// ---------- מחשבון ריבית דריבית ----------
export function growth({ p0, pm, years, r, fee = 0, infl = 0 }) {
  const mr = Math.pow(1 + (r - fee) / 100, 1 / 12) - 1;
  let bal = p0, dep = p0; const rows = [{ y: 0, bal, dep }];
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) { bal = bal * (1 + mr) + pm; dep += pm; }
    const k = Math.pow(1 + infl / 100, y);
    rows.push({ y, bal: bal / k, dep: dep / k, nominal: bal });
  }
  return rows;
}

export function compoundTool(el, onRun) {
  el.innerHTML = `
  <div class="tool">
    <form class="ctrl" id="cc">
      ${field('cc-p0', 'סכום התחלתי', 10000, '₪', 'min="0" step="1000"')}
      ${field('cc-pm', 'הפקדה חודשית', 1000, '₪', 'min="0" step="100"')}
      ${range('cc-y', 'שנים', 30, 1, 50, 1, '')}
      ${range('cc-r', 'תשואה שנתית', 7, 0, 12, 0.5, '%')}
      ${range('cc-f', 'דמי ניהול', 0.2, 0, 2, 0.05, '%')}
      <label class="chk"><input type="checkbox" id="cc-i"> להציג בכוח קנייה של היום (אינפלציה 2.5%)</label>
    </form>
    <div class="res">
      <div class="big"><span id="cc-tot">—</span><small id="cc-sub"></small></div>
      <div class="legend"><span class="sw dep"></span>הפקדות <span class="sw gro"></span>צמיחה</div>
      <div class="fig"><svg id="cc-svg" role="img" aria-label="גרף צמיחת התיק לפי שנים"></svg></div>
      <p class="note">חישוב להמחשה בלבד. תשואת עבר אינה מבטיחה תשואה בעתיד.</p>
    </div>
  </div>`;
  const svg = el.querySelector('#cc-svg'); let rows = [];
  const draw = fig(svg, (W, H) => {
    const m = { l: 52, r: 12, t: 16, b: 28 }; const n = rows.length;
    const max = niceMax(Math.max(...rows.map(d => d.bal)));
    const bw = (W - m.l - m.r) / n; const sy = v => (H - m.t - m.b) * v / max;
    let s = yAxis(W, H, m, max);
    rows.forEach((d, i) => {
      const x = m.l + i * bw + bw * 0.12, w = Math.max(1, bw * 0.76);
      const hd = sy(Math.min(d.dep, d.bal)), hb = sy(d.bal);
      s += `<rect x="${x}" y="${H - m.b - hb}" width="${w}" height="${Math.max(0, hb - hd)}" class="gro"/>`;
      s += `<rect x="${x}" y="${H - m.b - hd}" width="${w}" height="${hd}" class="dep"/>`;
    });
    const last = rows[n - 1];
    s += `<text x="${W - m.r}" y="${Math.max(14, H - m.b - sy(last.bal) - 8)}" text-anchor="end" class="lbl">${short(last.bal)}</text>`;
    s += xAxis(W, H, { ...m, l: m.l + bw / 2, r: m.r + bw / 2 }, n - 1, i => 'שנה ' + i);
    svg.innerHTML = s;
  });
  const run = () => {
    const y = num(el, 'cc-y'), r = num(el, 'cc-r'), f = num(el, 'cc-f');
    el.querySelector('#cc-y-v').textContent = y; el.querySelector('#cc-r-v').textContent = r + '%'; el.querySelector('#cc-f-v').textContent = f + '%';
    const infl = el.querySelector('#cc-i').checked ? 2.5 : 0;
    rows = growth({ p0: num(el, 'cc-p0'), pm: num(el, 'cc-pm'), years: y, r, fee: f, infl });
    const L = rows[rows.length - 1];
    countTo(el.querySelector('#cc-tot'), L.bal);
    el.querySelector('#cc-sub').textContent = `מתוכם הפקדות ${ils(L.dep)}, צמיחה ${ils(L.bal - L.dep)}${infl ? ' (בערכים של היום)' : ''}`;
    draw(); onRun && onRun();
  };
  el.querySelector('#cc').addEventListener('input', run);
  el.querySelector('#cc').addEventListener('submit', e => e.preventDefault());
  run();
}

// ---------- מחשבון דמי ניהול ----------
export function feesTool(el) {
  el.innerHTML = `
  <div class="tool">
    <form class="ctrl" id="fe">
      ${field('fe-p0', 'סכום התחלתי', 100000, '₪', 'min="0" step="1000"')}
      ${field('fe-pm', 'הפקדה חודשית', 1000, '₪', 'min="0" step="100"')}
      ${range('fe-y', 'שנים', 30, 5, 45, 1, '')}
      ${range('fe-r', 'תשואה לפני דמי ניהול', 7, 2, 12, 0.5, '%')}
      ${range('fe-a', 'קרן זולה', 0.1, 0, 1, 0.05, '%')}
      ${range('fe-b', 'קרן יקרה', 1, 0, 3, 0.05, '%')}
    </form>
    <div class="res">
      <div class="big warn"><span id="fe-gap">—</span><small id="fe-sub"></small></div>
      <div class="legend"><span class="sw gro"></span>קרן זולה <span class="sw acc"></span>קרן יקרה</div>
      <div class="fig"><svg id="fe-svg" role="img" aria-label="השוואת צמיחה בשתי רמות דמי ניהול"></svg></div>
    </div>
  </div>`;
  const svg = el.querySelector('#fe-svg'); let A = [], B = [];
  const draw = fig(svg, (W, H) => {
    const m = { l: 52, r: 12, t: 16, b: 28 }; const n = A.length - 1;
    const max = niceMax(A[n].bal); const X = i => m.l + (W - m.l - m.r) * i / n; const Y = v => H - m.b - (H - m.t - m.b) * v / max;
    const pa = A.map((d, i) => `${X(i)},${Y(d.bal)}`).join(' '), pb = B.map((d, i) => `${X(i)},${Y(d.bal)}`).join(' ');
    let s = yAxis(W, H, m, max);
    s += `<polygon points="${pa} ${B.map((d, i) => `${X(i)},${Y(d.bal)}`).reverse().join(' ')}" class="gap"/>`;
    s += `<polyline points="${pa}" class="ln gro-l"/><polyline points="${pb}" class="ln acc-l"/>`;
    s += xAxis(W, H, m, n, i => 'שנה ' + i);
    svg.innerHTML = s;
  });
  const run = () => {
    const base = { p0: num(el, 'fe-p0'), pm: num(el, 'fe-pm'), years: num(el, 'fe-y'), r: num(el, 'fe-r') };
    ['fe-y', 'fe-r', 'fe-a', 'fe-b'].forEach(id => el.querySelector('#' + id + '-v').textContent = num(el, id) + (id === 'fe-y' ? '' : '%'));
    A = growth({ ...base, fee: num(el, 'fe-a') }); B = growth({ ...base, fee: num(el, 'fe-b') });
    const a = A[A.length - 1].bal, b = B[B.length - 1].bal;
    countTo(el.querySelector('#fe-gap'), a - b);
    el.querySelector('#fe-sub').textContent = `זה המחיר של דמי הניהול הגבוהים: ${ils(b)} במקום ${ils(a)}, פער של ${Math.round((1 - b / a) * 100)}%`;
    draw();
  };
  el.querySelector('#fe').addEventListener('input', run);
  el.querySelector('#fe').addEventListener('submit', e => e.preventDefault());
  run();
}

// ---------- מונטה קרלו ----------
export function monteCarloTool(el, stockPct = 80) {
  el.innerHTML = `
  <div class="tool">
    <form class="ctrl" id="mc">
      ${field('mc-p0', 'סכום התחלתי', 20000, '₪', 'min="0" step="1000"')}
      ${field('mc-pm', 'הפקדה חודשית', 1500, '₪', 'min="0" step="100"')}
      ${range('mc-y', 'שנים', 25, 3, 45, 1, '')}
      ${range('mc-s', 'אחוז מניות בתיק', stockPct, 0, 100, 10, '%')}
      ${field('mc-g', 'יעד', 1000000, '₪', 'min="0" step="50000"')}
      <button class="btn ghost" type="button" id="mc-re">הרצה חדשה של 1,000 עתידים</button>
    </form>
    <div class="res">
      <div class="big"><span id="mc-p">—</span><small id="mc-sub"></small></div>
      <div class="legend"><span class="sw band1"></span>80% מהתרחישים <span class="sw band2"></span>50% מהתרחישים <span class="sw med"></span>חציון <span class="sw dash"></span>הפקדות</div>
      <div class="fig"><svg id="mc-svg" role="img" aria-label="מניפת תרחישים לשווי התיק"></svg></div>
      <p class="note">הנחות המודל: מניות 7% בשנה בממוצע עם סטיית תקן 16%, אג"ח 2.5% עם סטיית תקן 5%. זו סימולציה להמחשה, לא תחזית.</p>
    </div>
  </div>`;
  const svg = el.querySelector('#mc-svg'); let P = null, seed = 7;
  const draw = fig(svg, (W, H) => {
    if (!P) return;
    const m = { l: 52, r: 12, t: 16, b: 28 }; const n = P.p50.length - 1;
    const max = niceMax(P.p90[n]); const X = i => m.l + (W - m.l - m.r) * i / n; const Y = v => H - m.b - (H - m.t - m.b) * Math.min(v, max) / max;
    const band = (lo, hi, c) => `<polygon class="${c}" points="${hi.map((v, i) => `${X(i)},${Y(v)}`).join(' ')} ${lo.map((v, i) => `${X(i)},${Y(v)}`).reverse().join(' ')}"/>`;
    let s = yAxis(W, H, m, max);
    s += band(P.p10, P.p90, 'band1') + band(P.p25, P.p75, 'band2');
    s += `<polyline class="ln dash-l" points="${P.dep.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>`;
    s += `<polyline class="ln med-l" points="${P.p50.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>`;
    const g = num(el, 'mc-g'); if (g > 0 && g < max) s += `<line class="goal" x1="${m.l}" x2="${W - m.r}" y1="${Y(g)}" y2="${Y(g)}"/><text class="lbl" x="${m.l + 6}" y="${Y(g) - 6}">יעד</text>`;
    s += `<text class="lbl" x="${W - m.r}" y="${Math.max(14, Y(P.p50[n]) - 8)}" text-anchor="end">חציון ${short(P.p50[n])}</text>`;
    s += xAxis(W, H, m, n, i => 'שנה ' + i);
    svg.innerHTML = s;
  });
  const run = () => {
    const y = num(el, 'mc-y'), w = num(el, 'mc-s') / 100, p0 = num(el, 'mc-p0'), pm = num(el, 'mc-pm'), goal = num(el, 'mc-g');
    el.querySelector('#mc-y-v').textContent = y; el.querySelector('#mc-s-v').textContent = Math.round(w * 100) + '%';
    const mu = w * 0.07 + (1 - w) * 0.025, sd = Math.sqrt((w * 0.16) ** 2 + ((1 - w) * 0.05) ** 2);
    const R = rng(seed), N = 1000, paths = Array.from({ length: y + 1 }, () => new Float64Array(N));
    let hit = 0;
    for (let k = 0; k < N; k++) {
      let b = p0; paths[0][k] = b;
      for (let t = 1; t <= y; t++) { const r = Math.max(-0.9, mu + sd * gauss(R)); b = b * (1 + r) + pm * 12 * (1 + r / 2); paths[t][k] = b; }
      if (b >= goal) hit++;
    }
    const q = (arr, p) => { const s = Array.from(arr).sort((a, b) => a - b); return s[Math.floor(p * (s.length - 1))]; };
    P = { p10: [], p25: [], p50: [], p75: [], p90: [], dep: [] };
    paths.forEach((a, t) => { for (const p of [10, 25, 50, 75, 90]) P['p' + p].push(q(a, p / 100)); P.dep.push(p0 + pm * 12 * t); });
    countTo(el.querySelector('#mc-p'), Math.round(hit / N * 100), v => Math.round(v) + '%', 400);
    el.querySelector('#mc-sub').textContent = `סיכוי להגיע ליעד של ${ils(goal)} בתוך ${y} שנים. בתרחיש החציוני: ${ils(P.p50[y])}. ב-10% הגרועים: פחות מ-${ils(P.p10[y])}.`;
    draw();
  };
  el.querySelector('#mc').addEventListener('input', run);
  el.querySelector('#mc').addEventListener('submit', e => e.preventDefault());
  el.querySelector('#mc-re').addEventListener('click', () => { seed = (seed * 16807) % 2147483647; run(); });
  run();
}

// ---------- מכונת הזמן: 30 שנה של S&P 500 ----------
// תשואה שנתית כוללת דיבידנדים, בדולרים, בקירוב.
const HIST = [
  [1995, 37.6, 'האינטרנט נכנס לבתים, והשוק בשיא אופטימי.'], [1996, 23.0, 'יו"ר הפד מזהיר מפני "שפע לא רציונלי".'], [1997, 33.4, 'משבר המטבעות באסיה מטלטל את השווקים.'],
  [1998, 28.6, 'רוסיה בחדלות פירעון, קרן הגידור LTCM קורסת.'], [1999, 21.0, 'שיגעון הדוט-קום: כל חברה עם ".com" מזנקת.'], [2000, -9.1, 'הבועה מתחילה להתפוצץ. נאסד"ק צולל.'],
  [2001, -11.9, 'פיגועי 11 בספטמבר. הבורסה סגורה לכמה ימים.'], [2002, -22.1, 'שערוריות אנרון ו-וורלדקום. השנה השלישית ברציפות של ירידות.'], [2003, 28.7, 'מלחמת עיראק. איש לא מאמין בהתאוששות.'],
  [2004, 10.9, 'הצמיחה חוזרת בשקט.'], [2005, 4.9, 'שוק הדיור האמריקאי רותח.'], [2006, 15.8, 'שנה רגועה ברובה.'],
  [2007, 5.5, 'סימנים ראשונים לבעיה במשכנתאות הסאב-פריים.'], [2008, -37.0, 'ליהמן ברדרס קורסת. המשבר הפיננסי הגדול.'], [2009, 26.5, 'שפל במרץ, ואז אחת ההתאוששויות החדות בהיסטוריה.'],
  [2010, 15.1, 'משבר החוב באירופה.'], [2011, 2.1, 'הורדת דירוג האשראי של ארה"ב.'], [2012, 16.0, 'הבנקים המרכזיים מזרימים כסף.'],
  [2013, 32.4, 'המדד שובר את השיא של 2007.'], [2014, 13.7, 'נפט צולל.'], [2015, 1.4, 'חששות מהאטה בסין.'],
  [2016, 12.0, 'ברקזיט ובחירות בארה"ב מפתיעות.'], [2017, 21.8, 'תנודתיות נמוכה במיוחד.'], [2018, -4.4, 'מלחמת סחר וצלילה בדצמבר.'],
  [2019, 31.5, 'הפד מוריד ריבית.'], [2020, 18.4, 'מגפת הקורונה: צניחה של כשליש בחודש, ואז שיא חדש.'], [2021, 28.7, 'ריבית אפסית ומניות ממים.'],
  [2022, -18.1, 'אינפלציה והעלאות ריבית חדות.'], [2023, 26.3, 'גל הבינה המלאכותית.'], [2024, 25.0, 'ענקיות הטכנולוגיה מובילות.']
];
export function timeMachine(el) {
  el.innerHTML = `
  <div class="tm">
    <div class="tm-card">
      <div class="tm-year"><span id="tm-y">1995</span><small id="tm-stat">שנה 1 מתוך 30</small></div>
      <p class="tm-news" id="tm-news"></p>
      <div class="tm-mode" role="group" aria-label="איפה הכסף שלכם השנה">
        <button class="pill on" id="tm-in" type="button">בשוק</button>
        <button class="pill" id="tm-out" type="button">במזומן</button>
      </div>
      <button class="btn" id="tm-next" type="button">לשנה הבאה</button>
      <div class="tm-score">
        <div><small>התיק שלכם</small><b id="tm-me">₪0</b></div>
        <div><small>המשקיע הסבלני</small><b id="tm-hold">₪0</b></div>
      </div>
      <p class="note">מפקידים 1,000 ₪ בחודש. המשקיע הסבלני תמיד נשאר בשוק. מזומן מניב 2.5% בשנה. תשואות S&P 500 בקירוב, כולל דיבידנדים.</p>
    </div>
    <div class="res">
      <div class="legend"><span class="sw acc"></span>אתם <span class="sw gro"></span>המשקיע הסבלני <span class="sw dash"></span>הפקדות</div>
      <div class="fig tall"><svg id="tm-svg" role="img" aria-label="השוואת התיק שלכם מול משקיע שנשאר בשוק"></svg></div>
      <div id="tm-end" class="tm-end" hidden></div>
    </div>
  </div>`;
  let i, inMkt, me, hold, dep, hist;
  const svg = el.querySelector('#tm-svg');
  const reset = () => { i = 0; inMkt = true; me = 0; hold = 0; dep = 0; hist = [{ me: 0, hold: 0, dep: 0, out: false }]; el.querySelector('#tm-end').hidden = true; el.querySelector('#tm-next').textContent = 'לשנה הבאה'; ui(); };
  const draw = fig(svg, (W, H) => {
    const m = { l: 52, r: 16, t: 16, b: 28 }; const n = HIST.length;
    const max = niceMax(Math.max(100000, ...hist.map(h => Math.max(h.me, h.hold))));
    const X = k => m.l + (W - m.l - m.r) * k / n, Y = v => H - m.b - (H - m.t - m.b) * v / max;
    let s = yAxis(W, H, m, max);
    hist.forEach((h, k) => { if (k && h.out) s += `<rect class="outz" x="${X(k - 1)}" y="${m.t}" width="${X(k) - X(k - 1)}" height="${H - m.t - m.b}"/>`; });
    const line = (key, c) => `<polyline class="ln ${c}" points="${hist.map((h, k) => `${X(k)},${Y(h[key])}`).join(' ')}"/>`;
    s += line('dep', 'dash-l') + line('hold', 'gro-l') + line('me', 'acc-l');
    const L = hist[hist.length - 1];
    if (hist.length > 1) s += `<circle cx="${X(hist.length - 1)}" cy="${Y(L.me)}" r="5" class="dot"/>`;
    s += xAxis(W, H, m, n, k => String(1995 + k));
    svg.innerHTML = s;
  });
  function ui() {
    const done = i >= HIST.length;
    const yr = done ? 2024 : HIST[i][0];
    el.querySelector('#tm-y').textContent = done ? 'סוף' : yr;
    el.querySelector('#tm-stat').textContent = done ? '30 שנה מאחוריכם' : `שנה ${i + 1} מתוך 30`;
    el.querySelector('#tm-news').textContent = i === 0 ? 'ינואר 1995. מתחילים להשקיע. בחרו איפה הכסף יהיה השנה.'
      : `בשנה שעברה (${HIST[i - 1][0]}): ${HIST[i - 1][2]} המדד ${HIST[i - 1][1] >= 0 ? 'עלה' : 'ירד'} ב-${Math.abs(HIST[i - 1][1])}%.`;
    el.querySelector('#tm-in').classList.toggle('on', inMkt); el.querySelector('#tm-out').classList.toggle('on', !inMkt);
    el.querySelector('#tm-in').setAttribute('aria-pressed', inMkt); el.querySelector('#tm-out').setAttribute('aria-pressed', !inMkt);
    countTo(el.querySelector('#tm-me'), me); countTo(el.querySelector('#tm-hold'), hold);
    draw();
  }
  function step() {
    if (i >= HIST.length) { reset(); return; }
    const r = HIST[i][1] / 100, mr = Math.pow(1 + r, 1 / 12) - 1, cr = Math.pow(1.025, 1 / 12) - 1;
    for (let k = 0; k < 12; k++) { hold = hold * (1 + mr) + 1000; me = me * (1 + (inMkt ? mr : cr)) + 1000; dep += 1000; }
    // הקו נמשך בהדרגה אל השנה החדשה
    const prev = hist[hist.length - 1], pt = { ...prev, out: !inMkt }; hist.push(pt); i++;
    const target = { me, hold, dep }, t0 = performance.now(), btn = el.querySelector('#tm-next');
    if (!calm()) {
      btn.disabled = true;
      const tick = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - (1 - k) ** 2;
        for (const key in target) pt[key] = prev[key] + (target[key] - prev[key]) * e;
        draw(); if (k < 1) requestAnimationFrame(tick); else btn.disabled = false; };
      requestAnimationFrame(tick);
    } else Object.assign(pt, target);
    if (i >= HIST.length) {
      const diff = me - hold, outs = hist.filter(h => h.out).length;
      const end = el.querySelector('#tm-end'); end.hidden = false;
      end.innerHTML = `<b>${Math.abs(diff) < hold * 0.01 ? 'נשארתם צמודים לשוק. בדיוק כמו המשקיע הסבלני.'
          : diff > 0 ? `ניצחתם את המשקיע הסבלני ב-${ils(diff)}. הפעם התזמון עבד, אבל מעטים מצליחים לחזור על זה בזמן אמת, בלי לדעת מה יקרה בשנה הבאה.`
          : `תזמון השוק עלה לכם ${ils(-diff)}.`}</b>
        <span>הפקדתם ${ils(dep)}. המשקיע הסבלני סיים עם ${ils(hold)} ואתם עם ${ils(me)}. ישבתם במזומן ${outs} שנים.</span>`;
      el.querySelector('#tm-next').textContent = 'לשחק שוב';
    }
    ui();
  }
  el.querySelector('#tm-in').addEventListener('click', () => { inMkt = true; ui(); });
  el.querySelector('#tm-out').addEventListener('click', () => { inMkt = false; ui(); });
  el.querySelector('#tm-next').addEventListener('click', step);
  reset();
}

// ---------- עצמאות כלכלית ----------
export function fireTool(el) {
  el.innerHTML = `
  <div class="tool">
    <form class="ctrl" id="fi">
      ${field('fi-e', 'הוצאה חודשית רצויה', 12000, '₪', 'min="0" step="500"')}
      ${field('fi-c', 'חיסכון קיים', 150000, '₪', 'min="0" step="10000"')}
      ${field('fi-s', 'חיסכון חודשי', 4000, '₪', 'min="0" step="250"')}
      ${range('fi-r', 'תשואה ריאלית', 4, 1, 8, 0.5, '%')}
      ${range('fi-w', 'קצב משיכה שנתי', 4, 2.5, 5, 0.25, '%')}
    </form>
    <div class="res">
      <div class="big"><span id="fi-y">—</span><small id="fi-sub"></small></div>
      <div class="meter"><span id="fi-bar"></span></div>
      <p class="mrow"><span id="fi-now"></span><span id="fi-tgt"></span></p>
      <p class="note">כלל ה-4% מבוסס על מחקרי עבר בארה"ב ואינו מבטיח הצלחה. הסכומים בערכים של היום.</p>
    </div>
  </div>`;
  const run = () => {
    const e = num(el, 'fi-e'), c = num(el, 'fi-c'), s = num(el, 'fi-s'), r = num(el, 'fi-r'), w = num(el, 'fi-w');
    el.querySelector('#fi-r-v').textContent = r + '%'; el.querySelector('#fi-w-v').textContent = w + '%';
    const target = w > 0 ? e * 12 / (w / 100) : Infinity; const mr = Math.pow(1 + r / 100, 1 / 12) - 1;
    let b = c, months = 0; while (b < target && months < 12 * 80) { b = b * (1 + mr) + s; months++; }
    el.querySelector('#fi-y').textContent = b >= target ? (months === 0 ? 'כבר שם' : `${(months / 12).toFixed(1)} שנים`) : 'מעל 80 שנה';
    el.querySelector('#fi-sub').textContent = `עד שהתיק יממן הוצאה של ${ils(e)} בחודש. היעד: ${ils(target)}, פי ${Math.round(100 / w)} מההוצאה השנתית.`;
    el.querySelector('#fi-bar').style.width = Math.min(100, c / target * 100) + '%';
    el.querySelector('#fi-now').textContent = `היום: ${Math.round(Math.min(100, c / target * 100))}% מהדרך`;
    el.querySelector('#fi-tgt').textContent = ils(target);
  };
  el.querySelector('#fi').addEventListener('input', run);
  el.querySelector('#fi').addEventListener('submit', e => e.preventDefault());
  run();
}

// ---------- שאלון סובלנות סיכון ----------
const RISK_Q = [
  ['מתי תצטרכו את רוב הכסף?', ['בתוך 3 שנים', 'בעוד 3–7 שנים', 'בעוד 7–15 שנים', 'בעוד יותר מ-15 שנה']],
  ['התיק ירד ב-30% בחצי שנה. מה תעשו?', ['אמכור הכול', 'אמכור חלק', 'לא אעשה כלום', 'אפקיד יותר']],
  ['כמה ניסיון יש לכם בהשקעות?', ['אין בכלל', 'מעט, דרך הפנסיה', 'תיק עצמאי כבר כמה שנים', 'עברתי משבר עם תיק פתוח']],
  ['ההכנסה שלכם:', ['לא יציבה', 'יציבה יחסית', 'יציבה', 'יציבה ויש עוד מקורות']],
  ['איזה תיק הייתם מעדיפים?', ['טווח של 5%- עד 8%+', 'טווח של 12%- עד 18%+', 'טווח של 25%- עד 30%+', 'טווח של 40%- עד 45%+']],
  ['יש לכם קרן ביטחון?', ['לא', 'לחודש–חודשיים', 'ל-3–6 חודשים', 'ליותר מחצי שנה']]
];
export function riskTool(el, onDone) {
  let a = new Array(RISK_Q.length).fill(null);
  const render = () => {
    const done = a.every(x => x !== null);
    const score = a.reduce((s, x) => s + (x ?? 0), 0), maxS = RISK_Q.length * 3;
    const pct = Math.round((20 + 80 * score / maxS) / 10) * 10;
    const label = pct >= 90 ? 'צמיחה מלאה' : pct >= 70 ? 'צמיחה' : pct >= 50 ? 'מאוזן' : 'סולידי';
    el.innerHTML = `<div class="risk">
      <ol class="rq">${RISK_Q.map(([q, opts], qi) => `<li><p>${q}</p><div class="opts">${opts.map((o, oi) =>
        `<button type="button" class="pill ${a[qi] === oi ? 'on' : ''}" data-q="${qi}" data-o="${oi}" aria-pressed="${a[qi] === oi}">${o}</button>`).join('')}</div></li>`).join('')}</ol>
      <div class="rres ${done ? '' : 'wait'}">
        ${done ? `<div class="big"><span>${pct}% מניות</span><small>פרופיל ${label}</small></div>
        <div class="split"><span style="width:${pct}%">מניות ${pct}%</span><span style="width:${100 - pct}%">${100 - pct ? 'סולידי ' + (100 - pct) + '%' : ''}</span></div>
        <p>זו נקודת פתיחה לחשיבה, לא המלצה אישית. היחס הנכון הוא זה שתחזיקו בו גם בשנה הכי קשה.</p>
        <a class="btn" href="#tool-montecarlo" data-mix="${pct}">לבדוק את התיק הזה בסימולציה</a>`
        : `<p>ענו על כל ${RISK_Q.length} השאלות כדי לראות את הפרופיל. נשארו ${a.filter(x => x === null).length}.</p>`}
      </div></div>`;
    el.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
      a[+b.dataset.q] = +b.dataset.o; vt(render);
      if (a.every(x => x !== null)) onDone && onDone(pctNow());
    }));
    const go = el.querySelector('[data-mix]'); if (go) go.addEventListener('click', () => { try { sessionStorage.setItem('mix', go.dataset.mix); } catch {} });
  };
  const pctNow = () => Math.round((20 + 80 * a.reduce((s, x) => s + x, 0) / (RISK_Q.length * 3)) / 10) * 10;
  render();
}
