import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useUiStore } from '../../store/uiStore';
import { ProcessForm } from '../forms/ProcessForm';
import { StageOverview } from '../forms/StageOverview';
import { StepForm } from '../forms/StepForm';
import { SourceForm } from '../forms/SourceForm';
import { DestinationForm } from '../forms/DestinationForm';
import { MappingsSpreadsheet } from '../forms/MappingsSpreadsheet';
import { MappingForm } from '../forms/MappingForm';
import { BeforeForm } from '../forms/BeforeForm';

export function MainPane() {
  const selection = useUiStore((s) => s.selection);

  if (selection == null) {
    return (
      <Box sx={{ p: 4, opacity: 0.6 }}>
        <Typography>Seleccioná un nodo en el árbol para editar.</Typography>
      </Box>
    );
  }

  // Spreadsheet de mappings necesita todo el ancho disponible; el resto va con max-width.
  const isWide = selection.kind === 'mappings';

  return (
    <Box sx={{ p: 3, ...(isWide ? {} : { maxWidth: 980 }) }}>
      {selection.kind === 'process' && <ProcessForm />}
      {selection.kind === 'stage' && <StageOverview stage={selection.stage} />}
      {selection.kind === 'step' && (
        <StepForm stage={selection.stage} stepId={selection.stepId} />
      )}
      {selection.kind === 'source' && (
        <SourceForm stage={selection.stage} stepId={selection.stepId} />
      )}
      {selection.kind === 'destination' && (
        <DestinationForm stage={selection.stage} stepId={selection.stepId} />
      )}
      {selection.kind === 'mappings' && (
        <MappingsSpreadsheet stage={selection.stage} stepId={selection.stepId} />
      )}
      {selection.kind === 'mapping' && (
        <MappingForm
          stage={selection.stage}
          stepId={selection.stepId}
          mappingId={selection.mappingId}
        />
      )}
      {selection.kind === 'before' && (
        <BeforeForm stage={selection.stage} stepId={selection.stepId} />
      )}
    </Box>
  );
}
