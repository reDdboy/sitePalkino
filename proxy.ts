import { NextRequest, NextResponse } from 'next/server';

const isDev = process.env.NODE_ENV !== 'production';

function buildCsp(nonce: string): string {
    return [
        "default-src 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        `script-src 'self' 'nonce-${nonce}' https://widget.dybka.ru${isDev ? " 'unsafe-eval'" : ''}`,
        `style-src 'self' 'nonce-${nonce}'`,
        "style-src-attr 'unsafe-inline'",
        "img-src 'self' data: blob: https://serafimpalkino.cerkov.ru http://localhost:3001 http://127.0.0.1:3001",
        "font-src 'self' data:",
        "connect-src 'self' https://serafimpalkino.cerkov.ru http://localhost:3001 http://127.0.0.1:3001 ws: wss:",
        "frame-src 'self' https://yandex.ru https://api-maps.yandex.ru https://widget.dybka.ru",
        "object-src 'none'"
    ].join('; ');
}

export function proxy(request: NextRequest) {
    const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
    const csp = buildCsp(nonce);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);
    requestHeaders.set('Content-Security-Policy', csp);

    const response = NextResponse.next({
        request: { headers: requestHeaders }
    });
    response.headers.set('Content-Security-Policy', csp);
    return response;
}

export const config = {
    matcher: [
        {
            source: '/((?!api|_next/static|_next/image|favicon.ico|widget.html).*)',
            missing: [
                { type: 'header', key: 'next-router-prefetch' },
                { type: 'header', key: 'purpose', value: 'prefetch' }
            ]
        }
    ]
};
