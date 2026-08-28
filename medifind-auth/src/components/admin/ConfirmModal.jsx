import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import Button from '../common/Button';

/**
 * ConfirmModal - Animated Glassmorphic modal for approvals, rejections and critical actions
 */
const ConfirmModal = ({
  isOpen,
  title,
  description,
  confirmText = 'Confirm Action',
  cancelText = 'Cancel',
  type = 'danger', // danger | warning | primary | success
  requireReason = false,
  reasonPlaceholder = 'Enter reason or feedback for this decision...',
  onConfirm,
  onClose,
  loading = false,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (requireReason && !reason.trim()) {
      setError('A reason or justification is required.');
      return;
    }
    setError('');
    onConfirm(reason.trim());
  };

  const icons = {
    danger: <AlertTriangle size={24} color="#ef4444" />,
    warning: <AlertTriangle size={24} color="#f59e0b" />,
    success: <CheckCircle2 size={24} color="#10b981" />,
    primary: <Info size={24} color="#0284c7" />,
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div className="admin-modal-icon-badge" style={{ background: type === 'danger' ? '#ef44441a' : '#0284c71a' }}>
            {icons[type] || icons.primary}
          </div>
          <div>
            <h3 className="admin-modal-title">{title}</h3>
            <p className="admin-modal-desc">{description}</p>
          </div>
          <button className="admin-modal-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {requireReason && (
            <div className="admin-modal-body">
              <label className="admin-modal-label">
                Decision Notes / Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                className="admin-modal-textarea"
                rows="3"
                placeholder={reasonPlaceholder}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
              />
              {error && <p className="admin-modal-error">{error}</p>}
            </div>
          )}

          <div className="admin-modal-footer">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              {cancelText}
            </Button>
            <Button
              type="submit"
              variant={type === 'danger' ? 'danger' : 'primary'}
              loading={loading}
              style={{
                background: type === 'danger' ? 'linear-gradient(135deg, #dc2626, #ef4444)' : undefined,
              }}
            >
              {confirmText}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConfirmModal;
