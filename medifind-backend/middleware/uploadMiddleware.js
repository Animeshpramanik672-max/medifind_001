const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const photoDir = path.join(uploadsDir, 'photos');
const docsDir  = path.join(uploadsDir, 'documents');
if (!fs.existsSync(photoDir)) fs.mkdirSync(photoDir, { recursive: true });
if (!fs.existsSync(docsDir))  fs.mkdirSync(docsDir,  { recursive: true });

// ─── Storage for profile photos ────────────────────────────────
const photoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, photoDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname));
  },
});

const photoFilter = (_req, file, cb) => {
  if (/image\/(jpeg|jpg|png|webp)/.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG or WebP images are allowed for profile photos.'), false);
  }
};

// ─── Storage for documents ─────────────────────────────────────
const docStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, docsDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname));
  },
});

const docFilter = (_req, file, cb) => {
  const allowed = [
    'image/jpeg', 'image/jpg', 'image/png',
    'application/pdf',
  ];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, JPEG or PNG files are allowed for documents.'), false);
  }
};

// ─── Upload handlers ───────────────────────────────────────────
// Single profile photo (field name: "profilePhoto")
const uploadPhoto = multer({
  storage: photoStorage,
  fileFilter: photoFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
}).single('profilePhoto');

// License document (field name: "licenseDocument") + extra docs (field name: "documents")
const uploadDocs = multer({
  storage: docStorage,
  fileFilter: docFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
}).fields([
  { name: 'licenseDocument', maxCount: 1 },
  { name: 'documents',       maxCount: 5 },
]);

// Combined: profile photo + all docs in one request
const uploadProfileFiles = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => {
      const isPhoto = file.fieldname === 'profilePhoto';
      cb(null, isPhoto ? photoDir : docsDir);
    },
    filename: (_req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
      cb(null, unique + path.extname(file.originalname));
    },
  }),
  fileFilter: (_req, file, cb) => {
    const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const docTypes   = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (file.fieldname === 'profilePhoto' && imageTypes.includes(file.mimetype)) {
      cb(null, true);
    } else if (['licenseDocument', 'documents'].includes(file.fieldname) && docTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type for ${file.fieldname}.`), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 },
}).fields([
  { name: 'profilePhoto',    maxCount: 1 },
  { name: 'licenseDocument', maxCount: 1 },
  { name: 'documents',       maxCount: 5 },
]);

// Single verification document (field name: "verificationDocument")
const uploadHospitalDoc = multer({
  storage: docStorage,
  fileFilter: docFilter,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
}).single('verificationDocument');

// Comprehensive Hospital Media (image, logo, verificationDocument, gallery pictures)
const uploadHospitalMedia = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => {
      const isDoc = file.fieldname === 'verificationDocument';
      cb(null, isDoc ? docsDir : photoDir);
    },
    filename: (_req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
      cb(null, unique + path.extname(file.originalname));
    },
  }),
  fileFilter: (_req, file, cb) => {
    const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const docTypes   = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (['image', 'logo', 'pictures', 'gallery'].includes(file.fieldname) && imageTypes.includes(file.mimetype)) {
      cb(null, true);
    } else if (file.fieldname === 'verificationDocument' && docTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(null, true);
    }
  },
  limits: { fileSize: 15 * 1024 * 1024 },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
  { name: 'verificationDocument', maxCount: 1 },
  { name: 'pictures', maxCount: 8 },
]);

// Single review picture (field name: "reviewPicture")
const uploadReviewMedia = multer({
  storage: photoStorage,
  fileFilter: photoFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single('reviewPicture');

// Wrap multer in a promise so controllers can use async/await
const runUpload = (handler) => (req, res) =>
  new Promise((resolve, reject) => {
    handler(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

module.exports = {
  uploadPhoto,
  uploadDocs,
  uploadHospitalDoc,
  uploadHospitalMedia,
  uploadReviewMedia,
  uploadProfileFiles,
  runUpload,
};

