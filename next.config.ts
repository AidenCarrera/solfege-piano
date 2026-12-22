import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

// Analytics is same-origin in production but cross-origin in development.
const analyticsOrigin = isDevelopment ? " https://va.vercel-scripts.com" : "";

// React only needs eval for its development error stacks.
const devEval = isDevelopment ? " 'unsafe-eval'" : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Inline scripts set the theme and JSON-LD. Replacing 'unsafe-inline' with a
  // nonce would force every page to render dynamically.
  `script-src 'self' 'unsafe-inline'${analyticsOrigin}${devEval}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "media-src 'self'",
  `connect-src 'self'${analyticsOrigin}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDevelopment ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

// Next.js already allows localhost, so only a phone on the LAN needs this.
const devOrigin = process.env.DEV_ORIGIN?.trim();

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigin ? [devOrigin] : [],
  poweredByHeader: false,
  reactCompiler: {
    environment: {
      // Audio effects rely on the remaining useMemo and useCallback calls: a new
      // identity would reload samples or cut off notes. The default can vary.
      enablePreserveExistingMemoizationGuarantees: true,
    },
  },
  typedRoutes: true,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
