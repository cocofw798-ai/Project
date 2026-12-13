import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Defence in depth for the code sandboxes: worker scripts get their own CSP,
   * so even if a global were recovered, the browser refuses network requests.
   * The Python worker may only load its runtime from this origin.
   */
  async headers() {
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [
      { source: "/:path*", headers: [...base, { key: "X-Frame-Options", value: "DENY" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" }] },
      { source: "/workers/js-worker.js", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; script-src 'self' 'unsafe-eval'" }] },
      { source: "/workers/python-worker.mjs", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Pages render from data stored in the learner's browser, so they can't be
    // prerendered with content; validate instant navigation only where opted in.
    instantInsights: { validationLevel: "manual-warning" },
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
