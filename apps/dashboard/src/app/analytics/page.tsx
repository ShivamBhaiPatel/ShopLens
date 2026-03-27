'use client';

import { useState } from 'react';
import { mockAnalytics, formatPrice } from '@/lib/mock-data';
import { StatCard } from '@/components/stat-card';

const PERIODS = [
  { key: '1m', label: 'This month' },
  { key: '3m', label: 'Last 3 months' },
  { key: '6m', label: 'Last 6 months' },
  { key: '1y', label: 'This year' },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState('6m');
  const data = mockAnalytics;

  const maxMonthly = Math.max(...data.monthlySpending.map((m) => m.amount));
  const maxPlatform = Math.max(...data.platformBreakdown.map((p) => p.amount));
  const totalCategory = data.categoryBreakdown.reduce((sum, c) => sum + c.amount, 0);

  const categoryColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Track your spending patterns across platforms</p>
      </div>

      {/* Period selector */}
      <div className="period-selector">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            className={`period-btn${period === p.key ? ' active' : ''}`}
            onClick={() => setPeriod(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Summary stats */}
      <div className="stats-grid">
        <StatCard icon={<RupeeIcon />} label="Total spent" value={formatPrice(data.totalSpent)} color="green" />
        <StatCard icon={<CalendarIcon />} label="Avg per month" value={formatPrice(data.averagePerMonth)} color="blue" />
        <StatCard icon={<CrownIcon />} label="Most expensive" value={formatPrice(data.mostExpensive.price)} color="warning" />
        <StatCard icon={<StarIcon />} label="Top platform" value={data.mostActivePlatform} color="green" />
      </div>

      <div className="chart-grid">
        {/* Monthly Spending Trend */}
        <div className="chart-container">
          <div className="chart-title">Spending Trend</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.monthlySpending.map((m) => (
              <div key={m.month} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', width: 72, flexShrink: 0 }}>{m.month.split(' ')[0]}</span>
                <div style={{ flex: 1, height: 28, background: 'var(--bg-hover)', borderRadius: 6, overflow: 'hidden', position: 'relative' }}>
                  <div style={{
                    height: '100%',
                    width: `${(m.amount / maxMonthly) * 100}%`,
                    background: 'linear-gradient(90deg, #10b981, #34d399)',
                    borderRadius: 6,
                    transition: 'width 0.5s ease',
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 10,
                  }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap' }}>
                      {formatPrice(m.amount)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Platform Breakdown */}
        <div className="chart-container">
          <div className="chart-title">By Platform</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.platformBreakdown.map((p) => {
              const platformColors: Record<string, string> = {
                Amazon: '#FF9900',
                Flipkart: '#2874F0',
                Myntra: '#FF3F6C',
                Croma: '#0DB14B',
              };
              const color = platformColors[p.platform] ?? 'var(--accent)';
              return (
                <div key={p.platform} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', width: 72, flexShrink: 0 }}>{p.platform}</span>
                  <div style={{ flex: 1, height: 28, background: 'var(--bg-hover)', borderRadius: 6, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${(p.amount / maxPlatform) * 100}%`,
                      background: color,
                      borderRadius: 6,
                      transition: 'width 0.5s ease',
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: 10,
                    }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap' }}>
                        {formatPrice(p.amount)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Breakdown - Donut-style */}
        <div className="chart-container">
          <div className="chart-title">By Category</div>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            {/* Simple donut using SVG */}
            <svg width="140" height="140" viewBox="0 0 140 140" style={{ flexShrink: 0 }}>
              {(() => {
                let cumulativePercent = 0;
                return data.categoryBreakdown.map((cat, i) => {
                  const percent = cat.amount / totalCategory;
                  const startAngle = cumulativePercent * 2 * Math.PI;
                  cumulativePercent += percent;
                  const endAngle = cumulativePercent * 2 * Math.PI;

                  const x1 = 70 + 55 * Math.cos(startAngle - Math.PI / 2);
                  const y1 = 70 + 55 * Math.sin(startAngle - Math.PI / 2);
                  const x2 = 70 + 55 * Math.cos(endAngle - Math.PI / 2);
                  const y2 = 70 + 55 * Math.sin(endAngle - Math.PI / 2);
                  const largeArc = percent > 0.5 ? 1 : 0;

                  return (
                    <path
                      key={cat.category}
                      d={`M 70 70 L ${x1} ${y1} A 55 55 0 ${largeArc} 1 ${x2} ${y2} Z`}
                      fill={categoryColors[i] ?? '#64748b'}
                      stroke="var(--bg-card)"
                      strokeWidth="2"
                    />
                  );
                });
              })()}
              <circle cx="70" cy="70" r="30" fill="var(--bg-card)" />
            </svg>
            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {data.categoryBreakdown.map((cat, i) => (
                <div key={cat.category} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: categoryColors[i], flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{cat.category}</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{formatPrice(cat.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Most expensive purchase */}
        <div className="chart-container">
          <div className="chart-title">Highlights</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ padding: 16, background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Most expensive purchase</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{data.mostExpensive.name}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                {formatPrice(data.mostExpensive.price)}
              </div>
            </div>
            <div style={{ padding: 16, background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Most active platform</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{data.mostActivePlatform}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                {formatPrice(data.platformBreakdown[0].amount)} spent
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RupeeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 3h8M6 7h8M6 3c0 4 8 4 8 8s-8 6-8 6" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="14" height="14" rx="2" /><path d="M3 8h14" /><path d="M7 2v4M13 2v4" />
    </svg>
  );
}

function CrownIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 15l1-9 4 4 2-6 2 6 4-4 1 9H3z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2l2.5 5 5.5.8-4 3.9.9 5.3L10 14.5 5.1 17l.9-5.3-4-3.9 5.5-.8z" />
    </svg>
  );
}
