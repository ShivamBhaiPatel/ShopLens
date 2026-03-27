import type { ActivityEvent, AnalyticsData } from './api';
import type { CartItem, PriceAlert, Platform, PriceHistoryPoint, PriceHistorySummary, DealScore, WishlistItem, Coupon } from '@shoplens/shared';

export function formatPrice(paise: number): string {
  const rupees = Math.round(paise / 100);
  return '₹' + rupees.toLocaleString('en-IN');
}

const now = new Date();
function daysAgo(d: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() - d);
  return date.toISOString();
}
function hoursAgo(h: number): string {
  const date = new Date(now);
  date.setHours(date.getHours() - h);
  return date.toISOString();
}

export const mockActivity: ActivityEvent[] = [
  { id: '1', type: 'product_view', platform: 'amazon', productName: 'Samsung Galaxy S24 Ultra 256GB', price: 12999900, url: '#', timestamp: hoursAgo(1) },
  { id: '2', type: 'cart_add', platform: 'flipkart', productName: 'boAt Airdopes 141 TWS Earbuds', price: 109900, originalPrice: 249900, url: '#', timestamp: hoursAgo(2) },
  { id: '3', type: 'price_change', platform: 'amazon', productName: 'Sony WH-1000XM5 Headphones', price: 2499000, originalPrice: 2999000, url: '#', timestamp: hoursAgo(3) },
  { id: '4', type: 'product_view', platform: 'myntra', productName: 'Levis 511 Slim Fit Jeans', price: 219900, url: '#', timestamp: hoursAgo(5) },
  { id: '5', type: 'purchase', platform: 'amazon', productName: 'Kindle Paperwhite 11th Gen', price: 1399900, url: '#', timestamp: hoursAgo(8) },
  { id: '6', type: 'cart_add', platform: 'croma', productName: 'LG 55" OLED C3 TV', price: 12990000, originalPrice: 17990000, url: '#', timestamp: hoursAgo(10) },
  { id: '7', type: 'product_view', platform: 'flipkart', productName: 'Apple MacBook Air M3 15"', price: 13499000, url: '#', timestamp: daysAgo(1) },
  { id: '8', type: 'price_change', platform: 'amazon', productName: 'Dyson V12 Detect Slim', price: 4499000, originalPrice: 5299000, url: '#', timestamp: daysAgo(1) },
  { id: '9', type: 'cart_remove', platform: 'myntra', productName: 'Nike Air Max 270 React', price: 1299700, url: '#', timestamp: daysAgo(1) },
  { id: '10', type: 'product_view', platform: 'croma', productName: 'Apple AirPods Pro 2nd Gen', price: 2490000, url: '#', timestamp: daysAgo(1) },
  { id: '11', type: 'cart_add', platform: 'amazon', productName: 'Prestige Iris 750W Mixer Grinder', price: 349900, originalPrice: 499900, url: '#', timestamp: daysAgo(2) },
  { id: '12', type: 'product_view', platform: 'flipkart', productName: 'OnePlus 12R 256GB', price: 3999900, url: '#', timestamp: daysAgo(2) },
  { id: '13', type: 'purchase', platform: 'myntra', productName: 'Allen Solly Formal Shirt Pack of 3', price: 289900, url: '#', timestamp: daysAgo(3) },
  { id: '14', type: 'price_change', platform: 'flipkart', productName: 'Realme GT 6T 5G', price: 2099900, originalPrice: 2599900, url: '#', timestamp: daysAgo(3) },
  { id: '15', type: 'product_view', platform: 'amazon', productName: 'Logitech MX Master 3S Mouse', price: 899900, url: '#', timestamp: daysAgo(4) },
  { id: '16', type: 'cart_add', platform: 'flipkart', productName: 'JBL Charge 5 Bluetooth Speaker', price: 1299900, originalPrice: 1799900, url: '#', timestamp: daysAgo(5) },
  { id: '17', type: 'product_view', platform: 'croma', productName: 'Samsung 653L Side-by-Side Fridge', price: 8999000, url: '#', timestamp: daysAgo(5) },
  { id: '18', type: 'price_change', platform: 'amazon', productName: 'Fire TV Stick 4K Max', price: 449900, originalPrice: 649900, url: '#', timestamp: daysAgo(6) },
];

