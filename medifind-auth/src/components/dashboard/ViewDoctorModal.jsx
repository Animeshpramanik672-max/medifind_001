import React from 'react';
import { X, Star, MapPin, Briefcase, DollarSign, FileText, Stethoscope, Phone } from 'lucide-react';
import Button from '../common/Button';
import './BookAppointmentModal.css'; // Reusing the same overlay/modal styles for consistency

const ViewDoctorModal = ({ doctor, onClose, onBook }) => {
  if (!doctor) return null;

  return (
    <div className="bam-overlay" onClick={onClose}>
      <div className="bam-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        {/* Header Section */}
        <div className="bam-header" style={{ padding: '1.5rem', borderBottom: 'none', paddingBottom: '0' }}>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flex: 1 }}>
            <div style={{
              width: '100px', height: '100px', borderRadius: '12px', overflow: 'hidden',
              flexShrink: 0, backgroundColor: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem'
            }}>
            {doctor.profilePhoto ? (
              <img
                src={doctor.profilePhoto}
                alt={doctor.name}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Doctor')}&background=4285F4&color=fff&size=200`;
                }}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              '👨‍⚕️'
            )}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.5rem', fontWeight: 'bold' }}>Dr. {doctor.name}</h2>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#ecfdf5', color: '#34A853', fontSize: '12px', fontWeight: 600, padding: '2px 8px', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
                ✓ Admin Verified
              </span>
            </div>
            <p style={{ margin: '0 0 0.5rem 0', color: '#64748b', fontSize: '0.9rem' }}>
              {doctor.specialization || 'Medical Specialist'}
              {(doctor.qualifications || doctor.qualification || doctor.degree)
                ? ` · ${doctor.qualifications || doctor.qualification || doctor.degree}`
                : ''}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: '#64748b' }}>
              <Star size={16} fill="#FBBC05" color="#FBBC05" />
              <strong style={{ color: '#334155' }}>{doctor.averageRating && !isNaN(doctor.averageRating) ? Number(doctor.averageRating).toFixed(1) : 'New'}</strong>
              <span>({doctor.totalRatings || 0} reviews)</span>
            </div>
          </div>
          </div>
          <button className="bam-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Content Section */}
        <div style={{ padding: '1.5rem' }}>
          {/* Details Section */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem', padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <Stethoscope size={18} color="#64748b" style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Specialization</div>
              <div style={{ color: '#0f172a', fontWeight: '500' }}>{doctor.specialization || 'General'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <Briefcase size={18} color="#64748b" style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Experience</div>
              <div style={{ color: '#0f172a', fontWeight: '500' }}>{doctor.experienceYears || 0} Years</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <DollarSign size={18} color="#64748b" style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Consultation Fee</div>
              <div style={{ color: '#0f172a', fontWeight: '500' }}>{doctor.consultationFee ? `₹${doctor.consultationFee}` : 'Not Specified'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <Phone size={18} color="#64748b" style={{ marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Contact</div>
              <div style={{ color: '#0f172a', fontWeight: '500' }}>{doctor.phone || 'Not Provided'}</div>
            </div>
          </div>
        </div>

        {/* Locations */}
        {(doctor.hospitalName || doctor.clinicAddress) && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
              <MapPin size={18} color="#34A853" /> Work Locations
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {doctor.hospitalName && (
                <div style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <strong style={{ display: 'block', color: '#334155' }}>🏥 {doctor.hospitalName}</strong>
                  {doctor.hospitalAddress && <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>{doctor.hospitalAddress}</span>}
                </div>
              )}
              {doctor.clinicAddress && (
                <div style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <strong style={{ display: 'block', color: '#334155' }}>📍 Clinic Address</strong>
                  <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>{doctor.clinicAddress}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bio */}
        {doctor.bio && (
          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
              <FileText size={18} color="#34A853" /> About Dr. {doctor.name}
            </h4>
            <p style={{ margin: '0', fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>
              {doctor.bio}
            </p>
          </div>
        )}

          {/* Action */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <Button variant="outline" fullWidth onClick={onClose}>Close</Button>
            <Button variant="primary" fullWidth onClick={() => { onClose(); onBook(doctor); }}>
              Book Appointment
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewDoctorModal;
