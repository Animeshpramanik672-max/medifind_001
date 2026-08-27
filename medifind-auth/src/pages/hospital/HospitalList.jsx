import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import HospitalCard from '../../components/hospital/HospitalCard';
import * as hospitalService from '../../services/hospitalService';
import Loader from '../../components/common/Loader';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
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
];

const HospitalList = () => {
  const { toast } = useToast();

  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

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

  const fetchHospitals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await hospitalService.getPublicHospitals({
        search: searchTerm,
        city: selectedCity,
        hospitalType: selectedType,
        specialty: selectedSpecialty === 'All Specialties' ? undefined : selectedSpecialty,
        emergencyOnly,
        is24Hours: is24HoursOnly,
        sort: sortBy,
      });

      if (data.success) {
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
          const data = await hospitalService.getNearbyHospitals(latitude, longitude, 50);
          if (data.success) {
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

  return (
    <div className="hosp-list-page">
      {/* ── TOP HEADER ── */}
      <header className="hosp-list-header">
        <Link to="/" className="hosp-list-brand">
          <div className="hosp-list-brand-icon">
            <Building2 size={20} />
          </div>
          <div className="hosp-list-brand-text">
            <h2>MediFind Hospitals</h2>
            <small>Verified Healthcare Facilities & Emergency Network</small>
          </div>
        </Link>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link to="/dashboard" className="hosp-quick-btn" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>
        </div>
      </header>

      {/* ── HERO BANNER & SEARCH ── */}
      <section className="hosp-hero-section">
        <span className="hosp-hero-tag">
          <Building2 size={14} /> Verified National Healthcare Directory
        </span>
        <h1 className="hosp-hero-title">Find Top Rated Hospitals & Emergency Centers</h1>
        <p className="hosp-hero-subtitle">
          Search accredited multi-speciality hospitals, check live bed capacity, and find 24/7 trauma care nearest to you.
        </p>

        {/* Search & Filter Bar */}
        <div className="hosp-search-container">
          <div className="hosp-search-main">
            <div className="hosp-search-input-wrap">
              <Search size={18} color="#0284C7" />
              <input
                type="text"
                className="hosp-search-input"
                placeholder="Search hospital name, city, specialty, or treatment..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchHospitals()}
              />
            </div>

            <button type="button" className="hosp-search-btn" onClick={fetchHospitals}>
              <Search size={16} /> Search Hospitals
            </button>
          </div>

          {/* Quick Filters Row */}
          <div className="hosp-filter-row">
            <button
              type="button"
              className={`hosp-quick-btn ${locating ? 'active' : ''}`}
              onClick={handleNearbySearch}
              disabled={locating}
            >
              <Crosshair size={13} className={locating ? 'animate-spin' : ''} />
              {locating ? 'Locating...' : '📍 Nearby Hospitals (GPS)'}
            </button>

            <button
              type="button"
              className={`hosp-quick-btn emergency ${emergencyOnly ? 'active' : ''}`}
              onClick={() => setEmergencyOnly(!emergencyOnly)}
            >
              <Activity size={13} /> 🚨 24/7 Emergency Only
            </button>

            <button
              type="button"
              className={`hosp-quick-btn ${is24HoursOnly ? 'active' : ''}`}
              onClick={() => setIs24HoursOnly(!is24HoursOnly)}
            >
              🕒 Open 24 Hours
            </button>
          </div>
        </div>
      </section>

      {/* ── MAIN WORKSPACE ── */}
      <main className="hosp-main-content">
        {/* Controls / Filter Bar */}
        <div className="hosp-controls-bar">
          <div className="hosp-count-text">
            Showing <strong>{hospitals.length}</strong> verified healthcare facilities
          </div>

          <div className="hosp-select-group">
            {/* City Dropdown */}
            <select
              className="hosp-select"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
            >
              <option value="All">All Cities</option>
              {filterOptions.cities?.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Hospital Type Dropdown */}
            <select
              className="hosp-select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="All">All Classifications</option>
              {filterOptions.hospitalTypes?.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Specialty Dropdown */}
            <select
              className="hosp-select"
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
            >
              {SPECIALTIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              className="hosp-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="rating">Sort: Top Rated</option>
              <option value="beds">Sort: Available Beds</option>
              <option value="name">Sort: Alphabetical</option>
              <option value="newest">Sort: Newly Registered</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <Loader size={36} label="Loading verified hospitals..." />
          </div>
        ) : hospitals.length > 0 ? (
          <div className="hosp-cards-grid">
            {hospitals.map((hosp) => (
              <HospitalCard key={hosp._id} hospital={hosp} />
            ))}
          </div>
        ) : (
          <div className="hosp-empty-state">
            <div className="hosp-empty-icon">
              <Building2 size={32} />
            </div>
            <h3 className="hosp-empty-title">No Verified Hospitals Found</h3>
            <p className="hosp-empty-desc">
              We couldn't find any approved hospitals matching your current search and filter criteria. Try clearing your filters or searching another city.
            </p>
            <Button variant="primary" onClick={handleResetFilters}>
              <RefreshCw size={14} /> Reset All Filters
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default HospitalList;
