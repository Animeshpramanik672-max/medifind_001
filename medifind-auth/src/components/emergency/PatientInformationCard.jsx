import React, { useState } from 'react';
import { User, Phone, Droplets, Users, Plus, Trash2, HeartHandshake } from 'lucide-react';

export default function PatientInformationCard({
  user,
  callbackNumber,
  onCallbackChange,
  medicalNotes,
  onMedicalNotesChange,
  contacts = [],
  selectedContactId,
  onSelectContactId,
  onAddContact,
  onDeleteContact,
  savingContact = false,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    relationship: 'Family',
    email: '',
    isPrimary: true,
  });

  const handleCreateContact = async (e) => {
    e.preventDefault();
    if (!newContact.name.trim() || !newContact.phone.trim()) return;
    const ok = await onAddContact(newContact);
    if (ok) {
      setNewContact({ name: '', phone: '', relationship: 'Family', email: '', isPrimary: false });
      setShowAddForm(false);
    }
  };

  return (
    <section className="sos-panel">
      <div className="sos-panel-header">
        <div>
          <span className="sos-step-badge">AUTO-FILLED</span>
          <h3>Patient & Emergency Contact</h3>
        </div>
        <span className="sos-panel-meta">Loaded from your MediFind profile</span>
      </div>

      <div className="sos-patient-summary">
        <div className="sos-patient-chip">
          <User size={16} />
          <div>
            <small>Patient Name</small>
            <strong>{user?.name || 'Authenticated Patient'}</strong>
          </div>
        </div>

        <div className="sos-patient-chip">
          <Phone size={16} />
          <div>
            <small>Registered Phone</small>
            <strong>{user?.phone || 'Not saved in profile'}</strong>
          </div>
        </div>

        <div className="sos-patient-chip">
          <Droplets size={16} />
          <div>
            <small>Blood Group</small>
            <strong>{user?.bloodGroup || 'Not specified'}</strong>
          </div>
        </div>
      </div>

      <div className="sos-optional-fields">
        <div className="sos-field">
          <label htmlFor="sos-callback-number">Callback Number (Optional override)</label>
          <input
            id="sos-callback-number"
            type="tel"
            value={callbackNumber}
            onChange={(e) => onCallbackChange(e.target.value)}
            placeholder={user?.phone || 'Enter reachable phone number'}
          />
        </div>

        <div className="sos-field">
          <label htmlFor="sos-medical-notes">Brief Medical Note (Optional)</label>
          <input
            id="sos-medical-notes"
            type="text"
            maxLength={300}
            value={medicalNotes}
            onChange={(e) => onMedicalNotesChange(e.target.value)}
            placeholder="Allergies, current symptoms, floor/landmark..."
          />
        </div>
      </div>

      <div className="sos-contacts-block">
        <div className="sos-contacts-head">
          <div className="sos-contacts-title">
            <Users size={16} />
            <span>Emergency Contact</span>
          </div>
          <button
            type="button"
            className="sos-link-btn"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <Plus size={14} />
            <span>{showAddForm ? 'Close' : 'Add Contact'}</span>
          </button>
        </div>

        {showAddForm && (
          <form className="sos-contact-form" onSubmit={handleCreateContact}>
            <input
              type="text"
              placeholder="Contact Name *"
              value={newContact.name}
              onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
              required
            />
            <input
              type="tel"
              placeholder="Phone Number *"
              value={newContact.phone}
              onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
              required
            />
            <select
              value={newContact.relationship}
              onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
            >
              <option value="Family">Family</option>
              <option value="Spouse">Spouse</option>
              <option value="Parent">Parent</option>
              <option value="Sibling">Sibling</option>
              <option value="Friend">Friend</option>
              <option value="Doctor">Doctor</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="email"
              placeholder="Email (optional fallback alert)"
              value={newContact.email}
              onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
            />
            <button type="submit" className="sos-save-contact-btn" disabled={savingContact}>
              {savingContact ? 'Saving...' : 'Save Contact'}
            </button>
          </form>
        )}

        {contacts.length === 0 ? (
          <div className="sos-empty-note">
            <HeartHandshake size={16} />
            <span>
              No saved emergency contact yet. Optional — you can submit an SOS right away or add a family contact above.
            </span>
          </div>
        ) : (
          <div className="sos-contact-list">
            {contacts.map((c) => {
              const selected = selectedContactId === c._id;
              return (
                <div
                  key={c._id}
                  className={`sos-contact-item ${selected ? 'is-selected' : ''}`}
                  onClick={() => onSelectContactId(c._id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onSelectContactId(c._id)}
                >
                  <div>
                    <strong>{c.name}</strong>
                    <span>
                      {c.relationship} • {c.phone}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="sos-icon-delete"
                    title="Delete contact"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteContact(c._id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
