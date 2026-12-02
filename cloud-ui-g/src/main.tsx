import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { I18nProvider } from './shared/i18n/I18nProvider';
import { UserProfileProvider } from './shared/profile/UserProfileProvider';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UserProfileProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </UserProfileProvider>
  </StrictMode>,
);
