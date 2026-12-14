import { useEffect, useRef } from 'react';

/** A native <dialog> shown as a modal while `open` is true. */
export default function Dialog({ open, onClose, title, className = '', cardClass = '', id, children, header = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      id={id}
      className={`app-dialog ${className}`}
      onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose(); }}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <div className={`dialog-card ${cardClass}`}>
        {header && (
          <div className="dialog-header">
            {typeof title === 'string' ? <h3 className="dialog-title-serif">{title}</h3> : title}
            <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">✕</button>
          </div>
        )}
        {open && children}
      </div>
    </dialog>
  );
}
