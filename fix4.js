const fs = require('fs');
const filePath = 'e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx';

if (fs.existsSync(filePath)) {
  let code = fs.readFileSync(filePath, 'utf8');
  const anchor = `</>\n                <div>\n                    <h4>Quick Links</h4>`;
  const newCode = `</>\n            {/* Footer */}\n            <footer className="userFooter">`;

  if (code.includes(anchor)) {
    code = code.replace(anchor, newCode);
    fs.writeFileSync(filePath, code, 'utf8');
    console.log('Fixed');
  } else {
    console.log('Target anchor not found - file already updated.');
  }
}
