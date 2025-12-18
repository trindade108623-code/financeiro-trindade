import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

const container = document.getElementById('root');
if (!container) {
  throw new Error("Failed to find the root element");
}

try {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (error) {
  console.error("Critical error during React mount:", error);
  container.innerHTML = `<div style="padding: 20px; color: red;">Erro ao carregar o aplicativo. Verifique o console.</div>`;
}