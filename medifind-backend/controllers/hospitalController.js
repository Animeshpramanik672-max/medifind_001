const Hospital = require('../models/Hospital');
const User = require('../models/User');
const { findNearbyRealHospitals } = require('../services/sosCoreService');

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

const osmDirectoryCache = new Map();
const OSM_CACHE_TTL_MS = 10 * 60 * 1000;

const calcHaversineKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return parseFloat((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

const fetchOsmUnregisteredHospitals = async ({ lat, lng, city = '', search = '', limit = 15 }) => {
  const hasCoords = lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng);
  const cacheKey = `${hasCoords ? `${lat.toFixed(2)},${lng.toFixed(2)}` : 'nocoords'}|${city.toLowerCase()}|${search.toLowerCase()}`;
  const cached = osmDirectoryCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < OSM_CACHE_TTL_MS) {
    return cached.data;
  }

  let url;
  if (hasCoords) {
    const delta = 0.15; // ~16km bounding box around user GPS
    const vb = [lng - delta, lat + delta, lng + delta, lat - delta].join(',');
    const qTerm = search ? `hospital ${search}` : 'hospital';
    url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(qTerm)}&viewbox=${vb}&bounded=1&addressdetails=1&extratags=1&limit=${limit}`;
  } else {
    const qTerm = ['hospital', search, city].filter(Boolean).join(' ') || 'hospital India';
    url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(qTerm)}&addressdetails=1&extratags=1&limit=${limit}`;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'MediFindHealthcareApp/1.0',
        'Accept-Language': 'en',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const raw = await res.json();
    if (!Array.isArray(raw)) return [];

    const mapped = raw
      .map((item) => {
        const itemLat = Number(item.lat);
        const itemLng = Number(item.lon);
        if (Number.isNaN(itemLat) || Number.isNaN(itemLng)) return null;

        const addr = item.address || {};
        const name = item.name || item.display_name?.split(',')[0] || 'Local Hospital';
        const phone =
          item.extratags?.phone ||
          item.extratags?.['contact:phone'] ||
          item.extratags?.mobile ||
          item.extratags?.['contact:mobile'] ||
          '';
        const cityName =
          addr.city || addr.town || addr.suburb || addr.village || addr.state_district || city || '';
        const stateName = addr.state || '';
        const pinCode = addr.postcode || '';
        const distanceKm = hasCoords ? calcHaversineKm(lat, lng, itemLat, itemLng) : null;

        return {
          _id: `osm_${item.place_id}`,
          hospitalId: `osm_${item.place_id}`,
          name,
          hospitalName: name,
          hospitalType: 'Public Directory Listing',
          phone,
          address: {
            fullAddress: item.display_name || [cityName, stateName].filter(Boolean).join(', '),
            city: cityName,
            state: stateName,
            pinCode,
          },
          city: cityName,
          state: stateName,
          coordinates: [itemLng, itemLat],
          location: { type: 'Point', coordinates: [itemLng, itemLat] },
          distanceKm,
          isRegistered: false,
          isVerifiedPartner: false,
          isDirectoryListing: true,
          registrationStatus: 'unregistered',
          emergencyService: Boolean(item.extratags?.emergency === 'yes'),
          source: 'openstreetmap',
        };
      })
      .filter(Boolean);

    osmDirectoryCache.set(cacheKey, { ts: Date.now(), data: mapped });
    return mapped;
  } catch (err) {
    console.warn('[HospitalDirectory] External OSM lookup skipped:', err.message);
    return [];
  }
};

/**
 * @desc   Public hospital discovery endpoint returning both registered MongoDB hospitals
 *         and unregistered real local directory hospitals with location & phone number.
 * @route  GET /api/hospitals/directory
 * @access Public
 */
