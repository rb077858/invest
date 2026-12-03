# מדרגות — אתר קורסים להשקעות בשוק ההון

אתר סטטי מלא (HTML/CSS/JS, בלי build) עם:

- **6 קורסים בשלבים ("מדרגות")**: כל שלב כולל שיעורים קצרים ובוחן. המדרגה הבאה נפתחת רק אחרי ציון 70% ומעלה.
- **אזור אישי**: נקודות ודרגות, רצף ימים, מפת פעילות, תגים, הערות לכל שיעור, פרופיל, תעודת סיום לכל קורס.
- **סימולטורים**: ריבית דריבית, מכונת הזמן (S&P 500 בין 1995 ל-2024), מונטה קרלו של 1,000 עתידים, השפעת דמי ניהול, עצמאות כלכלית, שאלון סובלנות סיכון.
- **ליווי אישי**: עמוד עם רשימת המתנה, מוכן לחיבור עתידי.

## הרצה מקומית
```bash
python3 -m http.server 8000
# ואז לפתוח http://localhost:8000
```

## פריסה ומטמון
האתר מתארח ב-GitHub Pages (reembir.com/invest, מאחורי Cloudflare) וגם ב-Firebase Hosting.
כדי שאף מטמון לא יגיש קוד ישן, `index.html` מוסיף לכתובות של קובצי ה-JS וה-CSS חותמת זמן שמתחלפת כל 10 דקות (import map).
שינוי שנדחף ל-main מופיע באתר תוך כ-10 דקות, בלי צעד בנייה.

## מבנה
| קובץ | תפקיד |
|---|---|
| `index.html` | שלד האתר, ניווט ופוטר |
| `css/style.css` | עיצוב (RTL, מצב כהה, מובייל) |
| `js/data.js` | תוכן הקורסים, הבחנים, המילון והתגים |
| `js/store.js` | משתמשים והתקדמות: Firebase, או localStorage במצב הדגמה |
| `js/firebase-config.js` | הגדרות הפרויקט ב-Firebase |
| `firestore.rules`, `firebase.json` | חוקי אבטחה ופריסה |
| `js/sims.js` | מחשבונים וסימולציות |
| `js/app.js` | ניתוב (hash) ועמודים |

## חיבור ל-Firebase
בלי קונפיגורציה האתר עובד במצב הדגמה (localStorage). כדי לעבור לענן:

1. ב-[Firebase Console](https://console.firebase.google.com) יוצרים פרויקט ומוסיפים Web app.
2. **Authentication → Sign-in method**: מפעילים Email/Password ו-Google.
3. **Firestore Database**: יוצרים מסד נתונים (Production mode).
4. מדביקים את ה-`firebaseConfig` בקובץ `js/firebase-config.js` (ערכים ציבוריים, לא סוד).
5. מעלים את חוקי האבטחה ואת האתר:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use --add        # בוחרים את הפרויקט
   firebase deploy           # מעלה את חוקי Firestore ואת האתר (דרך dist)
   ```
   אפשר גם להדביק ידנית את `firestore.rules` ב-Console תחת Firestore → Rules.
6. אם האתר יושב על דומיין משלכם: **Authentication → Settings → Authorized domains** ← להוסיף אותו.

מבנה הנתונים: `users/{uid}` (התקדמות, הערות, פרופיל) ו-`waitlist` (רשימת ההמתנה לליווי, הוספה בלבד).

## הצעדים הבאים
- להעביר את חישוב הנקודות והתגים ל-Cloud Functions, כדי שמשתמש לא יוכל לערוך אותם בעצמו.
- להוסיף סליקה לקורסים בתשלום ולליווי האישי.
- להוסיף סרטונים לשיעורים (שדה `video` בכל שיעור ב-`data.js`).

> התוכן לימודי בלבד ואינו ייעוץ השקעות.
