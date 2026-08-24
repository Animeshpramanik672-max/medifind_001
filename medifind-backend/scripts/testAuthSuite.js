const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const Admin = require('../models/Admin');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { generateToken, getJwtSecret } = require('../utils/authHelpers');

const app = require('../server');
const http = require('http');

let server;
const PORT = 4001;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data, headers: response.headers };
}

let passedCount = 0;
let totalCount = 0;

function assert(condition, testName, extraInfo = '') {
  totalCount++;
  if (condition) {
    passedCount++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (extraInfo) console.error(`     Details: ${JSON.stringify(extraInfo)}`);
  }
}

async function runTests() {
  console.log('\n======================================================');
  console.log('    MediFind Complete Security & Auth Test Suite    ');
  console.log('======================================================\n');

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    server = app.listen(PORT);
    await new Promise((r) => setTimeout(r, 1000));

    const testTimestamp = Date.now();
    const adminEmail = `test_admin_${testTimestamp}@medifind.test`;
    const userEmail = `test_user_${testTimestamp}@medifind.test`;
    const doctorEmail = `test_doctor_${testTimestamp}@medifind.test`;
    const testPassword = 'Password123!';

    // ── 1. Create Test Admin, User, and Doctor in Database ──
    const testAdmin = await Admin.create({
      name: 'System Test Admin',
      email: adminEmail,
      password: testPassword,
      role: 'admin',
      isActive: true,
      isAccountVerified: true,
    });

    const testUser = await User.create({
      name: 'Test Patient',
      email: userEmail,
      password: testPassword,
      role: 'user',
      isActive: true,
      isAccountVerified: true,
    });

    const testDoctor = await Doctor.create({
      name: 'Test Physician',
      email: doctorEmail,
      password: testPassword,
      role: 'doctor',
      verificationStatus: 'pending',
      isActive: true,
      isAccountVerified: true,
    });

    console.log('--- TEST GROUP 1: ADMIN AUTHENTICATION ---');

    // 1.1 Admin Login with correct credentials
    const adminLoginRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(
      adminLoginRes.status === 200 && adminLoginRes.data.success && adminLoginRes.data.user.role === 'admin',
      'Admin login with valid credentials succeeds and returns role: admin'
    );
    const adminToken = adminLoginRes.data.token;

    // 1.2 Admin Login with invalid password
    const adminBadPassRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: 'WrongPassword999' }),
    });
    assert(adminBadPassRes.status === 401, 'Admin login with invalid password returns 401 Unauthorized');

    // 1.3 Admin Login with nonexistent email
    const adminNotFoundRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'nonexistent_admin@medifind.test', password: testPassword }),
    });
    assert(adminNotFoundRes.status === 401, 'Admin login with nonexistent email returns 401 Unauthorized');

    // 1.4 Admin with isActive = false cannot login
    testAdmin.isActive = false;
    await testAdmin.save({ validateBeforeSave: false });
    const adminDisabledRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(adminDisabledRes.status === 403, 'Disabled Admin (isActive=false) login is rejected with 403 Forbidden');
    // Restore admin
    testAdmin.isActive = true;
    await testAdmin.save({ validateBeforeSave: false });

    console.log('\n--- TEST GROUP 2: USER & DOCTOR AUTHENTICATION ---');

    // 2.1 User Login via public login
    const userLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userEmail, password: testPassword }),
    });
    assert(userLoginRes.status === 200 && userLoginRes.data.user.role === 'user', 'User login via public endpoint succeeds');
    const userToken = userLoginRes.data.token;

    // 2.2 Doctor Login via public login
    const doctorLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: doctorEmail, password: testPassword }),
    });
    assert(doctorLoginRes.status === 200 && doctorLoginRes.data.user.role === 'doctor', 'Doctor login via public endpoint succeeds');
    const doctorToken = doctorLoginRes.data.token;

    // 2.3 Admin attempting to login via public user/doctor login is rejected
    const adminOnPublicLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(
      adminOnPublicLoginRes.status === 403,
      'Admin attempting login on public endpoint receives 403 Forbidden'
    );

    console.log('\n--- TEST GROUP 3: PRIVILEGE ESCALATION & AUTHORIZATION BOUNDARIES ---');

    // 3.1 Unauthenticated request to Admin API -> 401
    const noAuthRes = await request('/api/admin/users');
    assert(noAuthRes.status === 401, 'Unauthenticated request to GET /api/admin/users returns 401');

    // 3.2 User token attempting to access Admin API -> 403
    const userOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(userOnAdminRes.status === 403, 'User token accessing GET /api/admin/users returns 403 Forbidden');

    // 3.3 Doctor token attempting to access Admin API -> 403
    const doctorOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert(doctorOnAdminRes.status === 403, 'Doctor token accessing GET /api/admin/users returns 403 Forbidden');

    // 3.4 Admin token accessing Admin API -> 200
    const adminOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminOnAdminRes.status === 200 && adminOnAdminRes.data.success, 'Admin token accessing GET /api/admin/users returns 200 OK');

    // 3.5 Admin GET /api/admin/stats -> 200
    const statsRes = await request('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(statsRes.status === 200 && statsRes.data.stats.users.total >= 1, 'Admin GET /api/admin/stats returns valid aggregate metrics');

    // 3.6 Tampered JWT -> 401
    const tamperedToken = userToken.slice(0, -5) + 'xxxxx';
    const tamperedRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${tamperedToken}` },
    });
    assert(tamperedRes.status === 401, 'Tampered/Forged JWT returns 401 Unauthorized');

    console.log('\n--- TEST GROUP 4: REGISTRATION & GOOGLE AUTH HARDENING ---');

    // 4.1 Public registration cannot set role: admin
    const fakeAdminRegEmail = `fake_admin_${testTimestamp}@medifind.test`;
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Hacker',
        email: fakeAdminRegEmail,
        password: testPassword,
        role: 'admin',
      }),
    });
    assert(
      regRes.status === 201 && regRes.data.user.role === 'user',
      'Public register with body { role: "admin" } safely defaults to role: "user"'
    );
    await User.deleteOne({ email: fakeAdminRegEmail });

    // 4.2 Google login with role: 'admin' is blocked
    const googleAdminRes = await request('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        credential: 'mock_google_credential',
        role: 'admin',
      }),
    });
    assert(googleAdminRes.status === 403, 'Google OAuth request with role: "admin" returns 403 Forbidden');

    console.log('\n--- TEST GROUP 5: DOCTOR CREDENTIAL VERIFICATION & STATUS WORKFLOW ---');

    // 5.1 Doctor initial status is 'pending'
    assert(testDoctor.verificationStatus === 'pending', 'Newly registered doctor has verificationStatus: pending');

    // 5.2 Admin approves doctor
    const approveRes = await request(`/api/admin/doctors/${testDoctor._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      approveRes.status === 200 && approveRes.data.doctor.verificationStatus === 'approved',
      'Admin PATCH /api/admin/doctors/:id/approve updates verificationStatus to approved'
    );

    // 5.3 Admin rejects doctor
    const rejectRes = await request(`/api/admin/doctors/${testDoctor._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      rejectRes.status === 200 && rejectRes.data.doctor.verificationStatus === 'rejected',
      'Admin PATCH /api/admin/doctors/:id/reject updates verificationStatus to rejected'
    );

    // 5.4 Admin suspends user
    const suspendUserRes = await request(`/api/admin/users/${testUser._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert(
      suspendUserRes.status === 200 && suspendUserRes.data.user.isActive === false,
      'Admin PATCH /api/admin/users/:id/status successfully deactivates user'
    );

    // 5.5 Suspended user cannot login or access protected routes
    const suspendedLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userEmail, password: testPassword }),
    });
    assert(suspendedLoginRes.status === 403, 'Suspended user login attempt is blocked with 403 Forbidden');

    const suspendedApiRes = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(suspendedApiRes.status === 403, 'Existing token of deactivated user is blocked with 403 Forbidden');

    // Clean up test records
    await Admin.deleteOne({ _id: testAdmin._id });
    await User.deleteOne({ _id: testUser._id });
    await Doctor.deleteOne({ _id: testDoctor._id });

    console.log('\n======================================================');
    console.log(`    Test Results: ${passedCount} / ${totalCount} PASSED (${Math.round((passedCount / totalCount) * 100)}%)`);
    console.log('======================================================\n');
  } catch (err) {
    console.error('💥 Test suite execution error:', err);
  } finally {
    if (server) server.close();
    await mongoose.disconnect();
    process.exit(passedCount === totalCount ? 0 : 1);
  }
}

runTests();
