import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV !== "production";

function supabaseOrigins(): { http: string[]; ws: string[] } {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!rawUrl) {
    return { http: [], ws: [] };
  }

  try {
    const parsed = new URL(rawUrl);
    const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    return {
      http: [parsed.origin],
      ws: [`${wsProtocol}//${parsed.host}`],
    };
  } catch {
    return { http: [], ws: [] };
  }
}

function contentSecurityPolicy(): string {
  const customSupabase = supabaseOrigins();
  const scriptSources = ["'self'", "'unsafe-inline'", ...(isDevelopment ? ["'unsafe-eval'"] : [])];
  const connectSources = [
    "'self'",
    ...(isDevelopment ? ["ws:", "http:"] : []),
    "https://*.supabase.co",
    "wss://*.supabase.co",
    "https://*.sentry.io",
    "https://*.ingest.sentry.io",
    ...customSupabase.http,
    ...customSupabase.ws,
  ];
  const imgSources = ["'self'", "data:", "blob:", "https://*.supabase.co", ...customSupabase.http];
  const mediaSources = ["'self'", "blob:", "https://*.supabase.co", ...customSupabase.http];
  const frameSources = ["'self'", "blob:", "https://*.supabase.co", ...customSupabase.http];

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'self' blob: https://*.supabase.co",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `img-src ${Array.from(new Set(imgSources)).join(" ")}`,
    `media-src ${Array.from(new Set(mediaSources)).join(" ")}`,
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSources.join(" ")}`,
    `connect-src ${Array.from(new Set(connectSources)).join(" ")}`,
    `frame-src ${Array.from(new Set(frameSources)).join(" ")}`,
    "worker-src 'self' blob:",
    ...(isDevelopment ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  ...(isDevelopment
    ? []
    : [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
