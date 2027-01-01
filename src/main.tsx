import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n/content';
import App from './App';
import { DEFAULT_LOCALE, ensureContentPack, I18nProvider, loadSavedLocale } from './i18n';
import { adjustDesktopPwaWindowSize, initPwaInstallCapture, registerServiceWorker } from './ui/pwa';
import './index.css';

initPwaInstallCapture();
adjustDesktopPwaWindowSize();
registerServiceWorker();

async function bootstrap() {
  // Only English users download the content translation pack; zh-CN renders immediately.
  const savedLocale = loadSavedLocale();
  if (savedLocale !== DEFAULT_LOCALE) {
    await ensureContentPack(savedLocale);
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>
  );
}

void bootstrap();
