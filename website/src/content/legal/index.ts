import { deleteAccount } from "./delete-account";
import { privacy } from "./privacy";
import { shippingPolicy } from "./shipping-policy";
import { terms } from "./terms";
import type { LegalDoc } from "./types";

export type { LegalDoc, LegalSection } from "./types";
export const LEGAL_DOCS: LegalDoc[] = [privacy, terms, shippingPolicy, deleteAccount];
export const legalBySlug = (slug: string) => LEGAL_DOCS.find((d) => d.slug === slug);
