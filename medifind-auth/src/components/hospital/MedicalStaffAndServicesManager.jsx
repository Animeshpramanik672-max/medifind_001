import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  UserCheck,
  Award,
  Users,
  Building2,
  Activity,
  Plus,
  X,
  Check,
  Save,
  ShieldAlert,
  HeartPulse,
  Truck,
  Pill,
  FlaskConical,
  Scissors,
  Droplets,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import { updateHospitalStaffAndServices } from '../../services/hospitalAuthService';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';

// ── Standard Default Department Suggestions ────────────────────────
const DEFAULT_DEPARTMENTS = [
  'General Medicine',
  'Emergency Medicine',
  'Cardiology',
  'Orthopedics',
  'Pediatrics',
  'Neurology',
  'Dermatology',
  'Gynecology',
  'Oncology',
  'ENT',
];

// ── Standard Hospital Services Definitions ─────────────────────────
const CORE_SERVICES = [
  {
    name: '24/7 Emergency & Trauma',
    desc: 'Critical triage and emergency resuscitation response',
    icon: ShieldAlert,
    color: '#EA4335',
  },
  {
    name: 'ICU & Critical Care',
    desc: 'Advanced critical patient monitoring and ventilatory support',
    icon: HeartPulse,
    color: '#FBBC05',
  },
  {
    name: 'Outpatient Department (OPD)',
    desc: 'Specialist consultation chambers and clinic visits',
    icon: Activity,
    color: '#4285F4',
  },
  {
    name: 'ALS/BLS Ambulance Service',
    desc: '24/7 GPS-tracked emergency medical transit',
    icon: Truck,
    color: '#34A853',
  },
  {
    name: '24/7 In-house Pharmacy',
    desc: 'Emergency medicines and prescription consumables',
    icon: Pill,
    color: '#8b5cf6',
  },
  {
    name: 'Diagnostic Pathology',
    desc: 'Automated blood, urine, microbiology and tissue pathology',
    icon: FlaskConical,
    color: '#ec4899',
  },
  {
    name: 'Modular Operation Theatre',
    desc: 'Advanced laparoscopic, orthopedic & general surgical suites',
    icon: Scissors,
    color: '#4285F4',
  },
  {
    name: 'Licensed Blood Bank',
    desc: 'Whole blood, PRBC, FFP, and apheresis platelet storage',
    icon: Droplets,
    color: '#e11d48',
  },
  {
    name: 'Advanced Radiology',
    desc: 'Multi-slice CT, Digital X-Ray, Ultrasound & MRI diagnostics',
    icon: ScanLine,
    color: '#6366f1',
  },
];

