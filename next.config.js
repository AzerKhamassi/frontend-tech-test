const isProduction = process.env.NODE_ENV === 'production'
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005').origin

/**
 * Content Security Policy: scripts only from this site, network calls only to
 * this site and the API. Production only: in development Next.js needs eval
 * and inline scripts for hot reloading.
 * Inline styles stay allowed for next/image and the avatar colours.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
  ...(isProduction ? [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }] : []),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // End-to-end tests build into their own folder, so they never touch the .next of a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  // Lint runs as its own CI step (npm run lint), not twice during the build.
  eslint: {
    ignoreDuringBuilds: true,
  },
  // French only: sets <html lang="fr"> for screen readers and the locale.
  i18n: {
    locales: ['fr'],
    defaultLocale: 'fr',
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

module.exports = nextConfig
