import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  getAllDoctors,
  updateUserProfile,
  bookAppointment,
  getUserAppointments,
  cancelAppointment,
  rescheduleAppointment,
  rateDoctor,
  toggleSavedDoctor,
  markNotificationsRead
} from "../../services/authService";
import * as hospitalService from "../../services/hospitalService";
import { reverseGeocodeCoordinates } from "../../services/googleMapsService";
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
import LanguageSwitcher from "../../components/common/LanguageSwitcher";
import { useLanguage } from "../../context/LanguageContext";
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

// Appointments Modern Components Suite
import BookingHeader from "../../components/appointments/BookingHeader";
import AppointmentSummary from "../../components/appointments/AppointmentSummary";
import UpcomingAppointments from "../../components/appointments/UpcomingAppointments";
import PastAppointments from "../../components/appointments/PastAppointments";
import RescheduleModal from "../../components/appointments/RescheduleModal";
import CancelAppointmentModal from "../../components/appointments/CancelAppointmentModal";
import DirectionsModal from "../../components/appointments/DirectionsModal";
import AppointmentDetailsModal from "../../components/appointments/AppointmentDetailsModal";
import BookingSkeleton from "../../components/appointments/BookingSkeleton";
import "../../components/appointments/appointments.css";

// Modals & Panels
import UserProfileForm from "../../components/dashboard/UserProfileForm";
import PatientSettings from "../../components/dashboard/PatientSettings";
import FirstLoginLanguageModal from "../../components/common/FirstLoginLanguageModal";
import BookAppointmentModal from "../../components/dashboard/BookAppointmentModal";
import RateDoctorModal from "../../components/dashboard/RateDoctorModal";
import ViewDoctorModal from "../../components/dashboard/ViewDoctorModal";
import ViewHospitalModal from "../../components/dashboard/ViewHospitalModal";
import EmergencyDispatchModal from "../../components/emergency/EmergencyDispatchModal";
import AIChatButton from "../../components/ai/AIChatButton";
import AIChatWindow from "../../components/ai/AIChatWindow";
import "./user.css";

