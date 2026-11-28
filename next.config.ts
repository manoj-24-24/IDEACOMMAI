import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keeps file tracing scoped to this project when other lockfiles exist
  // elsewhere on the machine.
  outputFileTracingRoot: path.resolve(process.cwd()),
  async headers() {
    return [
      {
        // The worker must never be served stale, or a broken cache outlives a fix.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
