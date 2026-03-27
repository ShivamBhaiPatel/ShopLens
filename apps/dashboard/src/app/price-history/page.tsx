'use client';

import { useState, useMemo } from 'react';
import { mockPriceHistories } from '@/lib/mock-data';
import { formatPrice } from '@/lib/mock-data';
import type { PriceHistorySummary, DealScore, Platform } from '@shoplens/shared';

interface PriceHistoryEntry {
  platform: Platform;
  productId: string;
  productName: string;
  summary: PriceHistorySummary;
  dealScore: DealScore;
}

function PlatformBadge({ platform }: { platform: string }) {
  return <span className={`platform-badge platform-${platform}`}>{platform}</span>;
}

const DEAL_SCORE_COLORS: Record<DealScore['label'], string> = {
  great: '#10b981',
  good: '#22c55e',
  average: '#eab308',
  overpriced: '#ef4444',
  unknown: '#6b7280',
};

const DEAL_SCORE_LABELS: Record<DealScore['label'], string> = {
  great: 'Great Deal',
  good: 'Good Deal',
  average: 'Average',
  overpriced: 'Overpriced',
  unknown: 'Unknown',
};

function DealScoreBadge({ dealScore }: { dealScore: DealScore }) {
  const color = DEAL_SCORE_COLORS[dealScore.label];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          background: color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
          fontWeight: 700,
          color: '#fff',
          flexShrink: 0,
        }}
      >
        {dealScore.score}
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color }}>{DEAL_SCORE_LABELS[dealScore.label]}</div>
        {dealScore.reasons.length > 0 && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3, marginTop: 2 }}>
            {dealScore.reasons[0]}
          </div>
        )}
      </div>
    </div>
  );
}

function MiniChart({ summary }: { summary: PriceHistorySummary }) {
  const { history, lowest, highest } = summary;
  if (history.length < 2) return null;

  const prices = history.map((h) => h.price);
  const range = highest - lowest || 1;
  const width = 400;
  const height = 120;
  const padding = 8;
  const step = (width - padding * 2) / (prices.length - 1);

  const points = prices.map((p, i) => {
    const x = padding + i * step;
    const y = padding + (height - padding * 2) - ((p - lowest) / range) * (height - padding * 2);
    return `${x},${y}`;
  });

  const areaPoints = `${padding},${height - padding} ${points.join(' ')} ${padding + (prices.length - 1) * step},${height - padding}`;

  // Use unique gradient ID per chart to avoid SVG conflicts
  const gradId = `chartGrad-${summary.current}-${summary.lowest}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 120 }}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline fill="none" stroke="#10b981" strokeWidth="2" points={points.join(' ')} />
      {(() => {
        const lowestIdx = prices.indexOf(lowest);
        const x = padding + lowestIdx * step;
        const y = height - padding;
        return <circle cx={x} cy={y} r="3" fill="#10b981" />;
      })()}
      {(() => {
        const highestIdx = prices.indexOf(highest);
        const x = padding + highestIdx * step;
        const y = padding;
        return <circle cx={x} cy={y} r="3" fill="#ef4444" opacity={0.7} />;
      })()}
    </svg>
  );
}

export default function PriceHistoryPage() {
  const [search, setSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');

  const filtered = useMemo(() => {
    return mockPriceHistories.filter((item: PriceHistoryEntry) => {
      const matchSearch = !search || item.productName.toLowerCase().includes(search.toLowerCase());
      const matchPlatform = selectedPlatform === 'all' || item.platform === selectedPlatform;
      return matchSearch && matchPlatform;
    });
  }, [search, selectedPlatform]);

  const platforms = Array.from(new Set(mockPriceHistories.map((p: PriceHistoryEntry) => p.platform)));

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Price History</h1>
        <p className="page-subtitle">Track price trends and deal scores for products you have viewed</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          className="input"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
        <div className="period-selector">
          <button
            type="button"
            className={`period-btn${selectedPlatform === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedPlatform('all')}
          >
            All
          </button>
          {platforms.map((p) => (
            <button
              key={p}
              type="button"
              className={`period-btn${selectedPlatform === p ? ' active' : ''}`}
              onClick={() => setSelectedPlatform(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Product price history cards */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <svg width="28" height="28" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 16l4-5 3 3 4-6 5 4" />
              <path d="M18 4v4h-4" />
            </svg>
          </div>
          <div className="empty-state-title">No price history found</div>
          <div className="empty-state-description">
            Browse products with the ShopLens extension to start tracking prices.
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 16,
          }}
          className="price-history-grid"
        >
          {filtered.map((item: PriceHistoryEntry) => {
            const { summary, dealScore } = item;
            const priceDiff = summary.current - summary.lowest;
            const isAtLowest = summary.current <= summary.lowest;

            return (
              <div key={`${item.platform}-${item.productId}`} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                {/* Header: product name + platform */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.productName}
                    </h3>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <PlatformBadge platform={item.platform} />
                      {isAtLowest && (
                        <span className="discount-badge">Lowest in 30 days</span>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 12 }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)' }}>
                      {formatPrice(summary.current)}
                    </div>
                    {!isAtLowest && priceDiff > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatPrice(priceDiff)} above lowest
                      </div>
                    )}
                  </div>
                </div>

                {/* Deal Score */}
                <div style={{ marginBottom: 12 }}>
                  <DealScoreBadge dealScore={dealScore} />
                </div>

                {/* Chart */}
                <MiniChart summary={summary} />

                {/* Stats row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 12, flexWrap: 'wrap', gap: 4 }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Low: </span>
                    <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{formatPrice(summary.lowest)}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>High: </span>
                    <span style={{ fontWeight: 600 }}>{formatPrice(summary.highest)}</span>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Avg: </span>
                    <span style={{ fontWeight: 600 }}>{formatPrice(summary.average)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }}>Set Alert</button>
                  <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }}>View on Site</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
