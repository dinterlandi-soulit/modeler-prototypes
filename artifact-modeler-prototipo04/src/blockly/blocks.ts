/**
 * Definiciones de bloques + generador SQL para el editor visual de transformaciones.
 * Portado de Ignorar/Blockly-POC/blocks.js (lo que fue validado contra los patrones
 * que el script Python parsea desde la celda C del Excel).
 *
 * Se inicializa una sola vez via `ensureBlocklyRegistered()`.
 */
import * as Blockly from 'blockly';

const COLOR_ROOT = '#7c3aed';
const COLOR_LITERAL = '#0ea5e9';
const COLOR_CASE = '#f59e0b';
const COLOR_SK = '#ec4899';
const COLOR_FUNC = '#10b981';
const COLOR_RAW = '#dc2626';

let initialized = false;

function escapeStr(s: string | number | boolean): string {
  return String(s).replaceAll("'", "''");
}

export interface SqlGenerator extends Blockly.Generator {
  ORDER_ATOMIC: number;
  ORDER_FUNCTION_CALL: number;
  ORDER_CONCAT: number;
  ORDER_COMPARISON: number;
  ORDER_NOT: number;
  ORDER_AND: number;
  ORDER_OR: number;
  ORDER_CASE: number;
  ORDER_NONE: number;
}

let sqlGenerator: SqlGenerator | null = null;

