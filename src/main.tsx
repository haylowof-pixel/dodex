import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineNotice } from './components/OfflineNotice';
import { TitleTooltips } from './components/TitleTooltips';
import './index.css';
import './NoirDofus.css';

import { installImageFallback } from './services/imageFallback';
import { dropOldTougliCopies } from './services/tougli';

installImageFallback();
dropOldTougliCopies();
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary fullScreen>
      <App />
      <OfflineNotice />
      <TitleTooltips />
    </ErrorBoundary>
  </React.StrictMode>
);
