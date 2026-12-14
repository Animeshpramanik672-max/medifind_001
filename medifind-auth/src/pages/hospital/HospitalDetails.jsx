import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Star,
  Activity,
  BedDouble,
  Stethoscope,
  Clock,
  ArrowLeft,
  Navigation,
  CheckCircle2,
  Calendar,
  Share2,
  MessageSquarePlus,
  ShieldCheck,
  Globe,
  X,
  Camera,
  Image as ImageIcon,
  Upload,
  Users,
} from 'lucide-react';
import * as hospitalService from '../../services/hospitalService';
import Loader from '../../components/common/Loader';
import Button from '../../components/common/Button';
import LiveGoogleMap from '../../components/common/LiveGoogleMap';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import './HospitalDetails.css';

const SERVICE_DESCRIPTIONS = {
  '24/7 Emergency & Trauma': 'Critical triage and emergency response',
  'ICU & Critical Care': 'Advanced critical patient monitoring',
  'Outpatient Department (OPD)': 'Specialist consultation chambers',
  'Outpatient Department': 'Specialist consultation chambers',
  'ALS/BLS Ambulance Service': '24/7 GPS-tracked emergency transport',
  'ALS/BLS Ambulance': '24/7 GPS-tracked emergency transport',
  '24/7 In-house Pharmacy': 'Emergency medicines available',
  'Diagnostic Pathology': 'Automated blood & tissue analytics',
  'Diagnostic Lab': 'Automated blood & tissue analytics',
  'Modular Operation Theatre': 'Advanced laparoscopic & surgery units',
  'Modular Operation Theatres': 'Advanced laparoscopic & surgery units',
  'Licensed Blood Bank': 'PRBC, FFP & Platelet components',
  'Blood Bank': 'PRBC, FFP & Platelet components',
  'Advanced Radiology': 'CT, Digital X-Ray & Ultrasound diagnostics',
  'Advanced Radiology & MRI': 'CT, Digital X-Ray & Ultrasound diagnostics',
};

const HospitalDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t, formatNumber } = useLanguage();

  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);

  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFile, setReviewFile] = useState(null);
  const [reviewPreview, setReviewPreview] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [zoomedImage, setZoomedImage] = useState(null);

  useEffect(() => {
    const fetchHospital = async () => {
      setLoading(true);
      try {
        const data = await hospitalService.getHospitalById(id);
        if (data.success && data.hospital) {
          setHospital(data.hospital);
        } else {
          toast.error(data.message || 'Hospital not found.');
        }
      } catch (err) {
        toast.error('Failed to retrieve hospital details.');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchHospital();
  }, [id, toast]);

  const handleOpenDirections = () => {
    if (!hospital) return;
    const coords = hospital.location?.coordinates;
    let mapUrl;
    if (coords && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
      mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`;
    } else {
      const addressQuery = encodeURIComponent(
        `${hospital.hospitalName || ''}, ${hospital.address?.city || ''} ${hospital.address?.pinCode || ''}`
      );
      mapUrl = `https://www.google.com/maps/search/?api=1&query=${addressQuery}`;
    }
    window.open(mapUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: hospital?.hospitalName || 'MediFind Hospital',
        text: `Check out ${hospital?.hospitalName} on MediFind`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Hospital link copied to clipboard!');
    }
  };

  const handleReviewPhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setReviewFile(file);
    setReviewPreview(URL.createObjectURL(file));
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.warning('Please login to leave a review.');
      navigate('/login');
      return;
    }

    setSubmittingReview(true);
    try {
      const fd = new FormData();
      fd.append('rating', reviewRating);
      fd.append('comment', reviewComment);
      if (reviewFile) fd.append('reviewPicture', reviewFile);

      const data = await hospitalService.addHospitalReview(id, fd);

      if (data.success) {
        toast.success('Your review has been submitted!', 'Review Added');
        setHospital((prev) => ({
          ...prev,
          rating: data.rating,
          numReviews: data.numReviews,
          reviews: [data.review, ...(prev.reviews || [])],
        }));
        setShowReviewModal(false);
        setReviewComment('');
        setReviewFile(null);
        setReviewPreview('');
      } else {
        toast.error(data.message || 'Failed to submit review.');
      }
    } catch (err) {
      toast.error('Error submitting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Loader size={40} label="Loading hospital information..." />
      </div>
    );
  }

  if (!hospital) {
    return (
      <div className="hosp-detail-page" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '60px 20px' }}>
        <Building2 size={64} color="#94A3B8" />
        <h2 style={{ margin: '16px 0 8px' }}>Hospital Not Found</h2>
        <p style={{ color: '#64748B', marginBottom: '20px' }}>This facility may have been unlisted or is pending review.</p>
        <Button variant="primary" onClick={() => navigate('/hospitals')}>
          Browse All Hospitals
        </Button>
      </div>
    );
  }

  const displayName = hospital.hospitalName || hospital.name;
  const isEmergencyActive = hospital.emergencyService || hospital.emergencyAvailable;
  const coords = hospital.location?.coordinates || [0, 0];

  return (
    <div className="hosp-detail-page">
      {/* ── TOP NAV ── */}
      <nav className="hosp-detail-nav">
        <Link to="/hospitals" className="hosp-back-link">
          <ArrowLeft size={16} /> {t('hospDetail.back')}
        </Link>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="hosp-back-link" onClick={handleShare} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <Share2 size={16} /> Share
          </button>
        </div>
      </nav>

      {/* ── HERO BANNER ── */}
      <section className="hosp-detail-hero">
        <div className="hosp-hero-inner">
          <div className="hosp-hero-content">
            <div className="hosp-hero-badges">
              <span className="hosp-badge-pill" style={{ background: 'rgba(255, 255, 255, 0.95)', color: '#174EA6' }}>
                <Building2 size={12} /> {hospital.hospitalType || 'General Hospital'}
              </span>

              {isEmergencyActive && (
                <span className="hosp-badge-pill badge-emergency">
                  <Activity size={12} /> 24/7 Emergency & Trauma Active
                </span>
              )}

              {hospital.is24Hours && (
                <span className="hosp-badge-pill" style={{ background: 'rgba(16, 185, 129, 0.9)', color: '#FFFFFF' }}>
                  <Clock size={12} /> {t('hospDetail.open24Hours')}
                </span>
              )}

              <span className="hosp-badge-pill badge-rating">
                <Star size={12} fill="#FBBC05" stroke="#FBBC05" /> {hospital.rating?.toFixed(1) || '4.8'} ({formatNumber(hospital.numReviews || hospital.reviews?.length || 0)} reviews)
              </span>
            </div>

            <h1 className="hosp-hero-name">{displayName}</h1>

            <div className="hosp-hero-loc">
              <MapPin size={16} />
              <span>
                {hospital.address?.fullAddress || ''}, {hospital.address?.city || hospital.city || ''}
                {hospital.address?.state ? `, ${hospital.address.state}` : ''} - {hospital.address?.pinCode || ''}
              </span>
            </div>

            {/* Quick Stats */}
            <div className="hosp-hero-stats">
              <div className="hosp-stat-box">
                <BedDouble size={22} color="#D2E3FC" />
                <div>
                  <div className="hosp-stat-val">
                    {hospital.availableBeds !== undefined
                      ? `${formatNumber(hospital.availableBeds)} / ${formatNumber(hospital.numberOfBeds || 0)}`
                      : `${formatNumber(hospital.numberOfBeds || 0)}`}
                  </div>
                  <div className="hosp-stat-lbl">{t('hospDetail.beds')}</div>
                </div>
              </div>

              <div className="hosp-stat-box">
                <Stethoscope size={22} color="#D2E3FC" />
                <div>
                  <div className="hosp-stat-val">{formatNumber(hospital.numberOfDoctors || 0)}</div>
                  <div className="hosp-stat-lbl">{t('hospDetail.doctors')}</div>
                </div>
              </div>

              <div className="hosp-stat-box">
                <ShieldCheck size={22} color="#34A853" />
                <div>
                  <div className="hosp-stat-val">{t('hospDetail.accredited')}</div>
                  <div className="hosp-stat-lbl">Reg: {hospital.registrationNumber || hospital.licenseNumber}</div>
                </div>
              </div>
            </div>
          </div>

          {/* CTAs */}
          <div className="hosp-hero-actions">
            <button type="button" className="hosp-btn-cta" onClick={handleOpenDirections}>
              <Navigation size={18} /> {t('hospDetail.directions')}
            </button>

            {hospital.phone && (
              <a href={`tel:${hospital.phone}`} className="hosp-btn-cta-secondary">
                <Phone size={18} /> {t('hospDetail.callHelpline')} ({hospital.phone})
              </a>
            )}

            <button
              type="button"
              className="hosp-btn-cta-secondary"
              onClick={() => setShowReviewModal(true)}
            >
              <MessageSquarePlus size={18} /> {t('hospDetail.rateReview')}
            </button>
          </div>
        </div>
      </section>

      {/* ── STICKY SECTION NAV TABS ── */}
      <div className="hosp-nav-tabs-bar">
        <a href="#about" className="hosp-nav-tab-btn">{t('hospDetail.about')}</a>
        <a href="#specialties" className="hosp-nav-tab-btn">{t('hospDetail.deptsTitle')}</a>
        <a href="#services" className="hosp-nav-tab-btn">{t('hospDetail.servicesTitle')}</a>
        <a href="#reviews" className="hosp-nav-tab-btn">{t('hospDetail.reviewsTitle')}</a>
      </div>

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="hosp-detail-body">
        {/* Left Column: Details */}
        <div className="hosp-col-main">
          {/* About Section */}
          <div id="about" className="hosp-card-section">
            <h3 className="hosp-section-heading">
              <span className="icon-wrap"><Building2 size={16} /></span>
              {t('hospDetail.about')} {displayName}
            </h3>
            <p className="hosp-about-text">
              {hospital.about ||
                `${displayName} is a state-of-the-art medical institution dedicated to delivering excellent patient-centric clinical care, emergency stabilization, and multi-specialty healthcare services.`}
            </p>
          </div>

          {/* Medical Staff & Clinical Workforce */}
          <div className="hosp-card-section">
            <h3 className="hosp-section-heading">
              <span className="icon-wrap"><Users size={16} /></span>
              {t('hospDetail.staffTitle')}
            </h3>
            <div className="hosp-staff-cards-grid">
              <div className="hosp-staff-card">
                <div className="hosp-staff-card-emoji">👨‍⚕️</div>
                <div className="hosp-staff-card-number">
                  {formatNumber(hospital.medicalStaff?.consultantDoctors ?? hospital.numberOfDoctors ?? 14)}
                </div>
                <div className="hosp-staff-card-label">{t('staff.consultantDoctors')}</div>
              </div>

              <div className="hosp-staff-card">
                <div className="hosp-staff-card-emoji">👩‍⚕️</div>
                <div className="hosp-staff-card-number">
                  {formatNumber(hospital.medicalStaff?.registeredNurses ?? 35)}
                </div>
                <div className="hosp-staff-card-label">{t('staff.registeredNurses')}</div>
              </div>

              <div className="hosp-staff-card">
                <div className="hosp-staff-card-emoji">🏥</div>
                <div className="hosp-staff-card-number">
                  {formatNumber(hospital.medicalStaff?.medicalSpecialists ?? 5)}
                </div>
                <div className="hosp-staff-card-label">{t('staff.medicalSpecialists')}</div>
              </div>

              <div className="hosp-staff-card">
                <div className="hosp-staff-card-emoji">🩺</div>
                <div className="hosp-staff-card-number">
                  {formatNumber(hospital.medicalStaff?.paramedicalStaff ?? 25)}
                </div>
                <div className="hosp-staff-card-label">{t('staff.paramedicalStaff')}</div>
              </div>
            </div>
          </div>

          {/* Specialty Departments */}
          <div className="hosp-card-section" id="specialties">
            <h3 className="hosp-section-heading">
              <span className="icon-wrap"><Stethoscope size={16} /></span>
              {t('hospDetail.deptsTitle')}
            </h3>
            {(() => {
              const depts =
                hospital.specialtyDepartments && hospital.specialtyDepartments.length > 0
                  ? hospital.specialtyDepartments
                  : hospital.specialties && hospital.specialties.length > 0
                  ? hospital.specialties
                  : [];

              if (depts.length === 0) {
                return (
                  <p className="hosp-empty-note">
                    {t('depts.empty')}
                  </p>
                );
              }

              return (
                <div className="hosp-departments-chips-grid">
                  {depts.map((dept, i) => (
                    <div key={i} className="hosp-department-chip">
                      <span className="hosp-dept-chip-icon">✨</span>
                      <span>{dept}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Hospital Services & Healthcare Facilities */}
          <div className="hosp-card-section" id="services">
            <h3 className="hosp-section-heading">
              <span className="icon-wrap"><Activity size={16} /></span>
              {t('hospDetail.servicesTitle')}
            </h3>
            {(() => {
              const availableServices = [];
              if (Array.isArray(hospital.services)) {
                hospital.services.forEach((srv) => {
                  if (typeof srv === 'string') {
                    availableServices.push({
                      name: srv,
                      desc: SERVICE_DESCRIPTIONS[srv] || 'Active clinical facility',
                    });
                  } else if (srv && typeof srv === 'object' && srv.name && srv.available !== false) {
                    availableServices.push({
                      name: srv.name,
                      desc: SERVICE_DESCRIPTIONS[srv.name] || 'Active clinical facility',
                    });
                  }
                });
              }

              if (availableServices.length === 0) {
                return (
                  <p className="hosp-empty-note">
                    {t('depts.empty')}
                  </p>
                );
              }

              return (
                <div className="hosp-public-services-grid">
                  {availableServices.map((srv, i) => (
                    <div key={i} className="hosp-public-service-card">
                      <div className="hosp-service-check-badge">✓</div>
                      <div className="hosp-public-service-info">
                        <strong className="hosp-public-service-name">{srv.name}</strong>
                        <span className="hosp-public-service-desc">{srv.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Patient Reviews */}
          <div className="hosp-card-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 className="hosp-section-heading" style={{ margin: 0, paddingBottom: 0, border: 'none' }}>
                <span className="icon-wrap"><Star size={16} /></span>
                Patient Reviews ({hospital.reviews?.length || 0})
              </h3>
              <Button variant="outline" size="sm" onClick={() => setShowReviewModal(true)}>
                <MessageSquarePlus size={14} /> Write Review
              </Button>
            </div>

            {hospital.reviews && hospital.reviews.length > 0 ? (
              <div className="hosp-reviews-list">
                {hospital.reviews.map((rev, i) => (
                  <div key={i} className="hosp-review-item">
                    <div className="hosp-review-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {rev.userPhoto ? (
                          <img src={rev.userPhoto} alt={rev.userName} style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#D2E3FC', color: '#4285F4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>
                            {(rev.userName || 'P').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="hosp-review-user">{rev.userName || 'Patient'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ display: 'flex', color: '#FBBC05' }}>
                          {[...Array(5)].map((_, s) => (
                            <Star
                              key={s}
                              size={13}
                              fill={s < (rev.rating || 5) ? '#FBBC05' : '#E2E8F0'}
                              stroke="none"
                            />
                          ))}
                        </span>
                        <span className="hosp-review-date">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                    </div>
                    {rev.comment && <p className="hosp-review-comment">{rev.comment}</p>}
                    {rev.reviewPicture && (
                      <div style={{ marginTop: '10px' }}>
                        <img
                          src={rev.reviewPicture}
                          alt="Review attachment"
                          style={{
                            maxWidth: '140px',
                            maxHeight: '100px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            cursor: 'pointer',
                            border: '1px solid #e2e8f0',
                            transition: 'transform 0.2s',
                          }}
                          onClick={() => setZoomedImage(rev.reviewPicture)}
                          title="Click to enlarge photo"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#94A3B8', fontSize: '0.875rem', fontStyle: 'italic', margin: 0 }}>
                No reviews yet. Be the first patient to share your experience with this hospital.
              </p>
            )}
          </div>
        </div>

        {/* Right Sidebar: Contact, Address, Map Box */}
        <aside className="hosp-sidebar-info">
          {/* Contact Details Card */}
          <div className="hosp-card-section">
            <h3 className="hosp-section-heading">
              <span className="icon-wrap"><Phone size={16} /></span>
              Hospital Contact & Address
            </h3>

            {hospital.phone && (
              <div className="hosp-contact-row">
                <div className="hosp-contact-icon"><Phone size={16} /></div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Helpline & Emergency</div>
                  <strong><a href={`tel:${hospital.phone}`} style={{ color: '#0F172A', textDecoration: 'none' }}>{hospital.phone}</a></strong>
                </div>
              </div>
            )}

            {hospital.email && (
              <div className="hosp-contact-row">
                <div className="hosp-contact-icon"><Mail size={16} /></div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Official Email</div>
                  <strong><a href={`mailto:${hospital.email}`} style={{ color: '#0F172A', textDecoration: 'none' }}>{hospital.email}</a></strong>
                </div>
              </div>
            )}

            <div className="hosp-contact-row">
              <div className="hosp-contact-icon"><MapPin size={16} /></div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Location Address</div>
                <strong style={{ fontSize: '0.8125rem' }}>
                  {hospital.address?.fullAddress || ''}, {hospital.address?.city || ''}, {hospital.address?.state || ''} - {hospital.address?.pinCode || ''}
                </strong>
              </div>
            </div>

            {/* Interactive Live Map */}
            <div style={{ marginTop: '14px', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <LiveGoogleMap
                hospitals={[hospital]}
                selectedHospitalId={hospital._id || hospital.id}
                centerCoords={
                  hospital.location?.coordinates?.[1] && hospital.location?.coordinates?.[0]
                    ? { lat: hospital.location.coordinates[1], lng: hospital.location.coordinates[0] }
                    : null
                }
                height="240px"
                showControls={false}
              />
            </div>

            <Button variant="primary" fullWidth onClick={handleOpenDirections} style={{ marginTop: '12px' }}>
              <Navigation size={15} /> Open Navigation in Google Maps
            </Button>
          </div>

          {/* Medical Registration Verification Badge */}
          <div className="hosp-card-section" style={{ background: '#F0FDF4', borderColor: '#BBF7D0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#166534', fontWeight: 700, marginBottom: '6px' }}>
              <ShieldCheck size={20} color="#34A853" />
              <span>MediFind Certified Facility</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#34A853', margin: '0 0 10px', lineHeight: 1.5 }}>
              This hospital's registration number and medical compliance certificates have been verified by the MediFind Administration team.
            </p>
            <div style={{ fontSize: '0.75rem', color: '#166534' }}>
              <strong>License:</strong> <code>{hospital.registrationNumber || hospital.licenseNumber}</code>
            </div>
          </div>
        </aside>
      </main>

      {/* ── WRITE REVIEW MODAL ── */}
      {showReviewModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '20px',
          }}
          onClick={() => setShowReviewModal(false)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '480px',
              width: '100%',
              padding: '26px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>Rate & Review Hospital</h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddReview}>
              <div style={{ marginBottom: '16px', textAlign: 'center' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                  Your Overall Experience Rating
                </label>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                    >
                      <Star
                        size={28}
                        fill={star <= reviewRating ? '#FBBC05' : '#E2E8F0'}
                        stroke={star <= reviewRating ? '#FBBC05' : '#CBD5E1'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reviewComment">
                  Review & Feedback (Optional)
                </label>
                <textarea
                  id="reviewComment"
                  className="form-input"
                  rows="3"
                  placeholder="Share details about the doctors, facilities, emergency response, or staff..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  style={{ resize: 'vertical' }}
                />
              </div>

              {/* Attach Review Photo */}
              <div className="form-group" style={{ marginTop: '12px' }}>
                <label className="form-label">
                  Attach Picture / Proof (Optional)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      background: '#F1F3F4',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    <Camera size={16} /> Choose Photo
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleReviewPhotoChange}
                    />
                  </label>

                  {reviewPreview && (
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                      <img
                        src={reviewPreview}
                        alt="Review attachment preview"
                        style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #4285F4' }}
                      />
                      <button
                        type="button"
                        onClick={() => { setReviewFile(null); setReviewPreview(''); }}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          background: '#EA4335',
                          color: 'white',
                          borderRadius: '50%',
                          width: '18px',
                          height: '18px',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          fontSize: '11px',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <Button type="button" variant="outline" onClick={() => setShowReviewModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submittingReview}>
                  Submit Review
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── IMAGE LIGHTBOX MODAL ── */}
      {zoomedImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
          onClick={() => setZoomedImage(null)}
        >
          <div style={{ position: 'relative', maxWidth: '85vw', maxHeight: '85vh' }}>
            <button
              onClick={() => setZoomedImage(null)}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0',
                background: 'rgba(255,255,255,0.2)',
                border: 'none',
                color: 'white',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>
            <img
              src={zoomedImage}
              alt="Enlarged review attachment"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalDetails;
