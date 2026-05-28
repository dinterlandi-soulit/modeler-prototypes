import { describe, expect, it } from 'vitest'
import type { Process } from '@/types/process'
import { generateOutput } from './index'
import { generateModelSql } from './sql'
import { generateSchemaYaml, generateSourcesYaml } from './yaml'

/**
 * Golden tests del generador.
 *
 * Usa un fixture inline inspirado en `Banco Galicia/Ejemplo de respuesta/`
 * (un Bronze stg_nv.nv_empresas + un Silver c360_temp.nv_party_indiv que lo
 * referencia + un Gold c360_tables.party_indiv que referencia al Silver).
 *
 * Los `toMatchInlineSnapshot` permiten ver el output exacto en el código.
 * Si el generador cambia intencionalmente, correr `npm test -- -u` para
 * re-snapshot.
 */

function fixture(): Process {
  return {
    name: 'Clientes Empresas',
    description: 'Proceso de prueba',
    lastUpdate: '2026-05-21',
    responsible: 'Mariana Barneda',
    changeHistory: [],
    stages: {
      bronze: [
        {
          id: 1,
          source: {
            name: 'NV_empresas',
            system: 'NV',
            description: 'Novedades de Clientes Empresas',
            contact: 'Juan Pérez',
            type: 'TEXT',
            text: {
              server: 'powercenter03',
              path: '\\\\powercenter03\\FTPRoot',
              file: 'NV_empresas',
              fileType: 'TXT',
              recordType: 'Fixed Width',
              headerLines: 1,
              footerLines: 0,
              containsFieldTitles: false,
              frequency: 'Daily',
            },
          },
          destination: {
            schema: 'stg_nv',
            table: 'nv_empresas',
            distributionKey: 'num_clie',
            sortKey: 'num_clie, proceso_fc',
            encode: 'auto',
          },
          mappings: [
            {
              id: 1,
              type: 'DIRECT_MAPPING',
              source: { field: 'empresa_id', type: 'VARCHAR(10)' },
              destination: { field: 'empresa_id', type: 'VARCHAR(10)', nullable: false, isKey: true },
            },
          ],
          before: [],
        },
      ],
      silver: [
        {
          id: 1,
          source: {
            schema: 'stg_nv',
            table: 'nv_empresas',
            filter: 'proceso_fc = FechaProceso(ODATE)',
          },
          destination: {
            schema: 'c360_temp',
            table: 'nv_party_indiv',
            distributionKey: 'party_id',
            sortKey: 'party_id',
            encode: 'auto',
          },
          mappings: [
            {
              id: 1,
              type: 'TRANSFORMATION',
              source: { field: 'num_clie', type: 'VARCHAR(10)' },
              destination: { field: 'party_id', type: 'DECIMAL(18,0)', nullable: false, isKey: true },
              transformation:
                "Si CAST(num_clie AS INT) < 1000 Entonces '00000' + num_clie Sino num_clie",
            },
            {
              id: 2,
              type: 'FUNCTION',
              function: 'ODATE',
              destination: { field: 'proceso_fc', type: 'DATE', nullable: false, isKey: false },
            },
          ],
          before: [
            {
              id: 1,
              description: 'Limpiar staging del día',
              sql: 'DELETE FROM c360_temp.nv_party_indiv',
            },
          ],
        },
      ],
      gold: [
        {
          id: 1,
          source: { schema: 'c360_temp', table: 'nv_party_indiv' },
          destination: { schema: 'c360_tables', table: 'party_indiv' },
          mappings: [
            {
              id: 1,
              type: 'DIRECT_MAPPING',
              source: { field: 'party_id', type: 'DECIMAL(18,0)' },
              destination: { field: 'party_id', type: 'DECIMAL(18,0)', nullable: false, isKey: true },
            },
            {
              id: 2,
              type: 'TRANSFORMATION',
              transformation: 'clave subrogada hash(party_id, proceso_fc)',
              destination: { field: 'party_hk', type: 'VARCHAR(32)', nullable: false, isKey: false },
            },
          ],
          before: [],
        },
      ],
    },
  }
}

