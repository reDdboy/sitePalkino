import type { Metadata } from 'next';
import { connection } from 'next/server';
import { headers } from 'next/headers';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import './styles/globals.css'
import Header from './components/Header';
import Footer from './components/Footer'
import { ThemeProvider } from './components/ThemeProvider/ThemeProvider';
import { Providers } from './providers';
import { SITE } from './lib/site';

const inter = Inter({ subsets: ['latin', 'cyrillic'], display: 'swap', variable: '--font-inter' });
const cormorant = Cormorant_Garamond({ subsets: ['cyrillic'], weight: ['500', '600', '700'], display: 'swap', variable: '--font-cormorant' });

export const metadata: Metadata = {
    metadataBase: new URL(SITE),
    title: 'Храм Преподобного Серафима Саровского',
    description: 'Официальный сайт храма Преподобного Серафима Саровского в селе Палкино: богослужения, новости, история и жизнь прихода.',
    keywords: 'храм, Серафим Саровский, храм Палкино, Палкино, православие',
    authors: [{ name: 'Храмы Прп. Серафима Саровского и Св. Николая Чудотворца на Дору' }],
    openGraph: {
        title: 'Храм Преподобного Серафима Саровского',
        description: 'Официальный сайт храма в селе Палкино',
        siteName: 'Храм Преподобного Серафима Саровского',
        images: [{ url: '/hram.jpg' }],
        type: 'website',
        locale: 'ru_RU',
    },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    // CSP с одноразовым nonce требует динамического рендера на каждый запрос
    await connection();
    const nonce = (await headers()).get('x-nonce') ?? undefined;
    return (
        <html lang="ru" suppressHydrationWarning>
            <head>
                <meta charSet='UTF-8' />
                {/* nonce для библиотек, которые сами вставляют <style> (react-aria/HeroUI) */}
                {nonce && <meta name="csp-nonce" content={nonce} />}
                <link rel="icon" type="image/webp" href="/hram.webp" />
                <meta name="author" content="Семченко Александр" />
            </head>
            <body className={`${inter.variable} ${cormorant.variable} font-inter`}>
                <ThemeProvider
                    attribute="class"
                    defaultTheme="system"
                    enableSystem
                    disableTransitionOnChange
                    nonce={nonce}
                >
                    <Providers>
                        <div className='flex flex-col min-h-screen'>
                            <Header />
                            <main className='flex-1'>{children}</main>
                            <Footer />
                        </div>
                    </Providers>
                </ThemeProvider>
            </body>
        </html>
    );
}
