import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ReportGmailerrorredOutlinedIcon from '@mui/icons-material/ReportGmailerrorredOutlined';
import { useUiStore } from '../../store/uiStore';
import { useProcessStore } from '../../store/processStore';
import { validateProcess } from '../../schema/validation';

export function HeaderBar() {
  const themeMode = useUiStore((s) => s.themeMode);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const openDialog = useUiStore((s) => s.openDialog);
  const toggleErrorsPanel = useUiStore((s) => s.toggleErrorsPanel);
  const process = useProcessStore((s) => s.process);

  const issues = validateProcess(process).issues;

  return (
    <AppBar position="static" elevation={0} color="default" sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
      <Toolbar variant="dense" sx={{ gap: 1 }}>
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: 1,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
            fontSize: 14,
            mr: 1,
          }}
        >
          A
        </Box>
        <Typography variant="h6" sx={{ fontSize: 14, fontWeight: 600 }}>
          Artifact Modeler
        </Typography>
        <Typography variant="caption" sx={{ ml: 1, opacity: 0.6 }}>
          prototipo 04
        </Typography>

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            size="small"
            startIcon={<FileUploadOutlinedIcon />}
            onClick={() => openDialog('import')}
          >
            Importar JSON
          </Button>
          <Button
            size="small"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={() => openDialog('export')}
          >
            Exportar JSON
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<Inventory2OutlinedIcon />}
            onClick={() => openDialog('export')}
          >
            Generar artefactos dbt
          </Button>

          <Tooltip title={`${issues.length} problemas de validación`}>
            <IconButton size="small" onClick={toggleErrorsPanel}>
              <Badge badgeContent={issues.length} color="error" max={99}>
                <ReportGmailerrorredOutlinedIcon fontSize="small" />
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title="Reiniciar proceso (vaciar)">
            <IconButton size="small" onClick={() => openDialog('confirmReset')}>
              <RestartAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={themeMode === 'dark' ? 'Tema claro' : 'Tema oscuro'}>
            <IconButton size="small" onClick={toggleTheme}>
              {themeMode === 'dark' ? (
                <LightModeOutlinedIcon fontSize="small" />
              ) : (
                <DarkModeOutlinedIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
