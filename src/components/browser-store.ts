"use client";
import { useSyncExternalStore } from "react";

/** A small value kept in the visitor's own browser. Nothing here is ever sent anywhere. */
export function browserStore<T>(key: string, parse: (v: unknown) => T | null) {
  const listeners = new Set<() => void>();
  let memory: string | null = null;
  const raw = () => { try { return localStorage.getItem(key) ?? memory; } catch { return memory; } };
  const decode = (s: string | null): T | null => { try { return s ? parse(JSON.parse(s)) : null; } catch { return null; } };
  const subscribe = (f: () => void) => {
    listeners.add(f);
    window.addEventListener("storage", f);
    return () => { listeners.delete(f); window.removeEventListener("storage", f); };
  };
  return {
    get: () => decode(raw()),
    save(v: T) {
      memory = JSON.stringify(v);
      try { localStorage.setItem(key, memory); } catch { /* private mode: keep it for this visit */ }
      listeners.forEach((f) => f());
    },
    use: () => decode(useSyncExternalStore(subscribe, raw, () => null)),
  };
}
