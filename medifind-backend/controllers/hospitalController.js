const Hospital = require('../models/Hospital');
const User = require('../models/User');

/**
 * @desc   Get all approved hospitals for public / user discovery
 * @route  GET /api/hospitals
 * @access Public (Patient/User)
 */
exports.getPublicHospitals = async (req, res) => {
  try {
    const {
      search,
      city,
      state,
      hospitalType,
      specialty,
      service,
      emergencyOnly,
      is24Hours,
      minBeds,
      sort = 'rating',
      page = 1,
      limit = 12,
    } = req.query;

    // Filter: ONLY approved and verified hospitals visible to normal users
    const query = {
      $and: [
        {
          $or: [
            { status: 'approved' },
            { verificationStatus: 'approved' },
            { isApproved: true },
            { isVerified: true },
          ],
        },
        {
          isActive: { $ne: false },
        },
      ],
    };

    // Keyword Search (across hospitalName, description, services, specialties, address)
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$and.push({
        $or: [
          { hospitalName: searchRegex },
          { name: searchRegex },
          { 'address.city': searchRegex },
          { 'address.fullAddress': searchRegex },
          { city: searchRegex },
          { hospitalType: searchRegex },
          { specialties: { $in: [searchRegex] } },
          { services: { $in: [searchRegex] } },
          { description: searchRegex },
        ],
      });
    }

    // Specific Filters
    if (city && city.trim() && city !== 'All') {
      query.$and.push({
        $or: [
          { 'address.city': new RegExp(`^${city.trim()}$`, 'i') },
          { city: new RegExp(`^${city.trim()}$`, 'i') },
        ],
      });
    }

    if (state && state.trim()) {
      query.$and.push({
        $or: [
          { 'address.state': new RegExp(`^${state.trim()}$`, 'i') },
          { state: new RegExp(`^${state.trim()}$`, 'i') },
        ],
      });
    }

    if (hospitalType && hospitalType !== 'All') {
      query.$and.push({ hospitalType: new RegExp(`^${hospitalType.trim()}$`, 'i') });
    }

    if (specialty && specialty !== 'All') {
      query.$and.push({ specialties: { $in: [new RegExp(specialty.trim(), 'i')] } });
    }

    if (service && service !== 'All') {
      query.$and.push({ services: { $in: [new RegExp(service.trim(), 'i')] } });
    }

    if (emergencyOnly === 'true' || emergencyOnly === true) {
      query.$and.push({
        $or: [{ emergencyService: true }, { emergencyAvailable: true }],
      });
    }

    if (is24Hours === 'true' || is24Hours === true) {
      query.$and.push({ is24Hours: true });
    }

    if (minBeds) {
      query.$and.push({ numberOfBeds: { $gte: Number(minBeds) } });
    }

    // Sorting
    let sortOptions = { rating: -1, createdAt: -1 };
    if (sort === 'beds') {
      sortOptions = { availableBeds: -1, numberOfBeds: -1 };
    } else if (sort === 'name') {
      sortOptions = { hospitalName: 1 };
    } else if (sort === 'newest') {
      sortOptions = { createdAt: -1 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const total = await Hospital.countDocuments(query);
    const hospitals = await Hospital.find(query)
      .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    // Extract unique available cities & specialties for filter dropdowns
    const allApproved = await Hospital.find({
      $or: [{ status: 'approved' }, { isApproved: true }],
      isActive: { $ne: false },
    }).select('address.city city specialties hospitalType');

    const cities = [...new Set(allApproved.map((h) => h.address?.city || h.city).filter(Boolean))].sort();
    const hospitalTypes = [...new Set(allApproved.map((h) => h.hospitalType).filter(Boolean))].sort();

    res.status(200).json({
      success: true,
      count: hospitals.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      filters: {
        cities,
        hospitalTypes,
      },
      hospitals,
    });
  } catch (err) {
    console.error('getPublicHospitals error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve hospitals.',
      error: err.message,
    });
  }
};

/**
 * @desc   Get nearby approved hospitals via Geospatial coordinates
 * @route  GET /api/hospitals/nearby
 * @access Public
 */
