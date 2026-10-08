import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static: deploys to Vercel, Netlify or GitHub Pages as plain files in /out.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: __dirname },
};

export default nextConfig;
