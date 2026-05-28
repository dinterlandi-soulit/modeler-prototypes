import { useState, useMemo } from 'react';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { translateDsl } from '../../../domain/dsl/toSql';
import { SiEntoncesSinoBuilder } from './SiEntoncesSinoBuilder';

type TransformKind = 'raw' | 'constant' | 'cast' | 'concat' | 'hash' | 'condition';

const KIND_LABELS: Record<TransformKind, string> = {
  raw: 'SQL crudo',
  constant: 'Constante',
  cast: 'CAST',
  concat: 'Concat (||)',
  hash: 'Hash subrogada',
  condition: 'Si-Entonces-Sino (DSL)',
};

const KIND_HELPS: Record<TransformKind, string> = {
  raw: 'SQL libre que se inserta tal cual en el SELECT.',
  constant: "Constante = 'X' del DSL — se emite como literal SQL.",
  cast: 'CAST(columna AS tipo) — pass-through.',
  concat: 'Expresión con `||` (Redshift). El traductor no la transforma.',
  hash: 'clave subrogada hash(c1, c2, ...) → MD5(COALESCE(CAST(c1 AS VARCHAR),\'\') || \'-\' || ...).',
  condition: 'Si <cond> Entonces <a> Sino <b>. Chain con `Sino Si`. Builder estructurado abajo.',
};

function detectKind(value: string): TransformKind {
  const t = value.trim();
  if (!t) return 'raw';
  if (/^Constante\s*=/i.test(t)) return 'constant';
  if (/^clave\s+subrogada\s+hash\s*\(/i.test(t)) return 'hash';
  if (/^CAST\s*\(.*\)\s*$/i.test(t)) return 'cast';
  if (/^Si\s/i.test(t)) return 'condition';
  return 'raw';
}

const MONO = { sx: { fontFamily: 'monospace', fontSize: 12 } };

function ConstantForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const m = /^Constante\s*=\s*['"]?(.*?)['"]?\s*$/i.exec(value.trim());
  const constVal = m?.[1] ?? '';
  return (
    <TextField
      label="Valor constante"
      helperText="Se emite como literal SQL entre comillas simples."
      value={constVal}
      onChange={(e) => onChange(`Constante = '${e.target.value}'`)}
      placeholder="N"
    />
  );
}

function HashForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const m = /^clave\s+subrogada\s+hash\s*\((.*)\)\s*$/i.exec(value.trim());
  const cols = m?.[1] ?? '';
  return (
    <TextField
      label="Columnas (separadas por coma)"
      helperText="Genera MD5(COALESCE(CAST(c1 AS VARCHAR),'') || '-' || ...) por cada columna."
      value={cols}
      onChange={(e) => onChange(`clave subrogada hash(${e.target.value})`)}
      placeholder="num_clie, proceso_fc"
      InputProps={MONO}
    />
  );
}

function CastForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const m = /^CAST\s*\(\s*(.*?)\s+AS\s+(.*?)\s*\)\s*$/i.exec(value.trim());
  const col = m?.[1] ?? '';
  const targetType = m?.[2] ?? '';
  return (
    <Stack direction="row" spacing={2}>
      <TextField
        label="Columna origen"
        value={col}
        onChange={(e) => onChange(`CAST(${e.target.value} AS ${targetType})`)}
        placeholder="num_clie"
        InputProps={MONO}
      />
      <TextField
        label="Tipo destino"
        value={targetType}
        onChange={(e) => onChange(`CAST(${col} AS ${e.target.value})`)}
        placeholder="DECIMAL(18,0)"
        InputProps={MONO}
      />
    </Stack>
  );
}

function ConcatForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextField
      label="Expresión con ||"
      helperText="Cada parte separada por || (literal entre comillas o columna)."
      multiline
      minRows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="COALESCE(col1, '') || '-' || COALESCE(col2, '')"
      InputProps={MONO}
    />
  );
}

function RawForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextField
      label="SQL crudo"
      helperText="Se inserta tal cual en el SELECT como expresión de la columna."
      multiline
      minRows={5}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="MD5(...) || ..."
      InputProps={MONO}
    />
  );
}

export function BuilderMode({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
  sourceField?: string;
}) {
  const detected = detectKind(value);
  const [override, setOverride] = useState<TransformKind | null>(null);
  const kind = override ?? detected;

  const changeKind = (k: TransformKind) => {
    setOverride(k);
    onChange('');
  };

  const sqlPreview = useMemo(() => translateDsl(value), [value]);

  return (
    <Stack spacing={2}>
      <TextField
        select
        label="Tipo de transformación"
        helperText={KIND_HELPS[kind]}
        value={kind}
        onChange={(e) => changeKind(e.target.value as TransformKind)}
      >
        {(Object.keys(KIND_LABELS) as TransformKind[]).map((k) => (
          <MenuItem key={k} value={k}>
            {KIND_LABELS[k]}
          </MenuItem>
        ))}
      </TextField>

      {kind === 'constant' && <ConstantForm value={value} onChange={onChange} />}
      {kind === 'hash' && <HashForm value={value} onChange={onChange} />}
      {kind === 'cast' && <CastForm value={value} onChange={onChange} />}
      {kind === 'concat' && <ConcatForm value={value} onChange={onChange} />}
      {kind === 'condition' && <SiEntoncesSinoBuilder value={value} onChange={onChange} />}
      {kind === 'raw' && <RawForm value={value} onChange={onChange} />}

      <Box>
        <Typography variant="caption" sx={{ opacity: 0.7 }}>
          SQL traducido:
        </Typography>
        <Box
          sx={{
            mt: 0.5,
            p: 1.5,
            bgcolor: 'action.hover',
            borderRadius: 1,
            fontFamily: 'monospace',
            fontSize: 12,
            whiteSpace: 'pre-wrap',
            minHeight: 40,
          }}
        >
          {sqlPreview.sql || <span style={{ opacity: 0.5 }}>(vacío)</span>}
        </Box>
      </Box>

      {sqlPreview.warnings.length > 0 && (
        <Alert severity="warning" variant="outlined">
          {sqlPreview.warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </Alert>
      )}
    </Stack>
  );
}
