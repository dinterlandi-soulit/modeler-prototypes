import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import { useProcessStore } from '../../store/processStore';
import type { StageKey } from '../../schema/process';
import { TransformationEditor, type TransformationEditorTab } from './TransformationEditor';
import { FunctionEditor } from './FunctionEditor';

export function MappingExpressionDialog({
  open,
  onClose,
  stage,
  stepId,
  mappingId,
}: {
  open: boolean;
  onClose: () => void;
  stage: StageKey;
  stepId: number;
  mappingId: number;
}) {
  const mapping = useProcessStore((s) => {
    const step = s.process.stages[stage].find((x) => x.id === stepId);
    return step?.mappings.find((m) => m.id === mappingId);
  });
  const update = useProcessStore((s) => s.updateMapping);

  const [tab, setTab] = useState<TransformationEditorTab>('builder');

  if (!mapping) return null;

  const isFunction = mapping.type === 'FUNCTION';
  const isTransformation = mapping.type === 'TRANSFORMATION';
  const fullScreen = isTransformation && tab === 'blockly';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={fullScreen ? false : 'md'}
      fullWidth={!fullScreen}
      fullScreen={fullScreen}
      PaperProps={
        fullScreen
          ? { sx: { display: 'flex', flexDirection: 'column' } }
          : undefined
      }
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <span>Editar {isFunction ? 'función' : 'transformación'}</span>
          <Chip
            size="small"
            label={mapping.destination.field || `mapping ${mapping.id}`}
            variant="outlined"
            sx={{ fontFamily: 'monospace' }}
          />
          <Typography variant="caption" sx={{ opacity: 0.6, ml: 'auto' }}>
            {stage} · paso {stepId} · #{mapping.id}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent
        dividers
        sx={
          fullScreen
            ? { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, p: 1.5 }
            : undefined
        }
      >
        {isTransformation && (
          <TransformationEditor
            value={mapping.transformation ?? ''}
            onChange={(next) =>
              update(stage, stepId, mappingId, (d) => void (d.transformation = next))
            }
            sourceField={mapping.source?.field}
            tab={tab}
            onTabChange={setTab}
          />
        )}
        {isFunction && (
          <FunctionEditor
            value={mapping.function ?? ''}
            onChange={(next) =>
              update(stage, stepId, mappingId, (d) => void (d.function = next))
            }
          />
        )}
        {!isTransformation && !isFunction && (
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Este mapping es DIRECT_MAPPING — no tiene expresión asociada. Cambiá el tipo a
            "Transformación" o "Función" si necesitás editar una expresión.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
