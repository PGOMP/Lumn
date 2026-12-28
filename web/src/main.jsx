import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import DesktopLyricsOverlay from './components/views/DesktopLyricsOverlay.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import './index.css';

const isDesktopLyricsRoute =
  typeof window !== 'undefined' && window.location.hash === '#desktop-lyrics';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {isDesktopLyricsRoute ? <DesktopLyricsOverlay /> : <App />}
    </ErrorBoundary>
  </React.StrictMode>
);
