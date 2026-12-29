import type { NextConfig } from "next";

const apiBase = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://dev-liga-topskor.jubelse.com"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["pdfjs-dist"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev",
      },
      {
        protocol: "https",
        hostname: "media.jubelse.com",
      },
    ],
  },
  async redirects() {
    // Login lives at "/"; keep old /auth bookmarks working.
    return [{ source: "/auth", destination: "/", permanent: false }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/api/v1/:path*",
          destination: `${apiBase}/api/v1/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
