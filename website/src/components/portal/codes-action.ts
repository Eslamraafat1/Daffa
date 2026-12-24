"use server";
import { codesFor, type Codes } from "./codes";
/** Only encodes text the caller already has: it reads nothing and reveals nothing. */
export async function waybillCodes(code: string): Promise<Codes | null> { return /^[0-9A-Z]{6,20}$/.test(code) ? codesFor(code) : null; }
