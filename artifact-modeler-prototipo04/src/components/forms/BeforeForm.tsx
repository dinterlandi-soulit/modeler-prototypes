import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useProcessStore } from '../../store/processStore';
import type { StageKey } from '../../schema/process';
import { FormSection } from './FormSection';

export function BeforeForm({ stage, stepId }: { stage: StageKey; stepId: number }) {
  const step = useProcessStore((s) =>
    s.process.stages[stage].find((x) => x.id === stepId),
  );
  const addBefore = useProcessStore((s) => s.addBefore);
  const deleteBefore = useProcessStore((s) => s.deleteBefore);
  const updateBefore = useProcessStore((s) => s.updateBefore);
  if (!step) return null;

  return (
    <FormSection
      title="Pre-condiciones"
      subtitle="SQL que se ejecuta antes del modelo. Se preserva como pre_hook del config() en el .sql generado."
      action={
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => addBefore(stage, stepId)}
        >
          Agregar
        </Button>
      }
    >
      {step.before.length === 0 ? (
        <Typography variant="body2" sx={{ opacity: 0.6 }}>
          Sin pre-condiciones.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {step.before.map((b) => (
            <Paper key={b.id} variant="outlined" sx={{ p: 2 }}>
              <Stack direction="row" alignItems="flex-start" spacing={1}>
                <Stack spacing={1.5} sx={{ flexGrow: 1 }}>
                  <TextField
                    label="Descripción"
                    value={b.description ?? ''}
                    onChange={(e) =>
                      updateBefore(
                        stage,
                        stepId,
                        b.id,
                        (d) => void (d.description = e.target.value),
                      )
                    }
                  />
                  <TextField
                    label="SQL"
                    multiline
                    minRows={3}
                    value={b.sql}
                    onChange={(e) =>
                      updateBefore(stage, stepId, b.id, (d) => void (d.sql = e.target.value))
                    }
                    InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }}
                  />
                </Stack>
                <IconButton
                  color="error"
                  onClick={() => deleteBefore(stage, stepId, b.id)}
                >
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </FormSection>
  );
}
