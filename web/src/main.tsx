import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { SessionProvider } from './shims/next-auth-react';
import '../../src/app/globals.css';
import './index.css';

// 라우터 basename: SPA 가 서빙되는 경로에 맞춘다.
// - 개발 서버: BASE_URL='/'
// - /spa 배포: BASE_URL='/spa/'
// - 루트 서빙(통합 배포): VITE_ROUTER_BASE='' → basename 없음 (에셋은 /spa/assets 유지)
const routerBase = import.meta.env.VITE_ROUTER_BASE ?? import.meta.env.BASE_URL;
const basename = routerBase.replace(/\/$/, '') || undefined;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <SessionProvider>
        <App />
        <Toaster position="top-right" />
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