export const mockCartItems: CartItem[] = [
  { platform: 'amazon' as Platform, productUrl: 'https://www.amazon.in/dp/B0CGXYZ123', product: { name: 'Sony WH-1000XM5 Headphones', price: 2499000, originalPrice: 2999000, category: 'Electronics', image: '' }, addedAt: daysAgo(1), quantity: 1 },
  { platform: 'amazon' as Platform, productUrl: 'https://www.amazon.in/dp/B0CGABC456', product: { name: 'Prestige Iris 750W Mixer Grinder', price: 349900, originalPrice: 499900, category: 'Home & Kitchen', image: '' }, addedAt: daysAgo(2), quantity: 1 },
  { platform: 'amazon' as Platform, productUrl: 'https://www.amazon.in/dp/B0CGDEF789', product: { name: 'Kindle Paperwhite 11th Gen', price: 1399900, category: 'Electronics', image: '' }, addedAt: daysAgo(3), quantity: 1 },
  { platform: 'flipkart' as Platform, productUrl: 'https://www.flipkart.com/p/itm123', product: { name: 'boAt Airdopes 141 TWS Earbuds', price: 109900, originalPrice: 249900, category: 'Electronics', image: '' }, addedAt: hoursAgo(2), quantity: 1 },
  { platform: 'flipkart' as Platform, productUrl: 'https://www.flipkart.com/p/itm456', product: { name: 'JBL Charge 5 Bluetooth Speaker', price: 1299900, originalPrice: 1799900, category: 'Electronics', image: '' }, addedAt: daysAgo(5), quantity: 1 },
  { platform: 'flipkart' as Platform, productUrl: 'https://www.flipkart.com/p/itm789', product: { name: 'OnePlus 12R 256GB', price: 3999900, category: 'Electronics', image: '' }, addedAt: daysAgo(2), quantity: 1 },
  { platform: 'myntra' as Platform, productUrl: 'https://www.myntra.com/buy/123', product: { name: 'Levis 511 Slim Fit Jeans', price: 219900, category: 'Fashion', image: '' }, addedAt: hoursAgo(5), quantity: 2 },
  { platform: 'myntra' as Platform, productUrl: 'https://www.myntra.com/buy/456', product: { name: 'Nike Air Max 270 React', price: 1299700, category: 'Footwear', image: '' }, addedAt: daysAgo(1), quantity: 1 },
  { platform: 'myntra' as Platform, productUrl: 'https://www.myntra.com/buy/789', product: { name: 'Allen Solly Formal Shirt Pack of 3', price: 289900, category: 'Fashion', image: '' }, addedAt: daysAgo(3), quantity: 1 },
  { platform: 'croma' as Platform, productUrl: 'https://www.croma.com/p/123', product: { name: 'LG 55" OLED C3 TV', price: 12990000, originalPrice: 17990000, category: 'Electronics', image: '' }, addedAt: hoursAgo(10), quantity: 1 },
];

