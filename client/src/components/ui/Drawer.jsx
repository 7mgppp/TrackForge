import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './Button';

export function Drawer({
  isOpen,
  onClose,
  title,
  headerLeading,
  children,
  footer,
  side = 'right',
  widthClass = 'max-w-[540px]',
  className,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose?.();
      }}
      className={cn(
        'm-0 h-dvh max-h-dvh w-full p-0 bg-surface text-ink border-border shadow-[var(--shadow-modal)]',
        'open:flex open:flex-col',
        side === 'left'
          ? 'mr-auto border-r'
          : 'ml-auto border-l',
        widthClass,
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 h-14 border-b border-border-subtle shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {headerLeading}
          <h1 id={titleId} className="text-sm font-semibold text-ink truncate">
            {title}
          </h1>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close panel"
          onClick={() => dialogRef.current?.close()}
          className="text-ink-muted hover:text-ink"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scrollbar">{children}</div>

      {footer ? (
        <div className="px-5 py-3.5 border-t border-border-subtle bg-canvas/60 shrink-0">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
