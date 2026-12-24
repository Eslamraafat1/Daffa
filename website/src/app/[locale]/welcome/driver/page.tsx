import { redirect } from "next/navigation";
import { DriverDoor } from "@/components/auth/welcome";
import { currentMe } from "@/components/portal/session";
import { homeFor } from "@/lib/home";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { const { locale } = await params, s = await currentMe(), home = s ? homeFor(s.me) : "/sign-in"; if (!home.startsWith("/welcome")) redirect(`/${locale}${home}`); return <DriverDoor />; }
