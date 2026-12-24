"use client";
import { useLocale } from "next-intl";
import { Lost } from "@/components/site/lost";
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) { const ar = useLocale() === "ar"; return <Lost title={ar ? "تعثّرت هذه الصفحة" : "This page stumbled"} body={ar ? "حدث خطأ عندنا، لا عندك. حاول مجددًا، وإن تكرّر فاكتب لنا." : "That's on us, not you. Try again, and tell us if it keeps happening."} action={{ label: ar ? "حاول مجددًا" : "Try again", run: reset }} />; }
