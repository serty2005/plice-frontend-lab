import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './shared/AppErrorBoundary.tsx';
import {installFrontendDiagnostics} from './shared/frontendLogger.ts';
import './index.css';

installFrontendDiagnostics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
