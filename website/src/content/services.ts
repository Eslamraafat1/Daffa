import type { ServiceSlug } from "@/config/services-index";
import type { L } from "@/lib/cn";

type QA = { q: L; a: L };
export type ServiceDetail = {
  slug: ServiceSlug; image: string; question: L; answer: L; suits: L<string[]>; steps: { t: L; b: L }[];
  limits: { k: L; v: L }[]; notCovered: L<string[]>; faq: QA[];
};
/** Starting prices per service, checked against the seed rules by scripts/check-content.ts. Egypt, by car, before VAT. */
export type CompareRow = { slug: ServiceSlug; rule: "same_day" | "next_day" | "scheduled" | "intercity" | "return" | null; baseEgp: number | null; includedKm: number | null; perKmEgp: number | null; when: L; cash: L; bestFor: L };

const weight = { k: { ar: "الوزن", en: "Weight" }, v: { ar: "أول 5 كجم مشمولة للدراجة والسيارة، وأول 30 كجم للفان. ما زاد يُحسب بالكيلو.", en: "The first 5 kg are included by bike or car, the first 30 kg by van. Extra weight is charged per kilogram." } };
const vehicle = { k: { ar: "المركبة", en: "Vehicle" }, v: { ar: "دراجة أو سيارة أو فان. لا يُسند الطرد إلى مركبة أصغر مما طلبت، ولا إلى سائق تجاوز حمولته.", en: "Bike, car or van. A parcel never goes to a smaller vehicle than you asked for, or to a driver who is already full." } };
const inCountry = { ar: "الشحن من بلد إلى آخر. كل حساب يشحن داخل بلده.", en: "Shipping from one country to another. Each account ships within its own country." };
const cold = { ar: "النقل المبرّد أو المجمّد.", en: "Chilled or frozen transport." };
const banned = { ar: "المواد الممنوعة في سياسة الشحن، ومنها النقود والمواد القابلة للاشتعال.", en: "Anything banned in the shipping policy, including cash and flammable goods." };

