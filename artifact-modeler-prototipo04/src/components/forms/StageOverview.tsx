import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import AddIcon from '@mui/icons-material/Add';
import { useProcessStore } from '../../store/processStore';
import { useUiStore } from '../../store/uiStore';
import type { StageKey } from '../../schema/process';
import { FormSection } from './FormSection';

const STAGE_INFO: Record<StageKey, { title: string; subtitle: string }> = {
  bronze: {
    title: 'Bronze · Incoming / RAW',
    subtitle: 'Datos crudos del origen. Sin transformar. En Redshift (DB stg_*).',
  },
  silver: {
    title: 'Silver · Intermediate / Staging',
    subtitle: 'Limpieza y conformado. Modelos intermedios sobre Bronze.',
  },
  gold: {
    title: 'Gold · Marts',
    subtitle: 'Modelos finales: facts, dims, lookups. Output del flujo dbt.',
  },
};

export function StageOverview({ stage }: { stage: StageKey }) {
  const steps = useProcessStore((s) => s.process.stages[stage]);
  const addStep = useProcessStore((s) => s.addStep);
  const setSelection = useUiStore((s) => s.setSelection);
  const info = STAGE_INFO[stage];

  return (
    <FormSection
      title={info.title}
      subtitle={info.subtitle}
      action={
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            const id = addStep(stage);
            setSelection({ kind: 'step', stage, stepId: id });
          }}
        >
          Nuevo paso
        </Button>
      }
    >
      {steps.length === 0 ? (
        <Typography variant="body2" sx={{ opacity: 0.6 }}>
          No hay pasos en esta etapa.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {steps.map((step) => {
            const isBronze = stage === 'bronze';
            const sourceLabel = isBronze
              ? (step.source as { name?: string }).name || '(origen sin nombre)'
              : `${(step.source as { schema?: string; table?: string }).schema ?? ''}.${(step.source as { schema?: string; table?: string }).table ?? ''}`;
            return (
              <Paper
                key={step.id}
                variant="outlined"
                sx={{ p: 1.5, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                onClick={() => setSelection({ kind: 'step', stage, stepId: step.id })}
              >
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: 1,
                      bgcolor: 'action.selected',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 600,
                    }}
                  >
                    {step.id}
                  </Box>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {step.destination.schema}.{step.destination.table || '(destino sin nombre)'}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.6 }}>
                      ← {sourceLabel}
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ opacity: 0.6 }}>
                    {step.mappings.length} mappings · {step.before.length} pre-condiciones
                  </Typography>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </FormSection>
  );
}
