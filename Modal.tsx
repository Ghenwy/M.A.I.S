import React, { useRef, useEffect, useCallback } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
  onConfirm?: () => void;
}

/**
 * Accessible Modal Component
 *
 * A11y features:
 * - role="dialog" with aria-modal="true" for semantic disclosure
 * - Focus trap: moves focus into modal, returns on close
 * - Escape key handler for accessible dismissal
 * - Heading linked via aria-labelledby
 * - Backdrop click to close with proper event handling
 * - Keyboard-accessible buttons
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  onConfirm,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  /**
   * Focus trap: save previous focus, move to modal on open
   */
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement;
    modalRef.current?.focus();

    return () => {
      // Restore focus on close
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  /**
   * Escape key handler
   */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  /**
   * Backdrop click handler: only close if clicking on backdrop itself
   */
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.currentTarget === event.target) {
        onClose();
      }
    },
    [onClose]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      onClick={handleBackdropClick}
      role="presentation"
      aria-hidden={!isOpen}
    >
      <div
        ref={modalRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        <h2 id="modal-title" className="modal-title">
          {title}
        </h2>

        {children && <div className="modal-content">{children}</div>}

        <div className="modal-actions">
          {onConfirm && (
            <button
              className="btn btn-primary"
              onClick={onConfirm}
              type="button"
              aria-label="Confirm deletion"
            >
              Yes
            </button>
          )}
          <button
            className="btn btn-secondary"
            onClick={onClose}
            type="button"
            aria-label="Cancel and close modal"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default Modal;
