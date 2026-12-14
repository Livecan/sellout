import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Fewer, smaller widths = fewer image versions Cloudinary has to generate (each one costs a
    // transformation credit). Photos are uploaded at most 1200 px wide (src/lib/cloudinary-upload.ts),
    // so larger widths would add nothing.
    deviceSizes: [400, 640, 800, 1200],
    imageSizes: [128, 256],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
