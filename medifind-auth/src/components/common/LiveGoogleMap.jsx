import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Navigation,
  Compass,
  MapPin,
  Building2,
  ExternalLink,
  Layers,
  Locate,
  Route,
  AlertCircle,
  X,
  Phone,
  Bed,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import useGoogleMaps from '../../hooks/useGoogleMaps';
import useLiveLocation from '../../hooks/useLiveLocation';
import {
  calculateDistanceKm,
  formatDistance,
  estimateDriveTime,
  hasMapsAuthError,
} from '../../services/googleMapsService';
import './LiveGoogleMap.css';

/**
 * High-End Live Google Maps & GPS Geolocation Component
 * Supports real-time GPS tracking, hospital markers, interactive popups,
 * turn-by-turn directions, recentering, and resilient dual-engine rendering.
 */
const LiveGoogleMap = ({
  hospitals = [],
  selectedHospitalId = null,
  onSelectHospital = null,
  centerCoords = null,
  userProfileLocation = null,
  ambulanceCoords = null,
  autoRouteDestination = null,
  zoom = 13,
  height = '480px',
  showControls = true,
  autoTrackLocation = false,
  className = '',
}) => {
  const mapContainerRef = useRef(null);
  const googleMapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const leafletMarkersRef = useRef([]);
  const googleUserMarkerRef = useRef(null);
  const googleUserCircleRef = useRef(null);
  const googleProfileMarkerRef = useRef(null);
  const googleAmbulanceMarkerRef = useRef(null);
  const leafletUserMarkerRef = useRef(null);
  const leafletUserCircleRef = useRef(null);
  const leafletProfileMarkerRef = useRef(null);
  const leafletAmbulanceMarkerRef = useRef(null);
  const leafletRoutePolylineRef = useRef(null);

  // Load Google Maps SDK & Live Location
  const { isLoaded: isGoogleLoaded, authError: googleAuthError } = useGoogleMaps();
  const {
    coords: userCoords,
    hasRealGps,
    isTracking,
    isDetecting,
    addressInfo,
    startLiveTracking,
    stopLiveTracking,
    detectCurrentLocation,
  } = useLiveLocation({ autoStart: autoTrackLocation });

  // Component UI state
  const [engineMode, setEngineMode] = useState(() => (hasMapsAuthError() ? 'leaflet' : 'google'));
  const [mapType, setMapType] = useState('roadmap'); // 'roadmap' | 'satellite' | 'hybrid' | 'terrain'
  const [radiusFilter, setRadiusFilter] = useState('all'); // 'all' | '5' | '10' | '25'
  const [activeHospital, setActiveHospital] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Fallback to Leaflet if Google auth/billing error is triggered
  useEffect(() => {
    if (googleAuthError || (!isGoogleLoaded && hasMapsAuthError())) {
      setEngineMode('leaflet');
    }
  }, [googleAuthError, isGoogleLoaded]);

  // Clean up Leaflet and Google Maps on unmount
  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
      }
      if (googleMapRef.current) {
        googleMapRef.current = null;
      }
    };
  }, []);

  // Initial active hospital matching prop
  useEffect(() => {
    if (selectedHospitalId && hospitals.length > 0) {
      const found = hospitals.find((h) => (h._id || h.id) === selectedHospitalId);
      if (found) setActiveHospital(found);
    }
  }, [selectedHospitalId, hospitals]);

  // Resolved Center: user GPS or default
  const effectiveCenter = useMemo(() => {
    if (centerCoords?.lat && centerCoords?.lng) {
      return { lat: Number(centerCoords.lat), lng: Number(centerCoords.lng) };
    }
    if (userCoords?.lat && userCoords?.lng) {
      return { lat: userCoords.lat, lng: userCoords.lng };
    }
    return { lat: 22.5726, lng: 88.3639 }; // Kolkata default center
  }, [centerCoords, userCoords]);

  // Resolved User Profile Location
  const effectiveProfilePos = useMemo(() => {
    if (!userProfileLocation) return null;
    let lat = userProfileLocation.lat;
    let lng = userProfileLocation.lng;
    if (lat == null && userProfileLocation.coordinates && userProfileLocation.coordinates.length === 2) {
      lng = userProfileLocation.coordinates[0];
      lat = userProfileLocation.coordinates[1];
    }
    if (lat == null && userProfileLocation.latitude) {
      lat = Number(userProfileLocation.latitude);
      lng = Number(userProfileLocation.longitude);
    }
    if (lat != null && lng != null && !isNaN(lat) && !isNaN(lng)) {
      return {
        lat: Number(lat),
        lng: Number(lng),
        label: userProfileLocation.label || userProfileLocation.city || userProfileLocation.address || 'Profile Location',
      };
    }
    return null;
  }, [userProfileLocation]);

  // Normalize hospital coordinates
  const processedHospitals = useMemo(() => {
    return hospitals
      .map((hosp, idx) => {
        let lat = hosp.location?.coordinates?.[1];
        let lng = hosp.location?.coordinates?.[0];

        // Fallbacks for direct fields
        if (lat == null || lng == null) {
          lat = hosp.latitude != null ? Number(hosp.latitude) : null;
          lng = hosp.longitude != null ? Number(hosp.longitude) : null;
        }

        // If no coordinates, offset around center for demonstration
        if (lat == null || lng == null || (lat === 0 && lng === 0)) {
          const angle = (idx / (hospitals.length || 1)) * 2 * Math.PI;
          const radiusKm = 1.2 + (idx % 4) * 0.8;
          lat = effectiveCenter.lat + (radiusKm / 111) * Math.sin(angle);
          lng = effectiveCenter.lng + (radiusKm / (111 * Math.cos((effectiveCenter.lat * Math.PI) / 180))) * Math.cos(angle);
        }

        const distanceKm = calculateDistanceKm(
          userCoords?.lat || effectiveCenter.lat,
          userCoords?.lng || effectiveCenter.lng,
          lat,
          lng
        );

        return {
          ...hosp,
          lat,
          lng,
          distanceKm,
        };
      })
      .filter((hosp) => {
        if (radiusFilter === 'all') return true;
        const maxKm = Number(radiusFilter);
        return hosp.distanceKm == null || hosp.distanceKm <= maxKm;
      });
  }, [hospitals, effectiveCenter, userCoords, radiusFilter]);

  // ──────────────────────────────────────────────────────────────────────────
  // 1. Google Maps Initialization & Updates
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (
      engineMode !== 'google' ||
      !isGoogleLoaded ||
      !window.google?.maps ||
      typeof window.google.maps.Map !== 'function' ||
      !mapContainerRef.current
    ) {
      if (
        engineMode === 'google' &&
        isGoogleLoaded &&
        typeof window.google?.maps?.Map !== 'function'
      ) {
        setEngineMode('leaflet');
      }
      return;
    }

    // Clean up Leaflet map if previously mounted
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
    }

    if (!googleMapRef.current) {
      try {
        const gMap = new window.google.maps.Map(mapContainerRef.current, {
          center: effectiveCenter,
          zoom: zoom,
          mapTypeId: mapType,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: [
            {
              featureType: 'poi.medical',
              elementType: 'all',
              stylers: [{ visibility: 'on' }, { hue: '#4285F4' }],
            },
          ],
        });

        googleMapRef.current = gMap;

        // Directions renderer
        if (typeof window.google?.maps?.DirectionsRenderer === 'function') {
          directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
            map: gMap,
            suppressMarkers: true,
            polylineOptions: {
              strokeColor: '#4285F4',
              strokeWeight: 6,
              strokeOpacity: 0.85,
            },
          });
        }
      } catch (err) {
        console.warn('[LiveGoogleMap] Google Maps initialization failed, switching to Leaflet:', err);
        setEngineMode('leaflet');
        return;
      }
    }
  }, [engineMode, isGoogleLoaded, zoom, mapType]);

  // Update Google Map Type
  useEffect(() => {
    if (googleMapRef.current && window.google?.maps) {
      googleMapRef.current.setMapTypeId(mapType);
    }
  }, [mapType]);

  const hasAutoCenteredRef = useRef(false);

  // Auto-center on user's current location when GPS becomes available
  useEffect(() => {
    if (!hasAutoCenteredRef.current && userCoords?.lat && userCoords?.lng) {
      const isExplicitCenter = centerCoords?.lat && centerCoords?.lng;
      if (!isExplicitCenter && (hasRealGps || userCoords.lat !== 22.5726)) {
        if (engineMode === 'google' && googleMapRef.current) {
          googleMapRef.current.panTo({ lat: userCoords.lat, lng: userCoords.lng });
          googleMapRef.current.setZoom(14);
          hasAutoCenteredRef.current = true;
        } else if (leafletMapRef.current) {
          leafletMapRef.current.flyTo([userCoords.lat, userCoords.lng], 14, { duration: 1 });
          hasAutoCenteredRef.current = true;
        }
      }
    }
  }, [hasRealGps, userCoords, engineMode, centerCoords]);

  // Update Google User GPS Marker & Accuracy Circle
  useEffect(() => {
    if (engineMode !== 'google' || !googleMapRef.current || !window.google?.maps) return;

    const gMap = googleMapRef.current;
    const userPos = { lat: userCoords.lat, lng: userCoords.lng };

    if (!googleUserMarkerRef.current) {
      googleUserMarkerRef.current = new window.google.maps.Marker({
        position: userPos,
        map: gMap,
        title: 'You Are Here (Live Current Location)',
        zIndex: 9999,
        icon: {
          path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
          scale: 1.6,
          fillColor: '#4285F4',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2.5,
          anchor: new window.google.maps.Point(12, 22),
        },
      });

      const userWindow = new window.google.maps.InfoWindow({
        content: `<div style="padding: 6px 10px; font-family: inherit; min-width: 150px;">
          <strong style="color: #4285F4; font-size: 13px;">📍 You Are Here</strong>
          <div style="font-size: 11px; color: #334155; margin-top: 3px;">
            ${addressInfo.city || addressInfo.fullAddress || 'Current Live Location'}
          </div>
          <div style="font-size: 10px; color: #34A853; font-weight: 600; margin-top: 3px;">
            ● GPS: ${userPos.lat.toFixed(4)}, ${userPos.lng.toFixed(4)}
          </div>
        </div>`,
      });

      googleUserMarkerRef.current.addListener('click', () => {
        userWindow.open(gMap, googleUserMarkerRef.current);
      });

      googleUserCircleRef.current = new window.google.maps.Circle({
        map: gMap,
        center: userPos,
        radius: userCoords.accuracy || 45,
        fillColor: '#4285F4',
        fillOpacity: 0.16,
        strokeColor: '#4285F4',
        strokeOpacity: 0.5,
        strokeWeight: 1.5,
        zIndex: 9998,
      });
    } else {
      googleUserMarkerRef.current.setPosition(userPos);
      if (googleUserCircleRef.current) {
        googleUserCircleRef.current.setCenter(userPos);
        googleUserCircleRef.current.setRadius(userCoords.accuracy || 45);
      }
    }
  }, [engineMode, userCoords, addressInfo]);

  // Update Google Profile Location Marker (Home/Saved Profile)
  useEffect(() => {
    if (engineMode !== 'google' || !googleMapRef.current || !window.google?.maps) return;
    const gMap = googleMapRef.current;

    if (!effectiveProfilePos) {
      if (googleProfileMarkerRef.current) {
        googleProfileMarkerRef.current.setMap(null);
        googleProfileMarkerRef.current = null;
      }
      return;
    }

    const pos = { lat: effectiveProfilePos.lat, lng: effectiveProfilePos.lng };
    if (!googleProfileMarkerRef.current) {
      const marker = new window.google.maps.Marker({
        position: pos,
        map: gMap,
        title: `Profile Location: ${effectiveProfilePos.label}`,
        zIndex: 9995,
        icon: {
          path: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
          fillColor: '#8b5cf6',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 1.4,
          anchor: new window.google.maps.Point(12, 12),
        },
      });

      const infoWindow = new window.google.maps.InfoWindow({
        content: `<div style="padding: 6px 8px; font-family: inherit;">
          <strong style="color: #7c3aed; font-size: 13px;">🏠 Saved Profile Location</strong>
          <div style="font-size: 12px; color: #475569; margin-top: 3px;">${effectiveProfilePos.label}</div>
        </div>`,
      });

      marker.addListener('click', () => {
        infoWindow.open(gMap, marker);
      });

      googleProfileMarkerRef.current = marker;
    } else {
      googleProfileMarkerRef.current.setPosition(pos);
    }
  }, [engineMode, effectiveProfilePos]);

  // Update Google Ambulance Marker
  useEffect(() => {
    if (engineMode !== 'google' || !googleMapRef.current || !window.google?.maps) return;
    const gMap = googleMapRef.current;

    if (!ambulanceCoords || !ambulanceCoords.lat || !ambulanceCoords.lng) {
      if (googleAmbulanceMarkerRef.current) {
        googleAmbulanceMarkerRef.current.setMap(null);
        googleAmbulanceMarkerRef.current = null;
      }
      return;
    }

    const ambPos = { lat: Number(ambulanceCoords.lat), lng: Number(ambulanceCoords.lng) };

    if (!googleAmbulanceMarkerRef.current) {
      const ambMarker = new window.google.maps.Marker({
        position: ambPos,
        map: gMap,
        title: `🚑 Ambulance (${ambulanceCoords.vehicleNumber || 'En Route'})`,
        zIndex: 10005,
        icon: {
          path: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
          scale: 1.5,
          fillColor: '#EA4335',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          anchor: new window.google.maps.Point(12, 12),
        },
      });

      const ambWindow = new window.google.maps.InfoWindow({
        content: `<div style="padding: 6px 8px; font-family: inherit;">
          <strong style="color: #EA4335; font-size: 13px;">🚨 AMBULANCE EN ROUTE</strong>
          <div style="font-size: 12px; color: #1e293b; margin-top: 3px;">Vehicle: <strong>${ambulanceCoords.vehicleNumber || 'Advanced Life Support'}</strong></div>
          <div style="font-size: 11px; color: #4285F4; margin-top: 2px;">Driver: ${ambulanceCoords.driverName || 'Sunil Verma'}</div>
        </div>`,
      });

      ambMarker.addListener('click', () => {
        ambWindow.open(gMap, ambMarker);
      });

      googleAmbulanceMarkerRef.current = ambMarker;
    } else {
      googleAmbulanceMarkerRef.current.setPosition(ambPos);
    }
  }, [engineMode, ambulanceCoords]);

  // Update Google Hospital Markers
  useEffect(() => {
    if (engineMode !== 'google' || !googleMapRef.current || !window.google?.maps) return;

    // Clear old markers
    googleMarkersRef.current.forEach((m) => m.setMap(null));
    googleMarkersRef.current = [];

    const gMap = googleMapRef.current;

    processedHospitals.forEach((hosp) => {
      const isEmergency = hosp.emergencyService || hosp.emergencyAvailable;
      const isSelected = activeHospital && (activeHospital._id === hosp._id || activeHospital.id === hosp.id);

      const marker = new window.google.maps.Marker({
        position: { lat: hosp.lat, lng: hosp.lng },
        map: gMap,
        title: hosp.hospitalName || hosp.name || 'Hospital',
        icon: {
          path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm-1 4h2v2h2v2h-2v2h-2v-2H9V8h2V6z',
          fillColor: isEmergency ? '#EA4335' : '#34A853',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 1.5,
          scale: isSelected ? 1.6 : 1.3,
          anchor: new window.google.maps.Point(12, 24),
        },
      });

      marker.addListener('click', () => {
        setActiveHospital(hosp);
        if (onSelectHospital) onSelectHospital(hosp);
      });

      googleMarkersRef.current.push(marker);
    });
  }, [engineMode, processedHospitals, activeHospital, onSelectHospital]);

  // ──────────────────────────────────────────────────────────────────────────
  // 2. Leaflet Resilient Hybrid Engine Initialization & Updates
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (engineMode !== 'leaflet' || !mapContainerRef.current) return;

    // Clean up Google Maps instance if present
    if (googleMapRef.current) {
      googleMapRef.current = null;
    }

    if (!leafletMapRef.current) {
      if (mapContainerRef.current._leaflet_id) {
        mapContainerRef.current._leaflet_id = null;
      }

      const lMap = L.map(mapContainerRef.current, {
        center: [effectiveCenter.lat, effectiveCenter.lng],
        zoom: zoom,
        zoomControl: true,
      });

      // Standard OSM Tiles or Satellite ESRI depending on mapType
      const tileUrl =
        mapType === 'satellite' || mapType === 'hybrid'
          ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

      const tileAttr =
        mapType === 'satellite'
          ? '&copy; Esri &mdash; Earthstar Geographics'
          : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

      L.tileLayer(tileUrl, {
        attribution: tileAttr,
        maxZoom: 19,
      }).addTo(lMap);

      leafletMapRef.current = lMap;
    }
  }, [engineMode, zoom, mapType]);

  // Update Leaflet User GPS Marker
  useEffect(() => {
    if (engineMode !== 'leaflet' || !leafletMapRef.current) return;

    const lMap = leafletMapRef.current;
    const userLatLng = [userCoords.lat, userCoords.lng];

    const userIcon = L.divIcon({
      className: 'user-gps-pulse-wrap',
      html: `
        <div class="user-gps-pulse-marker" title="You Are Here">
          <div class="user-gps-pulse-ring"></div>
          <div class="user-gps-label-badge">📍 You Are Here</div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    if (!leafletUserMarkerRef.current) {
      leafletUserMarkerRef.current = L.marker(userLatLng, { icon: userIcon })
        .addTo(lMap)
        .bindPopup(`
          <div style="padding: 4px; font-family: inherit;">
            <strong style="color: #4285F4; font-size: 13px;">📍 You Are Here</strong>
            <div style="font-size: 11px; color: #475569; margin-top: 2px;">
              ${addressInfo.city || addressInfo.fullAddress || 'Live Current Location'}
            </div>
            <div style="font-size: 10px; color: #34A853; font-weight: 600; margin-top: 2px;">
              ● GPS: ${userCoords.lat.toFixed(4)}, ${userCoords.lng.toFixed(4)}
            </div>
          </div>
        `);

      leafletUserCircleRef.current = L.circle(userLatLng, {
        radius: userCoords.accuracy || 45,
        color: '#4285F4',
        fillColor: '#4285F4',
        fillOpacity: 0.16,
        weight: 1.5,
      }).addTo(lMap);
    } else {
      leafletUserMarkerRef.current.setLatLng(userLatLng);
      if (leafletUserCircleRef.current) {
        leafletUserCircleRef.current.setLatLng(userLatLng);
        leafletUserCircleRef.current.setRadius(userCoords.accuracy || 45);
      }
    }
  }, [engineMode, userCoords]);

  // Update Leaflet Profile Location Marker
  useEffect(() => {
    if (engineMode !== 'leaflet' || !leafletMapRef.current) return;
    const lMap = leafletMapRef.current;

    if (!effectiveProfilePos) {
      if (leafletProfileMarkerRef.current) {
        leafletProfileMarkerRef.current.remove();
        leafletProfileMarkerRef.current = null;
      }
      return;
    }

    const pos = [effectiveProfilePos.lat, effectiveProfilePos.lng];
    const profileIcon = L.divIcon({
      className: 'user-profile-home-pin',
      html: `
        <div style="
          background: #8b5cf6;
          width: 32px;
          height: 32px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #ffffff;
          box-shadow: 0 4px 10px rgba(139, 92, 246, 0.45);
          cursor: pointer;
        ">
          <svg style="transform: rotate(45deg); width: 16px; height: 16px; fill: white;" viewBox="0 0 24 24">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
          </svg>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    if (!leafletProfileMarkerRef.current) {
      leafletProfileMarkerRef.current = L.marker(pos, { icon: profileIcon })
        .addTo(lMap)
        .bindPopup(`<strong>🏠 Saved Profile Location</strong><br/>${effectiveProfilePos.label}`);
    } else {
      leafletProfileMarkerRef.current.setLatLng(pos);
    }
  }, [engineMode, effectiveProfilePos]);

  // Update Leaflet Ambulance Marker
  useEffect(() => {
    if (engineMode !== 'leaflet' || !leafletMapRef.current) return;
    const lMap = leafletMapRef.current;

    if (!ambulanceCoords || !ambulanceCoords.lat || !ambulanceCoords.lng) {
      if (leafletAmbulanceMarkerRef.current) {
        leafletAmbulanceMarkerRef.current.remove();
        leafletAmbulanceMarkerRef.current = null;
      }
      return;
    }

    const ambPos = [Number(ambulanceCoords.lat), Number(ambulanceCoords.lng)];

    const ambIcon = L.divIcon({
      className: 'live-ambulance-marker-wrap',
      html: `
        <div class="live-ambulance-marker">
          <div class="ambulance-siren-pulse"></div>
          <div class="ambulance-icon-badge">🚑</div>
          <div class="ambulance-tag">AMBULANCE</div>
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });

    if (!leafletAmbulanceMarkerRef.current) {
      leafletAmbulanceMarkerRef.current = L.marker(ambPos, { icon: ambIcon, zIndexOffset: 1500 })
        .addTo(lMap)
        .bindPopup(`
          <div style="padding: 4px; font-family: inherit;">
            <strong style="color: #EA4335; font-size: 13px;">🚨 AMBULANCE EN ROUTE</strong>
            <div style="font-size: 12px; color: #1e293b; margin-top: 2px;">
              ${ambulanceCoords.vehicleNumber || 'Advanced Life Support'}
            </div>
            <div style="font-size: 11px; color: #4285F4; margin-top: 2px;">
              Driver: ${ambulanceCoords.driverName || 'Sunil Verma'}
            </div>
          </div>
        `);
    } else {
      leafletAmbulanceMarkerRef.current.setLatLng(ambPos);
    }
  }, [engineMode, ambulanceCoords]);

  // Update Leaflet Hospital Markers
  useEffect(() => {
    if (engineMode !== 'leaflet' || !leafletMapRef.current) return;

    const lMap = leafletMapRef.current;

    // Clear old markers
    leafletMarkersRef.current.forEach((m) => m.remove());
    leafletMarkersRef.current = [];

    processedHospitals.forEach((hosp) => {
      const isEmergency = hosp.emergencyService || hosp.emergencyAvailable;
      const isSelected = activeHospital && (activeHospital._id === hosp._id || activeHospital.id === hosp.id);
      const pinColor = isEmergency ? '#EA4335' : '#34A853';

      const hospIcon = L.divIcon({
        className: 'hosp-map-pin-div',
        html: `
          <div style="
            background: ${pinColor};
            width: ${isSelected ? '36px' : '30px'};
            height: ${isSelected ? '36px' : '30px'};
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #ffffff;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            cursor: pointer;
            transition: all 0.2s ease;
          ">
            <svg style="transform: rotate(45deg); width: 16px; height: 16px; fill: white;" viewBox="0 0 24 24">
              <path d="M19 10.5h-5.5V5h-3v5.5H5v3h5.5V19h3v-5.5H19v-3z"/>
            </svg>
          </div>
        `,
        iconSize: [isSelected ? 36 : 30, isSelected ? 36 : 30],
        iconAnchor: [isSelected ? 18 : 15, isSelected ? 36 : 30],
      });

      const marker = L.marker([hosp.lat, hosp.lng], { icon: hospIcon }).addTo(lMap);

      marker.on('click', () => {
        setActiveHospital(hosp);
        if (onSelectHospital) onSelectHospital(hosp);
      });

      leafletMarkersRef.current.push(marker);
    });
  }, [engineMode, processedHospitals, activeHospital, onSelectHospital]);

  // ──────────────────────────────────────────────────────────────────────────
  // 3. Directions & Live Routing
  // ──────────────────────────────────────────────────────────────────────────
  const calculateRouteTo = useCallback(
    (hosp) => {
      if (!hosp) return;
      const origin = { lat: userCoords.lat, lng: userCoords.lng };
      const destination = { lat: hosp.lat, lng: hosp.lng };

      // Case A: Google Maps Directions
      if (engineMode === 'google' && window.google?.maps && directionsRendererRef.current) {
        const directionsService = new window.google.maps.DirectionsService();
        directionsService.route(
          {
            origin,
            destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (status === window.google.maps.DirectionsStatus.OK) {
              directionsRendererRef.current.setDirections(result);
              const leg = result.routes[0]?.legs[0];
              setRouteInfo({
                distance: leg?.distance?.text || formatDistance(hosp.distanceKm),
                duration: leg?.duration?.text || estimateDriveTime(hosp.distanceKm),
                destinationName: hosp.hospitalName || hosp.name,
                destination: destination,
              });
            } else {
              // Direct straight line fallback
              fallbackRouteSummary(hosp);
            }
          }
        );
      } else if (leafletMapRef.current) {
        // Case B: Leaflet Straight/Curved route line
        if (leafletRoutePolylineRef.current) {
          leafletRoutePolylineRef.current.remove();
        }

        const latlngs = [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ];

        leafletRoutePolylineRef.current = L.polyline(latlngs, {
          color: '#4285F4',
          weight: 5,
          opacity: 0.85,
          dashArray: '8, 8',
        }).addTo(leafletMapRef.current);

        leafletMapRef.current.fitBounds(latlngs, { padding: [60, 60] });
        fallbackRouteSummary(hosp);
      }
    },
    [userCoords, engineMode]
  );

  const fallbackRouteSummary = (hosp) => {
    const dist = hosp.distanceKm || calculateDistanceKm(userCoords.lat, userCoords.lng, hosp.lat, hosp.lng);
    setRouteInfo({
      distance: formatDistance(dist),
      duration: estimateDriveTime(dist),
      destinationName: hosp.hospitalName || hosp.name,
      destination: { lat: hosp.lat, lng: hosp.lng },
    });
  };

  // Automatically calculate route when autoRouteDestination changes (Emergency Auto Direction)
  useEffect(() => {
    if (autoRouteDestination && autoRouteDestination.lat && autoRouteDestination.lng) {
      calculateRouteTo({
        lat: Number(autoRouteDestination.lat),
        lng: Number(autoRouteDestination.lng),
        hospitalName: autoRouteDestination.name || 'Emergency Assigned Hospital',
        distanceKm: calculateDistanceKm(userCoords.lat, userCoords.lng, autoRouteDestination.lat, autoRouteDestination.lng),
      });
    }
  }, [autoRouteDestination, calculateRouteTo, userCoords]);

  const clearRoute = () => {
    setRouteInfo(null);
    if (directionsRendererRef.current) {
      directionsRendererRef.current.set('directions', null);
    }
    if (leafletRoutePolylineRef.current) {
      leafletRoutePolylineRef.current.remove();
      leafletRoutePolylineRef.current = null;
    }
  };

  // Recenter Map on User GPS
  const handleRecenter = () => {
    const target = { lat: userCoords.lat, lng: userCoords.lng };
    if (engineMode === 'google' && googleMapRef.current) {
      googleMapRef.current.panTo(target);
      googleMapRef.current.setZoom(14);
    } else if (leafletMapRef.current) {
      leafletMapRef.current.flyTo([target.lat, target.lng], 14, { duration: 1 });
    }
    setStatusMessage('Recentered to your live GPS coordinates.');
    setTimeout(() => setStatusMessage(''), 2500);
  };

  // Detect fresh current location and actively pan/zoom the map to it
  const handleNearMe = async () => {
    const pos = await detectCurrentLocation({ forceFresh: true });
    if (pos?.latitude != null && pos?.longitude != null) {
      if (engineMode === 'google' && googleMapRef.current) {
        googleMapRef.current.panTo({ lat: pos.latitude, lng: pos.longitude });
        googleMapRef.current.setZoom(14);
      } else if (leafletMapRef.current) {
        leafletMapRef.current.flyTo([pos.latitude, pos.longitude], 14, { duration: 1 });
      }
      setStatusMessage(
        pos.city ? `Centered on current location: ${pos.city}` : 'Centered on your current location.'
      );
      setTimeout(() => setStatusMessage(''), 3000);
    } else {
      setStatusMessage('Unable to detect current location.');
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  // Toggle Live GPS Tracking
  const handleToggleTracking = () => {
    if (isTracking) {
      stopLiveTracking();
      setStatusMessage('Live GPS tracking paused.');
    } else {
      startLiveTracking();
      setStatusMessage('Live GPS tracking active. Watching coordinates...');
    }
    setTimeout(() => setStatusMessage(''), 3000);
  };

  return (
    <div className={`live-map-wrapper ${className}`}>
      {/* ── Top Bar Controls ── */}
      {showControls && (
        <div className="live-map-topbar">
          {/* Live Status Pill */}
          <div className="live-map-status-pill">
            <span className={`live-gps-beacon-dot ${isTracking ? '' : 'off'}`} />
            <span>{isTracking ? 'LIVE GPS TRACKING' : 'GPS POSITION ACTIVE'}</span>
            <small style={{ opacity: 0.7, marginLeft: '4px' }}>
              ({userCoords.lat.toFixed(3)}, {userCoords.lng.toFixed(3)})
            </small>
          </div>

          {/* Action Buttons */}
          <div className="live-map-controls-group">
            {/* Live GPS Tracker Toggle */}
            <button
              type="button"
              className={`live-map-action-btn ${isTracking ? 'active' : ''}`}
              onClick={handleToggleTracking}
              title={isTracking ? 'Pause GPS tracking' : 'Start live tracking'}
            >
              <Navigation size={14} />
              <span>{isTracking ? 'Tracking Live' : 'Start Live GPS'}</span>
            </button>

            {/* Refresh GPS Location Button */}
            <button
              type="button"
              className="live-map-action-btn"
              onClick={handleNearMe}
              disabled={isDetecting}
              title="Detect precise current location"
            >
              <Locate size={14} className={isDetecting ? 'animate-spin' : ''} />
              <span>{isDetecting ? 'Detecting...' : 'Near Me'}</span>
            </button>

            {/* Profile Location Jump Button */}
            {effectiveProfilePos && (
              <button
                type="button"
                className="live-map-action-btn"
                onClick={() => {
                  if (engineMode === 'google' && googleMapRef.current) {
                    googleMapRef.current.panTo({ lat: effectiveProfilePos.lat, lng: effectiveProfilePos.lng });
                    googleMapRef.current.setZoom(14);
                  } else if (leafletMapRef.current) {
                    leafletMapRef.current.flyTo([effectiveProfilePos.lat, effectiveProfilePos.lng], 14);
                  }
                  setStatusMessage('Centered to your Saved Profile Location.');
                  setTimeout(() => setStatusMessage(''), 2500);
                }}
                title="Pan to Saved Profile Location"
                style={{ borderColor: 'rgba(139, 92, 246, 0.4)' }}
              >
                <MapPin size={14} color="#8b5cf6" />
                <span>Profile Pin</span>
              </button>
            )}

            {/* Map Engine Toggle */}
            <button
              type="button"
              className="live-map-action-btn"
              onClick={() => setEngineMode(engineMode === 'google' ? 'leaflet' : 'google')}
              title="Toggle Google Maps or Hybrid OpenStreetMap"
            >
              <Layers size={14} />
              <span>{engineMode === 'google' ? 'Google Maps' : 'Hybrid OSM'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Active Route Banner ── */}
      {routeInfo && (
        <div className="live-map-route-banner">
          <div className="live-map-route-icon">
            <Route size={20} />
          </div>
          <div className="live-map-route-info">
            <h5>Route to {routeInfo.destinationName}</h5>
            <div className="live-map-route-meta">
              <span>Drive: <strong>{routeInfo.duration}</strong></span>
              <span>Distance: <strong>{routeInfo.distance}</strong></span>
            </div>
          </div>
          <button className="live-map-route-close" onClick={clearRoute} title="Close Route">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Map Canvas ── */}
      <div
        ref={mapContainerRef}
        className="live-map-canvas"
        style={{ height }}
      />

      {/* ── Radius Filter Bar ── */}
      {showControls && (
        <div className="live-map-filter-bar">
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', paddingLeft: '4px' }}>Radius:</span>
          {['all', '5', '10', '25'].map((rad) => (
            <button
              key={rad}
              type="button"
              className={`live-map-filter-chip ${radiusFilter === rad ? 'active' : ''}`}
              onClick={() => setRadiusFilter(rad)}
            >
              {rad === 'all' ? 'All' : `< ${rad}km`}
            </button>
          ))}
        </div>
      )}

      {/* ── Recenter Floating Button ── */}
      <button
        type="button"
        className="live-map-recenter-btn"
        onClick={handleRecenter}
        title="Recenter to my live GPS location"
      >
        <Locate size={20} />
      </button>

      {/* ── Selected Hospital Card Popup Overlay ── */}
      {activeHospital && (
        <div className="live-map-pin-card">
          <div className="live-map-pin-header">
            <div>
              <h4 className="live-map-pin-title">
                {activeHospital.hospitalName || activeHospital.name}
              </h4>
              <p className="live-map-pin-sub">
                <MapPin size={13} color="#4285F4" />
                <span>
                  {activeHospital.address?.city || activeHospital.city || 'India'} •{' '}
                  {activeHospital.hospitalType || 'Facility'}
                </span>
              </p>
            </div>
            <button className="live-map-pin-close" onClick={() => setActiveHospital(null)}>
              <X size={15} />
            </button>
          </div>

          <div className="live-map-pin-badges">
            {activeHospital.emergencyService || activeHospital.emergencyAvailable ? (
              <span className="live-map-badge emergency">
                <ShieldAlert size={12} /> 24/7 Emergency Active
              </span>
            ) : null}

            <span className="live-map-badge distance">
              <Compass size={12} />{' '}
              {activeHospital.distanceKm != null ? formatDistance(activeHospital.distanceKm) : 'Nearby'}{' '}
              from you
            </span>

            {activeHospital.availableBeds != null || activeHospital.numberOfBeds != null ? (
              <span className="live-map-badge beds">
                <Bed size={12} />{' '}
                {activeHospital.availableBeds ?? activeHospital.numberOfBeds} Beds
              </span>
            ) : null}
          </div>

          <div className="live-map-pin-actions">
            <button
              type="button"
              className="live-map-btn-primary"
              onClick={() => calculateRouteTo(activeHospital)}
            >
              <Route size={14} />
              <span>Show Live Route</span>
            </button>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activeHospital.lat},${activeHospital.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="live-map-btn-secondary"
            >
              <ExternalLink size={14} />
              <span>Google Maps App</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveGoogleMap;
