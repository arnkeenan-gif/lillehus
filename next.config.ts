import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // The shop was called "bageri" until Kristine named it "Bagværk" (October 2026).
    return [
      { source: "/bageri", destination: "/bagvaerk", permanent: true },
      { source: "/bageri/:path*", destination: "/bagvaerk/:path*", permanent: true },
    ];
  },
  images: {
    // 75 for everything, 90 for the hero photos (Next only serves listed qualities).
    qualities: [75, 90],
    remotePatterns: [
      // Photos Kristine uploads in Sanity Studio, from this project only, so the image optimizer is not an open proxy.
      { protocol: "https", hostname: "cdn.sanity.io", pathname: `/images/${process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "none"}/**` },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other site may show these pages (and the Studio) in a frame.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
