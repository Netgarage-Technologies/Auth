import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@node-rs/argon2"],
  output: process.env.OUTPUT_STANDALONE === "true" ? "standalone" : undefined,
  transpilePackages: ["@netgarage/ui", "@netgarage/auth", "@netgarage/api-client"],
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ] }];
  },
  allowedDevOrigins: ["192.168.1.5", "192.168.*", "*.local", "localhost", "127.0.0.1"],
};

export default nextConfig;
