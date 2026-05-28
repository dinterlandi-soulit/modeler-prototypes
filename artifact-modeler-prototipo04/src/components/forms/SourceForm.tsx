import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { useProcessStore } from '../../store/processStore';
import type { StageKey, BronzeStep, SilverGoldStep } from '../../schema/process';
import { FormSection } from './FormSection';

export function SourceForm({ stage, stepId }: { stage: StageKey; stepId: number }) {
  return stage === 'bronze' ? (
    <BronzeSourceForm stepId={stepId} />
  ) : (
    <SilverGoldSourceForm stage={stage} stepId={stepId} />
  );
}

function BronzeSourceForm({ stepId }: { stepId: number }) {
  const step = useProcessStore((s) =>
    s.process.stages.bronze.find((x) => x.id === stepId),
  ) as BronzeStep | undefined;
  const updateStep = useProcessStore((s) => s.updateStep);
  if (!step) return null;

  const src = step.source;
  const type = src.type;

  return (
    <FormSection
      title="Origen · Bronze"
      subtitle="Archivo TXT, base de datos o binario que alimenta esta tabla Bronze. La ingesta crudo→Bronze está fuera del scope dbt."
    >
      <Stack spacing={2}>
        <Stack direction="row" spacing={2}>
          <TextField
            label="Nombre"
            value={src.name}
            onChange={(e) =>
              updateStep('bronze', stepId, (d) => void (d.source.name = e.target.value))
            }
          />
          <TextField
            label="Sistema"
            value={src.system ?? ''}
            onChange={(e) =>
              updateStep('bronze', stepId, (d) => void (d.source.system = e.target.value))
            }
          />
          <TextField
            select
            label="Tipo"
            value={type}
            onChange={(e) =>
              updateStep('bronze', stepId, (d) => {
                d.source.type = e.target.value as 'TEXT' | 'DATABASE' | 'BINARY';
              })
            }
            sx={{ maxWidth: 180 }}
          >
            <MenuItem value="TEXT">TEXT</MenuItem>
            <MenuItem value="DATABASE">DATABASE</MenuItem>
            <MenuItem value="BINARY">BINARY</MenuItem>
          </TextField>
        </Stack>
        <TextField
          label="Descripción"
          multiline
          minRows={2}
          value={src.description ?? ''}
          onChange={(e) =>
            updateStep('bronze', stepId, (d) => void (d.source.description = e.target.value))
          }
        />
        <TextField
          label="Contacto"
          value={src.contact ?? ''}
          onChange={(e) =>
            updateStep('bronze', stepId, (d) => void (d.source.contact = e.target.value))
          }
        />

        {type === 'TEXT' && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Archivo de texto
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Descripción del archivo"
                value={src.text?.description ?? ''}
                onChange={(e) =>
                  updateStep('bronze', stepId, (d) => {
                    d.source.text = { ...(d.source.text ?? {}), description: e.target.value };
                  })
                }
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Servidor"
                  value={src.text?.server ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = { ...(d.source.text ?? {}), server: e.target.value };
                    })
                  }
                />
                <TextField
                  label="Path"
                  value={src.text?.path ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = { ...(d.source.text ?? {}), path: e.target.value };
                    })
                  }
                />
              </Stack>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Archivo"
                  value={src.text?.file ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = { ...(d.source.text ?? {}), file: e.target.value };
                    })
                  }
                />
                <TextField
                  label="Extensión"
                  value={src.text?.fileType ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = { ...(d.source.text ?? {}), fileType: e.target.value };
                    })
                  }
                />
                <TextField
                  select
                  label="Tipo de registro"
                  value={src.text?.recordType ?? 'Fixed Width'}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = {
                        ...(d.source.text ?? {}),
                        recordType: e.target.value as 'Fixed Width' | 'Delimited',
                      };
                    })
                  }
                >
                  <MenuItem value="Fixed Width">Fixed Width</MenuItem>
                  <MenuItem value="Delimited">Delimited</MenuItem>
                </TextField>
              </Stack>
              {src.text?.recordType === 'Delimited' && (
                <TextField
                  label="Delimitador"
                  sx={{ maxWidth: 200 }}
                  value={src.text?.delimiter ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = { ...(d.source.text ?? {}), delimiter: e.target.value };
                    })
                  }
                />
              )}
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Líneas de header"
                  type="number"
                  value={src.text?.headerLines ?? 0}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = {
                        ...(d.source.text ?? {}),
                        headerLines: Number(e.target.value),
                      };
                    })
                  }
                />
                <TextField
                  label="Líneas de footer"
                  type="number"
                  value={src.text?.footerLines ?? 0}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = {
                        ...(d.source.text ?? {}),
                        footerLines: Number(e.target.value),
                      };
                    })
                  }
                />
                <TextField
                  label="Frecuencia"
                  value={src.text?.frequency ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.text = {
                        ...(d.source.text ?? {}),
                        frequency: e.target.value,
                      };
                    })
                  }
                />
              </Stack>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={src.text?.containsFieldTitles ?? false}
                    onChange={(e) =>
                      updateStep('bronze', stepId, (d) => {
                        d.source.text = {
                          ...(d.source.text ?? {}),
                          containsFieldTitles: e.target.checked,
                        };
                      })
                    }
                  />
                }
                label="El archivo trae títulos de campos en el header"
              />
            </Stack>
          </Paper>
        )}

        {type === 'DATABASE' && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Base de datos
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Descripción"
                value={src.database?.description ?? ''}
                onChange={(e) =>
                  updateStep('bronze', stepId, (d) => {
                    d.source.database = {
                      ...(d.source.database ?? {}),
                      description: e.target.value,
                    };
                  })
                }
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Servidor"
                  value={src.database?.server ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.database = {
                        ...(d.source.database ?? {}),
                        server: e.target.value,
                      };
                    })
                  }
                />
                <TextField
                  label="Base"
                  value={src.database?.database ?? ''}
                  onChange={(e) =>
                    updateStep('bronze', stepId, (d) => {
                      d.source.database = {
                        ...(d.source.database ?? {}),
                        database: e.target.value,
                      };
                    })
                  }
                />
              </Stack>
            </Stack>
          </Paper>
        )}

        {type === 'BINARY' && (
          <Box sx={{ opacity: 0.6 }}>
            <Typography variant="body2">
              Origen binario: configuración detallada queda fuera del scope dbt.
            </Typography>
          </Box>
        )}
      </Stack>
    </FormSection>
  );
}

