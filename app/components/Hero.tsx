import Image from "next/image"
import Link from "next/link"

export default function Hero() {
    return (
        <section className="relative w-full h-[100svh] min-h-[600px] flex flex-col justify-end pb-32 -mt-[72px]">
            <Image
                src="/hram.webp"
                alt="Храм Преподобного Серафима Саровского в селе Палкино"
                fill
                priority
                sizes="100vw"
                className="object-cover object-center"
            />

            <div className="absolute inset-0 bg-gradient-to-b from-[#16110d]/80 via-[#16110d]/40 to-[#16110d]/90" />

            <div className="relative z-10 w-full max-w-[1200px] mx-auto px-4 md:px-8">
                <p className="text-[#dfb968] uppercase tracking-[0.12em] text-sm font-semibold mb-4">
                    село Палкино, Антроповский район
                </p>

                <h1 className="font-cormorant text-3xl sm:text-4xl md:text-6xl lg:text-7xl leading-[1.05] text-[#fdf8ee] font-bold drop-shadow-2xl break-words">
                    ХРАМ ПРЕПОДОБНОГО СЕРАФИМА САРОВСКОГО ЧУДОТВОРЦА
                </h1>

                {/* <h2 className="font-cormorant text-2xl md:text-4xl text-[#dfb968] font-semibold mt-2">
                    село Палкино, Антроповский район
                </h2> */}

                <div className="flex flex-wrap gap-4 mt-8">
                    <Link
                        href="/schedule"
                        className="bg-brand text-on-accent px-6 py-3 rounded-xl font-semibold hover:bg-brand-hover transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#fdf8ee] focus-visible:outline-offset-2"
                    >
                        Расписание
                    </Link>
                    <Link
                        href="/donate"
                        className="border border-[#fdf8ee]/40 text-[#fdf8ee] px-6 py-3 rounded-xl font-semibold hover:bg-[#fdf8ee]/10 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#fdf8ee] focus-visible:outline-offset-2"
                    >
                        Помочь храму
                    </Link>
                </div>
            </div>
        </section>
    )
}
