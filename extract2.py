import sys

file_path = 'e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Navbar link for Hospitals
content = content.replace(
    "setActiveSection('home'); }}>Hospitals</a>",
    "setActiveSection('hospitals'); }}>Hospitals</a>"
)

# 2. Extract userHospitals section
start_marker = '                    {/* Hospitals */}'
start_idx = content.find(start_marker)
if start_idx == -1:
    print('start not found')
    sys.exit(1)

# we need to find the end of the hospitals section. It ends right before the closing div of doctors page.
end_idx = content.find('                </div>\n            )}\n\n            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}', start_idx)
if end_idx == -1:
    # Try finding the Windows line endings \r\n
    end_idx = content.find('                </div>\n            )}\r\n\r\n            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}', start_idx)
    if end_idx == -1:
        # Just find the exact closing tag of the doctors page
        end_idx = content.find('                </div>', start_idx)

if end_idx == -1:
    print('end not found')
    sys.exit(1)

hospitals_section = content[start_idx:end_idx]

# Remove it from doctors page
content = content[:start_idx] + content[end_idx:]

# 3. Add it as a new page right before appointments
appointments_idx = content.find('            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}')

new_hospitals_page = '''            {/* ── HOSPITALS PAGE ── */}
            {activeSection === "hospitals" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
''' + hospitals_section + '''
                </div>
            )}

'''

content = content[:appointments_idx] + new_hospitals_page + content[appointments_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Success')
