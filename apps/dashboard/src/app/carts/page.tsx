'use client';

import { mockCartItems, formatPrice } from '@/lib/mock-data';
import { PlatformBadge } from '@/components/platform-badge';
import { PriceDisplay, DiscountBadge } from '@/components/price-format';
import { EmptyState } from '@/components/empty-state';
import type { CartItem, Platform } from '@shoplens/shared';

export default function CartsPage() {
  const items = mockCartItems;

  if (items.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Your Carts</h1>
          <p className="page-subtitle">Cross-platform cart view</p>
        </div>
        <EmptyState
          icon={<CartEmptyIcon />}
          title="No items in your carts yet"
          description="Browse your favorite stores with ShopLens active and your cart items will appear here."
        />
      </div>
    );
  }

  // Group by platform
  const grouped = new Map<Platform, CartItem[]>();
  for (const item of items) {
    const arr = grouped.get(item.platform) ?? [];
    arr.push(item);
    grouped.set(item.platform, arr);
  }

  const grandTotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalOriginal = items.reduce((sum, item) => sum + (item.product.originalPrice ?? item.product.price) * item.quantity, 0);
  const totalSaved = totalOriginal - grandTotal;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Your Carts</h1>
        <p className="page-subtitle">{items.length} items across {grouped.size} platforms</p>
      </div>

      {Array.from(grouped.entries()).map(([platform, platformItems]) => {
        const subtotal = platformItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
        return (
          <div key={platform} className="platform-group">
            <div className="platform-group-header">
              <div className="platform-group-title">
                <PlatformBadge platform={platform} />
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {platformItems.length} item{platformItems.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="platform-group-meta">
                Subtotal: <strong style={{ color: 'var(--text-primary)' }}>{formatPrice(subtotal)}</strong>
              </div>
            </div>
            {platformItems.map((item, idx) => (
              <div key={`${item.productUrl}-${idx}`} className="cart-item">
                <div className="cart-item-image">
                  <ProductIcon />
                </div>
                <div className="cart-item-info">
                  <div className="cart-item-name">{item.product.name}</div>
                  <div className="cart-item-category">
                    {item.product.category}
                    {item.quantity > 1 && <span style={{ marginLeft: 8 }}>Qty: {item.quantity}</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <PriceDisplay price={item.product.price} originalPrice={item.product.originalPrice} />
                  {item.product.originalPrice && (
                    <DiscountBadge price={item.product.price} originalPrice={item.product.originalPrice} />
                  )}
                </div>
                <div className="cart-item-actions">
                  <a
                    href={item.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-outline"
                  >
                    View
                  </a>
                  <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      })}

      <div className="cart-total">
        <div>
          <div className="cart-total-label">Total across all platforms</div>
          {totalSaved > 0 && (
            <div style={{ fontSize: 13, color: 'var(--accent)', marginTop: 2 }}>
              You save {formatPrice(totalSaved)} compared to original prices
            </div>
          )}
        </div>
        <div className="cart-total-amount">{formatPrice(grandTotal)}</div>
      </div>
    </div>
  );
}

function CartEmptyIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 2h5l2.5 14h17l3-11H8" /><circle cx="11" cy="26" r="2" /><circle cx="23" cy="26" r="2" />
    </svg>
  );
}

function ProductIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.4">
      <rect x="4" y="4" width="20" height="20" rx="3" /><path d="M4 10h20" /><path d="M10 4v6" />
    </svg>
  );
}
