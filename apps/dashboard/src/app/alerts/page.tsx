'use client';

import { useState } from 'react';
import { mockAlerts, formatPrice } from '@/lib/mock-data';
import { PlatformBadge } from '@/components/platform-badge';
import { EmptyState } from '@/components/empty-state';

export default function AlertsPage() {
  const [tab, setTab] = useState<'active' | 'triggered'>('active');
  const [showForm, setShowForm] = useState(false);
  const [formUrl, setFormUrl] = useState('');
  const [formTarget, setFormTarget] = useState('');

  const activeAlerts = mockAlerts.filter((a) => !a.triggered);
  const triggeredAlerts = mockAlerts.filter((a) => a.triggered);
  const displayAlerts = tab === 'active' ? activeAlerts : triggeredAlerts;

  function handleCreateAlert(e: React.FormEvent) {
    e.preventDefault();
    // Mock: would call createAlert API
    setShowForm(false);
    setFormUrl('');
    setFormTarget('');
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Price Alerts</h1>
          <p className="page-subtitle">Get notified when prices drop to your target</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <PlusIcon /> New Alert
        </button>
      </div>

      {/* Create alert form */}
      {showForm && (
        <form className="alert-form" onSubmit={handleCreateAlert}>
          <div className="alert-form-title">Create Price Alert</div>
          <div className="alert-form-grid">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Product URL</label>
              <input
                className="input"
                type="url"
                placeholder="https://www.amazon.in/dp/..."
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Target Price (in Rupees)</label>
              <input
                className="input"
                type="number"
                placeholder="e.g. 15000"
                value={formTarget}
                onChange={(e) => setFormTarget(e.target.value)}
                required
                min="1"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
              Set Alert
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-btn${tab === 'active' ? ' active' : ''}`}
          onClick={() => setTab('active')}
        >
          Active ({activeAlerts.length})
        </button>
        <button
          className={`tab-btn${tab === 'triggered' ? ' active' : ''}`}
          onClick={() => setTab('triggered')}
        >
          Triggered ({triggeredAlerts.length})
        </button>
      </div>

      {/* Alert list */}
      {displayAlerts.length === 0 ? (
        <EmptyState
          icon={<BellEmptyIcon />}
          title={tab === 'active' ? 'No active alerts' : 'No triggered alerts yet'}
          description={tab === 'active'
            ? 'Set a price alert from any product page to get notified when the price drops.'
            : 'Your triggered alerts will appear here when prices reach your target.'}
          action={tab === 'active' ? { label: 'Create Alert', onClick: () => setShowForm(true) } : undefined}
        />
      ) : (
        <div>
          {displayAlerts.map((alert) => {
            const progress = alert.triggered
              ? 100
              : Math.min(100, Math.round(((alert.currentPrice - alert.targetPrice) / alert.currentPrice) * 100));
            const progressColor = alert.triggered
              ? 'var(--accent)'
              : progress > 80
                ? 'var(--warning)'
                : 'var(--blue)';

            return (
              <div key={alert.id} className={`alert-card${alert.triggered ? ' alert-triggered' : ''}`}>
                <div className="alert-card-header">
                  <div>
                    <div className="alert-product-name">{alert.productName}</div>
                    <PlatformBadge platform={alert.platform} />
                  </div>
                  {!alert.triggered && (
                    <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }}>
                      Delete
                    </button>
                  )}
                </div>
                <div className="alert-prices">
                  <div>
                    <span className="alert-price-label">Current:</span>
                    <span className="alert-price-value">{formatPrice(alert.currentPrice)}</span>
                  </div>
                  <div>
                    <span className="alert-price-label">Target:</span>
                    <span className="alert-price-value" style={{ color: 'var(--accent)' }}>
                      {formatPrice(alert.targetPrice)}
                    </span>
                  </div>
                  <div>
                    <span className="alert-price-label">Difference:</span>
                    <span className="alert-price-value">
                      {formatPrice(Math.abs(alert.currentPrice - alert.targetPrice))}
                    </span>
                  </div>
                </div>
                <div className="alert-progress-bar">
                  <div
                    className="alert-progress-fill"
                    style={{
                      width: `${alert.triggered ? 100 : Math.max(10, 100 - progress)}%`,
                      background: progressColor,
                    }}
                  />
                </div>
                {alert.triggered && (
                  <div className="triggered-banner">
                    <CheckIcon />
                    Price dropped to {formatPrice(alert.currentPrice)} - below your target of {formatPrice(alert.targetPrice)}!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}

function BellEmptyIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 11A8 8 0 008 11c0 8-3 11-3 11h22s-3-3-3-11" /><path d="M13.5 27a2.5 2.5 0 005 0" />
    </svg>
  );
}
