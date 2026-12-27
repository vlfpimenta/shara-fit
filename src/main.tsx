import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

const emProducao = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);

if ('serviceWorker' in navigator && emProducao) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('raiz') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
