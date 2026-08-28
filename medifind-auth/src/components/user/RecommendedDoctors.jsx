import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Stethoscope } from 'lucide-react';
import DoctorCard from './DoctorCard';

const FILTER_TABS = [
  'All',
  'Cardiologist',
  'Dentist',
  'Pediatrician',
  'Dermatologist',
  'General Physician'
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const RecommendedDoctors = ({
  doctors = [],
  savedDoctorIds = [],
  onToggleSaveDoctor,
  onBookAppointment,
  onViewDoctorProfile,
  onViewAll
}) => {
  const [selectedTab, setSelectedTab] = useState('All');

  // Filter doctors by tab
  const filteredDoctors = doctors.filter((doc) => {
    if (selectedTab === 'All') return true;
    return (doc.specialization || '').toLowerCase().includes(selectedTab.toLowerCase());
  });

  // Sort by rating / experience
  const displayDoctors = (filteredDoctors.length > 0 ? filteredDoctors : doctors).slice(0, 4);

  return (
    <section className="user-section recommended-doctors-section">
      <div className="user-section-header">
        <div className="header-badge">
          <Sparkles size={13} /> TOP RATED SPECIALISTS
        </div>
        <div className="header-row-between">
          <div>
            <h2 className="section-title">Highly Recommended Doctors</h2>
            <p className="section-desc">Consult with experienced practitioners rated 4.5+ by verified patients.</p>
          </div>
          <button className="section-view-all-btn" onClick={onViewAll}>
            <span>View All Doctors</span>
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Specialization Filter Tabs */}
        <div className="recommended-filter-tabs">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              className={`rec-tab-btn ${selectedTab === tab ? 'active' : ''}`}
              onClick={() => setSelectedTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Doctor Cards Grid */}
      {displayDoctors.length > 0 ? (
        <motion.div
          className="recommended-doctors-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
        >
          {displayDoctors.map((doc) => (
            <motion.div key={doc._id} variants={itemVariants}>
              <DoctorCard
                doctor={doc}
                isSaved={savedDoctorIds?.includes(doc._id)}
                onToggleSave={onToggleSaveDoctor}
                onBookAppointment={onBookAppointment}
                onViewProfile={onViewDoctorProfile}
              />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="recommended-empty">
          <Stethoscope size={36} color="#94a3b8" />
          <p>No doctors found under "{selectedTab}".</p>
          <button className="user-btn-secondary-sm" onClick={() => setSelectedTab('All')}>
            Reset Category
          </button>
        </div>
      )}
    </section>
  );
};

export default RecommendedDoctors;
