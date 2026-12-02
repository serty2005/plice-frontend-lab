import StatusBadge from '../../shared/ui/StatusBadge';

type Props = {
  enabled: boolean;
  disabled: boolean;
  label: string;
  onChange: () => void;
};

// Общий подписанный switch для lifecycle и restaurant assignment. Смысл уровня
// задаёт вызывающий компонент через label, а role="switch" сохраняет доступное
// keyboard-поведение.
export default function AssignmentToggle({ enabled, disabled, label, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onChange}
      className="inline-flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-pos-accent disabled:cursor-not-allowed disabled:opacity-50"
    >
      <StatusBadge tone={enabled ? 'success' : 'neutral'}>{label}</StatusBadge>
      <span className={`relative h-5 w-9 shrink-0 overflow-hidden rounded-full ${enabled ? 'bg-pos-accent' : 'bg-pos-border-strong'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-pos-surface transition-[left] duration-200 motion-reduce:transition-none ${enabled ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}
