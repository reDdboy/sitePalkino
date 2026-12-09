import Image from "next/image"

export default function Clergy() {
    return (
        <div className="container mx-auto px-4 pt-8 md:pt-12 pb-16">
            <h1 className="mb-8 text-center font-serif text-3xl font-bold text-foreground sm:text-4xl">
                Духовенство
            </h1>

            <div className="flex flex-col items-center">
                <Image
                    src="/clergy/main.jpg"
                    alt="Иерей Александр Семченко, настоятель храма"
                    width={300}
                    height={200}
                    priority
                    className="rounded-lg shadow-md object-cover"
                />
                <h2 className="font-serif text-2xl font-bold text-center mt-4">
                    Иерей Александр Семченко
                </h2>
                <h3 className="font-serif text-lg text-foreground-muted text-center mt-1">
                    Настоятель храма
                </h3>
            </div>
        </div>
    )
}
