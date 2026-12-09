import Container from "../components/ui/Container";
import RequestForm from "../components/RequestForm";

export default function RequestsPage() {
    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <Container>
                <header className="mb-8">
                    <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">Записка</p>
                    <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">Подать записку</h1>
                </header>
                <RequestForm />
            </Container>
        </main>
    )
}
