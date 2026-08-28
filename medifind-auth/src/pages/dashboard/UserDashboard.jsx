import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  getAllDoctors,
  updateUserProfile,
  bookAppointment,
  getUserAppointments,
  rateDoctor,
  toggleSavedDoctor,
  markNotificationsRead
} from "../../services/authService";
import * as hospitalService from "../../services/hospitalService";
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Heart,
  MapPin,
  Search,
  Calendar,
  ChevronDown,
  LogOut,
  User as UserIcon,
  Settings,
  AlertTriangle,
  Building2,
  BedDouble,
  Activity,
  Stethoscope,
  Menu,
  X,
  Printer,
  FileText
} from 'lucide-react';

// Components
import UserHomeHero from "../../components/user/UserHomeHero";
import HealthcareSearch from "../../components/user/HealthcareSearch";
import QuickActions from "../../components/user/QuickActions";
import HealthOverview from "../../components/user/HealthOverview";
import UpcomingAppointment from "../../components/user/UpcomingAppointment";
import HealthcareTimeline from "../../components/user/HealthcareTimeline";
import NearbyHealthcare from "../../components/user/NearbyHealthcare";
import MapPreview from "../../components/user/MapPreview";
import DoctorCard from "../../components/user/DoctorCard";
import RecommendedDoctors from "../../components/user/RecommendedDoctors";
import HospitalCard from "../../components/user/HospitalCard";
import EmergencySection from "../../components/user/EmergencySection";
import SpecializationGrid from "../../components/user/SpecializationGrid";
import WhyMediFind from "../../components/user/WhyMediFind";
import NotificationPanel from "../../components/user/NotificationPanel";
import FloatingMedicalBackground from "../../components/user/FloatingMedicalBackground";
import PageTransition from "../../components/user/PageTransition";

// Modals
import UserProfileForm from "../../components/dashboard/UserProfileForm";
import BookAppointmentModal from "../../components/dashboard/BookAppointmentModal";
import RateDoctorModal from "../../components/dashboard/RateDoctorModal";
import ViewDoctorModal from "../../components/dashboard/ViewDoctorModal";
import ViewHospitalModal from "../../components/dashboard/ViewHospitalModal";
import AIChatButton from "../../components/ai/AIChatButton";
import AIChatWindow from "../../components/ai/AIChatWindow";
import "./user.css";

