import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ConfirmModal = ({
  isOpen,
  title = 'Are you sure?',
  message = 'Please confirm this critical operational change.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="hosp-modal-overlay" onClick={onCancel}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="hosp-confirm-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="hosp-confirm-header">
            <div className="hosp-confirm-icon-wrap">
              <AlertTriangle size={22} color="#f59e0b" />
            </div>
            <div>
              <h3>{title}</h3>
              <p>{message}</p>
            </div>
            <button className="hosp-modal-close-btn" onClick={onCancel}>
              <X size={18} />
            </button>
          </div>

          <div className="hosp-confirm-actions">
            <button className="hosp-btn-secondary" onClick={onCancel}>
              {cancelText}
            </button>
            <button
              className={`hosp-btn-${confirmVariant}`}
              onClick={onConfirm}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ConfirmModal;
