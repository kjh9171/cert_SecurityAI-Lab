import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { SessionProvider } from './shims/next-auth-react';
import '../../src/app/globals.css';
import './index.css';

// Next 앱의 /spa 하위 경로에 통합 배포될 때도 라우팅이 동작하도록 basename 을 맞춘다.
// (개발 서버: BASE_URL='/', 통합 빌드: BASE_URL='/spa/')
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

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
