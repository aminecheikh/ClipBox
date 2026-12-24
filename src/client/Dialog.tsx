import { useEffect, useRef, type ReactNode } from 'react';

type Props = { label: string; className?: string; onClose: () => void; children: ReactNode };

/**
 * A window over the page. It is open for as long as it is rendered. The first field or button gets
 * the focus, unless another one is marked with `data-first`.
 */
export function Dialog({ label, className, onClose, children }: Props) {
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = box.current;
    const opener = document.activeElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={box}
      aria-label={label}
      className={className}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!box.current?.open) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
