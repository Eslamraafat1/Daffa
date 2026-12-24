import { NATIONAL_ADDRESS_ERROR } from "@/contract";
import { ApiFail, NetworkFail } from "./fail";
import { say } from "./i18n";

const TEXT: Record<string, [ar: string, en: string]> = {
  unauthenticated: ["انتهت جلستك. سجّل الدخول من جديد.", "Your session ended. Sign in again."],
  forbidden: ["حسابك لا يملك صلاحية هذا الإجراء.", "Your account can't do this."],
  rate_limited: ["محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.", "Too many tries. Wait a minute, then try again."],
  not_approved: ["لم يُعتمد طلب انضمامك بعد.", "Your application isn't approved yet."],
  off_shift: ["انتهت ورديتك.", "Your shift has ended."],
  offer_closed: ["أُغلق هذا العرض.", "This offer is closed."],
  offer_expired: ["انتهى وقت العرض.", "The offer ran out of time."],
  order_taken: ["أخذ سائق آخر هذا الطلب.", "Another driver took this order."],
  illegal_transition: ["تغيّرت حالة الشحنة ولا تقبل هذه الخطوة الآن.", "The parcel's status changed and no longer allows this step."],
  pin_locked: ["رموز خاطئة كثيرة. استخدم صورة أو توقيعًا.", "Too many wrong codes. Use a photo or a signature."],
  open_orders: ["لديك طلبات مفتوحة. أنهِها أو ألغِها أولًا.", "You have open orders. Finish or cancel them first."],
  cash_held: ["معك نقد لم تسلّمه بعد. سلّمه أولًا.", "You're still holding cash. Hand it over first."],
  already_applied: ["سبق أن قدّمت طلبًا بهذا الحساب.", "This account already applied."],
  already_merchant: ["هذا الحساب مسجَّل كتاجر.", "This account is a merchant account."],
  already_driver: ["هذا الحساب مسجَّل كسائق.", "This account is a driver account."],
  already_approved: ["هذا المستند معتمد بالفعل.", "This document is already approved."],
  ops_account: ["حسابات الإدارة تُدار من لوحة التحكم.", "Staff accounts are managed from the dashboard."],
  too_large: ["الملف أكبر من 8 ميجابايت.", "The file is larger than 8 MB."],
  bad_type: ["اختر صورة JPEG أو PNG أو WebP.", "Choose a JPEG, PNG or WebP image."],
  not_found: ["لم نجد ما تبحث عنه.", "We couldn't find that."],
  duplicate: ["هذا مسجَّل من قبل.", "This already exists."],
  INVALID_EMAIL_OR_PASSWORD: ["البريد أو كلمة المرور غير صحيحة.", "The email or password is wrong."],
  USER_ALREADY_EXISTS: ["هذا البريد له حساب. سجّل الدخول به.", "This email already has an account. Sign in instead."],
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: ["هذا البريد له حساب. سجّل الدخول به.", "This email already has an account. Sign in instead."],
  PASSWORD_TOO_SHORT: ["كلمة المرور 8 أحرف على الأقل.", "Use at least 8 characters for the password."],
  INVALID_EMAIL: ["اكتب بريدًا صحيحًا.", "Enter a valid email address."],
  INVALID_OTP: ["الرمز غير صحيح.", "That code isn't right."],
  OTP_EXPIRED: ["انتهت صلاحية الرمز. اطلب رمزًا جديدًا.", "The code expired. Ask for a new one."],
  OTP_NOT_FOUND: ["الرمز غير صحيح أو انتهى. اطلب رمزًا جديدًا.", "The code is wrong or expired. Ask for a new one."],
  TOO_MANY_ATTEMPTS: ["محاولات كثيرة. اطلب رمزًا جديدًا.", "Too many tries. Ask for a new code."],
  TOO_MANY_REQUESTS: ["طلبت رموزًا كثيرة. حاول بعد 15 دقيقة.", "Too many codes requested. Try again in 15 minutes."],
};
const FIELD: Record<string, [ar: string, en: string]> = {
  proof: ["رمز التسليم غير صحيح.", "That delivery code isn't right."],
  cashCollectedMinor: ["أكّد المبلغ المحصَّل كاملًا.", "Confirm the exact cash collected."],
  recipientPhone: ["رقم المستلم غير صحيح.", "The recipient's phone number isn't valid."],
  phone: ["رقم الهاتف غير صحيح.", "The phone number isn't valid."],
  codMinor: ["المبلغ أعلى من الحد المسموح في بلدك.", "The cash amount is above your country's limit."],
  cityId: ["اختر مدينة نغطيها.", "Choose a city we cover."],
  nationalAddress: [NATIONAL_ADDRESS_ERROR.ar, NATIONAL_ADDRESS_ERROR.en],
  iban: ["رقم الآيبان غير صحيح. انسخه من تطبيق البنك.", "This IBAN isn't right. Copy it from your bank's app."],
  service: ["هذه الخدمة غير متاحة بهذه المركبة هنا.", "This service isn't available with this vehicle here."],
  orderCode: ["لم نجد شحنة لك بهذا الرمز.", "We couldn't find a parcel of yours with this code."],
};
export function errorText(e: unknown): string {
  if (e instanceof NetworkFail) return say("لا يوجد اتصال. تحقق من الإنترنت وأعد المحاولة.", "No connection. Check your internet and try again.");
  if (e instanceof ApiFail) {
    const f = Object.keys(e.fields).map((k) => FIELD[k]).find(Boolean), c = f ?? TEXT[e.code] ?? (e.status === 429 ? TEXT.rate_limited : undefined);
    if (c) return say(...c);
    if (e.status === 422) return say("راجع الحقول ثم أعد المحاولة.", "Check the fields, then try again.");
  }
  return say("حدث خطأ لدينا. أعد المحاولة بعد قليل.", "Something went wrong on our side. Try again shortly.");
}
/** Better Auth reports problems as values, not exceptions. */
export function authError(e: { status?: number; code?: string; message?: string } | null | undefined): string {
  if (!e?.status) return errorText(new NetworkFail());
  return errorText(new ApiFail(e.status, e.code && TEXT[e.code] ? e.code : e.status === 429 ? "TOO_MANY_REQUESTS" : (e.code ?? "http"), e.message ?? ""));
}
