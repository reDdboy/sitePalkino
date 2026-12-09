import { clsx } from "clsx";
import type { ReactNode } from "react";

type CardProps = {
    children: ReactNode;
    isClickable?: boolean;
    className?: string;
};

export default function Card({ children, isClickable = false, className }: CardProps) {
    return (
        <div
            className={clsx(
                "rounded-xl border border-line bg-surface p-6 transition-colors",
                isClickable && "hover:border-accent hover:shadow-md",
                className,
            )}
        >
            {children}
        </div>
    );
}
