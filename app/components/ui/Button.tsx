import { clsx } from "clsx";
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
    variant?: "primary" | "secondary" | "ghost";
    size?: "sm" | "md";
};

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary: "bg-brand text-on-accent hover:bg-brand-hover",
    secondary: "border border-brand text-brand hover:bg-brand/10",
    ghost: "border border-brand text-brand hover:bg-brand/10",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "h-9 px-3 text-sm",
    md: "h-11 px-5 text-base",
};

export default function Button({
    variant = "primary",
    size = "md",
    className,
    ...props
}: ButtonProps) {
    return (
        <button
            className={clsx(
                "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-200",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
                "disabled:pointer-events-none disabled:opacity-50",
                variantClasses[variant],
                sizeClasses[size],
                className,
            )}
            {...props}
        />
    );
}
