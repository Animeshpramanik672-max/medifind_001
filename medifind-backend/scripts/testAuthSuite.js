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
    // Test 1: Create First Admin
    const testAdmin = await Admin.create({
      name: 'System Test Admin',
      email: adminEmail,
      password: testPassword,
      role: 'admin',
      isActive: true,
      isAccountVerified: true,
    });
    assert(testAdmin && testAdmin.role === 'admin', '1. Create first Admin in database');

    // Test 2: Attempt to create duplicate Admin with same email
    let duplicateRejected = false;
    try {
      await Admin.create({
        name: 'Duplicate Admin',
        email: adminEmail,
        password: testPassword,
        role: 'admin',
      });
    } catch {
      duplicateRejected = true;
    }
    assert(duplicateRejected, '2. Attempt to create second/duplicate Admin with identical email is rejected');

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

    console.log('\n--- TEST GROUP 1: ADMIN AUTHENTICATION ---');

    // Test 3: Admin Login with correct credentials
    const adminLoginRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(
      adminLoginRes.status === 200 && adminLoginRes.data.success && adminLoginRes.data.user.role === 'admin',
      '3. Admin login with correct credentials succeeds and returns role: admin'
    );
    const adminToken = adminLoginRes.data.token;

    // Test 4: Admin Login with wrong password
    const adminBadPassRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: 'WrongPassword999' }),
    });
    assert(adminBadPassRes.status === 401, '4. Admin login with wrong password returns 401 Unauthorized');

    // Test 5: Admin Login with unknown email
    const adminNotFoundRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'nonexistent_admin@medifind.test', password: testPassword }),
    });
    assert(adminNotFoundRes.status === 401, '5. Admin login with unknown email returns 401 Unauthorized');

    // Test 6: Disabled Admin (isActive=false) login
    testAdmin.isActive = false;
    await testAdmin.save({ validateBeforeSave: false });
    const adminDisabledRes = await request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(adminDisabledRes.status === 403, '6. Disabled Admin (isActive=false) login is rejected with 403 Forbidden');
    // Restore admin
    testAdmin.isActive = true;
    await testAdmin.save({ validateBeforeSave: false });

    // Test Admin /me endpoint
    const adminMeRes = await request('/api/admin/auth/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminMeRes.status === 200 && adminMeRes.data.user.role === 'admin', 'Admin GET /api/admin/auth/me returns valid admin data');

    // Test Admin logout endpoint
    const adminLogoutRes = await request('/api/admin/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminLogoutRes.status === 200 && adminLogoutRes.data.success, 'Admin POST /api/admin/auth/logout clears cookie and succeeds');

    console.log('\n--- TEST GROUP 2: USER & DOCTOR AUTHENTICATION ---');

    // User Login via public login
    const userLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userEmail, password: testPassword }),
    });
    assert(userLoginRes.status === 200 && userLoginRes.data.user.role === 'user', 'User login via public endpoint succeeds');
    const userToken = userLoginRes.data.token;

    // Doctor Login via public login
    const doctorLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: doctorEmail, password: testPassword }),
    });
    assert(doctorLoginRes.status === 200 && doctorLoginRes.data.user.role === 'doctor', 'Doctor login via public endpoint succeeds');
    const doctorToken = doctorLoginRes.data.token;

    // Admin attempting to login via public user/doctor login is rejected
    const adminOnPublicLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    });
    assert(
      adminOnPublicLoginRes.status === 403,
      'Admin attempting login on public endpoint receives 403 Forbidden'
    );

    console.log('\n--- TEST GROUP 3: PRIVILEGE ESCALATION & AUTHORIZATION BOUNDARIES ---');

    // Test 7: User calling Admin API -> 403
    const userOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(userOnAdminRes.status === 403, '7. User calling Admin API returns 403 Forbidden');

    // Test 8: Doctor calling Admin API -> 403
    const doctorOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert(doctorOnAdminRes.status === 403, '8. Doctor calling Admin API returns 403 Forbidden');

    // Test 9: Unauthenticated Admin API request -> 401
    const noAuthRes = await request('/api/admin/users');
    assert(noAuthRes.status === 401, '9. Unauthenticated Admin API request returns 401 Unauthorized');

    // Test 10: Forged JWT -> 401
    const tamperedToken = userToken.slice(0, -5) + 'xxxxx';
    const tamperedRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${tamperedToken}` },
    });
    assert(tamperedRes.status === 401, '10. Forged JWT signature returns 401 Unauthorized');

    // Test 11: Modified JWT payload (signed with different key or forged role) -> 401 / 403
    const fakeKeyToken = jwt.sign({ id: testUser._id, role: 'admin' }, 'fake_secret_key_123456');
    const fakeKeyRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${fakeKeyToken}` },
    });
    assert(fakeKeyRes.status === 401, '11. Modified JWT signed with foreign secret returns 401 Unauthorized');

    // Test 12: User JWT with valid secret but forged payload pointing to User ID claiming admin
    const forgedAdminToken = jwt.sign({ id: testUser._id, role: 'admin' }, getJwtSecret());
    const forgedAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${forgedAdminToken}` },
    });
    assert(
      forgedAdminRes.status === 401 || forgedAdminRes.status === 403,
      '12. JWT claiming role: admin for non-existent Admin ID in Admin collection returns 401/403'
    );

    // Test 13: Request body containing role=admin during public register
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
      '13. Request body containing role=admin defaults safely to role: "user"'
    );
    await User.deleteOne({ email: fakeAdminRegEmail });

    // Test 14: Google login attempting role=admin
    const googleAdminRes = await request('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        credential: 'mock_google_credential',
        role: 'admin',
      }),
    });
    assert(googleAdminRes.status === 403, '14. Google login attempting role=admin returns 403 Forbidden');

    // Test 15: Expired Admin session -> 401
    const expiredAdminToken = jwt.sign({ id: testAdmin._id, role: 'admin' }, getJwtSecret(), { expiresIn: '0s' });
    const expiredRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${expiredAdminToken}` },
    });
    assert(expiredRes.status === 401, '15. Expired Admin session token returns 401 Unauthorized');

    // Test 16: Admin authorized request succeeds
    const adminOnAdminRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminOnAdminRes.status === 200 && adminOnAdminRes.data.success, '16. Valid Admin token accessing Admin API returns 200 OK');

    console.log('\n--- TEST GROUP 4: DOCTOR CREDENTIAL VERIFICATION & STATUS WORKFLOW ---');

    // Doctor initial status is 'pending'
    assert(testDoctor.verificationStatus === 'pending', 'Newly registered doctor has verificationStatus: pending');

    // Admin approves doctor
    const approveRes = await request(`/api/admin/doctors/${testDoctor._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      approveRes.status === 200 && approveRes.data.doctor.verificationStatus === 'approved',
      'Admin PATCH /api/admin/doctors/:id/approve updates verificationStatus to approved'
    );

    // Admin rejects doctor
    const rejectRes = await request(`/api/admin/doctors/${testDoctor._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      rejectRes.status === 200 && rejectRes.data.doctor.verificationStatus === 'rejected',
      'Admin PATCH /api/admin/doctors/:id/reject updates verificationStatus to rejected'
    );

    // Admin suspends user
    const suspendUserRes = await request(`/api/admin/users/${testUser._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert(
      suspendUserRes.status === 200 && suspendUserRes.data.user.isActive === false,
      'Admin PATCH /api/admin/users/:id/status successfully deactivates user'
    );

    // Suspended user cannot login or access protected routes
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
