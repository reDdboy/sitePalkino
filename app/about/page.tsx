import AboutCard from "../components/AboutCard";

export default function About() {
    return (
        <div className="container mx-auto px-4 pt-8 md:pt-12 pb-16">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-8 text-center">
                О храме
            </h1>

            <div className="max-w-7xl mx-auto">
                <AboutCard limit={false} />
            </div>
        </div>
    )
}
