import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  serverExternalPackages: [
    "msedge-tts",
    "isomorphic-ws",
    "ws",
    "firebase-admin",
    "jwks-rsa",
    "jose",
  ],
  outputFileTracingExcludes: {
    '*': ['./asr-offline-module/**', './poster-assets/**'],
  },
  transpilePackages: ["three"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/models/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/audio/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
