import { z } from 'zod';

// Items diferidos → z.optional() / z.unknown()
// 1. destination.materialized      → optional string ('table'|'view'|'incremental')
// 2. destination.description       → optional string
// 3. destination.field.description → optional string
// 4. validations.validCode         → boolean por ahora (la versión objeto queda diferida)
// 5. TS types finales              → derivados de zod via z.infer

export const SourceTextSchema = z.object({
  description: z.string().optional(),
  server: z.string().optional(),
  path: z.string().optional(),
  file: z.string().optional(),
  fileType: z.string().optional(),
  recordType: z.enum(['Fixed Width', 'Delimited']).optional(),
  delimiter: z.string().optional(),
  headerLines: z.number().int().nonnegative().optional(),
  footerLines: z.number().int().nonnegative().optional(),
  containsFieldTitles: z.boolean().optional(),
  frequency: z.string().optional(),
});
export type SourceText = z.infer<typeof SourceTextSchema>;

export const SourceDatabaseSchema = z.object({
  description: z.string().optional(),
  server: z.string().optional(),
  database: z.string().optional(),
});
export type SourceDatabase = z.infer<typeof SourceDatabaseSchema>;

export const BronzeSourceSchema = z.object({
  name: z.string().min(1),
  system: z.string().optional(),
  description: z.string().optional(),
  contact: z.string().optional(),
  type: z.enum(['TEXT', 'DATABASE', 'BINARY']),
  text: SourceTextSchema.optional(),
  database: SourceDatabaseSchema.optional(),
});
export type BronzeSource = z.infer<typeof BronzeSourceSchema>;

export const SilverGoldSourceSchema = z.object({
  schema: z.string().min(1),
  table: z.string().min(1),
  filter: z.string().optional(),
});
export type SilverGoldSource = z.infer<typeof SilverGoldSourceSchema>;

export const DestinationSchema = z.object({
  schema: z.string().min(1),
  table: z.string().min(1),
  // diferido: descripción del table destino
  description: z.string().optional(),
  // diferido: materialized — sólo aceptamos los valores conocidos por ahora
  materialized: z.enum(['table', 'view', 'incremental']).optional(),
  distributionKey: z.string().optional(),
  sortKey: z.string().optional(),
  encode: z.string().optional(),
});
export type Destination = z.infer<typeof DestinationSchema>;

export const MappingSourceFieldSchema = z.object({
  field: z.string().min(1),
  type: z.string().optional(),
  length: z.number().int().positive().optional(),
  indexStart: z.number().int().nonnegative().optional(),
  indexEnd: z.number().int().nonnegative().optional(),
  number: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
  nullable: z.boolean().optional(),
  isKey: z.boolean().optional(),
  isMultibyte: z.boolean().optional(),
});
export type MappingSourceField = z.infer<typeof MappingSourceFieldSchema>;

export const MappingDestinationFieldSchema = z.object({
  field: z.string().min(1),
  type: z.string().optional(),
  nullable: z.boolean().optional(),
  isKey: z.boolean().optional(),
  // diferido: descripción del campo destino
  description: z.string().optional(),
});
export type MappingDestinationField = z.infer<typeof MappingDestinationFieldSchema>;

export const MappingValidationsSchema = z.object({
  format: z.boolean().optional(),
  nullOrEmpty: z.boolean().optional(),
  // diferido: validCode como { values: string[] } — por ahora boolean
  validCode: z.boolean().optional(),
});
export type MappingValidations = z.infer<typeof MappingValidationsSchema>;

export const MappingSchema = z.object({
  id: z.number().int().positive(),
  type: z.enum(['DIRECT_MAPPING', 'TRANSFORMATION', 'FUNCTION']),
  source: MappingSourceFieldSchema.optional(),
  destination: MappingDestinationFieldSchema,
  transformation: z.string().optional(),
  function: z.string().optional(),
  validations: MappingValidationsSchema.optional(),
});
export type Mapping = z.infer<typeof MappingSchema>;

export const BeforeSchema = z.object({
  id: z.number().int().positive(),
  description: z.string().optional(),
  sql: z.string().min(1),
});
export type Before = z.infer<typeof BeforeSchema>;

export const BronzeStepSchema = z.object({
  id: z.number().int().positive(),
  source: BronzeSourceSchema,
  destination: DestinationSchema,
  mappings: z.array(MappingSchema).default([]),
  before: z.array(BeforeSchema).default([]),
});
export type BronzeStep = z.infer<typeof BronzeStepSchema>;

export const SilverGoldStepSchema = z.object({
  id: z.number().int().positive(),
  source: SilverGoldSourceSchema,
  destination: DestinationSchema,
  mappings: z.array(MappingSchema).default([]),
  before: z.array(BeforeSchema).default([]),
});
export type SilverGoldStep = z.infer<typeof SilverGoldStepSchema>;

export const ChangeEntrySchema = z.object({
  version: z.string().min(1),
  date: z.string().min(1),
  author: z.string().min(1),
  details: z.string().optional(),
});
export type ChangeEntry = z.infer<typeof ChangeEntrySchema>;

export const ProcessSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  lastUpdate: z.string().optional(),
  responsible: z.string().optional(),
  changeHistory: z.array(ChangeEntrySchema).default([]),
  stages: z.object({
    bronze: z.array(BronzeStepSchema).default([]),
    silver: z.array(SilverGoldStepSchema).default([]),
    gold: z.array(SilverGoldStepSchema).default([]),
  }),
});
export type Process = z.infer<typeof ProcessSchema>;

export type StageKey = 'bronze' | 'silver' | 'gold';

export function emptyProcess(): Process {
  return {
    name: 'Nuevo proceso',
    description: '',
    responsible: '',
    changeHistory: [],
    stages: { bronze: [], silver: [], gold: [] },
  };
}
