import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { MappingKind } from '@/domain/types';

interface Props {
  value: MappingKind;
  onChange: (next: MappingKind) => void;
}

const KIND_STYLE: Record<MappingKind, string> = {
  DIRECT_MAPPING: 'text-emerald-700 dark:text-emerald-300',
  TRANSFORMATION: 'text-violet-700 dark:text-violet-300',
  FUNCTION: 'text-amber-700 dark:text-amber-300',
};

const KIND_LABEL: Record<MappingKind, string> = {
  DIRECT_MAPPING: 'Directo',
  TRANSFORMATION: 'Transform',
  FUNCTION: 'Función',
};

export function KindCell({ value, onChange }: Props) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as MappingKind)}>
      <SelectTrigger
        className={cn(
          'h-7 border-0 bg-transparent shadow-none hover:bg-accent/50 px-1 text-xs font-medium',
          KIND_STYLE[value],
        )}
      >
        <SelectValue>{KIND_LABEL[value]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="DIRECT_MAPPING">Directo</SelectItem>
        <SelectItem value="TRANSFORMATION">Transformación</SelectItem>
        <SelectItem value="FUNCTION">Función</SelectItem>
      </SelectContent>
    </Select>
  );
}
