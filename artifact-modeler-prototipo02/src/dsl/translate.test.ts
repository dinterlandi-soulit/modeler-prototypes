import { describe, expect, it } from 'vitest'
import type {
  DirectMapping,
  FunctionMapping,
  TransformationMapping,
} from '@/types/process'
import {
  buildConditionDsl,
  normalizeStringConcatPlus,
  parseCondition,
  translateCondition,
  translateMapping,
  translateTransformation,
} from './translate'

const destStub = {
  field: 'col',
  type: 'VARCHAR(10)',
  nullable: false,
  isKey: false,
}

describe('translateMapping', () => {
  it('DIRECT_MAPPING devuelve source.field', () => {
    const m: DirectMapping = {
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: 'num_clie', type: 'VARCHAR(10)' },
      destination: destStub,
    }
    expect(translateMapping(m)).toBe('num_clie')
  })

  it('DIRECT_MAPPING con source.field vacío devuelve NULL', () => {
    const m: DirectMapping = {
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: '', type: '' },
      destination: destStub,
    }
    expect(translateMapping(m)).toBe('NULL')
  })

  it('FUNCTION ODATE devuelve CURRENT_DATE', () => {
    const m: FunctionMapping = {
      id: 1,
      type: 'FUNCTION',
      function: 'ODATE fecha del proceso',
      destination: destStub,
    }
    expect(translateMapping(m)).toBe('CURRENT_DATE')
  })

  it('FUNCTION sin reconocer pasa por defecto', () => {
    const m: FunctionMapping = {
      id: 1,
      type: 'FUNCTION',
      function: 'CURRENT_TIMESTAMP',
      destination: destStub,
    }
    expect(translateMapping(m)).toBe('CURRENT_TIMESTAMP')
  })

  it('TRANSFORMATION delega a translateTransformation', () => {
    const m: TransformationMapping = {
      id: 1,
      type: 'TRANSFORMATION',
      transformation: "Constante = 'N'",
      destination: destStub,
    }
    expect(translateMapping(m)).toBe("'N'")
  })
})

describe('translateTransformation', () => {
  it('vacío devuelve NULL', () => {
    expect(translateTransformation('')).toBe('NULL')
    expect(translateTransformation('   ')).toBe('NULL')
  })

  it("Constante con comillas simples → 'X'", () => {
    expect(translateTransformation("Constante = 'N'")).toBe("'N'")
  })

  it("Constante con comillas dobles → 'X' (single)", () => {
    expect(translateTransformation('Constante = "N"')).toBe("'N'")
  })

  it("Constante sin comillas → 'X'", () => {
    expect(translateTransformation('Constante = N')).toBe("'N'")
  })

  it('Constante case-insensitive', () => {
    expect(translateTransformation('CONSTANTE = N')).toBe("'N'")
  })

  it('hash subrogada simple', () => {
    expect(
      translateTransformation('clave subrogada hash(num_clie, proceso_fc)'),
    ).toBe(
      `MD5(COALESCE(CAST(num_clie AS VARCHAR), '') || '-' || COALESCE(CAST(proceso_fc AS VARCHAR), ''))`,
    )
  })

  it('hash con una sola columna', () => {
    expect(translateTransformation('clave subrogada hash(num_clie)')).toBe(
      `MD5(COALESCE(CAST(num_clie AS VARCHAR), ''))`,
    )
  })

  it('hash vacío devuelve MD5 sin args', () => {
    expect(translateTransformation('clave subrogada hash()')).toBe(`MD5('')`)
  })

  it('CAST pass-through', () => {
    expect(translateTransformation('CAST(num_clie AS INTEGER)')).toBe(
      'CAST(num_clie AS INTEGER)',
    )
  })

  it('Concat || pass-through', () => {
    expect(translateTransformation("col_a || '-' || col_b")).toBe(
      "col_a || '-' || col_b",
    )
  })

  it('SQL crudo no reconocido pasa tal cual', () => {
    expect(translateTransformation('UPPER(num_clie)')).toBe('UPPER(num_clie)')
  })
})

