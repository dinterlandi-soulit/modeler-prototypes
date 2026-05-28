# Artifact Modeler · Prototipo 04

App React frontend-only para modelar procesos dbt de Banco Galicia (Bronze → Silver → Gold) y emitir los artefactos listos para dbt Labs como ZIP.

## Stack

- Vite + React 18 + TypeScript
- MUI Core (Material) + MUI X Tree View
- Zustand (estado) + Zod (validación)
- jszip (empaquetado de salida) + js-yaml (sources.yml / schema.yml)

## Comandos

```powershell
npm install
npm run dev      # http://localhost:5174
npm run build
```

## Estructura

```
src/
├── theme/        ThemeProvider MUI (dark default + light toggle)
├── store/        Zustand: processStore (proceso) + uiStore (selección, tema)
├── schema/       Zod schemas + types derivados
├── domain/
│   ├── dsl/      Traductor DSL español → SQL
│   ├── generators/  jsonSpec, sourcesYml, schemaYml, modelSql
│   └── packager.ts  arma el ZIP
├── components/
│   ├── layout/   AppLayout, HeaderBar
│   ├── explorer/ ProcessTree
│   ├── forms/    Forms contextuales por nodo
│   ├── validation/  ErrorsPanel
│   └── dialogs/  Import / Export / Confirm
└── utils/
```

## Persistencia

- Un único proceso activo en `localStorage` (clave `artifact-modeler-prototipo04:process`).
- Import / Export JSON desde el header.
- Export ZIP con artefactos dbt (estructura espejo de `Banco Galicia/Ejemplo de respuesta/`).

## Estado de implementación

Ver tareas en el repo padre para el alcance global.
