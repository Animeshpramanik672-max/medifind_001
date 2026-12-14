import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldAlert,
  Radio,
  Volume2,
  VolumeX,
  RefreshCw,
  Activity,
  Clock,
  CheckCircle2,
  Ambulance,
  MapPin,
} from 'lucide-react';
import {
  connectSosSocket,
  subscribeSocketStatus,
} from '../../services/socketService';
import {
  adminGetSosStatistics,
  adminGetAllSosRequests,
  adminGetSosById,
  adminUpdateSosStatus,
  adminAssignSosAmbulance,
  adminGetAmbulances,
  adminCreateAmbulance,
} from '../../services/sosService';
import EmergencyMap from '../../components/emergency/EmergencyMap';
import EmergencyRequestTable from '../../components/admin/emergency/EmergencyRequestTable';
import EmergencyDetailsDrawer from '../../components/admin/emergency/EmergencyDetailsDrawer';
import AmbulanceAssignmentModal from '../../components/admin/emergency/AmbulanceAssignmentModal';
import EmergencyHistory from '../../components/admin/emergency/EmergencyHistory';
import '../emergency/emergency.css';
import './adminEmergency.css';

const playAlertTone = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore if autoplay blocked prior to user gesture
  }
};

export default function AdminEmergencyDashboard() {
  const [stats, setStats] = useState(null);
  const [activeRequests, setActiveRequests] = useState([]);
  const [historyRequests, setHistoryRequests] = useState([]);
  const [ambulances, setAmbulances] = useState([]);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [drawerDetails, setDrawerDetails] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [assignModalTarget, setAssignModalTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [socketState, setSocketState] = useState({ connected: false });
  const [liveAlertBanner, setLiveAlertBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  const [historyFilters, setHistoryFilters] = useState({
    search: '',
    status: 'all',
    emergencyType: 'all',
    includeTestMode: false,
  });

  const loadDashboardData = useCallback(async () => {
    try {
      const [statsRes, activeRes, historyRes, fleetRes] = await Promise.allSettled([
        adminGetSosStatistics({ includeTestMode: historyFilters.includeTestMode }),
        adminGetAllSosRequests({
          activeOnly: true,
          includeTestMode: historyFilters.includeTestMode,
          limit: 100,
        }),
        adminGetAllSosRequests({
          status: historyFilters.status,
          emergencyType: historyFilters.emergencyType,
          search: historyFilters.search,
          includeTestMode: historyFilters.includeTestMode,
          limit: 100,
        }),
        adminGetAmbulances(),
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (activeRes.status === 'fulfilled') setActiveRequests(activeRes.value.data || []);
      if (historyRes.status === 'fulfilled') setHistoryRequests(historyRes.value.data || []);
      if (fleetRes.status === 'fulfilled') setAmbulances(fleetRes.value.data || []);
    } finally {
      setLoading(false);
    }
  }, [historyFilters]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const openCaseDrawer = useCallback(async (reqOrId) => {
    const id = typeof reqOrId === 'string' ? reqOrId : reqOrId._id;
    if (typeof reqOrId === 'object') {
      setSelectedRequest(reqOrId);
    }
    setDrawerOpen(true);
    setDrawerLoading(true);
    try {
      const res = await adminGetSosById(id);
      setDrawerDetails(res.data);
      setSelectedRequest(res.data.sosRequest);
    } catch {
      // handled cleanly
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  useEffect(() => {
    const sock = connectSosSocket();
    const unsub = subscribeSocketStatus(setSocketState);

    const handleNewSos = (payload) => {
      if (payload?.sosRequest) {
        if (soundEnabledRef.current) playAlertTone();
        setLiveAlertBanner(
          `NEW SOS ALERT: ${payload.sosRequest.emergencyId} — ${payload.sosRequest.patientDetails?.name} (${payload.sosRequest.emergencyLabel})`
        );
      }
      loadDashboardData();
    };

    const handleSosChange = (payload) => {
      loadDashboardData();
      if (
        payload?.sosRequest &&
        selectedRequest &&
        String(payload.sosRequest._id) === String(selectedRequest._id)
      ) {
        setDrawerDetails((prev) =>
          prev ? { ...prev, sosRequest: payload.sosRequest } : prev
        );
      }
    };

    const handleLocationUpdated = (payload) => {
      loadDashboardData();
      if (
        payload?.location &&
        selectedRequest &&
        String(payload.sosId) === String(selectedRequest._id)
      ) {
        setDrawerDetails((prev) =>
          prev && prev.sosRequest
            ? { ...prev, sosRequest: { ...prev.sosRequest, location: payload.location } }
            : prev
        );
      }
    };

    sock.on('sos:new-request', handleNewSos);
    sock.on('sos:request-updated', handleSosChange);
    sock.on('sos:ambulance-assigned', handleSosChange);
    sock.on('sos:location-updated', handleLocationUpdated);

    return () => {
      unsub();
      sock.off('sos:new-request', handleNewSos);
      sock.off('sos:request-updated', handleSosChange);
      sock.off('sos:ambulance-assigned', handleSosChange);
      sock.off('sos:location-updated', handleLocationUpdated);
    };
  }, [loadDashboardData, selectedRequest?._id]);

  const handleUpdateStatus = async (sosId, payload) => {
    setUpdating(true);
    try {
      await adminUpdateSosStatus(sosId, payload);
      await loadDashboardData();
      if (drawerOpen && drawerDetails?.sosRequest?._id === sosId) {
        await openCaseDrawer(sosId);
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleQuickAcknowledge = async (sosId) => {
    await handleUpdateStatus(sosId, {
      status: 'acknowledged',
      note: 'Acknowledged by Admin Emergency Coordinator',
    });
  };

  const handleAssignAmbulance = async (sosId, payload) => {
    setUpdating(true);
    try {
      await adminAssignSosAmbulance(sosId, payload);
      await loadDashboardData();
      if (drawerOpen && drawerDetails?.sosRequest?._id === sosId) {
        await openCaseDrawer(sosId);
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleRegisterAmbulance = async (payload) => {
    const res = await adminCreateAmbulance(payload);
    const fleetRes = await adminGetAmbulances();
    setAmbulances(fleetRes.data || []);
    return res.data;
  };

  const mapHospitals = drawerDetails?.nearbyHospitals || selectedRequest?.nearbyHospitalsSnapshot || [];
  const mapAmbCoords =
    selectedRequest?.assignedAmbulance?.liveCoordinates?.length === 2
      ? [
          selectedRequest.assignedAmbulance.liveCoordinates[1],
          selectedRequest.assignedAmbulance.liveCoordinates[0],
        ]
      : null;

  return (
    <div className="adm-sos-shell">
      <header className="adm-sos-header">
        <div className="adm-sos-header-inner">
          <div>
            <Link to="/admin/dashboard" className="sos-back-btn">
              <ArrowLeft size={15} />
              <span>Back to Admin Console</span>
            </Link>
            <div className="adm-title-row">
              <div className="sos-brand-mark">
                <ShieldAlert size={20} />
              </div>
              <div>
                <span className="sos-eyebrow">ADMIN COMMAND CENTER</span>
                <h1>Emergency SOS Management</h1>
              </div>
            </div>
          </div>

          <div className="adm-header-controls">
            <div className={`sos-status-pill ${socketState.connected ? 'is-online' : 'is-offline'}`}>
              <Radio size={14} />
              <span>{socketState.connected ? 'Socket.IO Live' : 'Reconnecting...'}</span>
            </div>

            <button
              type="button"
              className="sos-secondary-btn"
              onClick={() => setSoundEnabled((prev) => !prev)}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{soundEnabled ? 'Alert Sound On' : 'Muted'}</span>
            </button>

            <button type="button" className="sos-secondary-btn" onClick={loadDashboardData}>
              <RefreshCw size={14} className={loading ? 'sos-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="adm-sos-main">
        {liveAlertBanner && (
          <div className="adm-live-alert-banner" role="alert">
            <div className="adm-alert-left">
              <ShieldAlert size={18} />
              <strong>{liveAlertBanner}</strong>
            </div>
            <button type="button" onClick={() => setLiveAlertBanner(null)}>
              Dismiss
            </button>
          </div>
        )}

        {/* 5 Real KPI Cards */}
        <section className="adm-kpi-grid" aria-label="Emergency statistics">
          <div className="adm-kpi-card">
            <div className="adm-kpi-icon is-blue"><Activity size={18} /></div>
            <div>
              <small>Total SOS Requests</small>
              <strong>{stats?.total ?? 0}</strong>
            </div>
          </div>

          <div className="adm-kpi-card">
            <div className="adm-kpi-icon is-red"><ShieldAlert size={18} /></div>
            <div>
              <small>Pending Response</small>
              <strong>{stats?.pending ?? 0}</strong>
            </div>
          </div>

          <div className="adm-kpi-card">
            <div className="adm-kpi-icon is-amber"><Clock size={18} /></div>
            <div>
              <small>Acknowledged</small>
              <strong>{stats?.acknowledged ?? 0}</strong>
            </div>
          </div>

          <div className="adm-kpi-card">
            <div className="adm-kpi-icon is-navy"><Ambulance size={18} /></div>
            <div>
              <small>Ambulances Assigned</small>
              <strong>{stats?.ambulancesAssigned ?? 0}</strong>
            </div>
          </div>

          <div className="adm-kpi-card">
            <div className="adm-kpi-icon is-green"><CheckCircle2 size={18} /></div>
            <div>
              <small>Resolved Cases</small>
              <strong>{stats?.resolved ?? 0}</strong>
            </div>
          </div>
        </section>

        {/* Active Live Queue + Interactive Emergency Map */}
        <div className="adm-split-workspace">
          <section className="adm-sos-panel">
            <div className="adm-panel-head">
              <div>
                <h3>Live Active Emergency Alerts ({activeRequests.length})</h3>
                <p className="adm-panel-sub">Click any row to inspect patient location, nearby hospitals, and dispatch controls.</p>
              </div>
            </div>

            <EmergencyRequestTable
              requests={activeRequests}
              selectedId={selectedRequest?._id}
              onSelect={openCaseDrawer}
              onQuickAcknowledge={handleQuickAcknowledge}
              onOpenAssignAmbulance={(req) => setAssignModalTarget(req)}
            />
          </section>

          <section className="adm-sos-panel">
            <div className="adm-panel-head">
              <div className="adm-head-title">
                <MapPin size={18} />
                <h3>Live Emergency Map</h3>
              </div>
              <span className="sos-panel-meta">
                {selectedRequest
                  ? `Focused: ${selectedRequest.emergencyId}`
                  : `${activeRequests.length} active markers`}
              </span>
            </div>

            <EmergencyMap
              emergencyRequests={activeRequests.length > 0 ? activeRequests : historyRequests.slice(0, 10)}
              selectedRequestId={selectedRequest?._id}
              hospitals={mapHospitals}
              ambulanceCoords={mapAmbCoords}
              onSelectRequest={openCaseDrawer}
              height="380px"
            />
          </section>
        </div>

        {/* Searchable History */}
        <EmergencyHistory
          requests={historyRequests}
          filters={historyFilters}
          onFilterChange={(patch) => setHistoryFilters((prev) => ({ ...prev, ...patch }))}
          onInspect={openCaseDrawer}
        />
      </main>

      {drawerOpen && (
        <EmergencyDetailsDrawer
          details={drawerDetails}
          loading={drawerLoading}
          onClose={() => setDrawerOpen(false)}
          onUpdateStatus={handleUpdateStatus}
          onOpenAssignAmbulance={(req) => setAssignModalTarget(req)}
          updating={updating}
        />
      )}

      <AmbulanceAssignmentModal
        isOpen={Boolean(assignModalTarget)}
        sosRequest={assignModalTarget}
        ambulances={ambulances}
        nearbyHospitals={
          drawerDetails?.sosRequest?._id === assignModalTarget?._id
            ? drawerDetails?.nearbyHospitals || []
            : assignModalTarget?.nearbyHospitalsSnapshot || []
        }
        onClose={() => setAssignModalTarget(null)}
        onAssign={handleAssignAmbulance}
        onRegisterAmbulance={handleRegisterAmbulance}
        submitting={updating}
      />
    </div>
  );
}