export const mockAlerts: PriceAlert[] = [
  { id: 'a1', platform: 'amazon' as Platform, productUrl: 'https://www.amazon.in/dp/B0CG1', productName: 'Sony WH-1000XM5 Headphones', currentPrice: 2499000, targetPrice: 2200000, createdAt: daysAgo(7), triggered: false },
  { id: 'a2', platform: 'flipkart' as Platform, productUrl: 'https://www.flipkart.com/p/itm2', productName: 'Apple MacBook Air M3 15"', currentPrice: 13499000, targetPrice: 12000000, createdAt: daysAgo(14), triggered: false },
  { id: 'a3', platform: 'croma' as Platform, productUrl: 'https://www.croma.com/p/3', productName: 'LG 55" OLED C3 TV', currentPrice: 12990000, targetPrice: 11000000, createdAt: daysAgo(10), triggered: false },
  { id: 'a4', platform: 'amazon' as Platform, productUrl: 'https://www.amazon.in/dp/B0CG4', productName: 'Fire TV Stick 4K Max', currentPrice: 449900, targetPrice: 500000, createdAt: daysAgo(21), triggered: true },
  { id: 'a5', platform: 'flipkart' as Platform, productUrl: 'https://www.flipkart.com/p/itm5', productName: 'Realme GT 6T 5G', currentPrice: 2099900, targetPrice: 2200000, createdAt: daysAgo(18), triggered: true },
];

export interface BudgetData {
  id: string;
  name: string;
  category: string;
  limit: number;
  spent: number;
}

export const mockBudgets: BudgetData[] = [
  { id: 'b1', name: 'Monthly Total', category: 'total', limit: 1500000, spent: 1180000 },
  { id: 'b2', name: 'Electronics', category: 'electronics', limit: 800000, spent: 720000 },
  { id: 'b3', name: 'Fashion', category: 'fashion', limit: 400000, spent: 210000 },
  { id: 'b4', name: 'Home & Kitchen', category: 'home', limit: 300000, spent: 250000 },
];

// --- Price History mock data ---
function generatePriceHistory(basePrice: number, volatility: number, days: number): PriceHistoryPoint[] {
  const points: PriceHistoryPoint[] = [];
  let price = basePrice;
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    // Random walk with mean reversion
    const change = (Math.random() - 0.5) * volatility * 2;
    const reversion = (basePrice - price) * 0.05;
    price = Math.round(price + change + reversion);
    if (price < basePrice * 0.7) price = Math.round(basePrice * 0.7);
    if (price > basePrice * 1.3) price = Math.round(basePrice * 1.3);
    points.push({ price, capturedAt: date.toISOString() });
  }
  return points;
}

function summarizeHistory(history: PriceHistoryPoint[]): PriceHistorySummary {
  const prices = history.map((h) => h.price);
  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  const average = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
  const current = prices[prices.length - 1];
  const lowestIdx = prices.indexOf(lowest);
  const highestIdx = prices.indexOf(highest);
  return { history, lowest, highest, average, current, lowestDate: history[lowestIdx].capturedAt, highestDate: history[highestIdx].capturedAt };
}

function computeMockDealScore(summary: PriceHistorySummary): DealScore {
  const { current, average, lowest, highest } = summary;
  const percentBelowAverage = average > 0 ? Math.round(((average - current) / average) * 100) : 0;
  const percentAboveLowest = lowest > 0 ? Math.round(((current - lowest) / lowest) * 100) : 0;

  let score: number;
  if (percentBelowAverage > 10) score = 85;
  else if (percentBelowAverage > 0) score = 65;
  else if (percentBelowAverage > -10) score = 45;
  else score = 25;

  let label: DealScore['label'];
  if (score >= 80) label = 'great';
  else if (score >= 60) label = 'good';
  else if (score >= 40) label = 'average';
  else label = 'overpriced';

  const reasons: string[] = [];
  if (percentBelowAverage > 0) {
    reasons.push(`${percentBelowAverage}% below 90-day average -- genuine discount`);
  } else if (percentBelowAverage < 0) {
    reasons.push(`${Math.abs(percentBelowAverage)}% above 90-day average`);
  }
  if (current === lowest) {
    reasons.push('At all-time lowest price');
  } else {
    const diff = current - lowest;
    const rupees = Math.round(diff / 100);
    reasons.push(`Only \u20B9${rupees.toLocaleString('en-IN')} above all-time low`);
  }
  reasons.push('Price has been stable -- reliable pricing');

  return {
    score,
    label,
    reasons: reasons.slice(0, 3),
    currentPrice: current,
    averagePrice: average,
    lowestPrice: lowest,
    highestPrice: highest,
    percentBelowAverage,
    percentAboveLowest,
  };
}

