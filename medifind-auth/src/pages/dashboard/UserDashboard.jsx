import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  getAllDoctors, updateUserProfile,
  bookAppointment, getUserAppointments, rateDoctor,
  toggleSavedDoctor, markNotificationsRead
} from "../../services/authService";
import * as hospitalService from "../../services/hospitalService";
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Heart, MapPin, Search, Calendar, Phone, ChevronDown, LogOut, User as UserIcon, Settings, Clock, AlertTriangle, Building2, BedDouble, Activity, Stethoscope } from 'lucide-react';
import UserProfileForm from "../../components/dashboard/UserProfileForm";
import BookAppointmentModal from "../../components/dashboard/BookAppointmentModal";
import RateDoctorModal from "../../components/dashboard/RateDoctorModal";
import ViewDoctorModal from "../../components/dashboard/ViewDoctorModal";
import ViewHospitalModal from "../../components/dashboard/ViewHospitalModal";
import HospitalCard from "../../components/hospital/HospitalCard";
import AIChatButton from "../../components/ai/AIChatButton";
import AIChatWindow from "../../components/ai/AIChatWindow";
import { SPECIALIZATIONS } from "../../utils/constants";
import "./user.css";

function UserDashboard() {
    const { user, setUser, logout } = useAuth();
    const { toast } = useToast();
    const [profileOpen, setProfileOpen] = useState(false);
    const [darkMode, setDarkMode]       = useState(false);
    const [location, setLocation]       = useState("");
    const [activeSection, setActiveSection] = useState("home"); // home | profile | appointments | hospitals | doctors
    const [doctors, setDoctors]         = useState([]);
    const [hospitals, setHospitals]     = useState([]);
    const [appointments, setAppointments] = useState([]);

    const [bookingDoctor, setBookingDoctor] = useState(null); // doctor to book with
    const [ratingDoctor, setRatingDoctor] = useState(null);
    const [viewingDoctor, setViewingDoctor] = useState(null); // doctor profile to view
    const [viewingHospital, setViewingHospital] = useState(null); // hospital profile to view
    
    // State for Search & Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [searchLocation, setSearchLocation] = useState("");
    const [searchSpecialization, setSearchSpecialization] = useState("");
    const [hospSearch, setHospSearch] = useState("");
    const [hospCityFilter, setHospCityFilter] = useState("All");
    const [hospTypeFilter, setHospTypeFilter] = useState("All");
    const [hospEmergencyOnly, setHospEmergencyOnly] = useState(false);

    // State for Modals & Dropdowns
    const [showEmergency, setShowEmergency] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showLocationDropdown, setShowLocationDropdown] = useState(false);

    // AI Chatbot State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Dynamic Greeting based on time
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

    // Close dropdowns on click outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
            if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
            if (locRef.current && !locRef.current.contains(e.target)) setShowLocationDropdown(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleToggleSavedDoctor = async (doctorId) => {
        try {
            const res = await toggleSavedDoctor(doctorId);
            if (res.success) {
                const updatedUser = { ...user, savedDoctors: res.savedDoctors };
                setUser(updatedUser);
                localStorage.setItem('medifind_user', JSON.stringify(updatedUser));
                toast.success(res.savedDoctors.includes(doctorId) ? "Doctor saved!" : "Doctor removed from saved.");
            }
        } catch (err) {
            toast.error("Failed to save doctor");
        }
    };

    const handleMarkNotificationsRead = async () => {
        try {
            const res = await markNotificationsRead();
            if (res.success) {
                const updatedUser = { ...user, notifications: res.notifications };
                setUser(updatedUser);
                localStorage.setItem('medifind_user', JSON.stringify(updatedUser));
            }
        } catch (err) {
            console.error("Failed to mark notifications read", err);
        }
    };

    const fetchDoctors = async () => {
        try {
            const res = await getAllDoctors();
            if (res.success) setDoctors(res.doctors);
        } catch (err) { console.error("Failed to fetch doctors:", err); }
    };

    const fetchHospitals = async () => {
        try {
            const res = await hospitalService.getPublicHospitals({ limit: 50 });
            if (res.success) setHospitals(res.hospitals || []);
        } catch (err) { console.error("Failed to fetch hospitals:", err); }
    };

    const [selectedSlipAppt, setSelectedSlipAppt] = useState(null);

    const fetchAppointments = async () => {
        try {
            const res = await getUserAppointments();
            if (res.success) setAppointments(res.appointments || []);
        } catch (err) { console.error("Failed to fetch appointments:", err); }
    };

    useEffect(() => {
        fetchDoctors();
        fetchHospitals();
        fetchAppointments();

        // Polling every 8 seconds so user automatically sees when doctor confirms
        const interval = setInterval(() => {
            fetchAppointments();
        }, 8000);
        return () => clearInterval(interval);
    }, []);


    const handleRatingSubmit = async (doctorId, rating, review) => {
        try {
            const res = await rateDoctor(doctorId, rating, review);
            if (res.success) {
                toast.success('Review submitted successfully!');
                setRatingDoctor(null);
                fetchDoctors(); // Refresh doctors to show new average
            }
        } catch (err) {
            toast.error(err.message || 'Failed to submit review');
        }
    };

    const handleProfileSave = async (formData) => {
        try {
            const res = await updateUserProfile(formData);
            if (res.success) {
                const updated = { ...user, ...res.user };
                setUser(updated);
                localStorage.setItem('medifind_user', JSON.stringify(updated));
                toast.success('Profile saved!', 'Success');
                setActiveSection("home");
            } else {
                toast.error(res.message || 'Failed to save.', 'Error');
            }
        } catch (err) {
            toast.error(err.message || 'Something went wrong.', 'Error');
        }
    };

    const handleBookAppointment = async (payload) => {
        try {
            const res = await bookAppointment(payload);
            if (res.success) {
                toast.success('Appointment booked successfully!', 'Booked');
                setBookingDoctor(null);
                fetchAppointments();
                setActiveSection("appointments");
            } else {
                toast.error(res.message || 'Booking failed.', 'Error');
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Booking failed.', 'Error');
        }
    };



    const getLocation = () => {
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                setLocation(`Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`);
            },
            () => {
                alert("Unable to get your location. Please allow location access.");
            }
        );
    };

    return (
        <div className={darkMode ? "userApp darkUserApp" : "userApp"}>
            {/* Navbar */}
            <motion.nav 
                className="userNav"
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
            >
                <div className="userLogo">
                    Medi<span>Find</span>
                </div>

                <div className="userMenu">
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('home'); }}>Home</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('doctors'); }}>Doctors</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('hospitals'); }}>Hospitals</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('appointments'); }}>Appointment</a>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection('home'); }}>Emergency</a>
                </div>

                <div className="userTools">
                    {/* Location Dropdown */}
                    <div className="loc-dropdown-wrapper" ref={locRef}>
                        <button className="locBtn" onClick={() => setShowLocationDropdown(!showLocationDropdown)}>
                            <MapPin size={16} /> 
                            {location ? <span className="loc-text">{location.split(',')[0]}</span> : <span className="loc-text">Location</span>}
                            <ChevronDown size={14} />
                        </button>
                        <AnimatePresence>
                            {showLocationDropdown && (
                                <motion.div 
                                    className="loc-dropdown-menu"
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <div className="loc-dropdown-header">Current Location</div>
                                    <button className="loc-dropdown-item" onClick={() => { getLocation(); setShowLocationDropdown(false); }}>
                                        <MapPin size={14} /> Use My Current Location
                                    </button>
                                    <button className="loc-dropdown-item" onClick={() => setShowLocationDropdown(false)}>
                                        <Search size={14} /> Search Location
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <button
                        className="modeBtn"
                        onClick={() => setDarkMode(prev => !prev)}
                    >
                        {darkMode ? "☀️" : "🌙"}
                    </button>

                    {/* Notifications Bell */}
                    <div className="notif-wrapper" ref={notifRef}>
                        <button 
                            className="modeBtn notif-btn" 
                            onClick={() => setShowNotifications(!showNotifications)}
                        >
                            <Bell size={20} />
                            {user?.notifications?.filter(n => !n.isRead).length > 0 && (
                                <span className="notif-badge">
                                    {user.notifications.filter(n => !n.isRead).length}
                                </span>
                            )}
                        </button>
                        <AnimatePresence>
                            {showNotifications && (
                                <motion.div 
                                    className="notif-dropdown-menu"
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <div className="notif-header">
                                        <h4>Notifications</h4>
                                        <button onClick={handleMarkNotificationsRead} className="mark-read-btn">Mark all as read</button>
                                    </div>
                                    <div className="notif-list">
                                        {user?.notifications?.length > 0 ? (
                                            user.notifications.slice(0, 5).map((n, i) => (
                                                <div key={i} className={`notif-item ${!n.isRead ? 'unread' : ''}`}>
                                                    <div className="notif-icon">
                                                        {n.type === 'appointment' ? <Calendar size={14} /> : n.type === 'doctor' ? <UserIcon size={14} /> : <Bell size={14} />}
                                                    </div>
                                                    <div className="notif-content">
                                                        <p>{n.message}</p>
                                                        <small>{new Date(n.createdAt).toLocaleDateString()}</small>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="notif-empty">No new notifications</div>
                                        )}
                                    </div>
                                    <button className="notif-view-all">View all notifications</button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* User Profile */}
                <div className="userProfileWrap" ref={profileRef}>
                    <button
                        className="userProfileBtn"
                        onClick={() => setProfileOpen(!profileOpen)}
                    >
                        <img
                            src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=19b5a5&color=fff`}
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
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                transition={{ duration: 0.2 }}
                            >
                                <div className="profileTop">
                                    <img
                                        src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=19b5a5&color=fff`}
                                        alt="Profile"
                                    />
                                    <div>
                                        <h4>{user?.name || "User"}</h4>
                                        <a href="#" onClick={(e) => { e.preventDefault(); setActiveSection("profile"); setProfileOpen(false); }}>View Profile</a>
                                    </div>
                                </div>

                                <div className="userLine"></div>

                                <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("home"); setProfileOpen(false); }}>
                                    <span className="profile-icon"><UserIcon size={16} /></span> Dashboard
                                </a>
                                <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("appointments"); setProfileOpen(false); }}>
                                    <span className="profile-icon"><Calendar size={16} /></span> My Appointments
                                </a>
                                <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("doctors"); setProfileOpen(false); }}>
                                    <span className="profile-icon"><Heart size={16} /></span> Saved Doctors
                                </a>
                                <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("profile"); setProfileOpen(false); }}>
                                    <span className="profile-icon"><Settings size={16} /></span> Profile Settings
                                </a>

                                <div className="userLine"></div>

                                <button onClick={() => setShowLogoutConfirm(true)} className="userProfileLink logout-btn">
                                    <span className="profile-icon"><LogOut size={16} /></span> Logout
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.nav>

            {/* ── HOME PAGE CONTENT ── */}
            {activeSection === "home" && (
                <motion.div 
                    initial="hidden"
                    animate="visible"
                    variants={{
                        hidden: { opacity: 0 },
                        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
                    }}
                >
                    {/* Personalized Greeting Hero */}
                    <motion.section className="userHero" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="heroText">
                            <p className="smallTitle">{greeting}, {user?.name?.split(' ')[0] || "User"} 👋</p>
                            <h1>
                                Find the Right<br />
                                <span>Doctor & Hospital</span><br />
                                Near You
                            </h1>
                            <p className="heroPara">
                                Find trusted doctors, nearby hospitals and manage your healthcare from one place.
                            </p>
                        </div>
                        <div className="heroImg">
                            <div className="userCircle">🩺</div>
                            <div className="infoCard">
                                <b>Trusted Healthcare</b>
                                <p>Doctors & Hospitals</p>
                            </div>
                        </div>
                    </motion.section>

                    {/* New Modern Search */}
                    <motion.section className="userSearch" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="userSearchBox advanced-search">
                            <div className="userInputBox">
                                <Search size={18} color="#64748b" />
                                <input type="text" placeholder="Search doctors, hospitals..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                            </div>
                            <div className="divider"></div>
                            <div className="userInputBox">
                                <select value={searchSpecialization} onChange={(e) => setSearchSpecialization(e.target.value)}>
                                    <option value="">Specialization</option>
                                    {SPECIALIZATIONS.map(spec => (
                                        <option key={spec} value={spec}>{spec}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="divider"></div>
                            <div className="userInputBox">
                                <MapPin size={18} color="#64748b" />
                                <input type="text" placeholder="Location" value={searchLocation} onChange={(e) => setSearchLocation(e.target.value)} />
                            </div>
                            <button className="userSearchBtn" onClick={() => setActiveSection("doctors")}>Search</button>
                        </div>
                    </motion.section>

                    {/* Quick Actions */}
                    <motion.section className="quick-actions" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="userHeading">
                            <p>QUICK ACTIONS</p>
                            <h2>What do you need today?</h2>
                        </div>
                        <div className="action-grid">
                            <motion.div whileHover={{ y: -5 }} className="action-card" onClick={() => setActiveSection("doctors")}>
                                <div className="action-icon">👨‍⚕️</div>
                                <h3>Find Doctor</h3>
                                <p>Search trusted doctors by specialization.</p>
                            </motion.div>
                            <motion.div whileHover={{ y: -5 }} className="action-card" onClick={() => setActiveSection("hospitals")}>
                                <div className="action-icon">🏥</div>
                                <h3>Nearby Hospital</h3>
                                <p>Find hospitals near your location.</p>
                            </motion.div>
                            <motion.div whileHover={{ y: -5 }} className="action-card" onClick={() => setActiveSection("appointments")}>
                                <div className="action-icon">📅</div>
                                <h3>My Appointments</h3>
                                <p>View and manage your bookings.</p>
                            </motion.div>
                            <motion.div whileHover={{ y: -5 }} className="action-card emergency-card" onClick={() => setShowEmergency(true)}>
                                <div className="action-icon">🚨</div>
                                <h3>Emergency Help</h3>
                                <p>Get immediate medical assistance.</p>
                            </motion.div>
                        </div>
                    </motion.section>

                    {/* Upcoming Appointment */}
                    <motion.section className="upcoming-appointment-section" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="userHeading">
                            <p>YOUR UPCOMING APPOINTMENT</p>
                        </div>
                        {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length > 0 ? (
                            (() => {
                                const upcoming = appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))[0];
                                return (
                                    <div className="upcoming-card">
                                        <div className="upcoming-card-left">
                                            <img src={upcoming.doctor?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(upcoming.doctor?.name || 'Dr')}&background=0d9488&color=fff`} alt={upcoming.doctor?.name} />
                                            <div>
                                                <h4>Dr. {upcoming.doctor?.name}</h4>
                                                <p>{upcoming.doctor?.specialization}</p>
                                            </div>
                                        </div>
                                        <div className="upcoming-card-right">
                                            <div className="upcoming-meta">
                                                <span><Calendar size={16}/> {new Date(upcoming.date).toLocaleDateString()}</span>
                                                <span><Clock size={16}/> {upcoming.timeSlot}</span>
                                            </div>
                                            <button className="userMainBtn" onClick={() => setActiveSection("appointments")}>View Details</button>
                                        </div>
                                    </div>
                                );
                            })()
                        ) : (
                            <div className="upcoming-empty">
                                <p>You don't have any upcoming appointments.</p>
                                <button className="userSecondBtn" onClick={() => setActiveSection("doctors")}>Find a Doctor</button>
                            </div>
                        )}
                    </motion.section>

                    {/* Nearby Healthcare */}
                    <motion.section className="nearby-section" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="userHeading">
                            <p>NEAR YOU</p>
                            <h2>Healthcare Near Your Location</h2>
                        </div>
                        <div className="nearby-grid">
                            <div className="nearby-box" onClick={() => setActiveSection("doctors")}>
                                <div className="nearby-img doctors-img"></div>
                                <h3>Nearby Doctors</h3>
                                <p>Discover top specialists near you.</p>
                                <span className="explore-link">Explore →</span>
                            </div>
                            <div className="nearby-box" onClick={() => setActiveSection("hospitals")}>
                                <div className="nearby-img hospitals-img"></div>
                                <h3>Nearby Hospitals</h3>
                                <p>Find emergency and specialized hospitals.</p>
                                <span className="explore-link">Explore →</span>
                            </div>
                        </div>
                    </motion.section>

                    {/* Top Rated Doctors */}
                    <motion.section className="top-rated-section" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                        <div className="userHeading" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
                            <div>
                                <p>TOP RATED</p>
                                <h2>Highly Recommended Doctors</h2>
                            </div>
                            <button className="view-all-btn" onClick={() => setActiveSection("doctors")}>View All</button>
                        </div>
                        <div className="top-rated-grid">
                            {doctors.filter(d => (d.averageRating || d.rating || 0) >= 4.0).slice(0, 4).map((doc, idx) => {
                                const ratingVal = Number(doc.averageRating || doc.rating || 4.5);
                                return (
                                    <motion.div whileHover={{ y: -5 }} className="top-rated-card" key={doc._id || idx}>
                                        <div className="card-top">
                                            <img src={doc.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.name || 'Dr')}`} alt={doc.name} />
                                            <button className="save-btn" onClick={() => handleToggleSavedDoctor(doc._id)}>
                                                <Heart size={20} fill={user?.savedDoctors?.includes(doc._id) ? "#ef4444" : "none"} color={user?.savedDoctors?.includes(doc._id) ? "#ef4444" : "#94a3b8"} />
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                                            <h3 style={{ margin: 0 }}>Dr. {doc.name}</h3>
                                            <span style={{ fontSize: '10px', color: '#059669', background: '#ecfdf5', padding: '1px 6px', borderRadius: '10px', fontWeight: 700 }}>✓ Verified</span>
                                        </div>
                                        <p className="spec">{doc.specialization || 'General Physician'}</p>
                                        <div className="rating">
                                            <span className="star">★</span> {ratingVal.toFixed(1)} <span className="count">({doc.totalRatings || 0})</span>
                                        </div>
                                        <p className="hospital-name"><MapPin size={12} /> {doc.hospitalName || "MediFind Clinic"}</p>
                                        <button className="book-btn" onClick={() => setBookingDoctor(doc)}>Book Appointment</button>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.section>

                    {/* Featured & Verified Hospitals */}
                    <motion.section className="top-rated-section" variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} style={{ marginTop: '2.5rem' }}>
                        <div className="userHeading" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
                            <div>
                                <p>ACCREDITED CENTERS</p>
                                <h2>Verified Hospitals & Facilities</h2>
                            </div>
                            <button className="view-all-btn" onClick={() => setActiveSection("hospitals")}>View All</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                            {hospitals.slice(0, 4).map((hosp) => (
                                <HospitalCard
                                    key={hosp._id}
                                    hospital={hosp}
                                    onViewDetails={(h) => setViewingHospital(h)}
                                />
                            ))}
                            {hospitals.length === 0 && (
                                <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '2rem', color: '#94a3b8' }}>
                                    <Building2 size={36} style={{ margin: '0 auto 8px', display: 'block' }} />
                                    <p>Verified hospitals will appear here once approved by administration.</p>
                                </div>
                            )}
                        </div>
                    </motion.section>

                </motion.div>
            )}

            {/* AI Chatbot */}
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

            {/* ── MY PROFILE PAGE ── */}
            {activeSection === "profile" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <UserProfileForm onSuccess={handleProfileSave} existingProfile={user || {}} />
                </div>
            )}

            {/* ── DOCTORS PAGE ── */}
            {activeSection === "doctors" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    {/* Doctors */}
                    <section className="userDoctors">
                        <div className="userHeading">
                            <p>SPECIALISTS</p>
                            <h2>Explore Doctors</h2>
                        </div>
                        <div className="doctorGrid">
                            {doctors && doctors.length > 0 ? (
                                doctors.map((doc, idx) => (
                                    <div className="userDoctorCard" key={doc._id || idx}>
                                        <div className="doctorCardTop">
                                             <div className="doctorImg">
                                                {doc.profilePhoto
                                                    ? <img src={doc.profilePhoto} alt={doc.name} className="doctor-card-img" />
                                                    : (idx % 2 === 0 ? '👨‍⚕️' : '👩‍⚕️')
                                                }
                                            </div>
                                            <div className="doctorCardInfo">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                    <h3 style={{ margin: 0 }}>Dr. {doc.name}</h3>
                                                    <span style={{ fontSize: '10px', color: '#059669', background: '#ecfdf5', padding: '1px 6px', borderRadius: '8px', fontWeight: 700 }}>✓ Verified</span>
                                                </div>
                                                <p className="doctorSpec">{doc.specialization || 'General Physician'}</p>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px', fontSize: '13px' }}>
                                                    <span style={{ color: '#ffc107', fontSize: '15px' }}>★</span>
                                                    <strong>{doc.averageRating && !isNaN(doc.averageRating) ? Number(doc.averageRating).toFixed(1) : 'New'}</strong>
                                                    <span style={{ color: '#667085' }}>({doc.totalRatings || 0} reviews)</span>
                                                </div>

                                            </div>
                                        </div>
                                        <div className="doctorCardMeta">
                                            <span>🩺 {doc.experienceYears || 0} yrs exp</span>
                                            <span>💰 ₹{doc.consultationFee || '—'}</span>
                                        </div>
                                        {doc.clinicAddress && (
                                            <p className="doctorAddress">📍 {doc.clinicAddress}</p>
                                        )}
                                        {doc.hospitalName && (
                                            <p className="doctorAddress">🏥 {doc.hospitalName}{doc.hospitalAddress ? ` — ${doc.hospitalAddress}` : ''}</p>
                                        )}
                                        {doc.bio && (
                                            <p className="doctorBio">{doc.bio.length > 90 ? doc.bio.slice(0, 90) + '...' : doc.bio}</p>
                                        )}
                                        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                            <button className="doctorBookBtn" onClick={() => setViewingDoctor(doc)} style={{ flex: 1, background: '#f8fafc', color: '#0f172a', border: '1px solid #e2e8f0' }}>View Profile</button>
                                            <button className="doctorBookBtn" onClick={() => setRatingDoctor(doc)} style={{ flex: 1, background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}>Leave Review</button>
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button className="doctorBookBtn" onClick={() => setBookingDoctor(doc)} style={{ flex: 1, background: '#19b5a5' }}>Book Appointment</button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p style={{textAlign: 'center', gridColumn: '1 / -1', color: '#667085', padding: '2rem 0'}}>
                                    No doctors have completed their profile yet.
                                </p>
                            )}
                        </div>
                    </section>

                </div>
            )}

            {/* ── HOSPITALS PAGE ── */}
            {activeSection === "hospitals" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    {/* Hospitals */}
                    <section className="userHospitals">
                        <div className="userHeading" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem'}}>
                            <div>
                                <p>ACCREDITED HEALTHCARE DIRECTORY</p>
                                <h2>Verified Hospitals & Facilities</h2>
                            </div>
                            <button
                                className="view-all-btn"
                                onClick={() => window.location.href = '/hospitals'}
                                style={{background: 'none', border: 'none', color: '#0284C7', fontWeight: 700, cursor: 'pointer'}}
                            >
                                Open Full Hospital Directory →
                            </button>
                        </div>

                        {/* Live Metric Stats Bar */}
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
                                    <div className="hosp-stat-val">
                                        {hospitals.reduce((sum, h) => sum + (h.availableBeds || h.numberOfBeds || 0), 0)}
                                    </div>
                                    <div className="hosp-stat-lbl">Total Beds Ready</div>
                                </div>
                            </div>
                            <div className="hosp-stat-card">
                                <div className="hosp-stat-icon" style={{ background: '#fee2e2', color: '#ef4444' }}>
                                    <Activity size={22} />
                                </div>
                                <div>
                                    <div className="hosp-stat-val">
                                        {hospitals.filter(h => h.emergencyService || h.emergencyAvailable).length}
                                    </div>
                                    <div className="hosp-stat-lbl">24/7 Emergency Units</div>
                                </div>
                            </div>
                            <div className="hosp-stat-card">
                                <div className="hosp-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                                    <Stethoscope size={22} />
                                </div>
                                <div>
                                    <div className="hosp-stat-val">
                                        {hospitals.reduce((sum, h) => sum + (h.numberOfDoctors || 0), 0)}
                                    </div>
                                    <div className="hosp-stat-lbl">Associated Specialists</div>
                                </div>
                            </div>
                        </div>

                        {/* Search and Filters Toolbar */}
                        <div className="hosp-filter-toolbar">
                            <div className="hosp-search-input-wrap">
                                <Search size={18} color="#64748b" />
                                <input
                                    type="text"
                                    placeholder="Search hospital name, specialty, services or city..."
                                    value={hospSearch}
                                    onChange={(e) => setHospSearch(e.target.value)}
                                />
                            </div>

                            {/* City Filter */}
                            <div className="hosp-select-wrap">
                                <MapPin size={16} color="#0284c7" />
                                <select value={hospCityFilter} onChange={(e) => setHospCityFilter(e.target.value)}>
                                    <option value="All">All Cities</option>
                                    {[...new Set(hospitals.map(h => h.address?.city || h.city).filter(Boolean))].map(city => (
                                        <option key={city} value={city}>{city}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Hospital Type Filter */}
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

                            {/* 24/7 Emergency Toggle */}
                            <button
                                type="button"
                                className={`hosp-emergency-toggle-btn ${hospEmergencyOnly ? 'active' : ''}`}
                                onClick={() => setHospEmergencyOnly(!hospEmergencyOnly)}
                            >
                                <Activity size={15} /> 24/7 Emergency Only
                            </button>
                        </div>

                        {/* Hospital Cards Grid */}
                        {(() => {
                            const filtered = hospitals.filter((h) => {
                                const s = hospSearch.toLowerCase().trim();
                                const matchesSearch = !s ||
                                    (h.hospitalName || h.name || '').toLowerCase().includes(s) ||
                                    (h.address?.city || h.city || '').toLowerCase().includes(s) ||
                                    (h.address?.state || h.state || '').toLowerCase().includes(s) ||
                                    (h.hospitalType || '').toLowerCase().includes(s) ||
                                    (h.specialties || []).some(sp => sp.toLowerCase().includes(s)) ||
                                    (h.services || []).some(sv => sv.toLowerCase().includes(s));

                                const matchesCity = hospCityFilter === 'All' ||
                                    (h.address?.city || h.city || '').toLowerCase() === hospCityFilter.toLowerCase();

                                const matchesType = hospTypeFilter === 'All' ||
                                    (h.hospitalType || '').toLowerCase().includes(hospTypeFilter.toLowerCase());

                                const matchesEmergency = !hospEmergencyOnly || (h.emergencyService || h.emergencyAvailable);

                                return matchesSearch && matchesCity && matchesType && matchesEmergency;
                            });

                            if (filtered.length > 0) {
                                return (
                                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginBottom: '2.5rem'}}>
                                        {filtered.map((hosp) => (
                                            <HospitalCard
                                                key={hosp._id}
                                                hospital={hosp}
                                                onViewDetails={(h) => setViewingHospital(h)}
                                            />
                                        ))}
                                    </div>
                                );
                            }

                            return (
                                <div className="hosp-empty-box" style={{ marginBottom: '2.5rem' }}>
                                    <Building2 size={44} color="#94a3b8" style={{ margin: '0 auto 8px', display: 'block' }} />
                                    <h3>No Hospitals Match Your Search</h3>
                                    <p>Try clearing your filters or search keywords to view all approved facilities.</p>
                                    <button
                                        className="hosp-reset-btn"
                                        onClick={() => { setHospSearch(''); setHospCityFilter('All'); setHospTypeFilter('All'); setHospEmergencyOnly(false); }}
                                    >
                                        Reset Filters
                                    </button>
                                </div>
                            );
                        })()}
                    </section>

                    {/* Emergency Services Card */}
                    <section className="userEmergency">
                        <div>
                            <p>EMERGENCY SERVICES</p>
                            <h2>Need Medical Help Immediately?</h2>
                            <p>Find nearby emergency hospitals, ambulance services and get directions.</p>
                        </div>
                        <button onClick={() => setShowEmergency(true)}>🚑 Emergency Help</button>
                    </section>
                </div>
            )}

            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}
            {activeSection === "appointments" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <div className="userHeading" style={{marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'12px'}}>
                        <div>
                            <p>MY BOOKINGS & CONSULTATIONS</p>
                            <h2>My Appointments</h2>
                        </div>
                        <div style={{display:'flex', gap:'10px'}}>
                            <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.2rem', background: '#f8fafc', color: '#0284c7', border: '1px solid #0284c7'}} onClick={fetchAppointments}>
                                🔄 Refresh Status
                            </button>
                            <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.2rem', background: '#f8f9fa', color: '#475569', border: '1px solid #cbd5e1'}} onClick={() => setActiveSection("history")}>
                                View History 🕒
                            </button>
                        </div>
                    </div>

                    {/* Confirmed Celebration Top Alert */}
                    {appointments.some(a => a.status === 'confirmed' && new Date(a.date) >= new Date().setHours(0,0,0,0)) && (
                        <div className="appt-confirmed-top-banner">
                            <div className="banner-icon">🎉</div>
                            <div className="banner-text">
                                <strong>Appointment Confirmed by Doctor!</strong>
                                <p>Your doctor has reviewed and approved your upcoming consultation. Your slot is officially scheduled.</p>
                            </div>
                        </div>
                    )}

                    {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8', background:'#ffffff', borderRadius:'16px', border:'1px dashed #cbd5e1'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>📅</div>
                            <h3 style={{color:'#0f172a', margin:'0 0 8px 0'}}>No Upcoming Appointments</h3>
                            <p style={{margin:0}}>You don't have any pending or confirmed bookings right now.</p>
                            <button className="doctorBookBtn" style={{width:'auto',marginTop:'1.25rem',padding:'0.6rem 1.5rem', display:'inline-block'}}
                                onClick={() => setActiveSection("doctors")}>Find & Book a Doctor</button>
                        </div>
                    ) : (
                        <div className="appt-list">
                            {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).map(appt => (
                                <div key={appt._id} className={`appt-card ${appt.status === 'confirmed' ? 'appt-card-confirmed' : ''}`}>
                                    {appt.status === 'confirmed' && (
                                        <div className="appt-confirmed-ribbon">
                                            <span>✓ CONFIRMED & SCHEDULED</span>
                                        </div>
                                    )}

                                    <div className="appt-card-main">
                                        <div className="appt-card-left">
                                            <img
                                                src={appt.doctor?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.doctor?.name || 'Dr')}&background=0d9488&color=fff`}
                                                alt={appt.doctor?.name}
                                                className="appt-doc-avatar"
                                            />
                                            <div>
                                                <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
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
                                                <span className="appt-chip date-chip">📅 {new Date(appt.date).toLocaleDateString('en-IN', { weekday: 'short', day:'numeric', month:'short', year:'numeric' })}</span>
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

                                    {/* Action Footer */}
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
                                                        title="Download / Print your official doctor-approved slip"
                                                    >
                                                        📄 Get Approved Appointment Slip
                                                    </button>
                                                </>
                                            ) : (
                                                <div className="appt-pending-slip-hint" style={{display:'flex', alignItems:'center', gap:'6px', color:'#b45309', fontSize:'0.78rem', background:'#fffbeb', padding:'6px 12px', borderRadius:'8px', border:'1px solid #fde68a'}}>
                                                    <span>⏳</span>
                                                    <span>Slip unlocks automatically once Dr. {appt.doctor?.name || 'Doctor'} approves your booking</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── APPOINTMENT HISTORY PAGE ── */}
            {activeSection === "history" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <div className="userHeading" style={{marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div>
                            <p>PAST BOOKINGS</p>
                            <h2>Appointment History</h2>
                        </div>
                        <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.5rem', background: '#f8f9fa', color: '#1769e0', border: '1px solid #1769e0'}} onClick={() => setActiveSection("appointments")}>
                            View Upcoming 📅
                        </button>
                    </div>
                    {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>🕒</div>
                            <p>No past appointments or history found.</p>
                        </div>
                    ) : (
                        <div className="appt-list">
                            {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).map(appt => (
                                <div key={appt._id} className="appt-card" style={{opacity: 0.85}}>
                                    <div className="appt-card-main">
                                        <div className="appt-card-left">
                                            <img
                                                src={appt.doctor?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.doctor?.name || 'Dr')}&background=0d9488&color=fff`}
                                                alt={appt.doctor?.name}
                                                className="appt-doc-avatar"
                                                style={{filter: 'grayscale(0.5)'}}
                                            />
                                            <div>
                                                <h4>Dr. {appt.doctor?.name}</h4>
                                                <p className="appt-spec">{appt.doctor?.specialization}</p>
                                                {appt.doctor?.hospitalName && <p className="appt-location">🏥 {appt.doctor.hospitalName}</p>}
                                            </div>
                                        </div>
                                        <div className="appt-card-right">
                                            <div className="appt-meta-chips">
                                                <span className="appt-chip date-chip">📅 {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                                <span className="appt-chip time-chip">🕒 {appt.timeSlot}</span>
                                            </div>
                                            <div className="appt-status-block">
                                                <span className={`appt-badge status-${new Date(appt.date) < new Date().setHours(0,0,0,0) && appt.status !== 'cancelled' ? 'completed' : appt.status}`}>
                                                    {new Date(appt.date) < new Date().setHours(0,0,0,0) && appt.status !== 'cancelled' ? 'Completed' : appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="appt-card-footer">
                                        <div className="appt-ref-id">
                                            <span>Ref No:</span> <code>MF-{appt._id.slice(-6).toUpperCase()}</code>
                                        </div>
                                        {appt.status !== 'cancelled' && (
                                            <button
                                                className="appt-btn-slip"
                                                onClick={() => setSelectedSlipAppt(appt)}
                                            >
                                                📄 View Past Approved Slip
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Footer */}
            <footer className="userFooter">
                <div>
                    <h2>Medi<span>Find</span></h2>
                    <p>Your trusted doctor and hospital finding system.</p>
                </div>
                <div>
                    <h4>Quick Links</h4>
                    <a href="#">Home</a>
                    <a href="#">Doctors</a>
                    <a href="#">Hospitals</a>
                </div>
                <div>
                    <h4>Services</h4>
                    <a href="#">Find Doctor</a>
                    <a href="#">Find Hospital</a>
                    <a href="#">Emergency</a>
                    <a href="#">Health Articles</a>
                </div>
                <div>
                    <h4>Contact</h4>
                    <p>📧 support@medifind.com</p>
                    <p>📞 +91 98765 43210</p>
                </div>
            </footer>

            <div className="userCopy">
                © 2026 MediFind. All Rights Reserved.
            </div>

            {/* ── BOOKING MODAL ── */}
            {/* Appointment Modal */}
            {bookingDoctor && (
                <BookAppointmentModal
                    doctor={bookingDoctor}
                    onClose={() => setBookingDoctor(null)}
                    onBook={handleBookAppointment}
                />
            )}

            {/* Rating Modal */}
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

            {/* Emergency Modal */}
            <AnimatePresence>
                {showEmergency && (
                    <motion.div 
                        className="modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowEmergency(false)}
                        style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <motion.div 
                            className="emergency-modal"
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{ background: 'white', padding: '2rem', borderRadius: '12px', maxWidth: '400px', width: '90%', textAlign: 'center' }}
                        >
                            <div style={{ background: '#fef2f2', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#ef4444' }}>
                                <AlertTriangle size={32} />
                            </div>
                            <h2 style={{ marginBottom: '0.5rem', color: '#0f172a' }}>Need Emergency Help?</h2>
                            <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '14px' }}>If you are experiencing a life-threatening medical emergency, please contact emergency services immediately.</p>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <button className="userMainBtn" style={{ background: '#ef4444' }} onClick={() => { setShowEmergency(false); setActiveSection("hospitals"); }}>🏥 Find Emergency Hospital</button>
                                <button className="userMainBtn" style={{ background: '#f8fafc', color: '#0f172a', border: '1px solid #e2e8f0' }} onClick={() => { setShowEmergency(false); getLocation(); }}>📍 Share Location</button>
                                <a href="tel:112" className="userMainBtn" style={{ background: '#f8fafc', color: '#0f172a', border: '1px solid #e2e8f0', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📞 Call Emergency Contact</a>
                                <button className="userSecondBtn" style={{ border: 'none', background: 'transparent' }} onClick={() => setShowEmergency(false)}>Cancel</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Logout Confirm Modal */}
            <AnimatePresence>
                {showLogoutConfirm && (
                    <motion.div 
                        className="modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowLogoutConfirm(false)}
                        style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <motion.div 
                            className="logout-modal"
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{ background: 'white', padding: '2rem', borderRadius: '12px', maxWidth: '350px', width: '90%', textAlign: 'center' }}
                        >
                            <h2 style={{ marginBottom: '1rem', color: '#0f172a' }}>Confirm Logout</h2>
                            <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>Are you sure you want to log out of your account?</p>
                            
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button className="userSecondBtn" style={{ flex: 1 }} onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
                                <button className="userMainBtn" style={{ flex: 1, background: '#ef4444' }} onClick={logout}>Logout</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── OFFICIAL APPOINTMENT CONFIRMATION SLIP MODAL ── */}
            {selectedSlipAppt && (
                <div
                    className="modal-overlay"
                    onClick={() => setSelectedSlipAppt(null)}
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
                >
                    <div
                        className="appt-slip-modal"
                        onClick={(e) => e.stopPropagation()}
                        style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '2rem', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', color: '#0f172a' }}
                    >
                        {/* Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px dashed #cbd5e1', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#0284c7', fontWeight: 800 }}>Medi<span style={{ color: '#38bdf8' }}>Find</span></h2>
                                <small style={{ color: '#64748b', fontWeight: 600 }}>Official Medical Consultation Slip</small>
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
                            <p style={{ margin: '0 0 4px 0', fontSize: '0.85rem', color: '#0284c7', fontWeight: 600 }}>{selectedSlipAppt.doctor?.specialization || 'Consulting Specialist'}</p>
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
                                <strong>📅 {new Date(selectedSlipAppt.date).toLocaleDateString('en-IN', { weekday: 'short', day:'numeric', month:'short', year:'numeric' })}</strong>
                            </div>
                            <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: '8px' }}>
                                <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block' }}>Reserved Time Slot</span>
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
                            💡 <em>Please arrive 10 to 15 minutes before your scheduled appointment time. Present this digital confirmation voucher or booking reference code upon arrival.</em>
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
                                🖨️ Print Slip / PDF
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default UserDashboard;