exports.getNearbyHospitals = async (req, res) => {
  try {
    const { lat, lng, maxDistanceKm = 50, limit = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid latitude and longitude coordinates.',
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const maxMeters = parseFloat(maxDistanceKm) * 1000;

    const hospitals = await Hospital.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: maxMeters,
        },
      },
      $or: [{ status: 'approved' }, { isApproved: true }],
      isVerified: true,
      isActive: { $ne: false },
    })
      .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
      .limit(parseInt(limit, 10) || 10);

    res.status(200).json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (err) {
    console.error('getNearbyHospitals error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch nearby hospitals.',
      error: err.message,
    });
  }
};

/**
 * @desc   Get single hospital details by ID
 * @route  GET /api/hospitals/:id
 * @access Public (Approved only, or owner hospital / Admin)
 */
exports.getHospitalById = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id).select(
      '-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt'
    );

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found.',
      });
    }

    // Access control: If not approved, check if requester is admin or the hospital itself
    const isApproved = hospital.isApproved || hospital.status === 'approved';
    if (!isApproved) {
      const requester = req.user;
      const isOwner = requester && requester._id.toString() === hospital._id.toString();
      const isAdmin = requester && requester.role === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'This hospital is currently under administrative verification.',
        });
      }
    }

    res.status(200).json({
      success: true,
      hospital,
    });
  } catch (err) {
    console.error('getHospitalById error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve hospital details.',
      error: err.message,
    });
  }
};

/**
 * @desc   Update hospital profile
 * @route  PUT /api/hospitals/:id
 * @access Protected (Hospital Owner or Admin)
 */
exports.updateHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found.',
      });
    }

    // Role-based Access Control Check
    const requester = req.user;
    const isOwner = requester && requester._id.toString() === hospital._id.toString();
    const isAdmin = requester && requester.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only update your own hospital profile.',
      });
    }

    const {
      hospitalName,
      name,
      phone,
      hospitalType,
      description,
      services,
      specialties,
      fullAddress,
      city,
      state,
      pinCode,
      country,
      latitude,
      longitude,
      emergencyService,
      emergencyAvailable,
      is24Hours,
      numberOfDoctors,
      numberOfBeds,
      availableBeds,
      image,
      logo,
    } = req.body;

    if (hospitalName || name) {
      hospital.hospitalName = (hospitalName || name).trim();
      hospital.name = hospital.hospitalName;
    }
    if (phone) hospital.phone = phone.trim();
    if (hospitalType) hospital.hospitalType = hospitalType.trim();
    if (description !== undefined) hospital.description = description.trim();

    // Parse services & specialties
    if (services !== undefined) {
      if (Array.isArray(services)) {
        hospital.services = services;
      } else if (typeof services === 'string') {
        try {
          const parsed = JSON.parse(services);
          hospital.services = Array.isArray(parsed) ? parsed : services.split(',').map(s => s.trim()).filter(Boolean);
        } catch {
          hospital.services = services.split(',').map(s => s.trim()).filter(Boolean);
        }
      }
    }

    if (specialties !== undefined) {
      if (Array.isArray(specialties)) {
        hospital.specialties = specialties;
      } else if (typeof specialties === 'string') {
        try {
          const parsed = JSON.parse(specialties);
          hospital.specialties = Array.isArray(parsed) ? parsed : specialties.split(',').map(s => s.trim()).filter(Boolean);
        } catch {
          hospital.specialties = specialties.split(',').map(s => s.trim()).filter(Boolean);
        }
      }
    }

    // Address & City
    if (fullAddress || city || state || pinCode || country) {
      hospital.address = {
        fullAddress: fullAddress !== undefined ? fullAddress.trim() : hospital.address.fullAddress,
        city: city !== undefined ? city.trim() : hospital.address.city,
        state: state !== undefined ? state.trim() : hospital.address.state,
        pinCode: pinCode !== undefined ? pinCode.trim() : hospital.address.pinCode,
        country: country !== undefined ? country.trim() : hospital.address.country,
      };
      hospital.city = hospital.address.city;
      hospital.state = hospital.address.state;
      hospital.pincode = hospital.address.pinCode;
    }

    // Geolocation Coordinates
    if (latitude !== undefined && longitude !== undefined && latitude !== '' && longitude !== '') {
      hospital.location = {
        type: 'Point',
        coordinates: [parseFloat(longitude) || 0, parseFloat(latitude) || 0],
      };
    }

    // Emergency & 24/7
    if (emergencyService !== undefined || emergencyAvailable !== undefined) {
      const emergency = emergencyService !== undefined ? Boolean(emergencyService) : Boolean(emergencyAvailable);
      hospital.emergencyService = emergency;
      hospital.emergencyAvailable = emergency;
    }
    if (is24Hours !== undefined) hospital.is24Hours = Boolean(is24Hours);

    // Bed & Doctor counts
    if (numberOfDoctors !== undefined) hospital.numberOfDoctors = Math.max(0, parseInt(numberOfDoctors, 10) || 0);
    if (numberOfBeds !== undefined) hospital.numberOfBeds = Math.max(0, parseInt(numberOfBeds, 10) || 0);
    if (availableBeds !== undefined) {
      const maxBeds = hospital.numberOfBeds || 0;
      hospital.availableBeds = Math.max(0, Math.min(maxBeds, parseInt(availableBeds, 10) || 0));
    }

    // Handle Uploaded Media Files
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    if (req.files) {
      if (req.files.image && req.files.image[0]) {
        hospital.image = `${BASE_URL}/uploads/photos/${req.files.image[0].filename}`;
      }
      if (req.files.logo && req.files.logo[0]) {
        hospital.logo = `${BASE_URL}/uploads/photos/${req.files.logo[0].filename}`;
      }
      if (req.files.verificationDocument && req.files.verificationDocument[0]) {
        hospital.verificationDocument = `${BASE_URL}/uploads/documents/${req.files.verificationDocument[0].filename}`;
      }
      if (req.files.pictures && req.files.pictures.length > 0) {
        const newPics = req.files.pictures.map(f => `${BASE_URL}/uploads/photos/${f.filename}`);
        hospital.pictures = [...(hospital.pictures || []), ...newPics];
      }
    } else if (req.file) {
      hospital.verificationDocument = `${BASE_URL}/uploads/documents/${req.file.filename}`;
    }

    if (image && typeof image === 'string' && image.trim()) hospital.image = image.trim();
    if (logo && typeof logo === 'string' && logo.trim()) hospital.logo = logo.trim();

    await hospital.save();

    res.status(200).json({
      success: true,
      message: 'Hospital updated successfully.',
      hospital: hospital.toSafeObject(),
    });
  } catch (err) {
    console.error('updateHospital error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to update hospital.',
      error: err.message,
    });
  }
};