export const mockPriceHistories: { platform: Platform; productId: string; productName: string; summary: PriceHistorySummary; dealScore: DealScore }[] = [
  (() => {
    const summary = summarizeHistory(generatePriceHistory(2499000, 100000, 30));
    return { platform: 'amazon' as Platform, productId: 'B0CGXYZ123', productName: 'Sony WH-1000XM5 Headphones', summary, dealScore: computeMockDealScore(summary) };
  })(),
  (() => {
    const summary = summarizeHistory(generatePriceHistory(13499000, 500000, 30));
    return { platform: 'flipkart' as Platform, productId: 'ITMABC456', productName: 'Apple MacBook Air M3 15"', summary, dealScore: computeMockDealScore(summary) };
  })(),
  (() => {
    const summary = summarizeHistory(generatePriceHistory(12999900, 300000, 30));
    return { platform: 'amazon' as Platform, productId: 'B0CGDEF789', productName: 'Samsung Galaxy S24 Ultra 256GB', summary, dealScore: computeMockDealScore(summary) };
  })(),
  (() => {
    const summary = summarizeHistory(generatePriceHistory(12990000, 800000, 30));
    return { platform: 'croma' as Platform, productId: 'CRM001', productName: 'LG 55" OLED C3 TV', summary, dealScore: computeMockDealScore(summary) };
  })(),
  (() => {
    const summary = summarizeHistory(generatePriceHistory(3999900, 200000, 30));
    return { platform: 'flipkart' as Platform, productId: 'ITMGHI012', productName: 'OnePlus 12R 256GB', summary, dealScore: computeMockDealScore(summary) };
  })(),
  (() => {
    const summary = summarizeHistory(generatePriceHistory(219900, 15000, 30));
    return { platform: 'myntra' as Platform, productId: 'MYN511', productName: 'Levis 511 Slim Fit Jeans', summary, dealScore: computeMockDealScore(summary) };
  })(),
];

