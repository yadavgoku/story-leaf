import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a preview build run beside a running `next dev` (NEXT_DIST_DIR=.next-build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  eslint: { ignoreDuringBuilds: true },
  // Artwork in /public/art is already optimised WebP.
  images: { unoptimized: true },
  // Keep the demo clean when shown from a dev server.
  devIndicators: false,
};

export default nextConfig;