exports.getDirectoryHospitals = async (req, res) => {
  try {
    const {
      lat,
      lng,
      city = '',
      search = '',
      radiusKm = 50,
      limit = 20,
      includeExternal = 'true',
    } = req.query;

    const maxLimit = Math.max(1, Math.min(Number(limit) || 20, 50));
    const parsedLat = lat != null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng != null && lng !== '' ? Number(lng) : null;
    const hasCoords =
      parsedLat != null &&
      parsedLng != null &&
      !Number.isNaN(parsedLat) &&
      !Number.isNaN(parsedLng);

    // 1. Registered hospitals in MongoDB (verified + pending/unapproved)
    let dbFormatted = [];
    if (hasCoords) {
      const nearby = await findNearbyRealHospitals({
        lat: parsedLat,
        lng: parsedLng,
        radiusKm: Number(radiusKm) || 50,
        limit: maxLimit,
        verifiedOnly: false,
      });

      const dbIds = nearby.map((h) => h.hospitalId).filter(Boolean);
      const fullDocs = dbIds.length
        ? await Hospital.find({ _id: { $in: dbIds } })
            .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
            .lean()
        : [];
      const docMap = new Map(fullDocs.map((d) => [String(d._id), d]));

      dbFormatted = nearby.map((h) => {
        const full = docMap.get(String(h.hospitalId)) || {};
        return {
          ...full,
          ...h,
          hospitalName: h.name,
          address: full.address || { fullAddress: h.address, city: h.city || '' },
          location:
            Array.isArray(h.coordinates) && h.coordinates.length === 2
              ? { type: 'Point', coordinates: h.coordinates }
              : undefined,
          isRegistered: true,
          isDirectoryListing: !h.isVerifiedPartner,
        };
      });
    } else {
      const filter = { isActive: { $ne: false } };
      if (search && String(search).trim()) {
        const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { hospitalName: regex },
          { name: regex },
          { 'address.city': regex },
          { 'address.fullAddress': regex },
          { city: regex },
        ];
      }

      const docs = await Hospital.find(filter)
        .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
        .sort({ isApproved: -1, isVerified: -1, createdAt: -1 })
        .limit(maxLimit)
        .lean();

      dbFormatted = docs.map((hosp) => {
        const isVerifiedPartner = Boolean(
          hosp.isApproved === true ||
            hosp.isVerified === true ||
            hosp.verificationStatus === 'approved' ||
            hosp.status === 'approved'
        );
        const coords =
          Array.isArray(hosp.location?.coordinates) && hosp.location.coordinates.length === 2
            ? hosp.location.coordinates
            : [];
        const addressText =
          hosp.address?.fullAddress ||
          [hosp.address?.city || hosp.city, hosp.address?.state || hosp.state]
            .filter(Boolean)
            .join(', ') ||
          'Address not specified';

        return {
          ...hosp,
          hospitalId: hosp._id,
          name: hosp.hospitalName || hosp.name || 'Hospital',
          hospitalName: hosp.hospitalName || hosp.name || 'Hospital',
          hospitalType: hosp.hospitalType || 'General Hospital',
          phone: hosp.phone || '',
          address: hosp.address || { fullAddress: addressText, city: hosp.city || '', state: hosp.state || '' },
          city: hosp.address?.city || hosp.city || '',
          coordinates: coords,
          location: coords.length === 2 ? { type: 'Point', coordinates: coords } : undefined,
          distanceKm: null,
          isRegistered: true,
          isVerifiedPartner,
          isDirectoryListing: !isVerifiedPartner,
          registrationStatus:
            hosp.verificationStatus || hosp.status || (isVerifiedPartner ? 'approved' : 'pending'),
          emergencyService: Boolean(hosp.emergencyService || hosp.emergencyAvailable),
          is24Hours: Boolean(hosp.is24Hours),
        };
      });
    }

    // 2. Real nearby unregistered hospitals via OpenStreetMap Nominatim when enabled
    let externalListings = [];
    if (includeExternal !== 'false' && (hasCoords || city || search)) {
      externalListings = await fetchOsmUnregisteredHospitals({
        lat: parsedLat,
        lng: parsedLng,
        city: String(city || '').trim(),
        search: String(search || '').trim(),
        limit: 18,
      });
    }

    // 3. Deduplicate by normalized hospital name, keeping registered DB entries first
    const seenNames = new Set(
      dbFormatted.map((h) => String(h.hospitalName || h.name || '').trim().toLowerCase())
    );
    const uniqueExternal = externalListings
      .filter((h) => !seenNames.has(String(h.hospitalName || '').trim().toLowerCase()))
      .sort((a, b) => {
        const aHasPhone = Boolean(a.phone);
        const bHasPhone = Boolean(b.phone);
        if (aHasPhone !== bHasPhone && (a.distanceKm == null || Math.abs((a.distanceKm || 0) - (b.distanceKm || 0)) < 2)) {
          return aHasPhone ? -1 : 1;
        }
        return (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999);
      });

    const combined = [...dbFormatted, ...uniqueExternal].slice(0, maxLimit);

    res.status(200).json({
      success: true,
      count: combined.length,
      registeredCount: dbFormatted.length,
      directoryCount: uniqueExternal.length,
      hospitals: combined,
    });
  } catch (err) {
    console.error('getDirectoryHospitals error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve hospital directory.',
      error: err.message,
    });
  }
};
