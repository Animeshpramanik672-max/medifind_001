import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, MapPin, Phone, X, Loader2, ShieldAlert } from 'lucide-react';

export default function EmergencyConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  submitting,
  selectedCategory,
  gpsState,
  patientName,
  callbackNumber,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="sos-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-confirm-title"
        >
          <motion.div
            className="sos-modal-card"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
          >
            <div className="sos-modal-header">
              <div className="sos-modal-icon">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 id="sos-confirm-title">Confirm Emergency SOS Request</h3>
                <p>Review details before notifying the MediFind Emergency Command Center</p>
              </div>
              <button
                type="button"
                className="sos-modal-close"
                onClick={onClose}
                disabled={submitting}
                aria-label="Close confirmation dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="sos-modal-summary">
              <div className="sos-modal-row">
                <ShieldAlert size={16} />
                <div>
                  <small>Medical Category</small>
                  <strong>{selectedCategory?.label || 'Critical Emergency'}</strong>
                </div>
              </div>

              <div className="sos-modal-row">
                <MapPin size={16} />
                <div>
                  <small>GPS Coordinates & Address</small>
                  <strong>{gpsState?.address || 'Pinned GPS coordinates'}</strong>
                  {gpsState?.latitude != null && (
                    <span>
                      {Number(gpsState.latitude).toFixed(5)}, {Number(gpsState.longitude).toFixed(5)}
                      {gpsState?.accuracy ? ` (±${Math.round(gpsState.accuracy)}m)` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="sos-modal-row">
                <Phone size={16} />
                <div>
                  <small>Patient & Callback</small>
                  <strong>
                    {patientName || 'Patient'} • {callbackNumber || 'No phone provided'}
                  </strong>
                </div>
              </div>
            </div>

            <div className="sos-modal-disclaimer">
              Submitting creates an emergency case and notifies MediFind Admin immediately. It does
              not automatically call 112/108 — for life-threatening emergencies without nearby
              integrated fleet coverage, please call <strong>112</strong> or <strong>108</strong> directly.
            </div>

            <div className="sos-modal-actions">
              <button
                type="button"
                className="sos-btn-cancel"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="sos-btn-confirm-red"
                onClick={onConfirm}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="sos-spin" />
                    <span>Sending SOS Alert...</span>
                  </>
                ) : (
                  <span>Confirm & Send SOS</span>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
