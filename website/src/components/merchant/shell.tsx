"use client";
import type { ReactNode } from "react";
import { type Overview, useApi, type TicketRow } from "@/lib/api";
import { Shell, useMe, type NavGroup } from "../portal";

export function MerchantShell({ children }: { children: ReactNode }) {
  const me = useMe(), o = useApi<Overview>("/merchant/overview").data, tickets = useApi<TicketRow[]>("/tickets").data, owner = me.role === "merchant_owner";
  const nav: NavGroup[] = [
    { items: [
      { href: "/merchant", label: { ar: "اليوم", en: "Today" }, icon: "home", tab: true }, { href: "/merchant/orders", label: { ar: "الشحنات", en: "Orders" }, icon: "parcel", tab: true },
      { href: "/merchant/returns", label: { ar: "المرتجعات", en: "Returns" }, icon: "returns", badge: o?.byStatus.delivery_failed }, { href: "/merchant/addresses", label: { ar: "عناوين الاستلام", en: "Pickup addresses" }, icon: "pin" },
    ] },
    { title: { ar: "الحساب المالي", en: "Money" }, items: [{ href: "/merchant/wallet", label: { ar: "المحفظة", en: "Wallet" }, icon: "wallet", tab: true }, { href: "/merchant/invoices", label: { ar: "الفواتير", en: "Invoices" }, icon: "doc" }, { href: "/merchant/analytics", label: { ar: "الأداء", en: "Analytics" }, icon: "chart" }] },
    { title: { ar: "المتجر", en: "Store" }, items: [{ href: "/merchant/team", label: { ar: "الفريق", en: "Team" }, icon: "users" }, ...(owner ? [{ href: "/merchant/developers", label: { ar: "المطوّرون", en: "Developers" }, icon: "hook" as const }] : []), { href: "/merchant/support", label: { ar: "الدعم", en: "Support" }, icon: "chat", badge: tickets?.filter((t) => t.status === "waiting").length }, { href: "/merchant/settings", label: { ar: "الإعدادات", en: "Settings" }, icon: "settings" }] },
  ];
  return <Shell line="merchant" root="/merchant" copyName={{ ar: "نسخة التاجر", en: "Merchant copy" }} name={me.merchant!.name} nav={nav} primary={{ href: "/merchant/orders/new", label: { ar: "شحنة جديدة", en: "New order" }, key: "N" }} orderHref={(id) => `/merchant/orders/${id}`}>{children}</Shell>;
}
