import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { translateDsl } from '../../../domain/dsl/toSql';

export function AdvancedMode({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const { sql, warnings } = translateDsl(value);

  return (
    <Stack spacing={1.5}>
      <TextField
        label="DSL (español)"
        multiline
        minRows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ej: SI CAST(num_clie AS INT) < 1000 ENTONCES '00000' + num_clie SINO num_clie"
        InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }}
      />
      <Typography variant="caption" sx={{ opacity: 0.7 }}>
        SQL traducido (preview):
      </Typography>
      <TextField
        multiline
        minRows={3}
        value={sql}
        InputProps={{ readOnly: true, sx: { fontFamily: 'monospace', fontSize: 13 } }}
      />
      {warnings.length > 0 && (
        <Alert severity="warning" variant="outlined">
          {warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </Alert>
      )}
    </Stack>
  );
}
