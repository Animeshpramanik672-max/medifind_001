const fs = require('fs');

const filePath = 'e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx';

if (fs.existsSync(filePath)) {
  let code = fs.readFileSync(filePath, 'utf8');
  const target = `</>\n                <div>\n                    <h4>Quick Links</h4>`;
  const newCode = `</>
            )}

            {/* Chatbot */}

            {/* -- MY PROFILE PAGE -- */}
                    <UserProfileForm onSuccess={handleProfileSave} existingProfile={user || {}} />
                </div>
            )}

            {/* -- MY APPOINTMENTS PAGE (ACTIVE) -- */}
                        <div>
                            <p>MY BOOKINGS</p>
                            <h2>Upcoming Appointments</h2>
                        </div>
                            View History
                        </button>
                    </div>
                    {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>📅</div>
                            <p>No upcoming appointments. Book one from the Doctors section!</p>
                        </div>
                    ) : (
                            {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0)).map(appt => (
                                        <img
                                            src={appt.doctor?.profilePhoto || "https://ui-avatars.com/api/?name=Dr&background=0d9488&color=fff"}
                                            alt={appt.doctor?.name}
                                        />
                                        <div>
                                            <h4>Dr. {appt.doctor?.name}</h4>
                                        </div>
                                    </div>
                                            <span>📅 {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>🕒 {appt.timeSlot}</span>
                                        </div>
                                        <div className="appt-badge">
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
                        <div>
                            <p>PAST BOOKINGS</p>
                            <h2>Appointment History</h2>
                        </div>
                            View Upcoming
                        </button>
                    </div>
                    {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).length === 0 ? (
                        <div style={{textAlign:'center',padding:'3rem',color:'#94a3b8'}}>
                            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>🕒</div>
                            <p>No past appointments or history found.</p>
                        </div>
                    ) : (
                            {appointments.filter(a => !((a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= new Date().setHours(0,0,0,0))).map(appt => (
                                        <img
                                            src={appt.doctor?.profilePhoto || "https://ui-avatars.com/api/?name=Dr&background=0d9488&color=fff"}
                                            alt={appt.doctor?.name}
                                            style={{filter: 'grayscale(0.5)'}}
                                        />
                                        <div>
                                            <h4>Dr. {appt.doctor?.name}</h4>
                                        </div>
                                    </div>
                                            <span>📅 {new Date(appt.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                                            <span>🕒 {appt.timeSlot}</span>
                                        </div>
                                        <div className="appt-badge">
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
                <div>
                    <h2>Medi<span>Find</span></h2>
                    <p>Your trusted doctor and hospital finding system.</p>
                </div>
                <div>
                    <h4>Quick Links</h4>`;

  if (code.includes(target)) {
    code = code.replace(target, newCode);
    fs.writeFileSync(filePath, code, 'utf8');
    console.log('Successfully updated UserDashboard.jsx');
  } else {
    console.log('Target snippet not found in UserDashboard.jsx - file already in desired state.');
  }
}
