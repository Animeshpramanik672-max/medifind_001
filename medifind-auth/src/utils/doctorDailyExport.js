/**
 * Helpers for exporting a doctor's daily patient list (CSV & Printable PDF Sheet)
 */

export const getLocalDateKey = (dateInput = new Date()) => {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    return dateInput.slice(0, 10);
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleDateString('en-CA');
  }
  return d.toLocaleDateString('en-CA');
};

const parseSlotMinutes = (slot = '') => {
  const m = String(slot).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 0;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const ampm = m[3].toUpperCase();
  if (ampm === 'PM' && hh !== 12) hh += 12;
  if (ampm === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeCsvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

/**
 * Filter and sort appointments for a specific YYYY-MM-DD local date
 */
export const getDailyPatientRows = (appointments = [], dateKey = getLocalDateKey(), includeCancelled = false) => {
  const normalizedTarget = getLocalDateKey(dateKey);

  return appointments
    .filter((appt) => {
      if (!appt?.date) return false;
      const apptDay = getLocalDateKey(appt.date);
      if (apptDay !== normalizedTarget) return false;
      if (!includeCancelled && appt.status === 'cancelled') return false;
      return true;
    })
    .sort((a, b) => parseSlotMinutes(a.timeSlot) - parseSlotMinutes(b.timeSlot))
    .map((appt, index) => ({
      serial: index + 1,
      id: appt._id || `${index}`,
      timeSlot: appt.timeSlot || 'N/A',
      patientName: appt.user?.name || 'Patient',
      phone: appt.user?.phone || 'N/A',
      email: appt.user?.email || 'N/A',
      bloodGroup: appt.user?.bloodGroup || 'N/A',
      gender: appt.user?.gender || 'N/A',
      reason: appt.reason || 'General Consultation',
      status: appt.status ? appt.status.charAt(0).toUpperCase() + appt.status.slice(1) : 'Pending',
    }));
};

/**
 * Download daily patient list as an Excel-compatible UTF-8 CSV file
 */
export const exportDailyPatientsCSV = ({
  appointments = [],
  doctor = {},
  dateKey = getLocalDateKey(),
  includeCancelled = false,
}) => {
  const rows = getDailyPatientRows(appointments, dateKey, includeCancelled);
  if (rows.length === 0) {
    return { ok: false, count: 0, message: `No patients scheduled on ${dateKey}.` };
  }

  const lines = [
    ['MediFind Daily Patient List'],
    ['Doctor', `Dr. ${doctor?.name || 'Doctor'}`, 'Specialization', doctor?.specialization || 'Medical Specialist'],
    ['Clinic / Hospital', doctor?.hospitalName || doctor?.clinicAddress || 'MediFind Clinic', 'Date', dateKey],
    ['Total Patients', rows.length],
    [],
    ['S.No', 'Time Slot', 'Patient Name', 'Phone Number', 'Email Address', 'Blood Group', 'Gender', 'Reason / Symptoms', 'Status'],
    ...rows.map((r) => [
      r.serial,
      r.timeSlot,
      r.patientName,
      r.phone,
      r.email,
      r.bloodGroup,
      r.gender,
      r.reason,
      r.status,
    ]),
  ];

  const csvBody = '\uFEFF' + lines.map((line) => line.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeDocName = (doctor?.name || 'doctor').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `daily-patients-${safeDocName}-${dateKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { ok: true, count: rows.length };
};

/**
 * Print / Save as PDF the daily patient roster via an isolated hidden iframe (never blocked by popup blockers)
 */
export const printDailyPatientsSheet = ({
  appointments = [],
  doctor = {},
  dateKey = getLocalDateKey(),
  includeCancelled = false,
}) => {
  const rows = getDailyPatientRows(appointments, dateKey, includeCancelled);
  if (rows.length === 0) {
    return { ok: false, count: 0, message: `No patients scheduled on ${dateKey}.` };
  }

  const formattedDate = new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const tableRowsHtml = rows
    .map(
      (r) => `
      <tr>
        <td>${r.serial}</td>
        <td><strong>${escapeHtml(r.timeSlot)}</strong></td>
        <td><strong>${escapeHtml(r.patientName)}</strong></td>
        <td>${escapeHtml(r.phone)}<br/><small style="color:#64748b">${escapeHtml(r.email)}</small></td>
        <td>${escapeHtml(r.bloodGroup)}</td>
        <td>${escapeHtml(r.gender)}</td>
        <td>${escapeHtml(r.reason)}</td>
        <td>${escapeHtml(r.status)}</td>
        <td style="width:90px"></td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Daily Patient List - ${escapeHtml(dateKey)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 24px; margin: 0; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 20px; font-weight: 800; color: #1d4ed8; }
    .meta { font-size: 12px; color: #475569; margin-top: 4px; }
    .summary { text-align: right; font-size: 12.5px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #eff6ff; color: #1e3a8a; text-align: left; padding: 9px 8px; border: 1px solid #cbd5e1; font-weight: 700; }
    td { padding: 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .foot { margin-top: 18px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">MediFind — Daily Patient Schedule</div>
      <div class="meta"><strong>Dr. ${escapeHtml(doctor?.name || 'Doctor')}</strong> · ${escapeHtml(doctor?.specialization || 'Medical Specialist')}</div>
      <div class="meta">${escapeHtml(doctor?.hospitalName || doctor?.clinicAddress || 'MediFind Verified Clinic')}</div>
    </div>
    <div class="summary">
      <div><strong>Date:</strong> ${escapeHtml(formattedDate)}</div>
      <div><strong>Total Patients:</strong> ${rows.length}</div>
      <div><strong>Generated:</strong> ${escapeHtml(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Time</th>
        <th>Patient Name</th>
        <th>Contact</th>
        <th>Blood</th>
        <th>Gender</th>
        <th>Reason / Symptoms</th>
        <th>Status</th>
        <th>Notes / Check-in</th>
      </tr>
    </thead>
    <tbody>${tableRowsHtml}</tbody>
  </table>
  <div class="foot">
    <span>MediFind Healthcare Platform</span>
    <span>Confidential Patient Roster</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return { ok: false, count: rows.length, message: 'Unable to open print preview.' };
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }
  }, 150);

  return { ok: true, count: rows.length };
};
