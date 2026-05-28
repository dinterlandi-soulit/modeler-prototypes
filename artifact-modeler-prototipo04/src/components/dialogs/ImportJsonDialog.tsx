import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useUiStore } from '../../store/uiStore';
import { useProcessStore } from '../../store/processStore';
import { validateProcessInput, type ValidationIssue } from '../../schema/validation';

function stripJsonComments(input: string): string {
  // Soporta // y /* */ por compatibilidad con SoulIT/process.json (que tiene comentarios)
  // Naive pero suficiente para JSONC: no respeta strings con // adentro.
  return input
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/,(\s*[}\]])/g, '$1');
}

export function ImportJsonDialog() {
  const open = useUiStore((s) => s.dialog === 'import');
  const close = useUiStore((s) => s.closeDialog);
  const replace = useProcessStore((s) => s.replaceProcess);

  const [filename, setFilename] = useState<string | null>(null);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [validData, setValidData] = useState<unknown>(null);

  const reset = () => {
    setFilename(null);
    setIssues([]);
    setParseError(null);
    setValidData(null);
  };

  const onClose = () => {
    reset();
    close();
  };

  const handleFile = async (file: File) => {
    setFilename(file.name);
    setIssues([]);
    setParseError(null);
    setValidData(null);
    try {
      const text = await file.text();
      const json = JSON.parse(stripJsonComments(text));
      const result = validateProcessInput(json);
      if (result.ok && result.data) {
        setValidData(result.data);
      } else {
        setIssues(result.issues);
      }
    } catch (e) {
      setParseError(e instanceof Error ? e.message : String(e));
    }
  };

  const confirm = () => {
    if (validData) {
      replace(validData as Parameters<typeof replace>[0]);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Importar proceso desde JSON</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Box>
            <Button
              variant="outlined"
              component="label"
              startIcon={<UploadFileOutlinedIcon />}
            >
              Elegir archivo .json
              <input
                hidden
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </Button>
            {filename && (
              <Chip
                label={filename}
                sx={{ ml: 1 }}
                onDelete={reset}
                size="small"
              />
            )}
          </Box>

          {parseError && (
            <Alert severity="error">
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                Error al parsear JSON
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                {parseError}
              </Typography>
            </Alert>
          )}

          {issues.length > 0 && (
            <Alert severity="error">
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                {issues.length} problemas de validación
              </Typography>
              <Stack spacing={0.5} sx={{ maxHeight: 280, overflow: 'auto' }}>
                {issues.map((i, idx) => (
                  <Box key={idx}>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace', mr: 1 }}>
                      {i.path}
                    </Typography>
                    <Typography variant="caption">{i.message}</Typography>
                  </Box>
                ))}
              </Stack>
            </Alert>
          )}

          {validData != null && (
            <Alert severity="success">
              JSON válido. Hacé clic en "Importar" para reemplazar el proceso actual.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          onClick={confirm}
          disabled={!validData}
        >
          Importar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
