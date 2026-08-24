const fs = require('fs');
const filePath = 'e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx';

if (fs.existsSync(filePath)) {
  let code = fs.readFileSync(filePath, 'utf8');

  const targetStr = `</>\n                <div>\n                    <h4>Quick Links</h4>`;
  const newCode = `</>
            )}

            {/* Chatbot */}
            <button className="chat" onClick={() => alert("Hello! How can I help you?")}>💬</button>

            {/* Footer */}
            <footer className="userFooter">
                <div>
                    <h2>Medi<span>Find</span></h2>
                    <p>Your trusted doctor and hospital finding system.</p>
                </div>
                <div>
                    <h4>Quick Links</h4>`;

  if (code.includes(targetStr)) {
    code = code.replace(targetStr, newCode);
    fs.writeFileSync(filePath, code, 'utf8');
    console.log('Fixed UserDashboard UI');
  } else {
    console.log('Target string not found in UserDashboard.jsx - already up to date.');
  }
}
