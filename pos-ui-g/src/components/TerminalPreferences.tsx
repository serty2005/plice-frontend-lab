import { Moon, Sun } from 'lucide-react';
import { useTerminal } from '../features/terminal/useTerminal';
import { useI18n } from '../shared/i18n/I18nProvider';
import { localeLabels, supportedLocales, type Locale } from '../shared/i18n/locales';
import { PosIconButton } from '../shared/ui';

/** Язык и режим темы доступны до PIN; меняется только сохранённое оформление терминала. */
export function TerminalPreferences() {
  const { locale, setLocale, t } = useI18n();
  const { theme, setThemeMode } = useTerminal();
  return <div className="pos-preauth-controls">
    <select aria-label={t('settings.theme.language')} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}
      className="min-h-12 max-w-full border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 text-sm text-[var(--pos-text-primary)]">
      {supportedLocales.map((value) => <option key={value} value={value}>{localeLabels[value]}</option>)}
    </select>
    <PosIconButton label={theme === 'dark' ? t('theme.modeLight') : t('theme.modeDark')}
      icon={theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      onClick={() => setThemeMode(theme === 'dark' ? 'light' : 'dark')} />
  </div>;
}