export function ensureBlocklyRegistered(): SqlGenerator {
  if (initialized && sqlGenerator) return sqlGenerator;

  Blockly.defineBlocksWithJsonArray([
    {
      type: 'transform_root',
      message0: 'Transformación → %1',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      colour: COLOR_ROOT,
      tooltip: 'Raíz: el SQL emitido es la expresión que cuelga acá.',
    },

    // Identidad / literales
    {
      type: 'expr_source_col',
      message0: 'columna origen %1',
      args0: [{ type: 'field_input', name: 'NAME', text: 'col' }],
      output: 'Expression',
      colour: COLOR_LITERAL,
      tooltip: 'Pass-through: usa el valor de una columna origen.',
    },
    {
      type: 'expr_constant_text',
      message0: "constante texto '%1'",
      args0: [{ type: 'field_input', name: 'VAL', text: 'A' }],
      output: 'Expression',
      colour: COLOR_LITERAL,
      tooltip: "Constante = 'X' del DSL.",
    },
    {
      type: 'expr_constant_number',
      message0: 'constante número %1',
      args0: [{ type: 'field_number', name: 'VAL', value: 0 }],
      output: 'Expression',
      colour: COLOR_LITERAL,
    },
    { type: 'expr_current_date', message0: 'CURRENT_DATE', output: 'Expression', colour: COLOR_LITERAL },
    { type: 'expr_null', message0: 'NULL', output: 'Expression', colour: COLOR_LITERAL },

    // CASE WHEN
    {
      type: 'expr_case_when',
      message0: 'Si %1 Entonces %2 Sino %3',
      args0: [
        { type: 'input_value', name: 'COND', check: 'Condition' },
        { type: 'input_value', name: 'THEN', check: 'Expression' },
        { type: 'input_value', name: 'ELSE', check: 'Expression' },
      ],
      output: 'Expression',
      colour: COLOR_CASE,
      inputsInline: false,
      tooltip: 'Traduce "Si <cond> Entonces <expr> Sino <expr>" a CASE WHEN.',
    },

    // Condiciones — prefijo "· " da área draggable a la izquierda
    {
      type: 'cond_equals',
      message0: '· %1 = %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Expression' },
        { type: 'input_value', name: 'B', check: 'Expression' },
      ],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_not_equals',
      message0: '· %1 <> %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Expression' },
        { type: 'input_value', name: 'B', check: 'Expression' },
      ],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_is_null',
      message0: '· %1 es NULL',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_is_null_or_empty',
      message0: '· %1 es NULL o vacío',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
      tooltip: "Emite (expr IS NULL OR TRIM(expr) = '').",
    },
    {
      type: 'cond_is_number',
      message0: '· %1 es un número válido',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_is_date',
      message0: '· %1 es una fecha válida (YYYY-MM-DD)',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_and',
      message0: '· %1 AND %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Condition' },
        { type: 'input_value', name: 'B', check: 'Condition' },
      ],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_or',
      message0: '· %1 OR %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Condition' },
        { type: 'input_value', name: 'B', check: 'Condition' },
      ],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_not',
      message0: 'NOT %1',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Condition' }],
      output: 'Condition',
      colour: COLOR_CASE,
      inputsInline: true,
    },
    {
      type: 'cond_raw',
      message0: 'SQL crudo (cond) %1',
      args0: [{ type: 'field_input', name: 'RAW', text: "col1 = 'X'" }],
      output: 'Condition',
      colour: COLOR_RAW,
      tooltip: 'Escape hatch: condición SQL escrita a mano.',
    },

    // Surrogate Key
    {
      type: 'expr_md5_surrogate',
      message0: 'clave subrogada MD5 con columnas %1 %2 %3 %4 %5',
      args0: [
        { type: 'input_value', name: 'COL1', check: 'Expression' },
        { type: 'input_value', name: 'COL2', check: 'Expression' },
        { type: 'input_value', name: 'COL3', check: 'Expression' },
        { type: 'input_value', name: 'COL4', check: 'Expression' },
        { type: 'input_value', name: 'COL5', check: 'Expression' },
      ],
      output: 'Expression',
      colour: COLOR_SK,
      inputsInline: false,
      tooltip: 'Emite MD5(COALESCE(CAST(c1 AS VARCHAR),\'\') || \'-\' || ...).',
    },

    // Funciones SQL
    {
      type: 'expr_cast',
      message0: 'CAST(%1 AS %2)',
      args0: [
        { type: 'input_value', name: 'EXPR', check: 'Expression' },
        {
          type: 'field_dropdown',
          name: 'TYPE',
          options: [
            ['VARCHAR', 'VARCHAR'],
            ['VARCHAR(100)', 'VARCHAR(100)'],
            ['INTEGER', 'INTEGER'],
            ['DECIMAL(18,2)', 'DECIMAL(18,2)'],
            ['DATE', 'DATE'],
            ['TIMESTAMP', 'TIMESTAMP'],
            ['CHAR(1)', 'CHAR(1)'],
          ],
        },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_coalesce',
      message0: 'COALESCE(%1, %2)',
      args0: [
        { type: 'input_value', name: 'A', check: 'Expression' },
        { type: 'input_value', name: 'B', check: 'Expression' },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_nullif',
      message0: 'NULLIF(%1, %2)',
      args0: [
        { type: 'input_value', name: 'A', check: 'Expression' },
        { type: 'input_value', name: 'B', check: 'Expression' },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_concat',
      message0: '· %1 || %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Expression' },
        { type: 'input_value', name: 'B', check: 'Expression' },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_trim',
      message0: 'TRIM(%1)',
      args0: [{ type: 'input_value', name: 'EXPR', check: 'Expression' }],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_substr',
      message0: 'SUBSTR(%1, %2, %3)',
      args0: [
        { type: 'input_value', name: 'EXPR', check: 'Expression' },
        { type: 'field_number', name: 'START', value: 1 },
        { type: 'field_number', name: 'LEN', value: 2 },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },
    {
      type: 'expr_to_date',
      message0: "TO_DATE(%1, '%2')",
      args0: [
        { type: 'input_value', name: 'EXPR', check: 'Expression' },
        { type: 'field_input', name: 'FORMAT', text: 'YYYY-MM-DD' },
      ],
      output: 'Expression',
      colour: COLOR_FUNC,
      inputsInline: true,
    },

    // Escape hatch
    {
      type: 'expr_raw_sql',
      message0: 'SQL crudo (expr) %1',
      args0: [{ type: 'field_input', name: 'RAW', text: 'TRIM(col1)' }],
      output: 'Expression',
      colour: COLOR_RAW,
      tooltip: 'Cuando ningún bloque alcanza, SQL directo.',
    },
    {
      type: 'expr_subselect',
      message0: 'Subconsulta (SELECT) %1',
      args0: [{ type: 'field_input', name: 'RAW', text: "SELECT id FROM dim_x WHERE cod = 'X'" }],
      output: 'Expression',
      colour: COLOR_RAW,
      tooltip: 'Equivale al patrón "default <SELECT>" del DSL.',
    },
  ]);

  // Generador SQL
  const SQL = new Blockly.Generator('SQL') as unknown as SqlGenerator;
  SQL.ORDER_ATOMIC = 0;
  SQL.ORDER_FUNCTION_CALL = 1;
  SQL.ORDER_CONCAT = 3;
  SQL.ORDER_COMPARISON = 4;
  SQL.ORDER_NOT = 5;
  SQL.ORDER_AND = 6;
  SQL.ORDER_OR = 7;
  SQL.ORDER_CASE = 8;
  SQL.ORDER_NONE = 99;

  // scrub_ es part de Generator; algunos types no lo exponen pero existe en runtime.
  (SQL as unknown as { scrub_: (block: Blockly.Block, code: string, thisOnly?: boolean) => string }).scrub_ =
    function (block, code, thisOnly) {
      const next = block.nextConnection && block.nextConnection.targetBlock();
      if (next && !thisOnly) {
        return code + '\n' + SQL.blockToCode(next);
      }
      return code;
    };

  const val = (block: Blockly.Block, name: string, order?: number): string =>
    SQL.valueToCode(block, name, order ?? SQL.ORDER_NONE);

  SQL.forBlock['transform_root'] = (block) => val(block, 'EXPR', SQL.ORDER_NONE) || 'NULL';

  SQL.forBlock['expr_source_col'] = (block) => [
    block.getFieldValue('NAME').trim() || 'NULL',
    SQL.ORDER_ATOMIC,
  ];
  SQL.forBlock['expr_constant_text'] = (block) => [
    "'" + escapeStr(block.getFieldValue('VAL')) + "'",
    SQL.ORDER_ATOMIC,
  ];
  SQL.forBlock['expr_constant_number'] = (block) => [
    String(block.getFieldValue('VAL')),
    SQL.ORDER_ATOMIC,
  ];
  SQL.forBlock['expr_current_date'] = () => ['CURRENT_DATE', SQL.ORDER_ATOMIC];
  SQL.forBlock['expr_null'] = () => ['NULL', SQL.ORDER_ATOMIC];

  SQL.forBlock['expr_case_when'] = (block) => {
    const cond = val(block, 'COND') || 'TRUE';
    const then = val(block, 'THEN') || 'NULL';
    const els = val(block, 'ELSE') || 'NULL';
    return [`CASE WHEN ${cond} THEN ${then} ELSE ${els} END`, SQL.ORDER_CASE];
  };

  SQL.forBlock['cond_equals'] = (block) => [
    `${val(block, 'A') || 'NULL'} = ${val(block, 'B') || 'NULL'}`,
    SQL.ORDER_COMPARISON,
  ];
  SQL.forBlock['cond_not_equals'] = (block) => [
    `${val(block, 'A') || 'NULL'} <> ${val(block, 'B') || 'NULL'}`,
    SQL.ORDER_COMPARISON,
  ];
  SQL.forBlock['cond_is_null'] = (block) => [
    `${val(block, 'EXPR') || 'NULL'} IS NULL`,
    SQL.ORDER_COMPARISON,
  ];
  SQL.forBlock['cond_is_null_or_empty'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    return [`(${e} IS NULL OR TRIM(${e}) = '')`, SQL.ORDER_COMPARISON];
  };
  SQL.forBlock['cond_is_number'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    return [`TRIM(${e}) ~ '^-?[0-9]+([.][0-9]+)?$'`, SQL.ORDER_COMPARISON];
  };
  SQL.forBlock['cond_is_date'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    return [`TRIM(${e}) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`, SQL.ORDER_COMPARISON];
  };
  SQL.forBlock['cond_and'] = (block) => [
    `(${val(block, 'A') || 'TRUE'} AND ${val(block, 'B') || 'TRUE'})`,
    SQL.ORDER_AND,
  ];
  SQL.forBlock['cond_or'] = (block) => [
    `(${val(block, 'A') || 'TRUE'} OR ${val(block, 'B') || 'TRUE'})`,
    SQL.ORDER_OR,
  ];
  SQL.forBlock['cond_not'] = (block) => [
    `NOT (${val(block, 'EXPR') || 'TRUE'})`,
    SQL.ORDER_NOT,
  ];
  SQL.forBlock['cond_raw'] = (block) => [
    block.getFieldValue('RAW').trim() || 'TRUE',
    SQL.ORDER_NONE,
  ];

  SQL.forBlock['expr_md5_surrogate'] = (block) => {
    const parts = ['COL1', 'COL2', 'COL3', 'COL4', 'COL5']
      .map((slot) => val(block, slot))
      .filter((x) => x && x !== 'NULL');
    if (parts.length === 0) return ['MD5(NULL)', SQL.ORDER_FUNCTION_CALL];
    const inner = parts.map((p) => `COALESCE(CAST(${p} AS VARCHAR), '')`).join(" || '-' || ");
    return [`MD5(${inner})`, SQL.ORDER_FUNCTION_CALL];
  };

  SQL.forBlock['expr_cast'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    const t = block.getFieldValue('TYPE');
    return [`CAST(${e} AS ${t})`, SQL.ORDER_FUNCTION_CALL];
  };
  SQL.forBlock['expr_coalesce'] = (block) => [
    `COALESCE(${val(block, 'A') || 'NULL'}, ${val(block, 'B') || 'NULL'})`,
    SQL.ORDER_FUNCTION_CALL,
  ];
  SQL.forBlock['expr_nullif'] = (block) => [
    `NULLIF(${val(block, 'A') || 'NULL'}, ${val(block, 'B') || 'NULL'})`,
    SQL.ORDER_FUNCTION_CALL,
  ];
  SQL.forBlock['expr_concat'] = (block) => [
    `${val(block, 'A', SQL.ORDER_CONCAT) || "''"} || ${val(block, 'B', SQL.ORDER_CONCAT) || "''"}`,
    SQL.ORDER_CONCAT,
  ];
  SQL.forBlock['expr_trim'] = (block) => [
    `TRIM(${val(block, 'EXPR') || 'NULL'})`,
    SQL.ORDER_FUNCTION_CALL,
  ];
  SQL.forBlock['expr_substr'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    const start = block.getFieldValue('START');
    const len = block.getFieldValue('LEN');
    return [`SUBSTR(${e}, ${start}, ${len})`, SQL.ORDER_FUNCTION_CALL];
  };
  SQL.forBlock['expr_to_date'] = (block) => {
    const e = val(block, 'EXPR') || 'NULL';
    const fmt = block.getFieldValue('FORMAT');
    return [`TO_DATE(${e}, '${escapeStr(fmt)}')`, SQL.ORDER_FUNCTION_CALL];
  };

  SQL.forBlock['expr_raw_sql'] = (block) => [
    block.getFieldValue('RAW').trim() || 'NULL',
    SQL.ORDER_NONE,
  ];
  SQL.forBlock['expr_subselect'] = (block) => {
    const raw = block.getFieldValue('RAW').trim().replace(/\s+/g, ' ');
    return [`(${raw})`, SQL.ORDER_ATOMIC];
  };

  sqlGenerator = SQL;
  initialized = true;
  return SQL;
}

