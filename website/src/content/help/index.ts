import type { L } from "@/lib/cn";
import type { Block } from "./types";

export type { Block } from "./types";
export type Audience = "merchant" | "driver" | "recipient" | "account";
export type HelpArticle = { slug: string; audience: Audience; title: L; keywords: L<string[]>; summary: L; body: Block[]; related: string[]; links?: { href: string; label: L }[] };

export const AUDIENCES: { id: Audience; label: L; hint: L }[] = [
  { id: "merchant", label: { ar: "للتجار", en: "Merchants" }, hint: { ar: "الطلبات والمحفظة والربط", en: "Orders, wallet and integrations" } },
  { id: "driver", label: { ar: "للسائقين", en: "Drivers" }, hint: { ar: "التقديم والورديات والنقد", en: "Applying, shifts and cash" } },
  { id: "recipient", label: { ar: "للمستلمين", en: "Recipients" }, hint: { ar: "أين طردي، وماذا أفعل؟", en: "Where is my parcel, and what do I do?" } },
  { id: "account", label: { ar: "الحساب", en: "Your account" }, hint: { ar: "الدخول والخصوصية والحذف", en: "Sign-in, privacy and deletion" } },
];

const p = (ar: string, en: string): Block => ({ type: "p", text: { ar, en } });
const h = (ar: string, en: string): Block => ({ type: "h", text: { ar, en } });
const note = (ar: string, en: string): Block => ({ type: "note", text: { ar, en } });
const steps = (ar: string[], en: string[]): Block => ({ type: "steps", items: { ar, en } });
const list = (ar: string[], en: string[]): Block => ({ type: "list", items: { ar, en } });

