import React, { useState, useMemo } from 'react';
import {
  BadgeCheck,
  MapPin,
  Mail,
  Phone,
  Pencil,
  Download,
  RefreshCw,
  Search,
  Calendar,
} from 'lucide-react';

/**
 * Syncra-structured Patient Overview & Profile Hub
 * Preserves all live patient metrics, appointments table, notification toggles,
 * and account security actions inside a clean two-column workspace layout.
 */
const SyncraPatientOverview = ({
  user,
  locationName = '',
  userLocation = '',
  hospitals = [],
  appointments = [],
  upcomingApptsCount = 0,
  savedDocsCount = 0,
  totalBedsCount = 0,
  onEditProfile,
  onNavigateSection,
  onViewSlip,
  onRefreshAppointments,
  showLowerGrid = true,
}) => {
  const [tableSearch, setTableSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Notification toggles persisted in localStorage (shared with PatientSettings)
  const [notifChannels, setNotifChannels] = useState(
    () => localStorage.getItem('medifind_pref_email') !== 'false'
  );
  const [notifAppts, setNotifAppts] = useState(
    () => localStorage.getItem('medifind_pref_appts') !== 'false'
  );
  const [notifConsult, setNotifConsult] = useState(
    () => localStorage.getItem('medifind_pref_emer') !== 'false'
  );
  const [dndEnabled, setDndEnabled] = useState(
    () => localStorage.getItem('medifind_pref_dnd') === 'true'
  );
  const [dndFrom, setDndFrom] = useState(
    () => localStorage.getItem('medifind_pref_dnd_from') || '22:00'
  );
  const [dndTo, setDndTo] = useState(
    () => localStorage.getItem('medifind_pref_dnd_to') || '07:00'
  );

  const togglePref = (key, setter, current) => {
    const next = !current;
    setter(next);
    try {
      localStorage.setItem(key, String(next));
    } catch {}
  };

  const filteredAppointments = useMemo(() => {
    const q = tableSearch.toLowerCase().trim();
    const list = appointments.filter((appt) => {
      if (!q) return true;
      const docName = (appt.doctor?.name || '').toLowerCase();
      const spec = (appt.doctor?.specialization || '').toLowerCase();
      const dateStr = (appt.date || '').toLowerCase();
      const status = (appt.status || '').toLowerCase();
      return docName.includes(q) || spec.includes(q) || dateStr.includes(q) || status.includes(q);
    });
    return list.slice(0, 6);
  }, [appointments, tableSearch]);

  const handleRefresh = async () => {
    if (!onRefreshAppointments) return;
    setRefreshing(true);
    try {
      await onRefreshAppointments();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Doctor', 'Specialization', 'Date', 'Time Slot', 'Status'];
    const rows = appointments.map((a) => [
      `Dr. ${a.doctor?.name || 'Doctor'}`,
      a.doctor?.specialization || 'General',
      a.date || '',
      a.timeSlot || '',
      a.status || 'pending',
    ]);
    const csvContent = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'medifind-appointments.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleRowSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const avatarSrc =
    user?.profilePhoto ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Patient')}&background=4285F4&color=fff&size=128`;

  const displayLocation =
    [user?.location?.city, user?.location?.state].filter(Boolean).join(', ') ||
    locationName ||
    userLocation ||
    'Location not set';

  return (
    <>
      {/* ── HERO PROFILE & PATIENT SUMMARY CARD ── */}
      <div className="syncra-profile-hero-card">
        <div className="syncra-hero-banner" />

        <div className="syncra-hero-identity">
          <div className="syncra-hero-avatar-row">
            <img src={avatarSrc} alt={user?.name || 'Patient'} className="syncra-hero-avatar" />
            <div className="syncra-hero-meta">
              <div className="syncra-hero-name-line">
                <h2>{user?.name || 'MediFind Patient'}</h2>
                <BadgeCheck size={18} color="#4285F4" fill="#D2E3FC" title="Verified Patient Account" />
              </div>
              <div className="syncra-hero-role">
                Patient Account
                {user?.bloodGroup ? ` • Blood Group: ${user.bloodGroup}` : ''}
                {user?.gender ? ` • ${user.gender}` : ''}
              </div>
              <div className="syncra-hero-contact-row">
                <span className="syncra-hero-contact-item">
                  <MapPin size={14} /> {displayLocation}
                </span>
                {user?.email && (
                  <span className="syncra-hero-contact-item">
                    <Mail size={14} /> {user.email}
                  </span>
                )}
                {user?.phone && (
                  <span className="syncra-hero-contact-item">
                    <Phone size={14} /> {user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button type="button" className="syncra-edit-profile-btn" onClick={onEditProfile}>
            <Pencil size={14} /> Edit Profile
          </button>
        </div>

        {/* 3-Column Patient Metrics Strip */}
        <div className="syncra-kpi-strip">
          <div className="syncra-kpi-cell" onClick={() => onNavigateSection('appointments')}>
            <div className="syncra-kpi-value">{String(appointments.length).padStart(2, '0')}</div>
            <div className="syncra-kpi-label">Total Appointments</div>
          </div>

          <div className="syncra-kpi-cell" onClick={() => onNavigateSection('appointments')}>
            <div className="syncra-kpi-value">{String(upcomingApptsCount).padStart(2, '0')}</div>
            <div className="syncra-kpi-label">Upcoming Visits</div>
          </div>

          <div className="syncra-kpi-cell" onClick={() => onNavigateSection('doctors')}>
            <div className="syncra-kpi-value">{String(savedDocsCount).padStart(2, '0')}</div>
            <div className="syncra-kpi-label">Saved Doctors</div>
          </div>
        </div>
      </div>

      {/* ── TWO-COLUMN LOWER GRID (APPOINTMENTS TABLE + PREFERENCES/SECURITY) ── */}
      {showLowerGrid && (
        <div className="syncra-grid-2col">
          {/* Left Card: Patient Appointments Table */}
          <div className="syncra-card">
            <h3 className="syncra-card-title">Appointments</h3>

            <div className="syncra-table-toolbar">
              <div className="syncra-toolbar-group">
                <button type="button" className="syncra-btn-outline" onClick={handleExportCsv}>
                  <Download size={14} /> Export
                </button>
                <button
                  type="button"
                  className="syncra-btn-outline"
                  onClick={handleRefresh}
                  title="Refresh Appointments"
                >
                  <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                </button>
              </div>

              <div className="syncra-toolbar-group">
                <div className="syncra-mini-search">
                  <Search size={13} color="#94a3b8" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="syncra-btn-outline"
                  onClick={() => onNavigateSection('appointments')}
                >
                  View All
                </button>
              </div>
            </div>

            <div className="syncra-table-wrap">
              <table className="syncra-table">
                <thead>
                  <tr>
                    <th style={{ width: '32px' }}>#</th>
                    <th>Doctor / Specialist</th>
                    <th>Visit Date</th>
                    <th>Time Slot</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.length > 0 ? (
                    filteredAppointments.map((appt) => (
                      <tr key={appt._id} onClick={() => onViewSlip && onViewSlip(appt)}>
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(appt._id)}
                            onChange={() => toggleRowSelect(appt._id)}
                            aria-label={`Select appointment ${appt._id}`}
                          />
                        </td>
                        <td>
                          <strong>Dr. {appt.doctor?.name || 'Doctor'}</strong>
                          <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                            {appt.doctor?.specialization || 'Consultation'}
                          </div>
                        </td>
                        <td>{appt.date || 'N/A'}</td>
                        <td>{appt.timeSlot || 'Standard'}</td>
                        <td>
                          <span className={`syncra-status-pill ${appt.status || 'pending'}`}>
                            {appt.status || 'pending'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '28px 14px', color: '#64748b' }}>
                        <Calendar size={26} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.55 }} />
                        <div>No appointments found yet.</div>
                        <button
                          type="button"
                          className="syncra-quick-btn primary"
                          style={{ marginTop: '10px' }}
                          onClick={() => onNavigateSection('doctors')}
                        >
                          Book an Appointment
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Notification Card */}
          <div className="syncra-right-stack">
            {/* Notification Card */}
            <div className="syncra-card">
              <h3 className="syncra-card-title">Notification</h3>

              <div className="syncra-toggle-row">
                <span>Notification Channels</span>
                <button
                  type="button"
                  className={`syncra-switch ${notifChannels ? 'on' : ''}`}
                  onClick={() => togglePref('medifind_pref_email', setNotifChannels, notifChannels)}
                  aria-label="Toggle Notification Channels"
                />
              </div>

              <div className="syncra-toggle-row">
                <span>Appointments</span>
                <button
                  type="button"
                  className={`syncra-switch ${notifAppts ? 'on' : ''}`}
                  onClick={() => togglePref('medifind_pref_appts', setNotifAppts, notifAppts)}
                  aria-label="Toggle Appointment Notifications"
                />
              </div>

              <div className="syncra-toggle-row">
                <span>Consultation</span>
                <button
                  type="button"
                  className={`syncra-switch ${notifConsult ? 'on' : ''}`}
                  onClick={() => togglePref('medifind_pref_emer', setNotifConsult, notifConsult)}
                  aria-label="Toggle Consultation Notifications"
                />
              </div>

              <div className="syncra-dnd-box">
                <div className="syncra-toggle-row" style={{ paddingBottom: '4px' }}>
                  <strong>Do Not Disturb</strong>
                  <button
                    type="button"
                    className={`syncra-switch ${dndEnabled ? 'on' : ''}`}
                    onClick={() => togglePref('medifind_pref_dnd', setDndEnabled, dndEnabled)}
                    aria-label="Toggle Do Not Disturb"
                  />
                </div>

                <div className="syncra-dnd-times">
                  <div className="syncra-dnd-field">
                    <label htmlFor="dnd-from">From</label>
                    <select
                      id="dnd-from"
                      value={dndFrom}
                      onChange={(e) => {
                        setDndFrom(e.target.value);
                        localStorage.setItem('medifind_pref_dnd_from', e.target.value);
                      }}
                    >
                      <option value="20:00">20:00</option>
                      <option value="21:00">21:00</option>
                      <option value="22:00">22:00</option>
                      <option value="23:00">23:00</option>
                    </select>
                  </div>

                  <div className="syncra-dnd-field">
                    <label htmlFor="dnd-to">To</label>
                    <select
                      id="dnd-to"
                      value={dndTo}
                      onChange={(e) => {
                        setDndTo(e.target.value);
                        localStorage.setItem('medifind_pref_dnd_to', e.target.value);
                      }}
                    >
                      <option value="06:00">06:00</option>
                      <option value="07:00">07:00</option>
                      <option value="08:00">08:00</option>
                      <option value="09:00">09:00</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SyncraPatientOverview;