export const SERVICE_DETAILS: ServiceDetail[] = [
  {
    slug: "same-day", image: "same-day", question: { ar: "ما هو التوصيل في اليوم نفسه؟", en: "What is same-day delivery?" },
    answer: {
      ar: "طرد يُستلم من عندك ويخرج إلى عميلك في اليوم نفسه داخل المدن التي نغطيها. بعد تأكيد الطلب نبحث فورًا عن أنسب سائق قريب، وتتابعه أنت من الاستلام حتى الباب. يناسب ما لا ينتظر: هدية الليلة، أو حلويات، أو عميلًا يقرّر الآن. وكلما أكّدت أبكر زادت فرصة الوصول.",
      en: "Your parcel is collected and sent out to your customer on the same day, within the cities we serve. As soon as you confirm, we look for the best driver nearby, and you follow the parcel from pickup to the door. It’s for things that can’t wait: tonight’s gift, fresh sweets, or a customer deciding right now.",
    },
    suits: { ar: ["متاجر الهدايا والورد والحلويات", "طلب بديل لقطعة وصلت خطأ", "عميل مستعد لدفع فرق السرعة"], en: ["Gift, flower and cake shops", "Replacing an item that arrived wrong", "Customers happy to pay extra for speed"] },
    steps: [
      { t: { ar: "تؤكّد الطلب", en: "You confirm" }, b: { ar: "تكتب بيانات المستلم وترى السعر كاملًا، ثم تؤكّد وتطبع البوليصة.", en: "Enter the recipient’s details, see the full price, confirm and print the waybill." } },
      { t: { ar: "نعرضه على سائق", en: "We offer it to a driver" }, b: { ar: "يصل العرض إلى أنسب سائق، وأمامه 30 ثانية للرد. لو اعتذر ننتقل إلى التالي.", en: "The best match gets the offer and has 30 seconds to answer. If they pass, it goes to the next." } },
      { t: { ar: "يستلم من بابك", en: "It’s collected" }, b: { ar: "يمسح السائق الباركود، وتصل إلى عميلك رسالة فيها رابط التتبّع ورمز الاستلام.", en: "The driver scans the barcode, and your customer gets a text with a tracking link and a delivery code." } },
      { t: { ar: "يسلّم بإثبات", en: "It’s delivered, with proof" }, b: { ar: "برمز من أربعة أرقام، أو توقيع، أو صورة.", en: "A four-digit code, a signature or a photo." } },
    ],
    limits: [{ k: { ar: "المسافة المشمولة", en: "Distance included" }, v: { ar: "أول 5 كم، ثم تُحسب بالكيلومتر.", en: "The first 5 km, then a rate per kilometre." } }, weight, vehicle, { k: { ar: "آخر موعد", en: "Cut-off" }, v: { ar: "لا يوجد موعد ثابت معلن حتى الآن. يعتمد الاستلام على وجود سائق متاح ضمن 25 كم من عنوانك، فأكّد مبكرًا.", en: "No fixed cut-off has been published yet. Pickup depends on a driver being available within 25 km of you, so confirm early." } }],
    notCovered: { ar: ["ضمان الوصول في ساعة محددة.", inCountry.ar, cold.ar, banned.ar], en: ["A guaranteed arrival time.", inCountry.en, cold.en, banned.en] },
    faq: [
      { q: { ar: "ماذا لو لم يوجد سائق متاح؟", en: "What if no driver is available?" }, a: { ar: "يعود الطلب إلى قائمة الانتظار ويُنبَّه فريق التشغيل، ونكرّر البحث تلقائيًا. تستطيع إلغاءه بلا رسوم ما دام لم يُستلم.", en: "The order goes back in the queue, the operations team is alerted and we keep searching automatically. You can cancel free of charge until it’s collected." } },
      { q: { ar: "كم يزيد سعره عن اليوم التالي؟", en: "How much more than next-day is it?" }, a: { ar: "مثال من مصر: طرد 2 كجم بسيارة لمسافة 12 كم في المنطقة الأقرب بلا تحصيل، بـ92.34 ج.م في اليوم نفسه، و64.98 ج.م في اليوم التالي، شاملًا الضريبة.", en: "An example from Egypt: 2 kg by car, 12 km, the closest zone, no cash. EGP 92.34 same-day and EGP 64.98 next-day, VAT included." } },
      { q: { ar: "هل أستطيع تحديد ساعة؟", en: "Can I choose a time?" }, a: { ar: "نعم، حدّد موعدًا عند إنشاء الطلب. نبدأ البحث عن سائق قبله بساعتين. الموعد هدف نعمل عليه، وليس ضمانًا.", en: "Yes, set one when you create the order. We start looking for a driver two hours before. It’s a target we work to, not a guarantee." } },
      { q: { ar: "هل يشمل المدن الأخرى؟", en: "Does it work between cities?" }, a: { ar: "للمسافات بين المدن اختر الشحن بين المدن، فسعر الكيلومتر فيه أقل بكثير.", en: "For longer distances choose intercity freight. Its rate per kilometre is far lower." } },
    ],
  },
  {
    slug: "next-day", image: "next-day", question: { ar: "متى تختار توصيل اليوم التالي؟", en: "When should you choose next-day delivery?" },
    answer: {
      ar: "تختاره لكل ما لا يحتاجه عميلك الليلة. نستلم الطرد منك ونوصّله في اليوم التالي، بسعر أساسي أقل بالربع من اليوم نفسه، ومسافة مشمولة أطول. ولأن الطلبات تتجمّع، يستطيع السائق حمل عدد منها في خط سير واحد. هو الخيار الطبيعي لأغلب طلبات المتاجر: ملابس، وكتب، وأدوات منزلية.",
      en: "Choose it for anything your customer doesn’t need tonight. We collect the parcel and deliver it the following day, at a base fare a quarter lower than same-day and with more kilometres included. Because orders can be grouped, a driver carries several on one route. It’s the natural choice for most shops: clothes, books, homeware.",
    },
    suits: { ar: ["متاجر الملابس والكتب والأدوات المنزلية", "من يغلّف في المساء ويسلّم في الصباح", "من يبحث عن أقل سعر داخل المدينة"], en: ["Clothing, book and homeware shops", "Anyone who packs in the evening and hands over in the morning", "Shops that want the lowest in-city price"] },
    steps: [
      { t: { ar: "اجمع طلبات اليوم", en: "Gather the day’s orders" }, b: { ar: "أضفها واحدًا واحدًا، أو ارفعها كلها من ملف CSV.", en: "Add them one at a time or upload them all from a CSV file." } },
      { t: { ar: "غلّف واطبع", en: "Pack and print" }, b: { ar: "بوليصة لكل طرد، على وجه مستوٍ.", en: "One waybill per parcel, on a flat side." } },
      { t: { ar: "سائق واحد يستلم", en: "One driver collects" }, b: { ar: "يحمل السائق حتى 8 طلبات مفتوحة في الوقت نفسه، ويرتّب النظام محطاته.", en: "A driver can hold up to 8 open orders, and the system puts the stops in order." } },
      { t: { ar: "يصل في اليوم التالي", en: "Delivered the next day" }, b: { ar: "يرى عميلك حالة الطرد من رابط واحد، بلا حساب.", en: "Your customer follows it from one link, with no account." } },
    ],
    limits: [{ k: { ar: "المسافة المشمولة", en: "Distance included" }, v: { ar: "أول 7 كم، ثم سعر كيلومتر أقل من اليوم نفسه.", en: "The first 7 km, then a lower rate per kilometre than same-day." } }, weight, vehicle, { k: { ar: "آخر موعد", en: "Cut-off" }, v: { ar: "حدّد موعد التسليم المطلوب عند إنشاء الطلب. ساعة التجميع النهائية لكل مدينة تُعلن قبل الإطلاق.", en: "Set the delivery time you want when you create the order. A final collection hour for each city will be published before launch." } }],
    notCovered: { ar: ["الأطعمة سريعة التلف.", "ضمان ساعة محددة.", inCountry.ar, banned.ar], en: ["Food that spoils quickly.", "A guaranteed hour.", inCountry.en, banned.en] },
    faq: [
      { q: { ar: "كم أوفّر فعلًا؟", en: "How much do I really save?" }, a: { ar: "في مصر، طرد 2 كجم بسيارة لمسافة 12 كم في منطقة من الفئة الثانية مع تحصيل 850 جنيهًا: 81.17 ج.م بدل 111.26. أي 30.09 جنيهًا في الطلب الواحد.", en: "In Egypt, 2 kg by car, 12 km, a tier 2 zone, collecting EGP 850: EGP 81.17 instead of 111.26. That’s EGP 30.09 per order." } },
      { q: { ar: "هل يعمل الدفع عند الاستلام معها؟", en: "Does cash on delivery work with it?" }, a: { ar: "نعم، وبالرسوم نفسها: 1% من المبلغ بحد أدنى.", en: "Yes, at the same fee: 1% of the amount, with a minimum." } },
      { q: { ar: "ماذا لو طلب العميل يومًا آخر؟", en: "What if the customer asks for another day?" }, a: { ar: "يسجّل السائق السبب ويصلك تنبيه، فتختار موعدًا جديدًا من صفحة الطلب. لا رسوم على إعادة الجدولة في القواعد الحالية.", en: "The driver records it, you get an alert and pick a new time on the order page. Rescheduling is free under the current rules." } },
      { q: { ar: "هل أرسل طلبات بعدد كبير؟", en: "Can I send a large batch?" }, a: { ar: "نعم. يقبل ملف CSV حتى 500 صف في المرة. تُحسب مسافة طلبات الملف إلى وسط المدينة، وتُسعَّر بسيارة.", en: "Yes. A CSV takes up to 500 rows. Orders from a file are measured to the city centre and priced by car." } },
    ],
  },
  {
    slug: "cash-on-delivery", image: "cash-on-delivery", question: { ar: "كيف يعمل الدفع عند الاستلام؟", en: "How does cash on delivery work?" },
    answer: {
      ar: "يدفع عميلك نقدًا عند الباب، ويُسجَّل المبلغ على السائق في اللحظة نفسها. بعد أن يورّده لدفّة يظهر صافيك جاهزًا للتحويل، ناقصًا سعر الشحن. الرسوم 1% من المبلغ وبحد أدنى. وفي محفظتك ترى كل طلب وحده: ما زال مع السائق، أو وصل، أو حُوّل إليك.",
      en: "Your customer pays cash at the door and the amount is recorded against the driver there and then. Once it’s handed in to Daffa, your net shows as ready to pay out, minus the delivery price. The fee is 1% with a minimum. Your wallet lists each order separately: with the driver, received, or paid to you.",
    },
    suits: { ar: ["متاجر عملاؤها يفضّلون الدفع نقدًا", "المتاجر الجديدة التي تبني ثقة عملائها", "الطلبات تحت سقف التحصيل في بلدك"], en: ["Shops whose customers prefer cash", "New shops still earning trust", "Orders under your country’s cash limit"] },
    steps: [
      { t: { ar: "تكتب المبلغ", en: "You enter the amount" }, b: { ar: "المبلغ النهائي الذي سيدفعه العميل، شاملًا ما تريد تحميله من شحن.", en: "The final figure your customer will pay, including any delivery you charge them." } },
      { t: { ar: "السائق يحصّل المبلغ نفسه", en: "The driver collects exactly that" }, b: { ar: "لا يُغلق التسليم بمبلغ مختلف.", en: "The delivery can’t be closed with a different amount." } },
      { t: { ar: "يورّد ونطابق", en: "They hand it in, we match it" }, b: { ar: "يعدّ فريق المالية النقد ويطابقه بالطلبات. لو اختلف لا تُسجَّل العملية.", en: "Finance counts the cash against the orders. If it differs, it isn’t accepted." } },
      { t: { ar: "نحوّل صافيك", en: "We pay your net" }, b: { ar: "في دفعة التحويل التالية، برقم مرجعي وكشف بالطلبات.", en: "In the next payout batch, with a reference and a list of orders." } },
    ],
    limits: [
      { k: { ar: "سقف الطلب الواحد", en: "Per-order limit" }, v: { ar: "15,000 ج.م في مصر، و5,000 بعملة السعودية والإمارات وقطر، و500 في عُمان والبحرين، و400 د.ك في الكويت.", en: "EGP 15,000 in Egypt; 5,000 in Saudi, UAE and Qatari currency; 500 in Oman and Bahrain; KWD 400 in Kuwait." } },
      { k: { ar: "الرسوم", en: "Fee" }, v: { ar: "1% من المبلغ. الحد الأدنى في مصر بسيارة 6 ج.م قبل الضريبة.", en: "1% of the amount. In Egypt by car the minimum is EGP 6 before VAT." } },
      { k: { ar: "النقد مع السائق", en: "Cash a driver may hold" }, v: { ar: "له سقف، افتراضيًا 24,000 ج.م في مصر. الطلب الذي يتجاوزه يحتاج إلى إسناد يدوي.", en: "Capped, by default at EGP 24,000 in Egypt. An order that goes over it has to be assigned by hand." } },
      vehicle,
    ],
    notCovered: { ar: ["الدفع الجزئي أو التقسيط عند الباب.", "الدفع بالبطاقة عند الباب.", "تحصيل مبلغ بلا تسليم طرد.", "التحويل قبل أن يورّد السائق النقد."], en: ["Part payment or instalments at the door.", "Card payment at the door.", "Collecting money without delivering a parcel.", "Payouts before the driver has handed in the cash."] },
    faq: [
      { q: { ar: "كم يصلني من 1000 جنيه؟", en: "How much of EGP 1,000 reaches me?" }, a: { ar: "في مثال لمسافة 12 كم بسيارة في اليوم نفسه والمنطقة الأقرب: السعر 103.74 ج.م شاملًا الضريبة، فيبقى لك 896.26 ج.م.", en: "For a same-day car delivery of 12 km in the closest zone, the price is EGP 103.74 with VAT, so you keep EGP 896.26." } },
      { q: { ar: "ما مواعيد التحويل؟", en: "When are payouts made?" }, a: { ar: "ينشئ فريق المالية دفعات التحويل من الأرصدة الجاهزة. الجدول الأسبوعي النهائي سيُعلن قبل الإطلاق، وتعرف حالة رصيدك في أي وقت من المحفظة.", en: "Finance creates payout batches from balances that are ready. The regular schedule will be announced before launch, and your wallet shows where things stand at any time." } },
      { q: { ar: "هل تُحسب الرسوم على المرتجع؟", en: "Do I pay the fee on returns?" }, a: { ar: "لا. تُحذف رسوم التحصيل وضريبتها حين يعود الطرد إليك.", en: "No. The handling fee and its tax are removed when a parcel comes back to you." } },
      { q: { ar: "ماذا لو كان المبلغ خطأ؟", en: "What if I entered the wrong amount?" }, a: { ar: "قبل الاستلام: ألغِ الطلب وأنشئه من جديد. بعد الاستلام: افتح تذكرة دعم فورًا.", en: "Before pickup, cancel and create the order again. After pickup, open a support ticket straight away." } },
      { q: { ar: "هل يعرف عميلي المبلغ من صفحة التتبّع؟", en: "Does the tracking page show the amount?" }, a: { ar: "تخبره الصفحة بأن هناك مبلغًا سيُدفع عند الاستلام، من دون ذكر الرقم. أرسل له الإجمالي بنفسك.", en: "It says there’s cash to pay on delivery but not how much. Send your customer the total yourself." } },
    ],
  },
  {
    slug: "scheduled-routes", image: "scheduled-routes", question: { ar: "ما هي الخطوط المجدولة؟", en: "What are scheduled routes?" },
    answer: {
      ar: "طلبات بموعد معروف مسبقًا، تتكرر إلى الأحياء نفسها. تحدّد لكل طلب وقته، فيبقى في الانتظار حتى نبدأ البحث عن سائق قبله بساعتين. يناسب المخابز، وصناديق الاشتراك، والموزّعين الذين يعرفون يومهم. سعره الأساسي أقل من اليوم نفسه، ويشمل أول سبعة كيلومترات من الطريق.",
      en: "Deliveries with a known time, repeated to the same districts. You give each order its slot and it waits until two hours before, when we start looking for a driver. It works for bakeries, subscription boxes and distributors who know their day in advance. The base fare is lower than same-day and covers the first seven kilometres.",
    },
    suits: { ar: ["المخابز ومطابخ الوجبات اليومية", "صناديق الاشتراك الأسبوعية", "الموزّع الذي يزوّد محلات ثابتة"], en: ["Bakeries and daily meal kitchens", "Weekly subscription boxes", "Distributors supplying regular shops"] },
    steps: [
      { t: { ar: "ارسم أسبوعك", en: "Map out your week" }, b: { ar: "أي الأحياء، وأي الأيام، وكم طردًا تقريبًا.", en: "Which districts, which days, roughly how many parcels." } },
      { t: { ar: "أنشئ الطلبات بمواعيدها", en: "Create orders with their times" }, b: { ar: "تستطيع إدخالها مقدّمًا لأيام قادمة.", en: "You can enter them days ahead." } },
      { t: { ar: "نبحث قبل الموعد بساعتين", en: "We search two hours ahead" }, b: { ar: "يفضّل النظام السائق الذي يمرّ بالمنطقة أصلًا.", en: "The system favours a driver who’s already heading that way." } },
      { t: { ar: "محطات مرتّبة", en: "Stops in order" }, b: { ar: "يعيد النظام ترتيب خط السير مع كل طلب يُضاف.", en: "The route is re-ordered every time a job is added." } },
    ],
    limits: [{ k: { ar: "المسافة المشمولة", en: "Distance included" }, v: { ar: "أول 7 كم.", en: "The first 7 km." } }, weight, vehicle, { k: { ar: "الموعد", en: "Timing" }, v: { ar: "أدخل الطلب قبل موعده بأكثر من ساعتين حتى يبقى وقت كافٍ للإسناد.", en: "Enter each order more than two hours before its slot so there’s time to assign it." } }],
    notCovered: { ar: ["سائق ثابت باسمه لكل يوم. قد يتغيّر السائق ويبقى الموعد.", "التكرار التلقائي: تنشئ كل طلب، أو ترسله من متجرك عبر الربط.", cold.ar, inCountry.ar], en: ["The same named driver every day. The driver may change, the slot doesn’t.", "Automatic repeats. You create each order, or send it through the API.", cold.en, inCountry.en] },
    faq: [
      { q: { ar: "هل يوجد عقد أو حد أدنى؟", en: "Is there a contract or minimum?" }, a: { ar: "لا يفرض النظام حدًا أدنى. تدفع عن كل طلب وحده.", en: "The system sets no minimum. You pay for each order on its own." } },
      { q: { ar: "كيف أدخل طلبات الأسبوع دفعة واحدة؟", en: "How do I enter a whole week?" }, a: { ar: "ملف CSV لا يحمل موعدًا، فاستخدم النموذج أو الواجهة البرمجية للطلبات المجدولة.", en: "The CSV file has no time column, so use the form or the API for timed orders." } },
      { q: { ar: "ما الفرق بينها وبين اليوم التالي؟", en: "How is it different from next-day?" }, a: { ar: "هنا تختار الساعة، لا اليوم فقط. ولذلك سعرها الأساسي أعلى قليلًا: 51 ج.م مقابل 45 في مصر بسيارة، قبل الضريبة.", en: "You choose the hour, not only the day. That’s why its base fare is slightly higher: EGP 51 against 45 in Egypt by car, before VAT." } },
      { q: { ar: "هل أغيّر موعدًا بعد التأكيد؟", en: "Can I change a slot after confirming?" }, a: { ar: "ما دام الطرد لم يُستلم، ألغِ الطلب وأنشئه بالموعد الجديد.", en: "Until it’s collected, cancel the order and create it again with the new time." } },
    ],
  },
  {
    slug: "returns", image: "returns", question: { ar: "كيف تعمل المرتجعات؟", en: "How do returns work?" },
    answer: {
      ar: "هناك طريقان. الطرد الذي تعذّر تسليمه يعيده السائق إليك، بلا أجرة إضافية لطريق العودة، وتسقط عنه رسوم التحصيل. أما العميل الذي استلم ثم أراد الإرجاع، فتنشئ له طلب مرتجع: نستلم من عنوانه ونسلّم إلى متجرك، بأقل سعر أساسي بين خدماتنا كلها.",
      en: "There are two routes. A parcel that couldn’t be delivered is brought back to you with no extra charge for the way home, and its cash-handling fee is dropped. If a customer received something and wants to send it back, you create a return order: we collect from them and deliver to you, at our lowest base fare.",
    },
    suits: { ar: ["متاجر الملابس والأحذية", "استبدال المقاس أو اللون", "استعادة قطعة معيبة من العميل"], en: ["Clothing and shoe shops", "Size or colour exchanges", "Getting a faulty item back"] },
    steps: [
      { t: { ar: "أضف عنوان العميل", en: "Add the customer’s address" }, b: { ar: "كنقطة استلام في صفحة العناوين.", en: "As a pickup point on the addresses page." } },
      { t: { ar: "اختر «مرتجع»", en: "Choose “return”" }, b: { ar: "واجعل متجرك هو المستلم، ومبلغ التحصيل صفرًا.", en: "Make your shop the recipient and leave the cash amount at zero." } },
      { t: { ar: "نستلم من العميل", en: "We collect" }, b: { ar: "بعد أن تتفق معه على الموعد. أرسل له البوليصة أو اطلب منه كتابة الرمز على الطرد.", en: "Once you’ve agreed a time. Send your customer the waybill, or ask them to write the code on the parcel." } },
      { t: { ar: "يصل إليك بإثبات", en: "It reaches you, with proof" }, b: { ar: "تفحص القطعة، ثم تردّ المبلغ لعميلك أو تستبدلها.", en: "Check the item, then refund or exchange it." } },
    ],
    limits: [{ k: { ar: "المسافة المشمولة", en: "Distance included" }, v: { ar: "أول 7 كم.", en: "The first 7 km." } }, weight, vehicle, { k: { ar: "تعذّر التسليم", en: "Failed deliveries" }, v: { ar: "قرار الإرجاع قرارك، من صفحة الطلب. لا يوجد حد ثابت لعدد المحاولات في النظام اليوم.", en: "Returning is your decision, made on the order page. The system sets no fixed number of attempts today." } }],
    notCovered: { ar: ["ردّ المال إلى عميلك. هذا بينك وبينه.", "فحص جودة القطعة عند الاستلام.", "الاستبدال في زيارة واحدة. أنشئ طلبين: توصيلًا ومرتجعًا.", inCountry.ar], en: ["Refunding your customer. That’s between you and them.", "Checking the item’s condition at pickup.", "Swapping items in one visit. Create two orders: a delivery and a return.", inCountry.en] },
    faq: [
      { q: { ar: "كم يكلّف طلب المرتجع؟", en: "What does a return order cost?" }, a: { ar: "مثال من مصر: 2 كجم لمسافة 12 كم في منطقة من الفئة الثانية بـ63.95 ج.م بسيارة، أو 54.37 بدراجة، شاملًا الضريبة.", en: "An example from Egypt: 2 kg, 12 km, a tier 2 zone. EGP 63.95 by car or 54.37 by bike, VAT included." } },
      { q: { ar: "ماذا أدفع عن طرد لم يُسلَّم؟", en: "What do I pay for a parcel that wasn’t delivered?" }, a: { ar: "سعر الشحن الأصلي ناقص رسوم التحصيل وضريبتها. لا نضيف أجرة للعودة.", en: "The original delivery price minus the cash-handling fee and its tax. We don’t add a charge for the trip back." } },
      { q: { ar: "كم من الوقت أملك لأقرّر؟", en: "How long do I have to decide?" }, a: { ar: "لا يحدّد النظام مهلة اليوم، لكن الطرد يبقى مع السائق حتى تقرّر. نرجو الرد في اليوم نفسه.", en: "The system sets no deadline today, but the parcel stays with the driver until you choose. Please answer the same day." } },
      { q: { ar: "كيف أقلّل المرتجعات أصلًا؟", en: "How do I get fewer returns?" }, a: { ar: "أكّد الطلب والعنوان والمبلغ قبل الشحن. في المدوّنة مقال كامل عن ذلك.", en: "Confirm the order, the address and the amount before you ship. There’s a full article on our blog." } },
    ],
  },
  {
    slug: "intercity-freight", image: "intercity-freight", question: { ar: "كيف أشحن بين مدينتين؟", en: "How do I ship between two cities?" },
    answer: {
      ar: "تختار خدمة الشحن بين المدن، فيُحسب الطريق بسعر كيلومتر أقل كثيرًا من التوصيل داخل المدينة، مع أول عشرين كيلومترًا مشمولة. تناسب حمولة تنتقل من مخزن إلى فرع، أو طلبًا كبيرًا لعميل في مدينة أخرى. وتعمل بين المدن التي نغطيها داخل البلد الواحد فقط.",
      en: "Choose intercity freight and the road is priced at a much lower rate per kilometre than deliveries inside a city, with the first twenty kilometres included. It suits a load going from warehouse to branch, or a large order for a customer in another city. It runs between the cities we cover, within a single country.",
    },
    suits: { ar: ["نقل البضاعة بين المخزن والفروع", "طلبات الجملة", "طرود أثقل من أن تحملها سيارة داخل المدينة"], en: ["Stock moving between warehouse and branches", "Wholesale orders", "Loads too heavy for an ordinary city run"] },
    steps: [
      { t: { ar: "سجّل الحمولة بدقة", en: "Describe the load accurately" }, b: { ar: "الوزن الفعلي في الطلب، والمقاسات وعدد القطع في الملاحظات.", en: "Real weight on the order, dimensions and number of pieces in the notes." } },
      { t: { ar: "اختر سيارة أو فان", en: "Choose a car or van" }, b: { ar: "السيارة أرخص للحمولات الخفيفة، والفان يشمل أول 30 كجم.", en: "A car costs less for light loads. A van includes the first 30 kg." } },
      { t: { ar: "نُسند لسائق يستطيع", en: "We match the right driver" }, b: { ar: "لا يُعرض الطلب إلا على مركبة تتحمّل الوزن.", en: "It’s only offered to vehicles that can take the weight." } },
      { t: { ar: "تتابع حتى التسليم", en: "Follow it to the door" }, b: { ar: "بالحالات نفسها، والإثبات نفسه.", en: "Same statuses, same proof." } },
    ],
    limits: [
      { k: { ar: "المسافة المشمولة", en: "Distance included" }, v: { ar: "أول 20 كم.", en: "The first 20 km." } },
      { k: { ar: "الوزن", en: "Weight" }, v: { ar: "حتى 1,500 كجم للطلب الواحد في النظام، بشرط وجود سائق سجّل حمولة تكفي.", en: "Up to 1,500 kg per order in the system, provided a driver with enough registered capacity is available." } },
      vehicle, { k: { ar: "الموعد", en: "Timing" }, v: { ar: "حدّده عند إنشاء الطلب. زمن الوصول يتبع المسافة والطريق، ولا نعلن مدة مضمونة.", en: "Set it when you create the order. Arrival depends on distance and road conditions, and we don’t publish a guaranteed duration." } },
    ],
    notCovered: { ar: [inCountry.ar, "التخليص الجمركي.", "التحميل والتنزيل بمعدّات أو عمال.", cold.ar, banned.ar], en: [inCountry.en, "Customs clearance.", "Loading or unloading with equipment or labour.", cold.en, banned.en] },
    faq: [
      { q: { ar: "كم يكلّف الشحن من القاهرة إلى الإسكندرية؟", en: "How much is Cairo to Alexandria?" }, a: { ar: "لمسافة 245 كم وحمولة 40 كجم: 448.88 ج.م بسيارة أو 691.70 بفان، شاملًا الضريبة. ولحمولة 200 كجم: 722.48 بسيارة أو 1,156.82 بفان، لو وُجدت سيارة تتحمّلها.", en: "For 245 km and 40 kg: EGP 448.88 by car or 691.70 by van, VAT included. For 200 kg: EGP 722.48 by car or 1,156.82 by van, if a car that can carry it is available." } },
      { q: { ar: "هل تشحنون من مصر إلى الخليج؟", en: "Do you ship from Egypt to the Gulf?" }, a: { ar: "لا. نعمل في سبع دول، لكن كل طلب يبدأ وينتهي في البلد نفسه.", en: "No. We work in seven countries, but every order starts and ends in the same one." } },
      { q: { ar: "هل يمكن جمع أكثر من طرد في طلب واحد؟", en: "Can one order include several parcels?" }, a: { ar: "نعم، لو كانت لمستلم واحد. اكتب الوزن الإجمالي وعدد القطع في الملاحظات.", en: "Yes, if they’re going to one recipient. Enter the total weight and the number of pieces in the notes." } },
      { q: { ar: "هل يعمل الدفع عند الاستلام بين المدن؟", en: "Does cash on delivery work between cities?" }, a: { ar: "نعم، ضمن سقف البلد نفسه وبالرسوم نفسها.", en: "Yes, within the same country limit and at the same fee." } },
    ],
  },
];

