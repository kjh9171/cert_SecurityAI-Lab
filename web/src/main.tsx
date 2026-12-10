import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { SessionProvider } from '@/lib/auth-client';
import { SecurityProvider } from '@/store/useSecurityStore';
import '../../src/app/globals.css';
import './index.css';

// Vite SPA 는 자체 라우터(basename 없음)로 동작한다.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <SecurityProvider>
          <App />
          <Toaster position="top-right" />
        </SecurityProvider>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