// --- Wishlist mock data ---
export const mockWishlistItems: WishlistItem[] = [
  { id: 'w1', platform: 'amazon' as Platform, platformProductId: 'B0CGXYZ123', productName: 'Sony WH-1000XM5 Headphones', productUrl: 'https://www.amazon.in/dp/B0CGXYZ123', image: '', priceWhenAdded: 2699000, currentPrice: 2499000, category: 'Electronics', tags: ['birthday', 'electronics'], createdAt: daysAgo(5) },
  { id: 'w2', platform: 'flipkart' as Platform, platformProductId: 'ITMABC456', productName: 'Apple MacBook Air M3 15"', productUrl: 'https://www.flipkart.com/p/itm456', image: '', priceWhenAdded: 13499000, currentPrice: 13499000, category: 'Electronics', tags: ['work', 'electronics'], createdAt: daysAgo(3) },
  { id: 'w3', platform: 'amazon' as Platform, platformProductId: 'B0CGABC456', productName: 'Dyson V12 Detect Slim', productUrl: 'https://www.amazon.in/dp/B0CGABC456', image: '', priceWhenAdded: 4499000, currentPrice: 4799000, category: 'Home & Kitchen', tags: ['home'], createdAt: daysAgo(10) },
  { id: 'w4', platform: 'myntra' as Platform, platformProductId: 'MYN789', productName: 'Levis 511 Slim Fit Jeans', productUrl: 'https://www.myntra.com/buy/789', image: '', priceWhenAdded: 239900, currentPrice: 219900, category: 'Fashion', tags: ['diwali', 'fashion'], createdAt: daysAgo(7) },
  { id: 'w5', platform: 'croma' as Platform, platformProductId: 'CRM002', productName: 'Apple AirPods Pro 2nd Gen', productUrl: 'https://www.croma.com/p/002', image: '', priceWhenAdded: 2490000, currentPrice: 2290000, category: 'Electronics', tags: ['birthday', 'electronics'], createdAt: daysAgo(14) },
  { id: 'w6', platform: 'flipkart' as Platform, platformProductId: 'ITMDEF789', productName: 'Samsung 653L Side-by-Side Fridge', productUrl: 'https://www.flipkart.com/p/itm789', image: '', priceWhenAdded: 8999000, currentPrice: 9200000, category: 'Appliances', tags: ['home', 'big-purchase'], createdAt: daysAgo(2) },
  { id: 'w7', platform: 'amazon' as Platform, platformProductId: 'B0CGMNO345', productName: 'Logitech MX Master 3S Mouse', productUrl: 'https://www.amazon.in/dp/B0CGMNO345', image: '', priceWhenAdded: 899900, currentPrice: 849900, category: 'Electronics', tags: ['work', 'electronics'], createdAt: daysAgo(1) },
  { id: 'w8', platform: 'ajio' as Platform, platformProductId: 'AJI001', productName: 'Nike Air Max 270 React', productUrl: 'https://www.ajio.com/p/001', image: '', priceWhenAdded: 1399700, currentPrice: 1299700, category: 'Footwear', tags: ['diwali', 'fashion'], createdAt: daysAgo(8) },
  { id: 'w9', platform: 'meesho' as Platform, platformProductId: 'MSH001', productName: 'Cotton Kurti Set Pack of 3', productUrl: 'https://www.meesho.com/p/001', image: '', priceWhenAdded: 89900, currentPrice: 74900, category: 'Fashion', tags: ['diwali', 'fashion', 'gift'], createdAt: daysAgo(4) },
  { id: 'w10', platform: 'amazon' as Platform, platformProductId: 'B0CGPQR678', productName: 'Fire TV Stick 4K Max', productUrl: 'https://www.amazon.in/dp/B0CGPQR678', image: '', priceWhenAdded: 649900, currentPrice: 449900, category: 'Electronics', tags: ['electronics', 'home'], createdAt: daysAgo(12) },
];

