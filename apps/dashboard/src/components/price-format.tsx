export function formatPrice(paise: number): string {
  const rupees = Math.round(paise / 100);
  return '\u20B9' + rupees.toLocaleString('en-IN');
}

interface PriceDisplayProps {
  price: number;
  originalPrice?: number;
}

export function PriceDisplay({ price, originalPrice }: PriceDisplayProps) {
  return (
    <span className="activity-price">
      {formatPrice(price)}
      {originalPrice && originalPrice > price && (
        <span className="price-original">{formatPrice(originalPrice)}</span>
      )}
    </span>
  );
}

interface DiscountBadgeProps {
  price: number;
  originalPrice: number;
}

export function DiscountBadge({ price, originalPrice }: DiscountBadgeProps) {
  if (originalPrice <= price) return null;
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return <span className="discount-badge">{pct}% off</span>;
}
