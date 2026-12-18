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
    async headers() {
        return [
            {
                // Отдельный документ для стороннего виджета: его inline-скрипты и картинки
                // не должны ослаблять CSP основного сайта.
                source: '/widget.html',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: [
                            "default-src 'self'",
                            "script-src 'self' 'unsafe-inline' https://widget.dybka.ru",
                            "style-src 'unsafe-inline'",
                            "img-src 'self' data: https://fcswidget.pstgu.ru https://*.pstgu.ru",
                            "connect-src 'self' https://widget.dybka.ru https://fcswidget.pstgu.ru https://*.pstgu.ru",
                            "frame-src 'self'",
                            "object-src 'none'",
                            "base-uri 'self'"
                        ].join('; '),
                    },
                ],
            },
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
                ],
            },
        ];
    },
};

module.exports = nextConfig;
