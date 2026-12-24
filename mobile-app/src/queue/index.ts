import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useSyncExternalStore } from "react";
import { AppState } from "react-native";
import type { MoveInput, OrderDTO } from "@/contract";
import { api } from "@/lib/api";
import { queryClient } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import { dropFile } from "@/lib/keep-file";
import { Outbox, type Job, type Outcome } from "./outbox";

const subs = new Set<() => void>();
const NONE: readonly Job[] = [];
let box: Outbox | null = null, owner: string | null = null;

/** One queue per signed-in driver, so work never travels to another account on the same phone. */
export async function openOutbox(userId: string) {
  if (owner === userId) return;
  box?.close(); owner = userId;
  const key = `daffa.outbox.${userId}`, mine: Outbox = new Outbox({
    read: () => AsyncStorage.getItem(key), write: (v) => AsyncStorage.setItem(key, v), upload: uploadFile,
    send: (j) => api<OrderDTO>("POST", `/orders/${j.orderId}/move`, { body: j.body, key: j.id }),
    onChange: () => subs.forEach((f) => f()),
    onSent: (j, order) => {
      queryClient.setQueryData(["order", order.id], order);
      if (j.sentPhoto) dropFile(j.sentPhoto);
      for (const k of ["route", "home", "cash", "earnings", "orders"]) void queryClient.invalidateQueries({ queryKey: [k] });
    },
    schedule: (f, ms) => { setTimeout(f, ms); },
  });
  box = mine; await mine.load(); void mine.drain();
}
export function closeOutbox() { box?.close(); box = null; owner = null; subs.forEach((f) => f()); }
onlineManager.subscribe((on) => { if (on) void box?.drain(); });
AppState.addEventListener("change", (s) => { if (s === "active") void box?.drain(); });

/** Records a step, shows it at once, and reports whether the server has it yet. */
export async function move(order: Pick<OrderDTO, "id" | "code">, body: MoveInput, photoUri?: string): Promise<{ outcome: Outcome; id: string }> {
  if (!box) return { outcome: "rejected", id: "" };
  const id = randomUUID();
  await box.add({ id, orderId: order.id, code: order.code, body: { ...body, at: new Date().toISOString() }, photoUri });
  const waiting = box.settled(id); void box.drain();
  return { outcome: onlineManager.isOnline() ? await waiting : "queued", id };
}
export const jobById = (id: string) => box?.list().find((j) => j.id === id);
export const retryJob = (id: string) => box?.retry(id);
export const discardJob = (id: string) => box?.discard(id);
export const syncNow = () => box?.drain();
export const useJobs = (): readonly Job[] => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => box?.list() ?? NONE, () => NONE);
