import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { History, ArrowRight, PhoneCall, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { reverseGeocodeCoordinates, getReliableCurrentPosition } from '../../services/googleMapsService';
import {
  connectSosSocket,
  subscribeSocketStatus,
} from '../../services/socketService';
import {
  EMERGENCY_CATEGORIES,
  STATUS_BADGE_META,
  getSosServiceStatus,
  getNearbySosHospitals,
  createSosRequest,
  getMySosRequests,
  getEmergencyContacts,
  addEmergencyContact,
  deleteEmergencyContact,
} from '../../services/sosService';
import EmergencyHeader from '../../components/emergency/EmergencyHeader';
import SOSActionCard from '../../components/emergency/SOSActionCard';
import EmergencyTypeSelector from '../../components/emergency/EmergencyTypeSelector';
import PatientInformationCard from '../../components/emergency/PatientInformationCard';
import GPSLocationCard from '../../components/emergency/GPSLocationCard';
import NearbyHospitalList from '../../components/emergency/NearbyHospitalList';
import EmergencyConfirmationModal from '../../components/emergency/EmergencyConfirmationModal';
import './emergency.css';

export default function EmergencyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState('critical');
  const [callbackNumber, setCallbackNumber] = useState(user?.phone || '');
  const [medicalNotes, setMedicalNotes] = useState('');

  const [serviceStatus, setServiceStatus] = useState(null);
  const [socketState, setSocketState] = useState({ connected: false });

  const [contacts, setContacts] = useState([]);
  const [selectedContactId, setSelectedContactId] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  const [myRequests, setMyRequests] = useState([]);
  const [activeSos, setActiveSos] = useState(null);

  const [gpsState, setGpsState] = useState({
    status: 'detecting',
    latitude: null,
    longitude: null,
    accuracy: null,
    address: '',
    city: '',
    source: 'browser_gps',
    manuallyAdjusted: false,
    error: null,
  });

  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [hospitalsError, setHospitalsError] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (user?.phone && !callbackNumber) {
      setCallbackNumber(user.phone);
    }
  }, [user?.phone]);

  const fetchNearbyHospitals = useCallback(async (lat, lng) => {
    if (lat == null || lng == null) return;
    setLoadingHospitals(true);
    setHospitalsError(null);
    try {
      const res = await getNearbySosHospitals({ lat, lng, radiusKm: 25, limit: 10 });
      setNearbyHospitals(res.data || []);
    } catch (err) {
      setHospitalsError(err.message || 'Failed to load nearby hospitals');
    } finally {
      setLoadingHospitals(false);
    }
  }, []);

  const applyResolvedLocation = useCallback(
    async ({
      latitude,
      longitude,
      accuracy = null,
      status = 'detected',
      source = 'browser_gps',
      manuallyAdjusted = false,
      address = '',
      city = '',
      error = null,
      cacheSession = false,
    }) => {
      const lat = Number(Number(latitude).toFixed(6));
      const lng = Number(Number(longitude).toFixed(6));
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      if (cacheSession) {
        try {
          sessionStorage.setItem(
            'medifind_user_gps',
            JSON.stringify({ lat, lng, accuracy })
          );
        } catch {
          // ignore storage errors
        }
      }

      setGpsState((prev) => ({
        ...prev,
        status,
        latitude: lat,
        longitude: lng,
        accuracy,
        source,
        manuallyAdjusted,
        address: address || prev.address,
        city: city || prev.city,
        error,
      }));

      fetchNearbyHospitals(lat, lng);

      if (!address) {
        try {
          const geo = await reverseGeocodeCoordinates(lat, lng);
          if (geo?.formattedAddress || geo?.city) {
            setGpsState((prev) => ({
              ...prev,
              address: geo.formattedAddress || prev.address,
              city: geo.city || prev.city,
            }));
          }
        } catch {
          // Coordinates still valid even if reverse geocoding fails
        }
      }
    },
    [fetchNearbyHospitals]
  );

  const tryFallbackLocation = useCallback(
    async (geoErrorCode, fallbackErrorMessage) => {
      // 1. Check cached real GPS from current session
      try {
        const cachedRaw = sessionStorage.getItem('medifind_user_gps');
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.lat != null && cached?.lng != null && !(cached.lat === 0 && cached.lng === 0)) {
            await applyResolvedLocation({
              latitude: cached.lat,
              longitude: cached.lng,
              accuracy: cached.accuracy || null,
              status: 'detected',
              source: 'browser_gps',
              error: null,
            });
            return true;
          }
        }
      } catch {
        // ignore storage errors
      }

      // 2. Try real IP geolocation (same network provider as useLiveLocation)
      try {
        const ipRes = await fetch('https://ipwho.is/');
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData?.success && ipData.latitude != null && ipData.longitude != null) {
            const approxAddress = [ipData.city, ipData.region, ipData.country]
              .filter(Boolean)
              .join(', ');
            await applyResolvedLocation({
              latitude: ipData.latitude,
              longitude: ipData.longitude,
              accuracy: 2500,
              status: 'manual',
              source: 'manual_address',
              manuallyAdjusted: false,
              address: approxAddress ? `${approxAddress} (Approximate network location)` : '',
              city: ipData.city || '',
              error:
                'Device GPS could not lock directly; showing approximate network location. Please verify or search your exact address below.',
            });
            return true;
          }
        }
      } catch {
        // IP fallback unavailable
      }

      // 3. Check patient's saved profile coordinates (if real and non-zero)
      const savedCoords = user?.location?.coordinates;
      if (
        Array.isArray(savedCoords) &&
        savedCoords.length === 2 &&
        typeof savedCoords[0] === 'number' &&
        typeof savedCoords[1] === 'number' &&
        !(savedCoords[0] === 0 && savedCoords[1] === 0)
      ) {
        await applyResolvedLocation({
          latitude: savedCoords[1],
          longitude: savedCoords[0],
          status: 'manual',
          source: 'manual_address',
          address: user?.address || user?.location?.city || '',
          city: user?.location?.city || '',
          error:
            'Using your saved profile location because live device GPS was unavailable. Search or tap the map below to update.',
        });
        return true;
      }

      let nextStatus = 'unavailable';
      if (geoErrorCode === 1) nextStatus = 'denied';
      else if (geoErrorCode === 3) nextStatus = 'timeout';

      setGpsState((prev) => ({
        ...prev,
        status: nextStatus,
        error: fallbackErrorMessage,
      }));
      return false;
    },
    [applyResolvedLocation, user]
  );

  const detectBrowserGps = useCallback(async (forceFresh = false) => {
    setGpsState((prev) => ({ ...prev, status: 'detecting', error: null }));

    const pos = await getReliableCurrentPosition({ forceFresh: Boolean(forceFresh) });
    if (pos && pos.lat != null && pos.lng != null) {
      const isIp = pos.source === 'ip';
      await applyResolvedLocation({
        latitude: pos.lat,
        longitude: pos.lng,
        accuracy: pos.accuracy || null,
        status: isIp ? 'manual' : 'detected',
        source: isIp ? 'manual_address' : 'browser_gps',
        manuallyAdjusted: false,
        address: pos.fullAddress ? `${pos.fullAddress} (Approximate network location)` : '',
        city: pos.city || '',
        error: isIp
          ? 'Device GPS permission is denied/unavailable; showing approximate network location. Search your exact address or tap the map below to fine-tune.'
          : null,
        cacheSession: !isIp,
      });
      return;
    }

    // Check saved profile coordinates before reporting unavailable
    await tryFallbackLocation(
      2,
      'Unable to detect current location automatically. Search your address or click the map below.'
    );
  }, [applyResolvedLocation, tryFallbackLocation]);

  const handleManualLocationUpdate = useCallback(
    async ({ latitude, longitude, address }) => {
      setGpsState((prev) => ({
        ...prev,
        status: 'manual',
        latitude,
        longitude,
        accuracy: null,
        address: address !== undefined ? address : prev.address,
        source: 'manual_pin',
        manuallyAdjusted: true,
        error: null,
      }));

      fetchNearbyHospitals(latitude, longitude);

      if (!address) {
        try {
          const geo = await reverseGeocodeCoordinates(latitude, longitude);
          if (geo?.formattedAddress) {
            setGpsState((prev) => ({
              ...prev,
              address: geo.formattedAddress,
              city: geo.city || prev.city,
            }));
          }
        } catch {
          // ignore
        }
      }
    },
    [fetchNearbyHospitals]
  );

  const loadInitialData = useCallback(async () => {
    try {
      const [statusRes, reqRes, contactRes] = await Promise.allSettled([
        getSosServiceStatus(),
        getMySosRequests(10),
        getEmergencyContacts(),
      ]);

      if (statusRes.status === 'fulfilled') {
        setServiceStatus(statusRes.value.data);
      }
      if (reqRes.status === 'fulfilled') {
        setMyRequests(reqRes.value.data || []);
        setActiveSos(reqRes.value.activeRequest || null);
      }
      if (contactRes.status === 'fulfilled') {
        const list = contactRes.value.data || [];
        setContacts(list);
        const primary = list.find((c) => c.isPrimary) || list[0];
        if (primary) setSelectedContactId(primary._id);
      }
    } catch {
      // handled per section
    }
  }, []);

  useEffect(() => {
    loadInitialData();
    detectBrowserGps();

    const sock = connectSosSocket();
    const unsubStatus = subscribeSocketStatus(setSocketState);

    const onSosUpdate = (payload) => {
      if (payload?.sosRequest) {
        loadInitialData();
      }
    };

    sock.on('sos:acknowledged', onSosUpdate);
    sock.on('sos:status-updated', onSosUpdate);
    sock.on('sos:ambulance-dispatched', onSosUpdate);
    sock.on('sos:resolved', onSosUpdate);

    return () => {
      unsubStatus();
      sock.off('sos:acknowledged', onSosUpdate);
      sock.off('sos:status-updated', onSosUpdate);
      sock.off('sos:ambulance-dispatched', onSosUpdate);
      sock.off('sos:resolved', onSosUpdate);
    };
  }, [loadInitialData, detectBrowserGps]);

  const handleAddContact = async (payload) => {
    setSavingContact(true);
    try {
      const res = await addEmergencyContact(payload);
      const updated = [res.data, ...contacts];
      setContacts(updated);
      setSelectedContactId(res.data._id);
      return true;
    } catch {
      return false;
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = async (contactId) => {
    try {
      await deleteEmergencyContact(contactId);
      const remaining = contacts.filter((c) => c._id !== contactId);
      setContacts(remaining);
      if (selectedContactId === contactId) {
        setSelectedContactId(remaining[0]?._id || '');
      }
    } catch {
      // ignore
    }
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await createSosRequest({
        emergencyType: selectedType,
        callbackNumber: callbackNumber.trim() || user?.phone || '',
        medicalNotes: medicalNotes.trim(),
        emergencyContactId: selectedContactId || undefined,
        latitude: gpsState.latitude,
        longitude: gpsState.longitude,
        accuracy: gpsState.accuracy,
        address: gpsState.address,
        city: gpsState.city,
        locationSource: gpsState.source,
        manuallyAdjusted: gpsState.manuallyAdjusted,
      });

      setConfirmOpen(false);
      const created = res.data?.sosRequest;
      if (created?._id) {
        navigate(`/emergency/track/${created._id}`);
      } else {
        await loadInitialData();
      }
    } catch (err) {
      setConfirmOpen(false);
      const existingId = err.response?.data?.existingSosId;
      if (err.response?.status === 409 && existingId) {
        setSubmitError(
          `${err.message} Redirecting or open your existing active request.`
        );
        setActiveSos({ _id: existingId, emergencyId: err.response.data.existingEmergencyId, status: 'submitted' });
      } else {
        setSubmitError(err.message || 'Unable to submit emergency SOS request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategory =
    EMERGENCY_CATEGORIES.find((c) => c.id === selectedType) || EMERGENCY_CATEGORIES[0];

  const hasValidCoordinates =
    gpsState.latitude != null &&
    gpsState.longitude != null &&
    !Number.isNaN(Number(gpsState.latitude));

  return (
    <div className="sos-page-shell">
      <EmergencyHeader
        title="Emergency Assistance (SOS)"
        subtitle="Confirm your emergency type and verified GPS location to alert MediFind coordinators and discover nearby hospitals."
        backTo="/dashboard"
        backLabel="Back to Patient Dashboard"
        serviceStatus={serviceStatus}
        socketConnected={socketState.connected}
      />

      <main className="sos-main-container">
        <SOSActionCard
          selectedCategory={selectedCategory}
          gpsState={gpsState}
          submitting={submitting}
          activeSos={activeSos}
          error={submitError}
          onRequestClick={() => setConfirmOpen(true)}
        />

        {serviceStatus && !serviceStatus.integrations?.ambulanceProviderApi && (
          <div className="sos-integration-notice">
            <Info size={18} />
            <div>
              <strong>Direct Emergency Notice (India):</strong> MediFind will alert our Admin
              Emergency Desk and show real nearby hospitals. Automated third-party ambulance
              provider dispatch API is not linked to this server — for immediate national ambulance
              dispatch, please also call{' '}
              <a href="tel:112">112</a> or <a href="tel:108">108</a>.
            </div>
            <div className="sos-notice-calls">
              <a href="tel:112" className="sos-mini-call">
                <PhoneCall size={13} /> 112
              </a>
              <a href="tel:108" className="sos-mini-call">
                <PhoneCall size={13} /> 108
              </a>
            </div>
          </div>
        )}

        <EmergencyTypeSelector selectedType={selectedType} onSelect={setSelectedType} />

        <div className="sos-two-col-grid">
          <GPSLocationCard
            gpsState={gpsState}
            hospitals={nearbyHospitals}
            onRefreshGps={() => detectBrowserGps(true)}
            onManualUpdate={handleManualLocationUpdate}
          />

          <PatientInformationCard
            user={user}
            callbackNumber={callbackNumber}
            onCallbackChange={setCallbackNumber}
            medicalNotes={medicalNotes}
            onMedicalNotesChange={setMedicalNotes}
            contacts={contacts}
            selectedContactId={selectedContactId}
            onSelectContactId={setSelectedContactId}
            onAddContact={handleAddContact}
            onDeleteContact={handleDeleteContact}
            savingContact={savingContact}
          />
        </div>

        <NearbyHospitalList
          hospitals={nearbyHospitals}
          loading={loadingHospitals}
          error={hospitalsError}
          hasCoordinates={hasValidCoordinates}
          onRetry={() => fetchNearbyHospitals(gpsState.latitude, gpsState.longitude)}
        />

        {myRequests.length > 0 && (
          <section className="sos-panel">
            <div className="sos-panel-header">
              <div className="sos-history-heading">
                <History size={18} />
                <h3>Your Recent SOS Requests</h3>
              </div>
              <span className="sos-panel-meta">{myRequests.length} recent</span>
            </div>

            <div className="sos-history-list">
              {myRequests.map((req) => {
                const badge = STATUS_BADGE_META[req.status] || {
                  label: req.status,
                  tone: 'grey',
                };
                return (
                  <Link
                    key={req._id}
                    to={`/emergency/track/${req._id}`}
                    className="sos-history-row"
                  >
                    <div>
                      <div className="sos-history-id">
                        <strong>{req.emergencyId}</strong>
                        <span className={`sos-status-chip tone-${badge.tone}`}>{badge.label}</span>
                      </div>
                      <p>
                        {req.emergencyLabel} •{' '}
                        {new Date(req.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="sos-history-open">
                      Track <ArrowRight size={14} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <EmergencyConfirmationModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        submitting={submitting}
        selectedCategory={selectedCategory}
        gpsState={gpsState}
        patientName={user?.name}
        callbackNumber={callbackNumber || user?.phone}
      />
    </div>
  );
}
