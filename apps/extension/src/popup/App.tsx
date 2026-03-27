import { useState } from 'react';
import type { Platform } from '@shoplens/shared';

interface PlatformCount {
  platform: Platform;
  label: string;
  count: number;
}

const MOCK_PLATFORMS: PlatformCount[] = [
  { platform: 'amazon', label: 'Amazon', count: 3 },
  { platform: 'flipkart', label: 'Flipkart', count: 1 },
  { platform: 'myntra', label: 'Myntra', count: 0 },
  { platform: 'croma', label: 'Croma', count: 0 },
];

const styles = {
  container: {
    width: 350,
    maxHeight: 500,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: 16,
    color: '#1a1a1a',
  } as React.CSSProperties,
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    borderBottom: '1px solid #e5e5e5',
    paddingBottom: 12,
  } as React.CSSProperties,
  title: {
    fontSize: 18,
    fontWeight: 700,
    margin: 0,
  } as React.CSSProperties,
  subtitle: {
    fontSize: 13,
    color: '#666',
    margin: 0,
  } as React.CSSProperties,
  section: {
    marginBottom: 16,
  } as React.CSSProperties,
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
    marginBottom: 8,
  } as React.CSSProperties,
  platformRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '6px 0',
    fontSize: 13,
  } as React.CSSProperties,
  badge: {
    background: '#f0f0f0',
    borderRadius: 10,
    padding: '2px 8px',
    fontSize: 12,
    fontWeight: 500,
  } as React.CSSProperties,
  link: {
    display: 'block',
    textAlign: 'center' as const,
    padding: '10px 0',
    background: '#4f46e5',
    color: '#fff',
    borderRadius: 8,
    textDecoration: 'none',
    fontSize: 14,
    fontWeight: 600,
    marginBottom: 12,
    border: 'none',
    cursor: 'pointer',
    width: '100%',
  } as React.CSSProperties,
  footer: {
    textAlign: 'center' as const,
    borderTop: '1px solid #e5e5e5',
    paddingTop: 8,
    fontSize: 12,
    color: '#888',
  } as React.CSSProperties,
  footerLink: {
    color: '#4f46e5',
    textDecoration: 'none',
    cursor: 'pointer',
  } as React.CSSProperties,
};

export function App() {
  const [platforms] = useState<PlatformCount[]>(MOCK_PLATFORMS);
  const totalItems = platforms.reduce((sum, p) => sum + p.count, 0);

  function handleOpenDashboard() {
    chrome.tabs.create({ url: 'https://app.shoplens.in/dashboard' }).catch((err) => {
      console.error('[ShopLens] Failed to open dashboard:', err);
    });
  }

  function handleOpenSettings() {
    chrome.runtime.openOptionsPage().catch((err) => {
      console.error('[ShopLens] Failed to open settings:', err);
    });
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>ShopLens</h1>
          <p style={styles.subtitle}>Smart Shopping Tracker</p>
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.sectionTitle}>Your Carts ({totalItems} items)</div>
        {platforms.map((p) => (
          <div key={p.platform} style={styles.platformRow}>
            <span>{p.label}</span>
            <span style={styles.badge}>{p.count}</span>
          </div>
        ))}
      </div>

      <button type="button" style={styles.link} onClick={handleOpenDashboard}>
        Open Dashboard
      </button>

      <div style={styles.footer}>
        <a
          href="#"
          style={styles.footerLink}
          onClick={(e) => {
            e.preventDefault();
            handleOpenSettings();
          }}
        >
          Settings
        </a>
      </div>
    </div>
  );
}
