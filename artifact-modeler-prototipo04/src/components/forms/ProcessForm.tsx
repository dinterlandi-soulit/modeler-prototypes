import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useProcessStore } from '../../store/processStore';
import { FormSection } from './FormSection';

export function ProcessForm() {
  const p = useProcessStore((s) => s.process);
  const update = useProcessStore((s) => s.updateProcessMeta);

  return (
    <>
      <FormSection title="Proceso" subtitle="Metadatos generales del proceso de mapeo.">
        <Stack spacing={2}>
          <TextField
            label="Nombre"
            value={p.name}
            onChange={(e) => update((d) => void (d.name = e.target.value))}
          />
          <TextField
            label="Descripción"
            multiline
            minRows={2}
            value={p.description ?? ''}
            onChange={(e) => update((d) => void (d.description = e.target.value))}
          />
          <Stack direction="row" spacing={2}>
            <TextField
              label="Responsable"
              value={p.responsible ?? ''}
              onChange={(e) => update((d) => void (d.responsible = e.target.value))}
            />
            <TextField
              label="Última actualización"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={p.lastUpdate ?? ''}
              onChange={(e) => update((d) => void (d.lastUpdate = e.target.value))}
            />
          </Stack>
        </Stack>
      </FormSection>

      <FormSection
        title="Historial de cambios"
        action={
          <Button
            startIcon={<AddIcon />}
            onClick={() =>
              update((d) => {
                d.changeHistory.push({
                  version: '',
                  date: new Date().toISOString().slice(0, 10),
                  author: '',
                  details: '',
                });
              })
            }
          >
            Agregar
          </Button>
        }
      >
        <Stack spacing={1.5}>
          {p.changeHistory.length === 0 && (
            <Typography variant="body2" sx={{ opacity: 0.6 }}>
              Sin entradas todavía.
            </Typography>
          )}
          {p.changeHistory.map((ch, idx) => (
            <Paper key={idx} variant="outlined" sx={{ p: 2 }}>
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <Stack direction="row" spacing={1} sx={{ flexGrow: 1 }}>
                  <TextField
                    label="Versión"
                    sx={{ maxWidth: 120 }}
                    value={ch.version}
                    onChange={(e) =>
                      update((d) => void (d.changeHistory[idx].version = e.target.value))
                    }
                  />
                  <TextField
                    label="Fecha"
                    type="date"
                    sx={{ maxWidth: 180 }}
                    InputLabelProps={{ shrink: true }}
                    value={ch.date}
                    onChange={(e) =>
                      update((d) => void (d.changeHistory[idx].date = e.target.value))
                    }
                  />
                  <TextField
                    label="Autor"
                    value={ch.author}
                    onChange={(e) =>
                      update((d) => void (d.changeHistory[idx].author = e.target.value))
                    }
                  />
                </Stack>
                <IconButton
                  color="error"
                  onClick={() =>
                    update((d) => {
                      d.changeHistory.splice(idx, 1);
                    })
                  }
                >
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
              <Box sx={{ mt: 1.5 }}>
                <TextField
                  label="Detalles"
                  multiline
                  minRows={2}
                  value={ch.details ?? ''}
                  onChange={(e) =>
                    update((d) => void (d.changeHistory[idx].details = e.target.value))
                  }
                />
              </Box>
            </Paper>
          ))}
        </Stack>
      </FormSection>
    </>
  );
}
