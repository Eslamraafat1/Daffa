import { z } from "zod";
import { ORDER_STATUSES, FAIL_REASONS, type FailReason, type OrderStatus } from "./status";
import { CURRENCY_CODES, normalizeIban, type Currency } from "./money";

export const ROLES = ["merchant_owner", "merchant_staff", "driver", "dispatcher", "finance", "admin"] as const;
export type Role = (typeof ROLES)[number];
export const SERVICES = ["same_day", "next_day", "scheduled", "intercity", "return"] as const;
export type Service = (typeof SERVICES)[number];
export const VEHICLES = ["bike", "car", "van"] as const;
export type VehicleType = (typeof VEHICLES)[number];
export const COUNTRY = z.enum(["EG", "SA", "AE", "OM", "BH", "KW", "QA"]);
export const DOC_TYPES = ["national_id", "driving_licence", "vehicle_registration", "portrait"] as const;

const text = (max: number, min = 1) => z.string().trim().min(min).max(max);
const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
const minor = z.number().int().min(0).max(1_000_000_000);
export const id = text(64);

export const pageQuery = z.object({ cursor: z.string().max(200).optional(), limit: z.coerce.number().int().min(1).max(100).default(25) });

export const quoteInput = z.object({
  country: COUNTRY,
  service: z.enum(SERVICES).default("same_day"),
  vehicle: z.enum(VEHICLES).default("car"),
  distanceM: z.coerce.number().int().min(100).max(2_000_000),
  weightG: z.coerce.number().int().min(1).max(1_500_000),
  codMinor: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  zoneTier: z.coerce.number().int().min(1).max(4).default(1),
});
export type QuoteInput = z.input<typeof quoteInput>;

export const orderInput = z.object({
  pickupAddressId: id,
  service: z.enum(SERVICES).default("same_day"),
  vehicle: z.enum(VEHICLES).default("car"),
  recipientName: text(80, 2),
  recipientPhone: text(24, 6),
  cityId: id,
  addressLine: text(240, 4),
  landmark: z.string().trim().max(160).optional(),
  /** Short national address, like RHMA3184. Required to confirm an order in Saudi Arabia, ignored elsewhere. */
  nationalAddress: z.string().trim().max(24).optional(),
  lat: lat.optional(), lng: lng.optional(),
  contents: text(120, 2),
  weightG: z.number().int().min(1).max(1_500_000),
  codMinor: minor.default(0),
  reference: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(400).optional(),
  scheduledFor: z.iso.datetime({ offset: true }).optional(),
  confirm: z.boolean().default(true),
});
export type OrderInput = z.input<typeof orderInput>;

export const orderQuery = pageQuery.extend({
  status: z.enum([...ORDER_STATUSES, "open"] as [OrderStatus | "open", ...(OrderStatus | "open")[]]).optional(),
  q: z.string().trim().max(80).optional(),
  country: COUNTRY.optional(),
  service: z.enum(SERVICES).optional(),
  driverId: z.string().max(64).optional(),
  merchantId: z.string().max(64).optional(),
  from: z.iso.date().optional(), to: z.iso.date().optional(),
});

export const addressInput = z.object({
  label: text(60, 2), contactName: text(80, 2), phone: text(24, 6), cityId: id,
  line: text(240, 4), lat: lat.optional(), lng: lng.optional(), isDefault: z.boolean().default(false),
});
export const bulkInput = z.object({ pickupAddressId: id, csv: z.string().min(1).max(2_000_000), dryRun: z.boolean().default(false) });
export const BULK_COLUMNS = ["recipient_name", "recipient_phone", "city", "address", "contents", "weight_kg", "cod", "service", "reference", "notes", "national_address"] as const;

