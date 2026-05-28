import { useState, memo } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Table from '@mui/material/Table';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useProcessStore } from '../../store/processStore';
import { useUiStore } from '../../store/uiStore';
import type { StageKey, Mapping } from '../../schema/process';
import { FormSection } from './FormSection';
import { MappingExpressionDialog } from './MappingExpressionDialog';

const TYPE_OPTIONS: { value: Mapping['type']; short: string; label: string }[] = [
  { value: 'DIRECT_MAPPING', short: 'DM', label: 'Asignación directa' },
  { value: 'TRANSFORMATION', short: 'TX', label: 'Transformación' },
  { value: 'FUNCTION', short: 'FN', label: 'Función' },
];

const CELL_SX = {
  py: 0.25,
  px: 0.5,
  borderRight: '1px solid',
  borderColor: 'divider',
};
const HEAD_SX = {
  ...CELL_SX,
  bgcolor: 'background.paper',
  fontWeight: 600,
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 0.3,
  whiteSpace: 'nowrap',
};
const GROUP_HEAD_SX = {
  ...HEAD_SX,
  textAlign: 'center' as const,
  bgcolor: 'action.hover',
};

const INPUT_PROPS = { sx: { fontFamily: 'monospace', fontSize: 12 }, fullWidth: true };

function TextCell({
  value,
  onChange,
  width,
}: {
  value: string;
  onChange: (next: string) => void;
  width?: number;
}) {
  return (
    <TextField
      variant="standard"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      InputProps={INPUT_PROPS}
      sx={{ minWidth: width, '& input': { py: 0.5 } }}
    />
  );
}

function NumberCell({
  value,
  onChange,
  width = 80,
}: {
  value: number | undefined;
  onChange: (next: number | undefined) => void;
  width?: number;
}) {
  return (
    <TextField
      variant="standard"
      type="number"
      value={value ?? ''}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === '' ? undefined : Number(v));
      }}
      InputProps={INPUT_PROPS}
      sx={{ width, '& input': { py: 0.5 } }}
    />
  );
}

function CheckCell({
  value,
  onChange,
}: {
  value: boolean | undefined;
  onChange: (next: boolean) => void;
}) {
  return (
    <Checkbox
      size="small"
      checked={value ?? false}
      onChange={(e) => onChange(e.target.checked)}
      sx={{ p: 0.25 }}
    />
  );
}

interface RowProps {
  mapping: Mapping;
  stage: StageKey;
  stepId: number;
  onEditExpression: (mappingId: number) => void;
  onOpenDetail: (mappingId: number) => void;
}

