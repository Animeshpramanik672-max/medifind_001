import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  getAllDoctors, updateUserProfile,
  bookAppointment, getUserAppointments, rateDoctor
} from "../../services/authService";
import UserProfileForm from "../../components/dashboard/UserProfileForm";
import BookAppointmentModal from "../../components/dashboard/BookAppointmentModal";
import RateDoctorModal from "../../components/dashboard/RateDoctorModal";
import ViewDoctorModal from "../../components/dashboard/ViewDoctorModal";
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
    const [activeSection, setActiveSection] = useState("home"); // home | profile | appointments
    const [doctors, setDoctors]         = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [bookingDoctor, setBookingDoctor] = useState(null); // doctor to book with
    const [ratingDoctor, setRatingDoctor] = useState(null);
    const [viewingDoctor, setViewingDoctor] = useState(null); // doctor profile to view
    
    // AI Chatbot State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchDoctors = async () => {
        try {
            const res = await getAllDoctors();
            if (res.success) setDoctors(res.doctors);
        } catch (err) { console.error("Failed to fetch doctors:", err); }
    };

    const fetchAppointments = async () => {
        try {
            const res = await getUserAppointments();
            if (res.success) setAppointments(res.appointments);
        } catch (err) { console.error("Failed to fetch appointments:", err); }
    };

    useEffect(() => {
        fetchDoctors();
        fetchAppointments();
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
            <nav className="userNav">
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
                    <button className="locBtn" onClick={getLocation}>
                        📍 Location {location && <span style={{fontSize:'10px'}}>({location})</span>}
                    </button>

                    <button
                        className="modeBtn"
                        onClick={() => setDarkMode(prev => !prev)}
                    >
                        {darkMode ? "☀️" : "🌙"}
                    </button>
                </div>

                {/* User Profile */}
                <div className="userProfileWrap">
                    <button
                        className="userProfileBtn"
                        onClick={() => setProfileOpen(!profileOpen)}
                    >
                        <img
                            src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=19b5a5&color=fff`}
                            alt="Profile"
                        />
                        <div>
                            <strong>{user?.name || "User"}</strong>
                            <small>Patient</small>
                        </div>
                        <span className="arrow">{profileOpen ? "▲" : "▼"}</span>
                    </button>

                    {profileOpen && (
                        <div className="userProfileMenu">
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
                                <span>▦</span> Dashboard
                            </a>
                            <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("history"); setProfileOpen(false); }}>
                                <span>🕒</span> Appointment History
                            </a>

                            <a href="#" className="userProfileLink" onClick={(e) => { e.preventDefault(); setActiveSection("profile"); setProfileOpen(false); }}>
                                <span>⚙</span> Profile Settings
                            </a>

                            <div className="userLine"></div>

                            <button onClick={logout} className="userProfileLink logout" style={{width: '100%', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit'}}>
                                <span>⇥</span> Logout
                            </button>
                        </div>
                    )}
                </div>
            </nav>

            {/* ── HOME PAGE CONTENT ── */}
            {activeSection === "home" && (
                <>
                    {/* Hero */}
                    <section className="userHero">
                        <div className="heroText">
                            <p className="smallTitle">YOUR HEALTH, OUR PRIORITY</p>
                            <h1>
                                Find the Right<br />
                                <span>Doctor & Hospital</span><br />
                                Near You
                            </h1>
                            <p className="heroPara">
                                Find trusted doctors, nearby hospitals and
                                book appointments easily from one place.
                            </p>
                            <div className="heroBtn">
                                <button className="userMainBtn">Find a Doctor</button>
                                <button className="userSecondBtn">Find a Hospital</button>
                            </div>
                        </div>

                        <div className="heroImg">
                            <div className="userCircle">🩺</div>
                            <div className="infoCard">
                                <b>Trusted Healthcare</b>
                                <p>Doctors & Hospitals</p>
                            </div>
                        </div>
                    </section>

                    {/* Search */}
                    <section className="userSearch">
                        <div className="searchTitle">
                            <p>QUICK SEARCH</p>
                            <h2>Find Healthcare Near You</h2>
                        </div>
                        <div className="userSearchBox">
                            <div className="userInputBox">
                                <label>Doctor or Hospital</label>
                                <input type="text" placeholder="Search name" />
                            </div>
                            <div className="userInputBox">
                                <label>Location</label>
                                <input type="text" placeholder="Enter city or area" />
                            </div>
                            <div className="userInputBox">
                                <label>Specialization</label>
                                <select>
                                    <option value="">All Specializations</option>
                                    {SPECIALIZATIONS.map(spec => (
                                        <option key={spec} value={spec}>{spec}</option>
                                    ))}
                                </select>
                            </div>
                            <button className="userSearchBtn">Search</button>
                        </div>
                    </section>

                    {/* Services */}
                    <section className="userServices">
                        <div className="userHeading">
                            <p>WHAT WE OFFER</p>
                            <h2>Healthcare Made Simple</h2>
                        </div>
                        <div className="serviceGrid">
                            <div className="userServiceCard">
                                <div className="userIcon">👨‍⚕️</div>
                                <h3>Find Doctors</h3>
                                <p>Search doctors by specialization, location and ratings.</p>
                                <a href="#">Find Doctor →</a>
                            </div>
                            <div className="userServiceCard">
                                <div className="userIcon">🏥</div>
                                <h3>Find Hospitals</h3>
                                <p>Discover hospitals near your current location.</p>
                                <a href="#">Find Hospital →</a>
                            </div>
                            <div className="userServiceCard">
                                <div className="userIcon">📅</div>
                                <h3>Book Appointment</h3>
                                <p>Choose your doctor, date and available time slot.</p>
                                <a href="#">Book Now →</a>
                            </div>
                            <div className="userServiceCard">
                                <div className="userIcon">📍</div>
                                <h3>Nearby Healthcare</h3>
                                <p>Find nearby doctors and hospitals using your location.</p>
                                <a href="#">Explore Nearby →</a>
                            </div>
                        </div>
                    </section>

                    {/* Articles */}
                    <section className="userArticles">
                        <div className="userHeading">
                            <p>HEALTH INFORMATION</p>
                            <h2>Health & Wellness</h2>
                        </div>
                        <div className="articleGrid">
                            <div className="userArticleCard">
                                <span>❤️</span>
                                <h3>Heart Health</h3>
                                <p>Learn useful information about maintaining a healthy heart.</p>
                                <a href="#">Read More →</a>
                            </div>
                            <div className="userArticleCard">
                                <span>🥗</span>
                                <h3>Nutrition</h3>
                                <p>Learn about healthy food and balanced nutrition.</p>
                                <a href="#">Read More →</a>
                            </div>
                            <div className="userArticleCard">
                                <span>🏃</span>
                                <h3>Exercise</h3>
                                <p>Learn about regular exercise and healthy lifestyle habits.</p>
                                <a href="#">Read More ?</a>
                            </div>
                        </div>
                    </section>
                </>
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
                                                <h3>{doc.name}</h3>
                                                <p className="doctorSpec">{doc.specialization || 'General Physician'}</p>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px', fontSize: '13px' }}>
                                                    <span style={{ color: '#ffc107', fontSize: '15px' }}>★</span>
                                                    <strong>{doc.averageRating > 0 ? doc.averageRating.toFixed(1) : 'New'}</strong>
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
                        <div className="userHeading">
                            <p>NEARBY</p>
                            <h2>Popular Hospitals</h2>
                        </div>
                        <div className="hospitalGrid">
                            <div className="userHospitalCard">
                                <div className="hospitalImg">🏥</div>
                                <div className="hospitalInfo">
                                    <h3>Apollo Hospital</h3>
                                    <p>Kolkata, West Bengal</p>
                                    <div className="hospitalData">
                                        <span>⭐ 4.8</span>
                                        <span>📍 3 KM</span>
                                    </div>
                                    <button>View Hospital</button>
                                </div>
                            </div>
                            <div className="userHospitalCard">
                                <div className="hospitalImg">🏥</div>
                                <div className="hospitalInfo">
                                    <h3>Fortis Hospital</h3>
                                    <p>Kolkata, West Bengal</p>
                                    <div className="hospitalData">
                                        <span>⭐ 4.7</span>
                                        <span>📍 5 KM</span>
                                    </div>
                                    <button>View Hospital</button>
                                </div>
                            </div>
                            <div className="userHospitalCard">
                                <div className="hospitalImg">🏥</div>
                                <div className="hospitalInfo">
                                    <h3>Medica Hospital</h3>
                                    <p>Kolkata, West Bengal</p>
                                    <div className="hospitalData">
                                        <span>⭐ 4.6</span>
                                        <span>📍 7 KM</span>
                                    </div>
                                    <button>View Hospital</button>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Emergency */}
                    <section className="userEmergency">
                        <div>
                            <p>EMERGENCY SERVICES</p>
                            <h2>Need Medical Help Immediately?</h2>
                            <p>Find nearby emergency hospitals, ambulance services and get directions.</p>
                        </div>
                        <button>🚑 Emergency Help</button>
                    </section>



                </div>
            )}

            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}
            {activeSection === "appointments" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <div className="userHeading" style={{marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div>
                            <p>MY BOOKINGS</p>
                            <h2>Appointments</h2>
                        </div>
                        <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.5rem', background: '#f8f9fa', color: '#1769e0', border: '1px solid #1769e0'}} onClick={() => setActiveSection("history")}>
                            View History 🕒
                        </button>
                    </div>
                    {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>📅</div>
                            <p>No upcoming appointments. Book one from the Doctors section!</p>
                            <button className="doctorBookBtn" style={{width:'auto',marginTop:'1rem',padding:'0.6rem 1.5rem'}}
                                onClick={() => setActiveSection("home")}>Find a Doctor</button>
                        </div>
                    ) : (
                        <div className="appt-list">
                            {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).map(appt => (
                                <div key={appt._id} className="appt-card">
                                    <div className="appt-card-left">
                                        <img
                                            src={appt.doctor?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.doctor?.name || 'Dr')}&background=0d9488&color=fff`}
                                            alt={appt.doctor?.name}
                                            className="appt-doc-avatar"
                                        />
                                        <div>
                                            <h4>Dr. {appt.doctor?.name}</h4>
                                            <p className="appt-spec">{appt.doctor?.specialization}</p>
                                            {appt.doctor?.hospitalName && <p className="appt-location">🏥 {appt.doctor.hospitalName}</p>}
                                        </div>
                                    </div>
                                    <div className="appt-card-right">
                                        <div className="appt-meta">
                                            <span>📅 {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>🕒 {appt.timeSlot}</span>
                                        </div>
                                        <div className={`appt-badge status-${appt.status}`}>
                                            {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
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
                                <div key={appt._id} className="appt-card" style={{opacity: 0.8}}>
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
                                        </div>
                                    </div>
                                    <div className="appt-card-right">
                                        <div className="appt-meta">
                                            <span>📅 {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>🕒 {appt.timeSlot}</span>
                                        </div>
                                        <div className={`appt-badge status-${new Date(appt.date) < new Date().setHours(0,0,0,0) && appt.status !== 'cancelled' ? 'completed' : appt.status}`}>
                                            {new Date(appt.date) < new Date().setHours(0,0,0,0) && appt.status !== 'cancelled' ? 'Completed' : appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                                        </div>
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
        </div>
    );
}

export default UserDashboard;
