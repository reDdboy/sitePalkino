import { ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

type Props = {
    open: boolean;
    title: string;
    children?: ReactNode;
    description?: string;
    confirmLabel?: string;
    busyLabel?: string;
    busy?: boolean;
    error?: string;
    danger?: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

/**
 * Модальное окно подтверждения в стиле сайта.
 * Само рисует backdrop, блокирует прокрутку страницы и держит фокус внутри.
 */
export default function ConfirmDialog({
    open,
    title,
    children,
    description,
    confirmLabel = 'Подтвердить',
    busyLabel = 'Удаляем…',
    busy = false,
    error = '',
    danger = false,
    onCancel,
    onConfirm
}: Props) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);

    // Актуальные значения для обработчиков, чтобы не пересоздавать effect на каждый рендер.
    const busyRef = useRef(busy);
    const cancelHandlerRef = useRef(onCancel);
    busyRef.current = busy;
    cancelHandlerRef.current = onCancel;

    useEffect(() => {
        if (!open) return undefined;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        document.body.classList.add('modal-open');

        const focusTimer = window.setTimeout(() => cancelRef.current?.focus(), 40);

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && !busyRef.current) {
                event.preventDefault();
                cancelHandlerRef.current();
                return;
            }

            if (event.key !== 'Tab') return;

            const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
                'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
            );
            if (!controls || controls.length === 0) return;

            const first = controls[0];
            const last = controls[controls.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        document.addEventListener('keydown', onKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKeyDown);
            document.body.classList.remove('modal-open');
            previouslyFocused?.focus?.();
        };
    }, [open]);

    if (!open) return null;

    return createPortal(
        <div
            className="modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) onCancel();
            }}
        >
            <div
                ref={dialogRef}
                className="modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
            >
                <div className="modal__head">
                    <span className="modal__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                            <path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6" />
                        </svg>
                    </span>
                    <h2 className="modal__title" id={titleId}>
                        {title}
                    </h2>
                </div>

                <div className="modal__body">
                    {children}
                    {description && (
                        <p className="modal__text" id={descriptionId}>
                            {description}
                        </p>
                    )}
                    {error && (
                        <div className="alert error" role="alert">
                            {error}
                        </div>
                    )}
                </div>

                <div className="modal__footer">
                    <button
                        ref={cancelRef}
                        type="button"
                        className="btn ghost"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        Отмена
                    </button>
                    <button
                        type="button"
                        className={danger ? 'btn danger-solid' : 'btn primary'}
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy ? busyLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
