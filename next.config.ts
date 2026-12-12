import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["openai", "pdf-lib"],
  outputFileTracingIncludes: {
    "/api/schemi/generate": ["./src/lib/schemi/templates/**"],
    "/api/schemi/generate/route": ["./src/lib/schemi/templates/**"],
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
