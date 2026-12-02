import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './shared/i18n/I18nProvider';
// Onest (SIL OFL) входит в бандл приложения: без запросов к внешним шрифтовым CDN.
import '@fontsource-variable/onest';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
