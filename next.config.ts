import type { NextConfig } from "next";

// Static site (GitHub Pages). NEXT_PUBLIC_BASE_PATH is "/wedding-planner" in the Pages build,
// empty for local development.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