export const HELP: HelpArticle[] = [
  /* ---------- merchants ---------- */
  {
    slug: "create-your-first-order", audience: "merchant", title: { ar: "أنشئ أول طلب شحن", en: "Create your first order" },
    keywords: { ar: ["طلب جديد", "شحنة", "اوردر", "إنشاء"], en: ["new order", "ship", "create", "parcel"] },
    summary: { ar: "من فتح لوحة المتجر حتى طباعة البوليصة.", en: "From opening the portal to printing the waybill." },
    body: [
      steps(["افتح لوحة المتجر واختر «شحنة جديدة».", "اختر عنوان الاستلام. لو لم تضف عنوانًا بعد، فأضفه من صفحة «عناوين الاستلام».", "اكتب اسم المستلم وهاتفه ومدينته وعنوانه، وحدّد الموقع على الخريطة لو استطعت.", "اكتب المحتوى والوزن، واختر الخدمة والمركبة.", "لو كان الدفع عند الاستلام، فاكتب المبلغ النهائي. وإلا فاتركه صفرًا.", "راجع السعر، ثم اختر «أكّد واطبع البوليصة» والصقها على الطرد."], ["Open your merchant portal and choose New order.", "Pick the pickup address. If you haven’t added one yet, do that on the Pickup addresses page.", "Enter the recipient’s name, phone, city and address, and set the map pin if you can.", "Describe the contents, enter the weight, and choose a service and vehicle.", "If the customer pays at the door, enter the final amount. Otherwise leave it at zero.", "Check the price, choose Confirm and print, then stick the waybill on the parcel."]),
      p("بعد التأكيد يبدأ البحث عن سائق فورًا، إلا إذا حدّدت موعدًا لاحقًا. عندها نبدأ قبل الموعد بساعتين.", "We start looking for a driver as soon as you confirm, unless you set a later time. In that case we begin two hours before it."),
      note("لو احتجت إلى وقت للمراجعة، فاختر «احفظها مسودة». المسودة لا تُسند ولا تُحسب عليك.", "Need time to check something? Choose Save as draft. Drafts aren’t assigned and cost nothing."),
    ],
    related: ["print-a-waybill", "how-your-price-is-set", "cancel-an-order"], links: [{ href: "/pricing", label: { ar: "حاسبة الأسعار", en: "Price calculator" } }],
  },
  {
    slug: "upload-orders-from-csv", audience: "merchant", title: { ar: "ارفع طلباتك من ملف CSV", en: "Upload orders from a CSV file" },
    keywords: { ar: ["ملف", "اكسل", "استيراد", "رفع جماعي"], en: ["csv", "excel", "bulk", "import"] },
    summary: { ar: "حتى 500 طلب في المرة، مع فحص تجريبي قبل الإنشاء.", en: "Up to 500 orders at a time, with a trial check first." },
    body: [
      p("أعمدة إلزامية: recipient_name وrecipient_phone وcity وaddress وcontents وweight_kg. وأعمدة اختيارية: cod وservice وreference وnotes.", "Required columns: recipient_name, recipient_phone, city, address, contents, weight_kg. Optional: cod, service, reference, notes."),
      steps(["احفظ جدولك بصيغة CSV، والصف الأول لأسماء الأعمدة.", "افتح «الشحنات» ثم «استورد ملفًا»، واختر عنوان الاستلام. يمكنك تنزيل القالب من الصفحة نفسها.", "ارفع الملف وشغّل الفحص. ستظهر الأخطاء برقم الصف واسم العمود.", "صحّح الملف وأعد الفحص، ثم أنشئ الطلبات."], ["Save your sheet as CSV with column names in the first row.", "Open Orders, then Import a file, and choose the pickup address. You can download a template there.", "Upload the file and run the check. Errors are listed by row number and column name.", "Fix the file, check again, then create the orders."]),
      h("قيم خانة الخدمة", "Values for the service column"),
      list(["same_day: اليوم نفسه، وهي القيمة لو تركت الخانة فارغة", "next_day: اليوم التالي", "scheduled: مجدول", "intercity: بين المدن", "return: مرتجع"], ["same_day, also used when the cell is empty", "next_day", "scheduled", "intercity", "return"]),
      note("لا يحمل الملف موقعًا على الخريطة ولا نوع المركبة. تُحسب المسافة إلى وسط المدينة، ويُسعَّر الطلب بسيارة.", "The file can’t carry a map pin or a vehicle type. Distance is measured to the city centre and orders are priced by car."),
    ],
    related: ["create-your-first-order", "connect-with-the-api", "how-your-price-is-set"], links: [{ href: "/blog/connect-your-store", label: { ar: "مقال: ملف أم واجهة برمجية؟", en: "Article: file or API?" } }],
  },
  {
    slug: "print-a-waybill", audience: "merchant", title: { ar: "اطبع البوليصة والصقها", en: "Print and attach the waybill" },
    keywords: { ar: ["بوليصة", "باركود", "ملصق", "طباعة"], en: ["label", "barcode", "print", "waybill"] },
    summary: { ar: "ورقة واحدة يبدأ منها التتبّع.", en: "One sheet of paper that starts the tracking." },
    body: [
      steps(["افتح الطلب واختر «اطبع البوليصة».", "اطبعها على ورق عادي أو ملصق، وتأكد أن الباركود واضح.", "الصقها على أكبر وجه مستوٍ، بلا طيّات ولا شريط لامع فوق الباركود.", "أزل أي بوليصة قديمة من الصندوق."], ["Open the order and choose Print waybill.", "Use plain paper or a label sheet and make sure the barcode is sharp.", "Stick it on the largest flat side, with no folds and no shiny tape over the barcode.", "Remove any old waybill from the box."]),
      p("يمسح السائق هذا الباركود عند الاستلام، ولا يستطيع مسح طرد ليس مسندًا إليه.", "The driver scans this barcode at pickup, and can’t scan a parcel that isn’t assigned to them."),
      note("ليس عندك طابعة؟ اكتب رقم الشحنة بخط كبير على الطرد. يستطيع السائق إدخاله يدويًا.", "No printer? Write the tracking code on the parcel in large letters. The driver can type it in."),
    ],
    related: ["create-your-first-order", "what-order-statuses-mean"], links: [{ href: "/blog/how-to-pack-a-parcel", label: { ar: "دليل التغليف", en: "Packing guide" } }],
  },
  {
    slug: "how-your-price-is-set", audience: "merchant", title: { ar: "كيف يُحسب سعر طلبك", en: "How your price is set" },
    keywords: { ar: ["سعر", "تكلفة", "رسوم", "ضريبة"], en: ["price", "cost", "fees", "tax"] },
    summary: { ar: "ستة بنود تظهر لك قبل التأكيد.", en: "Six lines, all shown before you confirm." },
    body: [
      list(["الأساس: يشمل أول الكيلومترات والكيلوجرامات.", "المسافة الزائدة: بالكيلومتر.", "الوزن الزائد: بالكيلوجرام، فوق 5 كجم للدراجة والسيارة و30 للفان.", "المنطقة: 10% لكل فئة بعد الأولى.", "رسوم التحصيل: 1% من المبلغ وبحد أدنى، للدفع عند الاستلام فقط.", "الضريبة: بنسبة بلدك."], ["Base: covers the first kilometres and kilograms.", "Extra distance: per kilometre.", "Extra weight: per kilogram, above 5 kg by bike or car and 30 kg by van.", "Zone: 10% for each tier above the first.", "Cash handling: 1% of the amount with a minimum, only for cash on delivery.", "Tax: at your country’s rate."]),
      p("يُحفظ السعر مع الطلب لحظة إنشائه. لو عاد الطرد إليك تُحذف رسوم التحصيل وضريبتها.", "The price is saved with the order when you create it. If the parcel comes back, the cash fee and its tax are removed."),
    ],
    related: ["create-your-first-order", "when-you-get-paid"], links: [{ href: "/pricing", label: { ar: "جرّب حاسبة الأسعار", en: "Try the price calculator" } }, { href: "/blog/what-shipping-costs", label: { ar: "مثال مفصّل", en: "A worked example" } }],
  },
  {
    slug: "what-order-statuses-mean", audience: "merchant", title: { ar: "ماذا تعني حالة الطلب؟", en: "What order statuses mean" },
    keywords: { ar: ["حالة", "مؤكد", "في الطريق", "تتبع"], en: ["status", "confirmed", "in transit", "tracking"] },
    summary: { ar: "كل حالة، ومن يتحرّك بعدها.", en: "Each status, and whose move is next." },
    body: [
      list(["مسودة: لم تؤكّدها بعد.", "مؤكَّد: في قائمة الانتظار.", "نبحث عن سائق: العرض أمام سائق الآن.", "أُسند لسائق: السائق في طريقه إليك.", "استلمه السائق: مُسح الباركود، ولم يعد الإلغاء ممكنًا.", "في الطريق: يتحرك مع باقي محطات السائق.", "خرج للتسليم: الطرد هو المحطة الحالية.", "تم التسليم: مع إثبات محفوظ.", "تعذّر التسليم: ننتظر قرارك.", "أُعيدت جدولته، أو عائد للتاجر، أو أُعيد للتاجر: حسب ما اخترت.", "ملغي: أُلغي قبل الاستلام."], ["Draft: you haven’t confirmed it.", "Confirmed: waiting in the queue.", "Finding a driver: a driver is looking at the offer now.", "Assigned: the driver is on the way to you.", "Picked up: the barcode was scanned and the order can no longer be cancelled.", "In transit: moving along with the driver’s other stops.", "Out for delivery: your parcel is the current stop.", "Delivered: with proof saved.", "Delivery failed: waiting for your decision.", "Rescheduled, Returning or Returned: depending on what you chose.", "Cancelled: stopped before pickup."]),
      note("لو عاد الطلب من «نبحث عن سائق» إلى «مؤكَّد»، فمعناه أن أحدًا لم يقبله بعد. فريق التشغيل يُنبَّه، والبحث يتكرر تلقائيًا.", "If an order goes from Finding a driver back to Confirmed, nobody has accepted it yet. Operations are alerted and the search repeats automatically."),
    ],
    related: ["cancel-an-order", "delivery-failed-what-now"],
  },
  {
    slug: "cancel-an-order", audience: "merchant", title: { ar: "ألغِ طلبًا أو عدّله", en: "Cancel or change an order" },
    keywords: { ar: ["إلغاء", "تعديل", "خطأ", "عنوان"], en: ["cancel", "edit", "mistake", "address"] },
    summary: { ar: "الإلغاء بلا رسوم حتى لحظة الاستلام.", en: "Free to cancel until the moment of pickup." },
    body: [
      p("تستطيع الإلغاء من صفحة الطلب ما دام السائق لم يمسح الباركود. لا يوجد تعديل مباشر على طلب مؤكَّد، حتى يبقى السعر والعنوان اللذان وافق عليهما السائق ثابتين.", "You can cancel from the order page until the driver scans the barcode. A confirmed order can’t be edited, so the price and address the driver agreed to stay fixed."),
      steps(["افتح الطلب واختر «ألغِ الشحنة».", "أنشئ طلبًا جديدًا بالبيانات الصحيحة.", "اطبع البوليصة الجديدة وتخلّص من القديمة."], ["Open the order and choose Cancel order.", "Create a new order with the right details.", "Print the new waybill and throw the old one away."]),
      note("استلم السائق الطرد؟ افتح تذكرة دعم برقم الشحنة، واكتب التصحيح في أول سطر.", "Already collected? Open a support ticket with the tracking code and put the correction in the first line."),
    ],
    related: ["what-order-statuses-mean", "contact-support"],
  },
  {
    slug: "delivery-failed-what-now", audience: "merchant", title: { ar: "تعذّر التسليم. ماذا أفعل؟", en: "Delivery failed. What now?" },
    keywords: { ar: ["فشل التسليم", "لا يرد", "إعادة جدولة", "مرتجع"], en: ["failed", "no answer", "reschedule", "return"] },
    summary: { ar: "اقرأ السبب، ثم اختر موعدًا جديدًا أو إرجاعًا.", en: "Read the reason, then choose a new time or a return." },
    body: [
      steps(["افتح صفحة «المرتجعات» واقرأ السبب والملاحظة.", "تواصل مع عميلك واتفق على ساعة محددة.", "اختر «أعد المحاولة» ليحاول السائق مرة أخرى، أو «أرجعها إليّ» ليعود الطرد إليك."], ["Open the Returns page and read the reason and note.", "Contact your customer and agree a specific hour.", "Choose Try again for another attempt, or Bring it back to have the parcel returned to you."]),
      p("لا رسوم على إعادة الجدولة في القواعد الحالية. ولو اخترت الإرجاع فأنت تدفع سعر الشحن من دون رسوم التحصيل، ولا أجرة إضافية لطريق العودة.", "Rescheduling is free under the current rules. If you choose a return, you pay the delivery price without the cash-handling fee, and nothing extra for the way back."),
      note("يبقى الطرد مع السائق حتى تقرّر، فاختر في اليوم نفسه.", "The parcel stays with the driver until you decide, so please choose the same day."),
    ],
    related: ["collect-a-customer-return", "what-order-statuses-mean"], links: [{ href: "/blog/fewer-returns", label: { ar: "كيف تقلّل المرتجعات", en: "How to have fewer returns" } }],
  },
  {
    slug: "collect-a-customer-return", audience: "merchant", title: { ar: "استرجع طردًا من عميل", en: "Collect a return from a customer" },
    keywords: { ar: ["مرتجع", "استبدال", "إرجاع", "مقاس"], en: ["return", "exchange", "refund", "pickup"] },
    summary: { ar: "طلب مستقل: نستلم من العميل ونسلّم إليك.", en: "A separate order: we collect from them and deliver to you." },
    body: [
      steps(["أضف عنوان العميل في صفحة «عناوين الاستلام»، باسم واضح مثل «مرتجع: منى».", "أنشئ طلبًا جديدًا، واختر هذا العنوان نقطةَ استلام.", "اكتب متجرك في بيانات المستلم.", "اختر خدمة «مرتجع»، واترك مبلغ التحصيل صفرًا.", "أرسل البوليصة إلى العميل، أو اطلب منه كتابة رقم الشحنة على الطرد."], ["Add the customer’s address on the Pickup addresses page with a clear label, such as “Return: Mona”.", "Create a new order and pick that address as the pickup point.", "Enter your shop as the recipient.", "Choose the Return service and leave the cash amount at zero.", "Send your customer the waybill, or ask them to write the tracking code on the parcel."]),
      p("بعد وصول الطرد احذف عنوان العميل من القائمة. الطلب القديم يحتفظ بنسخته.", "Once it has arrived, remove the customer’s address from your list. The old order keeps its own copy."),
      note("ردّ المال إلى العميل يتم منك مباشرة، ولا يمرّ عبر دفّة.", "Refunds go from you to your customer directly. They don’t pass through Daffa."),
    ],
    related: ["delivery-failed-what-now", "create-your-first-order"], links: [{ href: "/services/returns", label: { ar: "خدمة المرتجعات", en: "Returns service" } }],
  },
  {
    slug: "when-you-get-paid", audience: "merchant", title: { ar: "متى يصلك مال التحصيل؟", en: "When you get your cash" },
    keywords: { ar: ["محفظة", "تحويل", "فلوس", "رصيد", "تحصيل"], en: ["wallet", "payout", "money", "balance", "cod"] },
    summary: { ar: "ثلاثة أرقام في محفظتك، ومعنى كل منها.", en: "Three figures in your wallet and what each one means." },
    body: [
      list(["مع السائقين: حُصّل من عملائك ولم يُورَّد بعد.", "جاهز للتحويل: وصل إلى دفّة، بعد خصم الشحن.", "قيد التحويل: دخل دفعة أنشأها فريق المالية."], ["With drivers: collected from your customers, not handed in yet.", "Ready: received by Daffa, after delivery charges.", "On its way: included in a payout batch created by finance."]),
      p("حين تُنفَّذ الدفعة يصلك إشعار برقم مرجعي، وتجد الدفعة في صفحة المحفظة.", "When a batch is paid, you’re notified with a reference number and the payout appears in your wallet."),
      note("لا نحوّل مبلغًا قبل أن يورّده السائق. لو تأخر مبلغ عن المعتاد، فافتح تذكرة برقم الشحنة.", "We don’t pay out cash before the driver has handed it in. If an amount seems late, open a ticket with the tracking code."),
    ],
    related: ["top-up-your-wallet", "how-your-price-is-set"], links: [{ href: "/blog/cash-on-delivery-explained", label: { ar: "رحلة ألف جنيه", en: "Where your money is at every step" } }],
  },
  {
    slug: "top-up-your-wallet", audience: "merchant", title: { ar: "رصيدي بالسالب. كيف أسدّده؟", en: "My balance is negative. How do I pay?" },
    keywords: { ar: ["شحن المحفظة", "سالب", "دفع", "فاتورة"], en: ["top up", "negative", "pay", "invoice"] },
    summary: { ar: "يحدث حين تشحن طلبات مدفوعة مسبقًا.", en: "It happens when you ship prepaid orders." },
    body: [
      p("طلب بلا تحصيل لا يدخل منه نقد، فيُخصم سعر شحنه من محفظتك. لو لم يكن فيها ما يكفي يصبح الرصيد بالسالب.", "An order with no cash to collect brings no money in, so its price comes off your wallet. If there isn’t enough there, the balance goes below zero."),
      steps(["افتح المحفظة واختر «سداد الرصيد».", "اكتب المبلغ وأكمل الدفع في صفحة مزوّد الدفع.", "عد إلى المحفظة. يظهر المبلغ بعد أن يؤكّده المزوّد."], ["Open your wallet and choose Pay your balance.", "Enter an amount and finish on the payment provider’s page.", "Come back to the wallet. The amount appears once the provider confirms it."]),
      note("شحن الرصيد متاح لمالك الحساب فقط. ولا تمرّ بيانات بطاقتك بخوادمنا.", "Only the account owner can top up. Your card details never pass through our servers."),
    ],
    related: ["when-you-get-paid", "find-your-invoices"],
  },
  {
    slug: "find-your-invoices", audience: "merchant", title: { ar: "فواتيرك الشهرية", en: "Your monthly invoices" },
    keywords: { ar: ["فاتورة", "ضريبة", "محاسبة"], en: ["invoice", "tax", "accounting"] },
    summary: { ar: "فاتورة واحدة لكل شهر، والضريبة منفصلة.", en: "One invoice a month, with tax shown separately." },
    body: [
      p("تشمل الفاتورة كل طلب سُلّم أو أُعيد خلال الشهر الميلادي، حسب توقيت UTC. قد يقع طلب سُلّم قرب منتصف ليل آخر يوم في فاتورة الشهر التالي أو السابق.", "Each invoice covers every order delivered or returned in a calendar month, by UTC time. A delivery close to midnight on the last day may fall into the neighbouring month."),
      steps(["افتح «الفواتير» من لوحة المتجر.", "اختر الشهر لترى العدد والمجموع والضريبة والإجمالي."], ["Open Invoices in your portal.", "Pick a month to see the order count, subtotal, tax and total."]),
      note("الطلبات الملغاة قبل الاستلام لا تظهر، لأنها بلا رسوم.", "Orders cancelled before pickup don’t appear, because they’re free."),
    ],
    related: ["when-you-get-paid", "how-your-price-is-set"],
  },
  {
    slug: "add-your-team", audience: "merchant", title: { ar: "أضف موظفًا إلى متجرك", en: "Add someone to your team" },
    keywords: { ar: ["موظف", "فريق", "صلاحيات", "دعوة"], en: ["staff", "team", "permissions", "invite"] },
    summary: { ar: "حساب مستقل لكل موظف، بصلاحيات محدودة.", en: "A separate login for each person, with limited access." },
    body: [
      steps(["افتح «الفريق» واختر «أضف موظفًا».", "اكتب اسمه وبريده الإلكتروني.", "تصله رسالة ليختار كلمة مرور ويدخل."], ["Open Team and choose Add a person.", "Enter their name and email.", "They’ll get an email to choose a password and sign in."]),
      p("يستطيع الموظف إنشاء الطلبات ومتابعتها ورؤية المحفظة. ولا يستطيع إضافة غيره، ولا شحن الرصيد، ولا إدارة مفاتيح الربط.", "Staff can create and follow orders and see the wallet. They can’t add other people, top up the balance or manage API keys."),
      note("عند إزالة موظف يُغلق حسابه وتنتهي جلساته فورًا. لا تشارك كلمة مرورك بدلًا من ذلك.", "Removing someone closes their account and ends their sessions immediately. Please don’t share your own password instead."),
    ],
    related: ["connect-with-the-api", "reset-your-password"],
  },
  {
    slug: "connect-with-the-api", audience: "merchant", title: { ar: "اربط متجرك بالواجهة البرمجية", en: "Connect your store with the API" },
    keywords: { ar: ["ربط", "مفتاح", "ويب هوك", "مطور"], en: ["api", "key", "webhook", "developer"] },
    summary: { ar: "مفتاح لإرسال الطلبات، وإشعارات لاستقبال الحالة.", en: "A key to send orders, and webhooks to receive updates." },
    body: [
      steps(["افتح «المطوّرون» وأنشئ مفتاحًا باسم يدلّ على استخدامه.", "انسخ المفتاح فورًا. لن يظهر مرة ثانية.", "أضف عنوان الإشعارات واختر الأحداث، ثم احفظ سرّ التوقيع.", "اضغط «أرسل حدثًا تجريبيًا» وتأكد أن خادمك ردّ بنجاح."], ["Open Developers and create a key with a name that says what it’s for.", "Copy it straight away. It won’t be shown again.", "Add your webhook URL, choose events and save the signing secret.", "Press Send a test event and check that your server replied successfully."]),
      list(["يبدأ المفتاح بـdfk_ ويُرسل في ترويسة Authorization.", "المبالغ أعداد صحيحة بأصغر وحدة، والوزن بالجرام.", "أرسل Idempotency-Key مع كل طلب حتى لا يتكرر."], ["Keys start with dfk_ and go in the Authorization header.", "Amounts are whole numbers in the smallest unit; weight is in grams.", "Send an Idempotency-Key with every order to avoid duplicates."]),
      note("المفتاح للخادم فقط. لو ظهر في كود الموقع أو في محادثة، فألغِه وأنشئ غيره.", "Keys belong on a server. If one ends up in website code or a chat, revoke it and create another."),
    ],
    related: ["upload-orders-from-csv", "add-your-team"], links: [{ href: "/blog/connect-your-store", label: { ar: "الدليل الكامل مع الأمثلة", en: "Full guide with examples" } }],
  },
  /* ---------- drivers ---------- */
  {
    slug: "apply-to-drive", audience: "driver", title: { ar: "قدّم للعمل كسائق", en: "Apply to drive" },
    keywords: { ar: ["تقديم", "مستندات", "رخصة", "شروط"], en: ["apply", "documents", "licence", "requirements"] },
    summary: { ar: "أربعة مستندات ومركبة، والمراجعة قبل أول وردية.", en: "Four documents and a vehicle, reviewed before your first shift." },
    body: [
      steps(["أنشئ حسابًا في التطبيق واختر «سائق».", "اختر بلدك ومدينتك، وأدخل نوع المركبة ولوحتها والحمولة التي تحتملها فعلًا.", "صوّر المستندات الأربعة وارفعها.", "انتظر المراجعة. يصلك إشعار بالنتيجة."], ["Create an account in the app and choose Driver.", "Pick your country and city, then enter your vehicle type, plate and the load it can really carry.", "Photograph and upload the four documents.", "Wait for the review. You’ll be notified of the result."]),
      h("المستندات", "The documents"),
      list(["بطاقة الهوية", "رخصة القيادة", "رخصة المركبة", "صورة شخصية واضحة"], ["National ID", "Driving licence", "Vehicle registration", "A clear portrait photo"]),
      note("لو رُفض مستند يظهر السبب بجانبه. صحّحه وارفعه من جديد من دون إعادة التقديم.", "If a document is rejected, the reason appears next to it. Fix it and upload again. You don’t need to reapply."),
    ],
    related: ["start-and-end-a-shift", "how-driver-pay-works"], links: [{ href: "/drivers", label: { ar: "صفحة السائقين", en: "Drivers page" } }],
  },
  {
    slug: "start-and-end-a-shift", audience: "driver", title: { ar: "ابدأ ورديتك وأنهِها", en: "Start and end a shift" },
    keywords: { ar: ["وردية", "متصل", "موقع", "GPS"], en: ["shift", "online", "location", "gps"] },
    summary: { ar: "الموقع يعمل أثناء الوردية فقط.", en: "Location runs only while you’re on shift." },
    body: [
      steps(["اسحب زر الوردية إلى «متصل».", "وافق على استخدام الموقع عندما يطلبه الهاتف.", "ستظهر علامة ثابتة ما دام الموقع يُشارَك.", "اسحب الزر إلى «غير متصل» عندما تنتهي."], ["Slide the shift control to Online.", "Allow location when your phone asks.", "An indicator stays visible for as long as location is shared.", "Slide back to Offline when you’re done."]),
      p("نحتاج إلى موقعك لنعرض عليك الطلبات القريبة، وليراك العميل حين تخرج إليه. لا نجمعه خارج الوردية.", "We need your location to offer you nearby orders and to show you to customers when you’re heading to them. We don’t collect it outside a shift."),
      note("لو انقطع الاتصال بهاتفك 20 دقيقة تُغلق الوردية تلقائيًا. افتحها من جديد حين تعود الشبكة.", "If your phone loses contact for 20 minutes, the shift closes automatically. Start it again once you have signal."),
    ],
    related: ["answer-an-offer", "working-without-signal"],
  },
  {
    slug: "answer-an-offer", audience: "driver", title: { ar: "كيف تردّ على عرض طلب", en: "Answer an order offer" },
    keywords: { ar: ["عرض", "قبول", "رفض", "30 ثانية"], en: ["offer", "accept", "decline", "30 seconds"] },
    summary: { ar: "30 ثانية، والأجر ظاهر قبل القبول.", en: "30 seconds, with the pay shown before you accept." },
    body: [
      p("يعرض الطلب أجرك، والمسافة إلى نقطة الاستلام، ومسافة التوصيل، والوزن، ومبلغ التحصيل إن وُجد.", "Each offer shows your pay, the distance to pickup, the delivery distance, the weight and any cash to collect."),
      list(["قبول: يُضاف الطلب إلى خط سيرك ويُعاد ترتيب محطاتك.", "رفض: ينتقل إلى سائق آخر، وتنخفض اعتماديتك 3 نقاط من 1000.", "بلا رد: ينتهي العرض وينتقل، بلا خصم من الاعتمادية."], ["Accept: the job joins your route and your stops are re-ordered.", "Decline: it goes to someone else and your reliability drops 3 points out of 1,000.", "No answer: the offer expires and moves on, with no change to your reliability."]),
      h("لماذا لا تصلني عروض؟", "Why am I not getting offers?"),
      list(["أنت على بُعد أكثر من 25 كم من نقاط الاستلام.", "معك 8 طلبات مفتوحة.", "حمولتك الحالية لا تسمح.", "اقتربت من سقف النقد، والطلبات القريبة فيها تحصيل."], ["You’re more than 25 km from the pickups.", "You already have 8 open orders.", "Your current load is too heavy to add more.", "You’re near your cash limit and nearby jobs involve cash."]),
    ],
    related: ["how-driver-pay-works", "hand-in-your-cash"],
  },
  {
    slug: "deliver-and-prove-it", audience: "driver", title: { ar: "سلّم الطرد وسجّل الإثبات", en: "Deliver and record proof" },
    keywords: { ar: ["تسليم", "رمز", "توقيع", "صورة"], en: ["deliver", "code", "signature", "photo"] },
    summary: { ar: "رمز، أو توقيع، أو صورة. واحد منها يكفي.", en: "A code, a signature or a photo. Any one will do." },
    body: [
      steps(["اضغط «خرجت للتسليم» وأنت متجه إلى المحطة.", "عند الباب حصّل المبلغ المكتوب بالضبط، إن وُجد.", "اطلب رمز الاستلام المكوّن من أربعة أرقام.", "لو لم يكن معه الرمز، فخذ توقيعه على الشاشة أو صوّر الطرد عند الباب.", "أكّد التسليم."], ["Tap Out for delivery when you set off for the stop.", "At the door, collect the exact amount shown, if there is one.", "Ask for the four-digit delivery code.", "If they don’t have it, take a signature on screen or a photo of the parcel at the door.", "Confirm the delivery."]),
      note("بعد خمس محاولات خاطئة يتوقف إدخال الرمز لهذا الطلب. استخدم التوقيع أو الصورة.", "After five wrong tries, the code is locked for that order. Use a signature or photo instead."),
      h("لم تستطع التسليم؟", "Couldn’t deliver?"),
      p("اختر السبب من القائمة واكتب ملاحظة قصيرة. احتفظ بالطرد حتى يقرّر التاجر: موعد جديد أو إرجاع.", "Pick a reason from the list and add a short note. Keep the parcel until the merchant decides on a new time or a return."),
    ],
    related: ["hand-in-your-cash", "working-without-signal"],
  },
  {
    slug: "hand-in-your-cash", audience: "driver", title: { ar: "ورّد النقد الذي معك", en: "Hand in the cash you’re holding" },
    keywords: { ar: ["نقد", "توريد", "سقف", "تحصيل"], en: ["cash", "deposit", "limit", "cod"] },
    summary: { ar: "النقد عهدة، والسقف يحميك.", en: "The cash is held in trust, and the limit protects you." },
    body: [
      p("تعرض شاشة النقد ما معك طلبًا طلبًا، والسقف المسموح. ينبّهك التطبيق عند 80%، وتتوقف طلبات التحصيل عند بلوغ السقف.", "The cash screen lists what you’re holding, order by order, along with your limit. The app warns you at 80%, and cash jobs stop when you reach the limit."),
      steps(["راجع القائمة وعُدّ النقد قبل أن تذهب.", "سلّمه لفريق دفّة في النقطة التي يحددها لك.", "يعدّه الفريق ويطابقه بالطلبات أمامك.", "تأكد أن الشاشة عادت إلى الرصيد الصحيح قبل أن تغادر."], ["Check the list and count the cash before you go.", "Hand it to the Daffa team at the point they give you.", "They count it and match it to the orders in front of you.", "Make sure the screen shows the right balance before you leave."]),
      note("لا تخصم أجرك من النقد. الأجر رصيد منفصل يُحوَّل إليك وحده.", "Don’t take your pay out of the cash. Your earnings are a separate balance and are paid separately."),
    ],
    related: ["how-driver-pay-works", "deliver-and-prove-it"],
  },
  {
    slug: "how-driver-pay-works", audience: "driver", title: { ar: "كيف يُحسب أجرك", en: "How your pay is worked out" },
    keywords: { ar: ["أجر", "أرباح", "تحويل", "دخل"], en: ["pay", "earnings", "payout", "income"] },
    summary: { ar: "مبلغ ثابت، وكيلومترات، ووزن زائد، ومكافأة تحصيل.", en: "A fixed amount, kilometres, extra weight and a cash bonus." },
    body: [
      p("يظهر الأجر كاملًا في العرض. ويتكوّن من مبلغ ثابت، ومبلغ عن كل كيلومتر من أول المشوار، ومبلغ عن كل كيلوجرام فوق الوزن المشمول، ومكافأة صغيرة لو كان هناك تحصيل.", "The full amount is in the offer. It’s made of a fixed part, a rate for every kilometre from the first, a rate for each kilogram above the included weight, and a small addition when there’s cash to collect."),
      list(["الأجر يتبع المركبة التي طلبها التاجر، حتى لو كانت مركبتك أكبر.", "الطرد العائد إلى التاجر يُدفع أجره كاملًا عند إغلاقه.", "الطريق إلى نقطة الاستلام لا يُحسب."], ["Pay follows the vehicle the merchant asked for, even if yours is bigger.", "A parcel that goes back to the merchant is paid in full once it’s closed.", "The drive to the pickup isn’t paid."]),
      p("يُضاف الأجر إلى رصيدك فور إغلاق الطلب، ثم يُحوَّل ضمن دفعات فريق المالية.", "Pay is added to your balance as soon as the order closes and is transferred in finance’s payout batches."),
    ],
    related: ["answer-an-offer", "hand-in-your-cash"], links: [{ href: "/blog/bike-car-or-van", label: { ar: "احسب صافي ربحك", en: "Work out your net" } }],
  },
  {
    slug: "working-without-signal", audience: "driver", title: { ar: "انقطعت الشبكة. أكمل عملك", en: "No signal? Keep working" },
    keywords: { ar: ["شبكة", "انترنت", "مزامنة", "أوفلاين"], en: ["offline", "signal", "sync", "internet"] },
    summary: { ar: "يحفظ التطبيق خطواتك ويرسلها لاحقًا بالترتيب.", en: "The app saves your steps and sends them later, in order." },
    body: [
      p("امسح وسلّم وسجّل الإثبات كالمعتاد. تُحفظ كل خطوة على هاتفك بوقتها، وتظهر علامة «بانتظار الإرسال».", "Scan, deliver and record proof as usual. Each step is saved on your phone with its time and marked as waiting to send."),
      steps(["لا تحذف التطبيق ولا تسجّل الخروج قبل اكتمال الإرسال.", "حين تعود الشبكة افتح التطبيق واتركه لحظات.", "تأكد أن العلامة اختفت من كل الطلبات."], ["Don’t delete the app or sign out before everything has been sent.", "When you’re back in range, open the app and give it a moment.", "Check that the mark has gone from every order."]),
      note("لو رفض الخادم خطوة، مثل طلب أُلغي في أثناء الانقطاع، ستظهر لك رسالة بالسبب.", "If the server refuses a step, for example because the order was cancelled meanwhile, you’ll see a message explaining why."),
    ],
    related: ["deliver-and-prove-it", "start-and-end-a-shift"],
  },
  /* ---------- recipients ---------- */
  {
    slug: "track-your-parcel", audience: "recipient", title: { ar: "تتبّع طردك", en: "Track your parcel" },
    keywords: { ar: ["تتبع", "رقم الشحنة", "فين الطلب", "أين طلبي"], en: ["track", "code", "where is my order", "parcel"] },
    summary: { ar: "رقم واحد، وبلا حساب.", en: "One code, no account." },
    body: [
      steps(["افتح الرابط الذي وصلك في الرسالة، أو اكتب رقم الشحنة في صفحة التتبّع.", "ستجد الحالة ووقت كل خطوة والمنطقة التقريبية.", "حين يخرج السائق إليك يظهر موقعه على الخريطة."], ["Open the link in your text, or enter the code on the tracking page.", "You’ll see the status, the time of each step and the approximate area.", "When the driver sets out for you, their position appears on the map."]),
      p("يبدأ الرقم بـDF وبعده عشرة رموز. لو لم تجد شحنتك فراجع الرقم، أو اسأل المتجر الذي اشتريت منه.", "Codes start with DF followed by ten characters. If nothing comes up, check the code or ask the shop you bought from."),
      note("لا تعرض الصفحة اسمك ولا عنوانك ولا هاتفك، حتى لمن يملك الرابط.", "The page never shows your name, address or phone number, even to someone who has the link."),
    ],
    related: ["your-delivery-code", "change-your-delivery"], links: [{ href: "/track", label: { ar: "افتح صفحة التتبّع", en: "Open tracking" } }],
  },
  {
    slug: "your-delivery-code", audience: "recipient", title: { ar: "رمز الاستلام: ما هو ومتى تعطيه؟", en: "Your delivery code: what it’s for" },
    keywords: { ar: ["رمز", "كود", "استلام", "رسالة"], en: ["code", "pin", "text", "delivery"] },
    summary: { ar: "أربعة أرقام تثبت أن الطرد وصلك أنت.", en: "Four digits that prove the parcel reached you." },
    body: [
      p("يصلك الرمز في رسالة نصية بعد أن يستلم السائق الطرد من المتجر. أعطه للسائق عند الباب، بعد أن ترى الطرد، فيُسجَّل التسليم فورًا.", "It arrives by text once the driver has collected your parcel from the shop. Give it to the driver at the door, after you’ve seen the parcel, and the delivery is recorded at once."),
      list(["لا ترسل الرمز لأحد في مكالمة أو محادثة.", "لو سيستلم شخص آخر بدلًا منك، فأعطه الرمز بنفسك.", "ضاع الرمز؟ يستطيع السائق أخذ توقيعك أو صورة للطرد."], ["Don’t send it to anyone over a call or chat.", "If someone else will take the parcel for you, give them the code yourself.", "Lost it? The driver can take your signature or a photo of the parcel instead."]),
      note("لن نطلب منك رقم بطاقتك ولا كلمة مرورك لتسليم طرد.", "We’ll never ask for card details or a password to deliver a parcel."),
    ],
    related: ["track-your-parcel", "paying-at-the-door"],
  },
  {
    slug: "paying-at-the-door", audience: "recipient", title: { ar: "الدفع نقدًا عند الاستلام", en: "Paying cash at the door" },
    keywords: { ar: ["دفع", "نقد", "كاش", "مبلغ"], en: ["pay", "cash", "amount", "cod"] },
    summary: { ar: "جهّز المبلغ كاملًا قبل وصول السائق.", en: "Have the exact amount ready before the driver arrives." },
    body: [
      p("المبلغ هو ما اتفقت عليه مع المتجر. لا يستطيع السائق تغييره، ولا قبول جزء منه. لو بدا لك خطأ، فاتصل بالمتجر قبل الدفع.", "The amount is what you agreed with the shop. The driver can’t change it or accept part of it. If it looks wrong, call the shop before you pay."),
      list(["جهّز الفكّة، فقد لا تكون مع السائق.", "الدفع نقدًا فقط، ولا توجد حاليًا بطاقات عند الباب.", "صفحة التتبّع تذكر أن هناك مبلغًا يُدفع، من دون عرض الرقم."], ["Have change ready. The driver may not.", "It’s cash only. There’s no card payment at the door for now.", "The tracking page says that cash is due but doesn’t show how much."]),
      note("لو دفعت مسبقًا للمتجر وطُلب منك الدفع مرة أخرى، فلا تدفع. اتصل بالمتجر وأخبر السائق.", "If you’ve already paid the shop and are asked to pay again, don’t. Call the shop and tell the driver."),
    ],
    related: ["your-delivery-code", "change-your-delivery"],
  },
  {
    slug: "change-your-delivery", audience: "recipient", title: { ar: "غيّر الموعد أو العنوان أو أرجع الطرد", en: "Change a time or address, or return a parcel" },
    keywords: { ar: ["تأجيل", "تغيير العنوان", "إرجاع", "رفض"], en: ["reschedule", "change address", "return", "refuse"] },
    summary: { ar: "المتجر هو صاحب الطلب، فابدأ به.", en: "The shop owns the order, so start there." },
    body: [
      p("أنت اشتريت من المتجر، ودفّة توصّل نيابة عنه. لذلك يغيّر المتجر الموعد والعنوان ويقبل الإرجاع.", "You bought from the shop, and Daffa delivers on its behalf. So it’s the shop that changes times and addresses and accepts returns."),
      list(["تريد موعدًا آخر: أخبر المتجر، أو السائق عند الباب.", "العنوان خطأ: اتصل بالمتجر فورًا، قبل خروج السائق إليك.", "تريد الإرجاع بعد الاستلام: يرسل المتجر سائقًا إليك.", "الطرد متضرر من الخارج: أخبر السائق قبل أن تعطيه الرمز."], ["Another time: tell the shop, or the driver at the door.", "Wrong address: call the shop right away, before the driver sets out.", "Returning after delivery: the shop can send a driver to collect it.", "Box looks damaged: tell the driver before you give the code."]),
    ],
    related: ["track-your-parcel", "paying-at-the-door"],
  },
  /* ---------- account ---------- */
  {
    slug: "sign-in-with-a-code", audience: "account", title: { ar: "لم يصلني رمز الدخول", en: "My sign-in code didn’t arrive" },
    keywords: { ar: ["رمز", "دخول", "رسالة", "OTP"], en: ["otp", "code", "sign in", "sms"] },
    summary: { ar: "ستة أرقام صالحة خمس دقائق.", en: "Six digits, valid for five minutes." },
    body: [
      steps(["تأكد من الرقم ومفتاح البلد.", "انتظر دقيقة، فقد تتأخر الرسالة.", "اطلب رمزًا جديدًا. الرمز الجديد يلغي القديم.", "لو لم ينجح، فادخل بالبريد وكلمة المرور."], ["Check the number and country code.", "Wait a minute. Texts can be slow.", "Ask for a new code. It replaces the old one.", "If that fails, sign in with your email and password."]),
      p("نرسل حتى 4 رموز لكل رقم خلال 15 دقيقة، ويتوقف الرمز بعد 5 محاولات خاطئة. هذا يحمي حسابك من التخمين.", "We send up to 4 codes per number in 15 minutes, and a code stops working after 5 wrong tries. That protects your account from guessing."),
      note("لا تشارك رمز الدخول مع أحد، ولو قال إنه من دفّة.", "Never share a sign-in code, even with someone who says they’re from Daffa."),
    ],
    related: ["reset-your-password", "contact-support"], links: [{ href: "/sign-in", label: { ar: "صفحة الدخول", en: "Sign in" } }],
  },
  {
    slug: "reset-your-password", audience: "account", title: { ar: "نسيت كلمة المرور", en: "I forgot my password" },
    keywords: { ar: ["كلمة المرور", "نسيت", "استعادة"], en: ["password", "forgot", "reset"] },
    summary: { ar: "رابط على بريدك صالح ساعة واحدة.", en: "A link by email, valid for one hour." },
    body: [
      steps(["في صفحة الدخول اختر «نسيت كلمة المرور».", "اكتب بريدك المسجَّل.", "افتح الرابط خلال ساعة، واختر كلمة جديدة من 8 أحرف على الأقل."], ["On the sign-in page, choose Forgot password.", "Enter the email on your account.", "Open the link within an hour and choose a new password of at least 8 characters."]),
      note("لم تصل الرسالة؟ راجع البريد غير المرغوب، وتأكد أنك لم تسجّل برقم الهاتف فقط.", "Nothing arrived? Check spam, and make sure you didn’t sign up with a phone number only."),
    ],
    related: ["sign-in-with-a-code", "contact-support"], links: [{ href: "/sign-in", label: { ar: "صفحة الدخول", en: "Sign in" } }],
  },
  {
    slug: "contact-support", audience: "account", title: { ar: "تحدّث مع الدعم", en: "Talk to support" },
    keywords: { ar: ["دعم", "تذكرة", "شكوى", "مساعدة"], en: ["support", "ticket", "complaint", "help"] },
    summary: { ar: "تذكرة واحدة لكل مشكلة، ومعها رقم الشحنة.", en: "One ticket per problem, with the tracking code." },
    body: [
      steps(["افتح «الدعم» في لوحة المتجر أو التطبيق.", "اكتب عنوانًا قصيرًا، وأضف رقم الشحنة إن وُجد.", "اشرح ما حدث وما تريده.", "يصلك إشعار حين نرد، وتبقى المحادثة محفوظة."], ["Open Support in the portal or app.", "Write a short subject and add the tracking code if there is one.", "Say what happened and what you’d like us to do.", "You’ll be notified when we reply, and the conversation is kept."]),
      p("ليس لديك حساب؟ استخدم نموذج صفحة التواصل.", "No account? Use the form on the contact page."),
    ],
    related: ["cancel-an-order", "delete-your-account"], links: [{ href: "/contact", label: { ar: "صفحة التواصل", en: "Contact page" } }],
  },
  {
    slug: "delete-your-account", audience: "account", title: { ar: "احذف حسابك", en: "Delete your account" },
    keywords: { ar: ["حذف", "بيانات", "خصوصية", "إغلاق"], en: ["delete", "data", "privacy", "close"] },
    summary: { ar: "الحذف فوري ولا رجعة فيه.", en: "Deletion is immediate and can’t be undone." },
    body: [
      steps(["أغلق طلباتك المفتوحة أو ألغِها.", "لو كنت سائقًا، فورّد أي نقد معك.", "راجع رصيدك، وتواصل مع الدعم لو كان لك مبلغ لم يُحوَّل.", "افتح الإعدادات واختر «حذف الحساب»."], ["Finish or cancel your open orders.", "If you’re a driver, hand in any cash you’re holding.", "Check your balance, and contact support if you’re still owed money.", "Open Settings and choose Delete account."]),
      p("نحذف مستنداتك وسجل موقعك وجلساتك، ونزيل اسمك وبريدك وهاتفك من حسابك. وتبقى سجلات الطلبات والأموال، لأن المحاسبة تتطلبها.", "We delete your documents, location history and sessions, and remove your name, email and phone from the account. Order and money records stay, because accounting requires them."),
    ],
    related: ["contact-support"], links: [{ href: "/delete-account", label: { ar: "التفاصيل الكاملة", en: "Full details" } }, { href: "/privacy", label: { ar: "سياسة الخصوصية", en: "Privacy policy" } }],
  },
];
export const helpBySlug = (slug: string) => HELP.find((a) => a.slug === slug);
