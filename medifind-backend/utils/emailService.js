const { transporter } = require('../config/mailer');
const { getClientBaseUrl } = require('../utils/urlHelpers');

const FROM = `"${process.env.SMTP_FROM_NAME || 'MediFind'}" <${process.env.SMTP_FROM_EMAIL || 'no-reply@medifind.com'}>`;

// ─── HTML Email Templates ──────────────────────────────────────

const emailWrapper = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>MediFind</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    .wrapper { max-width: 560px; margin: 32px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%); padding: 32px 40px; text-align: center; }
    .header-logo { display: inline-flex; align-items: center; gap: 10px; }
    .header-logo-icon { width: 40px; height: 40px; background: rgba(255,255,255,0.15); border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; }
    .header h1 { color: #fff; font-size: 22px; font-weight: 700; margin-top: 12px; }
    .header p { color: rgba(255,255,255,0.8); font-size: 13px; margin-top: 4px; }
    .body { padding: 36px 40px; }
    .greeting { font-size: 16px; color: #1E293B; font-weight: 600; margin-bottom: 12px; }
    .text { font-size: 14px; color: #64748B; line-height: 1.7; margin-bottom: 20px; }
    .otp-box { background: #EFF6FF; border: 2px dashed #BFDBFE; border-radius: 12px; text-align: center; padding: 24px; margin: 24px 0; }
    .otp-code { font-size: 40px; font-weight: 800; color: #1D4ED8; letter-spacing: 14px; font-family: 'Courier New', monospace; }
    .otp-label { font-size: 12px; color: #94A3B8; margin-top: 8px; }
    .expiry-badge { display: inline-block; background: #FEF3C7; color: #92400E; border-radius: 20px; padding: 4px 14px; font-size: 12px; font-weight: 600; margin-bottom: 20px; }
    .warning { background: #FFF7ED; border-left: 4px solid #F97316; border-radius: 8px; padding: 12px 16px; font-size: 13px; color: #9A3412; margin: 16px 0; }
    .btn { display: block; background: #2563EB; color: #fff; text-decoration: none; text-align: center; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; margin: 24px 0; }
    .divider { border: none; border-top: 1px solid #E2E8F0; margin: 28px 0; }
    .footer { background: #F8FAFC; padding: 20px 40px; text-align: center; border-top: 1px solid #E2E8F0; }
    .footer p { font-size: 12px; color: #94A3B8; line-height: 1.6; }
    .footer a { color: #2563EB; text-decoration: none; }
    .success-icon { font-size: 48px; text-align: center; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="header-logo">
        <div class="header-logo-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </div>
      </div>
      <h1>MediFind</h1>
      <p>Find Care. Feel Better.</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>This email was sent by MediFind. If you didn't request this, please ignore it.<br/>
      &copy; ${new Date().getFullYear()} MediFind. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

// ─── Email Senders ─────────────────────────────────────────────

/**
 * Send account verification OTP
 */
const sendVerificationEmail = async ({ email, name, otp }) => {
  const html = emailWrapper(`
    <p class="greeting">Hello, ${name}! 👋</p>
    <p class="text">Thank you for creating your MediFind account. To complete your registration, please use the verification code below:</p>
    <div class="otp-box">
      <div class="otp-code">${otp}</div>
      <div class="otp-label">Your 6-digit verification code</div>
    </div>
    <div class="expiry-badge">⏱ Expires in ${process.env.OTP_EXPIRY_MINUTES || 15} minutes</div>
    <p class="text">Enter this code on the verification page to activate your account.</p>
    <div class="warning">
      <strong>Security Note:</strong> Never share this code with anyone. MediFind will never ask for your OTP via phone or chat.
    </div>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '✉️ Verify Your MediFind Account',
    html,
  });
};

/**
 * Send forgot password OTP
 */
const sendForgotPasswordEmail = async ({ email, name, otp }) => {
  const html = emailWrapper(`
    <p class="greeting">Hello, ${name}!</p>
    <p class="text">We received a request to reset the password for your MediFind account. Use the code below to proceed:</p>
    <div class="otp-box">
      <div class="otp-code">${otp}</div>
      <div class="otp-label">Password reset verification code</div>
    </div>
    <div class="expiry-badge">⏱ Expires in ${process.env.OTP_EXPIRY_MINUTES || 15} minutes</div>
    <div class="warning">
      <strong>Didn't request this?</strong> If you did not request a password reset, you can safely ignore this email. Your password will not be changed.
    </div>
    <p class="text">For security, this code will expire after ${process.env.OTP_EXPIRY_MINUTES || 15} minutes.</p>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '🔐 Reset Your MediFind Password',
    html,
  });
};

/**
 * Send password changed confirmation
 */
const sendPasswordChangedEmail = async ({ email, name }) => {
  const html = emailWrapper(`
    <div class="success-icon">🎉</div>
    <p class="greeting">Password Changed Successfully!</p>
    <p class="text">Hello ${name}, your MediFind account password has been changed successfully.</p>
    <hr class="divider"/>
    <p class="text">If you made this change, no further action is needed.</p>
    <div class="warning">
      <strong>Wasn't you?</strong> If you did not change your password, please contact us immediately and reset your password.
    </div>
    <a href="${getClientBaseUrl()}/login" class="btn">Go to Login →</a>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '✅ Your MediFind Password Was Changed',
    html,
  });
};

/**
 * Send welcome email after verification
 */
const sendWelcomeEmail = async ({ email, name }) => {
  const html = emailWrapper(`
    <div class="success-icon">🏥</div>
    <p class="greeting">Welcome to MediFind, ${name}!</p>
    <p class="text">Your account is now verified and active. You can now:</p>
    <ul style="color:#64748B; font-size:14px; line-height:2; margin: 12px 0 20px 20px;">
      <li>📅 Book appointments with doctors</li>
      <li>🏥 Find hospitals near you</li>
      <li>🚑 Access emergency support</li>
      <li>💊 Get health information</li>
    </ul>
    <a href="${getClientBaseUrl()}/login" class="btn">Login to Your Account →</a>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '🎉 Welcome to MediFind!',
    html,
  });
};

/**
 * Send hospital approval notification email
 */
const sendHospitalApprovalEmail = async ({ email, hospitalName }) => {
  const html = emailWrapper(`
    <div class="success-icon">🏥</div>
    <p class="greeting">Congratulations, ${hospitalName}!</p>
    <p class="text">Your hospital registration and credentials have been <strong>approved</strong> by the MediFind administration team.</p>
    <div class="otp-box" style="background:#F0FDF4;border-color:#86EFAC;">
      <div style="color:#16A34A;font-size:18px;font-weight:700;">Account Verified & Approved</div>
      <div class="otp-label" style="color:#15803D;">You can now log in and manage your hospital dashboard.</div>
    </div>
    <a href="${getClientBaseUrl()}/login" class="btn" style="background:#16A34A;">Access Hospital Dashboard →</a>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '🏥 MediFind - Hospital Account Approved',
    html,
  });
};

/**
 * Send hospital rejection notification email
 */
const sendHospitalRejectionEmail = async ({ email, hospitalName, reason }) => {
  const html = emailWrapper(`
    <p class="greeting">Notice Regarding Your Hospital Application</p>
    <p class="text">Dear Administrator of <strong>${hospitalName}</strong>,</p>
    <p class="text">Thank you for submitting your registration to MediFind. After reviewing your submitted documents and credentials, we were unable to approve your hospital account at this time.</p>
    <div class="warning">
      <strong>Reason/Details:</strong> ${reason || 'License or accreditation document could not be verified. Please contact administrative support.'}
    </div>
    <p class="text">If you believe this is an error or would like to submit updated documentation, please contact our support team at <a href="mailto:support@medifind.com">support@medifind.com</a>.</p>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: '⚠️ MediFind - Hospital Application Update',
    html,
  });
};

/**
 * Send appointment confirmation slip email to patient
 */
const sendAppointmentConfirmedEmail = async ({
  email,
  patientName,
  doctorName,
  specialization,
  date,
  timeSlot,
  fee,
  hospitalName,
  clinicAddress,
  referenceId,
}) => {
  const html = emailWrapper(`
    <div class="success-icon">✅</div>
    <p class="greeting">Appointment Confirmed, ${patientName}!</p>
    <p class="text">Great news! Dr. <strong>${doctorName}</strong> has confirmed and approved your medical consultation appointment.</p>
    
    <div style="background:#F0FDF4;border:2px solid #86EFAC;border-radius:12px;padding:20px;margin:20px 0;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed #86EFAC;padding-bottom:12px;margin-bottom:14px;">
        <span style="font-size:12px;font-weight:700;color:#16A34A;text-transform:uppercase;letter-spacing:1px;">Official Consultation Pass</span>
        <span style="font-size:12px;font-weight:700;color:#15803D;background:#DCFCE7;padding:3px 8px;border-radius:6px;">REF: ${referenceId}</span>
      </div>

      <table style="width:100%;font-size:14px;border-collapse:collapse;color:#1E293B;">
        <tr>
          <td style="padding:6px 0;color:#64748B;">Doctor:</td>
          <td style="padding:6px 0;font-weight:700;text-align:right;">Dr. ${doctorName} (${specialization})</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#64748B;">Date:</td>
          <td style="padding:6px 0;font-weight:700;text-align:right;">${date}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#64748B;">Time Slot:</td>
          <td style="padding:6px 0;font-weight:700;text-align:right;color:#0284C7;">${timeSlot}</td>
        </tr>
        ${fee ? `<tr>
          <td style="padding:6px 0;color:#64748B;">Consultation Fee:</td>
          <td style="padding:6px 0;font-weight:700;text-align:right;">₹${fee}</td>
        </tr>` : ''}
        ${hospitalName ? `<tr>
          <td style="padding:6px 0;color:#64748B;">Hospital / Facility:</td>
          <td style="padding:6px 0;font-weight:600;text-align:right;">${hospitalName}</td>
        </tr>` : ''}
        ${clinicAddress ? `<tr>
          <td style="padding:6px 0;color:#64748B;">Location / Address:</td>
          <td style="padding:6px 0;font-weight:600;text-align:right;">${clinicAddress}</td>
        </tr>` : ''}
      </table>
    </div>

    <div class="warning" style="background:#EFF6FF;border-left-color:#3B82F6;color:#1E40AF;">
      <strong>Consultation Guidelines:</strong> Please arrive 10-15 minutes prior to your scheduled time slot and bring any previous prescriptions or lab reports.
    </div>

    <a href="${getClientBaseUrl()}/login" class="btn" style="background:#0284C7;">View Digital Slip in Dashboard →</a>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `✅ Appointment Confirmed with Dr. ${doctorName} [Ref: ${referenceId}]`,
    html,
  });
};

module.exports = {
  sendVerificationEmail,
  sendForgotPasswordEmail,
  sendPasswordResetEmail: sendForgotPasswordEmail,
  sendPasswordChangedEmail,
  sendWelcomeEmail,
  sendHospitalApprovalEmail,
  sendHospitalRejectionEmail,
  sendAppointmentConfirmedEmail,
};

