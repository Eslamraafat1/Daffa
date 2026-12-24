import type { ReactNode } from "react";
import { OpsShell } from "@/components/ops/shell";
export default function Layout({ children }: { children: ReactNode }) { return <OpsShell>{children}</OpsShell>; }
