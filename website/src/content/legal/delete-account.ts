import { brand } from "@/config/brand";
import { EMAIL, list, note, p, REVIEW_NOTE, steps, type LegalDoc } from "./types";

export const deleteAccount: LegalDoc = {
  slug: "delete-account", updated: "2026-12-24", reviewed: brand.legal.reviewed, reviewNote: REVIEW_NOTE,
  title: { ar: "حذف الحساب والبيانات", en: "Delete your account and data" },
  description: { ar: "كيف تحذف حسابك في دفّة من التطبيق أو الموقع، وما الذي يُحذف فورًا، وما الذي يبقى ولماذا، وماذا تفعل لو لم تستطع الدخول. مسودة كاملة بانتظار المراجعة القانونية.", en: "How to delete your Daffa account in the app or on the web, what’s erased immediately, what stays and why, and what to do if you can’t sign in. Draft." },
  summary: { ar: "الحذف متاح لك مباشرة ويتم فورًا، ولا يمكن التراجع عنه. نمحو هويتك من الحساب، ونُبقي سجلات الطلبات والأموال التي تفرضها المحاسبة.", en: "You can do it yourself, it happens immediately, and it can’t be undone. We erase your identity from the account and keep the order and money records that accounting requires." },
  sections: [
    { id: "before", title: { ar: "قبل الحذف", en: "Before you delete" }, body: [
      list(["أكمل طلباتك المفتوحة أو ألغِها. لا يُقبل الحذف وهناك طلب جارٍ.", "لو كنت سائقًا، فورّد النقد الذي معك أولًا.", "تأكد أن رصيدك حُوّل إليك. لو بقي لك مبلغ، فتواصل مع الدعم قبل الحذف.", "حمّل ما تحتاجه من فواتير، فلن تستطيع الدخول بعدها."], ["Finish or cancel your open orders. Deletion is refused while one is in progress.", "If you’re a driver, hand in the cash you’re holding first.", "Make sure your balance has been paid. If you’re still owed money, contact support before deleting.", "Save any invoices you need. You won’t be able to sign in afterwards."]),
    ] },
    { id: "how", title: { ar: "كيف تحذف حسابك؟", en: "How do you delete it?" }, body: [
      steps(["افتح التطبيق أو لوحة المتجر، وادخل بحسابك.", "اذهب إلى الإعدادات ثم «حذف الحساب».", "اقرأ ما سيُحذف، ثم أكّد."], ["Open the app or merchant portal and sign in.", "Go to Settings, then Delete account.", "Read what will be erased and confirm."]),
      p(`لا تستطيع الدخول؟ اكتب إلينا من صفحة التواصل أو إلى ${EMAIL.ar} من البريد المسجَّل، أو اذكر رقم الهاتف المسجَّل. نتحقق من هويتك ثم ننفّذ الحذف خلال 30 يومًا [مدة مقترحة].`, `Can’t sign in? Write to us through the contact page or at ${EMAIL.en} from your registered email, or give us the registered phone number. We’ll check it’s you and delete the account within 30 days [proposed period].`),
    ] },
    { id: "erased", title: { ar: "ما الذي يُحذف فورًا؟", en: "What’s erased immediately?" }, body: [
      list(["اسمك وبريدك وهاتفك وصورتك من الحساب.", "كلمة المرور والجلسات ورموز الدخول ومعرّفات الإشعارات.", "صندوق إشعاراتك.", "للسائق: صور المستندات، وآخر أربعة أرقام من الهوية، وسجل المواقع، وآخر موقع، ولوحة المركبة.", "لمالك المتجر: بريد المتجر وهاتفه، وتُلغى مفاتيح الربط والإشعارات البرمجية، ويُوقَف المتجر."], ["Your name, email, phone and picture on the account.", "Your password, sessions, sign-in codes and notification identifiers.", "Your notification inbox.", "For drivers: document photos, the last four digits of your ID, location history, last position and vehicle plate.", "For shop owners: the shop’s email and phone. API keys and webhooks are revoked and the shop is deactivated."]),
    ] },
    { id: "kept", title: { ar: "ما الذي يبقى، ولماذا؟", en: "What stays, and why?" }, body: [
      list(["الطلبات والقيود المالية والفواتير والتحويلات: تتطلبها المحاسبة والضرائب، وتخص أطرافًا آخرين.", "إثبات تسليم الطرود: لحماية التاجر والمستلم عند الخلاف.", "محادثات الدعم وسجل التدقيق: لمعرفة ما حدث لو ظهر خلاف لاحقًا."], ["Orders, ledger entries, invoices and payouts: accounting and tax require them, and they involve other people.", "Proof of delivery: it protects the merchant and the recipient in a dispute.", "Support conversations and the audit log: to establish what happened if a dispute comes up later."]),
      p("ترتبط هذه السجلات بعد الحذف بحساب اسمه «حساب محذوف». وتبقى للمدة التي يفرضها القانون [تُحدَّد لكل بلد في المراجعة القانونية]. قد تحتوي سجلات الطلبات القديمة على عنوان استلام المتجر كما كُتب وقتها.", "After deletion these records point to an account called “Deleted account”. They’re kept for the period the law requires [to be set for each country at legal review]. Older orders may still contain the shop’s pickup address as it was written then."),
    ] },
    { id: "partial", title: { ar: "أريد حذف جزء فقط", en: "Only want part of it deleted?" }, body: [
      p("تستطيع أن تطلب حذف بيانات محددة وإبقاء الحساب، مثل صورة قديمة أو عنوان استلام. اكتب إلينا وحدّد ما تريد. ولو كنت مستلمًا بلا حساب، فأرسل رقم الشحنة ورقم هاتفك.", "You can ask us to delete specific data and keep the account, such as an old photo or a pickup address. Write to us and say what. If you’re a recipient without an account, send the tracking code and your phone number."),
      note("إزالة التطبيق من هاتفك لا تحذف الحساب.", "Removing the app from your phone doesn’t delete your account."),
    ] },
    { id: "staff", title: { ar: "حسابات الموظفين", en: "Staff accounts" }, body: [
      p("موظف المتجر يستطيع حذف حسابه بنفسه، ويستطيع المالك إزالته من صفحة الفريق. أما حسابات فريق دفّة فيزيلها المدير.", "A shop’s staff member can delete their own account, and the owner can remove them on the Team page. Daffa staff accounts are removed by an administrator."),
    ] },
  ],
};
