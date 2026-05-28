import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import {
  buildConditionDsl,
  parseCondition,
  type ParsedCondition,
} from '../../../domain/dsl/condition';

const MONO = { sx: { fontFamily: 'monospace', fontSize: 12 } };

export function SiEntoncesSinoBuilder({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const trimmed = value.trim();
  const parsed = parseCondition(value);
  const isInvalid = !parsed && trimmed.length > 0;

  if (isInvalid) {
    return (
      <Stack spacing={1.5}>
        <Alert severity="warning" variant="outlined">
          El DSL actual no se puede interpretar como Si-Entonces-Sino estructurado.
          Podés editarlo como texto, o limpiar y arrancar con el builder.
        </Alert>
        <TextField
          multiline
          minRows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          InputProps={MONO}
        />
        <Button size="small" variant="outlined" onClick={() => onChange('')} sx={{ alignSelf: 'flex-start' }}>
          Limpiar y usar builder
        </Button>
      </Stack>
    );
  }

  const current: ParsedCondition = parsed ?? { branches: [], elseExpr: '' };
  const update = (next: ParsedCondition) => onChange(buildConditionDsl(next));

  const patchBranch = (
    idx: number,
    p: Partial<{ cond: string; then: string }>,
  ) =>
    update({
      ...current,
      branches: current.branches.map((b, i) => (i === idx ? { ...b, ...p } : b)),
    });

  const addBranch = () =>
    update({
      ...current,
      branches: [...current.branches, { cond: '', then: '' }],
    });

  const removeBranch = (idx: number) =>
    update({
      ...current,
      branches: current.branches.filter((_, i) => i !== idx),
    });

  const patchElse = (v: string) => update({ ...current, elseExpr: v });

  if (current.branches.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{ p: 3, textAlign: 'center', borderStyle: 'dashed', bgcolor: 'action.hover' }}
      >
        <Typography variant="body2" sx={{ opacity: 0.7, mb: 1.5 }}>
          Sin condiciones todavía.
        </Typography>
        <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={addBranch}>
          Si...
        </Button>
      </Paper>
    );
  }

  return (
    <Stack spacing={1.5}>
      {current.branches.map((b, idx) => (
        <Paper key={idx} variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <Typography
              variant="caption"
              sx={{ fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase' }}
            >
              {idx === 0 ? 'Si' : 'Sino si'}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            {current.branches.length > 1 && (
              <IconButton size="small" onClick={() => removeBranch(idx)}>
                <CloseIcon fontSize="inherit" />
              </IconButton>
            )}
          </Box>
          <Stack spacing={1}>
            <TextField
              label="Condición"
              value={b.cond}
              onChange={(e) => patchBranch(idx, { cond: e.target.value })}
              placeholder="CAST(num_clie AS INT) < 1000"
              InputProps={MONO}
            />
            <TextField
              label="Entonces"
              value={b.then}
              onChange={(e) => patchBranch(idx, { then: e.target.value })}
              placeholder="'00000' || num_clie"
              InputProps={MONO}
            />
          </Stack>
        </Paper>
      ))}

      <Box>
        <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={addBranch}>
          Sino si...
        </Button>
      </Box>

      <TextField
        label="Sino (default)"
        helperText="Valor cuando ninguna condición matchea. Si lo dejás vacío, el CASE no emite ELSE (NULL implícito)."
        value={current.elseExpr}
        onChange={(e) => patchElse(e.target.value)}
        placeholder="num_clie"
        InputProps={MONO}
      />
    </Stack>
  );
}
