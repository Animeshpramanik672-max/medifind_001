import React from 'react';
import { motion } from 'framer-motion';
import {
  Heart,
  Smile,
  Baby,
  Sparkles,
  Activity,
  Bone,
  Stethoscope,
  Eye,
  ArrowRight,
  ShieldPlus
} from 'lucide-react';
import TiltCard from './TiltCard';

const SPECIALTIES = [
  { name: 'General Medicine', icon: Stethoscope, color: '#4285F4', bg: 'rgba(2, 132, 199, 0.1)', count: '15+ Doctors' },
  { name: 'Cardiologist', icon: Heart, color: '#EA4335', bg: 'rgba(239, 68, 68, 0.1)', count: '8+ Specialists' },
  { name: 'Dentist', icon: Smile, color: '#34A853', bg: 'rgba(13, 148, 136, 0.1)', count: '10+ Clinics' },
  { name: 'Pediatrician', icon: Baby, color: '#FBBC05', bg: 'rgba(245, 158, 11, 0.1)', count: '6+ Doctors' },
  { name: 'Dermatologist', icon: Sparkles, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', count: '7+ Specialists' },
  { name: 'Neurologist', icon: Activity, color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.1)', count: '5+ Doctors' },
  { name: 'Orthopedic', icon: Bone, color: '#ec4899', bg: 'rgba(236, 72, 153, 0.1)', count: '9+ Surgeons' },
  { name: 'Ophthalmologist', icon: Eye, color: '#34A853', bg: 'rgba(16, 185, 129, 0.1)', count: '6+ Specialists' },
];

const SpecializationGrid = ({ onSelectSpecialty, onExploreAll }) => {
  return (
    <section className="user-section specialization-section">
      <div className="user-section-header">
        <div className="header-badge">
          <ShieldPlus size={13} /> CLINICAL DISCIPLINES
        </div>
        <div className="header-row-between">
          <div>
            <h2 className="section-title">Browse by Specialization</h2>
            <p className="section-desc">Find certified doctors tailored to your specific health symptoms & medical needs.</p>
          </div>
          <button className="section-view-all-btn" onClick={onExploreAll}>
            <span>View All Specialties</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      <div className="specialization-grid">
        {SPECIALTIES.map((spec) => {
          const Icon = spec.icon;
          return (
            <TiltCard
              key={spec.name}
              className="spec-3d-card"
              glowColor={spec.bg}
              maxTilt={5}
              scale={1.03}
              onClick={() => onSelectSpecialty(spec.name)}
            >
              <div className="spec-card-inner">
                <div
                  className="spec-icon-box"
                  style={{ background: spec.bg, color: spec.color }}
                >
                  <Icon size={24} />
                </div>
                <h4 className="spec-title">{spec.name}</h4>
                <span className="spec-count">{spec.count}</span>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
};

export default SpecializationGrid;
