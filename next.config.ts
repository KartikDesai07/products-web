import type { NextConfig } from "next";

// Applied to every route. HSTS is handled by the platform (Vercel);
// frame-ancestors 'none' supersedes X-Frame-Options in modern browsers —
// both are sent for older ones.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  // Keep mongoose out of the bundler — it needs Node's own module system.
  serverExternalPackages: ["mongoose"],
  async headers() {
    return [
      { source: "/(.*)", headers: SECURITY_HEADERS },
      // Admin surfaces carry PII / credential metadata — never cache them.
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