export const merchantSignup = z.object({ storeName: text(80, 2), country: COUNTRY, phone: text(24, 6) });
export const driverApplication = z.object({
  country: COUNTRY, cityId: id, phone: text(24, 6), vehicle: z.enum(VEHICLES), plate: text(20, 2),
  capacityKg: z.number().int().min(1).max(3000), nationalId: text(30, 5), agreed: z.literal(true),
});
export const payoutMethodInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("bank"), holderName: text(80, 2), bankName: text(60, 2), iban: z.string().trim().max(50).refine((v) => !!normalizeIban(v)) }),
  z.object({ kind: z.literal("wallet"), holderName: text(80, 2), bankName: z.string().trim().max(60).optional(), phone: text(24, 6) }),
]);
/** Where payouts go. Account numbers arrive masked unless the viewer is its owner, finance or an admin. */
export type PayoutMethod = { kind: "bank"; holderName: string; bankName: string; iban: string } | { kind: "wallet"; holderName: string; bankName: string | null; phone: string };
export type PayoutMethodDTO = { method: PayoutMethod | null; masked: boolean; canEdit: boolean };
export const documentInput = z.object({ type: z.enum(DOC_TYPES), fileKey: text(200) });
export const shiftInput = z.object({ online: z.boolean(), lat: lat.optional(), lng: lng.optional() });
export const locationInput = z.object({
  points: z.array(z.object({ lat, lng, heading: z.number().min(0).max(360).nullish(), speed: z.number().min(-1).max(100).nullish(), at: z.iso.datetime({ offset: true }) })).min(1).max(100),
});
export const offerAnswer = z.object({ accept: z.boolean() });
export const scanInput = z.object({ code: text(40, 4) });

export const proofInput = z.discriminatedUnion("type", [
  z.object({ type: z.literal("code"), code: z.string().regex(/^\d{4}$/) }),
  z.object({ type: z.literal("photo"), fileKey: text(200) }),
  z.object({ type: z.literal("signature"), svgPath: text(60_000) }),
]);
export const moveInput = z.object({
  to: z.enum(ORDER_STATUSES),
  reason: z.enum(Object.keys(FAIL_REASONS) as [FailReason, ...FailReason[]]).optional(),
  note: z.string().trim().max(400).optional(),
  proof: proofInput.optional(),
  recipientName: z.string().trim().max(80).optional(),
  /** Only when confirming a Saudi draft that was saved without one. */
  nationalAddress: z.string().trim().max(24).optional(),
  cashCollectedMinor: minor.optional(),
  lat: lat.optional(), lng: lng.optional(),
  at: z.iso.datetime({ offset: true }).optional(),
});
export type MoveInput = z.input<typeof moveInput>;

