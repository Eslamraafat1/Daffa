import { getAuth } from "@/server/auth";
const run = async (req: Request) => (await getAuth()).handler(req);
export { run as GET, run as POST };
