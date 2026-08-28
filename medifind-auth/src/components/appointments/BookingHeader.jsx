import React, { useState } from 'react';
import { RefreshCw, Calendar, History, Sparkles } from 'lucide-react';

const BookingHeader = ({
  activeTab = 'upcoming',
  onTabChange,
  onRefresh,
  upcomingCount = 0,
  historyCount = 0,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshClick = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <div className="booking-header-wrap">
      <div className="booking-header-left">
        <div className="header-badge">
          <Sparkles size={12} />
          <span>CONSULTATION SCHEDULES</span>
        </div>
        <h2 className="section-title">My Bookings</h2>
        <p className="booking-subtitle">
          Manage your scheduled doctor appointments and consultation history in one place.
        </p>
      </div>

      <div className="booking-header-actions">
        {/* Tab Toggle */}
        <div className="booking-tab-toggle" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            className={`booking-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => onTabChange('upcoming')}
          >
            <Calendar size={14} />
            <span>Upcoming</span>
            {upcomingCount > 0 && <span className="booking-tab-badge">{upcomingCount}</span>}
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'history'}
            className={`booking-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => onTabChange('history')}
          >
            <History size={14} />
            <span>History</span>
            {historyCount > 0 && <span style={{ opacity: 0.75, fontSize: '0.75rem' }}>({historyCount})</span>}
          </button>
        </div>

        {/* Refresh Button */}
        <button
          className={`booking-refresh-btn ${isRefreshing ? 'spinning' : ''}`}
          onClick={handleRefreshClick}
          title="Refresh appointment status"
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
};

export default BookingHeader;
