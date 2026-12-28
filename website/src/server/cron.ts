import "server-only";
import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JSONWebKeySet } from "jose";
import { brand } from "@/config/brand";
import { AppError, safeEqual } from "./util";

const ISSUER = "https://token.actions.githubusercontent.com";
let github: ReturnType<typeof createRemoteJWKSet> | ReturnType<typeof createLocalJWKSet> | undefined;
export const useKeysForTest = (keys: JSONWebKeySet) => { github = createLocalJWKSet(keys); };
/** Who may wake the heartbeat: a caller with CRON_SECRET (Vercel does this), or a scheduled run on the main branch of the GitHub repository named in CRON_GITHUB_REPO.
    GitHub signs a short-lived token for each run, so no secret is stored there. */
export async function allowCron(req: Request) {
  const given = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "")?.[1], secret = process.env.CRON_SECRET, repo = process.env.CRON_GITHUB_REPO;
  if (given && secret && safeEqual(given, secret)) return;
  if (given && repo && given.split(".").length === 3) {
    try {
      const { payload: p } = await jwtVerify(given, (github ??= createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`))), { issuer: ISSUER, audience: brand.url, algorithms: ["RS256"] });
      if (p.repository === repo && p.ref === "refs/heads/main" && (p.event_name === "schedule" || p.event_name === "workflow_dispatch")) return;
    } catch { /* not a valid GitHub token */ }
  }
  throw new AppError(401, "unauthenticated", "Bad cron secret");
}
