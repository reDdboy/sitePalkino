import type { Metadata } from 'next';
import { connection } from 'next/server';
import { headers } from 'next/headers';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import './styles/globals.css'
import Header from './components/Header';
import Footer from './components/Footer'
import { ThemeProvider } from './components/ThemeProvider/ThemeProvider';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin', 'cyrillic'], display: 'swap', variable: '--font-inter' });
const cormorant = Cormorant_Garamond({ subsets: ['cyrillic'], weight: ['500', '600', '700'], display: 'swap', variable: '--font-cormorant' });

export const metadata: Metadata = {
    title: 'Храм Преподобного Серафима Саровского',
    description: 'Официальный сайт храма Серафима Саровского',
    keywords: 'храм, Серафим Саровский, храм Палкино, Палкино, православие',
    authors: [{ name: 'Храмы Прп. Серафима Саровского и Св. Николая Чудотворца на Дору' }],
    openGraph: {
        title: 'Храм Преподобного Серафима Саровского',
        description: 'Официальный сайт храма в селе Палкино',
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
                <link rel="icon" type="image/jpeg" href="/hram.jpg" />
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
