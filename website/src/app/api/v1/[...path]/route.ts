import { after } from "next/server";
import { handle } from "@/server/api";
import { wake } from "@/server/wake";
export const dynamic = "force-dynamic";
/** The answer goes out first; waking dispatch never makes anybody wait. */
const serve = (req: Request) => { after(() => wake()); return handle(req); };
export { serve as GET, serve as POST, serve as PUT, serve as PATCH, serve as DELETE };
