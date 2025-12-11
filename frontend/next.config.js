/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  images: {
    domains: [],
    unoptimized: false,
  },
  // Enable compression
  compress: true,
  // Production optimizations
  poweredByHeader: false,
  generateEtags: true,
}

module.exports = nextConfig

