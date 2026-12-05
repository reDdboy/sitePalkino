import type { Metadata } from "next";
import RequestForm from "./RequestForm";

export const metadata: Metadata = {
    title: "Подать записку — Храм Преподобного Серафима Саровского",
    description: "Подача записок о здравии и за упокой.",
};

export default function RequestsPage() {
    return (
        <div className="container mx-auto px-4 py-12 max-w-2xl">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-4 text-center">
                Подать записку
            </h1>
            <p className="text-center text-foreground/70 mb-8">
                Выберите тип записки и впишите имена. Записка будет передана в храм.
            </p>
            <RequestForm />
        </div>
    );
}
