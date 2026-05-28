import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import { useProcessStore } from '../../store/processStore';
import type { StageKey, Mapping } from '../../schema/process';
import { FormSection } from './FormSection';
import { TransformationEditor } from './TransformationEditor';

export function MappingForm({
  stage,
  stepId,
  mappingId,
}: {
  stage: StageKey;
  stepId: number;
  mappingId: number;
}) {
  const mapping = useProcessStore((s) => {
    const step = s.process.stages[stage].find((x) => x.id === stepId);
    return step?.mappings.find((m) => m.id === mappingId);
  });
  const update = useProcessStore((s) => s.updateMapping);
  if (!mapping) return null;

  const setMapping = (updater: (d: Mapping) => void) =>
    update(stage, stepId, mappingId, updater);

  const isBronze = stage === 'bronze';

  return (
    <FormSection
      title={`Mapping ${mapping.id}`}
      subtitle={`${stage} · paso ${stepId} · ${mapping.destination.field || '(destino sin nombre)'}`}
    >
      <Stack spacing={2.5}>
        <TextField
          select
          label="Tipo de mapping"
          value={mapping.type}
          onChange={(e) =>
            setMapping((d) => {
              d.type = e.target.value as Mapping['type'];
            })
          }
          sx={{ maxWidth: 320 }}
        >
          <MenuItem value="DIRECT_MAPPING">Asignación directa</MenuItem>
          <MenuItem value="TRANSFORMATION">Transformación (DSL)</MenuItem>
          <MenuItem value="FUNCTION">Función (sin columna origen)</MenuItem>
        </TextField>

        {mapping.type !== 'FUNCTION' && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Origen
            </Typography>
            <Stack spacing={2}>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Campo origen"
                  value={mapping.source?.field ?? ''}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.source = { ...(d.source ?? { field: '' }), field: e.target.value };
                    })
                  }
                />
                <TextField
                  label="Tipo origen"
                  value={mapping.source?.type ?? ''}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.source = { ...(d.source ?? { field: '' }), type: e.target.value };
                    })
                  }
                />
                <TextField
                  label="Longitud"
                  type="number"
                  sx={{ maxWidth: 120 }}
                  value={mapping.source?.length ?? ''}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.source = {
                        ...(d.source ?? { field: '' }),
                        length: e.target.value ? Number(e.target.value) : undefined,
                      };
                    })
                  }
                />
              </Stack>

              {isBronze && (
                <Stack direction="row" spacing={2}>
                  <TextField
                    label="Índice inicio (fixed)"
                    type="number"
                    value={mapping.source?.indexStart ?? ''}
                    onChange={(e) =>
                      setMapping((d) => {
                        d.source = {
                          ...(d.source ?? { field: '' }),
                          indexStart: e.target.value ? Number(e.target.value) : undefined,
                        };
                      })
                    }
                  />
                  <TextField
                    label="Índice fin (fixed)"
                    type="number"
                    value={mapping.source?.indexEnd ?? ''}
                    onChange={(e) =>
                      setMapping((d) => {
                        d.source = {
                          ...(d.source ?? { field: '' }),
                          indexEnd: e.target.value ? Number(e.target.value) : undefined,
                        };
                      })
                    }
                  />
                  <TextField
                    label="Número (delimited)"
                    type="number"
                    value={mapping.source?.number ?? ''}
                    onChange={(e) =>
                      setMapping((d) => {
                        d.source = {
                          ...(d.source ?? { field: '' }),
                          number: e.target.value ? Number(e.target.value) : undefined,
                        };
                      })
                    }
                  />
                </Stack>
              )}

              <TextField
                label="Descripción"
                value={mapping.source?.description ?? ''}
                onChange={(e) =>
                  setMapping((d) => {
                    d.source = { ...(d.source ?? { field: '' }), description: e.target.value };
                  })
                }
              />

              <Stack direction="row" spacing={3}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={mapping.source?.nullable ?? false}
                      onChange={(e) =>
                        setMapping((d) => {
                          d.source = {
                            ...(d.source ?? { field: '' }),
                            nullable: e.target.checked,
                          };
                        })
                      }
                    />
                  }
                  label="Nullable"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={mapping.source?.isKey ?? false}
                      onChange={(e) =>
                        setMapping((d) => {
                          d.source = {
                            ...(d.source ?? { field: '' }),
                            isKey: e.target.checked,
                          };
                        })
                      }
                    />
                  }
                  label="Es clave"
                />
                {isBronze && (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={mapping.source?.isMultibyte ?? false}
                        onChange={(e) =>
                          setMapping((d) => {
                            d.source = {
                              ...(d.source ?? { field: '' }),
                              isMultibyte: e.target.checked,
                            };
                          })
                        }
                      />
                    }
                    label="Multibyte"
                  />
                )}
              </Stack>
            </Stack>
          </Paper>
        )}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            Destino
          </Typography>
          <Stack spacing={2}>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Campo destino"
                value={mapping.destination.field}
                onChange={(e) =>
                  setMapping((d) => void (d.destination.field = e.target.value))
                }
              />
              <TextField
                label="Tipo destino"
                value={mapping.destination.type ?? ''}
                onChange={(e) =>
                  setMapping((d) => void (d.destination.type = e.target.value))
                }
              />
            </Stack>
            <TextField
              label="Descripción del campo destino (diferido)"
              value={mapping.destination.description ?? ''}
              onChange={(e) =>
                setMapping((d) => void (d.destination.description = e.target.value))
              }
              helperText="Campo diferido — no afecta el schema.yml generado todavía."
            />
            <Stack direction="row" spacing={3}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={mapping.destination.nullable ?? false}
                    onChange={(e) =>
                      setMapping((d) => void (d.destination.nullable = e.target.checked))
                    }
                  />
                }
                label="Nullable"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={mapping.destination.isKey ?? false}
                    onChange={(e) =>
                      setMapping((d) => void (d.destination.isKey = e.target.checked))
                    }
                  />
                }
                label="Es clave"
              />
            </Stack>
          </Stack>
        </Paper>

        {mapping.type === 'FUNCTION' && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Función
            </Typography>
            <TextField
              label="Expresión / nombre de función"
              placeholder="ej: ODATE fecha del proceso"
              value={mapping.function ?? ''}
              onChange={(e) => setMapping((d) => void (d.function = e.target.value))}
              InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }}
            />
          </Paper>
        )}

        {mapping.type === 'TRANSFORMATION' && (
          <>
            <Divider textAlign="left">
              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                Transformación
              </Typography>
            </Divider>
            <TransformationEditor
              value={mapping.transformation ?? ''}
              onChange={(next) => setMapping((d) => void (d.transformation = next))}
              sourceField={mapping.source?.field}
            />
          </>
        )}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Validaciones
          </Typography>
          <Stack direction="row" spacing={3}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={mapping.validations?.format ?? false}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.validations = { ...(d.validations ?? {}), format: e.target.checked };
                    })
                  }
                />
              }
              label="Validar formato"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={mapping.validations?.nullOrEmpty ?? false}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.validations = {
                        ...(d.validations ?? {}),
                        nullOrEmpty: e.target.checked,
                      };
                    })
                  }
                />
              }
              label="Validar null/empty"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={mapping.validations?.validCode ?? false}
                  onChange={(e) =>
                    setMapping((d) => {
                      d.validations = {
                        ...(d.validations ?? {}),
                        validCode: e.target.checked,
                      };
                    })
                  }
                />
              }
              label="Validar código (diferido)"
            />
          </Stack>
        </Paper>
      </Stack>
    </FormSection>
  );
}
