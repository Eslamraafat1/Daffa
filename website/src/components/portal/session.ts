import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Me } from "@/contract";
import { homeFor } from "@/lib/home";
import { actorFrom } from "@/server/api";
import { me } from "@/server/api/public";
import type { Actor } from "@/server/services/core";

/** The real session, read once per request. */
export const currentActor = cache(async (): Promise<Actor | null> => actorFrom(await headers()));
export async function currentMe(): Promise<{ actor: Actor; me: Me } | null> { const actor = await currentActor(); return actor?.userId ? { actor, me: await me(actor) } : null; }
/** For a private area: signed-out people go to sign-in, people from another role go to their own place. */
export async function requireArea(locale: string, area: "/merchant" | "/ops"): Promise<{ actor: Actor; me: Me }> {
  const s = await currentMe(); if (!s) redirect(`/${locale}/sign-in?next=/${locale}${area}`);
  const home = homeFor(s.me); if (home !== area) redirect(`/${locale}${home}`);
  return s;
}
