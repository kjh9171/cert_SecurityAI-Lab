/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    remotePatterns: [],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async redirects() {
    return [
      {
        source: '/training',
        destination: 'https://www.youtube.com/@zerotrust-AI-Lab',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
