import { useState, useEffect, useRef, useCallback } from 'react';
import {
  calculateDistanceKm,
  formatDistance,
  estimateDriveTime,
  reverseGeocodeCoordinates,
  getReliableCurrentPosition,
} from '../services/googleMapsService';

/**
 * Custom React Hook for live GPS geolocation tracking and distance utilities.
 * Automatically attempts device GPS detection on mount, with resilient IP fallback
 * so user's current location ALWAYS appears.
 */
export const useLiveLocation = (options = {}) => {
  const { autoStart = false, autoDetect = true, enableHighAccuracy = true } = options;

  // Default coordinate fallback (West Bengal / Kolkata center)
  const DEFAULT_COORDS = { lat: 22.5726, lng: 88.3639, accuracy: 50 };

  const [coords, setCoords] = useState(() => {
    try {
      const cached = sessionStorage.getItem('medifind_user_gps');
      if (cached) return JSON.parse(cached);
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const [isTracking, setIsTracking] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [hasRealGps, setHasRealGps] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem('medifind_user_gps'));
    } catch {
      return false;
    }
  });
  const [error, setError] = useState(null);
  const [addressInfo, setAddressInfo] = useState({
    city: '',
    fullAddress: '',
  });

  const watchIdRef = useRef(null);
  const lastGeocodeCoords = useRef(null);
  const isGeocodingRef = useRef(false);
  const hasAttemptedIpRef = useRef(false);
  const isMountedRef = useRef(true);
  const coordsRef = useRef(coords);
  const instanceIdRef = useRef(Math.random().toString(36).substring(2, 9));

  useEffect(() => {
    coordsRef.current = coords;
  }, [coords]);

  // Reverse geocode if coordinates moved by more than ~250 meters
  const updateAddress = useCallback(async (lat, lng) => {
    if (isGeocodingRef.current) return;

    if (lastGeocodeCoords.current) {
      const dist = calculateDistanceKm(
        lastGeocodeCoords.current.lat,
        lastGeocodeCoords.current.lng,
        lat,
        lng
      );
      if (dist && dist < 0.25) {
        return; // Don't spam geocoding if moved less than 250 meters
      }
    }
    lastGeocodeCoords.current = { lat, lng };
    isGeocodingRef.current = true;

    try {
      const res = await reverseGeocodeCoordinates(lat, lng);
      if (isMountedRef.current && res) {
        setAddressInfo((prev) => {
          if (prev.city === res.city && prev.fullAddress === res.fullAddress) {
            return prev;
          }
          return res;
        });
      }
    } catch (err) {
      // Handled gracefully in reverseGeocodeCoordinates
    } finally {
      isGeocodingRef.current = false;
    }
  }, []);

  // Handle incoming GPS position
  const handlePosition = useCallback(
    (position, isIpFallback = false) => {
      const newLat = Number(position.coords?.latitude ?? position.latitude);
      const newLng = Number(position.coords?.longitude ?? position.longitude);

      if (!newLat || !newLng || isNaN(newLat) || isNaN(newLng)) return;

      const current = coordsRef.current;
      // If position hasn't moved noticeably (within ~2 meters) and hasRealGps is established, avoid setState loop
      if (
        current &&
        Math.abs(current.lat - newLat) < 0.00002 &&
        Math.abs(current.lng - newLng) < 0.00002
      ) {
        return;
      }

      const newCoords = {
        lat: newLat,
        lng: newLng,
        accuracy: Math.round(position.coords?.accuracy || (isIpFallback ? 500 : 25)),
        heading: position.coords?.heading || null,
        speed: position.coords?.speed || null,
        timestamp: position.timestamp || Date.now(),
        isIpFallback,
      };

      coordsRef.current = newCoords;

      if (isMountedRef.current) {
        setCoords(newCoords);
        setHasRealGps(true);
        setError(null);
      }

      try {
        sessionStorage.setItem('medifind_user_gps', JSON.stringify(newCoords));
      } catch {
        // Ignore storage error
      }

      // Notify any listening components (include senderId to avoid self-re-render loops)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('medifind_location_updated', {
            detail: { ...newCoords, senderId: instanceIdRef.current },
          })
        );
      }

      updateAddress(newCoords.lat, newCoords.lng);
    },
    [updateAddress]
  );

  // Fallback to IP-based location if GPS is unavailable or blocked (max 1 attempt)
  const detectIpLocation = useCallback(async () => {
    if (hasAttemptedIpRef.current) return null;
    hasAttemptedIpRef.current = true;

    try {
      const res = await fetch('https://ipwho.is/');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.latitude && data.longitude) {
          handlePosition(
            {
              latitude: data.latitude,
              longitude: data.longitude,
              accuracy: 2500,
            },
            true
          );
          if (isMountedRef.current) {
            setAddressInfo({
              city: data.city || 'Your Area',
              fullAddress: `${data.city || ''}, ${data.region || ''}, India`,
              source: 'ip',
            });
          }
          return { lat: data.latitude, lng: data.longitude };
        }
      }
    } catch (ipErr) {
      console.warn('[useLiveLocation] IP fallback location error:', ipErr);
    }
    return null;
  }, [handlePosition]);

  // Handle Geolocation Errors with graceful IP fallback
  const handleError = useCallback(
    async (err) => {
      let msg = 'Unable to determine GPS location.';
      switch (err?.code) {
        case 1: // PERMISSION_DENIED
          msg = 'Location permission was denied. Falling back to regional network location...';
          break;
        case 2: // POSITION_UNAVAILABLE
          msg = 'GPS signal unavailable. Trying network location...';
          break;
        case 3: // TIMEOUT
          msg = 'Location request timed out. Retrying with network location...';
          break;
        default:
          msg = err?.message || msg;
      }

      if (isMountedRef.current) {
        setError(msg);
      }

      // Automatically try IP location fallback so map always shows user's location
      await detectIpLocation();
    },
    [detectIpLocation]
  );

  // One-time manual or automatic location fetch (uses reliable multi-tier GPS -> Wi-Fi -> IP fallback)
  const detectCurrentLocation = useCallback(async (detectOpts = {}) => {
    if (typeof window === 'undefined') {
      return null;
    }

    setIsDetecting(true);
    setError(null);

    try {
      const res = await getReliableCurrentPosition({ forceFresh: Boolean(detectOpts?.forceFresh) });
      if (res && res.lat != null && res.lng != null) {
        handlePosition(
          {
            latitude: res.lat,
            longitude: res.lng,
            accuracy: res.accuracy || 50,
          },
          res.source === 'ip'
        );
        if (res.source === 'ip' && res.city && isMountedRef.current) {
          setAddressInfo({
            city: res.city,
            fullAddress: res.fullAddress || res.city,
            source: 'ip',
          });
        }
        return { latitude: res.lat, longitude: res.lng, accuracy: res.accuracy, city: res.city || '' };
      }

      if (isMountedRef.current) {
        setError('Unable to detect location automatically. Check browser location permissions.');
      }
      return null;
    } finally {
      if (isMountedRef.current) setIsDetecting(false);
    }
  }, [handlePosition]);

  // Start continuous live tracking
  const startLiveTracking = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      detectCurrentLocation();
      return;
    }

    if (watchIdRef.current !== null) {
      return; // Already tracking
    }

    setError(null);
    setIsTracking(true);

    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          handlePosition(position);
        },
        (err) => {
          handleError(err);
        },
        {
          enableHighAccuracy,
          maximumAge: 5000,
          timeout: 15000,
        }
      );
    } catch (e) {
      setIsTracking(false);
      setError(e.message);
    }
  }, [enableHighAccuracy, handleError, handlePosition, detectCurrentLocation]);

  // Stop live tracking
  const stopLiveTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  }, []);

  // Distance helper from user's current GPS position to target
  const getDistanceTo = useCallback(
    (targetLat, targetLng) => {
      const userLat = coords?.lat ?? DEFAULT_COORDS.lat;
      const userLng = coords?.lng ?? DEFAULT_COORDS.lng;
      return calculateDistanceKm(userLat, userLng, targetLat, targetLng);
    },
    [coords]
  );

  // Listen to global location updates across components
  useEffect(() => {
    const handleGlobalLocation = (e) => {
      if (e.detail?.senderId === instanceIdRef.current) {
        return; // Skip event emitted by self
      }
      if (e.detail && e.detail.lat && e.detail.lng) {
        const cur = coordsRef.current;
        if (
          cur &&
          Math.abs(cur.lat - e.detail.lat) < 0.00002 &&
          Math.abs(cur.lng - e.detail.lng) < 0.00002
        ) {
          return;
        }
        coordsRef.current = e.detail;
        setCoords(e.detail);
        setHasRealGps(true);
      }
    };
    window.addEventListener('medifind_location_updated', handleGlobalLocation);
    return () => {
      window.removeEventListener('medifind_location_updated', handleGlobalLocation);
    };
  }, []);

  // Auto-detect and auto-track on mount (stable deps without coords loop)
  useEffect(() => {
    isMountedRef.current = true;

    if (autoStart) {
      startLiveTracking();
    } else if (autoDetect && !coordsRef.current) {
      detectCurrentLocation();
    }

    return () => {
      isMountedRef.current = false;
      stopLiveTracking();
    };
  }, [autoStart, autoDetect, startLiveTracking, stopLiveTracking, detectCurrentLocation]);

  return {
    coords: coords || DEFAULT_COORDS,
    hasRealGps,
    isTracking,
    isDetecting,
    error,
    addressInfo,
    startLiveTracking,
    stopLiveTracking,
    detectCurrentLocation,
    getDistanceTo,
    formatDistance,
    estimateDriveTime,
  };
};

export default useLiveLocation;
