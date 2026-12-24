import { Directory, File, Paths } from "expo-file-system";
/** Camera files live in a cache the system may empty. A proof must outlive that, so copy it to app storage. */
export async function keepFile(uri: string): Promise<string> {
  const dir = new Directory(Paths.document, "outbox"); if (!dir.exists) dir.create({ intermediates: true });
  const to = new File(dir, `${Date.now()}.jpg`); await new File(uri).copy(to); return to.uri;
}
export function dropFile(uri: string) { try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* already gone */ } }
