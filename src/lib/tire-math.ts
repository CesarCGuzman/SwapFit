/** Tire and wheel arithmetic. Works from sizes only, so it says nothing about what fits a car. */
export type TireSize = { width: number; aspect: number; rim: number };

export function parseTire(input: string): TireSize | null {
  const m = /^(?:P|LT)?(\d{3})\/(\d{2})(?:Z?R|-)?(\d{2})$/.exec(input.toUpperCase().replace(/\s+/g, ""));
  if (!m) return null;
  const [width, aspect, rim] = m.slice(1).map(Number);
  return width >= 125 && width <= 455 && aspect >= 20 && aspect <= 95 && rim >= 10 && rim <= 30 ? { width, aspect, rim } : null;
}

const MM = 25.4;
export const sidewallIn = (t: TireSize) => (t.width * t.aspect) / 100 / MM;
export const diameterIn = (t: TireSize) => t.rim + 2 * sidewallIn(t);
export const revsPerMile = (t: TireSize) => 63360 / (Math.PI * diameterIn(t));

export type TireChange = {
  diameterPct: number;
  /** Change in ground clearance from the tire alone. */
  heightIn: number;
  widthMm: number;
  /** Real speed when the dial reads 60, if it was exact on the old tires. */
  actualAt60: number;
};
export function compareTires(from: TireSize, to: TireSize): TireChange {
  const a = diameterIn(from), b = diameterIn(to);
  return {
    diameterPct: (b / a - 1) * 100,
    heightIn: (b - a) / 2,
    widthMm: to.width - from.width,
    actualAt60: (60 * b) / a,
  };
}

/** We flag anything past this. It is a caution line, not a fitment limit. */
export const BIG_CHANGE_PCT = 3;

export type WheelSize = { widthIn: number; offsetMm: number };
/** How far each edge of the wheel moves, in mm. Positive is outward for `out`, inward for `in`. */
export function compareWheels(from: WheelSize, to: WheelSize): { out: number; in: number } {
  const half = ((to.widthIn - from.widthIn) * MM) / 2;
  const offset = to.offsetMm - from.offsetMm;
  return { out: half - offset, in: half + offset };
}

// Standard load index table: kilograms per tire, starting at 70.
const LOAD_KG = [
  335, 345, 355, 365, 375, 387, 400, 412, 425, 437, 450, 462, 475, 487, 500, 515, 530, 545, 560, 580,
  600, 615, 630, 650, 670, 690, 710, 730, 750, 775, 800, 825, 850, 875, 900, 925, 950, 975, 1000, 1030,
  1060, 1090, 1120, 1150, 1180, 1215, 1250, 1285, 1320, 1360, 1400, 1450, 1500, 1550, 1600, 1650, 1700,
];
/** Pounds one tire can carry, or null outside the 70 to 126 range we list. */
export function loadLb(index: number): number | null {
  const kg = LOAD_KG[index - 70];
  return kg === undefined ? null : Math.round(kg * 2.20462);
}
