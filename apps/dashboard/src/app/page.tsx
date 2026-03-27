'use client';

import { mockActivity, formatPrice } from '@/lib/mock-data';
import { StatCard } from '@/components/stat-card';
import { PlatformBadge } from '@/components/platform-badge';
import { PriceDisplay } from '@/components/price-format';
import Link from 'next/link';

const EVENT_LABELS: Record<string, string> = {
  product_view: 'Viewed',
  cart_add: 'Added to cart',
  cart_remove: 'Removed',
  price_change: 'Price drop',
  purchase: 'Purchased',
};

function getRelativeDate(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getTimeString(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));

  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function DashboardPage() {
  // Group activity by date
  const grouped = new Map<string, typeof mockActivity>();
  for (const event of mockActivity) {
    const key = getRelativeDate(event.timestamp);
    const arr = grouped.get(key) ?? [];
    arr.push(event);
    grouped.set(key, arr);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Your shopping activity at a glance</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard
          icon={<PackageIcon />}
          label="Items tracked"
          value="142"
          color="blue"
        />
        <StatCard
          icon={<GlobeIcon />}
          label="Platforms active"
          value="4"
          color="green"
        />
        <StatCard
          icon={<BellIcon />}
          label="Alerts set"
          value="5"
          color="warning"
        />
        <StatCard
          icon={<SaveIcon />}
          label="Money saved"
          value={formatPrice(4850000)}
          color="green"
          trend={{ value: '12%', positive: true }}
        />
      </div>

      {/* Quick actions */}
      <div className="quick-actions">
        <Link href="/alerts" className="btn btn-primary">
          <BellSmallIcon /> Set Alert
        </Link>
        <Link href="/carts" className="btn btn-secondary">
          <CartSmallIcon /> View Carts
        </Link>
        <Link href="/settings" className="btn btn-outline">
          <DownloadIcon /> Export Data
        </Link>
      </div>

      {/* Activity feed */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Activity</div>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{mockActivity.length} events</span>
        </div>
        <div className="activity-list">
          {Array.from(grouped.entries()).map(([date, events]) => (
            <div key={date} className="activity-date-group">
              <div className="activity-date-label">{date}</div>
              {events.map((event) => (
                <div key={event.id} className="activity-item">
                  <PlatformBadge platform={event.platform} />
                  <span className={`activity-event-badge event-${event.type}`}>
                    {EVENT_LABELS[event.type]}
                  </span>
                  <div className="activity-info">
                    <div className="activity-product-name">{event.productName}</div>
                    <div className="activity-time">{getTimeString(event.timestamp)}</div>
                  </div>
                  <PriceDisplay price={event.price} originalPrice={event.originalPrice} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PackageIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6l8-4 8 4-8 4-8-4z" /><path d="M2 6v8l8 4V10" /><path d="M18 6v8l-8 4V10" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="10" cy="10" r="8" /><path d="M2 10h16" /><path d="M10 2a12 12 0 010 16" /><path d="M10 2a12 12 0 000 16" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 7A5 5 0 005 7c0 5-2 7-2 7h14s-2-2-2-7" /><path d="M8.5 17a1.5 1.5 0 003 0" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2v12" /><path d="M6 10l4 4 4-4" /><path d="M3 16h14" />
    </svg>
  );
}

function BellSmallIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5.5A4 4 0 004 5.5c0 4-1.5 5.5-1.5 5.5h11S12 9.5 12 5.5" /><path d="M7 13a1.2 1.2 0 002 0" />
    </svg>
  );
}

function CartSmallIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 1h2.5l1.2 7h8.8l1.5-5.5H4" /><circle cx="6" cy="13" r="1" /><circle cx="12" cy="13" r="1" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2v8" /><path d="M5 7l3 3 3-3" /><path d="M2 13h12" />
    </svg>
  );
}
