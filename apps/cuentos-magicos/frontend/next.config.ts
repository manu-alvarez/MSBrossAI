import type { NextConfig } from "next";
import withPWAInit from "next-pwa";

const publicMode=process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1";
const basePath=publicMode?(process.env.NEXT_PUBLIC_BASE_PATH||"/MSB/apps/cuentos-magicos"):"/app/cuentos-magicos";
if(publicMode&&!['/MSB/apps/cuentos-magicos','/cuentos-magicos'].includes(basePath))throw new Error('Unsupported public Cuentos route');
const withPWA = withPWAInit({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  publicExcludes: publicMode?["!sw 2.js","!sw 3.js","!harry_potter.mp3"]:undefined,
  runtimeCaching: publicMode?[]:[

    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|mp3|mp4)$/i,
      handler: "CacheFirst",
      options: {
        cacheName: "static-media",
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24 * 7,
        },
      },
    },
    {
      urlPattern: /^https?:\/\/.*\/api\/.*/i,
      handler: "NetworkFirst",
      options: {
        cacheName: "api-cache",
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 5,
        },
      },
    },
  ],
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  output: "export",
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: {
    unoptimized: true
  },
};

export default withPWA(nextConfig);
