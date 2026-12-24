import { File } from "expo-file-system";
import { api } from "./api";
export async function uploadFile(uri: string): Promise<string> { return (await api<{ key: string }>("POST", "/files", { bytes: await new File(uri).arrayBuffer() })).key; }
