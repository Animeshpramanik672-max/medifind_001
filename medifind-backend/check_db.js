require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://animeshpramanik719_db_user:animesh779768@cluster0.w8f673t.mongodb.net/medifind?appName=Cluster0')
  .then(async () => {
    const doctors = await Doctor.find({});
    console.log('Doctors in DB:');
    doctors.forEach(d => {
      console.log('- ' + d.name + ': profilePhoto=' + d.profilePhoto + ', isProfileComplete=' + d.isProfileComplete);
    });
    process.exit(0);
  });
