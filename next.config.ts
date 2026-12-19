import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/pricing", destination: "/plans", permanent: false },
      { source: "/features/record", destination: "/features#record", permanent: false },
      { source: "/features/research", destination: "/features#research", permanent: false },
      { source: "/features/remind", destination: "/features#remind", permanent: false },
      { source: "/who-its-for", destination: "/why-propsights#who-its-for", permanent: false },
    ];
  },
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
