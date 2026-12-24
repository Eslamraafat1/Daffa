import type { ReactNode } from "react";
/** Paper is white in every theme. */
export default function PrintLayout({ children }: { children: ReactNode }) { return <div className="min-h-svh bg-[#C9CEE3] text-[#11153A] print:bg-white" style={{ colorScheme: "light" }}>{children}</div>; }
