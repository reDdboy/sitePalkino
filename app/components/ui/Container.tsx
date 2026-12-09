import type { ReactNode } from "react";

type ContainerProps = {
    children: ReactNode;
};

export default function Container({ children }: ContainerProps) {
    return (
        <div className="mx-auto max-w-[1200px] px-4 md:px-8">{children}</div>
    );
}