export const SERVICE_COMPARE: CompareRow[] = [
  { slug: "same-day", rule: "same_day", baseEgp: 60, includedKm: 5, perKmEgp: 3, when: { ar: "اليوم", en: "Today" }, cash: { ar: "متاح", en: "Yes" }, bestFor: { ar: "ما لا ينتظر", en: "Things that can’t wait" } },
  { slug: "next-day", rule: "next_day", baseEgp: 45, includedKm: 7, perKmEgp: 2.4, when: { ar: "غدًا", en: "Tomorrow" }, cash: { ar: "متاح", en: "Yes" }, bestFor: { ar: "أغلب طلبات المتاجر", en: "Most store orders" } },
  { slug: "scheduled-routes", rule: "scheduled", baseEgp: 51, includedKm: 7, perKmEgp: 2.4, when: { ar: "في الموعد الذي تحدّده", en: "At the time you set" }, cash: { ar: "متاح", en: "Yes" }, bestFor: { ar: "توصيل متكرر للأحياء نفسها", en: "Regular runs to the same districts" } },
  { slug: "returns", rule: "return", baseEgp: 39, includedKm: 7, perKmEgp: 2.4, when: { ar: "بعد الاتفاق مع العميل", en: "Once agreed with the customer" }, cash: { ar: "لا حاجة إليه", en: "Not needed" }, bestFor: { ar: "استعادة قطعة من عميل", en: "Getting an item back" } },
  { slug: "intercity-freight", rule: "intercity", baseEgp: 105, includedKm: 20, perKmEgp: 1.05, when: { ar: "حسب المسافة", en: "Depends on distance" }, cash: { ar: "متاح", en: "Yes" }, bestFor: { ar: "الحمولات بين المدن", en: "Loads between cities" } },
  { slug: "cash-on-delivery", rule: null, baseEgp: null, includedKm: null, perKmEgp: null, when: { ar: "يُضاف إلى أي خدمة", en: "Added to any service" }, cash: { ar: "1% وبحد أدنى", en: "1%, with a minimum" }, bestFor: { ar: "عملاء يدفعون نقدًا", en: "Customers who pay in cash" } },
];
export const serviceBySlug = (slug: string) => SERVICE_DETAILS.find((s) => s.slug === slug);
