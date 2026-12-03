import { useEffect } from 'react';
import './components.css';

// CP-56 · Confirmaciones (por ejemplo, antes de eliminar un registro).
// Solo se muestra cuando `open` es true. La tecla Esc o «Cancelar» llaman a
// onCancel; el botón de confirmar llama a onConfirm.
export default function ConfirmDialog({
  open,
  title = '¿Confirmar acción?',
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
  loading = false,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const alPresionar = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="cp-dialog__backdrop">
      <div
        className="cp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cp-dialog-title"
      >
        <h2 id="cp-dialog-title" className="cp-dialog__title">{title}</h2>
        {message && <p className="cp-dialog__message">{message}</p>}
        <div className="cp-dialog__actions">
          <button type="button" className="cp-btn" onClick={onCancel} disabled={loading}>
            {cancelText}
          </button>
          <button
            type="button"
            className="cp-btn cp-btn--danger"
            onClick={onConfirm}
            disabled={loading}
            autoFocus
          >
            {loading ? 'Procesando…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
