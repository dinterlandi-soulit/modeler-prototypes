# Artifact Modeler — Prototipo 05

App React frontend-only para modelar pipelines dbt (Bronze → Silver → Gold) del Banco Galicia. Reemplaza el flujo legacy Excel + script Python.

## Paradigma

**Notebook editorial monocromático**: cada capa medallion es una tab horizontal; dentro, cada step es una celda con su connection panel / source ref, destino, tabla de mappings con editor inline (form + escape a expresión), pre-hooks y vista previa del artefacto dbt generado en vivo.

## Cómo correr

```powershell
cd "SoulIT/artifact-modeler-prototipo05"
npm install
npm run dev
```

Abre [http://localhost:5175](http://localhost:5175).

## Atajos

| Tecla       | Acción                                  |
| ----------- | --------------------------------------- |
| `⌘K` / `Ctrl+K` | Abrir command palette (buscar tablas upstream) |
| `⌘1` / `⌘2` / `⌘3` | Saltar a Bronze / Silver / Gold |

## Estado y persistencia

- Auto-guardado en `localStorage` (clave `artifact-modeler-prototipo05::process`).
- Importar/Exportar JSON desde la TopBar.
- Exportar artefactos completos como ZIP (sources.yml + marts/*.sql + schema.yml + `<slug>.json`).

## Decisiones de diseño

- **Tipografía**: IBM Plex Sans + IBM Plex Mono + IBM Plex Serif para los headings editoriales. (Nada de Inter/Geist.)
- **Paleta**: papel cálido `#FAFAF7` + tinta cuasi-negra. Hue solo en los chips medallion (bronce/silver/gold desaturados).
- **Layout**: numeral grande en la "canaleta" izquierda de cada step (estilo revista). Tabs con underline 1px tipo Linear.
- **Sin sombras** — depth via 1px borders + contrast.

## Ítems diferidos (visibles, NO exportados)

Marcados con badge `diferido` en la UI; el generador dbt los ignora:

- `destination.materialized` por step (`table`/`view`/`incremental`).
- `destination.description` del table destino.
- `destination.field.description` por mapping.
- `validations.validCode` como objeto con `values: string[]` (hoy es booleano simple).

## Limitaciones conocidas (MVP)

- El traductor DSL → SQL cubre `SI...ENTONCES...SINO`, `Constante = X`, hash/subrogada, y `+` → `||`. No cubre cada caso del Excel real todavía.
- Sin tests automatizados (todo manual via UI por ahora).
- Sin backend; al cerrar la tab perdés el estado salvo que hayas exportado.
