/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 라우터 basename (미설정 시 BASE_URL 사용). 빈 문자열이면 루트 서빙. */
  readonly VITE_ROUTER_BASE?: string;
}