function UserDashboard() {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();

  // Navigation & View State
  const [activeSection, setActiveSection] = useState("home"); // home | profile | appointments | hospitals | doctors | history
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  // Location State
  const [userLocation, setUserLocation] = useState("");
  const [locationName, setLocationName] = useState("");
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Data State
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Modals & Action State
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [ratingDoctor, setRatingDoctor] = useState(null);
  const [viewingDoctor, setViewingDoctor] = useState(null);
  const [viewingHospital, setViewingHospital] = useState(null);
  const [selectedSlipAppt, setSelectedSlipAppt] = useState(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [searchSpecialization, setSearchSpecialization] = useState("");
  const [hospSearch, setHospSearch] = useState("");
  const [hospCityFilter, setHospCityFilter] = useState("All");
  const [hospTypeFilter, setHospTypeFilter] = useState("All");
  const [hospEmergencyOnly, setHospEmergencyOnly] = useState(false);

  // AI Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Dynamic Greeting based on time of day
  const [greeting, setGreeting] = useState("Good Morning");
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting("Good Morning");
    else if (hour >= 12 && hour < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
  }, []);

  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const locRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
      if (locRef.current && !locRef.current.contains(e.target)) setShowLocationDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Doctors, Hospitals, and Appointments
  const fetchDoctors = async () => {
    try {
      const res = await getAllDoctors();
      if (res.success) setDoctors(res.doctors || []);
    } catch (err) {
      console.error("Failed to fetch doctors:", err);
    }
  };

  const fetchHospitals = async () => {
    try {
      const res = await hospitalService.getPublicHospitals({ limit: 50 });
      if (res.success) setHospitals(res.hospitals || []);
    } catch (err) {
      console.error("Failed to fetch hospitals:", err);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await getUserAppointments();
      if (res.success) setAppointments(res.appointments || []);
    } catch (err) {
      console.error("Failed to fetch appointments:", err);
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchHospitals();
    fetchAppointments();

    // Auto-poll appointments every 10 seconds for real-time doctor approvals
    const interval = setInterval(() => {
      fetchAppointments();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Location Geolocation Handler
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setUserLocation(`Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`);
        
        // Try reverse geocoding via OpenStreetMap Nominatim
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await res.json();
          const city = data?.address?.city || data?.address?.town || data?.address?.suburb || data?.address?.county || 'Your City';
          setLocationName(city);
          setSearchLocation(city);
          toast.success(`Location detected: ${city}`);
        } catch {
          setLocationName('Nearby');
          toast.success("GPS location detected successfully.");
        }
        setIsDetectingLocation(false);
      },
      () => {
        setIsDetectingLocation(false);
        toast.error("Unable to retrieve location. Please check browser permissions.");
      }
    );
  };

  // Saved Doctor Toggle
  const handleToggleSavedDoctor = async (doctorId) => {
    try {
      const res = await toggleSavedDoctor(doctorId);
      if (res.success) {
        const updatedUser = { ...user, savedDoctors: res.savedDoctors };
        setUser(updatedUser);
        localStorage.setItem('medifind_user', JSON.stringify(updatedUser));
        toast.success(res.savedDoctors.includes(doctorId) ? "Doctor added to favorites!" : "Doctor removed from favorites.");
      }
    } catch (err) {
      toast.error("Failed to update saved doctors");
    }
  };

  // Mark Notifications Read
  const handleMarkNotificationsRead = async () => {
    try {
      const res = await markNotificationsRead();
      if (res.success) {
        const updatedUser = { ...user, notifications: res.notifications };
        setUser(updatedUser);
        localStorage.setItem('medifind_user', JSON.stringify(updatedUser));
        toast.success("All notifications marked as read.");
      }
    } catch (err) {
      console.error("Failed to mark notifications read", err);
    }
  };

  // Rating Submit
  const handleRatingSubmit = async (doctorId, rating, review) => {
    try {
      const res = await rateDoctor(doctorId, rating, review);
      if (res.success) {
        toast.success("Review submitted successfully!");
        setRatingDoctor(null);
        fetchDoctors();
      }
    } catch (err) {
      toast.error(err.message || "Failed to submit review");
    }
  };

  // Profile Save
  const handleProfileSave = async (formData) => {
    try {
      const res = await updateUserProfile(formData);
      if (res.success) {
        const updated = { ...user, ...res.user };
        setUser(updated);
        localStorage.setItem('medifind_user', JSON.stringify(updated));
        toast.success("Profile saved successfully!");
        setActiveSection("home");
      } else {
        toast.error(res.message || "Failed to save profile.");
      }
    } catch (err) {
      toast.error(err.message || "Something went wrong.");
    }
  };

  // Book Appointment
  const handleBookAppointment = async (payload) => {
    try {
      const res = await bookAppointment(payload);
      if (res.success) {
        toast.success("Appointment request sent to doctor!");
        setBookingDoctor(null);
        fetchAppointments();
        setActiveSection("appointments");
      } else {
        toast.error(res.message || "Booking failed.");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Booking failed.");
    }
  };

  // Healthcare Search Trigger
  const handleSearchSubmit = (filterParams) => {
    if (filterParams.query || filterParams.specialization) {
      setActiveSection("doctors");
    } else {
      setActiveSection("hospitals");
    }
  };

  // Computed totals for hero and stats
  const totalBedsCount = hospitals.reduce((sum, h) => sum + (h.availableBeds || h.numberOfBeds || 0), 0);
  const unreadNotifCount = user?.notifications?.filter(n => !n.isRead).length || 0;
  const savedDocsCount = user?.savedDoctors?.length || 0;
  const upcomingApptsCount = appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length;

  return (
    <div className={darkMode ? "userApp darkUserApp" : "userApp"}>
      {/* Background Floating Motifs */}
      <FloatingMedicalBackground />

      {/* ── TOP STICKY NAVBAR ── */}
      <header className="userNav">
        <div className="userLogo" onClick={() => setActiveSection('home')}>
          Medi<span>Find</span>
        </div>

        {/* Desktop Menu */}
        <nav className="userMenu">
          <button
            className={`user-nav-link ${activeSection === 'home' ? 'active' : ''}`}
            onClick={() => setActiveSection('home')}
          >
            Home
          </button>
          <button
            className={`user-nav-link ${activeSection === 'doctors' ? 'active' : ''}`}
            onClick={() => setActiveSection('doctors')}
          >
            <Stethoscope size={16} /> Doctors
          </button>
          <button
            className={`user-nav-link ${activeSection === 'hospitals' ? 'active' : ''}`}
            onClick={() => setActiveSection('hospitals')}
          >
            <Building2 size={16} /> Hospitals
          </button>
          <button
            className={`user-nav-link ${activeSection === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveSection('appointments')}
          >
            <Calendar size={16} /> Appointments
          </button>
          <button
            className="user-nav-link emergency-link"
            onClick={() => setShowEmergency(true)}
          >
            <AlertTriangle size={16} /> Emergency
          </button>
        </nav>

        {/* Right Tools */}
        <div className="userTools">
          {/* Location Trigger */}
          <div className="loc-dropdown-wrapper" ref={locRef}>
            <button
              className="locBtn"
              onClick={() => setShowLocationDropdown(!showLocationDropdown)}
              title="Change Location"
            >
              <MapPin size={15} color="#0284c7" />
              <span className="loc-text">{locationName || "Location"}</span>
              <ChevronDown size={13} />
            </button>
            <AnimatePresence>
              {showLocationDropdown && (
                <motion.div
                  className="loc-dropdown-menu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="loc-dropdown-header">Discovery Location</div>
                  <button
                    className="loc-dropdown-item"
                    onClick={() => {
                      handleGetLocation();
                      setShowLocationDropdown(false);
                    }}
                  >
                    <MapPin size={14} color="#0284c7" /> Use My Current GPS
                  </button>
                  <button
                    className="loc-dropdown-item"
                    onClick={() => {
                      setActiveSection("hospitals");
                      setShowLocationDropdown(false);
                    }}
                  >
                    <Search size={14} /> Search City or Area
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dark Mode Toggle */}
          <button
            className="modeBtn"
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle Dark Mode"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>

          {/* Notifications Dropdown */}
          <div className="notif-wrapper" ref={notifRef}>
            <button
              className="modeBtn notif-btn"
              onClick={() => setShowNotifications(!showNotifications)}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadNotifCount > 0 && (
                <span className="notif-badge">{unreadNotifCount}</span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <NotificationPanel
                  isOpen={showNotifications}
                  notifications={user?.notifications || []}
                  onClose={() => setShowNotifications(false)}
                  onMarkAllRead={handleMarkNotificationsRead}
                />
              )}
            </AnimatePresence>
          </div>

          {/* User Profile Avatar & Menu */}
          <div className="userProfileWrap" ref={profileRef}>
            <button
              className="userProfileBtn"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-label="User Profile Menu"
            >
              <img
                src={
                  user?.profilePhoto ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=0d9488&color=fff`
                }
                alt="Profile"
              />
              <div>
                <strong>{user?.name?.split(' ')[0] || "User"}</strong>
                <small>Patient</small>
              </div>
              <ChevronDown size={14} className={`arrow-icon ${profileOpen ? 'open' : ''}`} />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  className="userProfileMenu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="profileTop">
                    <img
                      src={
                        user?.profilePhoto ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=0d9488&color=fff`
                      }
                      alt="Profile"
                    />
                    <div>
                      <h4>{user?.name || "User"}</h4>
                      <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection("profile"); setProfileOpen(false); }}>
                        Edit Profile
                      </a>
                    </div>
                  </div>

                  <div className="userLine" />

                  <button
                    className="userProfileLink"
                    onClick={() => { setActiveSection("home"); setProfileOpen(false); }}
                  >
                    <UserIcon size={16} /> Dashboard Home
                  </button>
                  <button
                    className="userProfileLink"
                    onClick={() => { setActiveSection("appointments"); setProfileOpen(false); }}
                  >
                    <Calendar size={16} /> My Appointments
                  </button>
                  <button
                    className="userProfileLink"
                    onClick={() => { setActiveSection("doctors"); setProfileOpen(false); }}
                  >
                    <Heart size={16} /> Saved Doctors
                  </button>
                  <button
                    className="userProfileLink"
                    onClick={() => { setActiveSection("profile"); setProfileOpen(false); }}
                  >
                    <Settings size={16} /> Profile Settings
                  </button>

                  <div className="userLine" />

                  <button
                    className="userProfileLink logout-btn"
                    onClick={() => { setShowLogoutConfirm(true); setProfileOpen(false); }}
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Hamburger Toggle */}
          <button
            className="user-hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Mobile Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <button
              className={`user-nav-link ${activeSection === 'home' ? 'active' : ''}`}
              onClick={() => { setActiveSection('home'); setMobileMenuOpen(false); }}
            >
              Home
            </button>
            <button
              className={`user-nav-link ${activeSection === 'doctors' ? 'active' : ''}`}
              onClick={() => { setActiveSection('doctors'); setMobileMenuOpen(false); }}
            >
              <Stethoscope size={16} /> Find Doctors
            </button>
            <button
              className={`user-nav-link ${activeSection === 'hospitals' ? 'active' : ''}`}
              onClick={() => { setActiveSection('hospitals'); setMobileMenuOpen(false); }}
            >
              <Building2 size={16} /> Hospitals & Beds
            </button>
            <button
              className={`user-nav-link ${activeSection === 'appointments' ? 'active' : ''}`}
              onClick={() => { setActiveSection('appointments'); setMobileMenuOpen(false); }}
            >
              <Calendar size={16} /> My Appointments
            </button>
            <button
              className="user-nav-link emergency-link"
              onClick={() => { setShowEmergency(true); setMobileMenuOpen(false); }}
            >
              <AlertTriangle size={16} /> Emergency Help
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 1. MAIN HOME PAGE SECTION ── */}
      {activeSection === "home" && (
        <PageTransition>
          {/* Hero Section */}
          <UserHomeHero
            user={user}
            greeting={greeting}
            totalDoctors={doctors.length}
            totalHospitals={hospitals.length}
            totalBeds={totalBedsCount}
            onExploreDoctors={() => setActiveSection("doctors")}
            onExploreHospitals={() => setActiveSection("hospitals")}
            onOpenEmergency={() => setShowEmergency(true)}
          />

          {/* Advanced Search */}
          <HealthcareSearch
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            searchSpecialization={searchSpecialization}
            setSearchSpecialization={setSearchSpecialization}
            searchLocation={searchLocation}
            setSearchLocation={setSearchLocation}
            onSearch={handleSearchSubmit}
            onDetectLocation={handleGetLocation}
            isDetectingLocation={isDetectingLocation}
            locationText={locationName}
          />

          {/* Quick Actions */}
          <QuickActions
            onNavigateDoctors={() => setActiveSection("doctors")}
            onNavigateHospitals={() => setActiveSection("hospitals")}
            onNavigateAppointments={() => setActiveSection("appointments")}
            onOpenEmergency={() => setShowEmergency(true)}
            onOpenAI={() => setIsChatOpen(true)}
          />

          {/* Health Overview Metric Cards */}
          <HealthOverview
            upcomingCount={upcomingApptsCount}
            savedCount={savedDocsCount}
            hospitalCount={hospitals.length}
            notificationCount={unreadNotifCount}
            onNavigateAppointments={() => setActiveSection("appointments")}
            onNavigateSaved={() => setActiveSection("doctors")}
            onNavigateHospitals={() => setActiveSection("hospitals")}
            onOpenNotifications={() => setShowNotifications(true)}
          />

          {/* Upcoming Appointment Spotlight */}
          <UpcomingAppointment
            appointments={appointments}
            onNavigateAppointments={() => setActiveSection("appointments")}
            onNavigateDoctors={() => setActiveSection("doctors")}
            onViewSlip={(appt) => setSelectedSlipAppt(appt)}
          />

          {/* Healthcare Timeline */}
          {appointments.length > 0 && (
            <HealthcareTimeline
              appointments={appointments}
              onNavigateAppointments={() => setActiveSection("appointments")}
            />
          )}

          {/* Nearby Healthcare Geo Discovery */}
          <NearbyHealthcare
            location={locationName || userLocation}
            doctors={doctors}
            hospitals={hospitals}
            onExploreDoctors={() => setActiveSection("doctors")}
            onExploreHospitals={() => setActiveSection("hospitals")}
            onDetectLocation={handleGetLocation}
            isDetectingLocation={isDetectingLocation}
          />

          {/* Interactive Map Preview */}
          <MapPreview
            hospitals={hospitals}
            doctors={doctors}
            userLocation={userLocation}
            onSelectHospital={(hosp) => setViewingHospital(hosp)}
            onNavigateHospitals={() => setActiveSection("hospitals")}
          />

          {/* Recommended Doctors Carousel/Grid */}
          <RecommendedDoctors
            doctors={doctors}
            savedDoctorIds={user?.savedDoctors || []}
            onToggleSaveDoctor={handleToggleSavedDoctor}
            onBookAppointment={(doc) => setBookingDoctor(doc)}
            onViewDoctorProfile={(doc) => setViewingDoctor(doc)}
            onViewAll={() => setActiveSection("doctors")}
          />

          {/* Verified Network Hospitals */}
          <section className="user-section verified-hospitals-section">
            <div className="user-section-header">
              <div className="header-badge">ACCREDITED FACILITIES</div>
              <div className="header-row-between">
                <div>
                  <h2 className="section-title">Verified Hospitals & Facilities</h2>
                  <p className="section-desc">Accredited medical centers with real-time bed capacity and trauma units.</p>
                </div>
                <button className="section-view-all-btn" onClick={() => setActiveSection("hospitals")}>
                  <span>Explore All Hospitals</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {hospitals.slice(0, 4).map((hosp) => (
                <HospitalCard
                  key={hosp._id}
                  hospital={hosp}
                  onViewDetails={(h) => setViewingHospital(h)}
                />
              ))}
            </div>
          </section>

          {/* Emergency Quick Access Banner */}
          <EmergencySection
            hospitals={hospitals}
            onOpenEmergencyModal={() => setShowEmergency(true)}
            onNavigateHospitals={() => setActiveSection("hospitals")}
          />

          {/* Browse by Specialization Grid */}
          <SpecializationGrid
            onSelectSpecialty={(spec) => {
              setSearchSpecialization(spec);
              setActiveSection("doctors");
            }}
            onExploreAll={() => setActiveSection("doctors")}
          />

          {/* Why MediFind */}
          <WhyMediFind />
        </PageTransition>
      )}

      {/* ── 2. DOCTORS DIRECTORY TAB ── */}
      {activeSection === "doctors" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <div className="user-section-header-compact">
            <div>
              <div className="header-badge">SPECIALIST DIRECTORY</div>
              <h2 className="section-title">Explore Verified Doctors</h2>
              <p className="section-desc">Find credentialed medical practitioners, filter by specialty, and book instant consultations.</p>
            </div>
            <button className="user-btn-secondary-sm" onClick={() => setActiveSection("home")}>
              ← Back to Dashboard
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginTop: '1.5rem' }}>
            {doctors && doctors.length > 0 ? (
              doctors
                .filter((doc) => {
                  const matchQuery = !searchQuery || doc.name?.toLowerCase().includes(searchQuery.toLowerCase()) || doc.specialization?.toLowerCase().includes(searchQuery.toLowerCase());
                  const matchSpec = !searchSpecialization || doc.specialization?.toLowerCase().includes(searchSpecialization.toLowerCase());
                  return matchQuery && matchSpec;
                })
                .map((doc) => (
                  <DoctorCard
                    key={doc._id}
                    doctor={doc}
                    isSaved={user?.savedDoctors?.includes(doc._id)}
                    onToggleSave={handleToggleSavedDoctor}
                    onBookAppointment={(d) => setBookingDoctor(d)}
                    onViewProfile={(d) => setViewingDoctor(d)}
                  />
                ))
            ) : (
              <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '3rem', color: '#64748b' }}>
                <Stethoscope size={44} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.6 }} />
                <h3>No doctors match your active search filters</h3>
                <p>Try clearing your specialization or keywords to view all medical specialists.</p>
              </div>
            )}
          </div>
        </PageTransition>
      )}

      {/* ── 3. HOSPITALS DIRECTORY TAB ── */}
      {activeSection === "hospitals" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <div className="user-section-header-compact">
            <div>
              <div className="header-badge">ACCREDITED HEALTHCARE NETWORK</div>
              <h2 className="section-title">Verified Hospitals & Facilities</h2>
            </div>
            <a href="/hospitals" className="section-view-all-btn">
              Open Hospital Directory →
            </a>
          </div>

          {/* Metric Stats Bar */}
          <div className="hosp-stats-banner">
            <div className="hosp-stat-card">
              <div className="hosp-stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                <Building2 size={22} />
              </div>
              <div>
                <div className="hosp-stat-val">{hospitals.length}</div>
                <div className="hosp-stat-lbl">Verified Hospitals</div>
              </div>
            </div>
            <div className="hosp-stat-card">
              <div className="hosp-stat-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                <BedDouble size={22} />
              </div>
              <div>
                <div className="hosp-stat-val">{totalBedsCount}</div>
                <div className="hosp-stat-lbl">Total Beds Ready</div>
              </div>
            </div>
            <div className="hosp-stat-card">
              <div className="hosp-stat-icon" style={{ background: '#fee2e2', color: '#ef4444' }}>
                <Activity size={22} />
              </div>
              <div>
                <div className="hosp-stat-val">{hospitals.filter(h => h.emergencyService || h.emergencyAvailable).length}</div>
                <div className="hosp-stat-lbl">24/7 Emergency Units</div>
              </div>
            </div>
            <div className="hosp-stat-card">
              <div className="hosp-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                <Stethoscope size={22} />
              </div>
              <div>
                <div className="hosp-stat-val">{hospitals.reduce((sum, h) => sum + (h.numberOfDoctors || 0), 0)}</div>
                <div className="hosp-stat-lbl">Associated Specialists</div>
              </div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="hosp-filter-toolbar">
            <div className="hosp-search-input-wrap">
              <Search size={18} color="#64748b" />
              <input
                type="text"
                placeholder="Search hospital name, specialty, or city..."
                value={hospSearch}
                onChange={(e) => setHospSearch(e.target.value)}
              />
            </div>
            <div className="hosp-select-wrap">
              <MapPin size={16} color="#0284c7" />
              <select value={hospCityFilter} onChange={(e) => setHospCityFilter(e.target.value)}>
                <option value="All">All Cities</option>
                {[...new Set(hospitals.map(h => h.address?.city || h.city).filter(Boolean))].map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <div className="hosp-select-wrap">
              <Building2 size={16} color="#0284c7" />
              <select value={hospTypeFilter} onChange={(e) => setHospTypeFilter(e.target.value)}>
                <option value="All">All Facility Types</option>
                <option value="General Hospital">General Hospital</option>
                <option value="Multispecialty Hospital">Multispecialty Hospital</option>
                <option value="Super Specialty">Super Specialty</option>
                <option value="Clinic & Diagnostic">Clinic & Diagnostic</option>
              </select>
            </div>
            <button
              type="button"
              className={`hosp-emergency-toggle-btn ${hospEmergencyOnly ? 'active' : ''}`}
              onClick={() => setHospEmergencyOnly(!hospEmergencyOnly)}
            >
              <Activity size={15} /> 24/7 Emergency Only
            </button>
          </div>

          {/* Hospital Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {hospitals
              .filter((h) => {
                const s = hospSearch.toLowerCase().trim();
                const matchesSearch = !s || (h.hospitalName || h.name || '').toLowerCase().includes(s) || (h.address?.city || h.city || '').toLowerCase().includes(s);
                const matchesCity = hospCityFilter === 'All' || (h.address?.city || h.city || '').toLowerCase() === hospCityFilter.toLowerCase();
                const matchesType = hospTypeFilter === 'All' || (h.hospitalType || '').toLowerCase().includes(hospTypeFilter.toLowerCase());
                const matchesEmergency = !hospEmergencyOnly || (h.emergencyService || h.emergencyAvailable);
                return matchesSearch && matchesCity && matchesType && matchesEmergency;
              })
              .map((hosp) => (
                <HospitalCard
                  key={hosp._id}
                  hospital={hosp}
                  onViewDetails={(h) => setViewingHospital(h)}
                />
              ))}
          </div>
        </PageTransition>
      )}

      {/* ── 4. APPOINTMENTS TAB ── */}
      {activeSection === "appointments" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <div className="user-section-header-compact">
            <div>
              <div className="header-badge">CONSULTATION SCHEDULES</div>
              <h2 className="section-title">My Bookings & Consultations</h2>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="user-btn-secondary" onClick={fetchAppointments}>
                🔄 Refresh Status
              </button>
              <button className="user-btn-secondary" onClick={() => setActiveSection("history")}>
                View History 🕒
              </button>
            </div>
          </div>

          {/* Confirmed Alert Ribbon */}
          {appointments.some(a => a.status === 'confirmed' && new Date(a.date) >= new Date().setHours(0,0,0,0)) && (
            <div className="appt-confirmed-top-banner">
              <div className="banner-icon">🎉</div>
              <div className="banner-text">
                <strong>Appointment Confirmed by Doctor!</strong>
                <p>Your doctor has reviewed and approved your upcoming consultation. You can view or print your official slip below.</p>
              </div>
            </div>
          )}

          {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--user-surface)', borderRadius: '16px', border: '1px dashed var(--user-surface-border)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
              <h3>No Upcoming Appointments</h3>
              <p>You don't have any pending or confirmed bookings right now.</p>
              <button className="user-btn-primary" style={{ marginTop: '1.25rem' }} onClick={() => setActiveSection("doctors")}>
                Find & Book a Doctor
              </button>
            </div>
          ) : (
            <div className="appt-list">
              {appointments
                .filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))
                .map((appt) => (
                  <div key={appt._id} className={`appt-card ${appt.status === 'confirmed' ? 'appt-card-confirmed' : ''}`}>
                    {appt.status === 'confirmed' && (
                      <div className="appt-confirmed-ribbon">
                        <span>✓ CONFIRMED & SCHEDULED</span>
                      </div>
                    )}

                    <div className="appt-card-main">
                      <div className="appt-card-left">
                        <img
                          src={
                            appt.doctor?.profilePhoto ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.doctor?.name || 'Dr')}&background=0d9488&color=fff`
                          }
                          alt={appt.doctor?.name}
                          className="appt-doc-avatar"
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h4>Dr. {appt.doctor?.name}</h4>
                            {appt.status === 'confirmed' && (
                              <span className="appt-doctor-verified-tag">✓ Approved</span>
                            )}
                          </div>
                          <p className="appt-spec">{appt.doctor?.specialization || 'Medical Specialist'}</p>
                          {appt.doctor?.hospitalName && <p className="appt-location">🏥 {appt.doctor.hospitalName}</p>}
                          {appt.doctor?.clinicAddress && <p className="appt-clinic-addr">📍 {appt.doctor.clinicAddress}</p>}
                          {appt.reason && <p className="appt-patient-reason"><strong>Reason:</strong> {appt.reason}</p>}
                        </div>
                      </div>

                      <div className="appt-card-right">
                        <div className="appt-meta-chips">
                          <span className="appt-chip date-chip">
                            📅 {new Date(appt.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="appt-chip time-chip">🕒 {appt.timeSlot}</span>
                          {appt.doctor?.consultationFee && (
                            <span className="appt-chip fee-chip">💰 ₹{appt.doctor.consultationFee} Fee</span>
                          )}
                        </div>

                        <div className="appt-status-block">
                          <span className={`appt-badge status-${appt.status}`}>
                            {appt.status === 'confirmed' ? '✅ Confirmed & Scheduled' : '⏳ Pending Doctor Approval'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="appt-card-footer">
                      <div className="appt-ref-id">
                        <span>Ref No:</span> <code>MF-{appt._id.slice(-6).toUpperCase()}</code>
                      </div>
                      <div className="appt-confirmed-actions">
                        {appt.status === 'confirmed' ? (
                          <>
                            {appt.doctor?.phone && (
                              <a href={`tel:${appt.doctor.phone}`} className="appt-btn-call">
                                📞 Call Clinic
                              </a>
                            )}
                            <button
                              className="appt-btn-slip"
                              onClick={() => setSelectedSlipAppt(appt)}
                              title="Download or Print Consultation Slip"
                            >
                              <FileText size={14} /> Get Approved Slip
                            </button>
                          </>
                        ) : (
                          <div style={{ color: '#b45309', fontSize: '0.78rem' }}>
                            ⏳ Slip unlocks automatically upon doctor confirmation
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </PageTransition>
      )}

      {/* ── 5. APPOINTMENT HISTORY TAB ── */}
      {activeSection === "history" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <div className="user-section-header-compact">
            <div>
              <div className="header-badge">PAST CONSULTATIONS</div>
              <h2 className="section-title">Appointment History</h2>
            </div>
            <button className="user-btn-secondary" onClick={() => setActiveSection("appointments")}>
              View Upcoming 📅
            </button>
          </div>

          {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🕒</div>
              <p>No past appointments found.</p>
            </div>
          ) : (
            <div className="appt-list">
              {appointments
                .filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)))
                .map((appt) => (
                  <div key={appt._id} className="appt-card" style={{ opacity: 0.85 }}>
                    <div className="appt-card-main">
                      <div className="appt-card-left">
                        <img
                          src={
                            appt.doctor?.profilePhoto ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.doctor?.name || 'Dr')}&background=0d9488&color=fff`
                          }
                          alt={appt.doctor?.name}
                          className="appt-doc-avatar"
                          style={{ filter: 'grayscale(0.4)' }}
                        />
                        <div>
                          <h4>Dr. {appt.doctor?.name}</h4>
                          <p className="appt-spec">{appt.doctor?.specialization}</p>
                          {appt.doctor?.hospitalName && <p className="appt-location">🏥 {appt.doctor.hospitalName}</p>}
                        </div>
                      </div>

                      <div className="appt-card-right">
                        <div className="appt-meta-chips">
                          <span className="appt-chip date-chip">
                            📅 {new Date(appt.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="appt-chip time-chip">🕒 {appt.timeSlot}</span>
                        </div>
                        <div className="appt-status-block">
                          <span className="appt-badge status-completed">Completed / Archived</span>
                        </div>
                      </div>
                    </div>

                    <div className="appt-card-footer">
                      <div className="appt-ref-id">
                        <span>Ref No:</span> <code>MF-{appt._id.slice(-6).toUpperCase()}</code>
                      </div>
                      <button className="appt-btn-slip" onClick={() => setSelectedSlipAppt(appt)}>
                        📄 View Archived Slip
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </PageTransition>
      )}

      {/* ── 6. MY PROFILE TAB ── */}
      {activeSection === "profile" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <UserProfileForm onSuccess={handleProfileSave} existingProfile={user || {}} />
        </PageTransition>
      )}

      {/* ── FOOTER ── */}
      <footer className="userFooter">
        <div>
          <h2>Medi<span>Find</span></h2>
          <p>Your trusted doctor discovery, real-time hospital bed tracking & online healthcare appointment platform.</p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('home'); }}>Home</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('doctors'); }}>Doctors Directory</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('hospitals'); }}>Hospital Network</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('appointments'); }}>My Bookings</a>
        </div>
        <div>
          <h4>Healthcare Services</h4>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('doctors'); }}>Specialist Consultations</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('hospitals'); }}>Live Bed Availability</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setShowEmergency(true); }}>Emergency Response 24/7</a>
          <a href="#" onClick={(e) => { e.preventDefault(); setIsChatOpen(true); }}>AI Health Assistant</a>
        </div>
        <div>
          <h4>Support & Emergency</h4>
          <p>📧 support@medifind.com</p>
          <p>📞 National Emergency: 112</p>
          <p>🚑 Ambulance Helpline: 108 / 102</p>
        </div>
      </footer>
      <div className="userCopy">
        © 2026 MediFind Healthcare Network. All Rights Reserved.
      </div>

      {/* ── AI CHATBOT FLOATING WIDGET ── */}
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
        onNavigateToEmergency={() => setActiveSection("hospitals")}
      />

      {/* ── MODALS ── */}
      {/* Appointment Booking Modal */}
      {bookingDoctor && (
        <BookAppointmentModal
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
          onBook={handleBookAppointment}
        />
      )}

      {/* Rate Doctor Modal */}
      {ratingDoctor && (
        <RateDoctorModal
          doctor={ratingDoctor}
          onClose={() => setRatingDoctor(null)}
          onSubmit={handleRatingSubmit}
        />
      )}

      {/* View Doctor Profile Modal */}
      {viewingDoctor && (
        <ViewDoctorModal
          doctor={viewingDoctor}
          onClose={() => setViewingDoctor(null)}
          onBook={(doc) => setBookingDoctor(doc)}
        />
      )}

      {/* View Hospital Profile Modal */}
      {viewingHospital && (
        <ViewHospitalModal
          hospital={viewingHospital}
          onClose={() => setViewingHospital(null)}
        />
      )}

      {/* Emergency Help Modal */}
      <AnimatePresence>
        {showEmergency && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowEmergency(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(0,0,0,0.65)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <motion.div
              className="emergency-modal"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'var(--user-surface)',
                color: 'var(--user-text-primary)',
                padding: '2.2rem',
                borderRadius: '18px',
                maxWidth: '440px',
                width: '100%',
                textAlign: 'center',
                boxShadow: 'var(--user-shadow-lg)'
              }}
            >
              <div
                style={{
                  background: 'var(--user-emergency-light)',
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.2rem',
                  color: 'var(--user-emergency)'
                }}
              >
                <AlertTriangle size={36} />
              </div>
              <h2 style={{ marginBottom: '0.5rem', color: 'var(--user-text-primary)' }}>Need Emergency Help?</h2>
              <p style={{ color: 'var(--user-text-muted)', marginBottom: '1.5rem', fontSize: '14px', lineHeight: '1.5' }}>
                If you or someone nearby is experiencing a life-threatening medical situation, please call 112 immediately or navigate to the nearest trauma hospital.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <a
                  href="tel:112"
                  className="user-btn-primary"
                  style={{ background: 'var(--user-emergency)', justifyContent: 'center', textDecoration: 'none' }}
                >
                  📞 Call Emergency 112 Hotline
                </a>
                <button
                  className="user-btn-secondary"
                  style={{ justifyContent: 'center' }}
                  onClick={() => {
                    setShowEmergency(false);
                    setActiveSection("hospitals");
                  }}
                >
                  🏥 Find 24/7 Emergency Hospital
                </button>
                <button
                  className="user-btn-secondary"
                  style={{ justifyContent: 'center' }}
                  onClick={() => {
                    setShowEmergency(false);
                    handleGetLocation();
                  }}
                >
                  📍 Share Current GPS Location
                </button>
                <button
                  className="user-btn-secondary"
                  style={{ border: 'none', background: 'transparent', color: 'var(--user-text-muted)' }}
                  onClick={() => setShowEmergency(false)}
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLogoutConfirm(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(0,0,0,0.6)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <motion.div
              className="logout-modal"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'var(--user-surface)',
                color: 'var(--user-text-primary)',
                padding: '2rem',
                borderRadius: '16px',
                maxWidth: '380px',
                width: '90%',
                textAlign: 'center'
              }}
            >
              <h3 style={{ marginBottom: '0.5rem' }}>Confirm Logout</h3>
              <p style={{ color: 'var(--user-text-muted)', marginBottom: '1.5rem', fontSize: '14px' }}>
                Are you sure you want to sign out of your MediFind account?
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="user-btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowLogoutConfirm(false)}>
                  Cancel
                </button>
                <button
                  className="user-btn-primary"
                  style={{ flex: 1, background: 'var(--user-emergency)', justifyContent: 'center' }}
                  onClick={logout}
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Official Doctor-Approved Slip Print Modal */}
      {selectedSlipAppt && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedSlipAppt(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            className="appt-slip-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '2rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              color: '#0f172a'
            }}
          >
            {/* Slip Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px dashed #cbd5e1', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#0284c7', fontWeight: 800 }}>
                  Medi<span style={{ color: '#0d9488' }}>Find</span>
                </h2>
                <small style={{ color: '#64748b', fontWeight: 600 }}>Official Medical Consultation Voucher</small>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ display: 'inline-block', background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #86efac' }}>
                  ✓ DOCTOR CONFIRMED
                </span>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  Ref: <code>MF-{selectedSlipAppt._id.slice(-6).toUpperCase()}</code>
                </div>
              </div>
            </div>

            {/* Doctor Info */}
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', color: '#0f172a' }}>Dr. {selectedSlipAppt.doctor?.name}</h4>
              <p style={{ margin: '0 0 4px 0', fontSize: '0.85rem', color: '#0284c7', fontWeight: 600 }}>
                {selectedSlipAppt.doctor?.specialization || 'Consulting Specialist'}
              </p>
              {selectedSlipAppt.doctor?.hospitalName && (
                <p style={{ margin: '0', fontSize: '0.8rem', color: '#64748b' }}>🏥 {selectedSlipAppt.doctor.hospitalName}</p>
              )}
              {selectedSlipAppt.doctor?.clinicAddress && (
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>📍 {selectedSlipAppt.doctor.clinicAddress}</p>
              )}
              {selectedSlipAppt.doctor?.phone && (
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#0284c7' }}>📞 Clinic Helpline: {selectedSlipAppt.doctor.phone}</p>
              )}
            </div>

            {/* Timing & Patient Details */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
              <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: '8px' }}>
                <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block' }}>Consultation Date</span>
                <strong>📅 {new Date(selectedSlipAppt.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>
              </div>
              <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: '8px' }}>
                <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block' }}>Reserved Slot</span>
                <strong>🕒 {selectedSlipAppt.timeSlot}</strong>
              </div>
              <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: '8px' }}>
                <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block' }}>Patient Name</span>
                <strong>👤 {user?.name || 'Patient'}</strong>
              </div>
              <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: '8px' }}>
                <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block' }}>Consultation Fee</span>
                <strong>💰 ₹{selectedSlipAppt.doctor?.consultationFee || 0}</strong>
              </div>
            </div>

            {selectedSlipAppt.reason && (
              <div style={{ background: '#fffbeb', border: '1px solid #fef3c7', padding: '0.75rem', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.8rem', color: '#92400e' }}>
                <strong>Reason for Visit:</strong> {selectedSlipAppt.reason}
              </div>
            )}

            <div style={{ fontSize: '0.75rem', color: '#64748b', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
              💡 <em>Please arrive 10-15 minutes before your reserved time slot. Present this digital confirmation voucher or reference code upon arrival.</em>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setSelectedSlipAppt(null)}
                style={{ padding: '0.6rem 1.2rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                style={{ padding: '0.6rem 1.25rem', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#ffffff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={15} /> Print Slip / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserDashboard;
