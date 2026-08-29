/**
 * MediFind Google Maps & Geospatial Utility Service
 * Provides singleton loader for Google Maps JS SDK, resilient reverse geocoding,
 * distance math, and live routing helpers.
 */

const GOOGLE_MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyBGoryZYGaFHNUYoDAUPoXAmSj_2UD4uRY';

let mapsPromise = null;
let mapsAuthError = false;
const authErrorListeners = new Set();

// Listen to Google Maps global auth/billing failure event
if (typeof window !== 'undefined') {
  const originalAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    mapsAuthError = true;
    console.warn('[MediFind Maps] Google Maps authentication or billing warning. Switching to resilient hybrid map mode.');
    authErrorListeners.forEach((listener) => listener());
    if (typeof originalAuthFailure === 'function') {
      originalAuthFailure();
    }
  };
}

export const subscribeMapsAuthError = (callback) => {
  authErrorListeners.add(callback);
  if (mapsAuthError) callback();
  return () => authErrorListeners.delete(callback);
};

export const hasMapsAuthError = () => mapsAuthError;

/**
 * Loads Google Maps JavaScript SDK asynchronously
 */
export const loadGoogleMaps = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window not available'));

  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (mapsPromise) {
    return mapsPromise;
  }

  mapsPromise = new Promise((resolve, reject) => {
    // Check if script tag is already in DOM
    const existingScript = document.getElementById('google-maps-sdk-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google.maps));
      existingScript.addEventListener('error', (err) => reject(err));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-sdk-script';
    script.type = 'text/javascript';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      GOOGLE_MAPS_API_KEY
    )}&libraries=places,geometry&loading=async`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error('Google Maps object not found after script load.'));
      }
    };

    script.onerror = (error) => {
      console.warn('[MediFind Maps] Failed to load Google Maps SDK script:', error);
      reject(error);
    };

    document.head.appendChild(script);
  });

  return mapsPromise;
};

/**
 * Calculate Great-Circle (Haversine) distance between two points in km
 */
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Human-readable distance formatter
 */
export const formatDistance = (km) => {
  if (km == null || isNaN(km)) return '—';
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
};

/**
 * Human-readable duration estimate (assuming ~28km/h urban average speed)
 */
export const estimateDriveTime = (km) => {
  if (km == null || isNaN(km)) return '—';
  const minutes = Math.max(3, Math.round((km / 28) * 60));
  if (minutes < 60) {
    return `${minutes} mins`;
  }
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes > 0 ? `${hours} hr ${remMinutes} min` : `${hours} hr`;
};

/**
 * Resilient reverse geocoder:
 * Tries Google Geocoder first, then falls back to OpenStreetMap Nominatim.
 */
export const reverseGeocodeCoordinates = async (lat, lng) => {
  if (!lat || !lng) return { city: '', fullAddress: '' };

  // 1. Try Google Maps Geocoder if SDK is available without auth error
  if (window.google && window.google.maps && !mapsAuthError) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      if (response.results && response.results.length > 0) {
        const first = response.results[0];
        let city = '';
        first.address_components?.forEach((comp) => {
          if (comp.types.includes('locality') || comp.types.includes('administrative_area_level_2')) {
            city = comp.long_name;
          }
        });
        return {
          city: city || 'Current City',
          fullAddress: first.formatted_address || '',
          source: 'google',
        };
      }
    } catch (gErr) {
      console.warn('[MediFind Maps] Google reverse geocoding skipped or failed:', gErr?.message);
    }
  }

  // 2. Resilient fallback to OpenStreetMap Nominatim
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.suburb ||
        addr.village ||
        addr.county ||
        addr.state_district ||
        'Nearby';
      return {
        city,
        fullAddress: data.display_name || `${city}, India`,
        source: 'osm',
      };
    }
  } catch (osmErr) {
    console.warn('[MediFind Maps] Nominatim reverse geocode error:', osmErr);
  }

  return {
    city: 'Current Location',
    fullAddress: `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    source: 'raw',
  };
};

export default {
  loadGoogleMaps,
  calculateDistanceKm,
  formatDistance,
  estimateDriveTime,
  reverseGeocodeCoordinates,
  subscribeMapsAuthError,
  hasMapsAuthError,
  GOOGLE_MAPS_API_KEY,
};
