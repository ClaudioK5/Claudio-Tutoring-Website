import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Chromium/Puppeteer out of the webpack bundle; ship the binary via tracing.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    // App Router PDF route — include serverless Chromium bin (required on Vercel).
    "/api/schemi/documents/[id]": [
      "./node_modules/@sparticuz/chromium/bin/**",
    ],
    "/api/schemi/documents/[id]/route": [
      "./node_modules/@sparticuz/chromium/bin/**",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
