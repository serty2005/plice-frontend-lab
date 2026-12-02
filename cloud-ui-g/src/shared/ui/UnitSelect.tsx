import type { MeasurementUnit } from '../api/types';
import { useI18n } from '../i18n/I18nProvider';
import { fieldControlClass } from './Field';

type Props = {
  id: string;
  value: string;
  units: MeasurementUnit[];
  allowEmpty?: boolean;
  disabled?: boolean;
  hasError?: boolean;
  onChange: (value: string) => void;
};

// UnitSelect — общий выбор единицы измерения для строк техкарты и складских
// документов: сохраненная на строке единица остается в списке, даже если она
// больше не входит в переданный (например, отфильтрованный) справочник.
export default function UnitSelect({ id, value, units, allowEmpty = false, disabled, hasError, onChange }: Props) {
  const { t } = useI18n();
  const codes = units.map((unit) => unit.code);
  const options = codes.some((code) => code.toLowerCase() === value.toLowerCase()) || !value ? codes : [value, ...codes];
  return (
    <select
      id={id}
      className={fieldControlClass(hasError)}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      aria-label={t('inventory.unit')}
    >
      {allowEmpty ? <option value="">{t('inventory.recipes.selectUnit')}</option> : null}
      {options.map((code) => <option key={code} value={code}>{code}</option>)}
    </select>
  );
}
