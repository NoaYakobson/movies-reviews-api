# Movie Reviews API

REST API לניהול מאגר סרטים וביקורות, עם הרשמה והתחברות, הרשאות, חיפוש ודירוג ממוצע.

**טכנולוגיות:** Node.js, Express, TypeScript, MongoDB (Mongoose), JWT, Zod, Swagger, Jest.

## התקנה והפעלה

נדרש: Node.js 20 ומעלה, ומסד MongoDB (מקומי או MongoDB Atlas).

```bash
git clone https://github.com/NoaYakobson/movies-reviews-api.git
cd movies-reviews-api
npm install
cp .env.example .env
npm run dev
```

ב-Windows Command Prompt, במקום `cp` כותבים `copy`.

- השרת: http://localhost:3000
- תיעוד Swagger: http://localhost:3000/api-docs

### משתני סביבה

| משתנה | תפקיד | ברירת מחדל |
|---|---|---|
| `PORT` | הפורט של השרת | `3000` |
| `MONGO_URI` | כתובת מסד הנתונים | `mongodb://127.0.0.1:27017/movie-reviews` |
| `JWT_SECRET` | מפתח החתימה של הטוקנים. יש להחליף לערך ארוך ואקראי | ערך לפיתוח בלבד |
| `JWT_EXPIRES_IN` | תוקף הטוקן | `1d` |

### יצירת admin ראשון

אי אפשר להירשם כ-admin. נרשמים כמשתמש רגיל דרך ה-API, ואז מריצים:

```bash
npm run make-admin -- noa@example.com
```

## בדיקות

הבדיקות רצות מול MongoDB בזיכרון, כך שלא צריך מסד נתונים מותקן. בהרצה הראשונה ייתכן שהוא יירד מהאינטרנט.

| פקודה | מה רץ |
|---|---|
| `npm test` | כל הבדיקות |
| `npm run test:unit` | פונקציות, ולידציה ו-middleware בנפרד |
| `npm run test:integration` | ה-services מול מסד נתונים |
| `npm run test:api` | בקשות HTTP לכל נקודות הקצה |
| `npm run test:coverage` | כל הבדיקות עם דוח כיסוי |

הפיתוח נעשה ב-TDD: לכל יכולת נכתבו קודם הבדיקות ואחריהן המימוש, וכך גם סדר ה-commits.

## נקודות קצה

| פעולה | כתובת | הרשאה |
|---|---|---|
| `GET` | `/health` | כולם |
| `POST` | `/api/auth/register` | כולם |
| `POST` | `/api/auth/login` | כולם |
| `GET` | `/api/auth/me` | משתמש מחובר |
| `GET` | `/api/movies` | כולם |
| `POST` | `/api/movies` | משתמש מחובר |
| `GET` | `/api/movies/:id` | כולם |
| `PUT` | `/api/movies/:id` | יוצר הסרט או admin |
| `DELETE` | `/api/movies/:id` | יוצר הסרט או admin |
| `GET` | `/api/movies/:movieId/reviews` | כולם |
| `POST` | `/api/movies/:movieId/reviews` | משתמש מחובר |
| `GET` | `/api/reviews/:id` | כולם |
| `PUT` | `/api/reviews/:id` | כותב הביקורת או admin |
| `DELETE` | `/api/reviews/:id` | כותב הביקורת או admin |
| `GET` | `/api/users` | admin |
| `PATCH` | `/api/users/:id/role` | admin |
| `DELETE` | `/api/users/:id` | admin |

בנקודות קצה מוגנות שולחים את הטוקן שהתקבל בהתחברות:

```
Authorization: Bearer <accessToken>
```

ב-Swagger לוחצים על Authorize ומדביקים את הטוקן.

### חיפוש ועימוד

```
GET /api/movies?search=dark&genre=drama&director=nolan&actor=bale&year=2008&page=1&limit=10
```

כל הפרמטרים אופציונליים ואפשר לשלב ביניהם. החיפוש אינו תלוי באותיות גדולות או קטנות.

### שגיאות

כל השגיאות חוזרות באותו מבנה. `details` מופיע בשגיאות ולידציה:

```json
{
  "error": "Validation failed",
  "details": [{ "field": "rating", "message": "Number must be less than or equal to 10" }]
}
```

| קוד | משמעות |
|---|---|
| 400 | קלט לא תקין |
| 401 | חסרה הזדהות, או שהיא שגויה |
| 403 | אין הרשאה לפעולה |
| 404 | לא נמצא |
| 409 | כבר קיים (אימייל רשום או ביקורת כפולה) |
| 500 | שגיאת שרת |

## מבנה הפרויקט

```
src/
  routes/       נקודות הקצה וה-middleware של כל אחת
  controllers/  קבלת הבקשה והחזרת התשובה
  services/     הלוגיקה והגישה למסד הנתונים
  models/       מודלים של Mongoose
  validation/   סכמות Zod לבדיקת הקלט
  middleware/   הזדהות, הרשאות, ולידציה וטיפול בשגיאות
  errors/       מחלקת השגיאות HttpError
  utils/        פונקציות עזר
  types/        הרחבת הטיפוסים של Express
  docs/         מסמך OpenAPI
  config/       משתני סביבה וחיבור למסד
  scripts/      סקריפט make-admin
tests/
  unit/  integration/  api/  helpers/
```

כל בקשה עוברת באותו מסלול: `routes → controllers → services → models`.

## החלטות תכנון

המטלה השאירה כמה נושאים פתוחים. אלה ההחלטות שקיבלנו:

- **קריאה פתוחה לכולם, כתיבה דורשת הזדהות.** אפשר לעיין במאגר בלי להירשם.
- **נשמר מי יצר כל סרט וכל ביקורת.** רק הוא או admin יכולים לערוך ולמחוק.
- **כל נרשם הוא משתמש רגיל.** רק admin יכול לשנות תפקידים, והוא לא יכול לשנות את התפקיד של עצמו או למחוק את עצמו, כדי שהמערכת לא תישאר בלי admin.
- **שינוי תפקיד ומחיקת משתמש נכנסים לתוקף מיד,** כי המשתמש נטען מהמסד בכל בקשה מוגנת.
- **ביקורת אחת לכל משתמש על כל סרט.** נאכף גם באינדקס ייחודי במסד.
- **הדירוג הוא מספר שלם בין 1 ל-10,** והטקסט אופציונלי.
- **הממוצע ומספר הביקורות מחושבים בכל בקשה ולא נשמרים,** כך שהם תמיד מעודכנים. הממוצע מעוגל לספרה אחת, ולסרט בלי ביקורות הוא `null`.
- **מחיקת סרט מוחקת את הביקורות שלו.** מחיקת משתמש מוחקת את הביקורות שלו, אבל הסרטים שהוסיף נשארים במאגר.
- **הסיסמאות נשמרות מוצפנות עם bcrypt** ולא חוזרות באף תשובה.
