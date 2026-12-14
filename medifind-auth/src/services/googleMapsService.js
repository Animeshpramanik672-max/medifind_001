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
const geocodeCache = new Map();

// Initialize auth error state from storage if previously detected
if (typeof window !== 'undefined') {
  try {
    if (
      sessionStorage.getItem('medifind_maps_auth_error') === 'true' ||
      localStorage.getItem('medifind_maps_auth_error') === 'true'
    ) {
      mapsAuthError = true;
    }
  } catch {
    // Ignore storage errors
  }

  // Listen to Google Maps global auth/billing failure event
  const originalAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    mapsAuthError = true;
    try {
      sessionStorage.setItem('medifind_maps_auth_error', 'true');
      localStorage.setItem('medifind_maps_auth_error', 'true');
    } catch {}
    console.warn('[MediFind Maps] Google Maps billing or auth restriction detected. Seamlessly using Leaflet / OpenStreetMap.');
    authErrorListeners.forEach((listener) => {
      try {
        listener();
      } catch {}
    });
    if (typeof originalAuthFailure === 'function') {
      originalAuthFailure();
    }
  };
}

const notifyAuthError = () => {
  mapsAuthError = true;
  try {
    sessionStorage.setItem('medifind_maps_auth_error', 'true');
    localStorage.setItem('medifind_maps_auth_error', 'true');
  } catch {}
  authErrorListeners.forEach((listener) => {
    try {
      listener();
    } catch {}
  });
};

export const subscribeMapsAuthError = (callback) => {
  authErrorListeners.add(callback);
  if (mapsAuthError) {
    try {
      callback();
    } catch {}
  }
  return () => authErrorListeners.delete(callback);
};

export const hasMapsAuthError = () => mapsAuthError;

/**
 * Loads Google Maps JavaScript SDK asynchronously
 */
export const loadGoogleMaps = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window not available'));

  if (mapsAuthError) {
    return Promise.reject(new Error('Google Maps billing or credentials restriction active; using Leaflet'));
  }

  if (window.google?.maps?.Map && typeof window.google.maps.Map === 'function') {
    return Promise.resolve(window.google.maps);
  }

  if (mapsPromise) {
    return mapsPromise;
  }

  mapsPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById('google-maps-sdk-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        if (window.google?.maps?.Map && typeof window.google.maps.Map === 'function') {
          resolve(window.google.maps);
        } else {
          notifyAuthError();
          reject(new Error('Google Maps loaded without Map constructor'));
        }
      });
      existingScript.addEventListener('error', (err) => {
        notifyAuthError();
        reject(err);
      });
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
      // Small timeout for async submodules to finish initializing
      setTimeout(() => {
        if (window.google?.maps?.Map && typeof window.google.maps.Map === 'function') {
          resolve(window.google.maps);
        } else {
          notifyAuthError();
          reject(new Error('Google Maps Map constructor is not available on this API key.'));
        }
      }, 50);
    };

    script.onerror = (error) => {
      notifyAuthError();
      console.warn('[MediFind Maps] Google Maps SDK unavailable; switching to Leaflet:', error);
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
 * Tries Google Geocoder first if billed/valid, otherwise seamlessly uses OpenStreetMap Nominatim.
 * Caches results to prevent redundant network calls.
 */
export const reverseGeocodeCoordinates = async (lat, lng) => {
  if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
    return { city: '', fullAddress: '' };
  }

  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  let result = null;

  // 1. Try Google Maps Geocoder if SDK is available, constructor exists, and no auth error
  if (
    !mapsAuthError &&
    window.google?.maps &&
    typeof window.google.maps.Geocoder === 'function'
  ) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      if (response?.results && response.results.length > 0) {
        const first = response.results[0];
        let city = '';
        first.address_components?.forEach((comp) => {
          if (comp.types.includes('locality') || comp.types.includes('administrative_area_level_2')) {
            city = comp.long_name;
          }
        });
        result = {
          city: city || 'Current City',
          fullAddress: first.formatted_address || '',
          source: 'google',
        };
      }
    } catch (gErr) {
      const msg = gErr?.message || String(gErr);
      if (
        msg.includes('REQUEST_DENIED') ||
        msg.includes('Billing') ||
        msg.includes('billing') ||
        msg.includes('not allowed') ||
        msg.includes('is not a constructor') ||
        gErr?.code === 'REQUEST_DENIED'
      ) {
        notifyAuthError();
      }
    }
  }

  // 2. Resilient fallback to OpenStreetMap Nominatim
  if (!result) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);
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
        result = {
          city,
          fullAddress: data.display_name || `${city}, India`,
          source: 'osm',
        };
      }
    } catch {
      // Nominatim failed or timed out
    }
  }

  // 3. Fallback: formatted coordinate string
  if (!result) {
    result = {
      city: 'Current Location',
      fullAddress: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
      source: 'raw',
    };
  }

  geocodeCache.set(cacheKey, result);
  return result;
};

