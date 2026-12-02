type PercentInputProps = {
  id: string;
  valueBasisPoints: number;
  onChangeBasisPoints: (basisPoints: number) => void;
  disabled?: boolean;
};

// Ставки/проценты хранятся в backend как basis points (10000 = 100%), см.
// docs/backend/PRICING-TAXES-CONTRACT.md. Компонент показывает привычный "%" оператору
// и конвертирует туда-обратно, не меняя единицу хранения.
export default function PercentInput({ id, valueBasisPoints, onChangeBasisPoints, disabled }: PercentInputProps) {
  const display = (valueBasisPoints / 100).toString();
  return (
    <div className="ui-money">
      <input
        id={id}
        inputMode="decimal"
        value={display}
        onChange={(event) => {
          const parsed = Number(event.target.value.replace(',', '.'));
          onChangeBasisPoints(Number.isFinite(parsed) ? Math.round(parsed * 100) : 0);
        }}
        disabled={disabled}
        className="w-full border-none bg-transparent p-0 text-sm font-sans text-pos-text-primary outline-none [font-variant-numeric:tabular-nums]"
      />
      <span className="ml-1 shrink-0 text-sm text-pos-text-secondary">%</span>
    </div>
  );
}
