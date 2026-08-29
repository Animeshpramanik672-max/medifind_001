import { useState, useEffect, useRef, useCallback } from 'react';
import {
  calculateDistanceKm,
  formatDistance,
  estimateDriveTime,
  reverseGeocodeCoordinates,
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
  const isMountedRef = useRef(true);

  // Reverse geocode if coordinates moved by more than ~150 meters
  const updateAddress = useCallback(async (lat, lng) => {
    if (lastGeocodeCoords.current) {
      const dist = calculateDistanceKm(
        lastGeocodeCoords.current.lat,
        lastGeocodeCoords.current.lng,
        lat,
        lng
      );
      if (dist && dist < 0.15) {
        return; // Don't spam geocoding if moved less than 150 meters
      }
    }
    lastGeocodeCoords.current = { lat, lng };

    try {
      const res = await reverseGeocodeCoordinates(lat, lng);
      if (isMountedRef.current) {
        setAddressInfo(res);
      }
    } catch (err) {
      console.warn('[useLiveLocation] Failed to reverse geocode:', err);
    }
  }, []);

  // Handle incoming GPS position
  const handlePosition = useCallback(
    (position, isIpFallback = false) => {
      const newCoords = {
        lat: Number(position.coords?.latitude ?? position.latitude),
        lng: Number(position.coords?.longitude ?? position.longitude),
        accuracy: Math.round(position.coords?.accuracy || (isIpFallback ? 500 : 25)),
        heading: position.coords?.heading || null,
        speed: position.coords?.speed || null,
        timestamp: position.timestamp || Date.now(),
        isIpFallback,
      };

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

      // Notify any listening components
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('medifind_location_updated', { detail: newCoords })
        );
      }

      updateAddress(newCoords.lat, newCoords.lng);
    },
    [updateAddress]
  );

  // Fallback to IP-based location if GPS is unavailable or blocked
  const detectIpLocation = useCallback(async () => {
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
      switch (err.code) {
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
          msg = err.message || msg;
      }

      if (isMountedRef.current) {
        setError(msg);
      }

      // Automatically try IP location fallback so map always shows user's location
      await detectIpLocation();
    },
    [detectIpLocation]
  );

  // One-time manual or automatic location fetch
  const detectCurrentLocation = useCallback(() => {
    if (typeof window === 'undefined') {
      return Promise.reject(new Error('Window not defined'));
    }

    setIsDetecting(true);
    setError(null);

    if (!navigator.geolocation) {
      return detectIpLocation().finally(() => {
        if (isMountedRef.current) setIsDetecting(false);
      });
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          handlePosition(position);
          if (isMountedRef.current) setIsDetecting(false);
          resolve(position.coords);
        },
        async (err) => {
          await handleError(err);
          if (isMountedRef.current) setIsDetecting(false);
          resolve(null);
        },
        {
          enableHighAccuracy,
          timeout: 10000,
          maximumAge: 5000,
        }
      );
    });
  }, [enableHighAccuracy, handleError, handlePosition, detectIpLocation]);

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
          maximumAge: 2000,
          timeout: 12000,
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
      if (e.detail && e.detail.lat && e.detail.lng) {
        setCoords(e.detail);
        setHasRealGps(true);
      }
    };
    window.addEventListener('medifind_location_updated', handleGlobalLocation);
    return () => {
      window.removeEventListener('medifind_location_updated', handleGlobalLocation);
    };
  }, []);

  // Auto-detect and auto-track on mount
  useEffect(() => {
    isMountedRef.current = true;

    if (autoStart) {
      startLiveTracking();
    } else if (autoDetect && !coords) {
      detectCurrentLocation();
    }

    return () => {
      isMountedRef.current = false;
      stopLiveTracking();
    };
  }, [autoStart, autoDetect, startLiveTracking, stopLiveTracking, detectCurrentLocation, coords]);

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
