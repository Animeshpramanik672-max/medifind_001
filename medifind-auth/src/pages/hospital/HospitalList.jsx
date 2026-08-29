import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Search,
  MapPin,
  Filter,
  Activity,
  Crosshair,
  BedDouble,
  RefreshCw,
  ArrowLeft,
  SlidersHorizontal,
  ChevronDown,
  X,
  Sparkles,
  ShieldCheck,
  Phone,
  Clock,
  HeartHandshake,
  Bot,
  Compass,
  CheckCircle2,
  AlertCircle,
  Calendar,
  User,
  LogOut,
  Map,
  LayoutGrid,
} from 'lucide-react';
import HospitalCard from '../../components/hospital/HospitalCard';
import HospitalSkeleton from '../../components/hospital/HospitalSkeleton';
import FloatingMedicalBackground from '../../components/hospital/FloatingMedicalBackground';
import AIChatButton from '../../components/ai/AIChatButton';
import AIChatWindow from '../../components/ai/AIChatWindow';
import * as hospitalService from '../../services/hospitalService';
import LiveGoogleMap from '../../components/common/LiveGoogleMap';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import './HospitalList.css';

const SPECIALTIES = [
  'All Specialties',
  'Emergency Medicine',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'General Surgery',
  'Gynecology & Obstetrics',
  'Oncology',
  'Nephrology',
  'Gastroenterology',
  'Pulmonology',
  'Dermatology',
];

const SEARCH_SUGGESTIONS = [
  'Emergency Trauma',
  'Cardiology',
  'ICU Beds',
  'Neurology',
  'Pediatrics',
  'Apollo',
  'Fortis',
];

