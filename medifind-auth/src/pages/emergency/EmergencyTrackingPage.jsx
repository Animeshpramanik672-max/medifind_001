import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Building2,
  Ambulance,
  PhoneCall,
  Users,
  XCircle,
  Loader2,
  RefreshCw,
  Navigation,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import {
  connectSosSocket,
  joinSosRoom,
  subscribeSocketStatus,
  emitLocationUpdate,
} from '../../services/socketService';
import {
  STATUS_BADGE_META,
  getSosServiceStatus,
  getSosRequestById,
  cancelSosRequest,
  updateSosRequestLocation,
} from '../../services/sosService';
import { reverseGeocodeCoordinates, getReliableCurrentPosition } from '../../services/googleMapsService';
import EmergencyHeader from '../../components/emergency/EmergencyHeader';
import EmergencyStatusTimeline from '../../components/emergency/EmergencyStatusTimeline';
import NearbyHospitalList from '../../components/emergency/NearbyHospitalList';
import EmergencyMap from '../../components/emergency/EmergencyMap';
import './emergency.css';

export default function EmergencyTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sosRequest, setSosRequest] = useState(null);
  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [integrations, setIntegrations] = useState(null);
  const [serviceStatus, setServiceStatus] = useState(null);
  const [socketState, setSocketState] = useState({ connected: false });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [updatingGps, setUpdatingGps] = useState(false);
  const [actionBanner, setActionBanner] = useState(null);

  const loadTrackingDetails = useCallback(async () => {
    try {
      const [detailRes, statusRes] = await Promise.allSettled([
        getSosRequestById(id),
        getSosServiceStatus(),
      ]);

      if (detailRes.status === 'fulfilled') {
        const d = detailRes.value.data;
        setSosRequest(d.sosRequest);
        setNearbyHospitals(d.nearbyHospitals || d.sosRequest?.nearbyHospitalsSnapshot || []);
        setIntegrations(d.integrations || null);
        setError(null);
      } else {
        setError(detailRes.reason?.message || 'Unable to load emergency tracking details.');
      }

      if (statusRes.status === 'fulfilled') {
        setServiceStatus(statusRes.value.data);
      }
    } catch (err) {
      setError(err.message || 'Unable to load emergency tracking details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTrackingDetails();

    const sock = connectSosSocket();
    const unsubStatus = subscribeSocketStatus(setSocketState);

    joinSosRoom(id);

    const handleRealtimeUpdate = (payload) => {
      if (!payload?.sosRequest) return;
      const incoming = payload.sosRequest;
      if (String(incoming._id) === String(id) || incoming.emergencyId === id) {
        setSosRequest(incoming);
        setActionBanner(`Live update: ${STATUS_BADGE_META[incoming.status]?.label || incoming.status}`);
      }
    };

    const handleLocationUpdate = (payload) => {
      if (payload && String(payload.sosId) === String(id) && payload.location) {
        setSosRequest((prev) => (prev ? { ...prev, location: payload.location } : prev));
      }
    };

    const handleReconnect = () => {
      joinSosRoom(id);
      loadTrackingDetails();
    };

    sock.on('connect', handleReconnect);
    sock.on('sos:acknowledged', handleRealtimeUpdate);
    sock.on('sos:status-updated', handleRealtimeUpdate);
    sock.on('sos:ambulance-dispatched', handleRealtimeUpdate);
    sock.on('sos:resolved', handleRealtimeUpdate);
    sock.on('sos:location-updated', handleLocationUpdate);

    return () => {
      unsubStatus();
      sock.off('connect', handleReconnect);
      sock.off('sos:acknowledged', handleRealtimeUpdate);
      sock.off('sos:status-updated', handleRealtimeUpdate);
      sock.off('sos:ambulance-dispatched', handleRealtimeUpdate);
      sock.off('sos:resolved', handleRealtimeUpdate);
      sock.off('sos:location-updated', handleLocationUpdate);
    };
  }, [id, loadTrackingDetails]);

  const handleCancelSos = async () => {
    const reason = window.prompt(
      'Optional reason for cancelling this emergency SOS request:',
      'No longer needed / resolved locally'
    );
    if (reason === null) return;

    setCancelling(true);
    try {
      const res = await cancelSosRequest(sosRequest._id, reason);
      setSosRequest(res.data);
      setActionBanner('Emergency request has been cancelled.');
    } catch (err) {
      setActionBanner(err.message || 'Could not cancel request.');
    } finally {
      setCancelling(false);
    }
  };

  const handleRefreshLiveGps = async () => {
    if (!sosRequest) return;
    setUpdatingGps(true);

    try {
      const pos = await getReliableCurrentPosition({ forceFresh: true });
      if (!pos) {
        setActionBanner('Unable to detect updated GPS location.');
        return;
      }

      const latitude = Number(pos.lat.toFixed(6));
      const longitude = Number(pos.lng.toFixed(6));
      const accuracy = pos.accuracy || null;
      let address = pos.fullAddress || sosRequest.location?.address || '';
      let city = pos.city || sosRequest.location?.city || '';

      try {
        const geo = await reverseGeocodeCoordinates(latitude, longitude);
        if (geo?.formattedAddress) address = geo.formattedAddress;
        if (geo?.city) city = geo.city;
      } catch {
        // ignore
      }

      const res = await updateSosRequestLocation(sosRequest._id, {
        latitude,
        longitude,
        accuracy,
        address,
        city,
      });
      setSosRequest((prev) => (prev ? { ...prev, location: res.data } : prev));
      await emitLocationUpdate({
        sosId: sosRequest._id,
        latitude,
        longitude,
        accuracy,
        address,
      });
      setActionBanner('Updated live GPS coordinates shared with MediFind Admin.');
    } catch (err) {
      setActionBanner(err.message || 'Failed to update location.');
    } finally {
      setUpdatingGps(false);
    }
  };

  if (loading) {
    return (
      <div className="sos-page-shell">
        <EmergencyHeader
          title="Live Emergency Tracking"
          backTo="/emergency"
          backLabel="Back to SOS Center"
          serviceStatus={serviceStatus}
          socketConnected={socketState.connected}
        />
        <div className="sos-main-container">
          <div className="sos-state-box">
            <Loader2 size={24} className="sos-spin" />
            <span>Loading real-time emergency record...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !sosRequest) {
    return (
      <div className="sos-page-shell">
        <EmergencyHeader
          title="Live Emergency Tracking"
          backTo="/emergency"
          backLabel="Back to SOS Center"
          serviceStatus={serviceStatus}
          socketConnected={socketState.connected}
        />
        <div className="sos-main-container">
          <div className="sos-inline-error">{error || 'Emergency record not found.'}</div>
          <button type="button" className="sos-secondary-btn" onClick={() => navigate('/emergency')}>
            Return to Emergency Page
          </button>
        </div>
      </div>
    );
  }

  const badge = STATUS_BADGE_META[sosRequest.status] || {
    label: sosRequest.status,
    tone: 'grey',
  };
  const isClosed = ['resolved', 'cancelled'].includes(sosRequest.status);
  const patientLat = sosRequest.location?.coordinates?.[1];
  const patientLng = sosRequest.location?.coordinates?.[0];
  const hasAssignedHospital = Boolean(sosRequest.assignedHospital?.name);
  const hasAssignedAmbulance = Boolean(sosRequest.assignedAmbulance?.vehicleNumber);
  const ambulanceLiveCoords =
    sosRequest.assignedAmbulance?.liveCoordinates?.length === 2
      ? [
          sosRequest.assignedAmbulance.liveCoordinates[1],
          sosRequest.assignedAmbulance.liveCoordinates[0],
        ]
      : null;

  return (
    <div className="sos-page-shell">
      <EmergencyHeader
        title={`Tracking ${sosRequest.emergencyId}`}
        subtitle={`${sosRequest.emergencyLabel} • Real-time updates via Socket.IO`}
        backTo="/emergency"
        backLabel="Emergency SOS Home"
        serviceStatus={serviceStatus}
        socketConnected={socketState.connected}
      />

      <main className="sos-main-container">
        {actionBanner && (
          <div className="sos-live-toast" role="status">
            <ShieldCheck size={16} />
            <span>{actionBanner}</span>
          </div>
        )}

        <section className="sos-tracking-hero">
          <div className="sos-tracking-hero-top">
            <div>
              <div className="sos-tracking-id-row">
                <span className="sos-id-pill">{sosRequest.emergencyId}</span>
                <span className={`sos-status-chip tone-${badge.tone}`}>{badge.label}</span>
              </div>
              <h2>{sosRequest.emergencyLabel}</h2>
              <div className="sos-tracking-submeta">
                <span>
                  <Clock size={14} /> Submitted {new Date(sosRequest.createdAt).toLocaleString()}
                </span>
                <span>
                  <MapPin size={14} /> {sosRequest.location?.address || 'Coordinates recorded'}
                </span>
              </div>
            </div>

            <div className="sos-tracking-actions">
              {!isClosed && (
                <>
                  <button
                    type="button"
                    className="sos-secondary-btn"
                    onClick={handleRefreshLiveGps}
                    disabled={updatingGps}
                  >
                    <RefreshCw size={14} className={updatingGps ? 'sos-spin' : ''} />
                    <span>{updatingGps ? 'Updating GPS...' : 'Update Live GPS'}</span>
                  </button>
                  <button
                    type="button"
                    className="sos-danger-outline-btn"
                    onClick={handleCancelSos}
                    disabled={cancelling}
                  >
                    <XCircle size={14} />
                    <span>{cancelling ? 'Cancelling...' : 'Cancel SOS'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="sos-tracking-cards-grid">
            {/* Assigned Hospital Card */}
            <div className="sos-track-info-card">
              <div className="sos-track-card-head">
                <Building2 size={17} />
                <span>Assigned Hospital</span>
              </div>
              {hasAssignedHospital ? (
                <div className="sos-track-card-body">
                  <strong>{sosRequest.assignedHospital.name}</strong>
                  <p>{sosRequest.assignedHospital.address || 'Hospital address listed'}</p>
                  {sosRequest.assignedHospital.phone && (
                    <a href={`tel:${sosRequest.assignedHospital.phone}`} className="sos-inline-call">
                      <PhoneCall size={13} /> {sosRequest.assignedHospital.phone}
                    </a>
                  )}
                </div>
              ) : (
                <div className="sos-track-card-pending">
                  <strong>Not yet assigned by coordinator</strong>
                  <p>Admin is reviewing nearby hospitals for your request.</p>
                </div>
              )}
            </div>

            {/* Assigned Ambulance Card */}
            <div className="sos-track-info-card">
              <div className="sos-track-card-head">
                <Ambulance size={17} />
                <span>Ambulance Dispatch Status</span>
              </div>
              {hasAssignedAmbulance ? (
                <div className="sos-track-card-body">
                  <strong>
                    {sosRequest.assignedAmbulance.vehicleNumber} (
                    {sosRequest.assignedAmbulance.vehicleType || 'Ambulance'})
                  </strong>
                  <p>
                    Driver: {sosRequest.assignedAmbulance.driverName} •{' '}
                    {sosRequest.assignedAmbulance.driverPhone}
                  </p>
                  {sosRequest.assignedAmbulance.etaMinutes != null && (
                    <span className="sos-eta-tag">
                      Estimated ETA: {sosRequest.assignedAmbulance.etaMinutes} min
                    </span>
                  )}
                  {sosRequest.assignedAmbulance.driverPhone && (
                    <a
                      href={`tel:${sosRequest.assignedAmbulance.driverPhone}`}
                      className="sos-inline-call"
                    >
                      <PhoneCall size={13} /> Call Driver
                    </a>
                  )}
                </div>
              ) : (
                <div className="sos-track-card-pending">
                  <strong>Ambulance not yet dispatched</strong>
                  <p>
                    {integrations?.ambulanceProviderApi
                      ? 'Awaiting coordinator assignment or provider confirmation.'
                      : 'No external ambulance fleet API is connected automatically. If urgent, call 112 or 108 directly while coordinators respond.'}
                  </p>
                  <div className="sos-direct-call-strip">
                    <a href="tel:112" className="sos-mini-call is-red">
                      <PhoneCall size={12} /> Call 112
                    </a>
                    <a href="tel:108" className="sos-mini-call">
                      <PhoneCall size={12} /> Call 108
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Emergency Contact Card */}
            <div className="sos-track-info-card">
              <div className="sos-track-card-head">
                <Users size={17} />
                <span>Emergency Contact Alert</span>
              </div>
              {sosRequest.emergencyContact?.name ? (
                <div className="sos-track-card-body">
                  <strong>{sosRequest.emergencyContact.name}</strong>
                  <p>
                    {sosRequest.emergencyContact.relationship} •{' '}
                    {sosRequest.emergencyContact.phone}
                  </p>
                  <span className="sos-contact-status-tag">
                    Notification:{' '}
                    {sosRequest.emergencyContact.notificationStatus?.replace(/_/g, ' ')}
                  </span>
                </div>
              ) : (
                <div className="sos-track-card-pending">
                  <strong>No emergency contact attached</strong>
                  <p>Patient callback number: {sosRequest.callbackNumber || 'Not provided'}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="sos-two-col-grid">
          <EmergencyStatusTimeline
            status={sosRequest.status}
            statusHistory={sosRequest.statusHistory || []}
          />

          <section className="sos-panel">
            <div className="sos-panel-header">
              <div>
                <span className="sos-step-badge">LIVE MAP</span>
                <h3>Emergency Location & Hospitals</h3>
              </div>
              {sosRequest.location?.googleMapsUrl && (
                <a
                  href={sosRequest.location.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sos-link-btn"
                >
                  <Navigation size={13} />
                  <span>Open Google Maps</span>
                </a>
              )}
            </div>

            <EmergencyMap
              patientCoords={
                patientLat != null && patientLng != null ? [patientLat, patientLng] : null
              }
              hospitals={nearbyHospitals}
              ambulanceCoords={ambulanceLiveCoords}
              ambulanceLabel={
                sosRequest.assignedAmbulance?.vehicleNumber
                  ? `Ambulance ${sosRequest.assignedAmbulance.vehicleNumber}`
                  : 'Assigned Ambulance'
              }
              height="380px"
            />

            <div className="sos-map-legend">
              <span><i className="dot-red" /> Patient GPS</span>
              <span><i className="dot-green" /> Verified Hospital</span>
              <span><i className="dot-blue" /> Hospital Listing</span>
              <span><i className="dot-navy" /> Assigned Ambulance</span>
            </div>
          </section>
        </div>

        <NearbyHospitalList
          hospitals={nearbyHospitals}
          loading={false}
          hasCoordinates={patientLat != null && patientLng != null}
        />

        {sosRequest.isTestMode && (
          <div className="sos-test-badge-footer">
            <AlertTriangle size={14} /> Test Mode Record (external alerts suppressed)
          </div>
        )}
      </main>
    </div>
  );
}
