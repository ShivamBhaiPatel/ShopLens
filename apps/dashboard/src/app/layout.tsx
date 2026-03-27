'use client';

import { Inter } from 'next/font/google';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import './globals.css';
import { clearTokens } from '@/lib/auth';

const inter = Inter({ subsets: ['latin'] });

const navItems = [
  { href: '/', label: 'Dashboard', icon: DashboardIcon },
  { href: '/wishlist', label: 'Wishlist', icon: WishlistIcon },
  { href: '/analytics', label: 'Analytics', icon: AnalyticsIcon },
  { href: '/price-history', label: 'Price History', icon: PriceHistoryIcon },
  { href: '/carts', label: 'Carts', icon: CartsIcon },
  { href: '/alerts', label: 'Alerts', icon: AlertsIcon },
  { href: '/coupons', label: 'Coupons', icon: CouponsIcon },
  { href: '/budgets', label: 'Budgets', icon: BudgetsIcon },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/login' || pathname.startsWith('/auth');

  function handleLogout() {
    clearTokens();
    router.push('/login');
  }

  if (isLoginPage) {
    return (
      <html lang="en">
        <body className={inter.className}>{children}</body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="app-layout">
          {/* Sidebar - Desktop */}
          <aside className="sidebar">
            <div className="sidebar-logo">
              <div className="sidebar-logo-icon">S</div>
              <div className="sidebar-logo-text">Shop<span>Lens</span></div>
            </div>
            <nav className="sidebar-nav">
              {navItems.map((item) => {
                const isActive = item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="sidebar-footer">
              <div className="user-info">
                <div className="user-avatar">U</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="user-email">user@shoplens.in</div>
                </div>
                <button className="btn-ghost btn-sm" onClick={handleLogout} style={{ padding: '6px 8px' }}>
                  <LogoutIcon />
                </button>
              </div>
            </div>
          </aside>

          {/* Main content */}
          <main className="main-content">{children}</main>

          {/* Bottom nav - Mobile */}
          <nav className="bottom-nav">
            <div className="bottom-nav-items">
              {navItems.filter((item) => ['/', '/wishlist', '/coupons', '/alerts', '/carts'].includes(item.href)).map((item) => {
                const isActive = item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`bottom-nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </body>
    </html>
  );
}

/* SVG icon components */
function DashboardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="7" height="8" rx="1.5" />
      <rect x="11" y="2" width="7" height="5" rx="1.5" />
      <rect x="2" y="12" width="7" height="6" rx="1.5" />
      <rect x="11" y="9" width="7" height="9" rx="1.5" />
    </svg>
  );
}

function AnalyticsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17V10" /><path d="M7 17V6" /><path d="M11 17V3" /><path d="M15 17V8" /><path d="M19 17V12" />
    </svg>
  );
}

function CartsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 1h3l1.5 9h11l2-7H5" /><circle cx="7" cy="16" r="1.5" /><circle cx="15" cy="16" r="1.5" />
    </svg>
  );
}

function AlertsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 7A5 5 0 005 7c0 5-2 7-2 7h14s-2-2-2-7" /><path d="M8.5 17a1.5 1.5 0 003 0" />
    </svg>
  );
}

function BudgetsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="16" height="13" rx="2" /><path d="M2 8h16" /><path d="M6 12h2" /><path d="M12 12h2" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="3" /><path d="M10 1v2M10 17v2M3.5 3.5l1.4 1.4M15.1 15.1l1.4 1.4M1 10h2M17 10h2M3.5 16.5l1.4-1.4M15.1 4.9l1.4-1.4" />
    </svg>
  );
}

function WishlistIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 17s-7-4.5-7-9a4 4 0 018 0 4 4 0 018 0c0 4.5-7 9-7 9z" />
    </svg>
  );
}

function PriceHistoryIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 16l4-5 3 3 4-6 5 4" />
      <path d="M18 4v4h-4" />
    </svg>
  );
}

function CouponsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
      <path d="M8 4v12" strokeDasharray="2 2" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 16H3a1 1 0 01-1-1V3a1 1 0 011-1h4" /><path d="M12 13l4-4-4-4" /><path d="M16 9H7" />
    </svg>
  );
}