function SilverGoldSourceForm({
  stage,
  stepId,
}: {
  stage: 'silver' | 'gold';
  stepId: number;
}) {
  const step = useProcessStore((s) =>
    s.process.stages[stage].find((x) => x.id === stepId),
  ) as SilverGoldStep | undefined;
  const updateStep = useProcessStore((s) => s.updateStep);
  if (!step) return null;

  return (
    <FormSection
      title={`Origen · ${stage === 'silver' ? 'Silver' : 'Gold'}`}
      subtitle="Tabla origen dentro del warehouse (Bronze o Silver). Genera {{ source() }} o {{ ref() }} en el modelo dbt."
    >
      <Stack spacing={2}>
        <Stack direction="row" spacing={2}>
          <TextField
            label="Schema"
            value={step.source.schema}
            onChange={(e) =>
              updateStep(stage, stepId, (d) => void (d.source.schema = e.target.value))
            }
          />
          <TextField
            label="Tabla"
            value={step.source.table}
            onChange={(e) =>
              updateStep(stage, stepId, (d) => void (d.source.table = e.target.value))
            }
          />
        </Stack>
        <TextField
          label="Filtro (WHERE)"
          placeholder="ej: proceso_fc = FechaProceso(ODATE)"
          value={step.source.filter ?? ''}
          onChange={(e) =>
            updateStep(stage, stepId, (d) => void (d.source.filter = e.target.value))
          }
        />
      </Stack>
    </FormSection>
  );
}
