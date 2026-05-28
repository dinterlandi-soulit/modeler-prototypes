import { z } from "zod";

export type Layer = "bronze" | "silver" | "gold";

export const LAYERS: Layer[] = ["bronze", "silver", "gold"];

export const LAYER_LABEL: Record<Layer, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
};

export const MAPPING_TYPES = ["DIRECT_MAPPING", "TRANSFORMATION", "FUNCTION"] as const;
export type MappingType = (typeof MAPPING_TYPES)[number];

export const SOURCE_TYPES = ["TEXT", "DATABASE", "BINARY"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const RECORD_TYPES = ["Fixed Width", "Delimited"] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

const ChangeEntrySchema = z.object({
  version: z.string(),
  date: z.string(),
  author: z.string(),
  details: z.string(),
});
export type ChangeEntry = z.infer<typeof ChangeEntrySchema>;

const ValidationsSchema = z
  .object({
    format: z.boolean().optional(),
    nullOrEmpty: z.boolean().optional(),
    validCode: z.boolean().optional(),
  })
  .partial();
export type Validations = z.infer<typeof ValidationsSchema>;

const SourceFieldSchema = z.object({
  field: z.string(),
  type: z.string().optional(),
  length: z.number().optional(),
  indexStart: z.number().optional(),
  indexEnd: z.number().optional(),
  number: z.number().optional(),
  description: z.string().optional(),
  nullable: z.boolean().optional(),
  isKey: z.boolean().optional(),
  isMultibyte: z.boolean().optional(),
});
export type SourceField = z.infer<typeof SourceFieldSchema>;

const DestinationFieldSchema = z.object({
  field: z.string(),
  type: z.string(),
  nullable: z.boolean().optional(),
  isKey: z.boolean().optional(),
  description: z.string().optional(), // deferred — visible pero no se exporta
});
export type DestinationField = z.infer<typeof DestinationFieldSchema>;

const MappingSchema = z.object({
  id: z.number(),
  type: z.enum(MAPPING_TYPES),
  source: SourceFieldSchema.optional(),
  destination: DestinationFieldSchema,
  transformation: z.string().optional(),
  function: z.string().optional(),
  validations: ValidationsSchema.optional(),
});
export type Mapping = z.infer<typeof MappingSchema>;

const BeforeHookSchema = z.object({
  id: z.number(),
  description: z.string().optional(),
  sql: z.string(),
});
export type BeforeHook = z.infer<typeof BeforeHookSchema>;

// -------- BRONZE source (connection details) --------

const TextSourceSchema = z.object({
  description: z.string().optional(),
  server: z.string().optional(),
  path: z.string().optional(),
  file: z.string().optional(),
  fileType: z.string().optional(),
  recordType: z.enum(RECORD_TYPES).optional(),
  delimiter: z.string().optional(),
  headerLines: z.number().optional(),
  footerLines: z.number().optional(),
  containsFieldTitles: z.boolean().optional(),
  frequency: z.string().optional(),
});
export type TextSource = z.infer<typeof TextSourceSchema>;

const DatabaseSourceSchema = z.object({
  description: z.string().optional(),
  server: z.string().optional(),
  database: z.string().optional(),
});
export type DatabaseSource = z.infer<typeof DatabaseSourceSchema>;

const BronzeSourceSchema = z.object({
  name: z.string(),
  system: z.string().optional(),
  description: z.string().optional(),
  contact: z.string().optional(),
  type: z.enum(SOURCE_TYPES),
  text: TextSourceSchema.optional(),
  database: DatabaseSourceSchema.optional(),
});
export type BronzeSource = z.infer<typeof BronzeSourceSchema>;

const BronzeDestinationSchema = z.object({
  schema: z.string(),
  table: z.string(),
  distributionKey: z.string().optional(),
  sortKey: z.string().optional(),
  encode: z.string().optional(),
  materialized: z.enum(["table", "view", "incremental"]).optional(), // deferred
  description: z.string().optional(), // deferred
});
export type BronzeDestination = z.infer<typeof BronzeDestinationSchema>;

const BronzeStepSchema = z.object({
  id: z.number(),
  source: BronzeSourceSchema,
  destination: BronzeDestinationSchema,
  mappings: z.array(MappingSchema),
  before: z.array(BeforeHookSchema).optional(),
});
export type BronzeStep = z.infer<typeof BronzeStepSchema>;

// -------- SILVER / GOLD step (referencias internas) --------

const SilverGoldSourceSchema = z.object({
  schema: z.string(),
  table: z.string(),
  filter: z.string().optional(),
});
export type SilverGoldSource = z.infer<typeof SilverGoldSourceSchema>;

const SilverGoldStepSchema = z.object({
  id: z.number(),
  source: SilverGoldSourceSchema,
  destination: BronzeDestinationSchema,
  mappings: z.array(MappingSchema),
  before: z.array(BeforeHookSchema).optional(),
});
export type SilverGoldStep = z.infer<typeof SilverGoldStepSchema>;

// -------- Process root --------

export const ProcessSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  lastUpdate: z.string().optional(),
  responsible: z.string().optional(),
  changeHistory: z.array(ChangeEntrySchema).optional(),
  stages: z.object({
    bronze: z.array(BronzeStepSchema),
    silver: z.array(SilverGoldStepSchema),
    gold: z.array(SilverGoldStepSchema),
  }),
});
export type Process = z.infer<typeof ProcessSchema>;

export type AnyStep = BronzeStep | SilverGoldStep;

export function isBronzeStep(
  step: AnyStep,
  layer: Layer
): step is BronzeStep {
  return layer === "bronze";
}

export function emptyProcess(name = "Proceso sin nombre"): Process {
  return {
    name,
    description: "",
    lastUpdate: new Date().toISOString().slice(0, 10),
    responsible: "",
    changeHistory: [],
    stages: { bronze: [], silver: [], gold: [] },
  };
}

export function blankBronzeStep(id: number): BronzeStep {
  return {
    id,
    source: {
      name: "",
      system: "",
      description: "",
      contact: "",
      type: "TEXT",
      text: {
        recordType: "Fixed Width",
        headerLines: 0,
        footerLines: 0,
        containsFieldTitles: false,
        frequency: "Daily",
      },
    },
    destination: { schema: "", table: "" },
    mappings: [],
    before: [],
  };
}

export function blankSilverGoldStep(id: number): SilverGoldStep {
  return {
    id,
    source: { schema: "", table: "" },
    destination: { schema: "", table: "" },
    mappings: [],
    before: [],
  };
}

export function blankMapping(id: number): Mapping {
  return {
    id,
    type: "DIRECT_MAPPING",
    source: { field: "" },
    destination: { field: "", type: "VARCHAR(50)" },
  };
}
