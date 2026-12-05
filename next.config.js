/** @type {import('next').NextConfig} */
const nextConfig = {
    output: process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
    reactStrictMode: true,
    allowedDevOrigins: ['172.20.10.*'],
    turbopack: {
        root: __dirname,
    },
    images: {
        unoptimized: true,
    },
};

module.exports = nextConfig;
