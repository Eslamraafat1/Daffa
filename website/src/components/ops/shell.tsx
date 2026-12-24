"use client";
import type { ReactNode } from "react";
import { useApi, useInvalidate, type TicketRow } from "@/lib/api";
import { useLiveEvent } from "@/lib/live";
import { Shell, useL, type NavGroup } from "../portal";
import { ADMIN, DISPATCH, FINANCE, useCan } from "./common";
import type { Board, DriverRow, Lead } from "./types";

export function OpsShell({ children }: { children: ReactNode }) {
  const { t } = useL(), can = useCan(), inv = useInvalidate(), dispatch = can(DISPATCH), money = can(FINANCE), admin = can(ADMIN);
  const board = useApi<Board>("/ops/board", {}).data, tickets = useApi<TicketRow[]>("/tickets").data, inReview = useApi<DriverRow[]>(dispatch ? "/ops/drivers" : null, { status: "in_review" }).data, leads = useApi<Lead[]>("/ops/leads").data;
  // New applications and website messages arrive as notifications, not as events of their own.
  useLiveEvent((m) => { if (m.type === "notification") void inv("/ops/leads", ...(dispatch ? ["/ops/drivers"] : [])); });
  const sum = (k: "waiting" | "stuck") => board?.countries.reduce((a, c) => a + c[k], 0) || undefined;
  const nav: NavGroup[] = [
    { items: [{ href: "/ops", label: { ar: "غرفة التحكم", en: "Control room" }, short: { ar: "التحكم", en: "Control" }, icon: "gauge", tab: true, badge: sum("stuck") }, ...(dispatch ? [{ href: "/ops/dispatch", label: { ar: "لوحة التوزيع", en: "Dispatch board" }, icon: "route" as const, badge: sum("waiting") }] : []), { href: "/ops/orders", label: { ar: "الشحنات", en: "Orders" }, icon: "parcel", tab: true }] },
    { title: { ar: "الشبكة", en: "Network" }, items: [...(dispatch ? [{ href: "/ops/applications", label: { ar: "طلبات الانضمام", en: "Applications" }, icon: "doc" as const, badge: inReview?.length || undefined }] : []), { href: "/ops/drivers", label: { ar: "السائقون", en: "Drivers" }, icon: "van", tab: dispatch && !money }, { href: "/ops/merchants", label: { ar: "التجّار", en: "Merchants" }, icon: "store" }, ...(dispatch ? [{ href: "/ops/zones", label: { ar: "المناطق", en: "Zones" }, icon: "zone" as const }] : [])] },
    ...(money ? [{ title: { ar: "المال", en: "Money" }, items: [{ href: "/ops/cod", label: { ar: "النقد مع السائقين", en: "Driver cash" }, short: { ar: "النقد", en: "Cash" }, icon: "cash" as const, tab: admin }, { href: "/ops/payouts", label: { ar: "التحويلات", en: "Payouts" }, icon: "wallet" as const, tab: !admin }, { href: "/ops/ledger", label: { ar: "دفتر القيود", en: "Ledger" }, icon: "ledger" as const }, { href: "/ops/pricing", label: { ar: "الأسعار", en: "Pricing" }, icon: "tag" as const }, { href: "/ops/analytics", label: { ar: "الهامش", en: "Margin" }, icon: "chart" as const }] }] : []),
    { title: { ar: "الناس", en: "People" }, items: [{ href: "/ops/tickets", label: { ar: "الدعم", en: "Support" }, icon: "chat", badge: tickets?.filter((x) => x.status === "open").length || undefined }, { href: "/ops/leads", label: { ar: "رسائل الموقع", en: "Website messages" }, icon: "mail", badge: leads?.filter((x) => !x.handledAt && x.kind !== "newsletter").length || undefined }, ...(admin ? [{ href: "/ops/testimonials", label: { ar: "آراء العملاء", en: "Testimonials" }, icon: "quote" as const }] : [])] },
    ...(admin ? [{ title: { ar: "الإدارة", en: "Admin" }, items: [{ href: "/ops/users", label: { ar: "المستخدمون", en: "Users" }, icon: "users" as const }, { href: "/ops/audit", label: { ar: "سجل التغييرات", en: "Audit log" }, icon: "eye" as const }, { href: "/ops/settings", label: { ar: "الإعدادات", en: "Settings" }, icon: "settings" as const }] }] : []),
  ];
  const primary = dispatch ? { href: "/ops/dispatch", label: { ar: "التوزيع", en: "Dispatch" }, icon: "route" as const, key: "D" } : { href: "/ops/cod", label: { ar: "استلم النقد", en: "Take in cash" }, short: { ar: "النقد", en: "Cash" }, icon: "cash" as const, key: "C" };
  const keys = dispatch ? [{ k: "Space", label: { ar: "ارفع الشحنة، ثم الأسهم، ثم Enter لإسنادها", en: "Lift a parcel, then arrows, then Enter to assign" } }, { k: "1–9", label: { ar: "أسند المحددة إلى السائق بهذا الترتيب", en: "Assign the chosen parcel to that rank" } }, { k: "O", label: { ar: "اعرض المحددة على أفضل سائق", en: "Offer the chosen parcel to the best driver" } }, { k: "Esc", label: { ar: "ألغِ التحديد", en: "Clear the choice" } }] : [];
  return <Shell line="ops" root="/ops" copyName={{ ar: "نسخة دفّة", en: "Daffa copy" }} name={t({ ar: "دفّة", en: "Daffa" })} nav={nav} primary={primary} keys={keys} orderHref={(id) => `/ops/orders/${id}`}>
    {board?.simulation && <p role="status" className="mb-4 flex flex-wrap items-center gap-x-3 border-y-2 border-dashed border-warn px-4 py-1.5 text-[.95rem]"><b className="text-warn">{t({ ar: "محاكاة", en: "Simulation" })}</b>{t({ ar: "حركة السائقين والشحنات الآن مولَّدة للتجربة، ولا تمثّل عملًا حقيقيًا.", en: "Drivers and parcels are being moved by a test script. None of this is real work." })}</p>}
    {children}
  </Shell>;
}
