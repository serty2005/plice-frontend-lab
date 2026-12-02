import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Button, { IconButton } from '../../shared/ui/Button';
import { fieldControlClass } from '../../shared/ui/Field';

const dayIds = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
type DayId = (typeof dayIds)[number];

export type AvailabilityWindow = {
  days: DayId[];
  from: string;
  to: string;
};

type Availability = { windows: AvailabilityWindow[] };

const defaultWindow: AvailabilityWindow = {
  days: ['mon', 'tue', 'wed', 'thu', 'fri'],
  from: '11:00',
  to: '15:00',
};

// parseAvailability поддерживает целевую схему и старую запись {days:[...]}; неизвестный
// JSON не перезаписывается до первого явного действия оператора в редакторе.
export function parseAvailability(raw: string): { value: Availability; supported: boolean } {
  try {
    const parsed = JSON.parse(raw || '{}') as Record<string, unknown>;
    if (Object.keys(parsed).length === 0) return { value: { windows: [] }, supported: true };
    if (Array.isArray(parsed.windows)) {
      const windows = parsed.windows
        .map(toAvailabilityWindow)
        .filter((window): window is AvailabilityWindow => window !== null);
      return { value: { windows }, supported: windows.length === parsed.windows.length };
    }
    if (Array.isArray(parsed.days)) {
      const days = parsed.days.filter(isDayId);
      return {
        value: { windows: days.length ? [{ days, from: '00:00', to: '23:59' }] : [] },
        supported: days.length === parsed.days.length,
      };
    }
  } catch {
    // Ошибка показывается безопасным локализованным сообщением ниже, raw payload не выводится.
  }
  return { value: { windows: [] }, supported: false };
}

export function serializeAvailability(value: Availability): string {
  return value.windows.length ? JSON.stringify(value) : '{}';
}

function toAvailabilityWindow(value: unknown): AvailabilityWindow | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.days) || typeof candidate.from !== 'string' || typeof candidate.to !== 'string') return null;
  const days = candidate.days.filter(isDayId);
  if (days.length !== candidate.days.length) return null;
  return { days, from: candidate.from, to: candidate.to };
}

function isDayId(value: unknown): value is DayId {
  return typeof value === 'string' && dayIds.includes(value as DayId);
}

export default function AvailabilityEditor({ value, onChange, disabled }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const parsed = useMemo(() => parseAvailability(value), [value]);
  const windows = parsed.value.windows;

  const update = (next: AvailabilityWindow[]) => onChange(serializeAvailability({ windows: next }));

  return (
    <div className="space-y-3 rounded border border-pos-border bg-pos-surface-raised p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-pos-text-primary">{t('catalogMenu.availability.title')}</p>
          <p className="mt-0.5 text-xs text-pos-text-muted">
            {windows.length ? t('catalogMenu.availability.windowsHint') : t('catalogMenu.availability.always')}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          disabled={disabled}
          onClick={() => update([...windows, { ...defaultWindow, days: [...defaultWindow.days] }])}
        >
          {t('catalogMenu.availability.addWindow')}
        </Button>
      </div>

      {!parsed.supported ? (
        <p className="rounded bg-pos-warning-soft px-3 py-2 text-xs text-pos-warning">
          {t('catalogMenu.availability.unsupported')}
        </p>
      ) : null}

      {windows.map((window, index) => (
        <div key={index} className="space-y-3 rounded border border-pos-border bg-pos-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-pos-text-secondary">
              {t('catalogMenu.availability.window')} {index + 1}
            </span>
            <IconButton
              icon={Trash2}
              label={t('catalogMenu.availability.removeWindow')}
              variant="ghost"
              disabled={disabled}
              onClick={() => update(windows.filter((_, windowIndex) => windowIndex !== index))}
            />
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label={t('catalogMenu.availability.days')}>
            {dayIds.map((day) => {
              const selected = window.days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled || (selected && window.days.length === 1)}
                  onClick={() => {
                    const days = selected ? window.days.filter((value) => value !== day) : [...window.days, day];
                    update(windows.map((value, windowIndex) => windowIndex === index ? { ...value, days } : value));
                  }}
                  className={`h-7 min-w-7 max-[800px]:h-9 max-[800px]:min-w-9 rounded px-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    selected ? 'bg-pos-accent text-pos-surface' : 'bg-pos-surface-raised text-pos-text-muted hover:text-pos-text-primary'
                  }`}
                >
                  {t(`catalogMenu.availability.dayLabels.${day}`)}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-pos-text-secondary">
              <span>{t('catalogMenu.availability.from')}</span>
              <input
                type="time"
                required
                max={window.to}
                value={window.from}
                disabled={disabled}
                className={fieldControlClass()}
                onChange={(event) => update(windows.map((value, windowIndex) => windowIndex === index ? { ...value, from: event.target.value } : value))}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-pos-text-secondary">
              <span>{t('catalogMenu.availability.to')}</span>
              <input
                type="time"
                required
                min={window.from}
                value={window.to}
                disabled={disabled}
                className={fieldControlClass()}
                onChange={(event) => update(windows.map((value, windowIndex) => windowIndex === index ? { ...value, to: event.target.value } : value))}
              />
            </label>
          </div>
        </div>
      ))}
    </div>
  );
}
