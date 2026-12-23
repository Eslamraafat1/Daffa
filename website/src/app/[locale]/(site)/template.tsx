import { ViewTransition, type ReactNode } from "react";
export default function Template({ children }: { children: ReactNode }) { return <ViewTransition enter="page" exit="page" default="none"><div>{children}</div></ViewTransition>; }
