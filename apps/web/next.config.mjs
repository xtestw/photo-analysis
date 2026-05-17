/** @type {import('next').NextConfig} */
const apiPort = process.env.PHOTO_API_PORT || "8100";
const apiTarget =
  process.env.API_PROXY_TARGET || `http://127.0.0.1:${apiPort}`;
const isStaticExport = process.env.NEXT_STATIC_EXPORT === "1";

const nextConfig = {
  ...(isStaticExport ? { output: "export", trailingSlash: true } : {}),
  ...(!isStaticExport
    ? {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: `${apiTarget}/:path*`,
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
