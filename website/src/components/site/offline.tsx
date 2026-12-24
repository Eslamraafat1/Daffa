"use client";
import { useEffect } from "react";
import { useLocale } from "next-intl";
import { Lost } from "./lost";
export function Offline() { const ar = useLocale() === "ar"; useEffect(() => { const f = () => location.reload(); addEventListener("online", f); return () => removeEventListener("online", f); }, []); return <Lost title={ar ? "أنت بلا اتصال" : "You're offline"} body={ar ? "طردك يكمل طريقه بدونك. سنفتح الصفحة وحدنا حين يعود الاتصال." : "Your parcel carries on without you. This page reloads by itself when you're back."} action={{ label: ar ? "حاول الآن" : "Try now", run: () => location.reload() }} />; }
