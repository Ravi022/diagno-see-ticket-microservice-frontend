/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['10.216.243.119'],

  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production',
  },

  async rewrites() {
    // Proxy API calls through Next.js to avoid CORS / hostname mismatches in dev.
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4001";
    const base = apiBase.replace(/\/$/, "");
    return [
      {
        source: "/api/:path*",
        destination: `${base}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${base}/health`,
      },
      // Socket.io uses /socket.io/*
      {
        source: "/socket.io/:path*",
        destination: `${base}/socket.io/:path*`,
      },
    ];
  },
};



module.exports = nextConfig;
