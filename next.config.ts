import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pictures and films stay in the browser for a day, instead of being asked about on every visit.
  headers: async () => ['/assets/:path*', '/covers/:path*'].map(source => ({
    source, headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
  })),
};

export default nextConfig;
