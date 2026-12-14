import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

const createPinIcon = (bg, labelHtml, pulse = false) =>
  L.divIcon({
    className: 'sos-leaflet-custom-icon',
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;">
        ${
          pulse
            ? `<span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:${bg};opacity:0.25;animation:sosLeafletPulse 1.6s infinite;"></span>`
            : ''
        }
        <div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:#fff;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;font-family:system-ui,sans-serif;">
          ${labelHtml}
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

export default function EmergencyMap({
  patientCoords = null, // [lat, lng]
  hospitals = [],
  ambulanceCoords = null, // [lat, lng]
  ambulanceLabel = 'Assigned Ambulance',
  emergencyRequests = null, // Array of SOSRequest objects for Admin multi-pin map
  selectedRequestId = null,
  onSelectRequest = null,
  allowPinDrag = false,
  onPinDragEnd = null,
  allowMapClick = false,
  onMapClick = null,
  height = '320px',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const hasValidSingleCoords =
    Array.isArray(patientCoords) &&
    patientCoords.length === 2 &&
    !Number.isNaN(Number(patientCoords[0])) &&
    !Number.isNaN(Number(patientCoords[1]));

  const validMultiRequests = Array.isArray(emergencyRequests)
    ? emergencyRequests.filter(
        (r) =>
          Array.isArray(r.location?.coordinates) &&
          r.location.coordinates.length === 2 &&
          !Number.isNaN(Number(r.location.coordinates[0])) &&
          !Number.isNaN(Number(r.location.coordinates[1]))
      )
    : [];

  const hasAnyRenderablePoint =
    hasValidSingleCoords || validMultiRequests.length > 0 || hospitals.length > 0 || allowMapClick;

  useEffect(() => {
    if (!containerRef.current || !hasAnyRenderablePoint) return;

    if (!mapRef.current) {
      const initialCenter = hasValidSingleCoords
        ? [Number(patientCoords[0]), Number(patientCoords[1])]
        : validMultiRequests.length > 0
        ? [
            Number(validMultiRequests[0].location.coordinates[1]),
            Number(validMultiRequests[0].location.coordinates[0]),
          ]
        : [22.5726, 88.3639];

      mapRef.current = L.map(containerRef.current, {
        center: initialCenter,
        zoom: hasValidSingleCoords || validMultiRequests.length > 0 ? 13 : 5,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapRef.current);

      layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
    }

    const map = mapRef.current;
    map.off('click');
    if (allowMapClick && onMapClick) {
      map.on('click', (e) => {
        onMapClick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }
    const layer = layerGroupRef.current;
    layer.clearLayers();

    const bounds = [];

    // 1. Single patient marker
    if (hasValidSingleCoords) {
      const lat = Number(patientCoords[0]);
      const lng = Number(patientCoords[1]);
      bounds.push([lat, lng]);

      const marker = L.marker([lat, lng], {
        draggable: Boolean(allowPinDrag),
        icon: createPinIcon('#EA4335', 'SOS', true),
      });

      marker.bindPopup(
        `<strong>Patient GPS Location</strong><br/>${lat.toFixed(5)}, ${lng.toFixed(5)}${
          allowPinDrag ? '<br/><em>Drag pin to fine-tune location</em>' : ''
        }`
      );

      if (allowPinDrag && onPinDragEnd) {
        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onPinDragEnd(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        });
      }

      marker.addTo(layer);
    }

    // 2. Nearby hospital markers
    hospitals.forEach((hosp) => {
      const coords = hosp?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) return;
      const hLat = Number(coords[1]);
      const hLng = Number(coords[0]);
      if (Number.isNaN(hLat) || Number.isNaN(hLng)) return;

      bounds.push([hLat, hLng]);
      const hospMarker = L.marker([hLat, hLng], {
        icon: createPinIcon(hosp.isVerifiedPartner ? '#34A853' : '#4285F4', 'H', false),
      });

      hospMarker.bindPopup(
        `<div style="min-width:170px">
          <strong>${hosp.name || 'Hospital'}</strong><br/>
          <span style="font-size:12px;color:#475569">${hosp.address || ''}</span><br/>
          ${hosp.distanceKm != null ? `<span style="font-size:12px;font-weight:600">${hosp.distanceKm} km away</span>` : ''}
          ${hosp.phone ? `<br/><a href="tel:${hosp.phone}" style="color:#174EA6;font-weight:600">Call ${hosp.phone}</a>` : ''}
        </div>`
      );
      hospMarker.addTo(layer);
    });

    // 3. Assigned Ambulance live location marker
    if (
      Array.isArray(ambulanceCoords) &&
      ambulanceCoords.length === 2 &&
      !Number.isNaN(Number(ambulanceCoords[0])) &&
      !Number.isNaN(Number(ambulanceCoords[1]))
    ) {
      const aLat = Number(ambulanceCoords[0]);
      const aLng = Number(ambulanceCoords[1]);
      bounds.push([aLat, aLng]);
      const ambMarker = L.marker([aLat, aLng], {
        icon: createPinIcon('#174EA6', 'AMB', true),
      });
      ambMarker.bindPopup(`<strong>${ambulanceLabel}</strong>`);
      ambMarker.addTo(layer);
    }

    // 4. Admin multi-SOS markers
    validMultiRequests.forEach((req) => {
      const rLat = Number(req.location.coordinates[1]);
      const rLng = Number(req.location.coordinates[0]);
      const isSelected = selectedRequestId && String(req._id) === String(selectedRequestId);
      const isActive = !['resolved', 'cancelled'].includes(req.status);

      bounds.push([rLat, rLng]);
      const reqMarker = L.marker([rLat, rLng], {
        icon: createPinIcon(
          isSelected ? '#174EA6' : isActive ? '#EA4335' : '#64748B',
          'SOS',
          isActive
        ),
      });

      reqMarker.bindPopup(
        `<div style="min-width:180px">
          <strong>${req.emergencyId}</strong><br/>
          <span>${req.patientDetails?.name || 'Patient'} — ${req.emergencyLabel || req.emergencyType}</span><br/>
          <span style="font-size:12px;color:#475569">Status: ${req.status?.replace(/_/g, ' ')}</span>
        </div>`
      );

      if (onSelectRequest) {
        reqMarker.on('click', () => onSelectRequest(req));
      }

      reqMarker.addTo(layer);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 150);
  }, [
    hasAnyRenderablePoint,
    hasValidSingleCoords,
    patientCoords?.[0],
    patientCoords?.[1],
    hospitals,
    ambulanceCoords?.[0],
    ambulanceCoords?.[1],
    ambulanceLabel,
    emergencyRequests,
    selectedRequestId,
    allowPinDrag,
    allowMapClick,
  ]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  if (!hasAnyRenderablePoint) {
    return (
      <div className="sos-map-empty" style={{ height }}>
        <MapPin size={24} />
        <strong>Awaiting Real GPS Coordinates</strong>
        <p>Enable browser location or enter coordinates manually to display the live emergency map.</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="sos-leaflet-canvas"
      style={{ height, width: '100%', borderRadius: '14px', overflow: 'hidden' }}
    />
  );
}
