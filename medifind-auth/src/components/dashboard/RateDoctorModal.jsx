import React, { useState } from 'react';
import './BookAppointmentModal.css'; // Reuse modal styles
import { Star } from 'lucide-react';

const RateDoctorModal = ({ doctor, onClose, onSubmit }) => {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [review, setReview] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) return alert('Please select a star rating');
    setLoading(true);
    await onSubmit(doctor._id, rating, review);
    setLoading(false);
  };

  if (!doctor) return null;

  return (
    <div className="bam-overlay">
      <div className="bam-modal">
        <button className="bam-close" onClick={onClose}>&times;</button>
        <div className="bam-header">
          <h2>Rate Doctor</h2>
          <p>Leave a review for Dr. {doctor.name}</p>
        </div>

        <form onSubmit={handleSubmit} className="bam-form">
          <div className="bam-group" style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={32}
                  fill={(hover || rating) >= star ? "#ffc107" : "transparent"}
                  color={(hover || rating) >= star ? "#ffc107" : "#e4e5e9"}
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                  onClick={() => setRating(star)}
                  style={{ cursor: 'pointer', transition: '0.2s' }}
                />
              ))}
            </div>
            <p style={{ marginTop: '10px', fontSize: '14px', color: '#667085' }}>
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Average'}
              {rating === 4 && 'Good'}
              {rating === 5 && 'Excellent'}
            </p>
          </div>

          <div className="bam-group">
            <label>Review (Optional)</label>
            <textarea
              className="bam-input"
              rows={4}
              placeholder="Tell us about your experience..."
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>

          <button type="submit" className="bam-submit" disabled={loading || rating === 0}>
            {loading ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RateDoctorModal;
