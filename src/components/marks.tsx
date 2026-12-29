import type { FitResult } from "@/lib/fitment";
import type { Confidence } from "@/lib/schema";
import { CONFIDENCE_LABEL, fitLabel, isWeak } from "@/lib/labels";

const TONE = { fits: "text-go", some: "text-part", "does-not-fit": "text-stop", "not-confirmed": "text-unknown" } as const;
const SHAPE = {
  fits: "M 4 12.5 10 18 20 6",
  some: "M 4 12.5 10 18 20 6 M 4 21.5h16",
  "does-not-fit": "M5 5l14 14 M19 5 5 19",
  "not-confirmed": "M8 8.5a4 4 0 1 1 5.5 3.7c-1 .5-1.5 1.2-1.5 2.8 M12 19v.5",
} as const;

export function FitMark({ status, confidence, big = false }: { status: FitResult["status"]; confidence: Confidence; big?: boolean }) {
  // A claim gets the caution color and a question mark, not a green tick.
  const claimed = isWeak(confidence) && (status === "fits" || status === "some");
  return (
    <span className={`inline-flex items-center gap-2 self-start font-display font-bold ${TONE[claimed ? "some" : status]} ${big ? "text-4xl" : "text-xl"}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className={big ? "size-9 shrink-0" : "size-5 shrink-0"} fill="none" stroke="currentColor" strokeWidth="3.5">
        <path d={SHAPE[claimed ? "not-confirmed" : status]} />
      </svg>
      {fitLabel(status, confidence)}
    </span>
  );
}

const LEVEL: Record<Confidence, number> = { verified: 4, "owner-confirmed": 3, reported: 2, disputed: 1, unverified: 1 };
export function ConfidenceMark({ level }: { level: Confidence }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <span aria-hidden="true" className="flex gap-0.5">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-3.5 w-1.5 border border-ink ${n <= LEVEL[level] ? "bg-ink" : ""}`} />
        ))}
      </span>
      {CONFIDENCE_LABEL[level].name}
    </span>
  );
}
