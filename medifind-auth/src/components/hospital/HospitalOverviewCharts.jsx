import React, { useMemo, useState } from 'react';
import { MoreHorizontal, BedDouble, Radio } from 'lucide-react';

/**
 * Dual-layer pill column chart matching the SaaS "Performance Overview" aesthetic.
 * Renders real hospital analytics (weekly admissions or monthly patient volume).
 */
export const PerformanceBarCard = ({ analyticsData, period = 'month', onChangePeriod }) => {
  const [chartMode, setChartMode] = useState(period === 'week' ? 'week' : 'month');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const effectiveMode = onChangePeriod ? period : chartMode;

  const series = useMemo(() => {
    if (effectiveMode === 'week') {
      const rows = analyticsData?.weeklyAdmissions || analyticsData?.occupancyTrend || [];
      if (rows.length > 0) {
        return rows.map((r) => ({
          label: r.day || r.label || 'Day',
          fullLabel: `${r.day || r.label || 'Day'} Ward Activity`,
          primary: Number(r.admitted ?? r.inpatient ?? r.occupancy ?? 0),
          secondary: Number(r.discharged ?? r.outpatient ?? 0),
          outer: Math.max(
            Number(r.admitted ?? 0) + Number(r.discharged ?? 0),
            Number(r.occupancy ?? 0),
            12
          ),
          primaryLabel: 'Admitted',
          secondaryLabel: 'Discharged',
        }));
      }
      return [];
    }

    const monthly = analyticsData?.monthlyVisits || [];
    return monthly.map((m) => ({
      label: m.month || 'Mo',
      fullLabel: `${m.month || 'Month'} Patient Volume`,
      primary: Number(m.inpatient || 0),
      secondary: Number(m.outpatient || 0),
      emergency: Number(m.emergency || 0),
      outer: Number(m.outpatient || 0) + Number(m.inpatient || 0),
      primaryLabel: 'Inpatient',
      secondaryLabel: 'Outpatient',
    }));
  }, [analyticsData, effectiveMode]);

  const maxVal = useMemo(() => {
    const peak = series.reduce((acc, item) => Math.max(acc, item.outer || item.primary || 0), 0);
    return Math.max(peak, 20);
  }, [series]);

  const defaultIdx = series.length > 0 ? Math.min(Math.floor(series.length / 2), series.length - 1) : 0;
  const activeIdx = hoveredIdx !== null && hoveredIdx < series.length ? hoveredIdx : defaultIdx;
  const activeItem = series[activeIdx] || null;

  const yTicks = useMemo(() => {
    const steps = [1, 0.75, 0.5, 0.25, 0];
    return steps.map((ratio) => {
      const val = Math.round(maxVal * ratio);
      if (val >= 1000) return `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
      return `${val}`;
    });
  }, [maxVal]);

  const handleSelectMode = (val) => {
    if (onChangePeriod) onChangePeriod(val);
    else setChartMode(val);
    setHoveredIdx(null);
  };

  return (
    <div className="hosp-saas-card hosp-perf-card">
      <div className="hosp-saas-card-head">
        <div>
          <h3 className="hosp-saas-card-title">Performance Overview</h3>
        </div>
        <select
          className="hosp-saas-pill-select"
          value={effectiveMode}
          onChange={(e) => handleSelectMode(e.target.value)}
          aria-label="Select chart period"
        >
          <option value="month">This Month</option>
          <option value="week">This Week</option>
        </select>
      </div>

      {series.length === 0 ? (
        <div className="hosp-saas-empty-chart">Waiting for hospital admission telemetry...</div>
      ) : (
        <div className="hosp-perf-body">
          {/* Y Axis */}
          <div className="hosp-perf-yaxis">
            {yTicks.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>

          {/* Plot Grid + Layered Columns */}
          <div className="hosp-perf-plot">
            <div className="hosp-perf-gridlines">
              {yTicks.map((_, i) => (
                <div key={i} className="hosp-perf-gridline" />
              ))}
            </div>

            <div className="hosp-perf-bars">
              {series.map((item, idx) => {
                const isActive = idx === activeIdx;
                const outerPct = Math.max(24, Math.min(100, Math.round((item.outer / maxVal) * 100)));
                const innerBase = item.primary;
                const innerPct = Math.max(14, Math.min(outerPct - 4, Math.round((innerBase / maxVal) * 100)));

                return (
                  <div
                    key={item.label + idx}
                    className={`hosp-perf-col ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    <div className="hosp-perf-bar-stage">
                      {isActive && activeItem && (
                        <div className="hosp-perf-tooltip">
                          <div className="hosp-perf-tooltip-title">{activeItem.fullLabel}</div>
                          <div className="hosp-perf-tooltip-row">
                            <span className="dot dot-slate" />
                            <span className="lbl">{activeItem.secondaryLabel}</span>
                            <strong>{activeItem.secondary.toLocaleString()}</strong>
                          </div>
                          <div className="hosp-perf-tooltip-row">
                            <span className="dot dot-blue" />
                            <span className="lbl">{activeItem.primaryLabel}</span>
                            <strong>{activeItem.primary.toLocaleString()}</strong>
                          </div>
                        </div>
                      )}

                      <div className="hosp-perf-outer-bar" style={{ height: `${outerPct}%` }}>
                        <div
                          className={`hosp-perf-inner-bar ${isActive ? 'striped-blue' : ''}`}
                          style={{ height: `${Math.max(26, Math.round((innerPct / outerPct) * 100))}%` }}
                        >
                          {isActive && <span className="hosp-perf-active-dot" />}
                        </div>
                      </div>
                    </div>
                    <span className={`hosp-perf-xlabel ${isActive ? 'active' : ''}`}>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * 14-segment semi-circle arc gauge matching the SaaS "Sales Overview" gauge card.
 */
export const CapacityGaugeCard = ({
  occupancyRate = 0,
  icuAvailable = 0,
  icuBeds = 0,
  isEmergency = false,
  onToggleEmergency,
  onManageCapacity,
  loading = false,
}) => {
  const totalSegments = 14;
  const clampedRate = Math.max(0, Math.min(100, Number(occupancyRate) || 0));
  const filledSegments = Math.round((clampedRate / 100) * totalSegments);
  const icuPct = icuBeds > 0 ? Math.round((icuAvailable / icuBeds) * 100) : 0;

  // Compute SVG arc paths for 14 segmented wedges across 180deg semicircle
  const cx = 150;
  const cy = 136;
  const outerR = 114;
  const innerR = 72;
  const gapDeg = 3.2;
  const segSpan = (180 - gapDeg * (totalSegments - 1)) / totalSegments;

  const segments = useMemo(() => {
    const items = [];
    for (let i = 0; i < totalSegments; i++) {
      const startDeg = 180 + i * (segSpan + gapDeg);
      const endDeg = startDeg + segSpan;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;

      const x1 = cx + outerR * Math.cos(startRad);
      const y1 = cy + outerR * Math.sin(startRad);
      const x2 = cx + outerR * Math.cos(endRad);
      const y2 = cy + outerR * Math.sin(endRad);

      const x3 = cx + innerR * Math.cos(endRad);
      const y3 = cy + innerR * Math.sin(endRad);
      const x4 = cx + innerR * Math.cos(startRad);
      const y4 = cy + innerR * Math.sin(startRad);

      const d = [
        `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        `A ${outerR} ${outerR} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
        `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
        `A ${innerR} ${innerR} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
        'Z',
      ].join(' ');

      const active = i < filledSegments;
      const palette = [
        '#1D4ED8', '#2563EB', '#2563EB', '#3B82F6', '#3B82F6', '#4F8DF9',
        '#60A5FA', '#7CB8FC', '#93C5FD', '#AED4FE', '#C7E1FE', '#DBEAFE', '#E8F1FE', '#EFF6FF',
      ];
      items.push({
        d,
        fill: active ? palette[Math.min(i, palette.length - 1)] : '#F1F5F9',
      });
    }
    return items;
  }, [filledSegments, segSpan]);

  return (
    <div className="hosp-saas-card hosp-gauge-card">
      <div className="hosp-saas-card-head">
        <h3 className="hosp-saas-card-title">Capacity Overview</h3>
        <button
          type="button"
          className="hosp-saas-dot-btn"
          onClick={onManageCapacity}
          title="Manage Beds & Capacity"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="hosp-gauge-wrap">
        <svg viewBox="0 0 300 155" className="hosp-gauge-svg" aria-label={`Bed occupancy ${clampedRate}%`}>
          {segments.map((seg, idx) => (
            <path key={idx} d={seg.d} fill={seg.fill} rx="3" />
          ))}
        </svg>
        <div className="hosp-gauge-center">
          <div className="hosp-gauge-pct">{clampedRate}%</div>
          <div className="hosp-gauge-lbl">Bed Occupancy</div>
        </div>
      </div>

      <div className="hosp-gauge-subcards">
        <button type="button" className="hosp-gauge-mini" onClick={onManageCapacity}>
          <span className="mini-label">
            <BedDouble size={13} /> ICU Beds Ready
          </span>
          <div className="mini-val-row">
            <strong>{icuAvailable} / {icuBeds}</strong>
            <span className="mini-pill amber">{icuPct}% free</span>
          </div>
        </button>

        <button
          type="button"
          className="hosp-gauge-mini"
          onClick={onToggleEmergency}
          disabled={loading}
          title="Click to toggle 24/7 Emergency status"
        >
          <span className="mini-label">
            <Radio size={13} /> Emergency 24/7
          </span>
          <div className="mini-val-row">
            <strong>{isEmergency ? 'ACTIVE' : 'STANDBY'}</strong>
            <span className={`mini-pill ${isEmergency ? 'dark' : 'slate'}`}>
              {isEmergency ? 'Live' : 'Toggle'}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};
