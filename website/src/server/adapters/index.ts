import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { brand, isSet } from "@/config/brand";
import { minorToDecimal, CURRENCIES, type Currency } from "@/contract";
import { roadM, type LngLat } from "@/engines/geo";
import { AppError, hmac, isProd, safeEqual, uid } from "../util";

const env = (k: string) => process.env[k] || undefined;
const need = (k: string) => { const v = env(k); if (!v) throw new Error(`${k} is not set`); return v; };
async function call(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}: ${text.slice(0, 300)}`);
  try { return JSON.parse(text) as Record<string, unknown>; } catch { return {}; }
}
/** Local drivers print to the console. They refuse to run in production so nobody ships a log-only OTP. */
function local(name: string, line: string) {
  if (isProd()) throw new Error(`The local ${name} driver cannot run in production. Configure a provider (see HANDOVER.md).`);
  if (process.env.NODE_ENV !== "test") console.info(`[local ${name}] ${line}`);
}

/* ---------- messaging ---------- */
export const sms = {
  driver: () => (env("TWILIO_ACCOUNT_SID") ? "twilio" : "local"),
  async send(to: string, body: string) {
    if (sms.driver() === "local") { (globalThis as { __lastSms?: Record<string, string> }).__lastSms = { ...(globalThis as { __lastSms?: Record<string, string> }).__lastSms, [to]: body }; return local("sms", `${to}: ${body}`); }
    const sid = need("TWILIO_ACCOUNT_SID");
    await call(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: "POST", headers: { authorization: `Basic ${Buffer.from(`${sid}:${need("TWILIO_AUTH_TOKEN")}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ To: to, From: need("TWILIO_FROM"), Body: body }) });
  },
};
export const whatsapp = {
  driver: () => (env("WHATSAPP_TOKEN") ? "meta-cloud" : "local"),
  async sendTemplate(to: string, template: string, lang: "ar" | "en", params: string[]) {
    if (whatsapp.driver() === "local") return local("whatsapp", `${to}: ${template} [${params.join(" | ")}]`);
    await call(`https://graph.facebook.com/${env("WHATSAPP_API_VERSION") ?? "v23.0"}/${need("WHATSAPP_PHONE_NUMBER_ID")}/messages`, { method: "POST", headers: { authorization: `Bearer ${need("WHATSAPP_TOKEN")}`, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace("+", ""), type: "template", template: { name: template, language: { code: lang }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] } }) });
  },
};
export const email = {
  driver: () => (env("RESEND_API_KEY") ? "resend" : "local"),
  async send(m: { to: string; subject: string; html: string }) {
    if (email.driver() === "local") return local("email", `${m.to}: ${m.subject} ${/href="([^"]+)"/.exec(m.html)?.[1] ?? ""}`);
    await call("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${need("RESEND_API_KEY")}`, "content-type": "application/json" }, body: JSON.stringify({ from: env("EMAIL_FROM") ?? `${brand.name.en} <no-reply@${brand.domain}>`, to: [m.to], subject: m.subject, html: m.html, reply_to: isSet(brand.contact.email) ? brand.contact.email : undefined }) });
  },
};
export const push = {
  driver: () => (env("EXPO_PUSH_ENABLED") === "true" ? "expo" : "local"),
  async send(tokens: string[], m: { title: string; body: string; data?: Record<string, string> }) {
    if (!tokens.length) return;
    if (push.driver() === "local") return local("push", `${tokens.length} device(s): ${m.title}`);
    await call("https://exp.host/--/api/v2/push/send", { method: "POST", headers: { "content-type": "application/json", ...(env("EXPO_ACCESS_TOKEN") ? { authorization: `Bearer ${env("EXPO_ACCESS_TOKEN")}` } : {}) }, body: JSON.stringify(tokens.map((to) => ({ to, sound: "default", ...m }))) });
  },
};

/* ---------- private file storage ---------- */
const localRoot = () => path.join(process.cwd(), ".data", "uploads");
const localPath = (key: string) => { const p = path.resolve(localRoot(), key); if (!p.startsWith(path.resolve(localRoot()) + path.sep)) throw new AppError(400, "bad_key", "Bad file key"); return p; };
const s3 = () => new AwsClient({ accessKeyId: need("S3_ACCESS_KEY_ID"), secretAccessKey: need("S3_SECRET_ACCESS_KEY"), region: env("S3_REGION") ?? "auto", service: "s3" });
const s3Url = (key: string) => `${need("S3_ENDPOINT").replace(/\/$/, "")}/${need("S3_BUCKET")}/${key}`;
export const storage = {
  driver: () => (env("S3_ENDPOINT") ? "s3" : "local"),
  async put(key: string, body: Uint8Array, type: string) {
    if (storage.driver() === "s3") { const r = await s3().fetch(s3Url(key), { method: "PUT", body: body as BodyInit, headers: { "content-type": type } }); if (!r.ok) throw new Error(`S3 answered ${r.status}`); return; }
    const p = localPath(key); await mkdir(path.dirname(p), { recursive: true }); await writeFile(p, body);
  },
  async get(key: string): Promise<Uint8Array | null> {
    if (storage.driver() === "s3") { const r = await s3().fetch(s3Url(key)); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; }
    return readFile(localPath(key)).catch(() => null);
  },
  async remove(key: string) {
    if (storage.driver() === "s3") { await s3().fetch(s3Url(key), { method: "DELETE" }); return; }
    await unlink(localPath(key)).catch(() => undefined);
  },
};
/** Trust the bytes, not the file name or the header the client sent. */
export function sniffType(b: Uint8Array): { mime: string; ext: string } | null {
  const h = Buffer.from(b.subarray(0, 12));
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (h.subarray(0, 4).toString() === "RIFF" && h.subarray(8, 12).toString() === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (h.subarray(0, 5).toString() === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  return null;
}

/* ---------- distance ---------- */
export const routing = {
  driver: () => (env("OSRM_URL") ? "osrm" : "local"),
  async distanceM(a: LngLat, b: LngLat): Promise<number> {
    const fallback = Math.max(100, roadM(a, b));
    if (routing.driver() === "local") return fallback;
    try {
      const j = await call(`${need("OSRM_URL")}/route/v1/driving/${a.join(",")};${b.join(",")}?overview=false`, {});
      const d = (j.routes as { distance: number }[] | undefined)?.[0]?.distance;
      return d ? Math.max(100, Math.round(d)) : fallback;
    } catch { return fallback; } // a routing outage must never stop an order
  },
};

/* ---------- payments ---------- */
export type PaymentIntent = { id: string; amountMinor: number; currency: Currency; customer: { name: string; email: string; phone: string }; returnUrl: string; webhookUrl: string };
export type PaymentResult = { paymentId: string; providerRef: string; paid: boolean; amountMinor: number; currency: string };
type PaymentDriver = { start(p: PaymentIntent): Promise<{ redirectUrl: string; providerRef: string }>; verify(body: Record<string, unknown>, req: { headers: Headers; url: URL }): PaymentResult };
const at = (o: unknown, p: string): unknown => p.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o);

const paymob: PaymentDriver = {
  async start(p) {
    const j = await call(`${env("PAYMOB_BASE_URL") ?? "https://accept.paymob.com"}/v1/intention/`, { method: "POST", headers: { authorization: `Token ${need("PAYMOB_SECRET_KEY")}`, "content-type": "application/json" }, body: JSON.stringify({ amount: p.amountMinor, currency: p.currency, payment_methods: need("PAYMOB_INTEGRATION_IDS").split(",").map(Number), items: [], special_reference: p.id, notification_url: p.webhookUrl, redirection_url: p.returnUrl, billing_data: { first_name: p.customer.name.split(" ")[0] ?? "-", last_name: p.customer.name.split(" ").slice(1).join(" ") || "-", email: p.customer.email, phone_number: p.customer.phone } }) });
    return { providerRef: String(j.id), redirectUrl: `https://accept.paymob.com/unifiedcheckout/?publicKey=${encodeURIComponent(need("PAYMOB_PUBLIC_KEY"))}&clientSecret=${encodeURIComponent(String(j.client_secret))}` };
  },
  verify(body, req) {
    const o = body.obj;
    const order = ["amount_cents", "created_at", "currency", "error_occured", "has_parent_transaction", "id", "integration_id", "is_3d_secure", "is_auth", "is_capture", "is_refunded", "is_standalone_payment", "is_voided", "order.id", "owner", "pending", "source_data.pan", "source_data.sub_type", "source_data.type", "success"];
    const expected = hmac(need("PAYMOB_HMAC_SECRET"), order.map((k) => String(at(o, k) ?? "")).join(""), "sha512");
    if (!safeEqual(expected, req.url.searchParams.get("hmac") ?? "")) throw new AppError(401, "bad_signature", "Signature mismatch");
    return { paymentId: String(at(o, "order.merchant_order_id") ?? ""), providerRef: String(at(o, "id")), paid: at(o, "success") === true && at(o, "pending") !== true, amountMinor: Number(at(o, "amount_cents")), currency: String(at(o, "currency")) };
  },
};
const tap: PaymentDriver = {
  async start(p) {
    const j = await call("https://api.tap.company/v2/charges/", { method: "POST", headers: { authorization: `Bearer ${need("TAP_SECRET_KEY")}`, "content-type": "application/json" }, body: JSON.stringify({ amount: Number(minorToDecimal(p.amountMinor, p.currency)), currency: p.currency, reference: { order: p.id }, customer: { first_name: p.customer.name, email: p.customer.email }, source: { id: "src_all" }, post: { url: p.webhookUrl }, redirect: { url: p.returnUrl } }) });
    return { providerRef: String(j.id), redirectUrl: String(at(j, "transaction.url")) };
  },
  verify(b, req) {
    const cur = String(b.currency) as Currency, d = CURRENCIES[cur]?.decimals ?? 2;
    const s = `x_id${b.id}x_amount${Number(b.amount).toFixed(d)}x_currency${cur}x_gateway_reference${at(b, "reference.gateway") ?? ""}x_payment_reference${at(b, "reference.payment") ?? ""}x_status${b.status}x_created${at(b, "transaction.created") ?? ""}`;
    if (!safeEqual(hmac(need("TAP_SECRET_KEY"), s), req.headers.get("hashstring") ?? "")) throw new AppError(401, "bad_signature", "Signature mismatch");
    return { paymentId: String(at(b, "reference.order") ?? ""), providerRef: String(b.id), paid: b.status === "CAPTURED", amountMinor: Math.round(Number(b.amount) * 10 ** d), currency: cur };
  },
};
/** A signed local sandbox: same redirect and webhook shape as a real provider, no money. */
const localSecret = "local-payment-sandbox";
export const signLocalPayment = (id: string, amount: number, currency: string) => hmac(localSecret, `${id}:${amount}:${currency}`);
const localPay: PaymentDriver = {
  async start(p) { local("payment", `sandbox checkout for ${p.id}`); return { providerRef: uid("sandbox"), redirectUrl: `${p.returnUrl}${p.returnUrl.includes("?") ? "&" : "?"}sandbox=${p.id}` }; },
  verify(b) {
    local("payment", `sandbox webhook for ${String(b.id)}`);
    if (!safeEqual(signLocalPayment(String(b.id), Number(b.amountMinor), String(b.currency)), String(b.signature))) throw new AppError(401, "bad_signature", "Signature mismatch");
    return { paymentId: String(b.id), providerRef: String(b.id), paid: true, amountMinor: Number(b.amountMinor), currency: String(b.currency) };
  },
};
export type PaymentProvider = "paymob" | "tap" | "local";
export const payment = {
  providerFor: (country: string): PaymentProvider => (country === "EG" ? (env("PAYMOB_SECRET_KEY") ? "paymob" : "local") : env("TAP_SECRET_KEY") ? "tap" : "local"),
  drivers: { paymob, tap, local: localPay } satisfies Record<PaymentProvider, PaymentDriver>,
};
export const adapterStatus = () => ({ sms: sms.driver(), whatsapp: whatsapp.driver(), email: email.driver(), push: push.driver(), storage: storage.driver(), routing: routing.driver(), paymentEgypt: payment.providerFor("EG"), paymentGulf: payment.providerFor("SA"), database: env("DATABASE_URL") ? "postgres" : "pglite" });
