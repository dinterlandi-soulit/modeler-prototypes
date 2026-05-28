# Artifact Modeler · Prototipo 06

Spreadsheet-first take on the dbt artifact modeler.

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS + shadcn-style components (Radix primitives)
- TanStack Table (headless) con renderer propio
- Zustand + Immer (persist localStorage)
- Shiki para highlight de SQL en vivo
- JSZip para descarga del bundle dbt

## Levantar local

```powershell
npm install
npm run dev
```

Por defecto sirve en http://localhost:5176

## Estructura

```
src/
├── App.tsx                  # Welcome vs Workspace
├── main.tsx
├── index.css                # Tailwind directives + tokens
├── domain/                  # Tipos del estado (Process, Step, Mapping...)
├── store/                   # Zustand stores (process, ui)
├── lib/                     # Helpers (cn, dsl→sql, export)
└── components/
    ├── Welcome.tsx
    ├── Workspace.tsx
    ├── Header.tsx
    ├── StepTabs.tsx
    ├── StepView.tsx         # Sub-tabs: Mappings | Source | Destination
    ├── MappingsGrid.tsx
    ├── SchemaGrid.tsx
    ├── SqlPanel.tsx
    ├── TransformationDialog.tsx
    └── ui/                  # Componentes shadcn-style (Button, Dialog, ...)
```