export const TOOLBOX: Blockly.utils.toolbox.ToolboxDefinition = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Raíz',
      colour: COLOR_ROOT,
      contents: [{ kind: 'block', type: 'transform_root' }],
    },
    {
      kind: 'category',
      name: 'Identidad / Literal',
      colour: COLOR_LITERAL,
      contents: [
        { kind: 'block', type: 'expr_source_col' },
        { kind: 'block', type: 'expr_constant_text' },
        { kind: 'block', type: 'expr_constant_number' },
        { kind: 'block', type: 'expr_current_date' },
        { kind: 'block', type: 'expr_null' },
      ],
    },
    {
      kind: 'category',
      name: 'Condicional (Si/Entonces/Sino)',
      colour: COLOR_CASE,
      contents: [
        { kind: 'block', type: 'expr_case_when' },
        { kind: 'block', type: 'cond_equals' },
        { kind: 'block', type: 'cond_not_equals' },
        { kind: 'block', type: 'cond_is_null' },
        { kind: 'block', type: 'cond_is_null_or_empty' },
        { kind: 'block', type: 'cond_is_number' },
        { kind: 'block', type: 'cond_is_date' },
        { kind: 'block', type: 'cond_and' },
        { kind: 'block', type: 'cond_or' },
        { kind: 'block', type: 'cond_not' },
        { kind: 'block', type: 'cond_raw' },
      ],
    },
    {
      kind: 'category',
      name: 'Surrogate Key',
      colour: COLOR_SK,
      contents: [{ kind: 'block', type: 'expr_md5_surrogate' }],
    },
    {
      kind: 'category',
      name: 'Funciones SQL',
      colour: COLOR_FUNC,
      contents: [
        { kind: 'block', type: 'expr_cast' },
        { kind: 'block', type: 'expr_coalesce' },
        { kind: 'block', type: 'expr_nullif' },
        { kind: 'block', type: 'expr_concat' },
        { kind: 'block', type: 'expr_trim' },
        { kind: 'block', type: 'expr_substr' },
        { kind: 'block', type: 'expr_to_date' },
      ],
    },
    {
      kind: 'category',
      name: 'Escape hatch',
      colour: COLOR_RAW,
      contents: [
        { kind: 'block', type: 'expr_raw_sql' },
        { kind: 'block', type: 'expr_subselect' },
      ],
    },
  ],
};

export const SEED_XML = `<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="transform_root" x="40" y="40" deletable="false"></block>
</xml>`;