const Row = memo(function Row({
  mapping: m,
  stage,
  stepId,
  onEditExpression,
  onOpenDetail,
}: RowProps) {
  const update = useProcessStore((s) => s.updateMapping);
  const deleteMapping = useProcessStore((s) => s.deleteMapping);
  const setM = (updater: (d: Mapping) => void) => update(stage, stepId, m.id, updater);
  const isBronze = stage === 'bronze';
  const hasExpression = m.type !== 'DIRECT_MAPPING';

  const expressionPreview =
    m.type === 'FUNCTION'
      ? m.function || '(función vacía)'
      : m.transformation || '(transformación vacía)';

  return (
    <TableRow hover>
      {/* # */}
      <TableCell sx={{ ...CELL_SX, fontFamily: 'monospace', fontSize: 12, textAlign: 'center' }}>
        {m.id}
      </TableCell>

      {/* Origen */}
      <TableCell sx={CELL_SX}>
        <TextCell
          value={m.source?.field ?? ''}
          onChange={(v) =>
            setM((d) => {
              d.source = { ...(d.source ?? { field: '' }), field: v };
            })
          }
          width={140}
        />
      </TableCell>
      <TableCell sx={CELL_SX}>
        <TextCell
          value={m.source?.type ?? ''}
          onChange={(v) =>
            setM((d) => {
              d.source = { ...(d.source ?? { field: '' }), type: v };
            })
          }
          width={110}
        />
      </TableCell>

      {isBronze && (
        <>
          <TableCell sx={CELL_SX}>
            <NumberCell
              value={m.source?.length}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), length: v };
                })
              }
            />
          </TableCell>
          <TableCell sx={CELL_SX}>
            <NumberCell
              value={m.source?.indexStart}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), indexStart: v };
                })
              }
            />
          </TableCell>
          <TableCell sx={CELL_SX}>
            <NumberCell
              value={m.source?.indexEnd}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), indexEnd: v };
                })
              }
            />
          </TableCell>
          <TableCell sx={CELL_SX}>
            <NumberCell
              value={m.source?.number}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), number: v };
                })
              }
            />
          </TableCell>
          <TableCell sx={CELL_SX}>
            <TextCell
              value={m.source?.description ?? ''}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), description: v };
                })
              }
              width={160}
            />
          </TableCell>
          <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
            <CheckCell
              value={m.source?.isMultibyte}
              onChange={(v) =>
                setM((d) => {
                  d.source = { ...(d.source ?? { field: '' }), isMultibyte: v };
                })
              }
            />
          </TableCell>
        </>
      )}

      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.source?.nullable}
          onChange={(v) =>
            setM((d) => {
              d.source = { ...(d.source ?? { field: '' }), nullable: v };
            })
          }
        />
      </TableCell>
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.source?.isKey}
          onChange={(v) =>
            setM((d) => {
              d.source = { ...(d.source ?? { field: '' }), isKey: v };
            })
          }
        />
      </TableCell>

      {/* Tipo de transformación (select + icono Editar inline) */}
      <TableCell sx={CELL_SX}>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <Select
            variant="standard"
            value={m.type}
            onChange={(e) => setM((d) => void (d.type = e.target.value as Mapping['type']))}
            sx={{ fontSize: 12, fontFamily: 'monospace', minWidth: 60, flexGrow: 1 }}
            disableUnderline
          >
            {TYPE_OPTIONS.map((t) => (
              <MenuItem key={t.value} value={t.value} sx={{ fontSize: 12 }}>
                {t.short} · {t.label}
              </MenuItem>
            ))}
          </Select>
          {hasExpression ? (
            <Tooltip title={`Editar — ${expressionPreview}`}>
              <IconButton
                size="small"
                onClick={() => onEditExpression(m.id)}
                sx={{ p: 0.25 }}
              >
                <EditOutlinedIcon fontSize="inherit" />
              </IconButton>
            </Tooltip>
          ) : (
            <Box sx={{ width: 22 }} />
          )}
        </Stack>
      </TableCell>

      {/* Destino */}
      <TableCell sx={CELL_SX}>
        <TextCell
          value={m.destination.field}
          onChange={(v) => setM((d) => void (d.destination.field = v))}
          width={160}
        />
      </TableCell>
      <TableCell sx={CELL_SX}>
        <TextCell
          value={m.destination.type ?? ''}
          onChange={(v) => setM((d) => void (d.destination.type = v))}
          width={110}
        />
      </TableCell>
      <TableCell sx={CELL_SX}>
        <TextCell
          value={m.destination.description ?? ''}
          onChange={(v) => setM((d) => void (d.destination.description = v))}
          width={160}
        />
      </TableCell>
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.destination.nullable}
          onChange={(v) => setM((d) => void (d.destination.nullable = v))}
        />
      </TableCell>
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.destination.isKey}
          onChange={(v) => setM((d) => void (d.destination.isKey = v))}
        />
      </TableCell>

      {/* Validaciones */}
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.validations?.format}
          onChange={(v) =>
            setM((d) => {
              d.validations = { ...(d.validations ?? {}), format: v };
            })
          }
        />
      </TableCell>
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.validations?.nullOrEmpty}
          onChange={(v) =>
            setM((d) => {
              d.validations = { ...(d.validations ?? {}), nullOrEmpty: v };
            })
          }
        />
      </TableCell>
      <TableCell sx={{ ...CELL_SX, textAlign: 'center' }}>
        <CheckCell
          value={m.validations?.validCode}
          onChange={(v) =>
            setM((d) => {
              d.validations = { ...(d.validations ?? {}), validCode: v };
            })
          }
        />
      </TableCell>

      {/* Acciones */}
      <TableCell sx={{ ...CELL_SX, whiteSpace: 'nowrap', textAlign: 'center', borderRight: 0 }}>
        <Tooltip title="Ver detalle (form completo)">
          <IconButton size="small" onClick={() => onOpenDetail(m.id)}>
            <OpenInNewIcon fontSize="inherit" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Eliminar">
          <IconButton
            size="small"
            color="error"
            onClick={() => deleteMapping(stage, stepId, m.id)}
          >
            <DeleteOutlineIcon fontSize="inherit" />
          </IconButton>
        </Tooltip>
      </TableCell>
    </TableRow>
  );
});

