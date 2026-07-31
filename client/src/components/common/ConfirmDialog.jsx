import { useEffect, useRef } from 'react';

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  processingLabel = 'Processing...',
  isProcessing = false,
  error = null,
  onConfirm,
  onCancel,
  children,
}) {
  const panelRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const triggerElementRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      triggerElementRef.current = document.activeElement;
      cancelButtonRef.current?.focus();
    } else if (triggerElementRef.current) {
      triggerElementRef.current.focus();
      triggerElementRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isProcessing) {
        onCancel();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = panelRef.current?.querySelectorAll(
          'button:not(:disabled), [href], input:not(:disabled)'
        );
        if (!focusable || focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="confirm-dialog__overlay" onClick={() => !isProcessing && onCancel()}>
      <div
        className="confirm-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        ref={panelRef}
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="confirm-dialog-title">{title}</h3>
        <p id="confirm-dialog-description">{message}</p>

        {children}

        {error && (
          <div className="form-error" role="alert">
            <p className="form-error__message">{error.message}</p>
            {error.requestId && (
              <p className="form-error__request-id">Support reference: {error.requestId}</p>
            )}
          </div>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            ref={cancelButtonRef}
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={isProcessing}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? processingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