/**
 * Reliable multi-tier current position detector:
 * 0. If Permissions API explicitly reports 'denied', skip browser waits immediately
 * 1. High-accuracy browser GPS (4.5s)
 * 2. Low-accuracy browser Wi-Fi/network geolocation retry (4.5s)
 * 3. Session cached live GPS (unless forceFresh = true)
 * 4. Real IP-based geolocation (ipwho.is -> backup get.geojs.io)
 */
export const getReliableCurrentPosition = async (options = {}) => {
  const { forceFresh = false } = options;

  const persistAndEmit = (payload) => {
    try {
      sessionStorage.setItem(
        'medifind_user_gps',
        JSON.stringify({
          lat: payload.lat,
          lng: payload.lng,
          accuracy: payload.accuracy,
          timestamp: Date.now(),
        })
      );
    } catch {
      // Ignore storage error
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('medifind_location_updated', { detail: payload }));
    }
  };

  const getBrowserPos = (geoOptions) =>
    new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject({ code: 2, message: 'Geolocation unavailable' });
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, geoOptions);
    });

  let permissionState = 'prompt';
  try {
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      const perm = await navigator.permissions.query({ name: 'geolocation' });
      permissionState = perm?.state || 'prompt';
    }
  } catch {
    // Permissions API unsupported in older browsers
  }

  let lastGeoError = null;

  if (permissionState !== 'denied') {
    try {
      const pos = await getBrowserPos({
        enableHighAccuracy: true,
        timeout: 4500,
        maximumAge: forceFresh ? 0 : 15000,
      });
      const result = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: Math.round(pos.coords.accuracy || 0),
        source: 'browser_gps',
      };
      persistAndEmit(result);
      return result;
    } catch (err1) {
      lastGeoError = err1;
      if (err1?.code === 2 || err1?.code === 3) {
        try {
          const pos2 = await getBrowserPos({
            enableHighAccuracy: false,
            timeout: 4500,
            maximumAge: forceFresh ? 0 : 60000,
          });
          const result2 = {
            lat: pos2.coords.latitude,
            lng: pos2.coords.longitude,
            accuracy: Math.round(pos2.coords.accuracy || 0),
            source: 'browser_network',
          };
          persistAndEmit(result2);
          return result2;
        } catch (err2) {
          lastGeoError = err2;
        }
      }
    }
  } else {
    lastGeoError = { code: 1, message: 'Geolocation permission denied' };
  }

  // Fallback to cached session GPS (only when not forcing a fresh check)
  if (!forceFresh) {
    try {
      const cachedRaw = sessionStorage.getItem('medifind_user_gps');
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached?.lat != null && cached?.lng != null && !(cached.lat === 0 && cached.lng === 0)) {
          return {
            lat: Number(cached.lat),
            lng: Number(cached.lng),
            accuracy: cached.accuracy || null,
            source: 'session_cache',
            geoErrorCode: lastGeoError?.code || null,
          };
        }
      }
    } catch {
      // Ignore storage error
    }
  }

  // Fallback to real IP geolocation providers (with 4s timeouts)
  const fetchJsonWithTimeout = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const data = await fetchJsonWithTimeout('https://ipwho.is/');
    if (data?.success && data.latitude != null && data.longitude != null) {
      const ipResult = {
        lat: Number(data.latitude),
        lng: Number(data.longitude),
        accuracy: 2500,
        city: data.city || '',
        fullAddress: [data.city, data.region, data.country].filter(Boolean).join(', '),
        source: 'ip',
        geoErrorCode: lastGeoError?.code || null,
      };
      persistAndEmit(ipResult);
      return ipResult;
    }
  } catch {
    // Try secondary IP provider
  }

  try {
    const geojs = await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json');
    if (geojs?.latitude != null && geojs?.longitude != null) {
      const lat = Number(geojs.latitude);
      const lng = Number(geojs.longitude);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        const ipResult2 = {
          lat,
          lng,
          accuracy: 3000,
          city: geojs.city || '',
          fullAddress: [geojs.city, geojs.region, geojs.country].filter(Boolean).join(', '),
          source: 'ip',
          geoErrorCode: lastGeoError?.code || null,
        };
        persistAndEmit(ipResult2);
        return ipResult2;
      }
    }
  } catch {
    // All IP providers unavailable
  }

  return null;
};

export default {
  loadGoogleMaps,
  calculateDistanceKm,
  formatDistance,
  estimateDriveTime,
  reverseGeocodeCoordinates,
  getReliableCurrentPosition,
  subscribeMapsAuthError,
  hasMapsAuthError,
  GOOGLE_MAPS_API_KEY,
};
