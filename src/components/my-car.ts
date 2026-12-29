"use client";
import type { Selection } from "@/lib/fitment";
import { browserStore } from "./browser-store";

/** The visitor's car. Kept in their browser only. */
export type MyCar = Selection & { car: string };
const store = browserStore<MyCar>("my-car", (v) => (v && typeof (v as MyCar).car === "string" ? (v as MyCar) : null));
export const saveMyCar = store.save;
export const useMyCar = store.use;
