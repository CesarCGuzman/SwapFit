import { z } from "zod";

/** Shapes of every content file. Rules that span fields or files live in rules.ts. */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase words joined by dashes");
const date = z.iso.date();
const text = z.string().trim().min(1);
const years = z
  .tuple([z.number().int().min(1900).max(2100), z.number().int().min(1900).max(2100)])
  .refine(([a, b]) => a <= b, "first year must not be after last year");

export const SECTIONS = ["mods", "wheels-tires", "swaps"] as const;
export const CATEGORIES = {
  mods: ["intake-intercooler", "exhaust", "tuning", "cooling", "suspension", "brakes", "drivetrain", "exterior", "interior", "lighting", "electronics", "safety-restraints"],
  "wheels-tires": ["wheels", "tires", "wheel-tire-setup"],
  swaps: ["brakes", "suspension", "steering", "drivetrain", "engine", "exterior", "interior", "lighting", "electronics", "safety-restraints", "wheels"],
} as const;
/** Anything here must be marked safety_critical. */
export const SAFETY_CATEGORIES: readonly string[] = [
  "brakes", "steering", "suspension", "drivetrain", "safety-restraints", "wheels", "tires", "wheel-tire-setup",
];
export const CONFIDENCE = ["verified", "owner-confirmed", "reported", "disputed", "unverified"] as const;
export const FIT_TYPES = ["direct", "needs-extra-parts", "needs-modification"] as const;

export const SourceSchema = z.strictObject({
  url: z.url({ protocol: /^https?$/ }).nullable().describe("null only for first-hand owner reports sent to us"),
  type: z.enum(["oem", "manufacturer", "retailer", "owner", "reference"]),
  title: text,
  checked: date,
  summary: text.describe("in our own words"),
  /** For owner reports: a stable label per person, so two posts by one owner count once. */
  owner: slug.optional(),
  installed: z.boolean().optional(),
  stance: z.enum(["supports", "disputes"]).default("supports"),
});

/** Narrows down which cars a statement is about. Anything left out means "all of them". */
export const TargetSchema = z
  .strictObject({
    platform: slug.optional(),
    generation: slug.optional(),
    years: years.optional(),
    trims: z.array(slug).min(1).optional(),
    engines: z.array(slug).min(1).optional(),
    note: text.optional(),
  })
  .refine((t) => Boolean(t.platform) !== Boolean(t.generation), "give either a platform or a generation");

const SupportingPart = z.strictObject({ name: text, item: slug.optional(), why: text });

const base = {
  sample: z.boolean().default(false),
  title: text,
  slug,
  summary: text,
  fit_type: z.enum(FIT_TYPES),
  fit_notes: text.nullable(),
  /** "universal" is for things that do not depend on the car at all. */
  universal: z.boolean().default(false),
  fits: z.array(TargetSchema),
  does_not_fit: z.array(TargetSchema).default([]),
  unconfirmed: z.array(TargetSchema).default([]),
  required_parts: z.array(SupportingPart).nullable(),
  recommended_parts: z.array(SupportingPart).nullable(),
  conflicts: z.array(SupportingPart).nullable(),
  difficulty: z.enum(["easy", "medium", "hard", "shop"]).nullable(),
  tools: z.array(text).nullable(),
  known_problems: z.array(text).nullable(),
  concerns: z.strictObject({
    warranty: text.nullable(),
    emissions: text.nullable(),
    street_legal: text.nullable(),
  }),
  safety_critical: z.boolean(),
  sources: z.array(SourceSchema),
  confidence: z.enum(CONFIDENCE),
  confidence_reason: text,
  last_reviewed: date,
};

const Price = z.strictObject({ usd: z.number().positive(), checked: date, seller: text });
const Power = z.strictObject({ claim: text, basis: z.enum(["manufacturer-claim", "independent-test"]), source_url: z.url() });

