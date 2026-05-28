import { useMemo } from 'react'
import { useProcessStore } from '@/state/store'
import { validateProcess, type ValidationReport } from './validate'

export function useValidationReport(): ValidationReport {
  const process = useProcessStore((s) => s.process)
  return useMemo(() => validateProcess(process), [process])
}
