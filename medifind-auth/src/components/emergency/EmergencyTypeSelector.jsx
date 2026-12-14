import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  HeartPulse,
  Ambulance,
  Wind,
  Brain,
  Baby,
  Stethoscope,
  CheckCircle2,
} from 'lucide-react';
import { EMERGENCY_CATEGORIES } from '../../services/sosService';

const CATEGORY_ICONS = {
  critical: AlertOctagon,
  cardiac: HeartPulse,
  trauma: Ambulance,
  breathing: Wind,
  stroke: Brain,
  maternity: Baby,
  other: Stethoscope,
};

export default function EmergencyTypeSelector({ selectedType, onSelect }) {
  return (
    <section className="sos-panel">
      <div className="sos-panel-header">
        <div>
          <span className="sos-step-badge">STEP 1</span>
          <h3>Select Medical Emergency Type</h3>
        </div>
        <span className="sos-panel-meta">Defaults to Critical Emergency if urgent</span>
      </div>

      <div className="sos-category-grid" role="radiogroup" aria-label="Medical emergency category">
        {EMERGENCY_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || AlertOctagon;
          const isSelected = selectedType === cat.id;

          return (
            <motion.button
              key={cat.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`sos-category-card ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelect(cat.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="sos-category-top">
                <div className={`sos-category-icon ${isSelected ? 'is-selected' : ''}`}>
                  <Icon size={20} />
                </div>
                {isSelected && (
                  <span className="sos-category-check">
                    <CheckCircle2 size={16} />
                  </span>
                )}
              </div>
              <div className="sos-category-title">{cat.label}</div>
              <div className="sos-category-desc">{cat.description}</div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
