import type { NextConfig } from "next";
import { getSecurityHeaders } from "./lib/security/headers";

const assetsBaseUrl = process.env.ASSETS_BASE_URL;

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/visualise",
        headers: getSecurityHeaders({ allowWasm: true, assetsBaseUrl }),
      },
      {
        source: "/d/:path*",
        headers: getSecurityHeaders({ allowWasm: true, assetsBaseUrl }),
      },
      {
        source: "/((?!visualise|d/).*)",
        headers: getSecurityHeaders({ allowWasm: false, assetsBaseUrl }),
      },
    ];
  },
  async redirects() {
    return [
      { source: "/interiors", destination: "/", permanent: true },
      { source: "/studio", destination: "/", permanent: true },
      { source: "/aur%C3%A9ve", destination: "/aureve", permanent: true },
    ];
  },
};

export default nextConfig;
