import os from "os";
import type { NextConfig } from "next";

function lanHosts() {
  const hosts = ["127.0.0.1", "localhost"];
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const net of nets || []) {
      if (net.family === "IPv4" && !net.internal) hosts.push(net.address);
    }
  }
  return hosts;
}

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [{ source: "/interested", destination: "/cooking", permanent: false }];
  },
  allowedDevOrigins: lanHosts(),
  serverExternalPackages: ["sqlite", "edge-tts-universal"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push("node:sqlite");
    }
    return config;
  },
};

export default nextConfig;