function UserDashboard({ initialSection }) {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  // Navigation & View State
  const resolveInitialSection = useCallback(() => {
    if (initialSection) return initialSection;
    if (location.pathname.includes('/settings')) return "settings";
    if (location.pathname.includes('/profile')) return "profile";
    if (location.pathname.includes('/appointments')) return "appointments";
    if (location.pathname.includes('/doctors')) return "doctors";
    if (location.pathname.includes('/hospitals')) return "hospitals";

    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'settings') return "settings";
    if (tab === 'profile') return "profile";
    if (tab === 'appointments') return "appointments";
    if (tab === 'doctors') return "doctors";
    if (tab === 'hospitals') return "hospitals";

    return "home";
  }, [initialSection, location.pathname, location.search]);

  const [activeSection, setActiveSection] = useState(resolveInitialSection);

  // Switch section and optionally sync route
  const handleSectionChange = useCallback((sectionName) => {
    setActiveSection(sectionName);
    setMobileMenuOpen(false);
    if (sectionName === "settings") {
      navigate('/dashboard?tab=settings', { replace: true });
    } else if (sectionName === "profile") {
      navigate('/profile', { replace: true });
    } else if (sectionName === "home") {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  // Synchronize section ONLY when route explicitly changes to profile or initialSection prop changes
  useEffect(() => {
    if (location.pathname.includes('/profile')) {
      setActiveSection("profile");
    } else if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [location.pathname, initialSection]);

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
  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [directionsAppt, setDirectionsAppt] = useState(null);
  const [bookingTab, setBookingTab] = useState("upcoming"); // upcoming | history
  const [showEmergency, setShowEmergency] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // First-Login / Onboarding Language Modal State
  const [showFirstLoginLangModal, setShowFirstLoginLangModal] = useState(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const uid = storedUser?._id || storedUser?.id || '';
      if (!uid) return false;
      const key = `medifind_lang_configured_${uid}`;
      const justRegistered = sessionStorage.getItem('medifind_first_login_prompt') === 'true';
      const notConfigured = localStorage.getItem(key) !== 'true';
      return justRegistered || notConfigured;
    } catch {
      return false;
    }
  });

  const handleCloseFirstLoginLangModal = (chosenLang) => {
    try {
      const uid = user?._id || user?.id || '';
      if (uid) {
        localStorage.setItem(`medifind_lang_configured_${uid}`, 'true');
      }
      sessionStorage.removeItem('medifind_first_login_prompt');
      setShowFirstLoginLangModal(false);
      toast.success(
        chosenLang === 'bn'
          ? 'ভাষা সফলভাবে বাংলায় নির্ধারিত হয়েছে!'
          : 'Language preference saved successfully!',
        'Preference Saved'
      );
    } catch {
      setShowFirstLoginLangModal(false);
    }
  };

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

  // Track active emergency dispatch across views
  const [hasActiveEmergency, setHasActiveEmergency] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem('medifind_active_emergency'));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const checkActiveEmergency = () => {
      try {
        setHasActiveEmergency(Boolean(sessionStorage.getItem('medifind_active_emergency')));
      } catch {}
    };
    const interval = setInterval(checkActiveEmergency, 2500);
    return () => clearInterval(interval);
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

  const handleCancelAppointment = async (appointmentId, reason) => {
    try {
      const res = await cancelAppointment(appointmentId, reason);
      if (res.success) {
        toast.success("Appointment cancelled successfully.");
        await fetchAppointments();
      } else {
        toast.error(res.message || "Could not cancel appointment.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel appointment.");
      throw err;
    }
  };

  const handleRescheduleAppointment = async (appointmentId, newDate, newTimeSlot) => {
    try {
      const res = await rescheduleAppointment(appointmentId, { date: newDate, timeSlot: newTimeSlot });
      if (res.success) {
        toast.success("Appointment rescheduled! Awaiting doctor confirmation.");
        await fetchAppointments();
      } else {
        toast.error(res.message || "Could not reschedule appointment.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reschedule appointment.");
      throw err;
    }
  };

  // Location Geolocation Handler with Live GPS & Geocoding
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setUserLocation(`Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`);

        // Cache GPS in session for all map components
        try {
          sessionStorage.setItem(
            'medifind_user_gps',
            JSON.stringify({
              lat,
              lng: lon,
              accuracy: Math.round(position.coords.accuracy || 0),
              timestamp: position.timestamp,
            })
          );
        } catch {
          // Ignore storage error
        }

        // Resilient Geocoding (Google Maps / OpenStreetMap)
        try {
          const geoRes = await reverseGeocodeCoordinates(lat, lon);
          const city = geoRes?.city || 'Your City';
          setLocationName(city);
          setSearchLocation(city);
        } catch {
          setLocationName('Nearby');
        }
        setIsDetectingLocation(false);
      },
      (err) => {
        setIsDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const getCurrentUserCoords = () => {
    try {
      const cached = sessionStorage.getItem('medifind_user_gps');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.lat && parsed.lng) return { lat: parsed.lat, lng: parsed.lng };
      }
    } catch {}
    if (user?.location?.coordinates?.length >= 2) {
      return { lat: user.location.coordinates[1], lng: user.location.coordinates[0] };
    }
    return null;
  };

  useEffect(() => {
    fetchDoctors();
    fetchHospitals();
    fetchAppointments();
    handleGetLocation(); // Automatically detect user's current GPS location on mount!

    // Auto-poll appointments every 10 seconds for real-time doctor approvals
    const interval = setInterval(() => {
      fetchAppointments();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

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
        const updated = { ...user, ...res.user, isProfileComplete: true };
        setUser(updated);
        localStorage.setItem('medifind_user', JSON.stringify(updated));
        toast.success("Profile saved successfully!");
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
            {t('nav.home')}
          </button>
          <button
            className={`user-nav-link ${activeSection === 'doctors' ? 'active' : ''}`}
            onClick={() => setActiveSection('doctors')}
          >
            <Stethoscope size={16} /> {t('nav.doctors')}
          </button>
          <button
            className={`user-nav-link ${activeSection === 'hospitals' ? 'active' : ''}`}
            onClick={() => setActiveSection('hospitals')}
          >
            <Building2 size={16} /> {t('nav.hospitals')}
          </button>
          <button
            className={`user-nav-link ${activeSection === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveSection('appointments')}
          >
            <Calendar size={16} /> {t('nav.appointments')}
          </button>
          <button
            className={`user-nav-link ${activeSection === 'profile' ? 'active' : ''}`}
            onClick={() => handleSectionChange('profile')}
          >
            <UserIcon size={16} /> {t('nav.profile')}
          </button>
          <button
            className={`user-nav-link ${activeSection === 'settings' ? 'active' : ''}`}
            onClick={() => handleSectionChange('settings')}
          >
            <Settings size={16} /> {t('nav.settings', 'Settings')}
          </button>
          <button
            className="user-nav-link emergency-link"
            onClick={() => setShowEmergency(true)}
          >
            <AlertTriangle size={16} /> {t('nav.emergency')}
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

          {/* Language Switcher - Repositioned next to User Avatar */}
          <LanguageSwitcher />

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
                      <a href="#" onClick={(e) => { e.preventDefault(); handleSectionChange("profile"); setProfileOpen(false); }}>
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
                    onClick={() => { handleSectionChange("profile"); setProfileOpen(false); }}
                  >
                    <UserIcon size={16} /> {t('nav.profile')}
                  </button>
                  <button
                    className="userProfileLink"
                    onClick={() => { handleSectionChange("settings"); setProfileOpen(false); }}
                  >
                    <Settings size={16} /> {t('nav.settings', 'Settings')}
                  </button>

                  {/* Language Selector row inside dropdown */}
                  <div
                    style={{
                      padding: '8px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'rgba(2, 132, 199, 0.04)',
                      borderRadius: '10px',
                      margin: '6px 8px',
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Globe size={13} color="#0284c7" /> {t('nav.language', 'Language')}
                    </span>
                    <LanguageSwitcher />
                  </div>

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
          <>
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
                {t('nav.home')}
              </button>
              <button
                className={`user-nav-link ${activeSection === 'doctors' ? 'active' : ''}`}
                onClick={() => { setActiveSection('doctors'); setMobileMenuOpen(false); }}
              >
                <Stethoscope size={16} /> {t('nav.doctors')}
              </button>
              <button
                className={`user-nav-link ${activeSection === 'hospitals' ? 'active' : ''}`}
                onClick={() => { setActiveSection('hospitals'); setMobileMenuOpen(false); }}
              >
                <Building2 size={16} /> {t('nav.hospitals')}
              </button>
              <button
                className={`user-nav-link ${activeSection === 'appointments' ? 'active' : ''}`}
                onClick={() => { setActiveSection('appointments'); setMobileMenuOpen(false); }}
              >
                <Calendar size={16} /> {t('nav.appointments')}
              </button>
              <button
                className={`user-nav-link ${activeSection === 'profile' ? 'active' : ''}`}
                onClick={() => handleSectionChange('profile')}
              >
                <UserIcon size={16} /> {t('nav.profile')}
              </button>
              <button
                className={`user-nav-link ${activeSection === 'settings' ? 'active' : ''}`}
                onClick={() => { handleSectionChange('settings'); setMobileMenuOpen(false); }}
              >
                <Settings size={16} /> {t('nav.settings', 'Settings')}
              </button>
              <button
                className="user-nav-link emergency-link"
                onClick={() => { setShowEmergency(true); setMobileMenuOpen(false); }}
              >
                <AlertTriangle size={16} /> {t('nav.emergency')}
              </button>

              {/* Mobile Language Switcher Row */}
              <div style={{ padding: '10px 14px 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>
                  {t('nav.language')}:
                </span>
                <LanguageSwitcher />
              </div>
            </motion.div>
            <div
              className="mobile-nav-backdrop"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
          </>
        )}
      </AnimatePresence>

      {/* Active Ambulance Alert Banner */}
      {hasActiveEmergency && (
        <div
          onClick={() => setShowEmergency(true)}
          style={{
            background: 'linear-gradient(90deg, #b91c1c, #dc2626)',
            color: '#ffffff',
            padding: '10px 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(220, 38, 38, 0.35)',
            position: 'sticky',
            top: '72px',
            zIndex: 85,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '20px' }}>🚨</span>
            <div>
              <strong style={{ fontSize: '0.92rem', letterSpacing: '0.2px' }}>
                ACTIVE EMERGENCY AMBULANCE DISPATCHED
              </strong>
              <span style={{ fontSize: '0.8rem', marginLeft: '12px', opacity: 0.95 }}>
                En route to your live coordinates · Click to open live tracker & map
              </span>
            </div>
          </div>
          <button
            style={{
              background: '#ffffff',
              color: '#dc2626',
              border: 'none',
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            Track Ambulance ➔
          </button>
        </div>
      )}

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

          {/* Interactive Map Preview with Live GPS & Profile Location */}
          <MapPreview
            hospitals={hospitals}
            doctors={doctors}
            userLocation={userLocation}
            userProfileLocation={user?.location}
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
        <PageTransition className="user-section user-hosp-tab-container" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          {/* Header */}
          <div className="user-hosp-header">
            <div className="user-hosp-header-left">
              <div className="user-hosp-badge">
                <span className="badge-live-pulse" />
                <span>ACCREDITED HEALTHCARE NETWORK</span>
              </div>
              <h2 className="user-hosp-title">Verified Hospitals & Facilities</h2>
              <p className="user-hosp-desc">
                Discover accredited medical centers, monitor live bed availability, and connect with 24/7 emergency trauma units.
              </p>
            </div>
            <div className="user-hosp-header-right">
              <a href="/hospitals" className="user-hosp-dir-link">
                <span>Open Full Hospital Directory</span>
                <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>→</span>
              </a>
            </div>
          </div>

          {/* 4 Modern Metric KPI Cards */}
          <div className="user-hosp-kpi-grid">
            <div className="user-hosp-kpi-card">
              <div className="user-hosp-kpi-icon blue">
                <Building2 size={22} />
              </div>
              <div className="user-hosp-kpi-info">
                <div className="user-hosp-kpi-val">{hospitals.length}</div>
                <div className="user-hosp-kpi-lbl">Verified Hospitals</div>
                <div className="user-hosp-kpi-sub">Accredited Network</div>
              </div>
            </div>

            <div className="user-hosp-kpi-card">
              <div className="user-hosp-kpi-icon green">
                <BedDouble size={22} />
              </div>
              <div className="user-hosp-kpi-info">
                <div className="user-hosp-kpi-val">
                  {hospitals.reduce((sum, h) => sum + (h.availableBeds || h.numberOfBeds || 0), 0)}
                </div>
                <div className="user-hosp-kpi-lbl">Total Beds Ready</div>
                <div className="user-hosp-kpi-sub">Live Bed Tracking</div>
              </div>
            </div>

            <div className="user-hosp-kpi-card">
              <div className="user-hosp-kpi-icon red">
                <Activity size={22} />
              </div>
              <div className="user-hosp-kpi-info">
                <div className="user-hosp-kpi-val">
                  {hospitals.filter((h) => h.emergencyService || h.emergencyAvailable).length}
                </div>
                <div className="user-hosp-kpi-lbl">24/7 Emergency Units</div>
                <div className="user-hosp-kpi-sub">Trauma Care Ready</div>
              </div>
            </div>

            <div className="user-hosp-kpi-card">
              <div className="user-hosp-kpi-icon amber">
                <Stethoscope size={22} />
              </div>
              <div className="user-hosp-kpi-info">
                <div className="user-hosp-kpi-val">
                  {hospitals.reduce((sum, h) => sum + (h.numberOfDoctors || 0), 0) || '45+'}
                </div>
                <div className="user-hosp-kpi-lbl">Associated Specialists</div>
                <div className="user-hosp-kpi-sub">On-Duty Doctors</div>
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="user-hosp-filter-toolbar">
            <div className="user-hosp-search-input-wrap">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search hospital name, specialty, or city..."
                value={hospSearch}
                onChange={(e) => setHospSearch(e.target.value)}
              />
              {hospSearch && (
                <button
                  type="button"
                  className="user-hosp-clear-btn"
                  onClick={() => setHospSearch('')}
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="user-hosp-select-wrap">
              <MapPin size={16} color="#0284c7" />
              <select value={hospCityFilter} onChange={(e) => setHospCityFilter(e.target.value)}>
                <option value="All">All Cities</option>
                {[...new Set(hospitals.map((h) => h.address?.city || h.city).filter(Boolean))].map((city) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            <div className="user-hosp-select-wrap">
              <Building2 size={16} color="#0284c7" />
              <select value={hospTypeFilter} onChange={(e) => setHospTypeFilter(e.target.value)}>
                <option value="All">All Facility Types</option>
                <option value="General Hospital">General Hospital</option>
                <option value="Multispecialty Hospital">Multispecialty Hospital</option>
                <option value="Super Speciality">Super Speciality</option>
                <option value="Clinic & Diagnostic">Clinic & Diagnostic</option>
              </select>
            </div>

            <button
              type="button"
              className={`user-hosp-emergency-btn ${hospEmergencyOnly ? 'active' : ''}`}
              onClick={() => setHospEmergencyOnly(!hospEmergencyOnly)}
            >
              <Activity size={15} />
              <span>🚨 24/7 Emergency Only</span>
            </button>

            {(hospSearch || hospCityFilter !== 'All' || hospTypeFilter !== 'All' || hospEmergencyOnly) && (
              <button
                type="button"
                className="user-hosp-reset-filter-btn"
                onClick={() => {
                  setHospSearch('');
                  setHospCityFilter('All');
                  setHospTypeFilter('All');
                  setHospEmergencyOnly(false);
                }}
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Results Info Bar */}
          <div className="user-hosp-results-info">
            <span>
              Showing{' '}
              <strong>
                {
                  hospitals.filter((h) => {
                    const s = hospSearch.toLowerCase().trim();
                    const matchesSearch =
                      !s ||
                      (h.hospitalName || h.name || '').toLowerCase().includes(s) ||
                      (h.address?.city || h.city || '').toLowerCase().includes(s) ||
                      (h.specialties || []).some((sp) => (typeof sp === 'string' ? sp : sp?.name || '').toLowerCase().includes(s)) ||
                      (h.specialtyDepartments || []).some((dept) => (typeof dept === 'string' ? dept : '').toLowerCase().includes(s)) ||
                      (h.services || []).some((srv) => (typeof srv === 'string' ? srv : srv?.name || '').toLowerCase().includes(s));
                    const matchesCity =
                      hospCityFilter === 'All' ||
                      (h.address?.city || h.city || '').toLowerCase() === hospCityFilter.toLowerCase();
                    const matchesType =
                      hospTypeFilter === 'All' ||
                      (h.hospitalType || '').toLowerCase().includes(hospTypeFilter.toLowerCase());
                    const matchesEmergency = !hospEmergencyOnly || (h.emergencyService || h.emergencyAvailable);
                    return matchesSearch && matchesCity && matchesType && matchesEmergency;
                  }).length
                }
              </strong>{' '}
              accredited healthcare facilities
            </span>
          </div>

          {/* Hospital Cards Grid */}
          <div className="user-hosp-cards-grid">
            {hospitals
              .filter((h) => {
                const s = hospSearch.toLowerCase().trim();
                const matchesSearch =
                  !s ||
                  (h.hospitalName || h.name || '').toLowerCase().includes(s) ||
                  (h.address?.city || h.city || '').toLowerCase().includes(s) ||
                  (h.specialties || []).some((sp) => (typeof sp === 'string' ? sp : sp?.name || '').toLowerCase().includes(s)) ||
                  (h.specialtyDepartments || []).some((dept) => (typeof dept === 'string' ? dept : '').toLowerCase().includes(s)) ||
                  (h.services || []).some((srv) => (typeof srv === 'string' ? srv : srv?.name || '').toLowerCase().includes(s));
                const matchesCity =
                  hospCityFilter === 'All' ||
                  (h.address?.city || h.city || '').toLowerCase() === hospCityFilter.toLowerCase();
                const matchesType =
                  hospTypeFilter === 'All' ||
                  (h.hospitalType || '').toLowerCase().includes(hospTypeFilter.toLowerCase());
                const matchesEmergency = !hospEmergencyOnly || (h.emergencyService || h.emergencyAvailable);
                return matchesSearch && matchesCity && matchesType && matchesEmergency;
              })
              .map((hosp) => (
                <HospitalCard
                  key={hosp._id || hosp.id}
                  hospital={hosp}
                  onViewDetails={(h) => setViewingHospital(h)}
                />
              ))}

            {hospitals.filter((h) => {
              const s = hospSearch.toLowerCase().trim();
              const matchesSearch =
                !s ||
                (h.hospitalName || h.name || '').toLowerCase().includes(s) ||
                (h.address?.city || h.city || '').toLowerCase().includes(s) ||
                (h.specialties || []).some((sp) => (typeof sp === 'string' ? sp : sp?.name || '').toLowerCase().includes(s)) ||
                (h.specialtyDepartments || []).some((dept) => (typeof dept === 'string' ? dept : '').toLowerCase().includes(s)) ||
                (h.services || []).some((srv) => (typeof srv === 'string' ? srv : srv?.name || '').toLowerCase().includes(s));
              const matchesCity =
                hospCityFilter === 'All' ||
                (h.address?.city || h.city || '').toLowerCase() === hospCityFilter.toLowerCase();
              const matchesType =
                hospTypeFilter === 'All' ||
                (h.hospitalType || '').toLowerCase().includes(hospTypeFilter.toLowerCase());
              const matchesEmergency = !hospEmergencyOnly || (h.emergencyService || h.emergencyAvailable);
              return matchesSearch && matchesCity && matchesType && matchesEmergency;
            }).length === 0 && (
              <div className="user-hosp-empty-state">
                <Building2 size={44} className="empty-icon" />
                <h3>No hospitals match your active filters</h3>
                <p>Try clearing your search query or selecting a different city or classification.</p>
                <button
                  type="button"
                  className="user-btn-secondary-sm"
                  style={{ margin: '12px auto 0' }}
                  onClick={() => {
                    setHospSearch('');
                    setHospCityFilter('All');
                    setHospTypeFilter('All');
                    setHospEmergencyOnly(false);
                  }}
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>
        </PageTransition>
      )}

      {/* ── 4. APPOINTMENTS TAB ── */}
      {activeSection === "appointments" && (
        <PageTransition className="user-section" style={{ paddingTop: '1.5rem', minHeight: '65vh' }}>
          <div className="appointments-container">
            <BookingHeader
              activeTab="upcoming"
              onTabChange={(tab) => {
                setBookingTab(tab);
                if (tab === "history") setActiveSection("history");
              }}
              onRefresh={fetchAppointments}
              upcomingCount={
                appointments.filter(
                  (a) =>
                    (a.status === 'pending' || a.status === 'confirmed' || a.status === 'scheduled') &&
                    new Date(a.date) >= new Date().setHours(0, 0, 0, 0)
                ).length
              }
              historyCount={
                appointments.filter(
                  (a) =>
                    a.status === 'cancelled' ||
                    a.status === 'completed' ||
                    new Date(a.date) < new Date().setHours(0, 0, 0, 0)
                ).length
              }
            />

            {/* KPI Summary Cards */}
            <AppointmentSummary appointments={appointments} />

            {/* Upcoming Appointments View */}
            <UpcomingAppointments
              appointments={appointments}
              onViewDetails={(appt) => setSelectedSlipAppt(appt)}
              onReschedule={(appt) => setReschedulingAppt(appt)}
              onCancel={(appt) => setCancellingAppt(appt)}
              onDirections={(appt) => setDirectionsAppt(appt)}
              onNavigateDoctors={() => setActiveSection("doctors")}
            />
          </div>
        </PageTransition>
      )}

      {/* ── 5. APPOINTMENT HISTORY TAB ── */}
      {activeSection === "history" && (
        <PageTransition className="user-section" style={{ paddingTop: '1.5rem', minHeight: '65vh' }}>
          <div className="appointments-container">
            <BookingHeader
              activeTab="history"
              onTabChange={(tab) => {
                setBookingTab(tab);
                if (tab === "upcoming") setActiveSection("appointments");
              }}
              onRefresh={fetchAppointments}
              upcomingCount={
                appointments.filter(
                  (a) =>
                    (a.status === 'pending' || a.status === 'confirmed' || a.status === 'scheduled') &&
                    new Date(a.date) >= new Date().setHours(0, 0, 0, 0)
                ).length
              }
              historyCount={
                appointments.filter(
                  (a) =>
                    a.status === 'cancelled' ||
                    a.status === 'completed' ||
                    new Date(a.date) < new Date().setHours(0, 0, 0, 0)
                ).length
              }
            />

            {/* KPI Summary Cards */}
            <AppointmentSummary appointments={appointments} />

            {/* Past Consultations View */}
            <PastAppointments
              appointments={appointments}
              onViewSlip={(appt) => setSelectedSlipAppt(appt)}
              onBookAgain={(doc) => setBookingDoctor(doc)}
              onRateDoctor={(doc) => setRatingDoctor(doc)}
              onNavigateDoctors={() => setActiveSection("doctors")}
            />
          </div>
        </PageTransition>
      )}

      {/* ── 6. MY PROFILE TAB ── */}
      {activeSection === "profile" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <UserProfileForm onSuccess={handleProfileSave} existingProfile={user || {}} />
        </PageTransition>
      )}

      {/* ── 7. SETTINGS & LANGUAGE SECTION ── */}
      {activeSection === "settings" && (
        <PageTransition className="user-section" style={{ paddingTop: '2rem', minHeight: '65vh' }}>
          <PatientSettings
            user={user}
            onNavigateProfile={() => handleSectionChange('profile')}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
          />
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

      {/* 24/7 Emergency SOS & Live Ambulance Dispatch Command Center */}
      <AnimatePresence>
        {showEmergency && (
          <EmergencyDispatchModal
            isOpen={showEmergency}
            onClose={() => setShowEmergency(false)}
            user={user}
            userCoords={getCurrentUserCoords()}
            hospitals={hospitals}
          />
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

      {/* ── APPOINTMENT ACTION MODALS ── */}
      {/* Reschedule Modal */}
      {reschedulingAppt && (
        <RescheduleModal
          appointment={reschedulingAppt}
          onClose={() => setReschedulingAppt(null)}
          onConfirm={handleRescheduleAppointment}
        />
      )}

      {/* Cancel Appointment Modal */}
      {cancellingAppt && (
        <CancelAppointmentModal
          appointment={cancellingAppt}
          onClose={() => setCancellingAppt(null)}
          onConfirm={handleCancelAppointment}
        />
      )}

      {/* Directions Modal */}
      {directionsAppt && (
        <DirectionsModal
          appointment={directionsAppt}
          onClose={() => setDirectionsAppt(null)}
        />
      )}

      {/* Official Doctor-Approved Slip Voucher Print Modal */}
      {selectedSlipAppt && (
        <AppointmentDetailsModal
          appointment={selectedSlipAppt}
          user={user}
          onClose={() => setSelectedSlipAppt(null)}
        />
      )}

      {/* First-Time Login Language Selection Onboarding Modal */}
      <FirstLoginLanguageModal
        isOpen={showFirstLoginLangModal}
        onClose={handleCloseFirstLoginLangModal}
        userName={user?.name}
      />
    </div>
  );
}

export default UserDashboard;
