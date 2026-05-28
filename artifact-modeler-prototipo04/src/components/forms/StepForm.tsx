import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import OutboundOutlinedIcon from '@mui/icons-material/OutboundOutlined';
import SwapVertOutlinedIcon from '@mui/icons-material/SwapVertOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import { useProcessStore } from '../../store/processStore';
import { useUiStore } from '../../store/uiStore';
import type { StageKey } from '../../schema/process';
import { FormSection } from './FormSection';

export function StepForm({ stage, stepId }: { stage: StageKey; stepId: number }) {
  const step = useProcessStore((s) =>
    s.process.stages[stage].find((x) => x.id === stepId),
  );
  const setSelection = useUiStore((s) => s.setSelection);

  if (!step) return null;

  const cards = [
    {
      icon: <StorageOutlinedIcon />,
      label: 'Origen',
      desc:
        stage === 'bronze'
          ? `${(step.source as { name?: string }).name || '(sin nombre)'} · ${(step.source as { type?: string }).type ?? ''}`
          : `${(step.source as { schema?: string }).schema}.${(step.source as { table?: string }).table}`,
      kind: 'source' as const,
    },
    {
      icon: <OutboundOutlinedIcon />,
      label: 'Destino',
      desc: `${step.destination.schema}.${step.destination.table}`,
      kind: 'destination' as const,
    },
    {
      icon: <SwapVertOutlinedIcon />,
      label: 'Mappings',
      desc: `${step.mappings.length} configurados`,
      kind: 'mappings' as const,
    },
    {
      icon: <RuleOutlinedIcon />,
      label: 'Pre-condiciones',
      desc: `${step.before.length} configuradas`,
      kind: 'before' as const,
    },
  ];

  return (
    <FormSection
      title={`Paso ${step.id}`}
      subtitle={`Etapa ${stage}. Click en una tarjeta para editar.`}
    >
      <Stack spacing={1.5}>
        {cards.map((c) => (
          <Paper
            key={c.kind}
            variant="outlined"
            sx={{ p: 2, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
            onClick={() => setSelection({ kind: c.kind, stage, stepId })}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box sx={{ color: 'primary.main' }}>{c.icon}</Box>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {c.label}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.7 }}>
                  {c.desc}
                </Typography>
              </Box>
              <Button size="small">Editar</Button>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </FormSection>
  );
}
