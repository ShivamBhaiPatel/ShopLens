'use client';

import { useState, useMemo, useCallback } from 'react';
import { mockWishlistItems, formatPrice } from '@/lib/mock-data';
import type { WishlistItem } from '@shoplens/shared';

type SortOption = 'date' | 'price-drop' | 'platform';

const TAG_COLORS: Record<string, string> = {
  birthday: '#f472b6',
  diwali: '#f59e0b',
  electronics: '#60a5fa',
  fashion: '#c084fc',
  work: '#34d399',
  home: '#fb923c',
  'big-purchase': '#ef4444',
  gift: '#a78bfa',
};

function getTagColor(tag: string): string {
  return TAG_COLORS[tag] ?? '#94a3b8';
}

function PlatformBadge({ platform }: { platform: string }) {
  return <span className={`platform-badge platform-${platform}`}>{platform}</span>;
}

function PriceChange({ priceWhenAdded, currentPrice }: { priceWhenAdded: number; currentPrice?: number }) {
  if (!currentPrice) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>&mdash; No update</span>;
  const diff = currentPrice - priceWhenAdded;
  if (diff === 0) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>&mdash; Same price</span>;
  const isDown = diff < 0;
  return (
    <span style={{ color: isDown ? 'var(--accent)' : 'var(--danger)', fontSize: 13, fontWeight: 600 }}>
      {isDown ? '\u2193' : '\u2191'} {formatPrice(Math.abs(diff))}
    </span>
  );
}

function TagPill({ tag, onClick, active }: { tag: string; onClick?: () => void; active?: boolean }) {
  const color = getTagColor(tag);
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 12,
        fontSize: 11,
        fontWeight: 600,
        background: active ? color : `${color}22`,
        color: active ? '#fff' : color,
        border: 'none',
        cursor: onClick ? 'pointer' : 'default',
        fontFamily: 'inherit',
        transition: 'all 0.15s ease',
      }}
    >
      {tag}
    </button>
  );
}

function InlineTagEditor({ tags, onSave }: { tags: string[]; onSave: (tags: string[]) => void }) {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('');

  function handleAdd() {
    const trimmed = input.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      onSave([...tags, trimmed]);
    }
    setInput('');
  }

  function handleRemoveTag(tag: string) {
    onSave(tags.filter((t) => t !== tag));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    } else if (e.key === 'Escape') {
      setEditing(false);
      setInput('');
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        style={{
          fontSize: 11,
          color: 'var(--text-muted)',
          background: 'none',
          border: '1px dashed var(--border)',
          borderRadius: 12,
          padding: '2px 10px',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        + tag
      </button>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
      {tags.map((tag) => (
        <span
          key={tag}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 8px',
            borderRadius: 12,
            fontSize: 11,
            fontWeight: 600,
            background: `${getTagColor(tag)}22`,
            color: getTagColor(tag),
          }}
        >
          {tag}
          <button
            type="button"
            onClick={() => handleRemoveTag(tag)}
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              padding: 0,
              fontSize: 13,
              lineHeight: 1,
              fontFamily: 'inherit',
            }}
            aria-label={`Remove tag ${tag}`}
          >
            &times;
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          if (input.trim()) handleAdd();
          setEditing(false);
        }}
        placeholder="Add tag..."
        autoFocus
        style={{
          width: 80,
          padding: '2px 6px',
          fontSize: 11,
          background: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          color: 'var(--text-primary)',
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />
    </div>
  );
}

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>(mockWishlistItems);
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [filterTag, setFilterTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    items.forEach((item) => item.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [items]);

  const platforms = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.platform)));
  }, [items]);

  const sorted = useMemo(() => {
    let filtered = items;
    if (filterTag) {
      filtered = filtered.filter((i) => i.tags.includes(filterTag));
    }

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'price-drop': {
          const diffA = (a.currentPrice ?? a.priceWhenAdded) - a.priceWhenAdded;
          const diffB = (b.currentPrice ?? b.priceWhenAdded) - b.priceWhenAdded;
          return diffA - diffB;
        }
        case 'platform':
          return a.platform.localeCompare(b.platform);
        default:
          return 0;
      }
    });
  }, [items, sortBy, filterTag]);

  const handleRemove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const handleUpdateTags = useCallback((id: string, tags: string[]) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, tags } : item)),
    );
  }, []);

  if (items.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Wishlist</h1>
          <p className="page-subtitle">Products you have saved for later</p>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">{'\u2665'}</div>
          <div className="empty-state-title">Your wishlist is empty</div>
          <div className="empty-state-description">
            Save products you are eyeing. Click the heart on any product page!
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Wishlist</h1>
        <p className="page-subtitle">
          {items.length} saved products across {platforms.length} platforms
        </p>
      </div>

      {/* Tag filter bar */}
      {allTags.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 4 }}>Filter by tag:</span>
          <TagPill
            tag="All"
            onClick={() => setFilterTag(null)}
            active={filterTag === null}
          />
          {allTags.map((tag) => (
            <TagPill
              key={tag}
              tag={tag}
              onClick={() => setFilterTag(filterTag === tag ? null : tag)}
              active={filterTag === tag}
            />
          ))}
        </div>
      )}

      {/* Sort controls */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="period-selector">
          <button type="button" className={`period-btn${sortBy === 'date' ? ' active' : ''}`} onClick={() => setSortBy('date')}>Date Added</button>
          <button type="button" className={`period-btn${sortBy === 'price-drop' ? ' active' : ''}`} onClick={() => setSortBy('price-drop')}>Biggest Drop</button>
          <button type="button" className={`period-btn${sortBy === 'platform' ? ' active' : ''}`} onClick={() => setSortBy('platform')}>Platform</button>
        </div>
      </div>

      {/* Grid - 3 cols desktop, 2 tablet, 1 mobile */}
      <div className="wishlist-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {sorted.map((item) => {
          const currentDisplay = item.currentPrice ?? item.priceWhenAdded;
          const categoryIcon =
            item.category === 'Electronics' ? '\uD83D\uDCF1' :
            item.category === 'Fashion' ? '\uD83D\uDC55' :
            item.category === 'Footwear' ? '\uD83D\uDC5F' :
            item.category === 'Home & Kitchen' ? '\uD83C\uDFE0' :
            item.category === 'Appliances' ? '\u2744\uFE0F' : '\uD83D\uDED2';

          return (
            <div key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Image placeholder */}
              <div style={{
                height: 48,
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: 24,
                marginBottom: 12,
              }}>
                {categoryIcon}
              </div>

              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, lineHeight: 1.3 }}>
                  {item.productName}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <PlatformBadge platform={item.platform} />
                  {item.category && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.category}</span>
                  )}
                </div>

                {/* Prices */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent)' }}>
                      {formatPrice(currentDisplay)}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Added at {formatPrice(item.priceWhenAdded)}
                    </div>
                  </div>
                  <PriceChange priceWhenAdded={item.priceWhenAdded} currentPrice={item.currentPrice} />
                </div>

                {/* Tags */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                  {item.tags.map((tag) => (
                    <TagPill key={tag} tag={tag} />
                  ))}
                  <InlineTagEditor
                    tags={item.tags}
                    onSave={(tags) => handleUpdateTags(item.id, tags)}
                  />
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <a
                  href={item.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, justifyContent: 'center', textDecoration: 'none' }}
                >
                  View on Site
                </a>
                <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                  Set Alert
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleRemove(item.id)}
                  aria-label="Remove from wishlist"
                  style={{ color: 'var(--danger)' }}
                >
                  {'\u2715'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
