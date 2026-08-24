#!/usr/bin/env node
const path = require('path');
const dotenv = require('dotenv');

// Load environment from .env
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const readline = require('readline');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

const promptQuestion = (rl, query) => {
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      resolve(answer.trim());
    });
  });
};

const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

const validatePassword = (password) => {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
};

// Parse command line arguments if provided: --name, --email, --password
const parseArgs = () => {
  const args = process.argv.slice(2);
  const parsed = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--name' && args[i + 1]) {
      parsed.name = args[++i];
    } else if (args[i] === '--email' && args[i + 1]) {
      parsed.email = args[++i];
    } else if (args[i] === '--password' && args[i + 1]) {
      parsed.password = args[++i];
    }
  }
  return parsed;
};

async function createAdmin() {
  console.log('\n=============================================');
  console.log('       MediFind Admin Provisioning CLI       ');
  console.log('=============================================\n');

  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is not set in environment.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database.');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  }

  const cliArgs = parseArgs();
  let name = cliArgs.name;
  let email = cliArgs.email;
  let password = cliArgs.password;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    if (!name) {
      while (!name || name.length < 2) {
        name = await promptQuestion(rl, 'Enter Admin Name: ');
        if (!name || name.length < 2) {
          console.log('⚠️  Name must be at least 2 characters.');
        }
      }
    }

    if (!email) {
      while (!email || !validateEmail(email)) {
        email = await promptQuestion(rl, 'Enter Admin Email: ');
        if (!validateEmail(email)) {
          console.log('⚠️  Please enter a valid email address.');
        }
      }
    }
    email = email.toLowerCase().trim();

    // Check if email is already taken in any collection
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      console.error(`\n❌ Error: An Admin account with email "${email}" already exists.`);
      await mongoose.disconnect();
      rl.close();
      process.exit(1);
    }

    const existingUser = await User.findOne({ email });
    const existingDoctor = await Doctor.findOne({ email });
    if (existingUser || existingDoctor) {
      console.warn(`\n⚠️  Notice: An account with email "${email}" already exists in ${existingDoctor ? 'Doctor' : 'User'} collection.`);
      const proceed = await promptQuestion(rl, 'Create separate admin account with this email? (y/N): ');
      if (proceed.toLowerCase() !== 'y') {
        console.log('Aborted.');
        await mongoose.disconnect();
        rl.close();
        process.exit(0);
      }
    }

    if (!password) {
      while (true) {
        password = await promptQuestion(rl, 'Enter Admin Password (min 8 characters): ');
        const passErr = validatePassword(password);
        if (passErr) {
          console.log(`⚠️  ${passErr}`);
          continue;
        }

        const confirmPass = await promptQuestion(rl, 'Confirm Admin Password: ');
        if (password !== confirmPass) {
          console.log('⚠️  Passwords do not match. Please try again.');
          continue;
        }
        break;
      }
    } else {
      const passErr = validatePassword(password);
      if (passErr) {
        console.error(`\n❌ Error: ${passErr}`);
        await mongoose.disconnect();
        rl.close();
        process.exit(1);
      }
    }

    // Create Admin
    const admin = await Admin.create({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
      isAccountVerified: true,
    });

    console.log('\n=============================================');
    console.log('   🎉 Admin Account Created Successfully!   ');
    console.log('=============================================');
    console.log(`   ID        : ${admin._id}`);
    console.log(`   Name      : ${admin.name}`);
    console.log(`   Email     : ${admin.email}`);
    console.log(`   Role      : ${admin.role}`);
    console.log(`   Status    : Active`);
    console.log(`   Created At: ${admin.createdAt.toISOString()}`);
    console.log('=============================================\n');

  } catch (err) {
    console.error('\n❌ Failed to create admin:', err.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createAdmin();
