import { brand } from "@/config/brand";
export const dynamic = "force-static";
/** Same for Android. The SHA-256 fingerprint is shown in Google Play Console under App integrity; read at build time. */
export const GET = () => { const f = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((x) => x.trim()).filter(Boolean); return Response.json(f.length ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: brand.app.androidPackage, sha256_cert_fingerprints: f } }] : []); };
