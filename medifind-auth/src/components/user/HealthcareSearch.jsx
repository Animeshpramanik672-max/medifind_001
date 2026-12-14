import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Stethoscope, Navigation, X, Sparkles } from 'lucide-react';
import { SPECIALIZATIONS } from '../../utils/constants';

const POPULAR_TAGS = [
  'General Physician',
  'Cardiologist',
  'Dentist',
  'Pediatrician',
  'Dermatologist',
  'Neurologist',
  'Emergency Hospital'
];

const HealthcareSearch = ({
  searchQuery,
  setSearchQuery,
  searchSpecialization,
  setSearchSpecialization,
  searchLocation,
  setSearchLocation,
  onSearch,
  onDetectLocation,
  isDetectingLocation = false,
  locationText = ''
}) => {
  const [showSpecializationDropdown, setShowSpecializationDropdown] = useState(false);

  const handleTagClick = (tag) => {
    if (tag === 'Emergency Hospital') {
      setSearchQuery('Emergency');
      onSearch({ query: 'Emergency', specialization: '', location: searchLocation });
    } else {
      setSearchSpecialization(tag);
      onSearch({ query: searchQuery, specialization: tag, location: searchLocation });
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSearch({ query: searchQuery, specialization: searchSpecialization, location: searchLocation });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSearchSpecialization('');
    setSearchLocation('');
  };

  const hasActiveFilters = searchQuery || searchSpecialization || searchLocation;

  return (
    <div className="healthcare-search-wrapper">
      <div className="healthcare-search-header">
        <span className="healthcare-search-badge">
          <Sparkles size={14} /> Smart Healthcare Finder
        </span>
        <h2>Search Doctors, Hospitals & Clinics</h2>
        <p>Find medical care by name, medical specialty, or proximity.</p>
      </div>

      <form className="healthcare-search-card" onSubmit={handleFormSubmit}>
        {/* Keyword Search Input */}
        <div className="search-field search-field-query">
          <div className="search-field-icon">
            <Search size={19} color="#34A853" />
          </div>
          <div className="search-field-content">
            <label>Doctor or Hospital</label>
            <input
              type="text"
              placeholder="e.g. Dr. Sharma, Apollo, Dental clinic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {searchQuery && (
            <button
              type="button"
              className="search-clear-field"
              onClick={() => setSearchQuery('')}
              aria-label="Clear keyword search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="search-field-divider" />

        {/* Specialization Select */}
        <div className="search-field search-field-spec">
          <div className="search-field-icon">
            <Stethoscope size={19} color="#34A853" />
          </div>
          <div className="search-field-content">
            <label>Specialization</label>
            <select
              value={searchSpecialization}
              onChange={(e) => setSearchSpecialization(e.target.value)}
            >
              <option value="">All Specialties</option>
              {SPECIALIZATIONS && SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="search-field-divider" />

        {/* Location Input & Geolocation */}
        <div className="search-field search-field-loc">
          <div className="search-field-icon">
            <MapPin size={19} color="#34A853" />
          </div>
          <div className="search-field-content">
            <label>Location / City</label>
            <input
              type="text"
              placeholder={locationText ? locationText : "City or Area..."}
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={`search-locate-btn ${isDetectingLocation ? 'locating' : ''}`}
            onClick={onDetectLocation}
            title="Use current GPS location"
          >
            <Navigation size={15} />
            <span>{isDetectingLocation ? 'Locating...' : 'Near Me'}</span>
          </button>
        </div>

        {/* Submit Search Button */}
        <motion.button
          type="submit"
          className="search-submit-btn"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
        >
          <Search size={18} />
          <span>Search Healthcare</span>
        </motion.button>
      </form>

      {/* Quick Suggestions / Popular Tags */}
      <div className="search-popular-tags">
        <span className="popular-label">Popular Searches:</span>
        <div className="popular-chips-wrap">
          {POPULAR_TAGS.map((tag) => {
            const isActive = searchSpecialization === tag || (tag === 'Emergency Hospital' && searchQuery === 'Emergency');
            return (
              <button
                key={tag}
                type="button"
                className={`popular-chip ${isActive ? 'active' : ''}`}
                onClick={() => handleTagClick(tag)}
              >
                {tag}
              </button>
            );
          })}
          {hasActiveFilters && (
            <button
              type="button"
              className="popular-chip reset-chip"
              onClick={clearAllFilters}
            >
              <X size={13} /> Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HealthcareSearch;
