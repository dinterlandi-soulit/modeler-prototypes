import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import OutboundOutlinedIcon from '@mui/icons-material/OutboundOutlined';
import SwapVertOutlinedIcon from '@mui/icons-material/SwapVertOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import PlayCircleOutlinedIcon from '@mui/icons-material/PlayCircleOutlined';
import { useProcessStore } from '../../store/processStore';
import { useUiStore, type Selection } from '../../store/uiStore';
import type { StageKey } from '../../schema/process';

const STAGE_LABELS: Record<StageKey, string> = {
  bronze: 'Bronze (Incoming / RAW)',
  silver: 'Silver (Intermediate / Staging)',
  gold: 'Gold (Marts)',
};

const STAGE_COLORS: Record<StageKey, string> = {
  bronze: '#cd7f32',
  silver: '#c0c0c0',
  gold: '#d4af37',
};

function selectionToItemId(s: Selection): string | null {
  if (s == null) return null;
  switch (s.kind) {
    case 'process':
      return 'process';
    case 'stage':
      return `stage:${s.stage}`;
    case 'step':
      return `step:${s.stage}:${s.stepId}`;
    case 'source':
      return `source:${s.stage}:${s.stepId}`;
    case 'destination':
      return `destination:${s.stage}:${s.stepId}`;
    case 'mappings':
      return `mappings:${s.stage}:${s.stepId}`;
    case 'mapping':
      return `mapping:${s.stage}:${s.stepId}:${s.mappingId}`;
    case 'before':
      return `before:${s.stage}:${s.stepId}`;
  }
}

function itemIdToSelection(id: string): Selection {
  const parts = id.split(':');
  switch (parts[0]) {
    case 'process':
      return { kind: 'process' };
    case 'stage':
      return { kind: 'stage', stage: parts[1] as StageKey };
    case 'step':
      return { kind: 'step', stage: parts[1] as StageKey, stepId: Number(parts[2]) };
    case 'source':
      return { kind: 'source', stage: parts[1] as StageKey, stepId: Number(parts[2]) };
    case 'destination':
      return { kind: 'destination', stage: parts[1] as StageKey, stepId: Number(parts[2]) };
    case 'mappings':
      return { kind: 'mappings', stage: parts[1] as StageKey, stepId: Number(parts[2]) };
    case 'mapping':
      return {
        kind: 'mapping',
        stage: parts[1] as StageKey,
        stepId: Number(parts[2]),
        mappingId: Number(parts[3]),
      };
    case 'before':
      return { kind: 'before', stage: parts[1] as StageKey, stepId: Number(parts[2]) };
    default:
      return { kind: 'process' };
  }
}

function NodeLabel({
  icon,
  text,
  hint,
  action,
}: {
  icon?: React.ReactNode;
  text: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        py: 0.25,
        '& .row-action': { opacity: 0 },
        '&:hover .row-action': { opacity: 1 },
      }}
    >
      {icon}
      <Typography variant="body2" sx={{ flexGrow: 1, fontSize: 13 }}>
        {text}
      </Typography>
      {hint && (
        <Typography variant="caption" sx={{ opacity: 0.6 }}>
          {hint}
        </Typography>
      )}
      {action && <Box className="row-action">{action}</Box>}
    </Box>
  );
}

