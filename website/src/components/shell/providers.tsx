"use client";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
/** Script type trick: next-themes renders a <script> that React 19 warns about on the client, where it is never needed. */
export function Providers({ children }: { children: ReactNode }) {
  return <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={{ type: typeof window === "undefined" ? "text/javascript" : "text/plain", suppressHydrationWarning: true } as never}>{children}</ThemeProvider>;
}
