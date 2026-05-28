import { useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DataObjectOutlinedIcon from '@mui/icons-material/DataObjectOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import { buildArtifacts } from '../../domain/packager';
import { useProcessStore } from '../../store/processStore';
import { downloadText } from '../../utils/download';

function fileIcon(path: string) {
  if (path.endsWith('.yml') || path.endsWith('.yaml')) return <DescriptionOutlinedIcon fontSize="small" />;
  if (path.endsWith('.json')) return <DataObjectOutlinedIcon fontSize="small" />;
  if (path.endsWith('.sql')) return <CodeOutlinedIcon fontSize="small" />;
  return <ArticleOutlinedIcon fontSize="small" />;
}

function fileMime(path: string): string {
  if (path.endsWith('.json')) return 'application/json';
  if (path.endsWith('.sql')) return 'application/sql';
  return 'text/plain';
}

function bytesLabel(s: string): string {
  const b = new TextEncoder().encode(s).length;
  if (b < 1024) return `${b} B`;
  return `${(b / 1024).toFixed(1)} KB`;
}

export function ArtifactsPreview() {
  const process = useProcessStore((s) => s.process);
  const bundle = useMemo(() => buildArtifacts(process), [process]);

  const paths = useMemo(() => Object.keys(bundle.files).sort(), [bundle.files]);
  const [selected, setSelected] = useState<string | null>(paths[0] ?? null);

  const activePath = selected && paths.includes(selected) ? selected : paths[0] ?? null;
  const activeContent = activePath ? bundle.files[activePath] : '';

  const copy = () => {
    if (activeContent) navigator.clipboard?.writeText(activeContent);
  };
  const downloadOne = () => {
    if (!activePath) return;
    const filename = activePath.split(/[\\/]/).pop()!;
    downloadText(activeContent, filename, fileMime(activePath));
  };

  if (paths.length === 0) {
    return (
      <Box sx={{ p: 4, textAlign: 'center', opacity: 0.6 }}>
        <Typography variant="body2">
          No hay artefactos para previsualizar. Agregá al menos un paso Silver o Gold.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', gap: 1.5, minHeight: 420, maxHeight: '60vh' }}>
      <Paper variant="outlined" sx={{ width: 260, flexShrink: 0, overflow: 'auto' }}>
        <Stack>
          {paths.map((p) => {
            const isActive = p === activePath;
            return (
              <Box
                key={p}
                onClick={() => setSelected(p)}
                sx={{
                  px: 1.25,
                  py: 0.75,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  cursor: 'pointer',
                  bgcolor: isActive ? 'action.selected' : 'transparent',
                  '&:hover': { bgcolor: isActive ? 'action.selected' : 'action.hover' },
                  borderLeft: '3px solid',
                  borderColor: isActive ? 'primary.main' : 'transparent',
                }}
              >
                {fileIcon(p)}
                <Typography
                  variant="body2"
                  sx={{
                    flexGrow: 1,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {p}
                </Typography>
              </Box>
            );
          })}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            px: 1.5,
            py: 0.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          {activePath && fileIcon(activePath)}
          <Typography
            variant="caption"
            sx={{ fontFamily: 'monospace', flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {activePath}
          </Typography>
          <Chip size="small" variant="outlined" label={bytesLabel(activeContent)} sx={{ height: 20 }} />
          <Tooltip title="Copiar al portapapeles">
            <IconButton size="small" onClick={copy}>
              <ContentCopyOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Descargar este archivo">
            <IconButton size="small" onClick={downloadOne}>
              <FileDownloadOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
        <Box
          sx={{
            flexGrow: 1,
            overflow: 'auto',
            p: 1.5,
            fontFamily: 'monospace',
            fontSize: 12.5,
            whiteSpace: 'pre',
            bgcolor: (t) => (t.palette.mode === 'dark' ? '#0b0e13' : '#fafafa'),
          }}
        >
          {activeContent}
        </Box>
      </Paper>
    </Box>
  );
}
