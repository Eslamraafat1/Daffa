import { api } from "./api";
export async function uploadFile(uri: string): Promise<string> { return (await api<{ key: string }>("POST", "/files", { bytes: await (await fetch(uri)).blob() })).key; }
