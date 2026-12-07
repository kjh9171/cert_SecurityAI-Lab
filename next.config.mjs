/** @type {import('next').NextConfig} */

const isProd = process.env.NODE_ENV === 'production';

// 보안 헤더 (CSP 는 인라인 스타일/YouTube 임베드 등 현재 구조와 충돌하여 단계적 도입 예정)
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

const nextConfig = {
  // standalone 출력은 Docker/자체 호스팅용. Vercel은 자체 빌드 파이프라인을 사용한다.
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Landing page: no third party needs to frame it. A minimal CSP keeps
        // this strict without constraining the app's inline styles/scripts the
        // way a full policy would (see the staged note above).
        source: '/',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // Vite SPA 를 루트에서 서빙한다. Next 는 /api 백엔드와 정적 자산만 담당.
        // 제외: /api, /_next, /spa(SPA 에셋), 확장자를 가진 정적 파일
        { source: '/', destination: '/spa/index.html' },
        { source: '/spa', destination: '/spa/index.html' },
        {
          source: '/:path((?!api/|api$|_next/|spa/|.*\\..*).*)',
          destination: '/spa/index.html',
        },
      ],
    };
  },
  webpack: (config, { nextRuntime }) => {
    // Edge runtime 번들에서는 Node 전용 모듈(ioredis/diagnostics_channel)을 제외한다.
    // (레이트리밋은 Edge에서 in-memory fallback 사용)
    if (nextRuntime === 'edge') {
      config.resolve = config.resolve || {};
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        ioredis: false,
      };
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        'diagnostics_channel': false,
      };
    }
    return config;
  },
  experimental: {
    // KISA 정적 스크립트는 런타임에 process.cwd()/scripts 에서 읽으므로
    // 서버리스 함수 번들에 파일을 명시적으로 포함한다.
    outputFileTracingIncludes: {
      '/api/scan/script': ['./scripts/kisa-*.sh'],
    },
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
