"use client";
import { useSyncExternalStore } from "react";
import type { Selection } from "@/lib/fitment";

/** The visitor's car. Kept in their browser only. */
export type MyCar = Selection & { car: string };
const KEY = "my-car";
const listeners = new Set<() => void>();
let memory: string | null = null;

function read(): string | null {
  try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; }
}
export function saveMyCar(v: MyCar) {
  memory = JSON.stringify(v);
  try { localStorage.setItem(KEY, memory); } catch { /* private mode: keep it for this visit */ }
  listeners.forEach((f) => f());
}
export function useMyCar(): MyCar | null {
  const raw = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      window.addEventListener("storage", f);
      return () => { listeners.delete(f); window.removeEventListener("storage", f); };
    },
    read,
    () => null,
  );
  try {
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v.car === "string" ? v : null;
  } catch { return null; }
}
