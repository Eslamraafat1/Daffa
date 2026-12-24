"use client";
import { useState } from "react";
import { api, errText, useAct } from "@/lib/api";
import { auth } from "@/lib/auth-client";
import type { L } from "@/lib/cn";
import { Btn, Confirm, Note, useL } from "../portal";
export function DeleteAccount({ note }: { note: L }) {
  const { t, l } = useL(), [open, set] = useState(false), del = useAct(() => api("DELETE", "/me"), { onDone: async () => { await auth.signOut().catch(() => undefined); window.location.assign(`/${l}`); } });
  return <><p className="max-w-[70ch]">{t(note)}</p><Btn kind="bad" className="mt-4" onClick={() => set(true)}>{t({ ar: "احذف حسابي", en: "Delete my account" })}</Btn><Confirm open={open} onClose={() => { set(false); del.reset(); }} onYes={() => del.mutate()} busy={del.isPending} bad title={t({ ar: "حذف حسابك نهائيًا؟", en: "Delete your account for good?" })} body={t({ ar: "لا يمكن استرجاعه بعد الحذف.", en: "It can't be brought back." })} yes={t({ ar: "احذف حسابي نهائيًا", en: "Delete it for good" })} type={t({ ar: "حذف", en: "DELETE" })}>{del.error && <div className="mt-4"><Note tone="bad">{errText(del.error, l)}</Note></div>}</Confirm></>;
}