// --- Coupon mock data ---
export const mockCoupons: Coupon[] = [
  { id: 'c1', platform: 'amazon' as Platform, code: 'SAVE500', description: 'Flat ₹500 off on orders above ₹2,000', discount: '₹500 off', minOrder: 200000, maxDiscount: 50000, category: 'Electronics', validUntil: daysAgo(-10), verified: true, usageCount: 2341 },
  { id: 'c2', platform: 'amazon' as Platform, code: 'PRIME10', description: '10% off for Prime members', discount: '10% off', maxDiscount: 150000, category: 'All', validUntil: daysAgo(-30), verified: true, usageCount: 5672 },
  { id: 'c3', platform: 'flipkart' as Platform, code: 'FLIPFIRST', description: '₹200 off on first Flipkart order', discount: '₹200 off', minOrder: 100000, category: 'All', validUntil: daysAgo(-15), verified: true, usageCount: 8901 },
  { id: 'c4', platform: 'flipkart' as Platform, code: 'SUPER15', description: '15% off on SuperCoins exchange', discount: '15% off', maxDiscount: 200000, category: 'Electronics', validUntil: daysAgo(-7), verified: false, usageCount: 1234 },
  { id: 'c5', platform: 'myntra' as Platform, code: 'MYNTRA300', description: 'Flat ₹300 off on fashion orders', discount: '₹300 off', minOrder: 150000, category: 'Fashion', validUntil: daysAgo(-20), verified: true, usageCount: 4567 },
  { id: 'c6', platform: 'myntra' as Platform, code: 'STYLE20', description: '20% off on premium brands', discount: '20% off', maxDiscount: 100000, category: 'Fashion', validUntil: daysAgo(-5), verified: true, usageCount: 3421 },
  { id: 'c7', platform: 'croma' as Platform, code: 'CROMA1000', description: '₹1,000 off on electronics above ₹10,000', discount: '₹1,000 off', minOrder: 1000000, category: 'Electronics', validUntil: daysAgo(-14), verified: true, usageCount: 987 },
  { id: 'c8', platform: 'ajio' as Platform, code: 'AJIONEW', description: '₹500 off for new users', discount: '₹500 off', minOrder: 200000, category: 'All', validUntil: daysAgo(-25), verified: true, usageCount: 6543 },
  { id: 'c9', platform: 'amazon' as Platform, code: 'HDFC10', description: '10% instant discount with HDFC cards', discount: '10% off', maxDiscount: 250000, category: 'All', validUntil: daysAgo(-12), verified: true, usageCount: 12345 },
  { id: 'c10', platform: 'flipkart' as Platform, code: 'AXIS5', description: '5% off with Axis Bank cards', discount: '5% off', maxDiscount: 100000, category: 'All', validUntil: daysAgo(-8), verified: false, usageCount: 2100 },
  { id: 'c11', platform: 'meesho' as Platform, code: 'MEESHO99', description: 'Flat ₹99 off on first order', discount: '₹99 off', minOrder: 50000, category: 'All', validUntil: daysAgo(-30), verified: true, usageCount: 15678 },
  { id: 'c12', platform: 'nykaa' as Platform, code: 'GLOW15', description: '15% off on beauty products', discount: '15% off', maxDiscount: 75000, category: 'Beauty', validUntil: daysAgo(-18), verified: true, usageCount: 4321 },
  { id: 'c13', platform: 'tatacliq' as Platform, code: 'TATA200', description: 'Flat Rs.200 off on fashion orders above Rs.999', discount: 'Rs.200 off', minOrder: 99900, category: 'Fashion', validUntil: daysAgo(-22), verified: true, usageCount: 1876 },
  { id: 'c14', platform: 'amazon' as Platform, code: 'FLAT500', description: 'Flat Rs.500 off on orders above Rs.2,000', discount: 'Rs.500 off', minOrder: 200000, maxDiscount: 50000, category: 'All', validUntil: daysAgo(-9), verified: false, usageCount: 876 },
  { id: 'c15', platform: 'flipkart' as Platform, code: 'PAYTM20', description: '20% cashback via Paytm wallet', discount: '20% cashback', maxDiscount: 300000, category: 'Electronics', validUntil: daysAgo(-16), verified: true, usageCount: 7654 },
];

export const mockAnalytics: AnalyticsData = {
  monthlySpending: [
    { month: 'Oct 2025', amount: 4520000 },
    { month: 'Nov 2025', amount: 7890000 },
    { month: 'Dec 2025', amount: 12340000 },
    { month: 'Jan 2026', amount: 5670000 },
    { month: 'Feb 2026', amount: 8900000 },
    { month: 'Mar 2026', amount: 6540000 },
  ],
  platformBreakdown: [
    { platform: 'Amazon', amount: 23400000 },
    { platform: 'Flipkart', amount: 15600000 },
    { platform: 'Myntra', amount: 5800000 },
    { platform: 'Croma', amount: 12900000 },
  ],
  categoryBreakdown: [
    { category: 'Electronics', amount: 32000000 },
    { category: 'Fashion', amount: 8700000 },
    { category: 'Home & Kitchen', amount: 6500000 },
    { category: 'Beauty', amount: 2100000 },
    { category: 'Books', amount: 1400000 },
  ],
  totalSpent: 45860000,
  averagePerMonth: 7643333,
  mostExpensive: { name: 'Apple MacBook Air M3 15"', price: 13499000 },
  mostActivePlatform: 'Amazon',
};
