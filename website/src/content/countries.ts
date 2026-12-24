import type { CountryCode, CurrencyCode } from "@/config/brand";
import type { L } from "@/lib/cn";

export type CountryContent = {
  slug: string; code: CountryCode; image: string; currency: CurrencyCode; decimals: 2 | 3; currencyName: L; taxPct: number; timezone: string;
  /** City ids from the seed. Names and coordinates come from `/api/v1/countries`. */
  cities: string[]; codLimit: number; driverCashLimit: number;
  question: L; answer: L; intro: L; money: L; tax: L; address: { title: L; body: L; example: L };
  terms: { term: L; meaning: L }[]; habits: { t: L; b: L }[]; faq: { q: L; a: L }[]; sources: { label: L; url: string }[];
};
const pwc = (c: string, ar: string, en: string) => ({ label: { ar: `PwC: ضريبة القيمة المضافة في ${ar}`, en: `PwC Tax Summaries: VAT in ${en}` }, url: `https://taxsummaries.pwc.com/${c}/corporate/other-taxes` });

export const COUNTRY_CONTENT: CountryContent[] = [
  {
    slug: "egypt", code: "EG", image: "egypt", currency: "EGP", decimals: 2, currencyName: { ar: "الجنيه المصري", en: "Egyptian pound" }, taxPct: 14, timezone: "Africa/Cairo", cities: ["cairo", "giza", "alexandria", "mansoura", "tanta"], codLimit: 15000, driverCashLimit: 12000,
    question: { ar: "أين تعمل دفّة في مصر؟", en: "Where does Daffa deliver in Egypt?" },
    answer: { ar: "تغطي دفّة في مصر القاهرة والجيزة والإسكندرية والمنصورة وطنطا. نستلم من متجرك، ونوصّل داخل المدينة أو بين هذه المدن، ونحصّل الدفع عند الاستلام حتى 15,000 جنيه للطلب. الأسعار بالجنيه شاملة ضريبة القيمة المضافة 14%، وتظهر لك كاملة قبل تأكيد الطلب. ومصر هي سوقنا الأساسي.", en: "In Egypt, Daffa covers Cairo, Giza, Alexandria, Mansoura and Tanta. We collect from your shop, deliver within a city or between these five, and collect up to EGP 15,000 in cash per order. Prices are in pounds, include 14% VAT and are shown in full before you confirm. Egypt is our home market." },
    intro: { ar: "القاهرة الكبرى مدينة تُقاس بالوقت لا بالكيلومتر. مشوار ستة كيلومترات من وسط القاهرة إلى الجيزة قد يأخذ عشرين دقيقة أو ساعة ونصفًا. لذلك تبدأ مصر عندنا بسؤالين: أين السائق الآن، وأي طلب في طريقه؟", en: "Greater Cairo is measured in time, not kilometres. The six kilometres from downtown to Giza can take twenty minutes or an hour and a half. So in Egypt we begin with two questions: where is the driver now, and which order is already on the way?" },
    money: { ar: "الجنيه المصري، بخانتين عشريتين. مثال: طرد 2 كجم في اليوم نفسه بسيارة لمسافة 12 كم، في المنطقة الأقرب وبلا تحصيل، بـ92.34 ج.م شاملًا الضريبة.", en: "Egyptian pounds, two decimals. For example: 2 kg, same-day by car, 12 km, closest zone, no cash to collect, comes to EGP 92.34 with VAT." },
    tax: { ar: "ضريبة القيمة المضافة 14%، وتظهر بندًا مستقلًا في السعر وفي الفاتورة الشهرية.", en: "VAT at 14%, shown on its own line in the price and on your monthly invoice." },
    address: { title: { ar: "العنوان في مصر: صِف آخر خمسين مترًا", en: "Egyptian addresses: describe the last fifty metres" }, body: { ar: "أسماء الشوارع تتكرر بين الأحياء، وبعض العمارات بلا رقم ظاهر. أهم ما تكتبه الحي ورقم العمارة وعلامة مميزة يراها السائق من الطريق، ومعها موقع على الخريطة.", en: "Street names repeat across districts and some buildings have no visible number. What matters most is the district, the building number and a landmark you can see from the road, along with a map pin." }, example: { ar: "المعادي، شارع 9، عمارة 41، الدور 3، شقة 8، أمام محطة المترو", en: "Maadi, Road 9, building 41, 3rd floor, flat 8, opposite the metro station" } },
    terms: [
      { term: { ar: "الأوردر", en: "Order (el-order)" }, meaning: { ar: "الطلب نفسه. نكتبها في النظام «طلب» أو «شحنة».", en: "What shopkeepers call a parcel in conversation. In our system it’s an order or a shipment." } },
      { term: { ar: "المندوب", en: "Mandoub" }, meaning: { ar: "من يوصّل الطلب. نسمّيه السائق، لأنه يعمل بمركبته ولحسابه.", en: "The person who delivers. We say driver, because they work with their own vehicle." } },
      { term: { ar: "علامة مميزة", en: "Landmark" }, meaning: { ar: "أقرب مكان معروف. لها خانة مستقلة في نموذج الطلب.", en: "The nearest well-known place. It has its own field on the order form." } },
    ],
    habits: [
      { t: { ar: "النقد ما زال حاضرًا", en: "Cash is still expected" }, b: { ar: "عملاء كثيرون يفضّلون الدفع حين يصل الطرد. اكتب المبلغ النهائي في رسالة التأكيد حتى لا يفاجئهم الشحن.", en: "Many customers prefer to pay when the parcel arrives. Put the final total in your confirmation so delivery isn’t a surprise." } },
      { t: { ar: "البواب يساعد", en: "The doorman helps" }, b: { ar: "في عمارات كثيرة يعرف البواب من في البيت. اكتب في الملاحظات هل يُسمح بترك الطرد معه، مع أن إثبات التسليم يبقى مطلوبًا.", en: "In many buildings the doorman knows who’s home. Say in the notes whether the parcel may be left with him. Proof of delivery is still required." } },
      { t: { ar: "تجنّب ذروة العصر", en: "Avoid the afternoon peak" }, b: { ar: "لو كان للطلب موعد، فاختر الصباح أو المساء بدل ساعة خروج الموظفين.", en: "If the order has a time slot, choose morning or evening over the end of the working day." } },
    ],
    faq: [
      { q: { ar: "هل توصّلون إلى محافظات أخرى؟", en: "Do you deliver to other governorates?" }, a: { ar: "القائمة الحالية هي المدن الخمس المذكورة. أي مدينة خارجها يرفضها نموذج الطلب، ولا نقبلها ثم نعتذر.", en: "The current list is the five cities above. The order form rejects any other city, so we never accept a job and then apologise." } },
      { q: { ar: "كم يكلّف الشحن بين القاهرة والإسكندرية؟", en: "What does Cairo to Alexandria cost?" }, a: { ar: "حوالي 245 كم. بسيارة ولحمولة حتى 5 كجم: 389.03 ج.م، ولحمولة 20 كجم: 414.68 ج.م، شاملًا الضريبة.", en: "It’s about 245 km. By car, up to 5 kg is EGP 389.03 and 20 kg is EGP 414.68, VAT included." } },
      { q: { ar: "هل يكفي رقم موبايل مصري للتسجيل؟", en: "Can I sign up with an Egyptian mobile number?" }, a: { ar: "نعم. يصلك رمز من ستة أرقام صالح خمس دقائق، أو سجّل بالبريد وكلمة مرور.", en: "Yes. We text a six-digit code that lasts five minutes. Or sign up with an email and password." } },
      { q: { ar: "ماذا يقول القانون عن إرجاع المشتريات؟", en: "What does the law say about returns?" }, a: { ar: "قانون حماية المستهلك رقم 181 لسنة 2018 يعطي المشتري عن بُعد 14 يومًا من الاستلام للرجوع في الشراء، مع استثناءات. اكتب سياستك على هذا الأساس.", en: "Consumer Protection Law 181 of 2018 gives distance buyers 14 days from receipt to withdraw, with exceptions. Write your policy with that in mind." } },
    ],
    sources: [pwc("egypt", "مصر", "Egypt"), { label: { ar: "قانون حماية المستهلك 181 لسنة 2018 (ترجمة أندرسن مصر)", en: "Consumer Protection Law 181 of 2018 (Andersen Egypt translation)" }, url: "https://eg.andersen.com/wp-content/uploads/2025/07/Law-No.-181-of-2018.pdf" }],
  },
  {
    slug: "saudi-arabia", code: "SA", image: "saudi-arabia", currency: "SAR", decimals: 2, currencyName: { ar: "الريال السعودي", en: "Saudi riyal" }, taxPct: 15, timezone: "Asia/Riyadh", cities: ["riyadh", "jeddah", "dammam", "makkah"], codLimit: 5000, driverCashLimit: 4000,
    question: { ar: "ما الذي تحتاجه للشحن داخل السعودية؟", en: "What do you need to ship within Saudi Arabia?" },
    answer: { ar: "تحتاج إلى حساب متجر، وعنوان استلام في الرياض أو جدة أو الدمام أو مكة المكرمة، والعنوان الوطني لكل مستلم. منذ يناير 2026 صار هذا العنوان مطلوبًا على شحنات الطرود، فاجعله خانة أساسية في متجرك. الأسعار بالريال شاملة ضريبة 15%، والتحصيل عند الاستلام حتى 5,000 ريال للطلب.", en: "You need a merchant account, a pickup address in Riyadh, Jeddah, Dammam or Makkah, and each recipient’s National Address. It has been required on parcel shipments since January 2026, so make it a standard field at checkout. Prices are in riyals with 15% VAT included, and we collect up to SAR 5,000 in cash per order." },
    intro: { ar: "السعودية بلد مسافات. بين الرياض والدمام أكثر من 500 كيلومتر، وداخل الرياض نفسها قد يقطع الطرد أربعين. لذلك نفصل بوضوح بين توصيل داخل المدينة وشحن بينها وبين غيرها، ولكل منهما سعر كيلومتر مختلف.", en: "Saudi Arabia is a country of distances. Riyadh to Dammam is more than 500 kilometres, and a parcel can cover forty without leaving Riyadh. So we keep city deliveries and intercity freight clearly apart, each with its own rate per kilometre." },
    money: { ar: "الريال السعودي، بخانتين عشريتين. طرد 2 كجم في اليوم نفسه بسيارة لمسافة 12 كم بلا تحصيل: 31.05 ر.س شاملًا الضريبة.", en: "Saudi riyals, two decimals. A 2 kg same-day parcel by car over 12 km with no cash to collect is SAR 31.05 with VAT." },
    tax: { ar: "ضريبة القيمة المضافة 15%، وهي أعلى نسبة بين دول شبكتنا، ولذلك نعرض السعر شاملًا إياها من البداية.", en: "VAT is 15%, the highest in our network, which is why we show prices with it included from the start." },
    address: { title: { ar: "العنوان الوطني أولًا", en: "National Address first" }, body: { ar: "العنوان المختصر أربعة حروف وأربعة أرقام. يجده المستلم في توكلنا أو أبشر أو صحتي أو في موقع البريد السعودي. اكتبه في بداية خانة العنوان، ثم الحي والشارع.", en: "The short version is four letters and four digits. Recipients can find it in Tawakkalna, Absher, Sehhaty or on the Saudi Post site. Put it at the start of the address field, then the district and street." }, example: { ar: "ABCD1234، حي العليا، شارع العليا، مبنى 1234 (رمز للتوضيح)", en: "ABCD1234, Al Olaya district, Olaya Street, building 1234 (sample code)" } },
    terms: [
      { term: { ar: "العنوان المختصر", en: "Short address" }, meaning: { ar: "نسخة العنوان الوطني من ثمانية رموز.", en: "The eight-character form of the National Address." } },
      { term: { ar: "الحي", en: "Hayy" }, meaning: { ar: "الوحدة التي يعرف بها الناس مكانهم. اكتبه دائمًا قبل اسم الشارع.", en: "The district, which is how people place themselves. Always write it before the street." } },
      { term: { ar: "الاستراحة", en: "Istiraha" }, meaning: { ar: "مكان يُستأجر للتجمّع خارج البيوت. التسليم إليه يحتاج إلى موقع على الخريطة.", en: "A rented gathering place, often outside residential areas. Deliveries there need a map pin." } },
    ],
    habits: [
      { t: { ar: "أوقات الصلاة", en: "Prayer times" }, b: { ar: "قد يتوقف المحل أو المستلم دقائق وقت الصلاة. لا تحدّد موعدًا يبدأ معها، خاصة الجمعة ظهرًا.", en: "Shops and recipients may pause for prayer. Avoid slots that begin at those times, Friday midday above all." } },
      { t: { ar: "المساء أنشط", en: "Evenings are busier" }, b: { ar: "في الصيف يخرج الناس بعد الغروب. موعد مسائي للطرود المنزلية ينجح أكثر من الظهيرة.", en: "In summer, people go out after sunset. For home deliveries, an evening slot tends to work better than midday." } },
      { t: { ar: "مكة في المواسم", en: "Makkah in season" }, b: { ar: "تتغيّر طرق الدخول في رمضان والحج. أضف وقتًا احتياطيًا، واسأل الدعم قبل أن تعد عميلك بموعد.", en: "Access changes during Ramadan and Hajj. Allow extra time and check with support before promising a date." } },
    ],
    faq: [
      { q: { ar: "ماذا لو لم يعرف عميلي عنوانه الوطني؟", en: "What if my customer doesn’t know their National Address?" }, a: { ar: "أرسل له طريقة معرفته من تطبيق توكلنا أو موقع البريد السعودي. الخدمة مجانية. ولا تؤكّد الطلب قبل وصول الرمز.", en: "Point them to Tawakkalna or the Saudi Post site. It’s free. Don’t confirm the order until you have the code." } },
      { q: { ar: "هل في نموذج الطلب خانة للعنوان الوطني؟", en: "Is there a separate field for it on the order form?" }, a: { ar: "اكتبه حاليًا في بداية خانة العنوان. النموذج لا يتحقق من صحته تلقائيًا، فراجعه مع عميلك.", en: "For now, put it at the start of the address line. The form doesn’t validate it automatically, so check it with your customer." } },
      { q: { ar: "كم يكلّف الشحن من الرياض إلى الدمام؟", en: "What does Riyadh to Dammam cost?" }, a: { ar: "لمسافة 528 كم وحمولة 10 كجم بسيارة: 247.60 ر.س شاملًا الضريبة. المسافة تقديرية، والسعر النهائي يظهر في طلبك.", en: "For 528 km and 10 kg by car, SAR 247.60 with VAT. The distance is an estimate; your order shows the final price." } },
      { q: { ar: "ما حق المشتري في الإرجاع؟", en: "What return rights do buyers have?" }, a: { ar: "تذكر وزارة التجارة أن نظام التجارة الإلكترونية يتيح الإرجاع خلال سبعة أيام بشرط عدم استعمال السلعة، مع استثناءات. راجع النص الساري قبل كتابة سياستك.", en: "The Ministry of Commerce says the e-commerce law allows returns within seven days if the item is unused, with exceptions. Check the current text before writing your policy." } },
    ],
    sources: [{ label: { ar: "البريد السعودي سبل: العنوان الوطني", en: "SPL (Saudi Post): National Address" }, url: "https://splonline.com.sa/en/national-address-1/" }, { label: { ar: "جامعة كاوست: العنوان الوطني مطلوب لكل الشحنات", en: "KAUST notice: National Address required for all deliveries" }, url: "https://cc.kaust.edu.sa/latest-news/2025/12/10/important-update--national-address-now-required-for-all-deliveries" }, pwc("saudi-arabia", "السعودية", "Saudi Arabia"), { label: { ar: "وزارة التجارة: نظام التجارة الإلكترونية", en: "Ministry of Commerce: e-commerce law" }, url: "https://mc.gov.sa/en/mediacenter/News/Pages/10-07-19-01.aspx" }],
  },
  {
    slug: "united-arab-emirates", code: "AE", image: "united-arab-emirates", currency: "AED", decimals: 2, currencyName: { ar: "الدرهم الإماراتي", en: "UAE dirham" }, taxPct: 5, timezone: "Asia/Dubai", cities: ["dubai", "abu-dhabi", "sharjah"], codLimit: 5000, driverCashLimit: 4000,
    question: { ar: "هل توصّل دفّة بين إمارات الدولة؟", en: "Does Daffa deliver between emirates?" },
    answer: { ar: "نعم، بين دبي وأبوظبي والشارقة، وهي المدن الثلاث التي نغطيها في الإمارات. يخرج الطلب من متجرك إلى أي منها بسعر واحد يظهر بالدرهم قبل التأكيد، شاملًا ضريبة 5%. نحصّل حتى 5,000 درهم نقدًا للطلب الواحد. وفي الأبراج، رقم «مكاني» واسم المبنى يوفّران نصف الوقت.", en: "Yes, between Dubai, Abu Dhabi and Sharjah, the three cities we cover in the UAE. An order leaves your shop for any of them at one price in dirhams, shown before you confirm, with 5% VAT included. We collect up to AED 5,000 in cash per order. For towers, a Makani number and the building name save half the time." },
    intro: { ar: "التحدي هنا عمودي. قد يصل السائق إلى البرج في عشر دقائق، ثم يقضي مثلها بين موقف الزوّار والاستقبال والمصعد. لذلك تهمّنا في الإمارات تفاصيل الدخول بقدر ما يهمّنا العنوان.", en: "The challenge here is vertical. A driver can reach the tower in ten minutes and spend another ten between visitor parking, reception and the lift. In the UAE, how to get in matters as much as where to go." },
    money: { ar: "الدرهم الإماراتي، بخانتين عشريتين. طرد 2 كجم في اليوم نفسه بسيارة لمسافة 12 كم بلا تحصيل: 28.35 د.إ شاملًا الضريبة.", en: "UAE dirhams, two decimals. A 2 kg same-day parcel by car over 12 km with no cash is AED 28.35 with VAT." },
    tax: { ar: "ضريبة القيمة المضافة 5%.", en: "VAT at 5%." },
    address: { title: { ar: "«مكاني» يدلّ على المدخل", en: "Makani points to the entrance" }, body: { ar: "رقم من عشر خانات لمدخل المبنى، يعمل في دبي وعجمان والفجيرة ورأس الخيمة وأم القيوين. أما الشارقة وأبوظبي فخارج هذا النظام، فاعتمد فيهما على اسم المبنى ورقمه والموقع على الخريطة.", en: "A ten-digit number for a building’s entrance, used in Dubai, Ajman, Fujairah, Ras Al Khaimah and Umm Al Quwain. Sharjah and Abu Dhabi are outside it, so rely there on the building name and number and a map pin." }, example: { ar: "مرسى دبي، اسم البرج، شقة 1204، مكاني 12345 67890 (أرقام للتوضيح)", en: "Dubai Marina, tower name, flat 1204, Makani 12345 67890 (sample number)" } },
    terms: [
      { term: { ar: "مكاني", en: "Makani" }, meaning: { ar: "نظام العنونة الذي أطلقته بلدية دبي، ورقمه مكتوب عند المدخل.", en: "Dubai Municipality’s addressing system. The number is posted at the entrance." } },
      { term: { ar: "الاستقبال", en: "Reception" }, meaning: { ar: "كثير من الأبراج يستلم الطرود نيابة عن السكان. اسأل عميلك: هل يوافق على ذلك؟", en: "Many towers accept parcels for residents. Ask your customer whether they’re happy with that." } },
      { term: { ar: "المنطقة الحرة", en: "Free zone" }, meaning: { ar: "قد يحتاج دخولها إلى تصريح. اذكرها في الملاحظات.", en: "May need a gate pass. Mention it in the notes." } },
    ],
    habits: [
      { t: { ar: "عملاء من لغات كثيرة", en: "Customers speak many languages" }, b: { ar: "اكتب اسم المبنى والحي بالإنجليزية أيضًا. السائق والاستقبال سيبحثان عنه بها.", en: "Write the building and district in English as well as Arabic. That’s how reception will look for it." } },
      { t: { ar: "عطلة تبدأ الجمعة", en: "The weekend starts on Friday" }, b: { ar: "المكاتب الحكومية تعمل نصف يوم الجمعة. سلّم طرود الشركات من الاثنين إلى الخميس.", en: "Government offices work half of Friday. Send office parcels from Monday to Thursday." } },
      { t: { ar: "زحام دبي والشارقة", en: "The Dubai to Sharjah run" }, b: { ar: "الطريق بينهما مزدحم في الذروة. طلبات الظهيرة أسهل من طلبات السادسة مساءً.", en: "The road between them is heavy at peak times. Midday orders go more smoothly than six in the evening." } },
    ],
    faq: [
      { q: { ar: "كم يكلّف الشحن من دبي إلى أبوظبي؟", en: "How much is Dubai to Abu Dhabi?" }, a: { ar: "بالشحن بين المدن لمسافة 166 كم وحمولة 10 كجم: 93.03 د.إ شاملًا الضريبة. المسافة تقديرية.", en: "With intercity freight, 166 km and 10 kg comes to AED 93.03 with VAT. The distance is an estimate." } },
      { q: { ar: "أي خدمة أختار بين دبي والشارقة؟", en: "Which service suits Dubai to Sharjah?" }, a: { ar: "لمسافة 29 كم وطرد 2 كجم: اليوم التالي بـ34.23 د.إ هو الأوفر، واليوم نفسه بـ46.20. الشحن بين المدن هنا بـ40.06، فلا فائدة منه إلا للحمولات الأثقل مع مسافات أطول.", en: "For 29 km and 2 kg, next-day is cheapest at AED 34.23, and same-day is 46.20. Intercity comes to 40.06, so it only starts to pay over longer distances." } },
      { q: { ar: "هل توصّلون إلى عجمان والعين؟", en: "Do you deliver to Ajman or Al Ain?" }, a: { ar: "ليس الآن. القائمة الحالية دبي وأبوظبي والشارقة، والنموذج لا يقبل غيرها.", en: "Not now. The current list is Dubai, Abu Dhabi and Sharjah, and the form accepts nothing else." } },
      { q: { ar: "هل يكتب السائق بالعربية أم الإنجليزية؟", en: "Is the app in Arabic or English?" }, a: { ar: "التطبيق باللغتين، والبوليصة ثنائية اللغة. اكتب بيانات المستلم باللغة التي يفهمها الاستقبال.", en: "Both, and the waybill is bilingual. Enter recipient details in whichever language reception will understand." } },
    ],
    sources: [{ label: { ar: "غلف نيوز: ما هو رقم مكاني؟", en: "Gulf News: what is a Makani number?" }, url: "https://gulfnews.com/living-in-uae/housing/makani-number-what-is-it-and-why-do-you-need-it-1.1606302505909" }, { label: { ar: "بلدية دبي: بيانات مكاني المفتوحة", en: "Dubai Municipality: Makani open data" }, url: "https://www.dm.gov.ae/open-data/open-data-for-makani/" }, pwc("united-arab-emirates", "الإمارات", "the UAE")],
  },
  {
    slug: "oman", code: "OM", image: "oman", currency: "OMR", decimals: 3, currencyName: { ar: "الريال العُماني", en: "Omani rial" }, taxPct: 5, timezone: "Asia/Muscat", cities: ["muscat", "salalah", "sohar"], codLimit: 500, driverCashLimit: 400,
    question: { ar: "كيف يعمل التوصيل في عُمان مع دفّة؟", en: "How does delivery in Oman work with Daffa?" },
    answer: { ar: "نغطي مسقط وصلالة وصحار. داخل كل مدينة تختار اليوم نفسه أو اليوم التالي أو موعدًا مجدولًا، وبينها تستخدم الشحن بين المدن لأن المسافات طويلة. الأسعار بالريال العُماني بثلاث خانات عشرية، شاملة ضريبة 5%. ونحصّل عند الاستلام حتى 500 ريال للطلب الواحد.", en: "We cover Muscat, Salalah and Sohar. Within each city you can choose same-day, next-day or a scheduled slot. Between them, use intercity freight, because the distances are long. Prices are in Omani rials to three decimal places, with 5% VAT included, and we collect up to OMR 500 in cash per order." },
    intro: { ar: "مسقط مدينة ممتدة بين الجبل والبحر، لا دائرة حول مركز. قد يكون العميل على الشارع نفسه وعلى بُعد ثلاثين كيلومترًا. لذلك تهم المسافة هنا أكثر من اسم الحي.", en: "Muscat stretches between mountains and sea instead of circling a centre. A customer can be on the same highway and still thirty kilometres away. Here, distance tells you more than the name of the district." },
    money: { ar: "الريال العُماني = 1000 بيسة، فنكتب الأسعار بثلاث خانات. طرد 2 كجم في اليوم نفسه بسيارة لمسافة 12 كم بلا تحصيل: 2.835 ر.ع شاملًا الضريبة.", en: "One rial is 1,000 baisa, so prices run to three decimals. A 2 kg same-day parcel by car over 12 km with no cash is OMR 2.835 with VAT." },
    tax: { ar: "ضريبة القيمة المضافة 5%، مطبّقة منذ أبريل 2021.", en: "VAT at 5%, in force since April 2021." },
    address: { title: { ar: "ابدأ بالولاية", en: "Start with the wilayat" }, body: { ar: "اكتب الولاية ثم الحي ثم الشارع أو السكة ورقم المبنى. لا يعتمد كثيرون على الرمز البريدي في التوصيل المنزلي، فالموقع على الخريطة هنا ضروري عمليًا.", en: "Write the wilayat, then the district, then the street or way and the building number. Few people use postcodes for home delivery, so in practice a map pin is essential." }, example: { ar: "ولاية بوشر، الخوير، رقم السكة والمبنى، والموقع على الخريطة", en: "Wilayat Bawshar, Al Khuwair, way and building number, plus a map pin" } },
    terms: [
      { term: { ar: "السكة", en: "Way (sikka)" }, meaning: { ar: "الشارع الداخلي بين البيوت، وله رقم في أحياء كثيرة.", en: "The residential lane between houses, numbered in many districts." } },
      { term: { ar: "الولاية", en: "Wilayat" }, meaning: { ar: "التقسيم الإداري الذي يحدّد مكانك بدقة أكبر من اسم المدينة.", en: "The administrative district, and a more exact answer than the city name." } },
      { term: { ar: "البيسة", en: "Baisa" }, meaning: { ar: "جزء من ألف من الريال. 500 بيسة تعني 0.500 ر.ع.", en: "A thousandth of a rial. 500 baisa is OMR 0.500." } },
    ],
    habits: [
      { t: { ar: "خريف صلالة", en: "Khareef in Salalah" }, b: { ar: "بين يونيو وسبتمبر تزدحم صلالة بالزوّار ويكثر الرذاذ والضباب. غلّف بكيس مقاوم للماء، وأضف وقتًا احتياطيًا.", en: "From June to September, Salalah fills with visitors, drizzle and fog. Use a waterproof bag and allow extra time." } },
      { t: { ar: "مكالمة قصيرة مهذّبة", en: "A short, polite call" }, b: { ar: "يفضّل كثيرون اتصالًا قبل الوصول. اكتب ذلك في الملاحظات ليعرف السائق.", en: "Many people like a call before arrival. Say so in the notes so the driver knows." } },
      { t: { ar: "الفاصلة تغيّر الحساب", en: "Mind the decimal point" }, b: { ar: "12.500 تعني اثني عشر ريالًا ونصفًا، لا اثني عشر ألفًا. راجع مبلغ التحصيل مرتين.", en: "12.500 is twelve and a half rials, not twelve thousand. Check the cash amount twice." } },
    ],
    faq: [
      { q: { ar: "هل يصل الطرد من مسقط إلى صلالة في اليوم نفسه؟", en: "Can a parcel go from Muscat to Salalah the same day?" }, a: { ar: "لا نعد بذلك. المسافة البرية تتجاوز ألف كيلومتر بتقديرنا. اختر الشحن بين المدن، واتفق مع عميلك على موعد واقعي.", en: "We won’t promise it. By our estimate it’s more than 1,000 km by road. Use intercity freight and agree a realistic date with your customer." } },
      { q: { ar: "كم يكلّف الشحن من مسقط إلى صحار؟", en: "What does Muscat to Sohar cost?" }, a: { ar: "لمسافة 256 كم وحمولة 10 كجم بسيارة: 12.611 ر.ع شاملًا الضريبة.", en: "For 256 km and 10 kg by car, OMR 12.611 with VAT." } },
      { q: { ar: "كيف أكتب المبلغ عبر الواجهة البرمجية؟", en: "How do I send amounts through the API?" }, a: { ar: "بالبيسة وبلا فاصلة: 12.500 ر.ع تُرسل 12500.", en: "In baisa, with no decimal point: OMR 12.500 is sent as 12500." } },
      { q: { ar: "ما أقصى مبلغ تحصيل؟", en: "What’s the most you’ll collect in cash?" }, a: { ar: "500 ر.ع للطلب. وما زاد على 400 يحتاج إلى إسناد يدوي، لأنه يتجاوز السقف الافتراضي للنقد مع السائق.", en: "OMR 500 per order. Anything above 400 has to be assigned by hand, because it exceeds the default cap on cash a driver can hold." } },
    ],
    sources: [pwc("oman", "عُمان", "Oman")],
  },
  {
    slug: "bahrain", code: "BH", image: "bahrain", currency: "BHD", decimals: 3, currencyName: { ar: "الدينار البحريني", en: "Bahraini dinar" }, taxPct: 10, timezone: "Asia/Bahrain", cities: ["manama", "riffa", "muharraq"], codLimit: 500, driverCashLimit: 400,
    question: { ar: "هل يغطي التوصيل البحرين كلها؟", en: "Does delivery cover all of Bahrain?" },
    answer: { ar: "نغطي حاليًا المنامة والرفاع والمحرق. وبينها مسافات قصيرة، فالتوصيل من مدينة إلى أخرى هنا أقرب إلى مشوار داخل حي كبير في بلد آخر. الأسعار بالدينار بثلاث خانات عشرية، شاملة ضريبة 10%. ونحصّل حتى 500 دينار للطلب. واكتب العنوان بصيغته المعروفة: مبنى وطريق ومجمّع.", en: "For now we cover Manama, Riffa and Muharraq. The distances between them are short, so going from one to another is like crossing a large district elsewhere. Prices are in dinars to three decimals with 10% VAT included, and we collect up to BHD 500 per order. Write addresses the usual way: building, road, block." },
    intro: { ar: "البحرين أصغر بلد في شبكتنا، وهذا يغيّر الحساب كله. لا تحتاج هنا إلى الشحن بين المدن، والميزة الحقيقية في جمع عدة طلبات في جولة واحدة تمرّ بالمنامة والمحرق ثم الرفاع.", en: "Bahrain is the smallest country in our network, and that changes everything. You won’t need intercity freight here. The real gain comes from grouping orders into a single loop through Manama, Muharraq and Riffa." },
    money: { ar: "الدينار البحريني = 1000 فلس. طرد 2 كجم بسيارة من المنامة إلى الرفاع، نحو 15 كم: 3.300 د.ب في اليوم نفسه، و2.354 في اليوم التالي، شاملًا الضريبة وبلا تحصيل.", en: "One dinar is 1,000 fils. A 2 kg parcel by car from Manama to Riffa, about 15 km, is BHD 3.300 same-day or 2.354 next-day, with VAT and no cash to collect." },
    tax: { ar: "ضريبة القيمة المضافة 10%.", en: "VAT at 10%." },
    address: { title: { ar: "مبنى، طريق، مجمّع", en: "Building, road, block" }, body: { ar: "ثلاثة أرقام تكفي للوصول. رقم المجمّع هو نفسه الرمز البريدي، ومن ثلاثة أو أربعة أرقام. لو نقص أحدها فاسأل عنه قبل التأكيد.", en: "Three numbers are enough to find any door. The block number is also the postcode and has three or four digits. If one is missing, ask before you confirm." }, example: { ar: "مبنى 916، طريق 2035، مجمّع 926، الرفاع", en: "Building 916, Road 2035, Block 926, Riffa" } },
    terms: [
      { term: { ar: "المجمّع", en: "Block (mujamma)" }, meaning: { ar: "رقم المنطقة السكنية، لا مركز تسوّق. الخلط بينهما شائع عند القادمين الجدد.", en: "The number of a residential area. The same Arabic word can also mean a shopping centre, which confuses newcomers." } },
      { term: { ar: "الفريج", en: "Freej" }, meaning: { ar: "الحي القديم. يفيد السائق وصفًا، ولا يغني عن رقم الطريق.", en: "An old neighbourhood. Useful as a description, but no substitute for the road number." } },
      { term: { ar: "الفلس", en: "Fils" }, meaning: { ar: "جزء من ألف من الدينار.", en: "A thousandth of a dinar." } },
    ],
    habits: [
      { t: { ar: "الجولة أفضل من المشوار", en: "Loops beat single trips" }, b: { ar: "لو سلّمتنا طلبات اليوم التالي معًا، سهل على سائق واحد أن يحملها كلها.", en: "Hand over your next-day orders together and one driver can usually take them all." } },
      { t: { ar: "عطلة الجمعة والسبت", en: "Friday and Saturday weekend" }, b: { ar: "طرود المكاتب تنجح من الأحد إلى الخميس، والمنازل مساء العطلة.", en: "Office parcels work from Sunday to Thursday. Weekend evenings suit homes." } },
      { t: { ar: "مواقف ضيقة في المحرق القديمة", en: "Tight parking in old Muharraq" }, b: { ar: "اطلب دراجة للطرود الصغيرة هناك، فهي أسرع وأرخص.", en: "Ask for a bike for small parcels there. It’s easier to park and costs less." } },
    ],
    faq: [
      { q: { ar: "هل أحتاج إلى خدمة الشحن بين المدن؟", en: "Do I need intercity freight?" }, a: { ar: "غالبًا لا. للمسافات البحرينية تكون خدمة اليوم نفسه أو التالي أرخص منها.", en: "Almost never. Over Bahraini distances, same-day or next-day costs less." } },
      { q: { ar: "هل توصّلون إلى السعودية عبر الجسر؟", en: "Do you deliver to Saudi Arabia over the causeway?" }, a: { ar: "لا. كل طلب يبدأ وينتهي في البلد نفسه، حتى لو كانت المسافة قصيرة.", en: "No. Every order starts and ends in the same country, however short the distance." } },
      { q: { ar: "ماذا لو كتب العميل رقم المجمّع فقط؟", en: "What if my customer only gives a block number?" }, a: { ar: "المجمّع حيّ كامل، فلا يكفي. اطلب رقم الطريق والمبنى أو موقعًا على الخريطة.", en: "A block is a whole neighbourhood, so it isn’t enough. Ask for the road and building, or a map pin." } },
      { q: { ar: "كم رسوم التحصيل بالدينار؟", en: "What’s the cash-handling fee in dinars?" }, a: { ar: "1% من المبلغ، وبحد أدنى 0.200 د.ب بسيارة قبل الضريبة. على 30 دينارًا تكون 0.300.", en: "1% of the amount, with a minimum of BHD 0.200 by car before VAT. On BHD 30 it’s 0.300." } },
    ],
    sources: [{ label: { ar: "الاتحاد البريدي العالمي: صيغة العناوين في البحرين", en: "Universal Postal Union: addressing in Bahrain" }, url: "https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/bhrEn.pdf" }, pwc("bahrain", "البحرين", "Bahrain")],
  },
  {
    slug: "kuwait", code: "KW", image: "kuwait", currency: "KWD", decimals: 3, currencyName: { ar: "الدينار الكويتي", en: "Kuwaiti dinar" }, taxPct: 0, timezone: "Asia/Kuwait", cities: ["kuwait-city", "hawalli", "ahmadi"], codLimit: 400, driverCashLimit: 320,
    question: { ar: "كم تكلفة التوصيل في الكويت؟", en: "How much does delivery cost in Kuwait?" },
    answer: { ar: "طرد حتى 5 كيلوجرامات بسيارة لمسافة 12 كيلومترًا يكلّف 2.160 د.ك في اليوم نفسه، أو 1.520 في اليوم التالي، بلا تحصيل. لا توجد ضريبة قيمة مضافة في الكويت حتى الآن، فالسعر هو ما تدفعه. نغطي مدينة الكويت وحولي والأحمدي، ونحصّل حتى 400 دينار للطلب.", en: "A parcel of up to 5 kg, by car over 12 km, costs KWD 2.160 same-day or 1.520 next-day with no cash to collect. Kuwait hasn’t introduced VAT, so the price is simply what you pay. We cover Kuwait City, Hawalli and Ahmadi, and collect up to KWD 400 per order." },
    intro: { ar: "العنوان الكويتي من أوضح العناوين في المنطقة: منطقة وقطعة وشارع ومنزل. المشكلة ليست في إيجاد الباب، بل في الحر والزحام والوقت الذي يكون فيه أهل البيت مستعدين للاستلام.", en: "Kuwaiti addresses are among the clearest in the region: area, block, street, house. Finding the door isn’t the hard part. Heat, traffic and catching people at a good moment are." },
    money: { ar: "الدينار الكويتي = 1000 فلس، ولذلك تظهر ثلاث خانات بعد الفاصلة. راجع مبلغ التحصيل جيدًا، فخانة واحدة زائدة تغيّر المبلغ عشرة أضعاف.", en: "One dinar is 1,000 fils, hence three decimals. Check cash amounts carefully: one stray digit changes the figure tenfold." },
    tax: { ar: "لا ضريبة قيمة مضافة مطبّقة حتى آخر مراجعة لهذه الصفحة. لو أُقرّت، ستظهر بندًا مستقلًا في السعر.", en: "No VAT in force when this page was last reviewed. If one is introduced, it will appear on its own line in the price." },
    address: { title: { ar: "القطعة قبل الشارع", en: "Block before street" }, body: { ar: "اكتب المنطقة، ثم القطعة، ثم الشارع والجادة إن وُجدت، ثم رقم المنزل. ولكثير من المباني رقم آلي تصدره الهيئة العامة للمعلومات المدنية، ويمكن البحث به في تطبيق كويت فايندر.", en: "Write the area, then the block, the street, the lane if there is one, and the house number. Many buildings also have an electronic number issued by the Public Authority for Civil Information, which you can look up in the Kuwait Finder app." }, example: { ar: "السالمية، قطعة 10، شارع 3، منزل 12، الدور الأول", en: "Salmiya, Block 10, Street 3, House 12, first floor" } },
    terms: [
      { term: { ar: "القطعة", en: "Block (qit’a)" }, meaning: { ar: "التقسيم داخل المنطقة. من دونها يتكرر رقم الشارع عدة مرات.", en: "The division within an area. Without it, the same street number turns up several times." } },
      { term: { ar: "الجادة", en: "Jadda" }, meaning: { ar: "ممر أصغر متفرّع من الشارع.", en: "A smaller lane off a street." } },
      { term: { ar: "الديوانية", en: "Diwaniya" }, meaning: { ar: "مجلس الضيوف، وله أحيانًا باب مستقل. حدّد أي باب يطرقه السائق.", en: "The guest hall, sometimes with its own entrance. Say which door the driver should use." } },
    ],
    habits: [
      { t: { ar: "بعد المغرب في الصيف", en: "After sunset in summer" }, b: { ar: "حرارة الظهيرة قاسية على السائق وعلى الطرد. موعد مسائي أفضل للشوكولاتة ومستحضرات التجميل.", en: "Midday heat is hard on drivers and parcels alike. Evening slots are kinder to chocolate and cosmetics." } },
      { t: { ar: "طلب واحد للعائلة", en: "One order for the household" }, b: { ar: "قد يستلم شخص آخر من البيت. أخبر عميلك أن يترك له رمز الاستلام.", en: "Someone else at home may take the parcel. Tell your customer to leave them the delivery code." } },
      { t: { ar: "الأحمدي أبعد مما تظن", en: "Ahmadi is further than it looks" }, b: { ar: "نحو 47 كم من مدينة الكويت. اليوم التالي أوفر بفرق واضح.", en: "It’s about 47 km from Kuwait City, and next-day is noticeably cheaper." } },
    ],
    faq: [
      { q: { ar: "هل السعر شامل الضريبة؟", en: "Does the price include tax?" }, a: { ar: "لا توجد ضريبة قيمة مضافة مطبّقة في الكويت حاليًا، فلا يُضاف شيء إلى السعر المعروض.", en: "Kuwait has no VAT at present, so nothing is added to the price you see." } },
      { q: { ar: "كيف أشحن إلى الأحمدي بأقل سعر؟", en: "What’s the cheapest way to reach Ahmadi?" }, a: { ar: "لمسافة 47 كم وحمولة 10 كجم: الشحن بين المدن بـ3.756 د.ك، مقابل 5.160 في اليوم نفسه.", en: "For 47 km and 10 kg, intercity freight is KWD 3.756 against 5.160 for same-day." } },
      { q: { ar: "هل يكفي الرقم الآلي للعنوان؟", en: "Is the electronic address number enough?" }, a: { ar: "يساعد كثيرًا، لكن أضف المنطقة والقطعة والشارع، فالسائق قد لا يستخدم التطبيق نفسه.", en: "It helps a lot, but add the area, block and street too. Your driver may not use the same app." } },
      { q: { ar: "ما أقصى مبلغ للتحصيل؟", en: "What’s the cash limit?" }, a: { ar: "400 د.ك للطلب الواحد. والسقف الافتراضي للنقد مع السائق 320 د.ك، فما زاد عليه يُسند يدويًا.", en: "KWD 400 per order. A driver can hold KWD 320 by default, so anything above that is assigned by hand." } },
    ],
    sources: [pwc("kuwait", "الكويت", "Kuwait"), { label: { ar: "HERE: تطبيق كويت فايندر وأرقام العناوين", en: "HERE: Kuwait Finder and address numbers" }, url: "https://www.here.com/learn/blog/kuwait-finder-navigation-here" }],
  },
  {
    slug: "qatar", code: "QA", image: "qatar", currency: "QAR", decimals: 2, currencyName: { ar: "الريال القطري", en: "Qatari riyal" }, taxPct: 0, timezone: "Asia/Qatar", cities: ["doha", "al-rayyan", "al-wakrah"], codLimit: 5000, driverCashLimit: 4000,
    question: { ar: "كيف أبدأ الشحن في الدوحة؟", en: "How do I start shipping in Doha?" },
    answer: { ar: "افتح حساب متجر، وأضف عنوان الاستلام، ثم أنشئ أول طلب وسترى السعر بالريال القطري فورًا. نغطي الدوحة والريان والوكرة. لا توجد ضريبة قيمة مضافة في قطر حاليًا، فلا يزيد شيء على السعر المعروض. ونحصّل عند الاستلام حتى 5,000 ريال. اطلب من عميلك أرقام لوحة العنوان على مبناه.", en: "Open a merchant account, add your pickup address and create an order. You’ll see the price in Qatari riyals immediately. We cover Doha, Al Rayyan and Al Wakrah. Qatar has no VAT at present, so nothing is added to that figure, and we collect up to QAR 5,000 per order. Ask customers for the numbers on their building’s address plate." },
    intro: { ar: "في قطر لوحة صغيرة على كل مبنى تختصر الشرح كله: رقم المنطقة، ورقم الشارع، ورقم المبنى. ومن يتعلّم أن يسأل عنها يوفّر على سائقه معظم المكالمات.", en: "In Qatar, a small plate on the building replaces most explanations: zone number, street number, building number. Shops that learn to ask for it save their drivers most of the phone calls." },
    money: { ar: "الريال القطري، بخانتين عشريتين. طرد 2 كجم بسيارة لمسافة 20 كم، أي قرابة المسافة بين الدوحة والوكرة: 35 ر.ق في اليوم نفسه، و25.40 في اليوم التالي، بلا تحصيل.", en: "Qatari riyals, two decimals. A 2 kg parcel by car over 20 km, roughly Doha to Al Wakrah, is QAR 35 same-day or 25.40 next-day, with no cash to collect." },
    tax: { ar: "لا ضريبة قيمة مضافة مطبّقة حتى آخر مراجعة لهذه الصفحة.", en: "No VAT in force when this page was last reviewed." },
    address: { title: { ar: "اقرأ اللوحة المثبّتة على المبنى", en: "Read the plate on the building" }, body: { ar: "نظام «عنواني» يعطي كل مبنى رقمًا يجمع المنطقة والشارع والمبنى. اطلب من عميلك صورة اللوحة، ثم أضف رقم الشقة أو الفيلا داخل المجمّع السكني.", en: "The My Address system gives each building a number that combines zone, street and building. Ask your customer for a photo of the plate, then add the flat, or the villa number if they live in a compound." }, example: { ar: "منطقة 45، شارع 310، مبنى 12، شقة 5 (أرقام للتوضيح)", en: "Zone 45, Street 310, Building 12, Flat 5 (sample numbers)" } },
    terms: [
      { term: { ar: "عنواني", en: "My Address (Unwani)" }, meaning: { ar: "نظام العنونة الرسمي بأرقام المنطقة والشارع والمبنى.", en: "The official addressing system of zone, street and building numbers." } },
      { term: { ar: "الكمباوند", en: "Compound" }, meaning: { ar: "مجمّع فلل ببوابة وحراسة. اكتب اسمه ورقم الفيلا، وأخبر الحارس.", en: "A gated group of villas. Give its name and the villa number, and tell the gate to expect a driver." } },
      { term: { ar: "الدوّار", en: "Roundabout" }, meaning: { ar: "ما زال كثيرون يصفون الطريق بأسماء الدوّارات، حتى بعد أن صار بعضها تقاطعًا.", en: "People still give directions by roundabout, including some that have since become junctions." } },
    ],
    habits: [
      { t: { ar: "بوابة المجمّع السكني", en: "Compound gates" }, b: { ar: "قد يطلب الحارس اسم الساكن قبل فتح البوابة. تأكد أن اسم المستلم في الطلب هو المسجَّل عنده.", en: "Security may ask for the resident’s name. Make sure the recipient on the order is the name the gate knows." } },
      { t: { ar: "الجمعة بعد الظهر", en: "Friday afternoons" }, b: { ar: "صباح الجمعة هادئ حتى الصلاة. ابدأ مواعيدك بعد العصر.", en: "Friday mornings are quiet until prayers. Start your slots from mid-afternoon." } },
      { t: { ar: "الأبراج والفعاليات", en: "Towers and events" }, b: { ar: "في الخليج الغربي ولوسيل قد تُغلق طرق وقت الفعاليات. اترك هامشًا في مواعيد عطلة الأسبوع.", en: "Roads around West Bay and Lusail can close for events. Leave a margin at weekends." } },
    ],
    faq: [
      { q: { ar: "هل تشمل التغطية لوسيل والخور؟", en: "Do you cover Lusail and Al Khor?" }, a: { ar: "المدن المفعّلة الآن الدوحة والريان والوكرة. اختر أقربها فقط لو كان العنوان داخلها فعلًا، ولا تسجّل عنوانًا خارج التغطية باسم مدينة أخرى.", en: "The active cities are Doha, Al Rayyan and Al Wakrah. Only pick one if the address is really inside it. Please don’t enter an outside address under another city’s name." } },
      { q: { ar: "ما الفرق بين اليوم نفسه والتالي في السعر؟", en: "How much does next-day save?" }, a: { ar: "لمسافة 12 كم وطرد 2 كجم بسيارة: 27 ر.ق مقابل 19.", en: "For 12 km and 2 kg by car: QAR 19 instead of 27." } },
      { q: { ar: "عميلي لا يعرف رقم المنطقة. ماذا أفعل؟", en: "My customer doesn’t know their zone number. What now?" }, a: { ar: "اطلب صورة للوحة عند المدخل. ولو لم توجد لوحة، فالموقع على الخريطة يكفي مع اسم الشارع ورقم المبنى.", en: "Ask for a photo of the plate by the entrance. If there isn’t one, a map pin with the street name and building number will do." } },
      { q: { ar: "بأي عملة أستلم مستحقاتي؟", en: "Which currency am I paid in?" }, a: { ar: "بالريال القطري. رصيد كل حساب بعملة بلده، ولا نحوّل بين العملات.", en: "Qatari riyals. Every account is held in its own country’s currency, and we don’t convert between currencies." } },
    ],
    sources: [pwc("qatar", "قطر", "Qatar"), { label: { ar: "ذا بينينسولا: لوحات «عنواني»", en: "The Peninsula: My Address plates" }, url: "https://thepeninsulaqatar.com/article/20/05/2023/cgis-installs-269123-my-address-building-plates" }],
  },
];
/** Show beside every worked example on a country page. */
export const PRICE_NOTE: L = {
  ar: "الأمثلة محسوبة بقواعد السعر الحالية، بسيارة وفي المنطقة الأقرب، ما لم نذكر غير ذلك. المسافات بين المدن تقديرية، والسعر النهائي هو الذي يظهر في طلبك قبل التأكيد.",
  en: "Examples use the current price rules, by car in the closest zone unless stated. Distances between cities are estimates. The final price is the one on your order before you confirm.",
};
export const countryBySlug = (slug: string) => COUNTRY_CONTENT.find((c) => c.slug === slug);
export const countryByCode = (code: string) => COUNTRY_CONTENT.find((c) => c.code === code);
