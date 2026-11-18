/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === 'production';

const nextConfig = {
    output: isProduction ? 'export' : undefined,
    reactStrictMode: true,
    allowedDevOrigins: ['172.20.10.*'],
    turbopack: {
        root: __dirname,
    },
    images: {
        unoptimized: true,
    },
}

module.exports = nextConfig
