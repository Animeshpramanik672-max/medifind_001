const fs = require('fs');
const filePath = 'e:/doctor_finding/medifind-backend/controllers/authController.js';

if (fs.existsSync(filePath)) {
  let code = fs.readFileSync(filePath, 'utf8');

  const anchorBefore = 'const { currentPassword, newPassword } = req.body;';
  const anchorAfter = 'console.log("req.body:", req.body);';

  const chunk = `
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required.' });
    }

    const account = req.user.role === 'doctor' 
      ? await Doctor.findById(req.user._id).select('+password') 
      : await User.findById(req.user._id).select('+password');

    const isMatch = await account.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect current password.' });
    }

    account.password = newPassword;
    await account.save();

    return res.json({ success: true, message: 'Password changed successfully.' });
  `;

  const startIndex = code.indexOf(anchorBefore) + anchorBefore.length;
  const endIndex = code.indexOf(anchorAfter);

  if (startIndex > -1 && endIndex > -1) {
    const newCode = code.slice(0, startIndex) + '\n' + chunk + '\n  ' + code.slice(endIndex);
    fs.writeFileSync(filePath, newCode, 'utf8');
    console.log("Fixed successfully");
  } else {
    console.log("File already updated or anchors not found");
  }
}
