import { openapi } from "@/server/api";
export const dynamic = "force-static";
export const GET = () => Response.json(openapi());