const Wheel = z.strictObject({
  diameter_in: z.number().positive().nullable(),
  width_in: z.number().positive().nullable(),
  offset_mm: z.number().nullable(),
  bolt_pattern: text.nullable(),
  center_bore_mm: z.number().positive().nullable(),
});
const Tire = z.strictObject({
  size: z.string().regex(/^P?\d{3}\/\d{2}Z?R\d{2}$/).nullable(),
  load_index: z.number().int().nullable(),
  speed_rating: text.nullable(),
});
const Corner = z.strictObject({ wheel: Wheel, tire: Tire });

export const ItemSchema = z.discriminatedUnion("section", [
  z.strictObject({
    ...base,
    section: z.literal("mods"),
    category: z.enum(CATEGORIES.mods),
    brand: text,
    part_number: text.nullable(),
    price: Price.nullable(),
    product_url: z.url().nullable(),
    power: z.array(Power).default([]),
  }),
  z.strictObject({
    ...base,
    section: z.literal("wheels-tires"),
    category: z.enum(CATEGORIES["wheels-tires"]),
    front: Corner,
    rear: Corner,
    suspension_height: text.nullable(),
    rubbing: text.nullable(),
    spacers: text.nullable(),
    brake_clearance: text.nullable(),
  }),
  z.strictObject({
    ...base,
    section: z.literal("swaps"),
    category: z.enum(CATEGORIES.swaps),
    donors: z.array(text).min(1),
    oem_part_numbers: z.array(z.strictObject({ number: text, part: text, source_url: z.url() })),
    programming: text.nullable(),
  }),
]);

export const PlatformSchema = z.strictObject({
  slug,
  name: text,
  summary: text,
  sources: z.array(SourceSchema).min(1),
  last_reviewed: date,
});

export const PhotoSchema = z.strictObject({
  file: z.string().regex(/^\/photos\/[a-z0-9-]+\.webp$/),
  alt: text,
  credit: text,
  permission: z.literal(true),
  width: z.number().int(),
  height: z.number().int(),
});

export const GenerationSchema = z.strictObject({
  slug,
  make: text,
  model: text,
  /** Model names NHTSA uses for this car, so the picker can link them to our page. */
  vpic_models: z.array(text),
  aliases: z.array(text).default([]),
  name: text,
  code: text.nullable(),
  platform: slug,
  years,
  market: z.literal("US"),
  summary: text,
  engines: z.array(z.strictObject({ slug, name: text })).min(1),
  trims: z
    .array(z.strictObject({
      slug,
      name: text,
      /** One line per engine choice, with the years it was offered. */
      offered: z.array(z.strictObject({ engine: slug, years })).min(1),
    }))
    .min(1),
  factory_tires: z.array(z.strictObject({
    trims: z.array(slug).min(1),
    years,
    size: text,
    load_index: z.number().int().nullable(),
    /** Only when the front and rear sizes differ. */
    axle: z.enum(["front", "rear"]).optional(),
  })).default([]),
  gaps: z.array(text).default([]),
  photo: PhotoSchema.nullable(),
  sources: z.array(SourceSchema).min(1),
  last_reviewed: date,
});

/** One real car and what its owner says is on it. Only cars whose owner agreed to be shown. */
export const BuildSchema = z.strictObject({
  slug,
  title: text,
  generation: slug,
  year: z.number().int(),
  trim: slug,
  engine: slug,
  /** How the owner wants to be named. Never an email or a full name they did not offer. */
  owner: text,
  permission: z.literal(true),
  summary: text,
  parts: z.array(z.strictObject({
    name: text,
    category: z.enum([...new Set(Object.values(CATEGORIES).flat())]),
    item: slug.optional().describe("our listing for this part, if we have one"),
    /** null means the owner has not confirmed it. */
    details: z.array(z.strictObject({ label: text, value: text.nullable() })).default([]),
  })).min(1),
  photos: z.array(PhotoSchema),
  told_us: date.describe("when the owner gave us this list"),
  last_reviewed: date,
});

export type Build = z.infer<typeof BuildSchema>;
export type Item = z.infer<typeof ItemSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Target = z.infer<typeof TargetSchema>;
export type Platform = z.infer<typeof PlatformSchema>;
export type Generation = z.infer<typeof GenerationSchema>;
export type Confidence = (typeof CONFIDENCE)[number];
