import { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import CheckIcon from '@mui/icons-material/Check';
import { ensureBlocklyRegistered, TOOLBOX, SEED_XML } from '../../../blockly/blocks';
import { transformationToBlocklyXml } from '../../../blockly/seed';

/**
 * Editor visual de transformación con Blockly. El SQL generado se ofrece via "Aplicar"
 * — el caller decide si reemplaza la `transformation` actual con el SQL crudo
 * (que el resto del pipeline tratará como `kind: raw`).
 */
export function BlocklyEditor({
  initialValue,
  onApply,
}: {
  initialValue: string;
  onApply: (sql: string) => void;
}) {
  const divRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const [sql, setSql] = useState<string>('');

  useEffect(() => {
    if (!divRef.current) return;
    const SQL = ensureBlocklyRegistered();

    const workspace = Blockly.inject(divRef.current, {
      toolbox: TOOLBOX,
      grid: { spacing: 24, length: 3, colour: '#444', snap: true },
      zoom: { controls: true, wheel: true, startScale: 0.9, minScale: 0.4, maxScale: 1.6 },
      trashcan: true,
      renderer: 'zelos',
      theme: Blockly.Themes.Classic,
    });
    workspaceRef.current = workspace;

    // Semilla: reconstruir bloques desde la transformación existente si hay
    const seedXml = transformationToBlocklyXml(initialValue);
    try {
      const dom = Blockly.utils.xml.textToDom(seedXml);
      Blockly.Xml.domToWorkspace(dom, workspace);
    } catch (e) {
      console.warn('No se pudo seedear Blockly desde la transformación; usando workspace vacío', e);
      try {
        Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(SEED_XML), workspace);
      } catch {
        /* ignore */
      }
    }

    const recompute = () => {
      const code = SQL.workspaceToCode(workspace).trim();
      setSql(code);
    };
    recompute();
    workspace.addChangeListener((ev) => {
      if (ev.isUiEvent) return;
      recompute();
    });

    // Resize handling — Blockly necesita un nudge cuando cambia el contenedor.
    const ro = new ResizeObserver(() => Blockly.svgResize(workspace));
    ro.observe(divRef.current);

    return () => {
      ro.disconnect();
      workspace.dispose();
      workspaceRef.current = null;
    };
    // initialValue NO está en deps a propósito — sólo seed al montar; al cerrar el modal
    // se desmonta y se reinicia. (round-trip SQL → bloques no se implementa todavía.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clear = () => {
    const ws = workspaceRef.current;
    if (!ws) return;
    ws.clear();
    try {
      const dom = Blockly.utils.xml.textToDom(SEED_XML);
      Blockly.Xml.domToWorkspace(dom, ws);
    } catch {
      /* ignore */
    }
  };

  const copy = () => {
    if (sql) navigator.clipboard?.writeText(sql);
  };

  const apply = () => onApply(sql);

  return (
    <Stack spacing={1.5} sx={{ height: '100%', minHeight: 0 }}>
      <Box
        ref={divRef}
        sx={{
          width: '100%',
          flexGrow: 1,
          minHeight: 460,
          bgcolor: '#f1f5f9',
          borderRadius: 1,
          overflow: 'hidden',
          '& .blocklyMainBackground': { strokeWidth: 0 },
        }}
      />

      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="caption" sx={{ fontWeight: 600, opacity: 0.7 }}>
          SQL generado
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="Reiniciar workspace">
          <IconButton size="small" onClick={clear}>
            <RestartAltIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Copiar SQL">
          <IconButton size="small" onClick={copy}>
            <ContentCopyOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Button
          size="small"
          variant="contained"
          startIcon={<CheckIcon />}
          disabled={!sql}
          onClick={apply}
        >
          Aplicar a la transformación
        </Button>
      </Stack>

      <Box
        sx={{
          p: 1.5,
          bgcolor: 'action.hover',
          borderRadius: 1,
          fontFamily: 'monospace',
          fontSize: 12,
          whiteSpace: 'pre-wrap',
          minHeight: 60,
          maxHeight: 200,
          overflow: 'auto',
        }}
      >
        {sql || <span style={{ opacity: 0.5 }}>(arrastrá un bloque desde el toolbox)</span>}
      </Box>

      {initialValue && (
        <Typography variant="caption" sx={{ opacity: 0.55 }}>
          Valor actual de la transformación: <code style={{ fontFamily: 'monospace' }}>{initialValue.slice(0, 120)}{initialValue.length > 120 ? '…' : ''}</code>
          {' '}— al aplicar se reemplaza por el SQL generado por Blockly.
        </Typography>
      )}
    </Stack>
  );
}
