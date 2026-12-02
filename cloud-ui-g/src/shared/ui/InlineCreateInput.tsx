import EntityLookup from './EntityLookup';

export type InlineCreateOption = { value: string; label?: string; disabled?: boolean };
type Props = {
  id: string; value: string; options: InlineCreateOption[]; addLabel: string;
  onChange: (value: string) => void; onAdd: () => void; disabled?: boolean;
  describedBy?: string; saving?: boolean; placeholder?: string; error?: string; invalid?: boolean;
};

/**
 * Compatibility adapter для существующих строковых справочников. Вся логика
 * combobox, portal, фильтрации и клавиатуры принадлежит EntityLookup.
 */
export default function InlineCreateInput({ id, value, options, addLabel, onChange, onAdd, disabled = false, saving = false, placeholder = '', error, invalid, describedBy }: Props) {
  // Произвольный введенный текст остается query, а не подтвержденной сущностью.
  // Иначе EntityLookup считает его selected value, скрывает create-action и
  // оставляет пустой справочник в неразрешимом состоянии без кнопки добавления.
  const selected = options.find((option) => option.value.trim().toLocaleLowerCase() === value.trim().toLocaleLowerCase()) ?? null;
  return <EntityLookup
    id={id} describedBy={describedBy} value={selected} items={options} getKey={(option) => option.value}
    isItemDisabled={(option) => Boolean(option.disabled)} invalid={invalid}
    getTextValue={(option) => option.value} getSearchText={(option) => `${option.value} ${option.label ?? ''}`}
    renderItem={(option) => <><span className="block font-medium">{option.label ?? option.value}</span>{option.label ? <span className="block truncate font-mono text-pos-text-muted">{option.value}</span> : null}</>}
    onChange={(option) => onChange(option?.value ?? '')} onQueryChange={onChange} onCreate={() => onAdd()}
    placeholder={placeholder} inputLabel={addLabel} openLabel={addLabel} createLabel={addLabel}
    featuredLabel={addLabel} resultsLabel={addLabel} loadingLabel={addLabel} emptyLabel={addLabel}
    error={error} disabled={disabled || saving} maxResults={8}
  />;
}
