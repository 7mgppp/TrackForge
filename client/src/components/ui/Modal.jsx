import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './Button';

const SIZE_CLASSES = {
  sm: 'max-w-[420px]',
  md: 'max-w-[540px]',
  lg: 'max-w-[680px]',
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  children,
  className,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        const target = dialog.querySelector('[data-autofocus], [autofocus]');
        if (target && typeof target.focus === 'function') {
          target.focus();
        }
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native dialog closedby support (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (event) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose?.();
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] p-0 bg-surface text-ink border border-border rounded-xl shadow-[var(--shadow-modal)]',
        'open:flex open:flex-col max-h-[88dvh]',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border-subtle shrink-0">
        <div className="space-y-0.5 min-w-0">
          <h1 id={titleId} className="text-[15px] font-semibold text-ink tracking-[-0.01em]">
            {title}
          </h1>
          {description ? (
            <p id={descriptionId} className="text-xs text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
          className="-mr-1 -mt-0.5 text-ink-muted hover:text-ink"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </Button>
      </div>

      <div className="px-5 py-4 overflow-y-auto thin-scrollbar flex-1">{children}</div>

      {footer ? (
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-border-subtle bg-canvas/60 rounded-b-xl shrink-0">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
