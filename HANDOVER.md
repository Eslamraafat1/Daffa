# دليل التسليم: دفّة

هذا الملف لصاحب المشروع. الجزء العربي أولًا، و[النسخة الإنجليزية](#english) بعده. لا تحتاج خبرة برمجية لتشغيل النسخة التجريبية، وستحتاج مطوّرًا أو مسؤول خوادم عند النشر.

## 1. ما الذي بين يديك

| المجلد | ما فيه |
|---|---|
| `website/` | الموقع التعريفي، ولوحة المتجر، ولوحة التشغيل، والواجهة البرمجية التي يعمل عليها كل شيء |
| `mobile-app/` | تطبيق واحد لأجهزة iPhone وAndroid، يفتح وضع التاجر أو وضع السائق بحسب الحساب |

كل مجلد يُثبَّت ويعمل وحده. التطبيق يحتاج عنوان الموقع لأنه يأخذ بياناته منه.

## 2. التشغيل على جهازك

تحتاج **Node.js 22 أو أحدث** من [nodejs.org](https://nodejs.org). لا تحتاج قاعدة بيانات ولا حسابات خارجية.

> ضع المشروع في مسار إنجليزي بلا مسافات، مثل `D:\daffa`. المسارات العربية تُفشل بناء Android على Windows.

**الموقع:**

```bash
cd website
npm install
npm run setup
npm run dev
```

افتح <http://localhost:3000>. الأمر `setup` ينشئ قاعدة بيانات داخل `website/.data` ويضيف بيانات تجريبية.

لترى الخرائط تتحرّك، افتح نافذة أوامر ثانية واكتب:

```bash
cd website
npm run simulate
```

**التطبيق:** والموقع يعمل، في نافذة أخرى:

```bash
cd mobile-app
npm install
npm run web:build
npm run web:serve
```

يفتح التطبيق في المتصفح على <http://localhost:8790>. لتجربته على هاتف حقيقي تحتاج نسخة معاينة، وخطواتها في القسم 8.

## 3. حسابات التجربة

كلمة المرور للجميع: `Daffa-demo-2026`

| الدور | البريد | يفتح |
|---|---|---|
| مدير | `admin@demo.daffa.example` | لوحة التشغيل كاملة |
| موزّع | `dispatch@demo.daffa.example` | التوزيع والسائقون والتذاكر |
| مالية | `finance@demo.daffa.example` | التحصيل والتحويلات والقيود |
| صاحب متجر | `merchant@demo.daffa.example` | لوحة المتجر، وضع التاجر في التطبيق |
| موظف متجر | `staff@demo.daffa.example` | لوحة المتجر بصلاحيات أقل |
| سائق | `driver@demo.daffa.example` | وضع السائق في التطبيق |
| سائق قيد المراجعة | `applicant@demo.daffa.example` | حالة طلب الانضمام |

الدخول برقم الهاتف متاح أيضًا. في التجربة يظهر الرمز في نافذة الأوامر بدل رسالة نصية.

## 4. ماذا أغيّر، وأين

| أريد تغيير | المكان |
|---|---|
| الاسم والشعار النصي والنطاق والهاتف والبريد والحسابات الاجتماعية وبيانات الشركة | `website/src/config/brand.ts` |
| الألوان | `website/src/config/tokens.ts` و`website/src/app/globals.css` |
| الأسعار والضرائب والحدود والمناطق | لوحة التشغيل، صفحات الأسعار والمناطق والإعدادات |
| آراء العملاء | لوحة التشغيل، صفحة الآراء. القسم مخفي في الموقع حتى تضيف رأيًا حقيقيًا |
| نصوص الأسئلة والخدمات والدول | `website/src/content/` |
| المقالات | `website/src/content/blog/`، ملف لكل لغة |
| السياسات | `website/src/content/legal/` |

بعد تغيير `brand.ts` نفّذ من مجلد `website`:

```bash
npm run contract:sync
npm run brand -- http://localhost:3000
```

الأول ينقل الاسم والألوان إلى التطبيق، والثاني يعيد رسم الأيقونات وصور المشاركة، ويحتاج الموقع أن يكون عاملًا.

**تنبيه:** غيّر `iosBundleId` و`androidPackage` قبل أول رفع إلى المتاجر، فلا يمكن تغييرهما بعده.

## 5. ما نحتاجه منك قبل الإطلاق

هذه الأماكن فارغة عمدًا، ولم نخترع لها قيمًا:

- **في `brand.ts`:** البريد والهاتف وواتساب والعنوان، واسم الشركة المسجّل ورقم السجل التجاري والرقم الضريبي، وروابط التواصل الاجتماعي، والنطاق.
- **مراجعة قانونية:** الخصوصية والشروط وسياسة الشحن وحذف الحساب مسودات كاملة عليها تنبيه ظاهر. بعد أن يراجعها محامٍ، اجعل `reviewed: true` فيختفي التنبيه. راجع خصوصًا: وضع السائق المستقل، والتأمين والتعويض عن الفقد، والقانون الواجب التطبيق، ومدد حفظ البيانات، ومكان استضافتها.
- **قرارات تشغيل:** الأسعار الافتتاحية، وحدود التحصيل، وأيام التحويل، وآخر ساعة لقبول الطلبات، والمهل المكتوبة في السياسات.
- **مراجعة محلية:** يقرأ شخص من كل بلد صفحة بلده.
- **نسب الضريبة:** يؤكدها محاسب في كل بلد.
- **السعودية:** العنوان الوطني إلزامي لتسليم الطرود [منذ 1 يناير 2026](https://saudigazette.com.sa/article/657863). النظام يطلبه، لكنه لا يتحقق منه لدى سبل.

## 6. الإعدادات (متغيّرات البيئة)

كلها في `website/.env.example`. انسخه إلى `.env.local` على جهازك، أو `.env` مع Docker، أو أدخل القيم في لوحة Vercel.

| المتغيّر | لماذا | من أين |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | عنوان الموقع. مطلوب وقت البناء | نطاقك، مثل `https://example.com` |
| `BETTER_AUTH_SECRET` | حماية تسجيل الدخول. مطلوب | قيمة عشوائية طويلة: `openssl rand -base64 32` |
| `DATA_ENCRYPTION_KEY` | تشفير حسابات التحويل وأسرار webhooks. اختياري: من دونه يُستخدم `BETTER_AUTH_SECRET`. إذا أضفته فلا تغيّره بعدها | قيمة عشوائية أخرى: `openssl rand -base64 32` |
| `DATABASE_URL` | قاعدة Postgres. مطلوب في الإنتاج | Neon أو Supabase أو خادمك |
| `DATABASE_URL_DIRECT` | عنوان مباشر للتحديث الحي | عند مزوّد القاعدة، إذا كان الأول عبر Pooler |
| `TWILIO_ACCOUNT_SID` `TWILIO_AUTH_TOKEN` `TWILIO_FROM` | رموز الدخول والرسائل | [twilio.com](https://www.twilio.com) |
| `RESEND_API_KEY` `EMAIL_FROM` | البريد | [resend.com](https://resend.com) بعد توثيق نطاقك |
| `WHATSAPP_TOKEN` `WHATSAPP_PHONE_NUMBER_ID` | رسائل واتساب | Meta for Developers، مع قوالب معتمدة |
| `S3_ENDPOINT` `S3_REGION` `S3_BUCKET` `S3_ACCESS_KEY_ID` `S3_SECRET_ACCESS_KEY` | الوثائق والصور الخاصة | أي تخزين متوافق مع S3، مثل Cloudflare R2. اجعل الحاوية خاصة |
| `PAYMOB_SECRET_KEY` `PAYMOB_PUBLIC_KEY` `PAYMOB_HMAC_SECRET` `PAYMOB_INTEGRATION_IDS` | الدفع في مصر | لوحة Paymob |
| `TAP_SECRET_KEY` | الدفع في الخليج | لوحة Tap |
| `EXPO_PUSH_ENABLED` `EXPO_ACCESS_TOKEN` | إشعارات التطبيق | حساب Expo، والقيمة الأولى `true` |
| `OSRM_URL` | مسافة الطريق الحقيقية | خادم OSRM. إن تُرك فارغًا نحسب الخط المستقيم × 1.35 |
| `APPLE_TEAM_ID` `ANDROID_CERT_SHA256` | فتح روابط التتبّع داخل التطبيق | حساب Apple، وPlay Console من App integrity. وقت البناء |
| `DAFFA_HEARTBEAT` `CRON_SECRET` `CRON_GITHUB_REPO` | لـVercel فقط | القيمة `off`، وقيمة عشوائية، واسم المستودع `owner/name` |
| `OPENAI_API_KEY` أو `GEMINI_API_KEY` أو `FAL_KEY` أو `REPLICATE_API_TOKEN` | اختياري: توليد صور جديدة بالأمر `npm run images` | مزوّد الصور |

في الإنتاج يرفض النظام أن يطبع رمز دخول بدل إرساله. لذلك لا يعمل الدخول بالهاتف قبل ضبط Twilio.

## 7. النشر

### الخيار الموصى به: خادم واحد مع Docker

مناسب لأن النظام يحتاج عملية تعمل باستمرار: عرض الطلب على السائق مدته 30 ثانية، والخرائط تتحدّث لحظة بلحظة.

1. استأجر خادم Linux بذاكرة 4 جيجابايت على الأقل، وثبّت Docker.
2. وجّه نطاقك إلى عنوان الخادم.
3. انسخ مجلد `website` إلى الخادم، ثم:

```bash
cp .env.example .env
nano .env
docker compose up -d --build
```

املأ على الأقل: `NEXT_PUBLIC_SITE_URL` و`SITE_DOMAIN` و`BETTER_AUTH_SECRET` و`POSTGRES_PASSWORD` (حروف وأرقام فقط). يجهّز Docker القاعدة والموقع وشهادة HTTPS. لا تُضاف بيانات تجريبية في الإنتاج.

للتحديث: انسخ الملفات الجديدة وأعد الأمر الأخير.

### Vercel مع Postgres مُدار

**الموقع منشور فعلًا على https://daffa-mu.vercel.app** بقاعدة Neon وتخزين ملفات خاص، وكل رفع إلى فرع `main` ينشره من جديد. الخطوات التالية لمن يريد نشره على حساب آخر. لتغيير النطاق: أضفه في Vercel، ثم غيّر `NEXT_PUBLIC_SITE_URL` وأعد النشر.

1. أنشئ مشروعًا مجلده الجذر `website`، وقاعدة Postgres.
2. أدخل المتغيّرات، ومنها `DAFFA_HEARTBEAT=off` و`CRON_SECRET`، وتخزين S3 لأن ملفات Vercel مؤقتة.
3. من جهازك، جهّز القاعدة مرة واحدة: `npm run setup -- --no-demo` و`DATABASE_URL` يشير إليها.
4. انشر.

**قيود يجب أن تعرفها:** خطة Vercel المجانية تشغّل الجدولة مرة واحدة يوميًا، فيشغّلها GitHub كل 5 دقائق من ملف `.github/workflows/heartbeat.yml` بلا أي سر محفوظ هناك: يقبل الموقع تشغيلات المستودع المكتوب في `CRON_GITHUB_REPO` وحده. إذا تغيّر النطاق، فأضف في إعدادات GitHub (Secrets and variables ثم Actions) المتغيّر `SITE_URL` بالعنوان الجديد. GitHub يتأخر كثيرًا: في أول يوم (29 ديسمبر 2026) شغّل الجدولة 3 مرات فقط، أي كل 8 ساعات تقريبًا بدل 5 دقائق. فاعتبره احتياطيًا، واستخدم خدمة مواعيد خارجية تستدعي `POST /api/v1/cron/tick` كل 5 دقائق مع الترويسة `Authorization: Bearer` وقيمة `CRON_SECRET`. ويوقف الجدولة بعد 60 يومًا بلا نشاط في المستودع، وتعيدها من صفحة Actions. وفي الخطة المدفوعة اجعلها كل دقيقة: `* * * * *` في `website/vercel.json`. وما دام أحد يستخدم الموقع أو التطبيق، ينتقل العرض المنتهي إلى سائق آخر خلال نحو 20 ثانية. وإلا فينتظر الموعد التالي، فللتشغيل الفعلي استخدم الخطة المدفوعة أو خادمًا خاصًا. واتصال التحديث الحي يُقطع عند حدّ المدة في خطتك ثم يعود وحده.

### أول مدير

بعد النشر أنشئ أول مدير من الخادم:

```bash
docker compose run --rm setup npm run admin -- you@example.com "الاسم"
```

ومع Vercel: `npm run admin -- you@example.com "الاسم"` من جهازك. يطبع الأمر كلمة مرور مؤقتة تغيّرها بعد الدخول.

### النسخ الاحتياطي

```bash
docker compose exec -T db pg_dump -U daffa -Fc daffa > daffa-$(date +%F).dump
```

شغّله يوميًا، واحفظ النسخة خارج الخادم، ومعها وحدة التخزين `uploads` إن لم تستخدم S3. جرّب الاستعادة قبل الإطلاق وكل ثلاثة أشهر:

```bash
docker compose exec -T db pg_restore -U daffa -d daffa --clean --if-exists < daffa-YYYY-MM-DD.dump
```

مع Postgres المُدار، فعّل النسخ اليومي من لوحة المزوّد.

## 8. رفع التطبيق إلى المتاجر

تحتاج حسابات باسم شركتك: **Expo**، و**Apple Developer Program**، و**Google Play Console**. الأوامر كاملة في [mobile-app/store/submit.md](mobile-app/store/submit.md)، والخطوات باختصار:

1. انشر الموقع على نطاق حقيقي بـHTTPS أولًا.
2. من `mobile-app`: `npx eas-cli login` ثم `npx eas-cli init`.
3. أضف `EXPO_PUBLIC_API_URL` و`EAS_PROJECT_ID` كما في الملف.
4. ابنِ نسخة تجربة: `npx eas-cli build --profile preview --platform android`، وثبّتها على هاتف واختبرها.
5. ابنِ نسخة المتاجر: `npx eas-cli build --profile production --platform all`.
6. ارفعها بأمر `submit`. أول رفع إلى Google Play يكون يدويًا.
7. انسخ الأسماء والأوصاف من `store/listing.json`، وإجابات الخصوصية من `store/answers.md`، وملاحظات المراجع من `store/review-notes.md`.

يحتاج المراجعون في المتجرين إلى حسابات تجربة تعمل على الخادم الحقيقي، فأنشئها قبل الإرسال.

## 9. فحص أن كل شيء سليم

من `website`:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run contract:check
```

الاختبارات الشاملة تستخدم Google Chrome المثبّت على جهازك وقاعدة بيانات منفصلة. ومن `mobile-app`: `npm run typecheck` و`npm run lint` و`npm test` و`npm run doctor` و`npm run store:check`.

## 10. ما لم يُختبر على الخدمة الحقيقية

كُتبت هذه الوصلات بحسب توثيق مزوّديها، ولم تُجرَّب لأنها تحتاج حساباتك: Twilio، وWhatsApp، وResend، وإشعارات Expo، وتخزين S3، وPaymob، وTap، وOSRM، ومولّدات الصور. جرّب كل واحدة في وضع الاختبار قبل الإطلاق. ولم تُجرَّب ملفات Docker ولا Postgres على خادم حقيقي، لأن جهاز البناء لا يحتويهما. ولم يُبنَ التطبيق كنسخة iPhone أو Android، ولم يُشغَّل على هاتف. لذلك جرّب على هاتف حقيقي قبل الرفع: الإشعارات، والموقع في الخلفية، والكاميرا ومسح الباركود، وقارئ الشاشة، وتبديل اللغة.

## 11. حدود معروفة

- **سرعة الصفحة على الهاتف:** قسنا النسخة النهائية 16 مرة بأداة Lighthouse. إمكانية الوصول وأفضل الممارسات وتحسين البحث 100 في كل القياسات، والمحتوى الرئيسي ظهر خلال ثانيتين فيها كلها. تجاوز الأداء هدف 90 في 14 قياسًا من 16: الرئيسية 87 إلى 99، والأسعار 99، والتجّار 96 إلى 100، والمقال 82 إلى 100. وبقي زمن انشغال المعالج تحت 200 مللي ثانية في 9 قياسات من 16، وهو يزيد كلما انشغل الجهاز ببرامج أخرى. أعد القياس على نطاقك الحقيقي: `node scripts/lighthouse.mjs https://example.com ar`.
- **بعد التصميم الجديد للصفحات الداخلية** (30 ديسمبر 2026): قسنا والجهاز مشغول ببرامج أخرى، فجاء الأداء بين 73 و99، وظهر المحتوى الرئيسي خلال ثانية ونصف تقريبًا. النسخة السابقة أعطت في الظروف نفسها 76 إلى 82 لصفحتي الأسعار والتجّار، والجديدة 78 إلى 83. فهذه الأرقام لا تؤكد هدف 90، وتحتاج إلى قياس على جهاز هادئ.
- **صفحات الدول** هي الأبطأ (65 لصفحة مصر، و71 للنسخة السابقة): الخريطة الحية تشغل المعالج ثانيتين إلى أربع ثوانٍ في محاكاة هاتف بطيء.
- **المناطق:** أُعدّت مناطق التسعير لأول مدينتين في كل دولة. أضف الباقي من صفحة المناطق.
- **أرقام حسابات التحويل** مشفّرة في قاعدة البيانات، ولا يراها كاملة إلا صاحبها والمالية والمدير. احفظ نسخة آمنة من `DATA_ENCRYPTION_KEY` و`BETTER_AUTH_SECRET`: من دونهما لا يمكن قراءتها، ويدخلها أصحابها من جديد. ينطبق هذا أيضًا على أسرار توقيع webhooks: يحذف المتجر الـwebhook ويضيفه من جديد. باقي البيانات، مثل الأسماء والعناوين، غير مشفّرة داخل القاعدة، ففعّل تشفير القرص عند مزوّدها.
- **السائقون التجريبيون** يخرجون من الوردية بعد 20 دقيقة بلا إشارة موقع. شغّل `npm run simulate` ليعودوا.

---

<a id="english"></a>

# Handover: Daffa

For the project owner. You don't need programming experience to run the demo. You'll want a developer or server admin for the launch.

## 1. What you have

| Folder | What's inside |
|---|---|
| `website/` | The marketing site, merchant portal, operations dashboard, and the API everything runs on |
| `mobile-app/` | One iPhone and Android app that opens in merchant or driver mode, depending on the account |

Each folder installs and runs on its own. The app needs the website's address, because that's where its data lives.

## 2. Run it on your computer

You need **Node.js 22 or newer** from [nodejs.org](https://nodejs.org). No database or outside accounts required.

> Keep the project in a path with only English letters and no spaces, such as `D:\daffa`. Arabic paths break Android builds on Windows.

**Website:**

```bash
cd website
npm install
npm run setup
npm run dev
```

Open <http://localhost:3000>. `setup` creates a database in `website/.data` and adds demo data.

To see the maps move, open a second terminal:

```bash
cd website
npm run simulate
```

**App:** with the website running, in another terminal:

```bash
cd mobile-app
npm install
npm run web:build
npm run web:serve
```

The app opens in your browser at <http://localhost:8790>. To try it on a real phone you need a preview build (section 8).

## 3. Demo accounts

The password for all of them is `Daffa-demo-2026`.

| Role | Email | Opens |
|---|---|---|
| Admin | `admin@demo.daffa.example` | The whole operations dashboard |
| Dispatcher | `dispatch@demo.daffa.example` | Dispatch, drivers, tickets |
| Finance | `finance@demo.daffa.example` | Cash, payouts, ledger |
| Store owner | `merchant@demo.daffa.example` | Merchant portal, merchant mode in the app |
| Store staff | `staff@demo.daffa.example` | Merchant portal with fewer permissions |
| Driver | `driver@demo.daffa.example` | Driver mode in the app |
| Driver under review | `applicant@demo.daffa.example` | Application status |

You can also sign in with a phone number. In the demo, the code is printed in the terminal instead of being texted.

## 4. What to change, and where

| To change | Go to |
|---|---|
| Name, tagline, domain, phone, email, social links, company details | `website/src/config/brand.ts` |
| Colours | `website/src/config/tokens.ts` and `website/src/app/globals.css` |
| Prices, tax, limits, zones | Operations dashboard: pricing, zones and settings |
| Testimonials | Operations dashboard. The section stays hidden until you add a real one |
| Text about services, countries and questions | `website/src/content/` |
| Articles | `website/src/content/blog/`, one file per language |
| Policies | `website/src/content/legal/` |

After editing `brand.ts`, run these in `website`:

```bash
npm run contract:sync
npm run brand -- http://localhost:3000
```

The first copies the name and colours to the app. The second redraws icons and share images, and needs the site running.

**Important:** change `iosBundleId` and `androidPackage` before the first store upload. They can't be changed afterwards.

## 5. What we need from you before launch

These are blank on purpose. We didn't make anything up.

- **In `brand.ts`:** email, phone, WhatsApp, address, registered company name, commercial registration and tax numbers, social links, and your domain.
- **Legal review:** the privacy policy, terms, shipping policy and account deletion pages are full drafts with a visible notice. Once a lawyer has approved them, set `reviewed: true` and the notice goes away. Pay special attention to drivers' contractor status, insurance and compensation for loss, governing law, data retention and hosting location.
- **Operating decisions:** opening prices, cash limits, payout days, order cut-off times, and the time limits stated in the policies.
- **Local review:** someone from each country should read their country's page.
- **Tax rates:** an accountant in each country should confirm them.
- **Saudi Arabia:** a National Address has been required on parcels [since 1 January 2026](https://saudigazette.com.sa/article/657863). The system asks for it but doesn't check it with SPL.

## 6. Settings (environment variables)

They're all in `website/.env.example`. Copy it to `.env.local` on your computer, `.env` for Docker, or enter the values in Vercel.

| Variable | What it's for | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | The site's address. Needed at build time | Your domain, such as `https://example.com` |
| `BETTER_AUTH_SECRET` | Protects sign-in. Required | A long random value: `openssl rand -base64 32` |
| `DATA_ENCRYPTION_KEY` | Encrypts payout accounts and webhook secrets. Optional: without it, `BETTER_AUTH_SECRET` is used. Once set, don't change it | Another random value: `openssl rand -base64 32` |
| `DATABASE_URL` | Postgres. Required in production | Neon, Supabase or your own server |
| `DATABASE_URL_DIRECT` | Direct address for live updates | Your database provider, if the first goes through a pooler |
| `TWILIO_ACCOUNT_SID` `TWILIO_AUTH_TOKEN` `TWILIO_FROM` | Sign-in codes and texts | [twilio.com](https://www.twilio.com) |
| `RESEND_API_KEY` `EMAIL_FROM` | Email | [resend.com](https://resend.com), after verifying your domain |
| `WHATSAPP_TOKEN` `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp messages | Meta for Developers, with approved templates |
| `S3_ENDPOINT` `S3_REGION` `S3_BUCKET` `S3_ACCESS_KEY_ID` `S3_SECRET_ACCESS_KEY` | Private documents and photos | Any S3-compatible storage, such as Cloudflare R2. Keep the bucket private |
| `PAYMOB_SECRET_KEY` `PAYMOB_PUBLIC_KEY` `PAYMOB_HMAC_SECRET` `PAYMOB_INTEGRATION_IDS` | Payments in Egypt | Paymob dashboard |
| `TAP_SECRET_KEY` | Payments in the Gulf | Tap dashboard |
| `EXPO_PUSH_ENABLED` `EXPO_ACCESS_TOKEN` | App notifications | Your Expo account. Set the first to `true` |
| `OSRM_URL` | Real road distances | An OSRM server. If empty, we use straight-line distance × 1.35 |
| `APPLE_TEAM_ID` `ANDROID_CERT_SHA256` | Opens tracking links in the app | Your Apple account, and App integrity in Play Console. Needed at build time |
| `DAFFA_HEARTBEAT` `CRON_SECRET` `CRON_GITHUB_REPO` | Vercel only | `off`, a random value, and the repository as `owner/name` |
| `OPENAI_API_KEY`, `GEMINI_API_KEY`, `FAL_KEY` or `REPLICATE_API_TOKEN` | Optional: new images with `npm run images` | The image provider |

In production the system refuses to print a sign-in code instead of sending it, so phone sign-in won't work until Twilio is set up.

## 7. Going live

### Recommended: one server with Docker

This suits the system because it needs a process that's always running: a job offer lasts 30 seconds, and the maps update live.

1. Rent a Linux server with at least 4 GB of memory and install Docker.
2. Point your domain at it.
3. Copy the `website` folder to the server, then:

```bash
cp .env.example .env
nano .env
docker compose up -d --build
```

Fill in at least `NEXT_PUBLIC_SITE_URL`, `SITE_DOMAIN`, `BETTER_AUTH_SECRET` and `POSTGRES_PASSWORD` (letters and digits only). Docker sets up the database, the site and HTTPS. Demo data is never added in production.

To update, copy the new files over and run the last command again.

### Vercel with managed Postgres

**The site is already live at https://daffa-mu.vercel.app** with a Neon database and private file storage, and every push to `main` publishes it again. The steps below are for setting it up on another account. To change the domain, add it in Vercel, then change `NEXT_PUBLIC_SITE_URL` and deploy again.

1. Create a project with `website` as its root folder, and a Postgres database.
2. Enter the variables, including `DAFFA_HEARTBEAT=off` and `CRON_SECRET`. You also need S3 storage, because Vercel's own files are temporary.
3. Prepare the database once from your computer: `npm run setup -- --no-demo`, with `DATABASE_URL` pointing to it.
4. Deploy.

**Limits to know about:** Vercel's free plan runs scheduled jobs once a day, so GitHub runs them every 5 minutes from `.github/workflows/heartbeat.yml`, with no secret stored there: the site accepts only runs of the repository named in `CRON_GITHUB_REPO`. If the domain changes, open GitHub's settings (Secrets and variables, then Actions) and add the variable `SITE_URL` with the new address. GitHub runs very late: on the first day (29 December 2026) it ran the schedule only 3 times, about every 8 hours instead of every 5 minutes. Treat it as a backup, and use an outside scheduler that calls `POST /api/v1/cron/tick` every 5 minutes with the header `Authorization: Bearer` and the value of `CRON_SECRET`. GitHub also pauses the schedule after 60 days without activity in the repository; turn it back on from the Actions page. On a paid plan, set every minute: `* * * * *` in `website/vercel.json`. While anybody is using the site or the app, an expired offer moves to another driver within about 20 seconds. Otherwise it waits for the next run, so for real operations use a paid plan or your own server. The live connection is cut at your plan's time limit, then reconnects by itself.

### The first admin

```bash
docker compose run --rm setup npm run admin -- you@example.com "Your name"
```

On Vercel, run `npm run admin -- you@example.com "Your name"` from your computer. It prints a temporary password to change after signing in.

### Backups

```bash
docker compose exec -T db pg_dump -U daffa -Fc daffa > daffa-$(date +%F).dump
```

Run it daily and keep the copy off the server, along with the `uploads` volume if you don't use S3. Test a restore before launch and every three months:

```bash
docker compose exec -T db pg_restore -U daffa -d daffa --clean --if-exists < daffa-YYYY-MM-DD.dump
```

With managed Postgres, turn on daily backups in your provider's dashboard.

## 8. Putting the app in the stores

You need accounts in your company's name: **Expo**, **Apple Developer Program** and **Google Play Console**. Full commands are in [mobile-app/store/submit.md](mobile-app/store/submit.md). In short:

1. Put the website on a real HTTPS domain first.
2. In `mobile-app`: `npx eas-cli login`, then `npx eas-cli init`.
3. Add `EXPO_PUBLIC_API_URL` and `EAS_PROJECT_ID` as described in that file.
4. Make a test build with `npx eas-cli build --profile preview --platform android`, install it on a phone and try it.
5. Make the store builds: `npx eas-cli build --profile production --platform all`.
6. Upload them with `submit`. The first Google Play upload is done by hand.
7. Copy names and descriptions from `store/listing.json`, privacy answers from `store/answers.md`, and reviewer notes from `store/review-notes.md`.

Store reviewers need demo accounts that work on your real server, so create those before submitting.

## 9. Check that everything is healthy

In `website`:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run contract:check
```

The end-to-end tests use Google Chrome on your computer and a separate database. In `mobile-app`: `npm run typecheck`, `npm run lint`, `npm test`, `npm run doctor` and `npm run store:check`.

## 10. Not tested against the live service

These connections follow each provider's documentation but were never run, because they need your accounts: Twilio, WhatsApp, Resend, Expo notifications, S3 storage, Paymob, Tap, OSRM and the image generators. Try each in test mode before launch. The Docker files and Postgres weren't run on a real server, because the build computer has neither. The app wasn't built for iPhone or Android, or run on a phone. Before uploading it, try these on a real phone: notifications, background location, camera and barcode scanning, the screen reader, and switching language.

## 11. Known limits

- **Page speed on phones:** we measured the final version 16 times with Lighthouse. Accessibility, best practices and SEO scored 100 every time, and the main content always appeared within 2 seconds. Performance passed the target of 90 in 14 of the 16 runs: home 87 to 99, pricing 99, merchants 96 to 100, article 82 to 100. Blocking time stayed under 200 ms in 9 of the 16 runs, and grows when the computer is busy with other programs. Measure again on your real domain: `node scripts/lighthouse.mjs https://example.com en`.
- **After the new inner-page design** (30 December 2026): we measured while the computer was busy with other programs. Performance came out between 73 and 99, and the main content appeared in about 1.5 seconds. In the same conditions the previous version scored 76 to 82 on the pricing and merchants pages, and the new one 78 to 83. These numbers don't confirm the target of 90; measure again on a quiet computer.
- **Country pages** are the slowest (65 for Egypt, 71 for the previous version): the live map keeps the processor busy for two to four seconds on a simulated slow phone.
- **Zones:** pricing zones are set up for the first two cities in each country. Add the rest on the zones page.
- **Payout account numbers** are encrypted in the database, and only the owner, finance and admins see them in full. Keep a safe copy of `DATA_ENCRYPTION_KEY` and `BETTER_AUTH_SECRET`: without them the accounts can't be read and their owners must enter them again. The same goes for webhook signing secrets: the store removes the webhook and adds it again. Other data, such as names and addresses, isn't encrypted inside the database, so turn on disk encryption with your database provider.
- **Demo drivers** go off shift after 20 minutes without a location signal. Run `npm run simulate` to bring them back.
