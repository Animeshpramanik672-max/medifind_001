import React from 'react';
import { AlertTriangle, AlertCircle, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';

const SmartAlerts = ({
  totalBeds = 0,
  availableBeds = 0,
  isEmergency = false,
  onUpdateBeds,
  onActivateEmergency,
}) => {
  const occupancyRate = totalBeds > 0 ? Math.round(((totalBeds - availableBeds) / totalBeds) * 100) : 0;
  const availRate = 100 - occupancyRate;

  const alerts = [];

  // 1. Bed capacity warning
  if (availRate < 20 && totalBeds > 0) {
    alerts.push({
      id: 'low-beds',
      type: availRate < 10 ? 'danger' : 'warning',
      icon: AlertTriangle,
      title: availRate < 10 ? 'Critical Inpatient Bed Shortage' : 'Low Bed Availability Warning',
      message: `Only ${availableBeds} beds (${availRate}%) are available for new admissions.`,
      actionText: 'Update Capacity',
      onAction: onUpdateBeds,
    });
  }

  // 2. Emergency inactive alert
  if (!isEmergency) {
    alerts.push({
      id: 'emergency-inactive',
      type: 'warning',
      icon: ShieldAlert,
      title: '24/7 Emergency Dispatch is in Standby Mode',
      message: 'Your hospital is currently not shown in active 24/7 emergency response searches.',
      actionText: 'Activate Emergency Dispatch',
      onAction: onActivateEmergency,
    });
  }

  if (alerts.length === 0) return null;

  return (
    <div className="hosp-smart-alerts-container">
      {alerts.map((alert) => {
        const Icon = alert.icon;
        return (
          <div key={alert.id} className={`hosp-smart-alert-card ${alert.type}`}>
            <div className="alert-icon-wrap">
              <Icon size={20} />
            </div>
            <div className="alert-content">
              <h4>{alert.title}</h4>
              <p>{alert.message}</p>
            </div>
            {alert.onAction && (
              <button className="alert-action-btn" onClick={alert.onAction}>
                {alert.actionText} <ArrowRight size={13} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SmartAlerts;
