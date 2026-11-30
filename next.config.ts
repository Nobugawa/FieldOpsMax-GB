import type { NextConfig } from "next";

/**
 * Unset locally so the dev server stays at /.
 * GitHub Actions sets this from actions/configure-pages (`/FieldOpsMax-GB`).
 */
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
