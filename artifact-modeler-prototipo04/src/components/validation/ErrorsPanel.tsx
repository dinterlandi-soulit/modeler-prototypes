import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import { useProcessStore } from '../../store/processStore';
import { useUiStore, type Selection } from '../../store/uiStore';
import { validateProcess, type ValidationIssue } from '../../schema/validation';
import type { StageKey } from '../../schema/process';

function pathToSelection(path: string): Selection {
  // path: stages.bronze.0.mappings.2.destination.field → { mapping }
  const parts = path.split(/[.[\]]+/).filter(Boolean);
  if (parts[0] !== 'stages') return { kind: 'process' };
  const stage = parts[1] as StageKey;
  if (parts.length < 3) return { kind: 'stage', stage };
  const stepIdx = Number(parts[2]);
  if (Number.isNaN(stepIdx)) return { kind: 'stage', stage };
  // Necesitamos el ID real del paso, no el índice
  return null as unknown as Selection; // se resuelve a partir del store en el click handler
}

function PathChip({ path }: { path: string }) {
  return (
    <Chip
      size="small"
      label={path}
      variant="outlined"
      sx={{
        fontFamily: 'monospace',
        fontSize: 11,
        height: 20,
        '& .MuiChip-label': { px: 1 },
      }}
    />
  );
}

function IssueRow({ issue }: { issue: ValidationIssue }) {
  const process = useProcessStore((s) => s.process);
  const setSelection = useUiStore((s) => s.setSelection);

  const onClick = () => {
    const parts = issue.path.split(/[.[\]]+/).filter(Boolean);
    if (parts[0] !== 'stages') {
      setSelection({ kind: 'process' });
      return;
    }
    const stage = parts[1] as StageKey;
    if (!['bronze', 'silver', 'gold'].includes(stage)) {
      setSelection({ kind: 'process' });
      return;
    }
    if (parts.length < 3) {
      setSelection({ kind: 'stage', stage });
      return;
    }
    const stepIdx = Number(parts[2]);
    const step = process.stages[stage][stepIdx];
    if (!step) {
      setSelection({ kind: 'stage', stage });
      return;
    }
    const stepId = step.id;
    // siguiente parte
    const tail = parts.slice(3);
    if (tail.length === 0) {
      setSelection({ kind: 'step', stage, stepId });
      return;
    }
    const section = tail[0];
    if (section === 'source') {
      setSelection({ kind: 'source', stage, stepId });
    } else if (section === 'destination') {
      setSelection({ kind: 'destination', stage, stepId });
    } else if (section === 'mappings') {
      const mIdx = Number(tail[1]);
      const m = step.mappings[mIdx];
      if (m) setSelection({ kind: 'mapping', stage, stepId, mappingId: m.id });
      else setSelection({ kind: 'mappings', stage, stepId });
    } else if (section === 'before') {
      setSelection({ kind: 'before', stage, stepId });
    } else {
      setSelection({ kind: 'step', stage, stepId });
    }
  };

  // si pathToSelection no se usa todavía, evitamos warning de unused
  void pathToSelection;

  return (
    <Box
      sx={{
        p: 1.25,
        borderRadius: 1,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'action.hover' },
      }}
      onClick={onClick}
    >
      <Typography variant="body2" sx={{ mb: 0.5 }}>
        {issue.message}
      </Typography>
      <PathChip path={issue.path} />
    </Box>
  );
}

export function ErrorsPanel() {
  const process = useProcessStore((s) => s.process);
  const toggle = useUiStore((s) => s.toggleErrorsPanel);
  const result = validateProcess(process);

  return (
    <Box>
      <Box
        sx={{
          p: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
          Validación · {result.issues.length} {result.issues.length === 1 ? 'problema' : 'problemas'}
        </Typography>
        <IconButton size="small" onClick={toggle}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {result.ok ? (
        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>
          <CheckCircleOutlineIcon color="success" sx={{ fontSize: 40, mb: 1 }} />
          <Typography variant="body2">Sin errores. Listo para exportar.</Typography>
        </Box>
      ) : (
        <Stack divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>
          {result.issues.map((i, idx) => (
            <IssueRow key={idx} issue={i} />
          ))}
        </Stack>
      )}
    </Box>
  );
}
