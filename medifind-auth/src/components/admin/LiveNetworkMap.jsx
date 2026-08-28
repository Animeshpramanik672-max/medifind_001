import React, { useState, useEffect } from 'react';
import { Map, MapPin, Building2, Stethoscope, Activity, Navigation, Phone, ExternalLink, Layers, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

const LiveNetworkMap = ({ hospitals = [], doctors = [], onSelectHospital, onSelectDoctor }) => {
  const [filter, setFilter] = useState('all'); // all | hospitals | doctors | emergency
  const [selectedPin, setSelectedPin] = useState(null);

  // Filter markers
  const filteredHospitals = hospitals.filter((h) => {
    if (filter === 'doctors') return false;
    if (filter === 'emergency') return h.emergencyService || h.emergencyAvailable;
    return true;
  });

  const filteredDoctors = doctors.filter(() => {
    if (filter === 'hospitals' || filter === 'emergency') return false;
    return true;
  });

  // Calculate coordinates or use mock offsets for visual map presentation
  const points = [
    ...filteredHospitals.map((h, i) => ({
      id: `hosp-${h._id || i}`,
      type: 'hospital',
      title: h.hospitalName || h.name || 'Hospital Facility',
      subtitle: `${h.hospitalType || 'General'} • ${h.address?.city || h.city || 'India'}`,
      isEmergency: h.emergencyService || h.emergencyAvailable,
      beds: h.availableBeds ?? h.numberOfBeds ?? 0,
      phone: h.phone,
      data: h,
      lat: h.location?.coordinates?.[1] || 28.6139 + (i % 5 - 2) * 0.08,
      lng: h.location?.coordinates?.[0] || 77.209 + ((i * 3) % 5 - 2) * 0.08,
    })),
    ...filteredDoctors.map((d, i) => ({
      id: `doc-${d._id || i}`,
      type: 'doctor',
      title: `Dr. ${d.name}`,
      subtitle: `${d.specialization || 'Physician'} • ${d.hospitalName || 'Clinic'}`,
      phone: d.phone,
      data: d,
      lat: 28.6139 + ((i * 2) % 6 - 3) * 0.07,
      lng: 77.209 + ((i * 4) % 6 - 3) * 0.07,
    })),
  ];

  return (
    <div className="admin-network-map-card">
      <div className="network-map-head">
        <div>
          <h4 className="network-map-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Map size={18} color="#38bdf8" /> Live MediFind Healthcare Network Map
          </h4>
          <p className="network-map-sub">
            Real-time geospatial distribution of accredited medical facilities, emergency trauma centers & active doctors.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="admin-filter-pills">
          <button
            className={`filter-pill-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            <Layers size={13} /> All ({points.length})
          </button>
          <button
            className={`filter-pill-btn ${filter === 'hospitals' ? 'active' : ''}`}
            onClick={() => setFilter('hospitals')}
          >
            <Building2 size={13} /> Hospitals ({hospitals.length})
          </button>
          <button
            className={`filter-pill-btn ${filter === 'doctors' ? 'active' : ''}`}
            onClick={() => setFilter('doctors')}
          >
            <Stethoscope size={13} /> Doctors ({doctors.length})
          </button>
          <button
            className={`filter-pill-btn ${filter === 'emergency' ? 'active' : ''}`}
            onClick={() => setFilter('emergency')}
          >
            <Activity size={13} /> 24/7 Emergency
          </button>
        </div>
      </div>

      {/* Interactive Visual Network Canvas */}
      <div className="network-map-canvas-container">
        <div className="network-map-canvas">
          {/* Subtle Grid Lines */}
          <div className="map-grid-overlay" />

          {/* Node points */}
          {points.map((pt, idx) => {
            const isHosp = pt.type === 'hospital';
            const isSelected = selectedPin?.id === pt.id;

            // Compute relative display position in pseudo-canvas
            const topPercent = 20 + ((idx * 29 + 13) % 60);
            const leftPercent = 15 + ((idx * 43 + 17) % 70);

            return (
              <div
                key={pt.id}
                className={`map-node-pin ${isHosp ? 'pin-hospital' : 'pin-doctor'} ${pt.isEmergency ? 'pin-emergency' : ''} ${isSelected ? 'pin-selected' : ''}`}
                style={{ top: `${topPercent}%`, left: `${leftPercent}%` }}
                onClick={() => setSelectedPin(isSelected ? null : pt)}
              >
                <div className="map-pin-pulse" />
                <div className="map-pin-badge">
                  {isHosp ? <Building2 size={13} /> : <Stethoscope size={13} />}
                </div>

                {/* Floating tooltip label */}
                <div className="map-pin-mini-label">
                  <span>{pt.title}</span>
                </div>
              </div>
            );
          })}

          {/* Selected Pin Details Overlay Card */}
          {selectedPin && (
            <div className="map-selected-popup">
              <div className="popup-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className={`popup-icon ${selectedPin.type === 'hospital' ? 'icon-hosp' : 'icon-doc'}`}>
                    {selectedPin.type === 'hospital' ? <Building2 size={16} /> : <Stethoscope size={16} />}
                  </div>
                  <div>
                    <h5 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>{selectedPin.title}</h5>
                    <small style={{ color: 'var(--admin-text-muted)' }}>{selectedPin.subtitle}</small>
                  </div>
                </div>
                <button className="popup-close-btn" onClick={() => setSelectedPin(null)}>×</button>
              </div>

              <div className="popup-body">
                {selectedPin.type === 'hospital' && (
                  <div className="popup-meta-row">
                    <span className="popup-tag">
                      <Activity size={12} /> {selectedPin.isEmergency ? '24/7 Emergency Active' : 'Standard Inpatient'}
                    </span>
                    <span className="popup-tag">
                      {selectedPin.beds} Beds Registered
                    </span>
                  </div>
                )}

                {selectedPin.phone && (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--admin-text-secondary)', marginTop: '6px' }}>
                    <strong>Helpline:</strong> <a href={`tel:${selectedPin.phone}`} style={{ color: '#0284c7', fontWeight: 600 }}>{selectedPin.phone}</a>
                  </div>
                )}
              </div>

              <div className="popup-actions">
                <button
                  type="button"
                  className="popup-act-btn"
                  onClick={() => {
                    if (selectedPin.type === 'hospital' && onSelectHospital) onSelectHospital(selectedPin.data);
                    else if (selectedPin.type === 'doctor' && onSelectDoctor) onSelectDoctor(selectedPin.data);
                  }}
                >
                  <Eye size={13} /> View Registry Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveNetworkMap;
