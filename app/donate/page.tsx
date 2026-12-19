import Container from "../components/ui/Container";
import RequisitesList from "../components/RequisitesList";

import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata({
    title: "Помочь храму — Храм Преподобного Серафима Саровского",
    description:
        "Поддержать храм Преподобного Серафима Саровского в селе Палкино: пожертвования на содержание храма, строительство и нужды прихода.",
    path: "/donate",
});

export default function DonatePage() {
    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <Container>
                <header className="mb-8">
                    <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">Пожертвование</p>
                    <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">Помочь храму</h1>
                    <p className="mt-4 max-w-2xl font-sans text-lg text-foreground-muted">Вместе мы сможем вдохнуть новую жизнь в это святое место</p>
                </header>

                <div className="max-w-3xl mx-auto">
                    <div className="rounded-2xl border border-line bg-surface p-6 md:p-8">
                        <h2 className="font-cormorant text-2xl font-semibold mb-4">Дорогие братья и сестры</h2>
                        <p className="text-foreground leading-relaxed mb-4">Вместе мы сможем вдохнуть новую жизнь в это святое место.</p>
                        <p className="text-foreground leading-relaxed mb-4">Не оставайтесь в стороне, присоединяйтесь к благому делу восстановления храма. Ваши молитвы и пожертвования – это семена, которые прорастут добрыми делами и принесут урожай духовности и веры.</p>

                        <RequisitesList />

                        <p className="text-sm text-foreground-muted italic mt-4">Просим указывать текст: «На восстановление храма»</p>

                        <div className="bg-accent-soft rounded-2xl p-6 text-center mt-8">
                            <p className="font-cormorant text-xl font-semibold text-brand">ВСЕ ВМЕСТЕ МЫ ОБЯЗАТЕЛЬНО ОСИЛИМ ЭТО ДОБРОЕ ДЕЛО</p>
                        </div>
                    </div>
                </div>
            </Container>
        </main>
    );
}
