import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import { useUiStore } from '../../store/uiStore';
import { useProcessStore } from '../../store/processStore';

export function ConfirmResetDialog() {
  const open = useUiStore((s) => s.dialog === 'confirmReset');
  const close = useUiStore((s) => s.closeDialog);
  const setSelection = useUiStore((s) => s.setSelection);
  const reset = useProcessStore((s) => s.resetProcess);

  const onConfirm = () => {
    reset();
    setSelection({ kind: 'process' });
    close();
  };

  return (
    <Dialog open={open} onClose={close}>
      <DialogTitle>Reiniciar proceso</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Esto va a vaciar el proceso actual del localStorage. No se puede deshacer.
          ¿Continuar?
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancelar</Button>
        <Button onClick={onConfirm} color="error" variant="contained">
          Reiniciar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