export const contactInput = z.object({
  name: text(80, 2), email: z.email().max(160), phone: z.string().trim().max(24).optional(),
  topic: z.enum(["merchant", "driver", "partnership", "support", "press", "other"]), message: text(3000, 10),
  locale: z.enum(["ar", "en"]).default("ar"), website: z.string().max(0).optional(),
});
export const newsletterInput = z.object({ email: z.email().max(160), locale: z.enum(["ar", "en"]).default("ar"), website: z.string().max(0).optional() });
export const ticketInput = z.object({ subject: text(120, 3), body: text(3000, 5), orderCode: z.string().trim().max(24).optional() });
export const messageInput = z.object({ body: text(3000) });
export const webhookInput = z.object({ url: z.url().max(400).refine((u) => /^https?:\/\//.test(u)), events: z.array(z.enum(["order.created", "order.updated", "order.delivered", "order.returned", "payout.paid"])).min(1) });
export const apiKeyInput = z.object({ name: text(60, 2) });
export const inviteInput = z.object({ email: z.email().max(160), name: text(80, 2) });
export const OPS_ROLES = ["dispatcher", "finance", "admin"] as const;
export const opsInviteInput = z.object({ email: z.email().max(160), name: text(80, 2), role: z.enum(OPS_ROLES) });
export const LEDGER_TX_KINDS = ["delivery", "return", "deposit", "payout", "topup", "reversal"] as const;
export const ledgerQuery = pageQuery.extend({ kind: z.enum(LEDGER_TX_KINDS).optional(), currency: z.enum(CURRENCY_CODES).optional(), q: z.string().trim().max(80).optional() });
export const auditQuery = pageQuery.extend({ entity: z.string().max(40).optional(), actorId: z.string().max(64).optional(), entityId: z.string().max(64).optional() });
export const driverLimitsInput = z.object({ maxOrders: z.number().int().min(1).max(60).optional(), cashLimitMinor: minor.optional() }).refine((v) => v.maxOrders !== undefined || v.cashLimitMinor !== undefined);
export const pushTokenInput = z.object({ token: text(200, 10), platform: z.enum(["ios", "android"]) });
export const testimonialInput = z.object({ authorName: text(80, 2), authorRole: text(100, 2), quoteAr: text(500, 10), quoteEn: text(500, 10), published: z.boolean().default(false), consent: z.literal(true) });
export const pricingRuleInput = z.object({
  baseMinor: minor, includedKm: z.number().int().min(0).max(500), perKmMinor: minor, includedKg: z.number().int().min(0).max(500), perKgMinor: minor,
  tierStepBps: z.number().int().min(0).max(10_000), codFeeBps: z.number().int().min(0).max(2_000), codFeeMinMinor: minor,
  driverBaseMinor: minor, driverPerKmMinor: minor, driverPerKgMinor: minor, driverCodMinor: minor,
});
export type PricingRuleInput = z.infer<typeof pricingRuleInput>;
export const zoneInput = z.object({ cityId: id, nameAr: text(80), nameEn: text(80), tier: z.number().int().min(1).max(4), polygon: z.array(z.tuple([lng, lat])).min(3).max(200), active: z.boolean().default(true) });

/* ---------- response shapes shared by web and app ---------- */
export type ApiError = { error: { code: string; message: string; fields?: Record<string, string>; requestId: string } };
export type Page<T> = { items: T[]; nextCursor: string | null };
export type MoneyDTO = { minor: number; currency: Currency };
export type Quote = {
  currency: Currency; priceMinor: number; subtotalMinor: number; taxMinor: number; codFeeMinor: number;
  driverPayoutMinor: number; marginMinor: number; marginBps: number; belowMinimum: boolean;
  lines: { key: "base" | "distance" | "weight" | "zone" | "cod" | "tax"; minor: number }[];
};
export type OrderEventDTO = { id: string; from: OrderStatus | null; to: OrderStatus; at: string; note: string | null; actor: string };
export type OrderDTO = {
  id: string; code: string; status: OrderStatus; service: Service; vehicle: VehicleType; country: string; currency: Currency;
  recipientName: string; recipientPhone: string; cityAr: string; cityEn: string; addressLine: string; landmark: string | null; /** Saudi short national address. */ nationalAddress: string | null;
  pickupLabel: string; pickupLine: string; pickupPhone: string; pickup: [number, number]; dropoff: [number, number];
  contents: string; weightG: number; distanceM: number; codMinor: number; priceMinor: number; taxMinor: number;
  driverPayoutMinor?: number; marginMinor?: number; /** Ops only. */ belowMinimum?: boolean; /** Ops only: seeded or simulated, never a real parcel. */ isDemo?: boolean; reference: string | null; notes: string | null; failReason: FailReason | null;
  merchantId: string; merchantName: string; driverId: string | null; driverName: string | null; stopSequence: number | null;
  scheduledFor: string | null; createdAt: string; updatedAt: string; deliveredAt: string | null; deliveryPin?: string;
  events?: OrderEventDTO[]; driverPosition?: { lat: number; lng: number; at: string } | null;
};
/** Deliberately small: no name, phone, address or exact position outside active delivery. */
export type PublicTracking = {
  code: string; status: OrderStatus; service: Service; cityAr: string; cityEn: string; area: { lat: number; lng: number; radiusM: number };
  driver: { lat: number; lng: number; at: string } | null; hasCod: boolean; scheduledFor: string | null; updatedAt: string;
  events: { to: OrderStatus; at: string }[];
};
export type OfferDTO = { id: string; orderId: string; expiresAt: string; windowS: number; payoutMinor: number; currency: Currency; codMinor: number; distanceM: number; toPickupM: number; weightG: number; service: Service; pickupLabel: string; pickup: [number, number]; dropoff: [number, number]; cityAr: string; cityEn: string };
export type Me = {
  id: string; name: string; email: string; phone: string | null; role: Role; locale: "ar" | "en";
  merchant: { id: string; name: string; country: string; currency: Currency } | null;
  driver: { id: string; status: string; online: boolean; country: string; currency: Currency; cashLimitMinor: number; vehicle: VehicleType | null; documents: { type: string; status: string; note: string | null }[] } | null;
};