/**
 * @desc   Delete hospital
 * @route  DELETE /api/hospitals/:id
 * @access Protected (Admin only)
 */
exports.deleteHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found.',
      });
    }

    await Hospital.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Hospital "${hospital.hospitalName}" was successfully removed from the system.`,
    });
  } catch (err) {
    console.error('deleteHospital error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to delete hospital.',
      error: err.message,
    });
  }
};

/**
 * @desc   Add Patient Rating & Review for approved hospital with optional Review Picture
 * @route  POST /api/hospitals/:id/review
 * @access Protected (Patient / User)
 */
exports.addHospitalReview = async (req, res) => {
  try {
    const { rating, comment, reviewPicture: bodyReviewPic } = req.body;
    const ratingNum = Number(rating);

    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a number between 1 and 5.',
      });
    }

    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found.' });
    }

    const userName = req.user ? req.user.name || req.user.hospitalName || 'Patient' : 'Anonymous Patient';
    const userId = req.user ? req.user._id : null;
    const userPhoto = req.user?.profilePhoto || '';

    let reviewPicUrl = bodyReviewPic || '';
    if (req.file) {
      const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
      reviewPicUrl = `${BASE_URL}/uploads/photos/${req.file.filename}`;
    }

    const newReview = {
      user: userId,
      userName,
      userPhoto,
      rating: ratingNum,
      comment: comment ? comment.trim() : '',
      reviewPicture: reviewPicUrl,
      createdAt: new Date(),
    };

    hospital.reviews.push(newReview);
    hospital.numReviews = hospital.reviews.length;
    const avgRating =
      hospital.reviews.reduce((acc, item) => item.rating + acc, 0) / hospital.reviews.length;
    hospital.rating = parseFloat(avgRating.toFixed(1));

    await hospital.save();

    res.status(201).json({
      success: true,
      message: 'Thank you! Your review and photo have been submitted.',
      rating: hospital.rating,
      numReviews: hospital.numReviews,
      review: newReview,
    });
  } catch (err) {
    console.error('addHospitalReview error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to add review.',
      error: err.message,
    });
  }
};
