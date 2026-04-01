/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  experimental: {
    serverComponentsExternalPackages: ['@anthropic-ai/sdk', 'pptxgenjs', 'jspdf'],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Handle node: protocol imports from pptxgenjs
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        stream: false,
        os: false,
        crypto: false,
      }
      // Alias node:fs to empty module
      config.resolve.alias = {
        ...config.resolve.alias,
        'node:fs': false,
        'node:path': false,
        'node:stream': false,
        'node:os': false,
        'node:crypto': false,
      }
    }
    return config
  },
}

module.exports = nextConfig
