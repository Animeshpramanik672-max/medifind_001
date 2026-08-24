const fs = require('fs');
let code = fs.readFileSync('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', 'utf8');
const anchor = '</>\\n                <div>\\n                    <h4>Quick Links</h4>';
if (code.includes(anchor)) {
    code = code.replace(anchor, newCode);
    fs.writeFileSync('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', code);
    console.log('Fixed');
} else { console.log('not found'); }
