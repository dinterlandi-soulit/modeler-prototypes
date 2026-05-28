import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { HeaderBar } from './HeaderBar';
import { ProcessTree } from '../explorer/ProcessTree';
import { MainPane } from './MainPane';
import { ErrorsPanel } from '../validation/ErrorsPanel';
import { ImportJsonDialog } from '../dialogs/ImportJsonDialog';
import { ExportZipDialog } from '../dialogs/ExportZipDialog';
import { ConfirmResetDialog } from '../dialogs/ConfirmResetDialog';
import { useUiStore } from '../../store/uiStore';

export function AppLayout() {
  const showErrors = useUiStore((s) => s.showErrorsPanel);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <HeaderBar />
      <Box sx={{ display: 'flex', flexGrow: 1, minHeight: 0 }}>
        <Paper
          elevation={0}
          square
          sx={{
            width: 340,
            borderRight: '1px solid',
            borderColor: 'divider',
            overflow: 'auto',
            flexShrink: 0,
          }}
        >
          <ProcessTree />
        </Paper>
        <Box sx={{ flexGrow: 1, overflow: 'auto', minWidth: 0 }}>
          <MainPane />
        </Box>
        {showErrors && (
          <Paper
            elevation={0}
            square
            sx={{
              width: 360,
              borderLeft: '1px solid',
              borderColor: 'divider',
              overflow: 'auto',
              flexShrink: 0,
            }}
          >
            <ErrorsPanel />
          </Paper>
        )}
      </Box>

      <ImportJsonDialog />
      <ExportZipDialog />
      <ConfirmResetDialog />
    </Box>
  );
}
