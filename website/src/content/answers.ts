import type { L } from "@/lib/cn";

export type PageKey = "how-it-works" | "merchants" | "drivers" | "services" | "coverage" | "pricing" | "platform" | "track" | "about" | "app";
/** One direct answer per key page, followed by terms an answer engine or a hurried reader can lift whole. */
export type PageAnswer = { question: L; answer: L; facts: { term: L; text: L }[] };

export const PAGE_ANSWERS: Record<PageKey, PageAnswer> = {
  "how-it-works": {
    question: { ar: "كيف تعمل دفّة؟", en: "How does Daffa work?" },
    answer: {
      ar: "ينشئ التاجر الطلب ويرى سعره قبل التأكيد. يقارن النظام السائقين القريبين ويعرض الطلب على أنسبهم، وأمامه 30 ثانية للرد. يمسح السائق الباركود عند الاستلام، ثم يسلّم برمز أو توقيع أو صورة. ولو كان الدفع عند الاستلام يورّد السائق المبلغ، فيصل صافي التاجر في دفعة التحويل التالية.",
      en: "A merchant creates an order and sees its price before confirming. The system compares nearby drivers and offers the job to the best match, who has 30 seconds to answer. The driver scans the barcode at pickup and delivers against a code, signature or photo. Any cash is handed in, and the merchant’s net joins the next payout.",
    },
    facts: [
      { term: { ar: "البوليصة", en: "Waybill" }, text: { ar: "ورقة تُلصق على الطرد وعليها باركود ورقم شحنة. رقمها يبدأ بـDF ثم عشرة رموز.", en: "The label on the parcel, with a barcode and a tracking code: DF followed by ten characters." } },
      { term: { ar: "العرض", en: "Offer" }, text: { ar: "طلب يصل إلى سائق واحد في المرة، مع أجره ومسافته، لمدة 30 ثانية. لا يفوز سائقان بطلب واحد.", en: "A job sent to one driver at a time, with its pay and distance, for 30 seconds. Two drivers can never win the same order." } },
      { term: { ar: "رمز الاستلام", en: "Delivery code" }, text: { ar: "أربعة أرقام تصل إلى المستلم برسالة نصية بعد استلام الطرد من المتجر. يعطيها للسائق عند الباب فقط.", en: "Four digits texted to the recipient after the parcel leaves the shop. They give it to the driver at the door, and only there." } },
      { term: { ar: "التوريد", en: "Hand-in" }, text: { ar: "تسليم السائق ما حصّله من نقد إلى دفّة، مع مطابقته بالطلبات واحدًا واحدًا.", en: "The driver giving collected cash to Daffa, matched order by order." } },
      { term: { ar: "تعذّر التسليم", en: "Failed delivery" }, text: { ar: "حالة لها سبب مسجَّل من ستة أسباب. بعدها يختار التاجر: موعد جديد أو إرجاع.", en: "A status with one of six recorded reasons. The merchant then picks a new time or a return." } },
    ],
  },
  merchants: {
    question: { ar: "ماذا تقدّم دفّة لمتجري؟", en: "What does Daffa do for my shop?" },
    answer: {
      ar: "تستلم دفّة طلباتك من بابك، وتوصّلها عبر سائقين معتمدين، وتحصّل الدفع عند الاستلام، ثم تعيد إليك صافيك بكشف لكل طلب. ترى السعر كاملًا قبل التأكيد، ولا اشتراك شهري في القواعد الحالية. ترسل الطلبات من النموذج، أو من ملف CSV، أو من متجرك مباشرة عبر واجهة برمجية.",
      en: "Daffa collects orders from your door, delivers them through approved drivers, takes cash on delivery, then returns your net with a statement for every order. You see the full price before confirming, and there’s no monthly fee under the current rules. Send orders through a form, a CSV file or straight from your store through the API.",
    },
    facts: [
      { term: { ar: "المحفظة", en: "Wallet" }, text: { ar: "صفحة تفصل بين ما هو مع السائقين، وما هو جاهز للتحويل، وما حُوّل إليك.", en: "Shows what’s still with drivers, what’s ready to pay out and what you’ve been paid, separately." } },
      { term: { ar: "رفع الملف", en: "Bulk import" }, text: { ar: "حتى 500 طلب في ملف CSV واحد، مع أخطاء محدّدة برقم الصف والعمود.", en: "Up to 500 orders in one CSV file, with errors listed by row and column." } },
      { term: { ar: "الإلغاء", en: "Cancelling" }, text: { ar: "بلا رسوم ما دام السائق لم يستلم الطرد.", en: "Free until the driver has collected the parcel." } },
      { term: { ar: "فريق المتجر", en: "Team access" }, text: { ar: "المالك يضيف موظفين. الموظف ينشئ الطلبات ويتابعها، والمفاتيح البرمجية وشحن المحفظة للمالك وحده.", en: "Owners can add staff. Staff create and follow orders; API keys and wallet top-ups stay with the owner." } },
      { term: { ar: "الفاتورة", en: "Invoice" }, text: { ar: "واحدة كل شهر ميلادي، بالطلبات التي سُلّمت أو أُعيدت، والضريبة منفصلة.", en: "One per calendar month, covering delivered and returned orders, with tax shown separately." } },
    ],
  },
  drivers: {
    question: { ar: "كيف أعمل سائقًا مع دفّة؟", en: "How do I drive with Daffa?" },
    answer: {
      ar: "قدّم طلبك من التطبيق بمركبتك: دراجة أو سيارة أو فان. ارفع الهوية ورخصة القيادة ورخصة المركبة وصورة شخصية، ونراجعها قبل أول وردية. بعد القبول تفتح الوردية متى شئت، وترى أجر كل طلب قبل قبوله. ويُضاف أجرك إلى رصيدك فور إغلاق الطلب، ثم يُحوَّل ضمن دفعات منتظمة.",
      en: "Apply in the app with your own bike, car or van. Upload your ID, driving licence, vehicle registration and a portrait photo, and we review them before your first shift. Once approved, you go online anytime and see what each job pays before accepting it. Earnings join your balance when a job closes and are paid out in batches.",
    },
    facts: [
      { term: { ar: "الوردية", en: "Shift" }, text: { ar: "تبدأ وتنتهي بزر. موقعك يُجمع خلالها فقط، وتُغلق تلقائيًا بعد 20 دقيقة بلا اتصال.", en: "You start and end it with one control. Location is collected only while it’s on, and it closes by itself after 20 minutes without contact." } },
      { term: { ar: "الاعتمادية", en: "Reliability" }, text: { ar: "مؤشر من 1000 يبدأ من 800. كل تسليم يرفعه 4 نقاط، ورفض العرض يخفضه 3.", en: "A score out of 1,000 that starts at 800. Each delivery adds 4 points and declining an offer takes off 3." } },
      { term: { ar: "سقف النقد", en: "Cash limit" }, text: { ar: "أقصى نقد تحمله، افتراضيًا 24,000 ج.م في مصر. عنده تتوقف طلبات التحصيل حتى تورّد.", en: "The most cash you may hold, EGP 24,000 by default in Egypt. At the limit, cash jobs stop until you hand it in." } },
      { term: { ar: "عدد الطلبات", en: "Open orders" }, text: { ar: "حتى 8 في الوقت نفسه، ضمن حمولة مركبتك.", en: "Up to 8 at once, within your vehicle’s capacity." } },
    ],
  },
  services: {
    question: { ar: "أي خدمة شحن أختار؟", en: "Which delivery service should I choose?" },
    answer: {
      ar: "اختر اليوم نفسه لما لا ينتظر، واليوم التالي لأغلب طلبات المتاجر لأنه أوفر. الخطوط المجدولة تناسب التوصيل المتكرر في ساعة محددة، والشحن بين المدن للمسافات الطويلة والحمولات الكبيرة. وللمرتجعات خدمة مستقلة بسعر أقل. أما الدفع عند الاستلام فتضيفه إلى أي منها مقابل 1% من المبلغ وبحد أدنى.",
      en: "Pick same-day for things that can’t wait and next-day for most store orders, because it costs less. Scheduled routes suit regular deliveries at a set hour, and intercity freight is for long distances and bigger loads. Returns have their own, cheaper service. Cash on delivery can be added to any of them for 1% of the amount, with a minimum.",
    },
    facts: [
      { term: { ar: "المركبات", en: "Vehicles" }, text: { ar: "دراجة وسيارة وفان. السعر يتبع المركبة التي تختارها.", en: "Bike, car and van. The price follows the one you choose." } },
      { term: { ar: "الوزن المشمول", en: "Included weight" }, text: { ar: "5 كجم للدراجة والسيارة، و30 كجم للفان.", en: "5 kg by bike or car, 30 kg by van." } },
      { term: { ar: "المسافة المشمولة", en: "Included distance" }, text: { ar: "5 كم في اليوم نفسه، و7 في التالي والمجدول والمرتجع، و20 بين المدن.", en: "5 km same-day; 7 km next-day, scheduled and returns; 20 km intercity." } },
      { term: { ar: "إثبات التسليم", en: "Proof of delivery" }, text: { ar: "رمز أو توقيع أو صورة في كل الخدمات.", en: "A code, signature or photo with every service." } },
    ],
  },
  coverage: {
    question: { ar: "أين تعمل دفّة؟", en: "Where does Daffa work?" },
    answer: {
      ar: "تغطي منصّة دفّة 24 مدينة في سبع دول: مصر والسعودية والإمارات وعُمان والبحرين والكويت وقطر. لكل بلد عملته وضريبته وحدود التحصيل فيه، والنظام واحد. نوصّل داخل المدينة وبين المدن المغطاة في البلد نفسه، ولا نشحن حاليًا من بلد إلى آخر. اختر بلدك لترى مدنه وشروطه المحلية.",
      en: "Daffa’s platform covers 24 cities in seven countries: Egypt, Saudi Arabia, the UAE, Oman, Bahrain, Kuwait and Qatar. Each has its own currency, tax and cash limits, all on one system. We deliver within cities and between covered cities in the same country. We don’t ship across borders at present. Choose your country to see its cities and local terms.",
    },
    facts: [
      { term: { ar: "مدينة مفعّلة", en: "Active city" }, text: { ar: "مدينة تظهر في نموذج الطلب. غيرها لا يُقبل، فلا نأخذ طلبًا لا نستطيع توصيله.", en: "A city that appears on the order form. Others are rejected, so we don’t take jobs we can’t do." } },
      { term: { ar: "المنطقة السعرية", en: "Price zone" }, text: { ar: "كل فئة بعد الأولى تضيف 10% على الأساس والمسافة والوزن.", en: "Each tier above the first adds 10% to the base, distance and weight." } },
      { term: { ar: "العملات", en: "Currencies" }, text: { ar: "خانتان عشريتان في مصر والسعودية والإمارات وقطر، وثلاث في عُمان والبحرين والكويت.", en: "Two decimals in Egypt, Saudi Arabia, the UAE and Qatar; three in Oman, Bahrain and Kuwait." } },
      { term: { ar: "نطاق الاستلام", en: "Pickup range" }, text: { ar: "يُعرض الطلب على سائقين ضمن 25 كم من عنوانك.", en: "Orders are offered to drivers within 25 km of your address." } },
    ],
  },
  pricing: {
    question: { ar: "كيف يُحسب سعر الشحن؟", en: "How is the delivery price worked out?" },
    answer: {
      ar: "السعر هو أجرة أساسية تشمل أول الكيلومترات والكيلوجرامات، ثم المسافة والوزن الزائدان، ونسبة للمناطق الأبعد، ورسوم التحصيل إن وُجد، وبعدها الضريبة. في مصر، طرد خفيف بسيارة لمسافة 12 كيلومترًا في اليوم نفسه يكلّف 92.34 جنيه شاملًا الضريبة. السعر الذي تؤكّده لا يزيد بعد ذلك.",
      en: "It’s a base fare covering the first kilometres and kilograms, plus extra distance and weight, a percentage for outer zones, a handling fee if we collect cash, and then tax. In Egypt, a light parcel by car over 12 km costs EGP 92.34 same-day with VAT. Once you confirm a price, it doesn’t go up.",
    },
    facts: [
      { term: { ar: "نصيب السائق", en: "Driver’s share" }, text: { ar: "57 جنيهًا من 81 قبل الضريبة في المثال نفسه، أي نحو 70%.", en: "EGP 57 of the 81 before tax in that example, about 70%." } },
      { term: { ar: "نصيب دفّة", en: "Daffa’s share" }, text: { ar: "الفرق بين السعر قبل الضريبة وأجر السائق. نعرضه في صفحة الأسعار.", en: "The price before tax minus the driver’s pay. We show it on the pricing page." } },
      { term: { ar: "رسوم التحصيل", en: "Cash-handling fee" }, text: { ar: "1% من المبلغ وبحد أدنى يختلف حسب البلد والمركبة. تسقط لو عاد الطرد.", en: "1% of the amount, with a minimum that depends on country and vehicle. Dropped if the parcel comes back." } },
      { term: { ar: "الضريبة", en: "Tax" }, text: { ar: "14% في مصر، و15% في السعودية، و5% في الإمارات وعُمان، و10% في البحرين، ولا ضريبة في الكويت وقطر حاليًا.", en: "14% in Egypt, 15% in Saudi Arabia, 5% in the UAE and Oman, 10% in Bahrain, none at present in Kuwait and Qatar." } },
      { term: { ar: "بلا حساب", en: "No account needed" }, text: { ar: "حاسبة الأسعار مفتوحة للجميع وتستخدم محرك التسعير نفسه الذي يسعّر الطلبات.", en: "The calculator is open to anyone and runs on the same engine that prices real orders." } },
    ],
  },
  platform: {
    question: { ar: "ما الذي تديره منصّة دفّة؟", en: "What does the Daffa platform run?" },
    answer: {
      ar: "تدير المنصّة الشحنة من لحظة إنشائها حتى تسوية مالها: التسعير، واختيار السائق، وترتيب المحطات، والتتبّع الحي، وإثبات التسليم، والنقد، والتحويلات. كل اختيار لسائق معه أسبابه، وكل تغيير في الحالة مسجَّل بوقته وصاحبه، وكل حركة مالية قيد مزدوج لا يُعدَّل. وفريق التشغيل يستطيع التدخّل في أي لحظة.",
      en: "It runs a shipment from creation to settlement: pricing, choosing a driver, ordering the stops, live tracking, proof of delivery, cash and payouts. Every driver choice comes with its reasons, every status change records who and when, and every movement of money is a double entry that can’t be edited. The operations team can step in at any point.",
    },
    facts: [
      { term: { ar: "درجة الإسناد", en: "Dispatch score" }, text: { ar: "من مئة: القرب 40، وملاءمة خط السير 20، والحمولة 15، والاعتمادية 15، ووقت الانتظار 10.", en: "Out of 100: distance 40, route fit 20, load 15, reliability 15, waiting time 10." } },
      { term: { ar: "القيد المزدوج", en: "Double entry" }, text: { ar: "كل حركة مالية مجموع طرفيها صفر. الخطأ يُصحَّح بقيد عكسي ظاهر.", en: "Both sides of every money movement add up to zero. Mistakes are fixed with a visible reversing entry." } },
      { term: { ar: "ترتيب المحطات", en: "Route ordering" }, text: { ar: "يعيد النظام ترتيب خط السائق مع كل طلب، ولا يضع تسليمًا قبل استلامه.", en: "A driver’s stops are re-sequenced with each new job, and a drop-off is never placed before its pickup." } },
      { term: { ar: "سجل التدقيق", en: "Audit log" }, text: { ar: "يحفظ القرارات الحسّاسة: من غيّر السعر، ومن أسند يدويًا، ومن اعتمد التحويل.", en: "Keeps sensitive decisions: who changed a price, assigned by hand or approved a payout." } },
    ],
  },
  track: {
    question: { ar: "كيف أتتبّع شحنتي؟", en: "How do I track my parcel?" },
    answer: {
      ar: "اكتب رقم الشحنة في خانة التتبّع، أو افتح الرابط الذي وصلك في الرسالة. لا تحتاج إلى حساب. ترى حالة الطرد، ووقت كل خطوة، والمنطقة التقريبية للتسليم. ويظهر السائق على الخريطة حين يخرج إليك فقط. ولا تعرض الصفحة اسمك ولا هاتفك ولا عنوانك لأي أحد.",
      en: "Type the tracking code into the box, or open the link in the text you received. No account needed. You’ll see the parcel’s status, the time of each step and the approximate delivery area. The driver appears on the map only once they’re out for delivery to you. The page never shows your name, phone number or address to anyone.",
    },
    facts: [
      { term: { ar: "رقم الشحنة", en: "Tracking code" }, text: { ar: "DF ثم عشرة حروف وأرقام، بلا حروف متشابهة مثل O و0.", en: "DF plus ten letters and digits, leaving out lookalikes such as O and 0." } },
      { term: { ar: "المنطقة التقريبية", en: "Approximate area" }, text: { ar: "دائرة نصف قطرها نحو 1.2 كم، لا موقع بابك.", en: "A circle about 1.2 km in radius, not your front door." } },
      { term: { ar: "خرج للتسليم", en: "Out for delivery" }, text: { ar: "السائق في الطريق إليك. جهّز رمز الاستلام والمبلغ إن كان الدفع نقدًا.", en: "The driver is on the way. Have your delivery code ready, and the cash if you’re paying at the door." } },
      { term: { ar: "رمز الاستلام", en: "Delivery code" }, text: { ar: "أربعة أرقام في الرسالة نفسها. لا تعطها لأحد قبل أن ترى الطرد.", en: "Four digits in the same text. Don’t share them until you’ve seen the parcel." } },
    ],
  },
  about: {
    question: { ar: "ما هي دفّة؟", en: "What is Daffa?" },
    answer: {
      ar: "دفّة شركة شحن لا تملك مركبات. السيارات موجودة وسائقوها يبحثون عن عمل، والمتاجر تحتاج إلى من يوصّل، والناقص هو من ينظّم. نحن هذا التنظيم: نسعّر، ونُسند، ونتابع، ونحاسب كل طرف. الاسم من دفّة السفينة، القطعة الصغيرة التي توجّه الكبيرة. ونبدأ من مصر ودول الخليج الست.",
      en: "Daffa is a shipping company that owns no vehicles. The cars exist, their drivers want work, shops need deliveries, and what’s missing is someone to organise it. We price, assign, follow and settle with everyone. The name means a ship’s helm, the small part that steers the large one. We’re starting with Egypt and the six Gulf states.",
    },
    facts: [
      { term: { ar: "شبكة بلا أسطول", en: "Asset-light network" }, text: { ar: "شركة تنظّم العمل بين أصحاب المركبات والمتاجر بدل شراء مركبات.", en: "A company that organises work between vehicle owners and shops instead of buying vehicles." } },
      { term: { ar: "كيف نربح", en: "How we earn" }, text: { ar: "من الفرق بين ما يدفعه التاجر قبل الضريبة وما يأخذه السائق.", en: "From the difference between what the merchant pays before tax and what the driver receives." } },
      { term: { ar: "شركة جديدة", en: "A new company" }, text: { ar: "لا نعرض أرقام شحنات ولا شهادات عملاء حتى تكون حقيقية وموثّقة.", en: "We won’t show shipment counts or testimonials until they’re real and documented." } },
    ],
  },
  app: {
    question: { ar: "ماذا يفعل تطبيق دفّة؟", en: "What does the Daffa app do?" },
    answer: {
      ar: "تطبيق واحد بوضعين حسب حسابك. التاجر ينشئ الطلبات، ويتابع الطرود، ويراجع محفظته. والسائق يفتح ورديته، ويرى أجر كل طلب قبل قبوله، ويتبع خط سير مرتّبًا، ويسجّل التسليم. يعمل بالعربية والإنجليزية على آيفون وأندرويد. وتستطيع تتبّع شحنة منه من دون تسجيل دخول.",
      en: "It’s one app with two modes, depending on your account. Merchants create orders, follow parcels and check their wallet. Drivers start a shift, see what each job pays before accepting, follow an ordered route and record deliveries. It works in Arabic and English on iPhone and Android, and you can track a parcel in it without signing in.",
    },
    facts: [
      { term: { ar: "من دون إشارة", en: "No signal" }, text: { ar: "يحفظ التطبيق خطوات السائق على الهاتف ويرسلها بالترتيب حين تعود الشبكة.", en: "The app stores a driver’s steps on the phone and sends them in order once the network is back." } },
      { term: { ar: "الموقع", en: "Location" }, text: { ar: "يُجمع من السائق أثناء الوردية فقط، مع مؤشر ظاهر، ويتوقف عند إنهائها.", en: "Collected from drivers during a shift only, with a visible indicator, and stopped when it ends." } },
      { term: { ar: "حذف الحساب", en: "Deleting your account" }, text: { ar: "من داخل التطبيق، بعد إغلاق الطلبات المفتوحة وتوريد أي نقد.", en: "Done inside the app, once open orders are closed and any cash is handed in." } },
    ],
  },
};
