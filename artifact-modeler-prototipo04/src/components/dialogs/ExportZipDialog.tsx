import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useUiStore } from '../../store/uiStore';
import { useProcessStore } from '../../store/processStore';
import { validateProcess } from '../../schema/validation';
import { packageProcess } from '../../domain/packager';
import { downloadBlob, downloadText } from '../../utils/download';
import { slugify } from '../../utils/slug';
import { ArtifactsPreview } from './ArtifactsPreview';

export function ExportZipDialog() {
  const open = useUiStore((s) => s.dialog === 'export');
  const close = useUiStore((s) => s.closeDialog);
  const process = useProcessStore((s) => s.process);
  const [tab, setTab] = useState<'preview' | 'zip' | 'json'>('preview');
  const [error, setError] = useState<string | null>(null);

  const validation = validateProcess(process);
  const slug = slugify(process.name) || 'proceso';

  const onClose = () => {
    setError(null);
    close();
  };

  const handleExportZip = async () => {
    try {
      const pkg = await packageProcess(process);
      downloadBlob(pkg.blob, pkg.filename);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleExportJson = () => {
    downloadText(JSON.stringify(process, null, 2), `${slug}.process.json`, 'application/json');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Exportar</DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab
            value="preview"
            label="Vista previa"
            icon={<VisibilityOutlinedIcon />}
            iconPosition="start"
          />
          <Tab
            value="zip"
            label="Artefactos dbt (ZIP)"
            icon={<Inventory2OutlinedIcon />}
            iconPosition="start"
          />
          <Tab
            value="json"
            label="Estado JSON"
            icon={<FileDownloadOutlinedIcon />}
            iconPosition="start"
          />
        </Tabs>

        {tab === 'preview' && (
          <Stack spacing={2}>
            {!validation.ok && (
              <Alert severity="warning">
                Hay {validation.issues.length} problemas de validación.
                La vista previa muestra lo que se generaría, pero el botón "Descargar ZIP" está bloqueado.
              </Alert>
            )}
            <ArtifactsPreview />
          </Stack>
        )}

        {tab === 'zip' && (
          <Stack spacing={2}>
            <Typography variant="body2">
              Genera un ZIP con la estructura espejo de <code>Banco Galicia/Ejemplo de respuesta/</code>:
            </Typography>
            <Box component="ul" sx={{ pl: 3, fontFamily: 'monospace', fontSize: 13, m: 0 }}>
              <li>sources.yml</li>
              <li>{slug}.json (spec intermedio)</li>
              <li>marts/schema.yml + marts/*.sql</li>
              <li>intermediate/schema.yml + intermediate/*.sql (si aplica)</li>
            </Box>
            {validation.ok ? (
              <Alert severity="success">
                Validación OK · {validation.data?.stages.silver.length ?? 0} modelos Silver,{' '}
                {validation.data?.stages.gold.length ?? 0} Gold.
              </Alert>
            ) : (
              <Alert severity="error">
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {validation.issues.length} problemas de validación bloquean el export.
                </Typography>
                <Typography variant="caption">
                  Abrí el panel de errores (icono de alerta en el header) para revisarlos.
                </Typography>
              </Alert>
            )}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        )}

        {tab === 'json' && (
          <Stack spacing={2}>
            <Typography variant="body2">
              Descarga el estado completo del proceso como JSON, con el shape de{' '}
              <code>SoulIT/process.json</code>. Útil para versionarlo o reimportarlo después.
            </Typography>
            <Alert severity="info">
              Tamaño aproximado: ~{Math.round(JSON.stringify(process).length / 1024)} KB
            </Alert>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
        {tab !== 'json' ? (
          <Button
            variant="contained"
            startIcon={<Inventory2OutlinedIcon />}
            onClick={handleExportZip}
            disabled={!validation.ok}
          >
            Descargar ZIP
          </Button>
        ) : (
          <Button
            variant="contained"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={handleExportJson}
          >
            Descargar JSON
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
