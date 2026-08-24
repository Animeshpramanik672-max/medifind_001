import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { getAllUsers, updateDoctorProfile, getDoctorAppointments, updateAppointmentStatus, createSchedule, getMySchedules, deleteSchedule } from "../../services/authService";
import DoctorProfileForm from "../../components/dashboard/DoctorProfileForm";
import { useToast } from "../../context/ToastContext";
import "./doctor.css";

const ALL_TIME_SLOTS = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
    '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
    '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
    '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
    '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
    '07:00 PM', '07:30 PM', '08:00 PM',
];

function DoctorDashboard() {
    const { user, setUser, logout } = useAuth();
    const { toast } = useToast();
    const [dark, setDark] = useState(false);
    const [active, setActive] = useState("Dashboard");
    const [search, setSearch] = useState("");
    const [appointments, setAppointments] = useState([]);

    // ── Schedule state ────────────────────────────────────────
    const [schedules, setSchedules] = useState([]);
    const [scheduleDate, setScheduleDate] = useState("");
    const [selectedSlots, setSelectedSlots] = useState([]);
    const [scheduleLoading, setScheduleLoading] = useState(false);

    // If profile is not complete, auto-navigate to Doctor Profile tab
    useEffect(() => {
        if (!user?.isProfileComplete) {
            setActive("Doctor Profile");
        }
    }, [user]);

    const fetchAppointments = async () => {
        try {
            const res = await getDoctorAppointments();
            if (res.success) setAppointments(res.appointments);
        } catch (err) { console.error("Failed to fetch appointments:", err); }
    };

    const fetchSchedules = async () => {
        try {
            const res = await getMySchedules();
            if (res.success) setSchedules(res.schedules);
        } catch (err) { console.error("Failed to fetch schedules:", err); }
    };

    useEffect(() => { fetchAppointments(); fetchSchedules(); }, []);

    // Unique patients from appointments
    const uniquePatients = [];
    const patientIds = new Set();
    appointments.forEach(appt => {
        if (appt.user && !patientIds.has(appt.user._id)) {
            patientIds.add(appt.user._id);
            uniquePatients.push(appt.user);
        }
    });

    const handleProfileSave = async (profileData) => {
        try {
            const res = await updateDoctorProfile(profileData);
            if (res.success) {
                const updated = { ...user, ...res.user };
                setUser(updated);
                localStorage.setItem('medifind_user', JSON.stringify(updated));
                toast.success('Profile saved! You are now visible to patients.', 'Profile Complete');
                setActive("Dashboard");
            } else {
                toast.error(res.message || 'Failed to save profile.', 'Error');
            }
        } catch (err) {
            toast.error(err.message || 'Something went wrong.', 'Error');
        }
    };

    // ── Schedule handlers ─────────────────────────────────────
    const toggleSlot = (slot) => {
        setSelectedSlots(prev =>
            prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
        );
    };

    const handleCreateSchedule = async () => {
        if (!scheduleDate) {
            toast.error('Please select a date.', 'Error');
            return;
        }
        if (selectedSlots.length === 0) {
            toast.error('Please select at least one time slot.', 'Error');
            return;
        }
        setScheduleLoading(true);
        try {
            const res = await createSchedule({ date: scheduleDate, timeSlots: selectedSlots });
            if (res.success) {
                toast.success('Schedule saved!', 'Success');
                setScheduleDate("");
                setSelectedSlots([]);
                fetchSchedules();
            } else {
                toast.error(res.message || 'Failed to save schedule.', 'Error');
            }
        } catch (err) {
            toast.error(err.message || 'Failed to save schedule.', 'Error');
        } finally {
            setScheduleLoading(false);
        }
    };

    const handleDeleteSchedule = async (id) => {
        try {
            const res = await deleteSchedule(id);
            if (res.success) {
                toast.success('Schedule deleted!', 'Deleted');
                fetchSchedules();
            } else {
                toast.error(res.message || 'Failed to delete.', 'Error');
            }
        } catch (err) {
            toast.error(err.message || 'Failed to delete schedule.', 'Error');
        }
    };

    const selectAllMorning = () => {
        const morning = ALL_TIME_SLOTS.filter(s => s.includes('AM'));
        setSelectedSlots(prev => {
            const combined = new Set([...prev, ...morning]);
            return [...combined];
        });
    };

    const selectAllAfternoon = () => {
        const afternoon = ALL_TIME_SLOTS.filter(s => s.includes('PM'));
        setSelectedSlots(prev => {
            const combined = new Set([...prev, ...afternoon]);
            return [...combined];
        });
    };

    const selectAll = () => setSelectedSlots([...ALL_TIME_SLOTS]);
    const clearAll = () => setSelectedSlots([]);

    const menu = [
        { name: "Dashboard", icon: "📊" },
        { name: "Schedule", icon: "🗓️" },
        { name: "Appointments", icon: "📅" },
        { name: "Users", icon: "👥" },
        { name: "Doctor Profile", icon: "👤" },
        { name: "Doctor Settings", icon: "⚙️" }
    ];

    const today = new Date().toISOString().split('T')[0];

    return (
        <div className={dark ? "doctor darkdoctor" : "doctor"}>
            {/* ── SIDEBAR ── */}
            <aside className="side">
                <div className="doctorLogo">
                    Medi<span>Find</span>
                    <small>Doctor PANEL</small>
                </div>
                <div className="sideMenu">
                    {menu.map((item) => (
                        <button
                            key={item.name}
                            className={active === item.name ? "sideLink active" : "sideLink"}
                            onClick={() => setActive(item.name)}
                        >
                            <span>{item.icon}</span>
                            {item.name}
                            {item.name === "Doctor Profile" && !user?.isProfileComplete && (
                                <span className="profile-badge">!</span>
                            )}
                        </button>
                    ))}
                </div>
                <button className="logout" onClick={logout}>🚪 Logout</button>
            </aside>

            {/* ── MAIN ── */}
            <main className="doctorMain">
                <header className="doctorHead">
                    <div>
                        <h1>{active}</h1>
                        <p>Doctor Panel / {active}</p>
                    </div>
                    <div className="headRight">
                        <button className="themeBtn" onClick={() => setDark(!dark)}>
                            {dark ? "☀️" : "🌙"}
                        </button>
                        <div className="doctorUser">
                            <img
                                src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Doctor')}&background=0d9488&color=fff`}
                                alt="Doctor"
                            />
                            <div>
                                <strong>{user?.name || "Doctor"}</strong>
                                <small>{user?.specialization || "Doctor"}</small>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Profile incomplete banner */}
                {!user?.isProfileComplete && active !== "Doctor Profile" && (
                    <div className="profile-incomplete-banner">
                        ⚠️ Your profile is <strong>incomplete</strong>. Patients cannot find you yet.{' '}
                        <button onClick={() => setActive("Doctor Profile")}>Complete Profile →</button>
                    </div>
                )}

                {/* ── DASHBOARD ── */}
                {active === "Dashboard" && (
                    <>
                        <div className="stats">
                            <div className="stat">
                                <span>👥</span>
                                <div><p>Total Patients</p><h2>{uniquePatients.length}</h2></div>
                            </div>
                            <div className="stat">
                                <span>💰</span>
                                <div><p>Consultation Fee</p><h2>{user?.consultationFee ? `₹${user.consultationFee}` : '—'}</h2></div>
                            </div>
                            <div className="stat">
                                <span>🩺</span>
                                <div><p>Specialization</p><h2 style={{fontSize:'1rem'}}>{user?.specialization || '—'}</h2></div>
                            </div>
                            <div className="stat">
                                <span>📅</span>
                                <div><p>Experience</p><h2>{user?.experienceYears ? `${user.experienceYears} yrs` : '—'}</h2></div>
                            </div>
                            <div className="stat">
                                <span>🗓️</span>
                                <div><p>Upcoming Schedules</p><h2>{schedules.length}</h2></div>
                            </div>
                        </div>

                        <div className="panelGrid">
                            <div className="panel">
                                <div className="panelHead"><h3>Recent Patients</h3></div>
                                <table>
                                    <thead>
                                        <tr><th>Name</th><th>Email</th><th>Status</th><th>Joined</th></tr>
                                    </thead>
                                    <tbody>
                                        {uniquePatients.slice(0, 5).map((usr) => (
                                            <tr key={usr._id}>
                                                <td>{usr.name}</td>
                                                <td>{usr.email}</td>
                                                <td><span className={usr.isAccountVerified ? "done" : "wait"}>{usr.isAccountVerified ? 'Verified' : 'Unverified'}</span></td>
                                                <td>{new Date(usr.createdAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                        {uniquePatients.length === 0 && (
                                            <tr><td colSpan="4" style={{textAlign:'center',padding:'20px'}}>No patients yet.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}

                {/* ── SCHEDULE MANAGEMENT ── */}
                {active === "Schedule" && (
                    <section className="manage">
                        <div className="manageTop">
                            <div>
                                <h2>Manage Schedule</h2>
                                <p>Set your availability — patients will see these slots when booking.</p>
                            </div>
                        </div>

                        {/* ── Create Schedule Card ── */}
                        <div className="schedule-create-card">
                            <h3>📅 Create / Update Schedule</h3>
                            <div className="schedule-create-body">
                                <div className="schedule-date-pick">
                                    <label>Select Date</label>
                                    <input
                                        type="date"
                                        min={today}
                                        value={scheduleDate}
                                        onChange={(e) => setScheduleDate(e.target.value)}
                                        className="schedule-date-input"
                                    />
                                </div>

                                <div className="schedule-slots-section">
                                    <div className="schedule-slots-header">
                                        <label>Select Available Time Slots</label>
                                        <div className="schedule-quick-btns">
                                            <button type="button" onClick={selectAllMorning} className="schedule-quick-btn">Morning</button>
                                            <button type="button" onClick={selectAllAfternoon} className="schedule-quick-btn">Afternoon</button>
                                            <button type="button" onClick={selectAll} className="schedule-quick-btn">All</button>
                                            <button type="button" onClick={clearAll} className="schedule-quick-btn clear">Clear</button>
                                        </div>
                                    </div>
                                    <div className="schedule-slots-grid">
                                        {ALL_TIME_SLOTS.map(slot => (
                                            <button
                                                key={slot}
                                                type="button"
                                                className={`schedule-slot-chip ${selectedSlots.includes(slot) ? 'selected' : ''}`}
                                                onClick={() => toggleSlot(slot)}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                    {selectedSlots.length > 0 && (
                                        <p className="schedule-slot-count">{selectedSlots.length} slot{selectedSlots.length > 1 ? 's' : ''} selected</p>
                                    )}
                                </div>

                                <button
                                    className="schedule-save-btn"
                                    onClick={handleCreateSchedule}
                                    disabled={scheduleLoading}
                                >
                                    {scheduleLoading ? '⏳ Saving...' : '✅ Save Schedule'}
                                </button>
                            </div>
                        </div>

                        {/* ── Existing Schedules ── */}
                        <div className="schedule-existing">
                            <h3>📋 Upcoming Schedules</h3>
                            {schedules.length === 0 ? (
                                <div className="schedule-empty">
                                    <div className="schedule-empty-icon">🗓️</div>
                                    <p>No upcoming schedules. Create one above!</p>
                                </div>
                            ) : (
                                <div className="schedule-cards-grid">
                                    {schedules.map(sch => {
                                        const totalSlots = sch.timeSlots.length;
                                        const bookedSlots = sch.timeSlots.filter(s => s.isBooked).length;
                                        const availableSlots = totalSlots - bookedSlots;
                                        const dateObj = new Date(sch.date + 'T00:00:00');
                                        const dayName = dateObj.toLocaleDateString('en-IN', { weekday: 'short' });
                                        const dateLabel = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

                                        return (
                                            <div key={sch._id} className="schedule-card">
                                                <div className="schedule-card-header">
                                                    <div>
                                                        <span className="schedule-card-day">{dayName}</span>
                                                        <span className="schedule-card-date">{dateLabel}</span>
                                                    </div>
                                                    <button
                                                        className="schedule-delete-btn"
                                                        onClick={() => handleDeleteSchedule(sch._id)}
                                                        title="Delete schedule"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                                <div className="schedule-card-stats">
                                                    <span className="schedule-stat available">{availableSlots} available</span>
                                                    <span className="schedule-stat booked">{bookedSlots} booked</span>
                                                    <span className="schedule-stat total">{totalSlots} total</span>
                                                </div>
                                                <div className="schedule-card-slots">
                                                    {sch.timeSlots.map((slot, idx) => (
                                                        <span
                                                            key={idx}
                                                            className={`schedule-card-chip ${slot.isBooked ? 'booked' : 'open'}`}
                                                        >
                                                            {slot.time}
                                                            {slot.isBooked && <span className="booked-dot">●</span>}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {/* ── USERS ── */}
                {active === "Users" && (
                    <section className="manage">
                        <div className="manageTop">
                            <div><h2>Patient Management</h2><p>View and search all registered patients.</p></div>
                        </div>
                        <div className="searchdoctor">
                            <input
                                type="text"
                                placeholder="Search patients..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="panel">
                            <table>
                                <thead>
                                    <tr><th>Name</th><th>Email</th><th>Status</th><th>Joined</th></tr>
                                </thead>
                                <tbody>
                                    {uniquePatients
                                        .filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
                                        .map((usr) => (
                                            <tr key={usr._id}>
                                                <td>{usr.name}</td>
                                                <td>{usr.email}</td>
                                                <td><span className={usr.isAccountVerified ? "done" : "wait"}>{usr.isAccountVerified ? 'Verified' : 'Unverified'}</span></td>
                                                <td>{new Date(usr.createdAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                    {uniquePatients.length === 0 && (
                                        <tr><td colSpan="4" style={{textAlign:'center',padding:'20px'}}>No users found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {/* ── APPOINTMENTS ── */}
                {active === "Appointments" && (
                    <section className="manage">
                        <div className="manageTop">
                            <div><h2>Appointments</h2><p>Manage patient appointments — confirm or cancel.</p></div>
                            <button className="addBtn" onClick={fetchAppointments}>🔄 Refresh</button>
                        </div>
                        <div className="panel">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Reason</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {appointments.map((appt) => (
                                        <tr key={appt._id}>
                                            <td>
                                                <strong>{appt.user?.name}</strong><br/>
                                                <small>{appt.user?.email}</small>
                                            </td>
                                            <td>{new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</td>
                                            <td>{appt.timeSlot}</td>
                                            <td style={{maxWidth:'160px',fontSize:'0.8rem',color:'#64748b'}}>{appt.reason || '—'}</td>
                                            <td>
                                                <span className={appt.status === 'pending' ? 'wait' : appt.status === 'confirmed' ? 'done' : 'cancel'}>
                                                    {appt.status === 'pending' ? '⏳ Pending' : appt.status === 'confirmed' ? '✅ Confirmed' : '❌ Cancelled'}
                                                </span>
                                            </td>
                                            <td>
                                                {appt.status === 'pending' && (
                                                    <div style={{display:'flex',gap:'0.4rem'}}>
                                                        <button className="done" style={{padding:'0.3rem 0.6rem',cursor:'pointer',border:'none',borderRadius:'6px',fontSize:'0.75rem',fontWeight:600}}
                                                            onClick={async () => {
                                                                await updateAppointmentStatus(appt._id, 'confirmed');
                                                                fetchAppointments();
                                                            }}>Confirm</button>
                                                        <button className="cancel" style={{padding:'0.3rem 0.6rem',cursor:'pointer',border:'none',borderRadius:'6px',fontSize:'0.75rem',fontWeight:600}}
                                                            onClick={async () => {
                                                                await updateAppointmentStatus(appt._id, 'cancelled');
                                                                fetchAppointments();
                                                                fetchSchedules();
                                                            }}>Cancel</button>
                                                    </div>
                                                )}
                                                {appt.status !== 'pending' && <span style={{color:'#94a3b8',fontSize:'0.8rem'}}>—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                    {appointments.length === 0 && (
                                        <tr><td colSpan="6" style={{textAlign:'center',padding:'24px',color:'#94a3b8'}}>No appointments yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {/* ── DOCTOR PROFILE ── */}
                {active === "Doctor Profile" && (
                    <section className="manage">
                        <DoctorProfileForm
                            onSuccess={handleProfileSave}
                            existingProfile={user || {}}
                        />
                    </section>
                )}

                {/* ── OTHER PAGES ── */}
                {active !== "Dashboard" && active !== "Users" && active !== "Appointments" && active !== "Doctor Profile" && active !== "Schedule" && (
                    <section className="manage">
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>🚧</div>
                            <h3>{active}</h3>
                            <p>This section is coming soon.</p>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}

export default DoctorDashboard;
