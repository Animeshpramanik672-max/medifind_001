import React, { useState } from 'react';
import {
  MapPin,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Navigation,
  Edit3,
  Search,
} from 'lucide-react';
import EmergencyMap from './EmergencyMap';

const STATUS_DISPLAY = {
  detecting: { label: 'Detecting location...', tone: 'blue', icon: Loader2, spin: true },
  detected: { label: 'GPS Location Locked', tone: 'green', icon: CheckCircle2 },
  manual: { label: 'Manual Location Selected', tone: 'amber', icon: Edit3 },
  denied: { label: 'GPS Permission Denied', tone: 'red', icon: AlertTriangle },
  unavailable: { label: 'Location Unavailable', tone: 'red', icon: AlertTriangle },
  timeout: { label: 'GPS Timeout', tone: 'amber', icon: AlertTriangle },
  idle: { label: 'Awaiting GPS Check', tone: 'grey', icon: MapPin },
};

export default function GPSLocationCard({
  gpsState,
  hospitals = [],
  onRefreshGps,
  onManualUpdate,
}) {
  const [editing, setEditing] = useState(false);
  const [manualAddress, setManualAddress] = useState(gpsState?.address || '');
  const [manualLat, setManualLat] = useState(gpsState?.latitude ?? '');
  const [manualLng, setManualLng] = useState(gpsState?.longitude ?? '');
  const [addressSearch, setAddressSearch] = useState('');
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [searchMessage, setSearchMessage] = useState(null);

  const handleAddressSearch = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const q = addressSearch.trim();
    if (!q) return;
    setSearchingAddress(true);
    setSearchMessage(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      if (res.ok) {
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          const item = results[0];
          const lat = Number(parseFloat(item.lat).toFixed(6));
          const lng = Number(parseFloat(item.lon).toFixed(6));
          onManualUpdate({
            latitude: lat,
            longitude: lng,
            address: item.display_name || q,
            manuallyAdjusted: true,
          });
          setSearchMessage(null);
          return;
        }
      }
      setSearchMessage('Location not found. Try a broader city/area name or click on the map below.');
    } catch {
      setSearchMessage('Address lookup unavailable right now. Enter coordinates or click on the map.');
    } finally {
      setSearchingAddress(false);
    }
  };

  const meta = STATUS_DISPLAY[gpsState?.status || 'idle'] || STATUS_DISPLAY.idle;
  const StatusIcon = meta.icon;

  const hasCoords =
    gpsState?.latitude != null &&
    gpsState?.longitude != null &&
    !Number.isNaN(Number(gpsState.latitude)) &&
    !Number.isNaN(Number(gpsState.longitude));

  const googleMapsUrl = hasCoords
    ? `https://www.google.com/maps?q=${gpsState.latitude},${gpsState.longitude}`
    : null;

  const openManualEditor = () => {
    setManualAddress(gpsState?.address || '');
    setManualLat(gpsState?.latitude ?? '');
    setManualLng(gpsState?.longitude ?? '');
    setEditing((prev) => !prev);
  };

  const handleSaveManual = (e) => {
    e.preventDefault();
    const parsedLat = Number(manualLat);
    const parsedLng = Number(manualLng);
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      return;
    }
    onManualUpdate({
      latitude: parsedLat,
      longitude: parsedLng,
      address: manualAddress.trim(),
      manuallyAdjusted: true,
    });
    setEditing(false);
  };

  return (
    <section className="sos-panel">
      <div className="sos-panel-header">
        <div>
          <span className="sos-step-badge">REAL-TIME GPS</span>
          <h3>Patient Location & Map Preview</h3>
        </div>

        <div className={`sos-gps-badge tone-${meta.tone}`}>
          <StatusIcon size={14} className={meta.spin ? 'sos-spin' : ''} />
          <span>{meta.label}</span>
        </div>
      </div>

      {gpsState?.error && (
        <div className="sos-gps-error-box">
          <AlertTriangle size={16} />
          <div>
            <strong>{meta.label}</strong>
            <p>{gpsState.error}</p>
          </div>
        </div>
      )}

      <div className="sos-gps-details">
        <div className="sos-gps-address-row">
          <MapPin size={18} className="sos-pin-accent" />
          <div>
            <small>Resolved Address</small>
            <strong>
              {gpsState?.address ||
                (hasCoords
                  ? `${Number(gpsState.latitude).toFixed(5)}, ${Number(gpsState.longitude).toFixed(5)}`
                  : 'No location captured yet — allow browser GPS or set pin manually.')}
            </strong>
            {hasCoords && (
              <div className="sos-coord-meta">
                <span>
                  Lat: {Number(gpsState.latitude).toFixed(5)} • Lng: {Number(gpsState.longitude).toFixed(5)}
                </span>
                {gpsState?.accuracy != null && (
                  <span>Accuracy: ±{Math.round(gpsState.accuracy)}m</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="sos-gps-actions">
          <button
            type="button"
            className="sos-secondary-btn"
            onClick={onRefreshGps}
            disabled={gpsState?.status === 'detecting'}
          >
            <RefreshCw size={14} className={gpsState?.status === 'detecting' ? 'sos-spin' : ''} />
            <span>Refresh GPS</span>
          </button>

          <button type="button" className="sos-secondary-btn" onClick={openManualEditor}>
            <Edit3 size={14} />
            <span>{editing ? 'Cancel Edit' : 'Enter Lat / Lng'}</span>
          </button>

          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sos-secondary-btn"
            >
              <Navigation size={14} />
              <span>Google Maps</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>

        <form className="sos-address-search-bar" onSubmit={handleAddressSearch}>
          <Search size={15} />
          <input
            type="text"
            value={addressSearch}
            onChange={(e) => setAddressSearch(e.target.value)}
            placeholder="Search street, area, or city to pin location..."
            aria-label="Search emergency address"
          />
          <button type="submit" disabled={searchingAddress}>
            {searchingAddress ? 'Searching...' : 'Set Pin'}
          </button>
        </form>
        {searchMessage && <p className="sos-search-hint-error">{searchMessage}</p>}
      </div>

      {editing && (
        <form className="sos-manual-location-form" onSubmit={handleSaveManual}>
          <div className="sos-manual-grid">
            <div className="sos-field">
              <label>Address / Landmark</label>
              <input
                type="text"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                placeholder="Street, apartment, or nearest landmark"
              />
            </div>
            <div className="sos-field">
              <label>Latitude *</label>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                required
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="e.g. 22.5726"
              />
            </div>
            <div className="sos-field">
              <label>Longitude *</label>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                required
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="e.g. 88.3639"
              />
            </div>
          </div>
          <div className="sos-manual-actions">
            <span className="sos-manual-tip">
              Tip: You can also drag the red patient pin directly on the map below when coordinates are active.
            </span>
            <button type="submit" className="sos-apply-pin-btn">
              Apply Manual Coordinates
            </button>
          </div>
        </form>
      )}

      <div className="sos-map-box">
        <EmergencyMap
          patientCoords={
            hasCoords ? [Number(gpsState.latitude), Number(gpsState.longitude)] : null
          }
          hospitals={hospitals}
          allowPinDrag={hasCoords}
          allowMapClick={true}
          onPinDragEnd={(lat, lng) =>
            onManualUpdate({
              latitude: lat,
              longitude: lng,
              manuallyAdjusted: true,
            })
          }
          onMapClick={(lat, lng) =>
            onManualUpdate({
              latitude: lat,
              longitude: lng,
              manuallyAdjusted: true,
            })
          }
          height="280px"
        />
        <span className="sos-manual-tip" style={{ display: 'block', marginTop: '6px' }}>
          Click anywhere on the map or drag the red SOS pin to fine-tune your emergency pickup point.
        </span>
      </div>
    </section>
  );
}
