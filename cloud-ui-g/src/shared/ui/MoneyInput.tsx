import { formatMoneyInputMajor, parseMoneyMajorToMinor, type CurrencySettings } from '../utils/format';

type MoneyInputProps = {
  id: string;
  valueMinor: number;
  currency: CurrencySettings;
  onChangeMinor: (minor: number) => void;
  disabled?: boolean;
};

// Единая money-обёртка поверх уже существующих formatMoneyInputMajor/parseMoneyMajorToMinor
// (shared/utils/format.ts) — не новая денежная логика, только общий визуальный контракт вместо
// того, чтобы каждая фича собирала свой инпут с валютным символом заново.
export default function MoneyInput({ id, valueMinor, currency, onChangeMinor, disabled }: MoneyInputProps) {
  return (
    <div className="ui-money">
      {currency.symbol ? <span className="mr-1 shrink-0 text-sm text-pos-text-secondary">{currency.symbol}</span> : null}
      <input
        id={id}
        inputMode="decimal"
        value={formatMoneyInputMajor(valueMinor, currency)}
        onChange={(event) => onChangeMinor(parseMoneyMajorToMinor(event.target.value, currency))}
        disabled={disabled}
        className="h-full w-full appearance-none border-0 bg-transparent p-0 text-sm font-sans text-pos-text-primary outline-none ring-0 [font-variant-numeric:tabular-nums] focus:border-0 focus:outline-none focus:ring-0"
      />
    </div>
  );
}
