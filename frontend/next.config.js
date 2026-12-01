/** @type {import('next').NextConfig} */
const isDockerBuild = process.env.BUILD_TARGET === "docker";

const nextConfig = {
  ...(isDockerBuild ? { output: "standalone" } : {}),
  turbopack: {
    resolveAlias: {
      "@/*": "./src/*",
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
        port: "",
        pathname: "/**",
      }
    ],
  },
};

module.exports = nextConfig;
