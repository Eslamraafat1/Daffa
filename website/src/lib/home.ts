import type { Me, Role } from "@/contract";
const OPS: Role[] = ["dispatcher", "finance", "admin"];
type Who = Pick<Me, "role" | "merchant" | "driver">;
/** Where a person's work lives. */
export function homeFor(me: Who): "/merchant" | "/ops" | "/welcome" | "/welcome/driver" {
  if (OPS.includes(me.role)) return "/ops";
  if (me.role === "driver") return "/welcome/driver";
  return me.merchant ? "/merchant" : "/welcome";
}
/** Honour ?next= only when it is one of our own private pages and this person may open it. */
export function landing(me: Who, next: string | null): string {
  const home = homeFor(me), p = next?.replace(/^\/(ar|en)(?=\/)/, "");
  return p && /^\/(merchant|ops)(\/[\w./-]*)?$/.test(p) && !p.includes("..") && (p === home || p.startsWith(`${home}/`)) ? p : home;
}
