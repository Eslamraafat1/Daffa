import { brand } from "@/config/brand";
import { list, h, note, p, REVIEW_NOTE, steps, type LegalDoc } from "./types";

export const shippingPolicy: LegalDoc = {
  slug: "shipping-policy", updated: "2026-12-24", reviewed: brand.legal.reviewed, reviewNote: REVIEW_NOTE,
  title: { ar: "سياسة الشحن", en: "Shipping policy" },
  description: { ar: "ما ننقله وما لا ننقله، وحدود الوزن والمبلغ، والتغليف والتسليم والمحاولات والمرتجعات والمطالبات، في صفحة واحدة. مسودة كاملة بانتظار المراجعة القانونية.", en: "What we carry and what we don’t, weight and cash limits, packing, delivery, failed attempts, returns and claims, all on one page. Draft for legal review." },
  summary: { ar: "نوصّل داخل البلد الواحد بين المدن المغطاة، بسعر ثابت بعد التأكيد، وبإثبات عند الباب. لا ننقل الخطر والممنوع والنقود. والطرد الذي تعذّر تسليمه يعود إليك من دون رسوم تحصيل.", en: "We deliver between covered cities within one country, at a price that’s fixed once confirmed, with proof at the door. We don’t carry dangerous goods, anything illegal, or money. Parcels we can’t deliver come back to you without the cash-handling fee." },
  sections: [
    { id: "where", title: { ar: "أين نوصّل؟", en: "Where do we deliver?" }, body: [
      p("في المدن الظاهرة في صفحة التغطية وفي نموذج الطلب. يبدأ الطلب وينتهي في البلد نفسه. لا نشحن عبر الحدود، ولا نقدّم تخليصًا جمركيًا.", "In the cities shown on the coverage page and the order form. An order starts and ends in the same country. We don’t ship across borders or handle customs."),
    ] },
    { id: "when", title: { ar: "المواعيد", en: "Timing" }, body: [
      list(["اليوم نفسه: نستلم ونوصّل في اليوم نفسه، بشرط وجود سائق متاح.", "اليوم التالي: التسليم في اليوم التالي للطلب.", "مجدول: نبدأ الإسناد قبل موعدك بساعتين.", "بين المدن: حسب المسافة وحالة الطريق."], ["Same-day: collected and delivered on the day, if a driver is available.", "Next-day: delivered the day after the order.", "Scheduled: we start assigning two hours before your slot.", "Intercity: depends on distance and road conditions."]),
      note("هذه أهداف خدمة، وليست ضمانات. آخر ساعة لقبول الطلبات وأيام العطل في كل مدينة: [يُستكمل قبل الإطلاق].", "These are service targets, not guarantees. Order cut-off hours and holidays for each city: [to be completed before launch]."),
    ] },
    { id: "limits", title: { ar: "الوزن والمبلغ", en: "Weight and cash limits" }, body: [
      list(["حتى 1,500 كجم للطلب في النظام، بشرط وجود مركبة تتحمّلها.", "لا رسوم على الحجم حاليًا. اذكر المقاسات لو كان الطرد كبيرًا، فقد يرفض السائق ما لا تتسع له مركبته.", "سقف التحصيل للطلب: 15,000 ج.م في مصر، و5,000 ر.س، و5,000 د.إ، و5,000 ر.ق، و500 ر.ع، و500 د.ب، و400 د.ك."], ["Up to 1,500 kg per order in the system, if a suitable vehicle is available.", "There’s no charge for volume at present. Give dimensions for bulky items, since a driver may refuse what won’t fit.", "Cash limit per order: EGP 15,000 in Egypt, SAR 5,000, AED 5,000, QAR 5,000, OMR 500, BHD 500 and KWD 400."]),
    ] },
    { id: "banned", title: { ar: "ما لا ننقله", en: "What we don’t carry" }, body: [
      p("هذه قائمة أولية، وتُضاف إليها ممنوعات قانون كل بلد [تُراجَع قانونيًا].", "This is a starting list. Anything illegal in a given country is also excluded [subject to legal review]."),
      list(["كل ما يحظره قانون البلد، ومنه المخدرات والأسلحة والذخيرة والبضائع المقلّدة.", "المواد القابلة للاشتعال أو الانفجار، وأسطوانات الغاز، والمواد الكيميائية الخطرة.", "النقود، والشيكات لحاملها، والذهب والمجوهرات الثمينة.", "الوثائق الرسمية الأصلية مثل جوازات السفر.", "الأدوية التي تحتاج إلى وصفة أو تبريد، ما لم نتفق كتابةً.", "الكائنات الحية، والعينات الطبية.", "الأطعمة التي تحتاج إلى سلسلة تبريد.", "المشروبات الكحولية ومنتجات التبغ والسجائر الإلكترونية."], ["Anything banned by local law, including drugs, weapons, ammunition and counterfeit goods.", "Flammable or explosive items, gas cylinders and hazardous chemicals.", "Money, bearer cheques, gold and valuable jewellery.", "Original official documents such as passports.", "Medicines that need a prescription or refrigeration, unless agreed in writing.", "Living creatures and medical samples.", "Food that needs a cold chain.", "Alcohol, tobacco products and e-cigarettes."]),
      p("يحق للسائق رفض طرد يشك فيه أو يجد تغليفه غير آمن. ولو اكتشفنا مادة ممنوعة، نوقف الطلب وقد نبلّغ الجهات المختصة.", "Drivers may refuse a parcel that looks suspicious or unsafely packed. If we find something banned, we’ll stop the order and may inform the authorities."),
    ] },
    { id: "pack", title: { ar: "التغليف والاستلام", en: "Packing and pickup" }, body: [
      list(["الطرد مغلق، والبوليصة ظاهرة على وجه مستوٍ.", "الطرد جاهز حين يصل السائق، ومعه شخص يسلّمه.", "يمسح السائق الباركود، ومن هنا تبدأ عهدته."], ["The parcel is sealed, with the waybill visible on a flat side.", "It’s ready when the driver arrives, with someone there to hand it over.", "The driver scans the barcode, and it’s in their care from that point."]),
    ] },
    { id: "deliver", title: { ar: "التسليم والإثبات", en: "Delivery and proof" }, body: [
      p("يُسلَّم الطرد إلى المستلم أو إلى من يوجد في العنوان ومعه رمز الاستلام أو يوقّع عنه. ويُسجَّل واحد من ثلاثة: رمز من أربعة أرقام، أو توقيع، أو صورة. لا يستطيع السائق إغلاق التسليم من دونه.", "Parcels are handed to the recipient, or to someone at the address who has the delivery code or signs for it. One of three proofs is recorded: a four-digit code, a signature or a photo. A driver can’t close a delivery without one."),
      p("لا يُفتح الطرد قبل الدفع أو التسليم، إلا لو كتب التاجر في الملاحظات أنه يسمح بالمعاينة [سياسة مقترحة].", "Parcels aren’t opened before payment or handover unless the merchant’s notes say inspection is allowed [proposed policy]."),
    ] },
    { id: "failed", title: { ar: "عندما يتعذّر التسليم", en: "When delivery fails" }, body: [
      steps(["يسجّل السائق السبب ويصل تنبيه إلى التاجر.", "يختار التاجر موعدًا جديدًا أو إرجاعًا، ويُفضَّل في اليوم نفسه.", "لو لم يصلنا رد خلال 3 أيام، يحق لنا إعادة الطرد إليه [مدة مقترحة]."], ["The driver records why and the merchant is alerted.", "The merchant chooses a new time or a return, ideally the same day.", "If we hear nothing within 3 days, we may send the parcel back [proposed period]."]),
      p("إعادة الجدولة بلا رسوم حاليًا، ولا يوجد حد ثابت للمحاولات.", "Rescheduling is currently free and there’s no fixed limit on attempts."),
    ] },
    { id: "returns", title: { ar: "المرتجعات", en: "Returns" }, body: [
      h("طرد لم يُسلَّم", "A parcel that wasn’t delivered"),
      p("يعود إلى عنوان الاستلام. يدفع التاجر سعر الشحن ناقص رسوم التحصيل وضريبتها، ولا أجرة للعودة.", "It goes back to the pickup address. The merchant pays the delivery price minus the cash-handling fee and its tax, with no charge for the way back."),
      h("طرد استلمه العميل ثم أراد إرجاعه", "A parcel the customer wants to send back"),
      p("ينشئ التاجر طلب مرتجع بسعره المعلن. وشروط الإرجاع ورد المال بين التاجر وعميله، وفق القانون.", "The merchant creates a return order at the published rate. The conditions and any refund are between the merchant and their customer, under the law."),
    ] },
    { id: "claims", title: { ar: "الفقد والتلف والمطالبات", en: "Loss, damage and claims" }, body: [
      steps(["المستلم: أخبر السائق بالتلف الظاهر قبل إعطاء الرمز، ثم أخبر المتجر.", "التاجر: افتح تذكرة برقم الشحنة خلال 7 أيام [مدة مقترحة]، مع صور وإثبات للقيمة.", "نراجع سجل الطلب ونرد بنتيجة مكتوبة."], ["Recipients: point out visible damage to the driver before giving the code, then tell the shop.", "Merchants: open a ticket with the tracking code within 7 days [proposed period], with photos and evidence of value.", "We review the order’s record and reply in writing."]),
      note("سقف التعويض والتغطية التأمينية: [يُستكمل قبل الإطلاق]. راجع قسم المسؤولية في الشروط والأحكام.", "Compensation limit and insurance cover: [to be completed before launch]. See the liability section of the terms."),
    ] },
  ],
};
