import { create } from "zustand";
import { persist } from "zustand/middleware";
import { produce } from "immer";
import {
  type Process,
  type Layer,
  type Mapping,
  type AnyStep,
  type BronzeStep,
  type SilverGoldStep,
  blankBronzeStep,
  blankSilverGoldStep,
  blankMapping,
  ProcessSchema,
  emptyProcess,
} from "@/types/process";

type StoreState = {
  process: Process | null;
  activeLayer: Layer;
  selectedStepId: number | null;
  lastSavedAt: number | null;

  // process
  loadProcess: (p: Process) => void;
  clearProcess: () => void;
  newEmpty: (name?: string) => void;
  updateProcessMeta: (patch: Partial<Process>) => void;

  // navigation
  setLayer: (l: Layer) => void;
  selectStep: (id: number | null) => void;

  // steps
  addStep: (layer: Layer) => void;
  removeStep: (layer: Layer, id: number) => void;
  updateStep: (
    layer: Layer,
    id: number,
    patch: (step: AnyStep) => void
  ) => void;

  // mappings
  addMapping: (layer: Layer, stepId: number) => void;
  removeMapping: (layer: Layer, stepId: number, mappingId: number) => void;
  updateMapping: (
    layer: Layer,
    stepId: number,
    mappingId: number,
    patch: (m: Mapping) => void
  ) => void;

  // before hooks
  addBeforeHook: (layer: Layer, stepId: number) => void;
  removeBeforeHook: (layer: Layer, stepId: number, hookId: number) => void;
  updateBeforeHook: (
    layer: Layer,
    stepId: number,
    hookId: number,
    patch: { description?: string; sql?: string }
  ) => void;
};

function nextId(items: { id: number }[]): number {
  return items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
}

// Garantiza la estructura mínima sin perder data desconocida.
// Si el input viene con campos extras, los preservamos tal cual.
function normalizeProcessInput(input: unknown): Process {
  if (!input || typeof input !== "object") {
    throw new Error("El JSON no es un objeto");
  }
  const raw = input as Record<string, unknown>;
  const stagesRaw = (raw.stages as Record<string, unknown> | undefined) ?? {};
  const ensureArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const bronze = ensureArray(stagesRaw.bronze);
  const silver = ensureArray(stagesRaw.silver);
  const gold = ensureArray(stagesRaw.gold);
  // Asegurar arrays internos
  const fixStep = (s: unknown, layer: "bronze" | "silver" | "gold") => {
    if (!s || typeof s !== "object") return s;
    const step = s as Record<string, unknown>;
    if (!Array.isArray(step.mappings)) step.mappings = [];
    if (step.before !== undefined && !Array.isArray(step.before)) {
      step.before = [];
    }
    if (!step.destination || typeof step.destination !== "object") {
      step.destination = { schema: "", table: "" };
    }
    if (!step.source || typeof step.source !== "object") {
      step.source =
        layer === "bronze"
          ? { name: "", type: "TEXT" }
          : { schema: "", table: "" };
    }
    if (typeof step.id !== "number") {
      step.id = 1;
    }
    return step;
  };
  return {
    ...(raw as object),
    name: typeof raw.name === "string" ? raw.name : "Sin nombre",
    description:
      typeof raw.description === "string" ? raw.description : undefined,
    lastUpdate:
      typeof raw.lastUpdate === "string" ? raw.lastUpdate : undefined,
    responsible:
      typeof raw.responsible === "string" ? raw.responsible : undefined,
    changeHistory: Array.isArray(raw.changeHistory)
      ? (raw.changeHistory as Process["changeHistory"])
      : [],
    stages: {
      bronze: bronze.map((s) => fixStep(s, "bronze")) as Process["stages"]["bronze"],
      silver: silver.map((s) => fixStep(s, "silver")) as Process["stages"]["silver"],
      gold: gold.map((s) => fixStep(s, "gold")) as Process["stages"]["gold"],
    },
  } as Process;
}

