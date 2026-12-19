"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

type Requisite = {
    id: string
    label: string
    value: string
}

const REQUISITES: Requisite[] = [
    { id: "inn", label: "ИНН", value: "4408002065" },
    { id: "bic", label: "БИК", value: "044525593" },
    { id: "account", label: "Счёт", value: "40703810101140000041" },
]

export default function RequisitesList() {
    const [copiedId, setCopiedId] = useState<string | null>(null)

    async function handleCopy(id: string, value: string) {
        await navigator.clipboard.writeText(value)
        setCopiedId(id)
        setTimeout(() => setCopiedId(null), 1500)
    }

    return (
        <dl className="divide-y divide-line">
            {REQUISITES.map((item) => (
                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between py-3 gap-2">
                    <dt className="text-sm text-foreground-muted font-medium">{item.label}</dt>
                    <dd className="text-sm text-foreground font-semibold break-all">{item.value}</dd>
                    <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.value)}
                        aria-label={`Копировать ${item.label}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center p-2 rounded-lg text-foreground-muted hover:bg-surface-muted hover:text-brand transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                    >
                        {copiedId === item.id ? <Check size={16} className="text-brand" /> : <Copy size={16} />}
                    </button>
                </div>
            ))}
        </dl>
    )
}