describe('generateOutput', () => {
  it('produce slug + lista de archivos esperada', () => {
    const out = generateOutput(fixture())
    expect(out.slug).toBe('clientes_empresas')
    expect(Object.keys(out.files).sort()).toEqual([
      'clientes_empresas.json',
      'marts/nv_party_indiv.sql',
      'marts/party_indiv.sql',
      'marts/schema.yml',
      'sources.yml',
    ])
  })

  it('incluye el process.json portable como artefacto', () => {
    const out = generateOutput(fixture())
    const json = JSON.parse(out.files['clientes_empresas.json']!)
    expect(json.name).toBe('Clientes Empresas')
    expect(json.stages.bronze).toHaveLength(1)
    expect(json.stages.silver).toHaveLength(1)
    expect(json.stages.gold).toHaveLength(1)
  })
})

describe('generateSourcesYaml', () => {
  it('agrupa Bronze steps por destination.schema', () => {
    const yaml = generateSourcesYaml(fixture())
    expect(yaml).toMatchInlineSnapshot(`
      "version: 2

      sources:
        - name: stg_nv
          schema: stg_nv
          tables:
            - name: nv_empresas
              description: Novedades de Clientes Empresas
              columns:
                - name: empresa_id
                  data_type: VARCHAR(10)
                  tests:
                    - not_null
                    - unique
      "
    `)
  })
})

describe('generateSchemaYaml', () => {
  it('lista los modelos Silver + Gold con columns + tests', () => {
    const proc = fixture()
    const steps = [...proc.stages.silver, ...proc.stages.gold]
    const yaml = generateSchemaYaml(steps)
    expect(yaml).toMatchInlineSnapshot(`
      "version: 2

      models:
        - name: nv_party_indiv
          columns:
            - name: party_id
              tests:
                - not_null
                - unique
            - name: proceso_fc
              tests:
                - not_null
        - name: party_indiv
          columns:
            - name: party_id
              tests:
                - not_null
                - unique
            - name: party_hk
              tests:
                - not_null
      "
    `)
  })
})

describe('generateModelSql', () => {
  it('Silver: ref() al Bronze + CASE WHEN + pre_hook + filter', () => {
    const proc = fixture()
    const sql = generateModelSql(proc.stages.silver[0]!, proc)
    expect(sql).toMatchInlineSnapshot(`
      "{{ config(
          schema='c360_temp',
          materialized='table',
          dist='party_id',
          sort=['party_id'],
          encode='auto',
          pre_hook=[
              """DELETE FROM c360_temp.nv_party_indiv"""
          ]
      ) }}

      SELECT
          CASE WHEN CAST(num_clie AS INT) < 1000 THEN '00000' || num_clie ELSE num_clie END AS party_id,
          CURRENT_DATE AS proceso_fc
      FROM {{ ref('nv_empresas') }}
      WHERE proceso_fc = FechaProceso(ODATE)"
    `)
  })

  it('Gold: ref() al Silver + hash MD5', () => {
    const proc = fixture()
    const sql = generateModelSql(proc.stages.gold[0]!, proc)
    expect(sql).toMatchInlineSnapshot(`
      "{{ config(
          schema='c360_tables',
          materialized='table'
      ) }}

      SELECT
          party_id AS party_id,
          MD5(COALESCE(CAST(party_id AS VARCHAR), '') || '-' || COALESCE(CAST(proceso_fc AS VARCHAR), '')) AS party_hk
      FROM {{ ref('nv_party_indiv') }}"
    `)
  })

  it('Source externa sin match → {{ source(...) }} (no ref)', () => {
    const proc = fixture()
    const step = {
      ...proc.stages.silver[0]!,
      source: { schema: 'algo_externo', table: 'tabla_x' },
    }
    const sql = generateModelSql(step, proc)
    expect(sql).toContain(`FROM {{ source('algo_externo', 'tabla_x') }}`)
    expect(sql).not.toContain('ref(')
  })
})