describe('translateCondition', () => {
  it('Si simple', () => {
    expect(translateCondition('Si X < 10 Entonces 1 Sino 2')).toBe(
      'CASE WHEN X < 10 THEN 1 ELSE 2 END',
    )
  })

  it('Sino Si encadenado se aplana', () => {
    expect(
      translateCondition('Si A Entonces 1 Sino Si B Entonces 2 Sino 3'),
    ).toBe('CASE WHEN A THEN 1 WHEN B THEN 2 ELSE 3 END')
  })

  it('case-insensitive', () => {
    expect(translateCondition('SI A ENTONCES 1 SINO 2')).toBe(
      'CASE WHEN A THEN 1 ELSE 2 END',
    )
  })

  it('sin Sino: CASE WHEN ... END sin ELSE', () => {
    expect(translateCondition('Si A Entonces 1')).toBe(
      'CASE WHEN A THEN 1 END',
    )
  })

  it('caso real del Excel (padding de ceros)', () => {
    const dsl =
      "Si CAST(num_clie AS INT) < 1000 Entonces '00000' || num_clie Sino num_clie"
    expect(translateCondition(dsl)).toBe(
      "CASE WHEN CAST(num_clie AS INT) < 1000 THEN '00000' || num_clie ELSE num_clie END",
    )
  })

  it('no parsea si no empieza con Si', () => {
    expect(translateCondition('UPPER(x)')).toBe('UPPER(x)')
  })
})

describe('parseCondition + buildConditionDsl', () => {
  it('parse → build es idempotente para simple', () => {
    const dsl = 'Si A Entonces 1 Sino 2'
    const parsed = parseCondition(dsl)
    expect(parsed).toEqual({
      branches: [{ cond: 'A', then: '1' }],
      elseExpr: '2',
    })
    expect(buildConditionDsl(parsed!)).toBe(dsl)
  })

  it('parse → build es idempotente para chain', () => {
    const dsl = 'Si A Entonces 1 Sino Si B Entonces 2 Sino 3'
    const parsed = parseCondition(dsl)
    expect(parsed?.branches).toHaveLength(2)
    expect(parsed?.elseExpr).toBe('3')
    expect(buildConditionDsl(parsed!)).toBe(dsl)
  })

  it('build sin else omite la cláusula Sino final', () => {
    expect(
      buildConditionDsl({
        branches: [{ cond: 'A', then: '1' }],
        elseExpr: '',
      }),
    ).toBe('Si A Entonces 1')
  })

  it('parseCondition devuelve null si no empieza con Si', () => {
    expect(parseCondition('UPPER(x)')).toBeNull()
  })
})

describe('normalizeStringConcatPlus', () => {
  it("literal + columna → literal || columna", () => {
    expect(normalizeStringConcatPlus("'00000' + num_clie")).toBe(
      "'00000' || num_clie",
    )
  })

  it('columna + literal → columna || literal', () => {
    expect(normalizeStringConcatPlus("num_clie + '_x'")).toBe(
      "num_clie || '_x'",
    )
  })

  it('chain de literales', () => {
    expect(normalizeStringConcatPlus("'a' + 'b' + 'c'")).toBe(
      "'a' || 'b' || 'c'",
    )
  })

  it('numérico puro no se toca', () => {
    expect(normalizeStringConcatPlus('1 + 2')).toBe('1 + 2')
  })

  it('translateMapping aplica el normalizador al output final', () => {
    const m: TransformationMapping = {
      id: 1,
      type: 'TRANSFORMATION',
      transformation: "Si X Entonces '0' + col Sino col",
      destination: { field: 'c', type: 'VARCHAR(10)', nullable: false, isKey: false },
    }
    expect(translateMapping(m)).toBe(
      "CASE WHEN X THEN '0' || col ELSE col END",
    )
  })
})
