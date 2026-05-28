import { useMemo } from 'react';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

interface Preset {
  value: string;
  label: string;
  sqlPreview: string;
}

const PRESETS: Preset[] = [
  { value: 'ODATE fecha del proceso', label: 'ODATE — fecha del proceso', sqlPreview: 'CURRENT_DATE' },
  { value: 'CURRENT_DATE', label: 'CURRENT_DATE', sqlPreview: 'CURRENT_DATE' },
  { value: 'CURRENT_TIMESTAMP', label: 'CURRENT_TIMESTAMP', sqlPreview: 'CURRENT_TIMESTAMP' },
  { value: 'CURRENT_USER', label: 'CURRENT_USER', sqlPreview: 'CURRENT_USER' },
  { value: 'GETDATE()', label: 'GETDATE()', sqlPreview: 'GETDATE()' },
  { value: 'SYSDATE', label: 'SYSDATE', sqlPreview: 'SYSDATE' },
  { value: '__CUSTOM__', label: 'Personalizada (escribir libre)', sqlPreview: '' },
];

function detectPreset(value: string): string {
  const v = (value ?? '').trim();
  if (!v) return PRESETS[0].value;
  const exact = PRESETS.find((p) => p.value !== '__CUSTOM__' && p.value === v);
  if (exact) return exact.value;
  return '__CUSTOM__';
}

export function FunctionEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const preset = detectPreset(value);
  const sqlPreview = useMemo(() => {
    const p = PRESETS.find((x) => x.value === preset);
    if (!p || p.value === '__CUSTOM__') return value;
    return p.sqlPreview;
  }, [preset, value]);

  return (
    <Stack spacing={2}>
      <TextField
        select
        label="Función"
        value={preset}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '__CUSTOM__') {
            // mantener valor actual si no estaba en presets
            if (!value || PRESETS.some((p) => p.value === value)) {
              onChange('');
            }
          } else {
            onChange(v);
          }
        }}
      >
        {PRESETS.map((p) => (
          <MenuItem key={p.value} value={p.value}>
            {p.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        label="Expresión / token"
        multiline
        minRows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ej: ODATE fecha del proceso, CURRENT_DATE, GETDATE()"
        InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }}
      />

      <Box>
        <Typography variant="caption" sx={{ opacity: 0.7 }}>
          Se inyecta literal en el SELECT (sin traducción adicional):
        </Typography>
        <Box
          sx={{
            mt: 0.5,
            p: 1.5,
            bgcolor: 'action.hover',
            borderRadius: 1,
            fontFamily: 'monospace',
            fontSize: 13,
            whiteSpace: 'pre-wrap',
            minHeight: 40,
          }}
        >
          {sqlPreview || <span style={{ opacity: 0.5 }}>(vacío)</span>}
        </Box>
      </Box>
    </Stack>
  );
}
