import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './i18n';
import { adjustDesktopPwaWindowSize, initPwaInstallCapture, registerServiceWorker } from './ui/pwa';
import './index.css';

initPwaInstallCapture();
adjustDesktopPwaWindowSize();
registerServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);
