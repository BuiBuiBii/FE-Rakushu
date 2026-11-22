/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/curator/questions',
        destination: '/curator/question-bank',
        permanent: false,
      },
      {
        source: '/curator/oov',
        destination: '/curator/oov-queue',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
