"use client";
import { createAuthClient } from "better-auth/react";
import { phoneNumberClient } from "better-auth/client/plugins";
import type { L } from "./cn";
export const auth = createAuthClient({ basePath: "/api/auth", plugins: [phoneNumberClient()] });

const CODES: Record<string, L> = {
  INVALID_EMAIL_OR_PASSWORD: { ar: "البريد أو كلمة المرور غير صحيحة.", en: "That email or password isn't right." },
  USER_ALREADY_EXISTS: { ar: "لهذا البريد حساب بالفعل. سجّل الدخول بدلًا من ذلك.", en: "This email already has an account. Sign in instead." },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { ar: "لهذا البريد حساب بالفعل. سجّل الدخول بدلًا من ذلك.", en: "This email already has an account. Sign in instead." },
  PASSWORD_TOO_SHORT: { ar: "كلمة المرور 8 أحرف على الأقل.", en: "Use at least 8 characters." },
  INVALID_TOKEN: { ar: "انتهت صلاحية هذا الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا.", en: "This link has expired or was already used. Ask for a new one." },
  INVALID_OTP: { ar: "الرمز غير صحيح أو انتهت صلاحيته.", en: "That code is wrong or has expired." }, OTP_EXPIRED: { ar: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.", en: "The code has expired. Ask for a new one." }, OTP_NOT_FOUND: { ar: "اطلب رمزًا جديدًا.", en: "Ask for a new code." },
  INVALID_PHONE_NUMBER: { ar: "رقم الجوال غير صحيح.", en: "That mobile number isn't valid." },
};
export type AuthErr = { code?: string; message?: string; status?: number } | null | undefined;
export function authText(e: AuthErr, l: string): string {
  const x: L = CODES[e?.code ?? ""] ?? (e?.status === 429 ? { ar: "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.", en: "Too many tries. Wait a little and try again." } : e?.status === 403 ? { ar: "هذا الحساب موقوف. تواصل مع الدعم.", en: "This account is disabled. Contact support." } : { ar: "تعذّر إتمام الطلب. تحقّق من الاتصال وأعد المحاولة.", en: "That didn't go through. Check your connection and try again." });
  return l === "en" ? x.en : x.ar;
}
