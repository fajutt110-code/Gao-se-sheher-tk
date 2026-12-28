import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline service worker immediately so the entire game works with data/Wi-Fi off
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // All assets cached locally for complete offline play
    },
    onRegisterError() {
      // Gracefully continue inside local/APK WebView contexts without SW support
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