export const useProcessStore = create<StoreState>()(
  persist(
    (set) => ({
      process: null,
      activeLayer: "bronze",
      selectedStepId: null,
      lastSavedAt: null,

      loadProcess: (p) => {
        const raw = normalizeProcessInput(p);
        // Validación blanda: no strippeamos campos, pero avisamos si algo no encaja.
        const parsed = ProcessSchema.safeParse(raw);
        if (!parsed.success) {
          console.warn(
            "[loadProcess] El JSON tiene desviaciones del schema (se carga igual):",
            parsed.error.issues
          );
        }
        set({
          process: raw as Process,
          activeLayer: "bronze",
          selectedStepId: null,
          lastSavedAt: Date.now(),
        });
      },

      clearProcess: () =>
        set({ process: null, selectedStepId: null, lastSavedAt: null }),

      newEmpty: (name) =>
        set({
          process: emptyProcess(name),
          activeLayer: "bronze",
          selectedStepId: null,
          lastSavedAt: Date.now(),
        }),

      updateProcessMeta: (patch) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            Object.assign(s.process, patch);
            s.lastSavedAt = Date.now();
          })
        ),

      setLayer: (l) => set({ activeLayer: l, selectedStepId: null }),
      selectStep: (id) => set({ selectedStepId: id }),

      addStep: (layer) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const arr = s.process.stages[layer];
            const id = nextId(arr);
            if (layer === "bronze") {
              (arr as BronzeStep[]).push(blankBronzeStep(id));
            } else {
              (arr as SilverGoldStep[]).push(blankSilverGoldStep(id));
            }
            s.selectedStepId = id;
            s.lastSavedAt = Date.now();
          })
        ),

      removeStep: (layer, id) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const arr = s.process.stages[layer];
            const idx = arr.findIndex((x) => x.id === id);
            if (idx >= 0) arr.splice(idx, 1);
            if (s.selectedStepId === id) s.selectedStepId = null;
            s.lastSavedAt = Date.now();
          })
        ),

      updateStep: (layer, id, patch) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const arr = s.process.stages[layer];
            const step = arr.find((x) => x.id === id);
            if (!step) return;
            patch(step as AnyStep);
            s.lastSavedAt = Date.now();
          })
        ),

      addMapping: (layer, stepId) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const arr = s.process.stages[layer];
            const step = arr.find((x) => x.id === stepId);
            if (!step) return;
            step.mappings.push(blankMapping(nextId(step.mappings)));
            s.lastSavedAt = Date.now();
          })
        ),

      removeMapping: (layer, stepId, mappingId) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const step = s.process.stages[layer].find((x) => x.id === stepId);
            if (!step) return;
            const i = step.mappings.findIndex((m) => m.id === mappingId);
            if (i >= 0) step.mappings.splice(i, 1);
            s.lastSavedAt = Date.now();
          })
        ),

      updateMapping: (layer, stepId, mappingId, patch) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const step = s.process.stages[layer].find((x) => x.id === stepId);
            if (!step) return;
            const m = step.mappings.find((x) => x.id === mappingId);
            if (!m) return;
            patch(m);
            s.lastSavedAt = Date.now();
          })
        ),

      addBeforeHook: (layer, stepId) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const step = s.process.stages[layer].find((x) => x.id === stepId);
            if (!step) return;
            const list = step.before ?? (step.before = []);
            list.push({ id: nextId(list), description: "", sql: "" });
            s.lastSavedAt = Date.now();
          })
        ),

      removeBeforeHook: (layer, stepId, hookId) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const step = s.process.stages[layer].find((x) => x.id === stepId);
            if (!step?.before) return;
            const i = step.before.findIndex((h) => h.id === hookId);
            if (i >= 0) step.before.splice(i, 1);
            s.lastSavedAt = Date.now();
          })
        ),

      updateBeforeHook: (layer, stepId, hookId, patch) =>
        set(
          produce((s: StoreState) => {
            if (!s.process) return;
            const step = s.process.stages[layer].find((x) => x.id === stepId);
            if (!step?.before) return;
            const h = step.before.find((x) => x.id === hookId);
            if (!h) return;
            if (patch.description !== undefined) h.description = patch.description;
            if (patch.sql !== undefined) h.sql = patch.sql;
            s.lastSavedAt = Date.now();
          })
        ),
    }),
    {
      name: "artifact-modeler-prototipo05::process",
      version: 1,
      partialize: (s) => ({
        process: s.process,
        activeLayer: s.activeLayer,
      }),
    }
  )
);
