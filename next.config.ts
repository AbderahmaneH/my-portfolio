import type { NextConfig } from "next";

// On GitHub Pages the site lives under /my-portfolio; the deploy workflow sets this.
// Local builds leave it empty and serve from the root.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Fully static: deploys to Vercel, Netlify or GitHub Pages as plain files in /out.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: __dirname },
};

export default nextConfig;
