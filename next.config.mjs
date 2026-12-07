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
  output: 'standalone',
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
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
