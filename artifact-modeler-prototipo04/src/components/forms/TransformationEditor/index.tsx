import { useState } from 'react';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Paper from '@mui/material/Paper';
import { BuilderMode } from './BuilderMode';
import { AdvancedMode } from './AdvancedMode';
import { BlocklyEditor } from './BlocklyEditor';

export type TransformationEditorTab = 'builder' | 'advanced' | 'blockly';

export function TransformationEditor({
  value,
  onChange,
  sourceField,
  tab: tabProp,
  onTabChange,
}: {
  value: string;
  onChange: (next: string) => void;
  sourceField?: string;
  /** Si se pasa, el componente es controlado externamente. */
  tab?: TransformationEditorTab;
  onTabChange?: (next: TransformationEditorTab) => void;
}) {
  const [internalTab, setInternalTab] = useState<TransformationEditorTab>('builder');
  const tab = tabProp ?? internalTab;
  const setTab = (next: TransformationEditorTab) => {
    onTabChange?.(next);
    if (tabProp == null) setInternalTab(next);
  };

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0 }}>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 36 }}>
          <Tab value="builder" label="Builder" sx={{ minHeight: 36, py: 0.5 }} />
          <Tab value="advanced" label="Avanzado (DSL)" sx={{ minHeight: 36, py: 0.5 }} />
          <Tab value="blockly" label="Blockly" sx={{ minHeight: 36, py: 0.5 }} />
        </Tabs>
      </Box>
      <Box sx={{ p: 2, flexGrow: 1, overflow: 'auto' }}>
        {tab === 'builder' && (
          <BuilderMode value={value} onChange={onChange} sourceField={sourceField} />
        )}
        {tab === 'advanced' && <AdvancedMode value={value} onChange={onChange} />}
        {tab === 'blockly' && (
          <BlocklyEditor
            initialValue={value}
            onApply={(sql) => {
              onChange(sql);
              setTab('advanced');
            }}
          />
        )}
      </Box>
    </Paper>
  );
}
