import { brand } from "@/config/brand";
export const dynamic = "force-static";
/** Opens tracking links in the iOS app. APPLE_TEAM_ID comes from the client's Apple Developer account and is read at build time. */
export const GET = () => { const team = process.env.APPLE_TEAM_ID; return Response.json({ applinks: { details: team ? [{ appIDs: [`${team}.${brand.app.iosBundleId}`], components: [{ "/": "/ar/track/*" }, { "/": "/en/track/*" }] }] : [] } }); };
