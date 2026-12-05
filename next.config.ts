import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tree-shake the icon library so only imported icons are bundled.
  experimental: {
    optimizePackageImports: [
      "@phosphor-icons/react",
    ],
  },
};

export default nextConfig;
