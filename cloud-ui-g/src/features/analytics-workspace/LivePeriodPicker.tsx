import PeriodPicker from './PeriodPicker';
import { presetRange } from './demoModel';
import type { LiveRange } from './liveSalesModel';

const presets = ['week', 'previousWeek', 'last7', 'month', 'previousMonth', 'last30', 'year'];

/** Даты считаются от текущего бизнес-дня ресторана; фиксированная preview-дата не используется. */
export default function LivePeriodPicker({ range, today, onChange }: { range: LiveRange; today: string; onChange: (range: LiveRange) => void }) {
  const active = presets.find(id => { const next = presetRange(id, today); return next.from === range.from && next.to === range.to; }) ?? 'custom';
  return <PeriodPicker presets={presets} active={active} onChoose={id => {
    if (id !== 'custom') onChange(presetRange(id, today));
  }} />;
}
