import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  transpilePackages: ["three"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
