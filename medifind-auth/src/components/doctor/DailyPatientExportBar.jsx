import React, { useMemo, useState } from 'react';
import { Calendar, Download, Printer, Users } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  getLocalDateKey,
  getDailyPatientRows,
  exportDailyPatientsCSV,
  printDailyPatientsSheet,
} from '../../utils/doctorDailyExport';

const DailyPatientExportBar = ({ appointments = [], doctor = {} }) => {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey());
  const [includeCancelled, setIncludeCancelled] = useState(false);

  const dailyRows = useMemo(
    () => getDailyPatientRows(appointments, selectedDate, includeCancelled),
    [appointments, selectedDate, includeCancelled]
  );

  const handleDownloadCsv = () => {
    const res = exportDailyPatientsCSV({
      appointments,
      doctor,
      dateKey: selectedDate,
      includeCancelled,
    });
    if (!res.ok) {
      toast.warning(res.message, 'No Patients Found');
      return;
    }
    toast.success(
      `Downloaded daily patient list (${res.count} patient${res.count > 1 ? 's' : ''}) for ${selectedDate}.`,
      'CSV Downloaded'
    );
  };

  const handlePrintPdf = () => {
    const res = printDailyPatientsSheet({
      appointments,
      doctor,
      dateKey: selectedDate,
      includeCancelled,
    });
    if (!res.ok) {
      toast.warning(res.message, 'No Patients Found');
      return;
    }
    toast.info(`Prepared printable daily patient sheet (${res.count} patients).`, 'Print / Save PDF');
  };

  return (
    <div
      className="doctor-panel-card"
      style={{
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        padding: '16px 20px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'rgba(37, 99, 235, 0.12)',
            color: '#2563EB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Users size={20} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--doc-text)' }}>
            Daily Patient List Download
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--doc-text-muted)' }}>
            <strong>{dailyRows.length}</strong> patient{dailyRows.length === 1 ? '' : 's'} scheduled for{' '}
            <strong>{selectedDate === getLocalDateKey() ? 'Today' : selectedDate}</strong>
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: 'var(--doc-text-secondary)',
            background: 'var(--doc-card-bg)',
            border: '1px solid var(--doc-card-border)',
            borderRadius: '10px',
            padding: '6px 10px',
          }}
        >
          <Calendar size={14} color="#2563EB" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || getLocalDateKey())}
            aria-label="Select date for daily patient list"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--doc-text)',
              fontSize: '0.82rem',
              fontWeight: 600,
              outline: 'none',
            }}
          />
        </label>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--doc-text-muted)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={includeCancelled}
            onChange={(e) => setIncludeCancelled(e.target.checked)}
          />
          Include cancelled
        </label>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="doctor-hero-btn primary"
          style={{ padding: '8px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Download size={15} /> Download CSV
        </button>

        <button
          type="button"
          onClick={handlePrintPdf}
          style={{
            padding: '8px 14px',
            fontSize: '0.82rem',
            borderRadius: '10px',
            border: '1px solid var(--doc-card-border)',
            background: 'var(--doc-card-bg)',
            color: 'var(--doc-text)',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Printer size={15} /> Print / Save PDF
        </button>
      </div>
    </div>
  );
};

export default DailyPatientExportBar;

