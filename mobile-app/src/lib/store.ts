import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

/** A small observable value. With `key` it survives restarts; call `load()` once at boot. */
export function createStore<T extends object>(initial: T, key?: string) {
  let state = initial;
  const subs = new Set<() => void>();
  const set = (patch: Partial<T>) => {
    state = { ...state, ...patch };
    if (key) void AsyncStorage.setItem(key, JSON.stringify(state)).catch(() => undefined);
    subs.forEach((f) => f());
  };
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  return {
    get: () => state, set, subscribe,
    async load() {
      if (!key) return;
      try { const raw = await AsyncStorage.getItem(key); if (raw) state = { ...initial, ...(JSON.parse(raw) as Partial<T>) }; } catch { /* a damaged file falls back to defaults */ }
      subs.forEach((f) => f());
    },
    useValue: <S,>(pick: (s: T) => S): S => useSyncExternalStore(subscribe, () => pick(state), () => pick(state)),
  };
}
