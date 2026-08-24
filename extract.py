import sys

file_path = 'e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Navbar link for Doctors
content = content.replace(
    "<a href=\"#\" onClick={(e) => { e.preventDefault(); setActiveSection('home'); }}>Doctors</a>",
    "<a href=\"#\" onClick={(e) => { e.preventDefault(); setActiveSection('doctors'); }}>Doctors</a>"
)

# 2. Extract userDoctors section
start_marker = '                    {/* Doctors */}'
end_marker = '                    {/* Articles */}'

start_idx = content.find(start_marker)
end_idx = content.find(end_marker)

if start_idx == -1 or end_idx == -1:
    print('Could not find markers')
    sys.exit(1)

doctors_section = content[start_idx:end_idx]

# Remove it from home
content = content[:start_idx] + content[end_idx:]

# 3. Add it as a new page right before appointments
appointments_marker = '            {/* ── MY APPOINTMENTS PAGE (ACTIVE) ── */}'
appointments_idx = content.find(appointments_marker)

if appointments_idx == -1:
    print('Could not find appointments marker')
    sys.exit(1)

new_doctors_page = '''            {/* ── DOCTORS PAGE ── */}
            {activeSection === "doctors" && (
                <div className="userSection" style={{padding:'2rem 7%', minHeight:'60vh'}}>
''' + doctors_section + '''
                </div>
            )}

'''

content = content[:appointments_idx] + new_doctors_page + content[appointments_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print('Success')
