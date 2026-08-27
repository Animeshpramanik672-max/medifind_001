require('dotenv').config();

// ─── Environment Integrity Checks ──────────────────────────────
if (!process.env.JWT_SECRET) {
  console.error('💥 FATAL ERROR: JWT_SECRET environment variable is missing.');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('💥 FATAL ERROR: MONGODB_URI environment variable is missing.');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { verifyMailer } = require('./config/mailer');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Route Handlers
const authRoutes = require('./routes/authRoutes');
const hospitalAuthRoutes = require('./routes/hospitalAuthRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminRoutes = require('./routes/adminRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const aiRoutes = require('./routes/aiRoutes');


// ─── Connect Database ──────────────────────────────────────────
connectDB();
verifyMailer();

// ─── App Setup ─────────────────────────────────────────────────
const app = express();

// ─── CORS 
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'https://localhost:5173',
  'http://localhost:5173',
  'https://127.0.0.1:5173',
  'http://127.0.0.1:5173',
  'https://localhost:3000',
  'http://localhost:3000',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Body Parsers ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── Request Logger ────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Health Check ──────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🏥 MediFind API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV,
  });
});

// ─── Static Files (Uploads) ────────────────────────────────────
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// ─── Routes ────────────────────────────────────────────────────
// Public & User/Doctor Authentication
app.use('/api/auth', authRoutes);

// Hospital Authentication & Management
app.use('/api/hospital', hospitalAuthRoutes);
app.use('/api/hospitals', hospitalRoutes);


// Admin Dedicated Authentication & Management
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin', adminRoutes);

// Appointments & Schedules
app.use('/api/appointments', appointmentRoutes);
app.use('/api/schedules', scheduleRoutes);

// AI Chat
app.use('/api/ai', aiRoutes);

// ─── Error Handling ────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ──────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`\n🚀 MediFind Server running`);
    console.log(`   Mode    : ${process.env.NODE_ENV}`);
    console.log(`   Port    : ${PORT}`);
    console.log(`   API     : http://localhost:${PORT}/api`);
    console.log(`   Admin   : http://localhost:${PORT}/api/admin`);
    console.log(`   Health  : http://localhost:${PORT}/api/health\n`);
  });

  // Graceful shutdown
  process.on('unhandledRejection', (err) => {
    console.error('💥 Unhandled Rejection:', err.message);
    server.close(() => process.exit(1));
  });

  process.on('uncaughtException', (err) => {
    console.error('💥 Uncaught Exception:', err.message);
    process.exit(1);
  });
}

module.exports = app;
