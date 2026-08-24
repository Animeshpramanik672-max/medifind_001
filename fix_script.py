import re
import sys

with open('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', 'r', encoding='utf-8') as f:
    code = f.read()

idx = code.find('<h3>Exercise</h3>')
if idx == -1:
    print("Not found")
    sys.exit(1)

idx2 = code.find('<h4>Services</h4>', idx)

new_block = '''<h3>Exercise</h3>
                                <p>Learn about regular exercise and healthy lifestyle habits.</p>
                                <a href="#">Read More ?</a>
                            </div>
                        </div>
                    </section>
                </>
            )}

            {/* Chatbot */}
            <button className="chat" onClick={() => alert("Hello! How can I help you?")}>??</button>

            {/* -- MY PROFILE PAGE -- */}
            {activeSection === "profile" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <UserProfileForm onSuccess={handleProfileSave} existingProfile={user || {}} />
                </div>
            )}

            {/* -- MY APPOINTMENTS PAGE (ACTIVE) -- */}
            {activeSection === "appointments" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <div className="userHeading" style={{marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div>
                            <p>MY BOOKINGS</p>
                            <h2>Upcoming Appointments</h2>
                        </div>
                        <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.5rem', background: '#f8f9fa', color: '#1769e0', border: '1px solid #1769e0'}} onClick={() => setActiveSection("history")}>
                            View History ??
                        </button>
                    </div>
                    {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>??</div>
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
                                            src={appt.doctor?.profilePhoto || \https://ui-avatars.com/api/?name=\&background=0d9488&color=fff\}
                                            alt={appt.doctor?.name}
                                            className="appt-doc-avatar"
                                        />
                                        <div>
                                            <h4>Dr. {appt.doctor?.name}</h4>
                                            <p className="appt-spec">{appt.doctor?.specialization}</p>
                                            {appt.doctor?.hospitalName && <p className="appt-location">?? {appt.doctor.hospitalName}</p>}
                                        </div>
                                    </div>
                                    <div className="appt-card-right">
                                        <div className="appt-meta">
                                            <span>?? {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>?? {appt.timeSlot}</span>
                                        </div>
                                        <div className={\ppt-badge status-\\}>
                                            {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* -- APPOINTMENT HISTORY PAGE -- */}
            {activeSection === "history" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
                    <div className="userHeading" style={{marginBottom:'1.5rem', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div>
                            <p>PAST BOOKINGS</p>
                            <h2>Appointment History</h2>
                        </div>
                        <button className="doctorBookBtn" style={{width:'auto', padding:'0.6rem 1.5rem', background: '#f8f9fa', color: '#1769e0', border: '1px solid #1769e0'}} onClick={() => setActiveSection("appointments")}>
                            View Upcoming ??
                        </button>
                    </div>
                    {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>??</div>
                            <p>No past appointments or history found.</p>
                        </div>
                    ) : (
                        <div className="appt-list">
                            {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).map(appt => (
                                <div key={appt._id} className="appt-card" style={{opacity: 0.8}}>
                                    <div className="appt-card-left">
                                        <img
                                            src={appt.doctor?.profilePhoto || \https://ui-avatars.com/api/?name=\&background=0d9488&color=fff\}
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
                                            <span>?? {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>?? {appt.timeSlot}</span>
                                        </div>
                                        <div className={\ppt-badge status-\\}>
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
                    <a href="#">Appointments</a>
                </div>
                <div>
                    <h4>Services</h4>'''

new_code_full = code[:idx] + new_block + code[idx2 + len('<h4>Services</h4>'):]
with open('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', 'w', encoding='utf-8') as f:
    f.write(new_code_full)
print("done")
