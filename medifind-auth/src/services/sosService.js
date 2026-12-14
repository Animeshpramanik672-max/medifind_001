import api from './api';

export const EMERGENCY_CATEGORIES = [
  {
    id: 'critical',
    label: 'Critical Emergency',
    shortLabel: 'Critical',
    description: 'Life-threatening condition or unconscious patient',
    priority: 'Priority 1',
  },
  {
    id: 'cardiac',
    label: 'Heart / Cardiac Emergency',
    shortLabel: 'Cardiac',
    description: 'Chest pain, palpitations, suspected heart attack',
    priority: 'Priority 1',
  },
  {
    id: 'trauma',
    label: 'Accident / Trauma',
    shortLabel: 'Accident',
    description: 'Road crash, severe bleeding, fractures or injury',
    priority: 'Priority 1',
  },
  {
    id: 'breathing',
    label: 'Breathing Difficulty',
    shortLabel: 'Breathing',
    description: 'Severe asthma, choking, acute shortness of breath',
    priority: 'Priority 1',
  },
  {
    id: 'stroke',
    label: 'Stroke / Neurological Emergency',
    shortLabel: 'Stroke / Neuro',
    description: 'Sudden weakness, slurred speech, seizures or paralysis',
    priority: 'Priority 1',
  },
  {
    id: 'maternity',
    label: 'Pregnancy / Maternity Emergency',
    shortLabel: 'Maternity',
    description: 'Labor distress, obstetric bleeding or high-risk delivery',
    priority: 'Priority 2',
  },
  {
    id: 'other',
    label: 'Other Medical Emergency',
    shortLabel: 'Other Medical',
    description: 'High fever, poisoning, severe allergic reaction or other urgent need',
    priority: 'Urgent',
  },
];

export const SOS_TIMELINE_STEPS = [
  { key: 'submitted', label: 'Emergency request submitted', detail: 'Recorded in MediFind database' },
  { key: 'admin_notified', label: 'Admin notified', detail: 'Alert delivered to Emergency Command Center' },
  { key: 'acknowledged', label: 'Emergency request acknowledged', detail: 'Coordinator reviewing your case' },
  { key: 'hospital_contacted', label: 'Hospital contacted', detail: 'Receiving medical facility alerted' },
  { key: 'ambulance_assigned', label: 'Ambulance assigned', detail: 'Verified ambulance unit allocated' },
  { key: 'ambulance_dispatched', label: 'Ambulance dispatched', detail: 'Emergency vehicle en route' },
  { key: 'approaching', label: 'Ambulance approaching', detail: 'Unit is nearing your location' },
  { key: 'patient_reached', label: 'Patient reached', detail: 'Medical team has arrived on scene' },
  { key: 'resolved', label: 'Emergency resolved', detail: 'Case safely completed or transferred' },
];

export const STATUS_BADGE_META = {
  submitted: { label: 'Submitted', tone: 'blue' },
  admin_notified: { label: 'Admin Notified', tone: 'blue' },
  acknowledged: { label: 'Acknowledged', tone: 'amber' },
  hospital_contacted: { label: 'Hospital Contacted', tone: 'amber' },
  ambulance_assigned: { label: 'Ambulance Assigned', tone: 'indigo' },
  ambulance_dispatched: { label: 'Ambulance Dispatched', tone: 'red' },
  approaching: { label: 'Approaching', tone: 'red' },
  patient_reached: { label: 'Patient Reached', tone: 'green' },
  resolved: { label: 'Resolved', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'grey' },
};

// ─── Patient SOS APIs ──────────────────────────────────────────

export const getSosServiceStatus = async () => {
  const response = await api.get('/api/sos/service-status');
  return response.data;
};

export const getNearbySosHospitals = async ({ lat, lng, radiusKm = 25, limit = 12, verifiedOnly = false }) => {
  const response = await api.get('/api/sos/nearby-hospitals', {
    params: { lat, lng, radiusKm, limit, verifiedOnly },
  });
  return response.data;
};

export const createSosRequest = async (payload) => {
  const response = await api.post('/api/sos', payload);
  return response.data;
};

export const getMySosRequests = async (limit = 25) => {
  const response = await api.get('/api/sos/my-requests', { params: { limit } });
  return response.data;
};

export const getSosRequestById = async (id) => {
  const response = await api.get(`/api/sos/${id}`);
  return response.data;
};

export const cancelSosRequest = async (id, reason = '') => {
  const response = await api.patch(`/api/sos/${id}/cancel`, { reason });
  return response.data;
};

export const updateSosRequestLocation = async (id, payload) => {
  const response = await api.patch(`/api/sos/${id}/location`, payload);
  return response.data;
};

export const getEmergencyContacts = async () => {
  const response = await api.get('/api/sos/contacts');
  return response.data;
};

export const addEmergencyContact = async (payload) => {
  const response = await api.post('/api/sos/contacts', payload);
  return response.data;
};

export const deleteEmergencyContact = async (contactId) => {
  const response = await api.delete(`/api/sos/contacts/${contactId}`);
  return response.data;
};

// ─── Admin SOS APIs ────────────────────────────────────────────

export const adminGetSosStatistics = async (params = {}) => {
  const response = await api.get('/api/admin/sos/statistics', { params });
  return response.data;
};

export const adminGetAllSosRequests = async (params = {}) => {
  const response = await api.get('/api/admin/sos', { params });
  return response.data;
};

export const adminGetSosById = async (id) => {
  const response = await api.get(`/api/admin/sos/${id}`);
  return response.data;
};

export const adminUpdateSosStatus = async (id, payload) => {
  const response = await api.patch(`/api/admin/sos/${id}/status`, payload);
  return response.data;
};

export const adminAssignSosAmbulance = async (id, payload) => {
  const response = await api.patch(`/api/admin/sos/${id}/assign-ambulance`, payload);
  return response.data;
};

export const adminGetAmbulances = async (params = {}) => {
  const response = await api.get('/api/admin/sos/ambulances', { params });
  return response.data;
};

export const adminCreateAmbulance = async (payload) => {
  const response = await api.post('/api/admin/sos/ambulances', payload);
  return response.data;
};
