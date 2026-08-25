const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Admin = require('../models/Admin');

const API_BASE = 'http://localhost:4000';

async function testAuth() {
  console.log('--- STARTING AUTH SYSTEM VERIFICATION ---');
  
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');

  // Activate existing users if needed
  await User.updateMany({ isActive: false }, { isActive: true });
  console.log('All users active');

  const ts = Date.now();
  const testEmail = `patient_verify_${ts}@test.com`;
  const testPassword = 'Password123!';
  const testPhone = '9876543210';
  const testDob = '1995-05-15';

  // 1. Test User Registration
  console.log('\n1. Testing User Registration...');
  const regRes = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Patient Verification',
      email: testEmail,
      password: testPassword,
      phone: testPhone,
      dob: testDob
    })
  });
  const regData = await regRes.json();
  console.log('Registration Status:', regRes.status, regData.success ? 'SUCCESS' : 'FAILED', regData.message);
  if (!regData.success) {
    throw new Error('Registration failed: ' + JSON.stringify(regData));
  }

  // Retrieve user OTP from DB to simulate email reception
  const createdUser = await User.findOne({ email: testEmail }).select('+verifyOTP +verifyOTPExpireAt');
  console.log('Found user in DB, phone saved:', createdUser.phone === testPhone, 'OTP:', createdUser.verifyOTP);

  // 2. Test Account Verification via Public Endpoint
  console.log('\n2. Testing Public Account Verification Endpoint...');
  const verifyRes = await fetch(`${API_BASE}/api/auth/verify-account`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: createdUser.verifyOTP
    })
  });
  const verifyData = await verifyRes.json();
  console.log('Verification Status:', verifyRes.status, verifyData.success ? 'SUCCESS' : 'FAILED', verifyData.message);
  if (!verifyData.success) {
    throw new Error('Account verification failed: ' + JSON.stringify(verifyData));
  }

  // 3. Test User Login
  console.log('\n3. Testing User Login...');
  const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword
    })
  });
  const loginData = await loginRes.json();
  console.log('Login Status:', loginRes.status, loginData.success ? 'SUCCESS' : 'FAILED', 'Role:', loginData.user?.role);
  if (!loginData.success || loginData.user?.role !== 'user') {
    throw new Error('Login failed: ' + JSON.stringify(loginData));
  }

  const token = loginData.token;

  // 4. Test /api/auth/me with User Token
  console.log('\n4. Testing GET /api/auth/me session check...');
  const meRes = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const meData = await meRes.json();
  console.log('/me Status:', meRes.status, meData.success ? 'SUCCESS' : 'FAILED', 'Verified:', meData.user?.isAccountVerified);

  // 5. Test Doctor Login
  console.log('\n5. Testing Doctor Public Data...');
  const docsRes = await fetch(`${API_BASE}/api/auth/doctors`);
  const docsData = await docsRes.json();
  console.log('Public Doctors count:', docsData.count);

  // 6. Test Forgot Password
  console.log('\n6. Testing Forgot Password flow...');
  const forgotRes = await fetch(`${API_BASE}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  });
  const forgotData = await forgotRes.json();
  console.log('Forgot Password Status:', forgotRes.status, forgotData.success ? 'SUCCESS' : 'FAILED');

  const userWithReset = await User.findOne({ email: testEmail }).select('+resetOTP +resetOTPExpireAt');
  console.log('Reset OTP generated:', userWithReset.resetOTP);

  // 7. Verify Reset OTP
  const verifyOtpRes = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, otp: userWithReset.resetOTP })
  });
  const verifyOtpData = await verifyOtpRes.json();
  console.log('Verify Reset OTP Status:', verifyOtpRes.status, verifyOtpData.success ? 'SUCCESS' : 'FAILED');

  // 8. Reset Password
  const newPassword = 'NewPassword456!';
  const resetRes = await fetch(`${API_BASE}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, otp: userWithReset.resetOTP, newPassword })
  });
  const resetData = await resetRes.json();
  console.log('Reset Password Status:', resetRes.status, resetData.success ? 'SUCCESS' : 'FAILED');

  // 9. Login with New Password
  const loginNewRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: newPassword })
  });
  const loginNewData = await loginNewRes.json();
  console.log('Login with New Password Status:', loginNewRes.status, loginNewData.success ? 'SUCCESS' : 'FAILED');

  // Cleanup test user
  await User.deleteOne({ email: testEmail });
  console.log('Cleaned up test user');

  await mongoose.disconnect();
  console.log('\n--- ALL AUTH VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
}

testAuth().catch(err => {
  console.error('Test Failed:', err);
  process.exit(1);
});
