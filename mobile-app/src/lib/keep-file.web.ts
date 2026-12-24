/** A browser blob URL dies with the page, so keep the bytes themselves. */
export async function keepFile(uri: string): Promise<string> {
  if (uri.startsWith("data:")) return uri;
  const blob = await (await fetch(uri)).blob();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
}
export function dropFile(_uri: string) { /* nothing on disk */ }
