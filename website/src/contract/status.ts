export const ORDER_STATUSES = [
  "draft", "confirmed", "offering", "assigned", "picked_up", "in_transit", "out_for_delivery", "delivered",
  "delivery_failed", "rescheduled", "returning", "returned", "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The single source of truth for what may follow what. The server enforces it; the UIs read it. */
export const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["offering", "assigned", "cancelled"],
  offering: ["assigned", "confirmed", "cancelled"],
  assigned: ["picked_up", "confirmed", "cancelled"],
  picked_up: ["in_transit"],
  in_transit: ["out_for_delivery"],
  out_for_delivery: ["delivered", "delivery_failed"],
  delivery_failed: ["rescheduled", "returning"],
  rescheduled: ["out_for_delivery"],
  returning: ["returned"],
  delivered: [], returned: [], cancelled: [],
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);

export class IllegalTransitionError extends Error {
  readonly code = "illegal_transition";
  constructor(readonly from: OrderStatus, readonly to: OrderStatus) {
    super(`An order cannot go from "${from}" to "${to}". Allowed next: ${TRANSITIONS[from].join(", ") || "none, this is final"}.`);
  }
}
export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to);
}

/** Moves a driver may make on their own order. Everything else belongs to ops or the system. */
export const DRIVER_MOVES: readonly OrderStatus[] = ["picked_up", "in_transit", "out_for_delivery", "delivered", "delivery_failed", "returned"];
export const ACTIVE_DELIVERY: readonly OrderStatus[] = ["picked_up", "in_transit", "out_for_delivery"];
export const OPEN_STATUSES: readonly OrderStatus[] = ["confirmed", "offering", "assigned", "picked_up", "in_transit", "out_for_delivery", "delivery_failed", "rescheduled", "returning"];
export const FINAL_STATUSES: readonly OrderStatus[] = ["delivered", "returned", "cancelled"];

export const STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" },
  confirmed: { ar: "مؤكَّد", en: "Confirmed" },
  offering: { ar: "نبحث عن سائق", en: "Finding a driver" },
  assigned: { ar: "أُسند لسائق", en: "Assigned" },
  picked_up: { ar: "استلمه السائق", en: "Picked up" },
  in_transit: { ar: "في الطريق", en: "In transit" },
  out_for_delivery: { ar: "خرج للتسليم", en: "Out for delivery" },
  delivered: { ar: "تم التسليم", en: "Delivered" },
  delivery_failed: { ar: "تعذّر التسليم", en: "Delivery failed" },
  rescheduled: { ar: "أُعيدت جدولته", en: "Rescheduled" },
  returning: { ar: "عائد للتاجر", en: "Returning" },
  returned: { ar: "أُعيد للتاجر", en: "Returned" },
  cancelled: { ar: "ملغي", en: "Cancelled" },
};
export const FAIL_REASONS = {
  no_answer: { ar: "المستلم لا يرد", en: "Recipient not answering" },
  wrong_address: { ar: "العنوان غير صحيح", en: "Wrong address" },
  refused: { ar: "رفض الاستلام", en: "Refused the parcel" },
  not_available: { ar: "طلب موعدًا آخر", en: "Asked for another time" },
  cash_not_ready: { ar: "المبلغ غير جاهز", en: "Cash not ready" },
  damaged: { ar: "الطرد متضرر", en: "Parcel damaged" },
} as const;
export type FailReason = keyof typeof FAIL_REASONS;