export function ProcessTree() {
  const process = useProcessStore((s) => s.process);
  const addStep = useProcessStore((s) => s.addStep);
  const deleteStep = useProcessStore((s) => s.deleteStep);
  const addMapping = useProcessStore((s) => s.addMapping);
  const deleteMapping = useProcessStore((s) => s.deleteMapping);
  const addBefore = useProcessStore((s) => s.addBefore);

  const selection = useUiStore((s) => s.selection);
  const setSelection = useUiStore((s) => s.setSelection);
  const expandedNodes = useUiStore((s) => s.expandedNodes);
  const setExpanded = useUiStore((s) => s.setExpanded);

  const selectedId = selectionToItemId(selection);

  return (
    <SimpleTreeView
      selectedItems={selectedId}
      onSelectedItemsChange={(_e, id) => {
        if (typeof id === 'string') setSelection(itemIdToSelection(id));
      }}
      expandedItems={expandedNodes}
      onExpandedItemsChange={(_e, ids) => setExpanded(ids)}
      expansionTrigger="iconContainer"
      sx={{ p: 1 }}
    >
      <TreeItem
        itemId="process"
        label={
          <NodeLabel
            icon={<AccountTreeOutlinedIcon fontSize="small" color="primary" />}
            text={process.name || '(sin nombre)'}
          />
        }
      >
        {(['bronze', 'silver', 'gold'] as StageKey[]).map((stage) => {
          const steps = process.stages[stage];
          return (
            <TreeItem
              key={stage}
              itemId={`stage:${stage}`}
              label={
                <NodeLabel
                  icon={
                    <LayersOutlinedIcon
                      fontSize="small"
                      sx={{ color: STAGE_COLORS[stage] }}
                    />
                  }
                  text={STAGE_LABELS[stage]}
                  hint={`${steps.length}`}
                  action={
                    <Tooltip title="Agregar paso">
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          const id = addStep(stage);
                          setSelection({ kind: 'step', stage, stepId: id });
                          setExpanded(
                            Array.from(
                              new Set([
                                ...expandedNodes,
                                `stage:${stage}`,
                                `step:${stage}:${id}`,
                              ]),
                            ),
                          );
                        }}
                      >
                        <AddIcon fontSize="inherit" />
                      </IconButton>
                    </Tooltip>
                  }
                />
              }
            >
              {steps.map((step) => {
                const stepIdStr = `step:${stage}:${step.id}`;
                const stepLabel =
                  step.destination.table || step.destination.schema || `Paso ${step.id}`;
                return (
                  <TreeItem
                    key={step.id}
                    itemId={stepIdStr}
                    label={
                      <NodeLabel
                        icon={<PlayCircleOutlinedIcon fontSize="small" />}
                        text={stepLabel}
                        hint={`#${step.id}`}
                        action={
                          <Tooltip title="Eliminar paso">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteStep(stage, step.id);
                                if (
                                  selection &&
                                  'stepId' in selection &&
                                  selection.stepId === step.id &&
                                  'stage' in selection &&
                                  selection.stage === stage
                                ) {
                                  setSelection({ kind: 'stage', stage });
                                }
                              }}
                            >
                              <DeleteOutlineIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        }
                      />
                    }
                  >
                    <TreeItem
                      itemId={`source:${stage}:${step.id}`}
                      label={
                        <NodeLabel
                          icon={<StorageOutlinedIcon fontSize="small" />}
                          text="Origen"
                        />
                      }
                    />
                    <TreeItem
                      itemId={`destination:${stage}:${step.id}`}
                      label={
                        <NodeLabel
                          icon={<OutboundOutlinedIcon fontSize="small" />}
                          text="Destino"
                        />
                      }
                    />
                    <TreeItem
                      itemId={`mappings:${stage}:${step.id}`}
                      label={
                        <NodeLabel
                          icon={<SwapVertOutlinedIcon fontSize="small" />}
                          text="Mappings"
                          hint={`${step.mappings.length}`}
                          action={
                            <Tooltip title="Agregar mapping">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const mid = addMapping(stage, step.id);
                                  setSelection({
                                    kind: 'mapping',
                                    stage,
                                    stepId: step.id,
                                    mappingId: mid,
                                  });
                                  setExpanded(
                                    Array.from(
                                      new Set([
                                        ...expandedNodes,
                                        stepIdStr,
                                        `mappings:${stage}:${step.id}`,
                                      ]),
                                    ),
                                  );
                                }}
                              >
                                <AddIcon fontSize="inherit" />
                              </IconButton>
                            </Tooltip>
                          }
                        />
                      }
                    >
                      {step.mappings.map((m) => (
                        <TreeItem
                          key={m.id}
                          itemId={`mapping:${stage}:${step.id}:${m.id}`}
                          label={
                            <NodeLabel
                              text={m.destination.field || `Mapping ${m.id}`}
                              hint={m.type === 'DIRECT_MAPPING' ? 'DM' : m.type === 'TRANSFORMATION' ? 'TX' : 'FN'}
                              action={
                                <Tooltip title="Eliminar mapping">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteMapping(stage, step.id, m.id);
                                      if (
                                        selection?.kind === 'mapping' &&
                                        selection.mappingId === m.id
                                      ) {
                                        setSelection({
                                          kind: 'mappings',
                                          stage,
                                          stepId: step.id,
                                        });
                                      }
                                    }}
                                  >
                                    <DeleteOutlineIcon fontSize="inherit" />
                                  </IconButton>
                                </Tooltip>
                              }
                            />
                          }
                        />
                      ))}
                    </TreeItem>
                    <TreeItem
                      itemId={`before:${stage}:${step.id}`}
                      label={
                        <NodeLabel
                          icon={<RuleOutlinedIcon fontSize="small" />}
                          text="Pre-condiciones"
                          hint={`${step.before.length}`}
                          action={
                            <Tooltip title="Agregar pre-condición">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addBefore(stage, step.id);
                                  setSelection({ kind: 'before', stage, stepId: step.id });
                                }}
                              >
                                <AddIcon fontSize="inherit" />
                              </IconButton>
                            </Tooltip>
                          }
                        />
                      }
                    />
                  </TreeItem>
                );
              })}
            </TreeItem>
          );
        })}
      </TreeItem>
    </SimpleTreeView>
  );
}
