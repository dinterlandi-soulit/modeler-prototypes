import { Checkbox } from '@/components/ui/checkbox';

interface Props {
  checked: boolean | undefined;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function CheckCell({ checked, onChange, disabled }: Props) {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <Checkbox
        checked={!!checked}
        onCheckedChange={(v) => onChange(v === true)}
        disabled={disabled}
      />
    </div>
  );
}
