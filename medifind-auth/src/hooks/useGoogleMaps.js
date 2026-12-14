import { useState, useEffect } from 'react';
import {
  loadGoogleMaps,
  subscribeMapsAuthError,
  hasMapsAuthError,
} from '../services/googleMapsService';

/**
 * Hook to asynchronously load and access Google Maps JavaScript SDK
 */
export const useGoogleMaps = () => {
  const [isLoaded, setIsLoaded] = useState(
    () =>
      typeof window !== 'undefined' &&
      !hasMapsAuthError() &&
      Boolean(window.google?.maps?.Map && typeof window.google.maps.Map === 'function')
  );
  const [loadError, setLoadError] = useState(null);
  const [authError, setAuthError] = useState(() => hasMapsAuthError());

  useEffect(() => {
    let isMounted = true;

    // Listen for auth/billing errors fired by Google Maps script
    const unsubscribe = subscribeMapsAuthError(() => {
      if (isMounted) {
        setAuthError(true);
        setIsLoaded(false);
      }
    });

    if (hasMapsAuthError()) {
      setAuthError(true);
      return unsubscribe;
    }

    if (window.google?.maps?.Map && typeof window.google.maps.Map === 'function') {
      setIsLoaded(true);
      return unsubscribe;
    }

    loadGoogleMaps()
      .then(() => {
        if (isMounted) {
          setIsLoaded(true);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(err?.message || 'Failed to load Google Maps SDK');
          setAuthError(true);
          setIsLoaded(false);
        }
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  return {
    isLoaded,
    loadError,
    authError,
    google: typeof window !== 'undefined' ? window.google : null,
  };
};

export default useGoogleMaps;
