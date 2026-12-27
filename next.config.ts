import type { NextConfig } from 'next'

// Keep the full site in development. Set this to false to reopen the portfolio.
const contactOnly = process.env.NODE_ENV === 'production'

const nextConfig: NextConfig = {
  env: { CONTACT_ONLY: String(contactOnly) },
  async redirects() {
    if (!contactOnly) return []
    return ['/work/:path*', '/about', '/contact', '/publications'].map(source => ({
      source,
      destination: '/',
      permanent: false,
    }))
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
}

export default nextConfig
