import { z } from "zod";

export interface CatalogOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
}

export const movements = [
  {
    value: "quartz",
    label: "Quartz",
    description: "Battery powered, accurate to seconds a month.",
  },
  {
    value: "automatic",
    label: "Automatic",
    description: "Wound by the motion of your wrist.",
  },
  {
    value: "manual",
    label: "Manual wind",
    description: "Wound by hand each day.",
  },
] as const satisfies readonly CatalogOption[];

export const cases = [
  { value: "round", label: "Round", description: "Classic circular case." },
  {
    value: "cushion",
    label: "Cushion",
    description: "Square case with rounded corners.",
  },
  {
    value: "rectangular",
    label: "Rectangular",
    description: "Straight-sided dress case.",
  },
] as const satisfies readonly CatalogOption[];

export const finishes = [
  {
    value: "polished",
    label: "Polished",
    description: "Mirror-like shine.",
  },
  {
    value: "brushed",
    label: "Brushed",
    description: "Fine directional grain.",
  },
  { value: "matte", label: "Matte", description: "Soft non-reflective surface." },
] as const satisfies readonly CatalogOption[];

export const bezels = [
  { value: "smooth", label: "Smooth", description: "Plain polished ring." },
  {
    value: "fluted",
    label: "Fluted",
    description: "Ridged ring that catches light.",
  },
  {
    value: "dive",
    label: "Dive",
    description: "Timing ring with minute marks.",
  },
] as const satisfies readonly CatalogOption[];

export const markers = [
  {
    value: "baton",
    label: "Baton",
    description: "Applied rectangular indexes.",
  },
  {
    value: "arabic",
    label: "Arabic",
    description: "Arabic numeral hour markers.",
  },
  {
    value: "roman",
    label: "Roman",
    description: "Roman numeral hour markers.",
  },
  {
    value: "minimal",
    label: "Minimal",
    description: "Few or no hour markers.",
  },
] as const satisfies readonly CatalogOption[];

export const calendars = [
  { value: "none", label: "None", description: "No date window." },
  { value: "date", label: "Date", description: "Single date window." },
  {
    value: "day-date",
    label: "Day-date",
    description: "Weekday and date windows.",
  },
] as const satisfies readonly CatalogOption[];

export const hands = [
  {
    value: "baton",
    label: "Baton",
    description: "Flat rectangular hands.",
  },
  {
    value: "dauphine",
    label: "Dauphine",
    description: "Faceted tapering hands.",
  },
  {
    value: "sword",
    label: "Sword",
    description: "Straight broad hands.",
  },
] as const satisfies readonly CatalogOption[];

export const crowns = [
  {
    value: "coin",
    label: "Coin",
    description: "Knurled coin-edge crown.",
  },
  {
    value: "onion",
    label: "Onion",
    description: "Rounded onion-shaped crown.",
  },
  {
    value: "guarded",
    label: "Guarded",
    description: "Crown protected by side guards.",
  },
] as const satisfies readonly CatalogOption[];

export const straps = [
  {
    value: "leather",
    label: "Leather",
    description: "Stitched hide strap.",
  },
  {
    value: "rubber",
    label: "Rubber",
    description: "Water-resistant synthetic strap.",
  },
  {
    value: "fabric",
    label: "Fabric",
    description: "Woven textile strap.",
  },
  {
    value: "metal",
    label: "Metal",
    description: "Linked metal bracelet.",
  },
] as const satisfies readonly CatalogOption[];

export const limits = {
  caseDiameterMm: { min: 32, max: 46 },
  caseThicknessMm: { min: 6, max: 16 },
  lugWidthMm: { min: 16, max: 24 },
  lugLengthMm: { min: 3, max: 8 },
  palette: [
    "#f5f3ee",
    "#e8e6e1",
    "#cbc9c2",
    "#8a8f98",
    "#3c4043",
    "#1a1a1a",
    "#1e3b2f",
    "#2f4f6f",
    "#6b4226",
    "#8b5e3c",
    "#b08d57",
    "#c9a227",
  ],
} as const;

type CatalogValues<T extends readonly CatalogOption[]> = [
  T[number]["value"],
  ...T[number]["value"][],
];

function catalogValues<T extends readonly CatalogOption[]>(
  catalog: T,
): CatalogValues<T> {
  return catalog.map((option) => option.value) as CatalogValues<T>;
}

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const watchConfigSchema = z.strictObject({
  version: z.literal(1),
  movement: z.strictObject({
    kind: z.enum(catalogValues(movements)),
    seconds: z.enum(["tick", "sweep"]),
  }),
  case: z.strictObject({
    shape: z.enum(catalogValues(cases)),
    diameterMm: z
      .number()
      .min(limits.caseDiameterMm.min)
      .max(limits.caseDiameterMm.max),
    thicknessMm: z
      .number()
      .min(limits.caseThicknessMm.min)
      .max(limits.caseThicknessMm.max),
    finish: z.enum(catalogValues(finishes)),
    color: hexColor,
  }),
  bezel: z.strictObject({
    style: z.enum(catalogValues(bezels)),
    color: hexColor,
  }),
  dial: z.strictObject({
    markers: z.enum(catalogValues(markers)),
    color: hexColor,
    markerColor: hexColor,
    calendar: z.enum(catalogValues(calendars)),
  }),
  hands: z.strictObject({
    style: z.enum(catalogValues(hands)),
    color: hexColor,
    secondsColor: hexColor,
  }),
  crown: z.strictObject({
    style: z.enum(catalogValues(crowns)),
  }),
  lugs: z.strictObject({
    widthMm: z.number().min(limits.lugWidthMm.min).max(limits.lugWidthMm.max),
    lengthMm: z.number().min(limits.lugLengthMm.min).max(limits.lugLengthMm.max),
  }),
  strap: z.strictObject({
    style: z.enum(catalogValues(straps)),
    color: hexColor,
  }),
});

export type WatchConfig = z.infer<typeof watchConfigSchema>;

export type CameraView = "three-quarter" | "front" | "side" | "back";

export function defaultWatch(): WatchConfig {
  return {
    version: 1,
    movement: { kind: "automatic", seconds: "sweep" },
    case: {
      shape: "round",
      diameterMm: 40,
      thicknessMm: 11,
      finish: "polished",
      color: "#d4d4d6",
    },
    bezel: { style: "smooth", color: "#c4c4c8" },
    dial: {
      markers: "baton",
      color: "#202226",
      markerColor: "#eeeeef",
      calendar: "date",
    },
    hands: { style: "dauphine", color: "#eeeeef", secondsColor: "#d14c3f" },
    crown: { style: "coin" },
    lugs: { widthMm: 20, lengthMm: 5 },
    strap: { style: "leather", color: "#29292b" },
  };
}
