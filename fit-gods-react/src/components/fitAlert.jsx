import React, { useEffect } from 'react';
import '../styles/alerts.css';

const ICONOS = {
  success: '✓',
  error: '✕',
  warning: '!'
};

export const ToastNotification = ({ toast, onClose, duration = 3200 }) => {
  useEffect(() => {
    if (!toast?.message) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast?.message) return null;

  const type = toast.type || 'success';

  return (
    <div className="fg-toast-container" role="status" aria-live="polite">
      <div className={`fg-toast fg-toast--${type}`}>
        <div className="fg-toast__body">
          <span className="fg-toast__badge">{ICONOS[type] || '✓'}</span>
          <span>{toast.message}</span>
        </div>
        <button
          type="button"
          className="fg-toast__close"
          onClick={onClose}
          aria-label="Cerrar notificación"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export const ConfirmModal = ({
  open,
  title = 'Confirmar acción',
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'primary',
  onConfirm,
  onCancel
}) => {
  if (!open) return null;

  const btnClass =
    variant === 'danger' ? 'fg-confirm-btn-danger' : 'fg-confirm-btn-primary';

  return (
    <div className="fg-confirm-backdrop" onClick={onCancel}>
      <div
        className="fg-confirm-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="fg-confirm-brand">FIT GODS</span>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="fg-confirm-actions">
          <button
            type="button"
            className="fg-confirm-btn-cancel"
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={btnClass}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};