import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapPin, Search, Locate, CheckCircle2, Compass, Navigation } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import useGoogleMaps from '../../hooks/useGoogleMaps';
import { reverseGeocodeCoordinates, getReliableCurrentPosition } from '../../services/googleMapsService';
import './MapAddressPicker.css';

const DEFAULT_CENTER = { lat: 22.5726, lng: 88.3639 }; // Default West Bengal center

const MapAddressPicker = ({
  initialLat = null,
  initialLng = null,
  initialAddress = '',
  onSelectLocation,
  label = 'Select Address on the Map',
  pinColor = '#4285F4',
  pinEmoji = '📍',
  height = '280px',
}) => {
  const containerRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleMarkerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletMarkerRef = useRef(null);

  const { isLoaded: isGoogleLoaded, authError: googleAuthError, loadError: googleLoadError } = useGoogleMaps();
  const [engineMode, setEngineMode] = useState(() => (window.google?.maps ? 'google' : 'leaflet'));

  // Selected Pin Coordinates & Resolved Address
  const [selectedCoords, setSelectedCoords] = useState(() => {
    const pLat = parseFloat(initialLat);
    const pLng = parseFloat(initialLng);
    if (!isNaN(pLat) && !isNaN(pLng) && pLat !== 0 && pLng !== 0) {
      return { lat: pLat, lng: pLng };
    }
    return DEFAULT_CENTER;
  });

  const [resolvedAddress, setResolvedAddress] = useState(initialAddress || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  // Sync coords when initialLat / initialLng change from external data (e.g. user profile loaded)
  useEffect(() => {
    const pLat = parseFloat(initialLat);
    const pLng = parseFloat(initialLng);
    if (!isNaN(pLat) && !isNaN(pLng) && pLat !== 0 && pLng !== 0) {
      setSelectedCoords((prev) => {
        if (Math.abs(prev.lat - pLat) > 0.0001 || Math.abs(prev.lng - pLng) > 0.0001) {
          return { lat: pLat, lng: pLng };
        }
        return prev;
      });
      if (initialAddress) setResolvedAddress(initialAddress);
    }
  }, [initialLat, initialLng, initialAddress]);

  // Switch to Leaflet if Google auth/billing/loading error occurs or after timeout
  useEffect(() => {
    if (googleAuthError || googleLoadError) {
      setEngineMode('leaflet');
      return;
    }
    if (isGoogleLoaded && window.google?.maps) {
      setEngineMode('google');
      return;
    }
    const timer = setTimeout(() => {
      if (!window.google?.maps) {
        setEngineMode('leaflet');
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [googleAuthError, googleLoadError, isGoogleLoaded]);

  // Reverse geocode whenever coordinates are changed by click or drag
  const handleCoordsChange = useCallback(
    async (lat, lng) => {
      const fixedLat = parseFloat(lat.toFixed(6));
      const fixedLng = parseFloat(lng.toFixed(6));
      setSelectedCoords({ lat: fixedLat, lng: fixedLng });
      setIsGeocoding(true);

      try {
        const geo = await reverseGeocodeCoordinates(fixedLat, fixedLng);
        const fullAddr = geo.fullAddress || geo.city || `Lat: ${fixedLat}, Lng: ${fixedLng}`;
        setResolvedAddress(fullAddr);

        if (onSelectLocation) {
          onSelectLocation({
            lat: fixedLat,
            lng: fixedLng,
            fullAddress: fullAddr,
            address: geo.fullAddress || fullAddr,
            city: geo.city || '',
            state: geo.state || '',
            pinCode: geo.pinCode || '',
          });
        }
      } catch (err) {
        console.warn('[MapAddressPicker] Reverse geocode error:', err);
        const fallback = `Coordinates: ${fixedLat}, ${fixedLng}`;
        setResolvedAddress(fallback);
        if (onSelectLocation) {
          onSelectLocation({
            lat: fixedLat,
            lng: fixedLng,
            fullAddress: fallback,
            address: fallback,
            city: '',
            state: '',
            pinCode: '',
          });
        }
      } finally {
        setIsGeocoding(false);
      }
    },
    [onSelectLocation]
  );

  // ──────────────────────────────────────────────────────────────────────────
  // 1. GOOGLE MAPS ENGINE
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (engineMode !== 'google' || !isGoogleLoaded || !window.google?.maps || !containerRef.current) {
      return;
    }

    if (!googleMapRef.current) {
      const gMap = new window.google.maps.Map(containerRef.current, {
        center: selectedCoords,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });

      const marker = new window.google.maps.Marker({
        position: selectedCoords,
        map: gMap,
        draggable: true,
        title: 'Drag or click to choose address',
        animation: window.google.maps.Animation.DROP,
        icon: {
          path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
          scale: 1.7,
          fillColor: pinColor,
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          anchor: new window.google.maps.Point(12, 22),
        },
      });

      marker.addListener('dragend', (e) => {
        handleCoordsChange(e.latLng.lat(), e.latLng.lng());
      });

      gMap.addListener('click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        marker.setPosition({ lat, lng });
        handleCoordsChange(lat, lng);
      });

      googleMapRef.current = gMap;
      googleMarkerRef.current = marker;
    } else {
      googleMapRef.current.panTo(selectedCoords);
      if (googleMarkerRef.current) {
        googleMarkerRef.current.setPosition(selectedCoords);
      }
    }

    return () => {
      // Keep map reference or cleanup when unmounting/switching engine
      if (engineMode !== 'google') {
        googleMapRef.current = null;
        googleMarkerRef.current = null;
      }
    };
  }, [engineMode, isGoogleLoaded, selectedCoords, pinColor, handleCoordsChange]);

  // ──────────────────────────────────────────────────────────────────────────
  // 2. LEAFLET / OSM ENGINE FALLBACK (with strict initialization safety)
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (engineMode !== 'leaflet' || !containerRef.current) return;

    // Safety: If container already has a leaflet instance but leafletMapRef is missing, reset it
    if (containerRef.current._leaflet_id && !leafletMapRef.current) {
      containerRef.current._leaflet_id = null;
      containerRef.current.innerHTML = '';
    }

    if (!leafletMapRef.current && !containerRef.current._leaflet_id) {
      try {
        const lMap = L.map(containerRef.current, {
          center: [selectedCoords.lat, selectedCoords.lng],
          zoom: 15,
          zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(lMap);

        const pinHtml = `
          <div class="map-picker-pin" style="background: ${pinColor};">
            <span class="map-picker-pin-emoji">${pinEmoji}</span>
          </div>
        `;

        const customIcon = L.divIcon({
          className: 'map-picker-pin-wrapper',
          html: pinHtml,
          iconSize: [34, 34],
          iconAnchor: [17, 34],
        });

        const marker = L.marker([selectedCoords.lat, selectedCoords.lng], {
          icon: customIcon,
          draggable: true,
        }).addTo(lMap);

        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          handleCoordsChange(pos.lat, pos.lng);
        });

        lMap.on('click', (e) => {
          marker.setLatLng(e.latlng);
          handleCoordsChange(e.latlng.lat, e.latlng.lng);
        });

        leafletMapRef.current = lMap;
        leafletMarkerRef.current = marker;

        setTimeout(() => {
          try { lMap.invalidateSize(); } catch {}
        }, 200);
      } catch (err) {
        console.warn('[MapAddressPicker] Leaflet init caught:', err);
      }
    } else if (leafletMapRef.current && leafletMarkerRef.current) {
      try {
        leafletMarkerRef.current.setLatLng([selectedCoords.lat, selectedCoords.lng]);
        leafletMapRef.current.panTo([selectedCoords.lat, selectedCoords.lng]);
      } catch {}
    }

    return () => {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
        leafletMarkerRef.current = null;
      }
      if (containerRef.current) {
        containerRef.current._leaflet_id = null;
      }
    };
  }, [engineMode, selectedCoords, pinColor, pinEmoji, handleCoordsChange]);

  // Fly/pan map to target coordinates
  const panToCoords = (lat, lng) => {
    if (engineMode === 'google' && googleMapRef.current && googleMarkerRef.current) {
      const pos = { lat, lng };
      googleMapRef.current.panTo(pos);
      googleMapRef.current.setZoom(16);
      googleMarkerRef.current.setPosition(pos);
    } else if (leafletMapRef.current && leafletMarkerRef.current) {
      leafletMapRef.current.flyTo([lat, lng], 16, { duration: 1 });
      leafletMarkerRef.current.setLatLng([lat, lng]);
    }
    handleCoordsChange(lat, lng);
  };

  // Search Address Handler (no nested <form> so safe inside parent forms like UserProfileForm)
  const handleSearchSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!searchQuery.trim()) return;

    try {
      setIsGeocoding(true);
      const query = encodeURIComponent(searchQuery.trim());
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`
      );
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          panToCoords(lat, lng);
        } else {
          alert('Location not found. Please try another search keyword or click on the map.');
        }
      }
    } catch (err) {
      console.warn('[MapAddressPicker] Search error:', err);
    } finally {
      setIsGeocoding(false);
    }
  };

  // Auto-Detect Live GPS with reliable fallback
  const handleDetectLiveGps = async () => {
    setIsDetectingGps(true);
    try {
      const pos = await getReliableCurrentPosition({ forceFresh: true });
      if (pos && pos.lat != null && pos.lng != null) {
        panToCoords(pos.lat, pos.lng);
      } else {
        alert('Could not acquire current location. Please search your area or click on the map.');
      }
    } finally {
      setIsDetectingGps(false);
    }
  };

  return (
    <div className="map-address-picker">
      {/* Top bar with Search and GPS detect */}
      <div className="map-picker-topbar">
        <div className="map-picker-title-wrap">
          <MapPin size={16} color={pinColor} />
          <span>{label}</span>
        </div>

        <div className="map-picker-search-form" role="search">
          <input
            type="text"
            className="map-picker-search-input"
            placeholder="Search locality, street, landmark..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchSubmit(e);
              }
            }}
          />
          <button
            type="button"
            className="map-picker-search-btn"
            onClick={handleSearchSubmit}
            disabled={isGeocoding}
          >
            <Search size={12} /> {isGeocoding ? 'Searching...' : 'Search'}
          </button>
        </div>

        <button
          type="button"
          className="map-picker-gps-btn"
          onClick={handleDetectLiveGps}
          disabled={isDetectingGps}
        >
          <Locate size={13} className={isDetectingGps ? 'animate-spin' : ''} />
          <span>{isDetectingGps ? 'Detecting...' : '📍 My GPS'}</span>
        </button>
      </div>

      {/* Map Canvas */}
      <div
        ref={containerRef}
        className="map-picker-canvas"
        style={{ height }}
      />

      {/* Footer with Selected Location Details */}
      <div className="map-picker-footer">
        <div className="map-picker-info-text">
          <CheckCircle2 size={15} color="#34A853" />
          <span>
            {isGeocoding ? (
              <em>Resolving street address...</em>
            ) : resolvedAddress ? (
              <>Selected: <strong>{resolvedAddress}</strong></>
            ) : (
              'Click anywhere on map to select address'
            )}
          </span>
        </div>

        <div className="map-picker-coords">
          {selectedCoords.lat.toFixed(5)}, {selectedCoords.lng.toFixed(5)}
        </div>

        <div className="map-picker-hint">
          💡 Click anywhere on the map or drag the pin to pinpoint the exact entrance or building.
        </div>
      </div>
    </div>
  );
};

export default MapAddressPicker;
