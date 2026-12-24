import type { L } from "@/lib/cn";

export type Source = { label: L; url: string };
export type Post = {
  slug: string; image: string; tag: L; date: string; readingMinutes: number;
  title: L; description: L; answer: L; related: string[]; sources: Source[]; faq: { q: L; a: L }[];
};
const TAG = {
  guide: { ar: "دليل عملي", en: "Field guide" }, money: { ar: "الفلوس", en: "Money" }, drivers: { ar: "للسائقين", en: "For drivers" }, tech: { ar: "الربط التقني", en: "Integration" }, season: { ar: "مواسم", en: "Seasons" },
} satisfies Record<string, L>;

/** Newest first. Bodies live beside this file as `<slug>.<ar|en>.mdx`. */
export const POSTS: Post[] = [
  {
    slug: "ramadan-delivery-plan", image: "blog-ramadan", tag: TAG.season, date: "2026-12-22", readingMinutes: 6,
    title: { ar: "خطة التوصيل في رمضان 2027: ماذا تفعل من الآن حتى العيد", en: "A Ramadan 2027 delivery plan, week by week" },
    description: {
      ar: "متى تجهّز مخزونك، وأي الطلبات تنقلها إلى اليوم التالي، وكيف تختار ساعة تناسب الإفطار: خطة أسبوعية للتوصيل في رمضان 2027 مع أمثلة أسعار محسوبة بالجنيه المصري.",
      en: "When to stock up, which orders to move off same-day, and how to pick delivery hours around iftar. A weekly plan for Ramadan 2027, with prices worked out.",
    },
    answer: {
      ar: "ابدأ قبل رمضان بأربعة أسابيع. راجع مخزون التغليف، وانقل الطلبات غير العاجلة إلى خدمة اليوم التالي، واسأل كل عميل عن ساعة تناسبه بعيدًا عن وقت الإفطار، ثم أعلن في متجرك آخر يوم تقبل فيه طلبات العيد. المتوقع فلكيًا أن يبدأ رمضان يوم 8 فبراير 2027، والكلمة الأخيرة لرؤية الهلال في كل بلد.",
      en: "Start four weeks out. Check your packaging stock, move anything that isn’t urgent to next-day delivery, ask each customer for an hour that avoids iftar, and publish your last order date for Eid. Astronomers expect Ramadan to begin on 8 February 2027, though each country confirms the date by sighting the moon.",
    },
    related: ["what-shipping-costs", "addresses-drivers-can-find", "cash-on-delivery-explained"],
    sources: [
      { label: { ar: "غلف نيوز: الموعد المتوقع لرمضان 2027", en: "Gulf News: expected date of Ramadan 2027" }, url: "https://gulfnews.com/uae/ramadan/when-is-ramadan-2027-the-expected-date-moon-sighting-and-eid-explained-1.500630523" },
    ],
    faq: [
      { q: { ar: "هل ترتفع أسعار دفّة في رمضان؟", en: "Do Daffa’s prices go up in Ramadan?" }, a: { ar: "لا توجد في قواعد التسعير الحالية زيادة موسمية. السعر الذي تراه قبل التأكيد هو سعر الطلب، ولو تغيّرت الأسعار لاحقًا فلن يتأثر طلب أكّدته.", en: "There is no seasonal surcharge in the current price rules. The price you see before confirming is the price of that order, and a later change to the rates doesn’t touch orders you have already confirmed." } },
      { q: { ar: "هل أستطيع تحديد ساعة التسليم؟", en: "Can I set a delivery hour?" }, a: { ar: "تستطيع تحديد موعد للطلب عند إنشائه، ونبدأ البحث عن سائق قبله بساعتين. الموعد يوجّه التشغيل، وليس ضمانًا للوصول في دقيقة بعينها.", en: "You can set a time when you create the order, and we start looking for a driver two hours before it. It guides dispatch. It isn’t a guarantee of arrival to the minute." } },
      { q: { ar: "ماذا لو لم يرد العميل وقت الإفطار؟", en: "What if the customer doesn’t answer at iftar?" }, a: { ar: "يسجّل السائق السبب ويصلك تنبيه. اختر موعدًا جديدًا بعد أن تتفق مع العميل على ساعة محددة، ولا تترك الطلب معلّقًا.", en: "The driver records the reason and you get an alert. Agree an hour with the customer, then reschedule. Don’t leave the order hanging." } },
    ],
  },
  {
    slug: "connect-your-store", image: "blog-api", tag: TAG.tech, date: "2026-12-20", readingMinutes: 7,
    title: { ar: "اربط متجرك بالشحن: ملف CSV أم واجهة برمجية؟", en: "Connecting your store to shipping: CSV file or API?" },
    description: {
      ar: "متى يكفيك ملف CSV، ومتى تحتاج إلى الواجهة البرمجية؟ مقارنة سريعة مع مثال طلب كامل، ومنع تكرار الطلبات، والتحقق من توقيع إشعارات الويب هوك خطوة بخطوة للمطوّرين.",
      en: "When a CSV upload is enough and when you need the API: a side-by-side comparison, a full sample order, safe retries and how to verify webhook signatures.",
    },
    answer: {
      ar: "لو كانت طلباتك تُجمع مرة أو مرتين في اليوم فملف CSV يكفيك، ويقبل حتى 500 صف في المرة. أما لو أردت أن يُنشأ الطلب لحظة الشراء وأن تعود حالته إلى متجرك وحدها، فاستخدم الواجهة البرمجية مع إشعارات الويب هوك. الطريقتان تستعملان الحساب نفسه وقواعد السعر نفسها.",
      en: "If you batch orders once or twice a day, a CSV file is enough: it takes up to 500 rows at a time. If you want a delivery created the moment someone checks out, and its status sent back to your store, use the API with webhooks. Both run on the same account and the same prices.",
    },
    related: ["what-shipping-costs", "addresses-drivers-can-find", "cash-on-delivery-explained"],
    sources: [],
    faq: [
      { q: { ar: "هل يوجد تطبيق جاهز لمنصّات المتاجر؟", en: "Is there a ready-made app for store platforms?" }, a: { ar: "لا توجد حاليًا إضافة جاهزة لمنصّة بعينها. الربط يتم عبر الواجهة البرمجية، أو برفع ملف تصدّره من متجرك.", en: "Not at the moment. You connect through the API, or upload a file exported from your store." } },
      { q: { ar: "ماذا أفعل لو تسرّب المفتاح؟", en: "What if my API key leaks?" }, a: { ar: "ألغِه فورًا من صفحة «المطوّرون» في لوحة المتجر وأنشئ مفتاحًا جديدًا. نحن نحفظ بصمة المفتاح لا المفتاح نفسه، لذلك لا يمكن عرضه مرة ثانية.", en: "Revoke it straight away on the Developers page of your portal and create a new one. We store a hash of the key, not the key itself, so it can’t be shown again." } },
      { q: { ar: "كيف أختبر الإشعارات؟", en: "How do I test webhooks?" }, a: { ar: "أضف عنوانك ثم اضغط زر الإرسال التجريبي. يصلك حدث order.updated برمز طلب قيمته TEST، موقّعًا مثل الإشعارات الحقيقية.", en: "Add your URL and press the test button. You’ll receive an order.updated event with the code TEST, signed exactly like a real one." } },
    ],
  },
  {
    slug: "what-shipping-costs", image: "blog-cost", tag: TAG.money, date: "2026-12-17", readingMinutes: 6,
    title: { ar: "من أين يأتي سعر الشحن؟ فاتورة واحدة مفكوكة بندًا بندًا", en: "What a delivery really costs, line by line" },
    description: {
      ar: "نفكّ فاتورة شحنة واحدة في مصر بندًا بندًا: الأساس والمسافة والوزن والمنطقة والتحصيل والضريبة، ثم نقارن الخدمات والمركبات ونحسب متى يربح الشحن المجاني.",
      en: "One delivery in Egypt, opened up: base, distance, weight, zone, cash handling and tax. Then services and vehicles compared, and when free shipping pays.",
    },
    answer: {
      ar: "يتكوّن سعر الشحنة من أجرة أساسية تشمل أول الكيلومترات والكيلوجرامات، ثم المسافة الزائدة، والوزن الزائد، ونسبة للمناطق الأبعد، ورسوم تحصيل لو كان الدفع عند الاستلام، وأخيرًا الضريبة. أسهل طريقين لخفضه: خدمة اليوم التالي بدل اليوم نفسه، ومركبة على قدّ الطرد لا أكبر منه.",
      en: "A delivery price is a base fare covering the first few kilometres and kilograms, plus extra distance, extra weight, a percentage for outer zones, a cash-handling fee if the customer pays at the door, and tax. The two easiest ways to lower it are next-day instead of same-day, and a vehicle no bigger than the parcel needs.",
    },
    related: ["cash-on-delivery-explained", "fewer-returns", "how-to-pack-a-parcel"],
    sources: [{ label: { ar: "PwC: ضريبة القيمة المضافة في مصر", en: "PwC Tax Summaries: VAT in Egypt" }, url: "https://taxsummaries.pwc.com/egypt/corporate/other-taxes" }],
    faq: [
      { q: { ar: "هل يتغيّر السعر بعد التأكيد؟", en: "Can the price change after I confirm?" }, a: { ar: "لا. يُحفظ السعر مع الطلب لحظة إنشائه. الاستثناء الوحيد في صالحك: لو عاد الطرد إليك تسقط رسوم التحصيل وضريبتها.", en: "No. It’s saved with the order when you create it. The one exception is in your favour: if the parcel comes back, the cash-handling fee and its tax are removed." } },
      { q: { ar: "كم يأخذ السائق من السعر؟", en: "How much of the price goes to the driver?" }, a: { ar: "في مثال المقال يأخذ السائق 60 جنيهًا من أصل 97.60 قبل الضريبة، أي نحو 61%. النسبة تختلف مع المسافة والوزن والمنطقة.", en: "In this article’s example, EGP 60 of the EGP 97.60 before tax, or about 61%. The share moves with distance, weight and zone." } },
      { q: { ar: "كيف تُحسب المسافة؟", en: "How is distance measured?" }, a: { ar: "من نقطة الاستلام إلى موقع المستلم. لو لم تضع الموقع على الخريطة نحسبها إلى وسط المدينة، لذلك يعطيك تحديد الموقع سعرًا أدق.", en: "From your pickup point to the recipient’s pin. Without a pin we measure to the city centre, so setting one gives you a more accurate price." } },
    ],
  },
  {
    slug: "fewer-returns", image: "blog-returns", tag: TAG.money, date: "2026-12-14", readingMinutes: 6,
    title: { ar: "المرتجعات: كم تكلّفك فعلًا، وكيف تقلّلها", en: "Returns: what they cost you and how to have fewer" },
    description: {
      ar: "الفرق بين طرد لم يُسلَّم وطرد أعاده العميل، وتكلفة كل منهما محسوبة بالأرقام، وستة أسباب لفشل التسليم مع علاج كل سبب، وحق العميل في الإرجاع في مصر والسعودية.",
      en: "A failed delivery and a customer return are different problems with different bills. Both are priced here, with six failure reasons and what prevents each.",
    },
    answer: {
      ar: "هناك مرتجعان مختلفان: طرد لم يستلمه العميل فعاد إليك، وتدفع عنه الشحن من دون رسوم التحصيل، وطرد استلمه ثم أراد إعادته، ويحتاج إلى طلب إرجاع مستقل بسعر أقل. أغلب النوع الأول يُمنع قبل خروج الطرد: مكالمة تأكيد، وعنوان بعلامة مميزة، ومبلغ معروف مسبقًا.",
      en: "There are two kinds. A parcel the customer never took comes back, and you pay the delivery without the cash-handling fee. A parcel they took and want to send back needs its own return order at a lower rate. Most of the first kind can be prevented before dispatch: confirm the order, the address and the amount.",
    },
    related: ["addresses-drivers-can-find", "how-to-pack-a-parcel", "what-shipping-costs"],
    sources: [
      { label: { ar: "ترجمة قانون حماية المستهلك المصري 181 لسنة 2018، المواد 17 و21 و40 (أندرسن مصر)", en: "Egypt’s Consumer Protection Law 181 of 2018, articles 17, 21 and 40 (translation by Andersen Egypt)" }, url: "https://eg.andersen.com/wp-content/uploads/2025/07/Law-No.-181-of-2018.pdf" },
      { label: { ar: "وزارة التجارة السعودية: نظام التجارة الإلكترونية", en: "Saudi Ministry of Commerce on the e-commerce law" }, url: "https://mc.gov.sa/en/mediacenter/News/Pages/10-07-19-01.aspx" },
    ],
    faq: [
      { q: { ar: "كم مرة يمكن إعادة المحاولة؟", en: "How many delivery attempts can I have?" }, a: { ar: "لا يضع النظام حدًا ثابتًا اليوم، ولا يضيف رسومًا على إعادة الجدولة. لكن بعد محاولتين فاشلتين اسأل نفسك: هل ما زال العميل يريد الطلب؟", en: "The system sets no fixed cap today and adds no fee for rescheduling. After two failed tries, though, ask whether the customer still wants the order." } },
      { q: { ar: "من يقرّر الإرجاع بعد فشل التسليم؟", en: "Who decides to return a parcel after a failed delivery?" }, a: { ar: "أنت. يصلك تنبيه بالسبب، ثم تختار من لوحة المتجر: موعد جديد أو إرجاع.", en: "You do. You get an alert with the reason, then choose in your portal: a new time, or a return." } },
      { q: { ar: "هل أدفع رسوم التحصيل على طرد مرتجع؟", en: "Do I pay the cash fee on a returned parcel?" }, a: { ar: "لا. عند إغلاق الطلب كمرتجع نحذف رسوم التحصيل والضريبة عليها، ويبقى باقي سعر الشحن.", en: "No. When the order closes as returned, the cash-handling fee and its tax come off. The rest of the delivery price stands." } },
    ],
  },
  {
    slug: "bike-car-or-van", image: "blog-car", tag: TAG.drivers, date: "2026-12-11", readingMinutes: 6,
    title: { ar: "دراجة أم سيارة أم فان؟ احسب صافي ربحك قبل أن تبدأ", en: "Bike, car or van: work out what you’d really earn" },
    description: {
      ar: "كم يدفع الطلب نفسه لصاحب الدراجة والسيارة والفان؟ وكيف تحسب الوقود والكيلومترات بلا أجر؟ طريقة من أربع خطوات ومثال يوم كامل في مصر، لتعرف صافي ربحك مقدّمًا.",
      en: "What the same job pays a bike, a car and a van, how to count fuel and unpaid kilometres, and a full sample day in Egypt, so you know your net first.",
    },
    answer: {
      ar: "المركبة الأكبر تأخذ أجرًا أعلى عن الطلب وتستهلك أكثر، لذلك لا تقارن الأجر وحده. اجمع أجور يومك، ثم اطرح تكلفة كل كيلومتر قطعته، بما فيها الطريق إلى نقطة الاستلام. الدراجة تناسب الطرود الصغيرة في الزحام، والسيارة أغلب طلبات المتاجر، والفان الحمولات التي تملؤه فعلًا.",
      en: "A bigger vehicle earns more per job and costs more to run, so don’t compare pay alone. Add up a day’s payouts, then subtract the cost of every kilometre you drove, including the trip to each pickup. Bikes suit small parcels in traffic, cars suit most store orders, and vans pay off when they’re actually full.",
    },
    related: ["cash-on-delivery-explained", "addresses-drivers-can-find", "what-shipping-costs"],
    sources: [],
    faq: [
      { q: { ar: "هل أستطيع رفض الطلب؟", en: "Can I turn an offer down?" }, a: { ar: "نعم. أمامك 30 ثانية للرد. الرفض يخفض مؤشر الاعتمادية قليلًا (3 نقاط من 1000)، وكل تسليم ناجح يرفعه 4 نقاط.", en: "Yes. You have 30 seconds to answer. Declining lowers your reliability score slightly (3 points out of 1,000), and each completed delivery adds 4." } },
      { q: { ar: "كم طلبًا أحمل في المرة الواحدة؟", en: "How many orders can I carry at once?" }, a: { ar: "حتى 8 طلبات مفتوحة افتراضيًا، بشرط ألا تتجاوز الحمولة التي سجّلتها لمركبتك.", en: "Up to 8 open orders by default, as long as you stay within the load capacity you registered for your vehicle." } },
      { q: { ar: "متى أستلم أرباحي؟", en: "When do I get paid?" }, a: { ar: "يُضاف أجر الطلب إلى رصيدك فور إغلاقه، ثم يحوّله فريق المالية ضمن دفعات التحويل. ترى الرصيد والتحويلات في صفحة الأرباح.", en: "Each job is added to your balance as soon as it closes, and the finance team pays balances out in batches. Your balance and transfers are on the earnings screen." } },
    ],
  },
  {
    slug: "cash-on-delivery-explained", image: "blog-cod", tag: TAG.money, date: "2026-12-09", readingMinutes: 6,
    title: { ar: "الدفع عند الاستلام: أين تكون فلوسك في كل لحظة؟", en: "Cash on delivery: where your money is at every step" },
    description: {
      ar: "تتبّع ألف جنيه من يد العميل إلى حسابك: من يحملها، ومتى تُسجَّل، وكم يُخصم، ومتى تصبح جاهزة للتحويل، مع حدود المبالغ في سبع دول وأسئلة لأي شركة شحن قبل التعاقد.",
      en: "Follow EGP 1,000 from your customer’s hand to your account: who holds it, when it’s recorded, what’s deducted, plus the cash limits in seven countries.",
    },
    answer: {
      ar: "في الدفع عند الاستلام يحصّل السائق المبلغ كاملًا، ويُسجَّل عليه فورًا باسم طلبك. بعد أن يورّده لدفّة يظهر الصافي في محفظتك جاهزًا للتحويل، أي المبلغ ناقص سعر الشحن. رسوم التحصيل 1% من المبلغ وبحد أدنى، وتدخل ضمن السعر الذي تراه قبل تأكيد الطلب.",
      en: "With cash on delivery, the driver collects the full amount and it’s recorded against their name immediately. Once they hand it in to Daffa, your net shows in your wallet as ready to pay out: the cash minus the delivery price. Handling costs 1% of the amount, with a minimum, and it’s included in the price you see before confirming.",
    },
    related: ["what-shipping-costs", "fewer-returns", "bike-car-or-van"],
    sources: [{ label: { ar: "PwC: ضريبة القيمة المضافة في مصر", en: "PwC Tax Summaries: VAT in Egypt" }, url: "https://taxsummaries.pwc.com/egypt/corporate/other-taxes" }],
    faq: [
      { q: { ar: "هل يمكن للعميل دفع جزء من المبلغ؟", en: "Can the customer pay part of the amount?" }, a: { ar: "لا. لا يستطيع السائق إغلاق التسليم إلا بالمبلغ المسجَّل كاملًا. لو اتفقتما على خصم، فألغِ الطلب وأنشئه بالمبلغ الجديد قبل أن يستلمه السائق.", en: "No. The driver can only close the delivery with the exact amount on the order. If you’ve agreed a discount, cancel the order and create it again with the new amount before pickup." } },
      { q: { ar: "ماذا لو كان الشحن مدفوعًا مسبقًا؟", en: "What if the order is already paid for?" }, a: { ar: "اترك مبلغ التحصيل صفرًا. لا تُحسب رسوم تحصيل، ويُخصم سعر الشحن من رصيد محفظتك، أو تسدّده بشحن المحفظة.", en: "Leave the cash amount at zero. There’s no handling fee, and the delivery price comes off your wallet balance, or you top the wallet up to cover it." } },
      { q: { ar: "متى يصلني التحويل؟", en: "When will the transfer reach me?" }, a: { ar: "بعد أن يورّد السائق المبلغ، يدخل صافيك في دفعة التحويل التالية التي يُصدرها فريق المالية، ويصلك إشعار برقم مرجعي.", en: "Once the driver has handed the cash in, your net joins the next payout batch issued by the finance team, and you’re notified with a reference number." } },
    ],
  },
  {
    slug: "how-to-pack-a-parcel", image: "blog-packing", tag: TAG.guide, date: "2026-12-06", readingMinutes: 6,
    title: { ar: "كيف تغلّف طردًا يصل كما خرج من عندك", en: "How to pack a parcel so it arrives the way it left" },
    description: {
      ar: "صندوق مناسب، وحشو لا يترك فراغًا، ولصق على شكل H، وبوليصة تُقرأ من أول مسحة. دليل تغليف قصير مع جدول لكل نوع من البضاعة، وحساب ما يضيفه الوزن إلى السعر.",
      en: "The right box, no empty space, tape in an H and a label that scans first time. A short packing guide with a table by product and the cost of extra weight.",
    },
    answer: {
      ar: "اختر صندوقًا سليمًا أكبر قليلًا من المنتج، ولفّ كل قطعة وحدها، واملأ الفراغ حتى لا يتحرك شيء عند هزّ الصندوق، ثم الصق الفتحات على شكل حرف H. ضع البوليصة على سطح مستوٍ بلا طيّات، وزِن الطرد بعد إغلاقه لا قبله، لأن الوزن المسجَّل هو الذي يحدّد السعر والمركبة.",
      en: "Use a sound box slightly larger than the product, wrap each item separately, and fill the gaps until nothing moves when you shake it. Tape the seams in an H. Put the waybill on one flat side with no folds, and weigh the parcel after sealing it, because the weight you enter sets the price and the vehicle.",
    },
    related: ["what-shipping-costs", "fewer-returns", "bike-car-or-van"],
    sources: [],
    faq: [
      { q: { ar: "هل يفحص السائق محتوى الطرد؟", en: "Does the driver check what’s inside?" }, a: { ar: "لا. يطابق السائق رمز البوليصة بالطلب ويستلم الطرد مغلقًا. أنت المسؤول عن وصف المحتوى وعن تغليفه.", en: "No. They match the code on the waybill to the order and take the parcel sealed. Describing the contents and packing them well is up to you." } },
      { q: { ar: "هل أكتب «قابل للكسر» على الصندوق؟", en: "Should I write “fragile” on the box?" }, a: { ar: "اكتبها، وأضفها إلى ملاحظات الطلب ليراها السائق. لكن لا تعتمد عليها: التغليف الجيد يحمي، والملصق ينبّه فقط.", en: "Yes, and add it to the order notes so the driver sees it. Just don’t rely on it. Good packing protects; a sticker only warns." } },
      { q: { ar: "ماذا يحدث لو وصل الطرد متضررًا؟", en: "What happens if a parcel arrives damaged?" }, a: { ar: "يسجّل السائق «الطرد متضرر» سببًا لعدم التسليم ويصلك تنبيه. افتح تذكرة دعم برقم الشحنة وأرفق وصفًا واضحًا.", en: "The driver records “parcel damaged” as the reason and you’re alerted. Open a support ticket with the tracking code and describe what happened." } },
    ],
  },
  {
    slug: "addresses-drivers-can-find", image: "blog-address", tag: TAG.guide, date: "2026-12-03", readingMinutes: 6,
    title: { ar: "عنوان يصل إليه السائق من أول مرة", en: "How to write an address a driver can actually find" },
    description: {
      ar: "ما الذي تطلبه من عميلك في مصر والسعودية والإمارات والكويت وقطر والبحرين وعُمان ليصل السائق من أول محاولة؟ رسالة جاهزة، وجدول لكل بلد، ومثال قبل التعديل وبعده.",
      en: "What to ask customers for in Egypt and each Gulf country so the driver gets there first time: a ready-made message, a table by country and a before-and-after.",
    },
    answer: {
      ar: "العنوان الجيد فيه ستة أشياء: المدينة والحي، والشارع، ورقم المبنى، والدور والشقة، وعلامة مميزة يراها السائق من الطريق، ورقم هاتف يرد. وأضف إليها الموقع على الخريطة كلما استطعت، لأن السعر وخط السير يُحسبان منه. وفي السعودية اطلب العنوان الوطني المختصر قبل أي شيء.",
      en: "A good address has six parts: city and district, street, building number, floor and flat, a landmark you can see from the road, and a phone that gets answered. Add a map pin whenever you can, because the price and the route are worked out from it. In Saudi Arabia, ask for the short National Address first.",
    },
    related: ["fewer-returns", "ramadan-delivery-plan", "connect-your-store"],
    sources: [
      { label: { ar: "البريد السعودي سبل: العنوان الوطني", en: "SPL (Saudi Post): National Address" }, url: "https://splonline.com.sa/en/national-address-1/" },
      { label: { ar: "جامعة كاوست: إلزام العنوان الوطني للشحنات من 1 يناير 2026", en: "KAUST notice: National Address required for deliveries from 1 January 2026" }, url: "https://cc.kaust.edu.sa/latest-news/2025/12/10/important-update--national-address-now-required-for-all-deliveries" },
      { label: { ar: "غلف نيوز: ما هو رقم مكاني؟", en: "Gulf News: what is a Makani number?" }, url: "https://gulfnews.com/living-in-uae/housing/makani-number-what-is-it-and-why-do-you-need-it-1.1606302505909" },
      { label: { ar: "HERE: أرقام العناوين في الكويت وتطبيق كويت فايندر", en: "HERE: electronic address numbers in Kuwait and Kuwait Finder" }, url: "https://www.here.com/learn/blog/kuwait-finder-navigation-here" },
      { label: { ar: "ذا بينينسولا: لوحات «عنواني» في قطر", en: "The Peninsula: My Address plates in Qatar" }, url: "https://thepeninsulaqatar.com/article/20/05/2023/cgis-installs-269123-my-address-building-plates" },
      { label: { ar: "الاتحاد البريدي العالمي: صيغة العناوين في البحرين", en: "Universal Postal Union: addressing in Bahrain" }, url: "https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/bhrEn.pdf" },
    ],
    faq: [
      { q: { ar: "هل يرى الناس عنوان العميل في صفحة التتبّع؟", en: "Can people see the customer’s address on the tracking page?" }, a: { ar: "لا. تعرض صفحة التتبّع العامة الحالة والمدينة ومنطقة تقريبية فقط، من دون اسم أو هاتف أو عنوان.", en: "No. The public tracking page shows the status, the city and an approximate area. No name, phone number or address." } },
      { q: { ar: "ماذا لو كتبت عنوانًا خاطئًا بعد التأكيد؟", en: "What if I spot a mistake after confirming?" }, a: { ar: "لو لم يستلم السائق الطرد بعد، فألغِ الطلب وأنشئه من جديد بالعنوان الصحيح. ولو استلمه فافتح تذكرة دعم برقم الشحنة فورًا.", en: "If the driver hasn’t collected the parcel, cancel the order and create it again with the right address. If they have, open a support ticket with the tracking code straight away." } },
      { q: { ar: "هل الموقع على الخريطة ضروري؟", en: "Do I have to set a map pin?" }, a: { ar: "ليس إلزاميًا، لكن من دونه نحسب المسافة إلى وسط المدينة، فتقل دقة السعر وترتيب خط السير.", en: "No, but without one we measure to the city centre, which makes both the price and the route less accurate." } },
    ],
  },
];
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);
