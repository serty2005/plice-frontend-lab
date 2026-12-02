export type TechnicalOption = {
  value: string;
  label?: string;
  labelKey?: string;
};

export const businessDayModeOptions: TechnicalOption[] = [
  { value: 'standard', labelKey: 'technical.businessDayModes.standard' },
  { value: '24_7', labelKey: 'technical.businessDayModes.twentyFourSeven' },
];

export const businessDayBoundaryOptions: TechnicalOption[] = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, '0');
  const minutes = index % 2 === 0 ? '00' : '30';
  const value = `${hours}:${minutes}`;
  return { value, label: value };
});

export function includeCurrentOption(options: TechnicalOption[], current: string, fallbackPrefix: string) {
  if (!current || options.some((option) => option.value === current)) return options;
  return [{ value: current, label: current, labelKey: `${fallbackPrefix}.${current.replace(/[:/]/g, '_').toLowerCase()}` }, ...options];
}
