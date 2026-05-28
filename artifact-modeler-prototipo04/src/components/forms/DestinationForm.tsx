import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import { useProcessStore } from '../../store/processStore';
import type { StageKey } from '../../schema/process';
import { FormSection } from './FormSection';

export function DestinationForm({
  stage,
  stepId,
}: {
  stage: StageKey;
  stepId: number;
}) {
  const step = useProcessStore((s) =>
    s.process.stages[stage].find((x) => x.id === stepId),
  );
  const updateStep = useProcessStore((s) => s.updateStep);
  if (!step) return null;

  const d = step.destination;

  return (
    <FormSection title="Destino" subtitle="Tabla de salida del paso. Para Silver/Gold define el modelo dbt.">
      <Stack spacing={2}>
        <Stack direction="row" spacing={2}>
          <TextField
            label="Schema"
            value={d.schema}
            onChange={(e) =>
              updateStep(stage, stepId, (s) => void (s.destination.schema = e.target.value))
            }
          />
          <TextField
            label="Tabla"
            value={d.table}
            onChange={(e) =>
              updateStep(stage, stepId, (s) => void (s.destination.table = e.target.value))
            }
          />
        </Stack>
        <TextField
          label="Descripción del destino (diferido)"
          value={d.description ?? ''}
          onChange={(e) =>
            updateStep(stage, stepId, (s) => void (s.destination.description = e.target.value))
          }
          helperText="Campo diferido — no afecta los artefactos generados todavía."
        />

        {stage !== 'bronze' && (
          <TextField
            select
            label="Materialización (diferido)"
            sx={{ maxWidth: 280 }}
            value={d.materialized ?? ''}
            onChange={(e) =>
              updateStep(stage, stepId, (s) => {
                const v = e.target.value;
                s.destination.materialized = v
                  ? (v as 'table' | 'view' | 'incremental')
                  : undefined;
              })
            }
            helperText="Diferido — el generador usa 'table' por defecto."
          >
            <MenuItem value="">(por defecto)</MenuItem>
            <MenuItem value="table">table</MenuItem>
            <MenuItem value="view">view</MenuItem>
            <MenuItem value="incremental">incremental</MenuItem>
          </TextField>
        )}

        <Alert severity="info" variant="outlined">
          Distribution key, sort key y encode son específicos de Redshift y se preservan en el JSON
          spec, pero no se emiten en los artefactos dbt por ahora.
        </Alert>

        <Stack direction="row" spacing={2}>
          <TextField
            label="Distribution key"
            value={d.distributionKey ?? ''}
            onChange={(e) =>
              updateStep(
                stage,
                stepId,
                (s) => void (s.destination.distributionKey = e.target.value),
              )
            }
          />
          <TextField
            label="Sort key"
            value={d.sortKey ?? ''}
            onChange={(e) =>
              updateStep(stage, stepId, (s) => void (s.destination.sortKey = e.target.value))
            }
          />
          <TextField
            label="Encode"
            sx={{ maxWidth: 160 }}
            value={d.encode ?? ''}
            onChange={(e) =>
              updateStep(stage, stepId, (s) => void (s.destination.encode = e.target.value))
            }
          />
        </Stack>
      </Stack>
    </FormSection>
  );
}