export function MappingsSpreadsheet({
  stage,
  stepId,
}: {
  stage: StageKey;
  stepId: number;
}) {
  const step = useProcessStore((s) => s.process.stages[stage].find((x) => x.id === stepId));
  const addMapping = useProcessStore((s) => s.addMapping);
  const setSelection = useUiStore((s) => s.setSelection);

  const [expressionMappingId, setExpressionMappingId] = useState<number | null>(null);
  const isBronze = stage === 'bronze';

  if (!step) return null;

  const handleEditExpression = (mappingId: number) => setExpressionMappingId(mappingId);
  const handleOpenDetail = (mappingId: number) =>
    setSelection({ kind: 'mapping', stage, stepId, mappingId });

  // Origen sub-cols: field, type, [length, idxStart, idxEnd, number, description, isMultibyte], nullable, isKey
  const origenColCount = isBronze ? 10 : 4;

  return (
    <FormSection
      title={`Mappings · paso ${step.id}`}
      subtitle={`${step.mappings.length} configurados en ${stage}. Edición masiva.`}
      action={
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => addMapping(stage, stepId)}
        >
          Nuevo mapping
        </Button>
      }
    >
      {step.mappings.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" sx={{ opacity: 0.6 }}>
            Sin mappings. Agregá uno para empezar.
          </Typography>
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
          <TableContainer sx={{ maxHeight: 'calc(100vh - 260px)' }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell rowSpan={2} sx={{ ...HEAD_SX, textAlign: 'center' }}>
                    #
                  </TableCell>
                  <TableCell colSpan={origenColCount} sx={GROUP_HEAD_SX}>
                    Origen
                  </TableCell>
                  <TableCell rowSpan={2} sx={{ ...HEAD_SX, minWidth: 200 }}>
                    Tipo de transformación
                  </TableCell>
                  <TableCell colSpan={5} sx={GROUP_HEAD_SX}>
                    Destino
                  </TableCell>
                  <TableCell colSpan={3} sx={GROUP_HEAD_SX}>
                    Validaciones
                  </TableCell>
                  <TableCell
                    rowSpan={2}
                    sx={{ ...HEAD_SX, textAlign: 'center', borderRight: 0 }}
                  >
                    Acciones
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={HEAD_SX}>Campo</TableCell>
                  <TableCell sx={HEAD_SX}>Tipo</TableCell>
                  {isBronze && (
                    <>
                      <TableCell sx={HEAD_SX}>Length</TableCell>
                      <TableCell sx={HEAD_SX}>Idx ini</TableCell>
                      <TableCell sx={HEAD_SX}>Idx fin</TableCell>
                      <TableCell sx={HEAD_SX}>N°</TableCell>
                      <TableCell sx={HEAD_SX}>Descripción</TableCell>
                      <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>MB</TableCell>
                    </>
                  )}
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Null</TableCell>
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Key</TableCell>

                  <TableCell sx={HEAD_SX}>Campo</TableCell>
                  <TableCell sx={HEAD_SX}>Tipo</TableCell>
                  <TableCell sx={HEAD_SX}>Descripción</TableCell>
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Null</TableCell>
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Key</TableCell>

                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Format</TableCell>
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Null/∅</TableCell>
                  <TableCell sx={{ ...HEAD_SX, textAlign: 'center' }}>Code</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {step.mappings.map((m) => (
                  <Row
                    key={m.id}
                    mapping={m}
                    stage={stage}
                    stepId={stepId}
                    onEditExpression={handleEditExpression}
                    onOpenDetail={handleOpenDetail}
                  />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Stack
            direction="row"
            sx={{
              p: 1,
              borderTop: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            }}
            spacing={1}
          >
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => addMapping(stage, stepId)}
            >
              Agregar fila
            </Button>
            <Box sx={{ flexGrow: 1 }} />
            <Typography variant="caption" sx={{ opacity: 0.6, alignSelf: 'center' }}>
              {step.mappings.length} mappings · scroll horizontal y vertical
            </Typography>
          </Stack>
        </Paper>
      )}

      {expressionMappingId != null && (
        <MappingExpressionDialog
          open={expressionMappingId != null}
          onClose={() => setExpressionMappingId(null)}
          stage={stage}
          stepId={stepId}
          mappingId={expressionMappingId}
        />
      )}
    </FormSection>
  );
}