const HospitalList = () => {
  const { toast } = useToast();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // AI Assistant Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [is24HoursOnly, setIs24HoursOnly] = useState(false);
  const [sortBy, setSortBy] = useState('rating');

  // Filter options from API
  const [filterOptions, setFilterOptions] = useState({
    cities: [],
    hospitalTypes: [],
  });

  // Calculate active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCity !== 'All') count++;
    if (selectedType !== 'All') count++;
    if (selectedSpecialty !== 'All' && selectedSpecialty !== 'All Specialties') count++;
    if (emergencyOnly) count++;
    if (is24HoursOnly) count++;
    if (sortBy !== 'rating') count++;
    return count;
  }, [selectedCity, selectedType, selectedSpecialty, emergencyOnly, is24HoursOnly, sortBy]);

  const fetchHospitals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await hospitalService.getPublicHospitals({
        search: searchTerm,
        city: selectedCity,
        hospitalType: selectedType,
        specialty: selectedSpecialty === 'All Specialties' || selectedSpecialty === 'All' ? undefined : selectedSpecialty,
        emergencyOnly,
        is24Hours: is24HoursOnly,
        sort: sortBy,
      });

      if (data && data.success) {
        setHospitals(data.hospitals || []);
        if (data.filters) {
          setFilterOptions(data.filters);
        }
      }
    } catch (err) {
      console.error('Failed to load hospitals:', err);
      toast.error('Failed to fetch hospitals list.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedCity, selectedType, selectedSpecialty, emergencyOnly, is24HoursOnly, sortBy, toast]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  // Handle GPS Nearby Hospitals Search
  const handleNearbySearch = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.', 'Location Error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          try {
            sessionStorage.setItem(
              'medifind_user_gps',
              JSON.stringify({
                lat: latitude,
                lng: longitude,
                accuracy: Math.round(pos.coords.accuracy || 0),
                timestamp: pos.timestamp,
              })
            );
          } catch {
            // Ignore session storage error
          }
          const data = await hospitalService.getNearbyHospitals(latitude, longitude, 50);
          if (data && data.success) {
            setHospitals(data.hospitals || []);
            toast.success(`Found ${data.hospitals.length} nearby verified hospitals!`, 'GPS Located');
          }
        } catch (err) {
          toast.error('Failed to retrieve nearby hospitals.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        toast.error('Unable to retrieve current location.');
      },
      { timeout: 10000 }
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCity('All');
    setSelectedType('All');
    setSelectedSpecialty('All');
    setEmergencyOnly(false);
    setIs24HoursOnly(false);
    setSortBy('rating');
  };

  const handleApplySuggestion = (suggestion) => {
    setSearchTerm(suggestion);
  };

  // Stagger animation container
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  return (
    <div className="hosp-list-page">
      {/* ── STICKY MODERN NAVBAR ── */}
      <header className="hosp-list-header">
        <div className="hosp-nav-inner">
          <Link to="/" className="hosp-list-brand">
            <div className="hosp-list-brand-icon">
              <Building2 size={22} />
              <span className="brand-dot" />
            </div>
            <div className="hosp-list-brand-text">
              <h2>MediFind <span className="brand-badge">Hospitals</span></h2>
              <small>Verified Healthcare Facilities & 24/7 Emergency Network</small>
            </div>
          </Link>

          {/* Quick Nav Links */}
          <nav className="hosp-nav-links">
            <Link to="/dashboard" className="hosp-nav-link">
              <Compass size={15} /> Find Doctors
            </Link>
            <span className="hosp-nav-link active">
              <Building2 size={15} /> Find Hospitals
            </span>
            <button
              type="button"
              className={`hosp-nav-pill-emergency ${emergencyOnly ? 'active' : ''}`}
              onClick={() => setEmergencyOnly(!emergencyOnly)}
            >
              <Activity size={14} />
              <span>24/7 Emergency</span>
            </button>
          </nav>

          {/* User / Dashboard Action */}
          <div className="hosp-nav-actions">
            {isAuthenticated ? (
              <div className="hosp-user-status">
                <Link to="/dashboard" className="hosp-header-btn dashboard">
                  <ArrowLeft size={15} />
                  <span>Dashboard</span>
                </Link>
              </div>
            ) : (
              <div className="hosp-auth-buttons">
                <Link to="/login" className="hosp-header-btn secondary">
                  Sign In
                </Link>
                <Link to="/register" className="hosp-header-btn primary">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── HERO BANNER & SEARCH SECTION ── */}
      <section className="hosp-hero-section">
        <FloatingMedicalBackground />

        <div className="hosp-hero-content">
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="hosp-hero-tag">
              <Sparkles size={14} className="tag-sparkle" />
              <span>Verified National Healthcare Directory</span>
            </span>
          </motion.div>

          <motion.h1
            className="hosp-hero-title"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
          >
            Find Top Rated Hospitals & Emergency Care
          </motion.h1>

          <motion.p
            className="hosp-hero-subtitle"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
          >
            Search accredited multi-speciality medical centers, track live bed availability, and connect with 24/7 emergency trauma units nearest to you.
          </motion.p>

          {/* ── MAIN ELEVATED SEARCH PANEL ── */}
          <motion.div
            className="hosp-search-container"
            initial={{ opacity: 0, scale: 0.98, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {/* Primary Search Input Row */}
            <div className="hosp-search-main">
              <div className="hosp-search-input-wrap">
                <Search size={20} className="search-input-icon" />
                <input
                  type="text"
                  className="hosp-search-input"
                  placeholder="Search hospitals, specialties or locations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchHospitals()}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="hosp-search-clear"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <motion.button
                type="button"
                className="hosp-search-btn"
                onClick={fetchHospitals}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Search size={17} />
                <span>Search Facilities</span>
              </motion.button>
            </div>

            {/* Suggestions Row */}
            <div className="hosp-suggestions-row">
              <span className="suggestions-label">Popular Searches:</span>
              <div className="suggestions-chips">
                {SEARCH_SUGGESTIONS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`suggestion-chip ${searchTerm === item ? 'active' : ''}`}
                    onClick={() => handleApplySuggestion(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Action Badges & Advanced Filter Toggle */}
            <div className="hosp-filter-toolbar">
              <div className="hosp-quick-filters">
                <button
                  type="button"
                  className={`hosp-quick-btn gps ${locating ? 'active' : ''}`}
                  onClick={handleNearbySearch}
                  disabled={locating}
                >
                  <Crosshair size={14} className={locating ? 'animate-spin' : ''} />
                  <span>{locating ? 'Locating...' : '📍 Nearby Hospitals (GPS)'}</span>
                </button>

                <button
                  type="button"
                  className={`hosp-quick-btn emergency ${emergencyOnly ? 'active' : ''}`}
                  onClick={() => setEmergencyOnly(!emergencyOnly)}
                >
                  <Activity size={14} />
                  <span>🚨 24/7 Emergency Only</span>
                </button>

                <button
                  type="button"
                  className={`hosp-quick-btn ${is24HoursOnly ? 'active' : ''}`}
                  onClick={() => setIs24HoursOnly(!is24HoursOnly)}
                >
                  <Clock size={14} />
                  <span>🕒 Open 24 Hours</span>
                </button>
              </div>

              {/* Advanced Filter Toggle Button */}
              <div className="hosp-advanced-toggle-wrap">
                <button
                  type="button"
                  className={`hosp-advanced-btn ${showAdvancedFilters || activeFiltersCount > 0 ? 'active' : ''}`}
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                >
                  <SlidersHorizontal size={15} />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="filter-count-badge">{activeFiltersCount}</span>
                  )}
                  <ChevronDown
                    size={14}
                    className={`chevron-icon ${showAdvancedFilters ? 'open' : ''}`}
                  />
                </button>

                {/* Mobile Filter Sheet Button */}
                <button
                  type="button"
                  className="hosp-mobile-filter-btn"
                  onClick={() => setMobileFilterOpen(true)}
                >
                  <Filter size={15} />
                  <span>All Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="filter-count-badge">{activeFiltersCount}</span>
                  )}
                </button>
              </div>
            </div>

            {/* ── EXPANDABLE ADVANCED FILTER DRAWER (Desktop) ── */}
            <AnimatePresence>
              {showAdvancedFilters && (
                <motion.div
                  className="hosp-advanced-drawer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeInOut' }}
                >
                  <div className="hosp-drawer-grid">
                    {/* City */}
                    <div className="drawer-field">
                      <label><MapPin size={13} /> Select City</label>
                      <select
                        className="hosp-drawer-select"
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value)}
                      >
                        <option value="All">All Cities</option>
                        {filterOptions.cities?.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    {/* Hospital Type */}
                    <div className="drawer-field">
                      <label><Building2 size={13} /> Facility Type</label>
                      <select
                        className="hosp-drawer-select"
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value)}
                      >
                        <option value="All">All Classifications</option>
                        {filterOptions.hospitalTypes?.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    {/* Specialty */}
                    <div className="drawer-field">
                      <label><HeartHandshake size={13} /> Medical Specialty</label>
                      <select
                        className="hosp-drawer-select"
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                      >
                        {SPECIALTIES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* Sort Order */}
                    <div className="drawer-field">
                      <label><SlidersHorizontal size={13} /> Sort Results</label>
                      <select
                        className="hosp-drawer-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                      >
                        <option value="rating">Top Rated (Highest First)</option>
                        <option value="beds">Available Beds (Most First)</option>
                        <option value="name">Alphabetical (A - Z)</option>
                        <option value="newest">Newly Registered Facilities</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* ── MAIN WORKSPACE / RESULTS GRID ── */}
      <main className="hosp-main-content">
        {/* Results Bar & Active Filter Chips */}
        <div className="hosp-results-bar">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: '10px' }}>
            <div className="hosp-count-badge">
              <CheckCircle2 size={16} className="count-check-icon" />
              <span>Showing <strong>{hospitals.length}</strong> verified healthcare facilities</span>
            </div>

            {/* View Mode Toggle: Grid vs Live Google Map */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className={`hosp-quick-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Cards Grid View"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <LayoutGrid size={14} />
                <span>Grid View</span>
              </button>
              <button
                type="button"
                className={`hosp-quick-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => setViewMode('map')}
                title="Live Google Map & GPS Routing"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <Map size={14} />
                <span>Live Map & GPS</span>
              </button>
            </div>
          </div>

          {/* Active Filter Chips */}
          <div className="hosp-active-chips-wrap">
            {searchTerm && (
              <span className="hosp-active-chip">
                Search: "{searchTerm}"
                <button type="button" onClick={() => setSearchTerm('')}><X size={12} /></button>
              </span>
            )}
            {selectedCity !== 'All' && (
              <span className="hosp-active-chip">
                City: {selectedCity}
                <button type="button" onClick={() => setSelectedCity('All')}><X size={12} /></button>
              </span>
            )}
            {selectedType !== 'All' && (
              <span className="hosp-active-chip">
                Type: {selectedType}
                <button type="button" onClick={() => setSelectedType('All')}><X size={12} /></button>
              </span>
            )}
            {selectedSpecialty !== 'All' && selectedSpecialty !== 'All Specialties' && (
              <span className="hosp-active-chip">
                Specialty: {selectedSpecialty}
                <button type="button" onClick={() => setSelectedSpecialty('All')}><X size={12} /></button>
              </span>
            )}
            {emergencyOnly && (
              <span className="hosp-active-chip emergency">
                Emergency 24/7
                <button type="button" onClick={() => setEmergencyOnly(false)}><X size={12} /></button>
              </span>
            )}
            {is24HoursOnly && (
              <span className="hosp-active-chip">
                24 Hours Open
                <button type="button" onClick={() => setIs24HoursOnly(false)}><X size={12} /></button>
              </span>
            )}

            {(activeFiltersCount > 0 || searchTerm) && (
              <button
                type="button"
                className="hosp-clear-all-btn"
                onClick={handleResetFilters}
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>

        {/* ── LIVE GOOGLE MAP VIEW ── */}
        {viewMode === 'map' && (
          <div style={{ marginBottom: '28px' }}>
            <LiveGoogleMap
              hospitals={hospitals}
              onSelectHospital={(hosp) => navigate(`/hospitals/${hosp._id || hosp.id}`)}
              height="540px"
              showControls={true}
              autoTrackLocation={true}
            />
          </div>
        )}

        {/* ── CARDS GRID / SKELETON / EMPTY STATE ── */}
        {loading ? (
          <div className="hosp-cards-grid">
            <HospitalSkeleton count={6} />
          </div>
        ) : hospitals.length > 0 ? (
          <motion.div
            className="hosp-cards-grid"
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            <AnimatePresence>
              {hospitals.map((hosp) => (
                <HospitalCard key={hosp._id || hosp.id} hospital={hosp} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          /* ── FRIENDLY EMPTY STATE ── */
          <motion.div
            className="hosp-empty-state"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="hosp-empty-visual">
              <div className="empty-glow-orb" />
              <div className="empty-icon-wrap">
                <Building2 size={40} />
              </div>
            </div>
            <h3 className="hosp-empty-title">No Healthcare Facilities Found</h3>
            <p className="hosp-empty-desc">
              We couldn't locate any approved hospitals matching your current search parameters. Try removing some filters or searching for another city.
            </p>
            <motion.button
              type="button"
              className="hosp-empty-reset-btn"
              onClick={handleResetFilters}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              <RefreshCw size={15} />
              <span>Reset All Filters</span>
            </motion.button>
          </motion.div>
        )}
      </main>

      {/* ── MOBILE FILTER BOTTOM SHEET MODAL ── */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="hosp-mobile-modal-backdrop" onClick={() => setMobileFilterOpen(false)}>
            <motion.div
              className="hosp-mobile-bottom-sheet"
              onClick={(e) => e.stopPropagation()}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <div className="sheet-handle" />
              <div className="sheet-header">
                <h3>Filter Hospitals</h3>
                <button
                  type="button"
                  className="sheet-close-btn"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sheet-body">
                {/* City */}
                <div className="sheet-field">
                  <label>City</label>
                  <select
                    className="hosp-drawer-select"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                  >
                    <option value="All">All Cities</option>
                    {filterOptions.cities?.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Facility Type */}
                <div className="sheet-field">
                  <label>Facility Type</label>
                  <select
                    className="hosp-drawer-select"
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                  >
                    <option value="All">All Classifications</option>
                    {filterOptions.hospitalTypes?.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Specialty */}
                <div className="sheet-field">
                  <label>Medical Specialty</label>
                  <select
                    className="hosp-drawer-select"
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                  >
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Sort Order */}
                <div className="sheet-field">
                  <label>Sort By</label>
                  <select
                    className="hosp-drawer-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="rating">Top Rated</option>
                    <option value="beds">Available Beds</option>
                    <option value="name">Alphabetical</option>
                    <option value="newest">Newly Registered</option>
                  </select>
                </div>

                {/* Toggles */}
                <div className="sheet-toggles">
                  <label className="sheet-toggle-row">
                    <span>🚨 24/7 Emergency Available</span>
                    <input
                      type="checkbox"
                      checked={emergencyOnly}
                      onChange={(e) => setEmergencyOnly(e.target.checked)}
                    />
                  </label>
                  <label className="sheet-toggle-row">
                    <span>🕒 Open 24 Hours</span>
                    <input
                      type="checkbox"
                      checked={is24HoursOnly}
                      onChange={(e) => setIs24HoursOnly(e.target.checked)}
                    />
                  </label>
                </div>
              </div>

              <div className="sheet-footer">
                <button
                  type="button"
                  className="sheet-reset-btn"
                  onClick={handleResetFilters}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="sheet-apply-btn"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── FLOATING AI ASSISTANT WIDGET ── */}
      <AIChatButton
        isOpen={isChatOpen}
        toggleChat={() => {
          setIsChatOpen(!isChatOpen);
          if (!isChatOpen) setUnreadCount(0);
        }}
        unreadCount={unreadCount}
      />
      <AIChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onNavigateToEmergency={() => {
          setEmergencyOnly(true);
          setIsChatOpen(false);
        }}
      />

      {/* ── MODERN HEALTHCARE FOOTER ── */}
      <footer className="hosp-modern-footer">
        <div className="hosp-footer-inner">
          <div className="hosp-footer-col brand-col">
            <div className="hosp-footer-brand">
              <Building2 size={24} color="#38BDF8" />
              <span>MediFind Network</span>
            </div>
            <p className="hosp-footer-desc">
              National Digital Healthcare & Emergency Infrastructure connecting citizens with verified multi-speciality hospitals, doctors, and real-time bed capacity.
            </p>
            <div className="hosp-footer-status">
              <span className="status-indicator-dot" />
              <span>National Healthcare Network Operational (24/7 Sync)</span>
            </div>
          </div>

          <div className="hosp-footer-col">
            <h4>Quick Discovery</h4>
            <ul className="footer-links">
              <li><Link to="/dashboard">Top Rated Doctors</Link></li>
              <li><Link to="/hospitals">Accredited Hospitals</Link></li>
              <li><Link to="/hospitals" onClick={() => setEmergencyOnly(true)}>Trauma Care & ICU</Link></li>
              <li><Link to="/dashboard">Book Medical Consultation</Link></li>
            </ul>
          </div>

          <div className="hosp-footer-col">
            <h4>Patient Support</h4>
            <ul className="footer-links">
              <li><Link to="/dashboard">Medical Records</Link></li>
              <li><Link to="/dashboard">Appointment Scheduling</Link></li>
              <li><Link to="/dashboard">Specialist Directory</Link></li>
              <li><Link to="/login">Healthcare Portal Login</Link></li>
            </ul>
          </div>

          <div className="hosp-footer-col emergency-col">
            <h4>🚨 Emergency Hotlines</h4>
            <div className="hosp-emergency-box">
              <div className="emergency-item">
                <span className="emergency-badge-red">112</span>
                <span>National Emergency</span>
              </div>
              <div className="emergency-item">
                <span className="emergency-badge-red">108</span>
                <span>Ambulance Helpline</span>
              </div>
              <div className="emergency-item">
                <span className="emergency-badge-red">102</span>
                <span>Maternity & Child Transport</span>
              </div>
            </div>
            <small className="emergency-subtext">Immediate 24/7 toll-free dispatch services.</small>
          </div>
        </div>

        <div className="hosp-footer-bottom">
          <p>© 2026 MediFind Healthcare Platform. All Rights Reserved. HIPAA & NABH Compliance Verified.</p>
        </div>
      </footer>
    </div>
  );
};

export default HospitalList;