const MedicalStaffAndServicesManager = ({ hospitalData, onUpdateSuccess }) => {
  const { toast } = useToast();
  const { t, formatNumber } = useLanguage();

  // 1. Medical Staff State
  const [medicalStaff, setMedicalStaff] = useState({
    consultantDoctors: 0,
    registeredNurses: 0,
    medicalSpecialists: 0,
    paramedicalStaff: 0,
  });

  // 2. Specialty Departments State
  const [departments, setDepartments] = useState([]);
  const [newDepartmentInput, setNewDepartmentInput] = useState('');

  // 3. Hospital Services State: map of { [serviceName]: boolean }
  const [serviceAvailability, setServiceAvailability] = useState({});

  // 4. Save Status
  const [saving, setSaving] = useState(false);

  // Initialize or re-sync when hospitalData changes
  useEffect(() => {
    if (!hospitalData) return;

    // Staff
    const initialStaff = {
      consultantDoctors:
        hospitalData.medicalStaff?.consultantDoctors ??
        (hospitalData.numberOfDoctors || 14),
      registeredNurses:
        hospitalData.medicalStaff?.registeredNurses ?? 35,
      medicalSpecialists:
        hospitalData.medicalStaff?.medicalSpecialists ?? 5,
      paramedicalStaff:
        hospitalData.medicalStaff?.paramedicalStaff ?? 25,
    };
    setMedicalStaff(initialStaff);

    // Departments
    const initialDepts =
      hospitalData.specialtyDepartments && hospitalData.specialtyDepartments.length > 0
        ? hospitalData.specialtyDepartments
        : hospitalData.specialties && hospitalData.specialties.length > 0
        ? hospitalData.specialties
        : ['General Medicine', 'Emergency Medicine', 'Cardiology', 'Orthopedics', 'Pediatrics'];
    setDepartments(initialDepts);

    // Services
    const availMap = {};
    CORE_SERVICES.forEach((srv) => {
      // Default to true
      availMap[srv.name] = true;
    });

    if (Array.isArray(hospitalData.services) && hospitalData.services.length > 0) {
      // Could be array of strings or array of objects
      hospitalData.services.forEach((s) => {
        if (typeof s === 'string') {
          availMap[s] = true;
        } else if (s && typeof s === 'object' && s.name) {
          availMap[s.name] = s.available !== undefined ? Boolean(s.available) : true;
        }
      });
    }

    setServiceAvailability(availMap);
  }, [hospitalData]);

  // Handle number input change
  const handleStaffCountChange = (field, val) => {
    const parsed = parseInt(val, 10);
    const safeNum = isNaN(parsed) || parsed < 0 ? 0 : parsed;
    setMedicalStaff((prev) => ({
      ...prev,
      [field]: safeNum,
    }));
  };

  const handleStepCount = (field, delta) => {
    setMedicalStaff((prev) => {
      const current = prev[field] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [field]: next };
    });
  };

  // Add department
  const handleAddDepartment = (deptName) => {
    const trimmed = (deptName || '').trim();
    if (!trimmed) return;
    if (departments.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      toast.info(`"${trimmed}" is already in your department list.`);
      return;
    }
    setDepartments((prev) => [...prev, trimmed]);
    setNewDepartmentInput('');
  };

  // Remove department
  const handleRemoveDepartment = (deptToRemove) => {
    setDepartments((prev) => prev.filter((d) => d !== deptToRemove));
  };

  // Toggle service availability
  const handleToggleService = (serviceName) => {
    setServiceAvailability((prev) => ({
      ...prev,
      [serviceName]: !prev[serviceName],
    }));
  };

  // Save all to MongoDB
  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);

    try {
      // Format payload
      const servicesPayload = CORE_SERVICES.map((srv) => ({
        name: srv.name,
        available: Boolean(serviceAvailability[srv.name]),
      }));

      const payload = {
        medicalStaff: {
          consultantDoctors: Number(medicalStaff.consultantDoctors || 0),
          registeredNurses: Number(medicalStaff.registeredNurses || 0),
          medicalSpecialists: Number(medicalStaff.medicalSpecialists || 0),
          paramedicalStaff: Number(medicalStaff.paramedicalStaff || 0),
        },
        specialtyDepartments: departments,
        services: servicesPayload,
      };

      const res = await updateHospitalStaffAndServices(payload);

      if (res.success) {
        toast.success('Medical staff, departments, and services updated successfully!');
        if (onUpdateSuccess) {
          onUpdateSuccess(res.hospital || res.user);
        }
      } else {
        toast.error(res.message || 'Failed to update hospital staff and services.');
      }
    } catch (err) {
      console.error('Save staff & services error:', err);
      toast.error(err.response?.data?.message || 'Error updating staff and services.');
    } finally {
      setSaving(false);
    }
  };

  const staffCards = [
    {
      id: 'consultantDoctors',
      title: 'Consultant Doctors',
      subtitle: 'Attending physicians & surgeons',
      icon: Stethoscope,
      emoji: '👨‍⚕️',
      color: '#4285F4',
    },
    {
      id: 'registeredNurses',
      title: 'Registered Nurses',
      subtitle: 'Staff nurses & ICU specialists',
      icon: UserCheck,
      emoji: '👩‍⚕️',
      color: '#34A853',
    },
    {
      id: 'medicalSpecialists',
      title: 'Medical Specialists',
      subtitle: 'Department heads & superspecialists',
      icon: Award,
      emoji: '🏥',
      color: '#8b5cf6',
    },
    {
      id: 'paramedicalStaff',
      title: 'Paramedical Staff',
      subtitle: 'Lab technicians, radiographers & EMTs',
      icon: Users,
      emoji: '🩺',
      color: '#FBBC05',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ══════════════════════════════════════════════════════════════
          1. MEDICAL STAFF & CLINICAL WORKFORCE
          ══════════════════════════════════════════════════════════════ */}
      <div className="hosp-panel-card">
        <div className="hosp-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="hosp-panel-icon-box blue">
              <Stethoscope size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{t('staff.sectionTitle')}</h3>
              <p style={{ margin: 0 }}>{t('staff.sectionDesc')}</p>
            </div>
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--hosp-text-muted)', background: 'rgba(2, 132, 199, 0.08)', padding: '4px 10px', borderRadius: '9999px' }}>
            {t('staff.workforceTotal')}: {formatNumber((medicalStaff.consultantDoctors || 0) + (medicalStaff.registeredNurses || 0) + (medicalStaff.medicalSpecialists || 0) + (medicalStaff.paramedicalStaff || 0))}
          </span>
        </div>

        <div className="staff-metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginTop: '16px' }}>
          {staffCards.map((sc) => {
            const Icon = sc.icon;
            const countVal = medicalStaff[sc.id] ?? 0;
            return (
              <div
                key={sc.id}
                style={{
                  background: 'var(--hosp-card-bg)',
                  border: '1.5px solid var(--hosp-card-border)',
                  borderRadius: '14px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        background: `${sc.color}15`,
                        color: sc.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--hosp-text)' }}>
                        {sc.title}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--hosp-text-muted)' }}>
                        {sc.subtitle}
                      </p>
                    </div>
                  </div>
                  <span style={{ fontSize: '1.3rem' }}>{sc.emoji}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => handleStepCount(sc.id, -1)}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: '1px solid var(--hosp-card-border)',
                      background: 'rgba(2, 132, 199, 0.05)',
                      color: 'var(--hosp-text)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    title="Decrease"
                  >
                    -
                  </button>

                  <input
                    type="number"
                    min="0"
                    value={countVal}
                    onChange={(e) => handleStaffCountChange(sc.id, e.target.value)}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      height: '36px',
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      borderRadius: '8px',
                      border: '1.5px solid var(--hosp-card-border)',
                      background: 'var(--hosp-card-bg)',
                      color: 'var(--hosp-text)',
                      outline: 'none',
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => handleStepCount(sc.id, 1)}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: '1px solid var(--hosp-card-border)',
                      background: 'rgba(2, 132, 199, 0.05)',
                      color: 'var(--hosp-text)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    title="Increase"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          2. SPECIALTY DEPARTMENTS MANAGEMENT
          ══════════════════════════════════════════════════════════════ */}
      <div className="hosp-panel-card">
        <div className="hosp-panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="hosp-panel-icon-box blue">
              <Building2 size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{t('depts.sectionTitle')}</h3>
              <p style={{ margin: 0 }}>{t('depts.sectionDesc')}</p>
            </div>
          </div>
        </div>

        {/* Selected Departments Chips */}
        <div style={{ marginTop: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--hosp-text-muted)', marginBottom: '8px' }}>
            {t('depts.activeLabel')} ({departments.length}):
          </label>

          {departments.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--hosp-text-muted)', fontStyle: 'italic', margin: '8px 0' }}>
              {t('depts.empty')}
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {departments.map((dept, index) => (
                <span
                  key={index}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    background: 'rgba(2, 132, 199, 0.1)',
                    border: '1px solid rgba(2, 132, 199, 0.25)',
                    borderRadius: '20px',
                    color: 'var(--hosp-primary)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={13} />
                  {dept}
                  <button
                    type="button"
                    onClick={() => handleRemoveDepartment(dept)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      marginLeft: '2px',
                      cursor: 'pointer',
                      color: 'var(--hosp-text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title={`Remove ${dept}`}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Add Custom Department Input */}
        <div style={{ marginTop: '18px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder={t('depts.inputPlaceholder')}
            value={newDepartmentInput}
            onChange={(e) => setNewDepartmentInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddDepartment(newDepartmentInput);
              }
            }}
            style={{
              flex: 1,
              minWidth: '240px',
              height: '42px',
              padding: '0 14px',
              borderRadius: '10px',
              border: '1.5px solid var(--hosp-card-border)',
              background: 'var(--hosp-card-bg)',
              color: 'var(--hosp-text)',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
          <button
            type="button"
            className="hosp-hero-btn primary"
            onClick={() => handleAddDepartment(newDepartmentInput)}
            disabled={!newDepartmentInput.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '42px', padding: '0 18px' }}
          >
            <Plus size={16} /> {t('depts.addBtn')}
          </button>
        </div>

        {/* Quick Suggestions Bar */}
        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--hosp-card-border)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--hosp-text-muted)', display: 'block', marginBottom: '8px' }}>
            {t('depts.suggestionsLabel')}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {DEFAULT_DEPARTMENTS.map((sug, idx) => {
              const isAdded = departments.some((d) => d.toLowerCase() === sug.toLowerCase());
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => !isAdded && handleAddDepartment(sug)}
                  disabled={isAdded}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: '16px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    border: isAdded ? '1px solid #cbd5e1' : '1px dashed rgba(2, 132, 199, 0.4)',
                    background: isAdded ? 'rgba(0,0,0,0.03)' : 'rgba(2, 132, 199, 0.05)',
                    color: isAdded ? '#94a3b8' : 'var(--hosp-primary)',
                    cursor: isAdded ? 'default' : 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {isAdded ? <Check size={12} color="#34A853" /> : <Plus size={12} />}
                  {sug}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. HOSPITAL SERVICES MANAGEMENT
          ══════════════════════════════════════════════════════════════ */}
      <div className="hosp-panel-card">
        <div className="hosp-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="hosp-panel-icon-box blue">
              <Activity size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{t('services.sectionTitle')}</h3>
              <p style={{ margin: 0 }}>{t('services.sectionDesc')}</p>
            </div>
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#34A853', background: 'rgba(16, 185, 129, 0.1)', padding: '4px 10px', borderRadius: '9999px' }}>
            {formatNumber(Object.values(serviceAvailability).filter(Boolean).length)} / {formatNumber(CORE_SERVICES.length)} {t('services.enabledCount')}
          </span>
        </div>

        <div className="hosp-services-grid" style={{ marginTop: '16px' }}>
          {CORE_SERVICES.map((srv, idx) => {
            const Icon = srv.icon;
            const isAvailable = Boolean(serviceAvailability[srv.name]);
            return (
              <div
                key={idx}
                className="hosp-service-card"
                onClick={() => handleToggleService(srv.name)}
                style={{
                  cursor: 'pointer',
                  border: isAvailable
                    ? '1.5px solid rgba(16, 185, 129, 0.4)'
                    : '1px solid var(--hosp-card-border)',
                  background: isAvailable
                    ? 'rgba(16, 185, 129, 0.04)'
                    : 'rgba(0, 0, 0, 0.02)',
                  opacity: isAvailable ? 1 : 0.7,
                  transition: 'all 0.2s',
                  userSelect: 'none',
                }}
              >
                <div
                  className="service-icon-box"
                  style={{
                    background: isAvailable ? `${srv.color}18` : 'rgba(0, 0, 0, 0.06)',
                    color: isAvailable ? srv.color : '#94a3b8',
                  }}
                >
                  <Icon size={22} />
                </div>

                <div className="service-content" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4
                      style={{
                        margin: 0,
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        color: isAvailable ? 'var(--hosp-text)' : 'var(--hosp-text-muted)',
                      }}
                    >
                      {srv.name}
                    </h4>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: isAvailable ? '#dcfce7' : '#F1F3F4',
                        color: isAvailable ? '#34A853' : '#64748b',
                      }}
                    >
                      {isAvailable ? t('services.activeBadge') : t('services.disabledBadge')}
                    </span>
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: '0.75rem', color: 'var(--hosp-text-muted)' }}>
                    {srv.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          4. SAVE & PUBLISH BAR
          ══════════════════════════════════════════════════════════════ */}
      <div
        style={{
          background: 'var(--hosp-card-bg)',
          border: '1.5px solid var(--hosp-card-border)',
          borderRadius: '16px',
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: 'var(--hosp-shadow-sm)',
        }}
      >
        <div>
          <strong style={{ fontSize: '0.92rem', color: 'var(--hosp-text)', display: 'block' }}>
            {t('save.readyTitle')}
          </strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--hosp-text-muted)' }}>
            {t('save.readyDesc')}
          </span>
        </div>

        <button
          type="button"
          className="hosp-hero-btn primary"
          onClick={handleSave}
          disabled={saving}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 24px',
            fontSize: '0.9rem',
            fontWeight: 700,
          }}
        >
          <Save size={18} />
          {saving ? t('save.saving') : t('save.staffServicesBtn')}
        </button>
      </div>
    </div>
  );
};

export default MedicalStaffAndServicesManager;
