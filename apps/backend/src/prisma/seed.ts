import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ShopLens database...');

  // Clean existing data
  await prisma.priceSignal.deleteMany();
  await prisma.userAlert.deleteMany();
  await prisma.userBudget.deleteMany();
  await prisma.userCart.deleteMany();
  await prisma.userEvent.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.magicToken.deleteMany();
  await prisma.user.deleteMany();

  // Create test users
  const user1 = await prisma.user.create({
    data: {
      id: 'seed-user-001',
      email: 'priya@example.com',
      name: 'Priya Sharma',
      googleId: null,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      id: 'seed-user-002',
      email: 'rahul@example.com',
      name: 'Rahul Verma',
      googleId: 'google-oauth-test-002',
    },
  });

  console.log(`Created users: ${user1.email}, ${user2.email}`);

  // Create 20 sample events across platforms
  const events = [
    {
      clientEventId: 'evt-seed-001',
      userId: user1.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B0CHX3TW6T',
      productName: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12GB, 256GB)',
      price: 129999,
      originalPrice: 144999,
      category: 'Electronics',
      image: 'https://m.media-amazon.com/images/I/71lmHs1YGQL.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-20T10:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-002',
      userId: user1.id,
      type: 'product_view',
      platform: 'flipkart',
      url: 'https://www.flipkart.com/apple-iphone-15/p/itm1234567',
      productName: 'Apple iPhone 15 (Blue, 128 GB)',
      price: 69999,
      originalPrice: 79900,
      category: 'Electronics',
      image: 'https://rukminim2.flixcart.com/image/416/416/iphone15.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-20T11:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-003',
      userId: user1.id,
      type: 'product_view',
      platform: 'myntra',
      url: 'https://www.myntra.com/tshirts/levis/levis-men-pure-cotton/28734561',
      productName: 'Levis Men Pure Cotton Solid Round Neck T-Shirt',
      price: 879,
      originalPrice: 1999,
      category: 'Fashion',
      image: 'https://assets.myntassets.com/h_720/levis-tshirt.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-21T09:15:00Z'),
    },
    {
      clientEventId: 'evt-seed-004',
      userId: user1.id,
      type: 'product_view',
      platform: 'croma',
      url: 'https://www.croma.com/sony-wh-1000xm5/p/271839',
      productName: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      price: 26990,
      originalPrice: 34990,
      category: 'Electronics',
      image: 'https://media-ik.croma.com/sony-wh1000xm5.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-21T14:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-005',
      userId: user1.id,
      type: 'product_view',
      platform: 'ajio',
      url: 'https://www.ajio.com/nike-air-max-270/p/469123456',
      productName: 'Nike Air Max 270 Running Shoes',
      price: 8995,
      originalPrice: 13995,
      category: 'Footwear',
      image: 'https://assets.ajio.com/nike-airmax270.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-22T08:45:00Z'),
    },
    {
      clientEventId: 'evt-seed-006',
      userId: user1.id,
      type: 'product_view',
      platform: 'meesho',
      url: 'https://meesho.com/cotton-kurti-set/p/3xk7by',
      productName: 'Aakarsha Attractive Cotton Printed Kurti Set',
      price: 399,
      originalPrice: 1499,
      category: 'Fashion',
      image: 'https://images.meesho.com/kurti-set.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-22T12:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-007',
      userId: user1.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B0BSHF7WHW',
      productName: 'boAt Airdopes 141 Bluetooth TWS Earbuds',
      price: 1299,
      originalPrice: 4490,
      category: 'Electronics',
      image: 'https://m.media-amazon.com/images/I/boat-airdopes.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-23T10:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-008',
      userId: user1.id,
      type: 'product_view',
      platform: 'flipkart',
      url: 'https://www.flipkart.com/realme-narzo-70/p/itm5678901',
      productName: 'realme narzo 70 Turbo 5G (Glass Green, 128 GB)',
      price: 14999,
      originalPrice: 17999,
      category: 'Electronics',
      image: 'https://rukminim2.flixcart.com/realme-narzo70.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-23T15:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-009',
      userId: user1.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B09V3KXJPB',
      productName: 'Prestige Iris 750 Watt Mixer Grinder',
      price: 2849,
      originalPrice: 5295,
      category: 'Home & Kitchen',
      image: 'https://m.media-amazon.com/images/I/prestige-iris.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-24T09:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-010',
      userId: user1.id,
      type: 'product_view',
      platform: 'myntra',
      url: 'https://www.myntra.com/watches/fossil/fossil-men-blue/18273645',
      productName: 'Fossil Men Blue Analogue Watch FS5304',
      price: 7497,
      originalPrice: 9995,
      category: 'Accessories',
      image: 'https://assets.myntassets.com/h_720/fossil-watch.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-24T11:15:00Z'),
    },
    {
      clientEventId: 'evt-seed-011',
      userId: user2.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B0D1XD1ZV3',
      productName: 'OnePlus Nord CE4 Lite 5G (Super Silver, 8GB RAM, 128GB)',
      price: 17999,
      originalPrice: 20999,
      category: 'Electronics',
      image: 'https://m.media-amazon.com/images/I/oneplus-nord-ce4.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-20T16:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-012',
      userId: user2.id,
      type: 'product_view',
      platform: 'flipkart',
      url: 'https://www.flipkart.com/lg-185l-5-star/p/itm9876543',
      productName: 'LG 185 L Direct Cool Single Door 5 Star Refrigerator',
      price: 16490,
      originalPrice: 21990,
      category: 'Appliances',
      image: 'https://rukminim2.flixcart.com/lg-fridge.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-21T10:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-013',
      userId: user2.id,
      type: 'product_view',
      platform: 'croma',
      url: 'https://www.croma.com/apple-macbook-air-m3/p/281234',
      productName: 'Apple MacBook Air 13 M3 (8GB/256GB) Midnight',
      price: 99990,
      originalPrice: 114900,
      category: 'Electronics',
      image: 'https://media-ik.croma.com/macbook-air-m3.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-22T14:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-014',
      userId: user2.id,
      type: 'product_view',
      platform: 'ajio',
      url: 'https://www.ajio.com/puma-running-shorts/p/491234567',
      productName: 'Puma Men Drycell Running Shorts',
      price: 1049,
      originalPrice: 2099,
      category: 'Sportswear',
      image: 'https://assets.ajio.com/puma-shorts.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-23T08:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-015',
      userId: user2.id,
      type: 'product_view',
      platform: 'meesho',
      url: 'https://meesho.com/wireless-earbuds/p/4kj9mn',
      productName: 'pTron Bassbuds Duo TWS Earbuds with 24Hrs Playback',
      price: 449,
      originalPrice: 2999,
      category: 'Electronics',
      image: 'https://images.meesho.com/ptron-bassbuds.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-24T13:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-016',
      userId: user2.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B0BSHF7WKY',
      productName: 'Fire-Boltt Phoenix Smart Watch 1.3" Display',
      price: 1499,
      originalPrice: 8999,
      category: 'Electronics',
      image: 'https://m.media-amazon.com/images/I/fireboltt-phoenix.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-25T09:45:00Z'),
    },
    {
      clientEventId: 'evt-seed-017',
      userId: user2.id,
      type: 'product_view',
      platform: 'myntra',
      url: 'https://www.myntra.com/jeans/wrangler/wrangler-men-slim/29876543',
      productName: 'Wrangler Men Slim Fit Mid-Rise Clean Look Jeans',
      price: 2199,
      originalPrice: 3995,
      category: 'Fashion',
      image: 'https://assets.myntassets.com/h_720/wrangler-jeans.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-25T14:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-018',
      userId: user2.id,
      type: 'product_view',
      platform: 'flipkart',
      url: 'https://www.flipkart.com/samsung-galaxy-buds-fe/p/itm3456789',
      productName: 'Samsung Galaxy Buds FE with ANC',
      price: 4999,
      originalPrice: 6999,
      category: 'Electronics',
      image: 'https://rukminim2.flixcart.com/samsung-buds-fe.jpg',
      inStock: false,
      capturedAt: new Date('2026-03-26T10:00:00Z'),
    },
    {
      clientEventId: 'evt-seed-019',
      userId: user1.id,
      type: 'product_view',
      platform: 'amazon',
      url: 'https://www.amazon.in/dp/B0CX23V2ZK',
      productName: 'Dyson V12 Detect Slim Absolute Cordless Vacuum',
      price: 44900,
      originalPrice: 52900,
      category: 'Home & Kitchen',
      image: 'https://m.media-amazon.com/images/I/dyson-v12.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-26T16:30:00Z'),
    },
    {
      clientEventId: 'evt-seed-020',
      userId: user2.id,
      type: 'product_view',
      platform: 'croma',
      url: 'https://www.croma.com/samsung-990-pro-ssd/p/291567',
      productName: 'Samsung 990 PRO 1TB NVMe M.2 SSD',
      price: 8999,
      originalPrice: 13999,
      category: 'Electronics',
      image: 'https://media-ik.croma.com/samsung-990pro.jpg',
      inStock: true,
      capturedAt: new Date('2026-03-27T08:00:00Z'),
    },
  ];

  await prisma.userEvent.createMany({ data: events });
  console.log(`Created ${events.length} sample events`);

  // Create 5 cart items
  const carts = [
    {
      userId: user1.id,
      platform: 'amazon',
      productUrl: 'https://www.amazon.in/dp/B0CHX3TW6T',
      productName: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12GB, 256GB)',
      price: 129999,
      image: 'https://m.media-amazon.com/images/I/71lmHs1YGQL.jpg',
      quantity: 1,
      addedAt: new Date('2026-03-20T10:30:00Z'),
    },
    {
      userId: user1.id,
      platform: 'myntra',
      productUrl: 'https://www.myntra.com/tshirts/levis/levis-men-pure-cotton/28734561',
      productName: 'Levis Men Pure Cotton Solid Round Neck T-Shirt',
      price: 879,
      image: 'https://assets.myntassets.com/h_720/levis-tshirt.jpg',
      quantity: 2,
      addedAt: new Date('2026-03-21T09:20:00Z'),
    },
    {
      userId: user1.id,
      platform: 'flipkart',
      productUrl: 'https://www.flipkart.com/apple-iphone-15/p/itm1234567',
      productName: 'Apple iPhone 15 (Blue, 128 GB)',
      price: 69999,
      image: 'https://rukminim2.flixcart.com/image/416/416/iphone15.jpg',
      quantity: 1,
      addedAt: new Date('2026-03-22T11:00:00Z'),
    },
    {
      userId: user2.id,
      platform: 'croma',
      productUrl: 'https://www.croma.com/apple-macbook-air-m3/p/281234',
      productName: 'Apple MacBook Air 13 M3 (8GB/256GB) Midnight',
      price: 99990,
      image: 'https://media-ik.croma.com/macbook-air-m3.jpg',
      quantity: 1,
      addedAt: new Date('2026-03-22T14:05:00Z'),
    },
    {
      userId: user2.id,
      platform: 'amazon',
      productUrl: 'https://www.amazon.in/dp/B0D1XD1ZV3',
      productName: 'OnePlus Nord CE4 Lite 5G (Super Silver, 8GB RAM, 128GB)',
      price: 17999,
      image: 'https://m.media-amazon.com/images/I/oneplus-nord-ce4.jpg',
      quantity: 1,
      addedAt: new Date('2026-03-23T16:00:00Z'),
    },
  ];

  await prisma.userCart.createMany({ data: carts });
  console.log(`Created ${carts.length} cart items`);

  // Create 3 alerts
  const alerts = [
    {
      userId: user1.id,
      platform: 'amazon',
      productUrl: 'https://www.amazon.in/dp/B0CHX3TW6T',
      productName: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12GB, 256GB)',
      currentPrice: 129999,
      targetPrice: 109999,
      triggered: false,
    },
    {
      userId: user1.id,
      platform: 'croma',
      productUrl: 'https://www.croma.com/sony-wh-1000xm5/p/271839',
      productName: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      currentPrice: 26990,
      targetPrice: 22000,
      triggered: false,
    },
    {
      userId: user2.id,
      platform: 'croma',
      productUrl: 'https://www.croma.com/apple-macbook-air-m3/p/281234',
      productName: 'Apple MacBook Air 13 M3 (8GB/256GB) Midnight',
      currentPrice: 99990,
      targetPrice: 89990,
      triggered: true,
    },
  ];

  await prisma.userAlert.createMany({ data: alerts });
  console.log(`Created ${alerts.length} alerts`);

  // Create 2 budgets
  const budgets = [
    {
      userId: user1.id,
      category: 'Electronics',
      amount: 50000,
      month: 3,
      year: 2026,
    },
    {
      userId: user2.id,
      category: null,
      amount: 30000,
      month: 3,
      year: 2026,
    },
  ];

  await prisma.userBudget.createMany({ data: budgets });
  console.log(`Created ${budgets.length} budgets`);

  // Create 10 price signals
  const priceSignals = [
    {
      platform: 'amazon',
      platformProductId: 'B0CHX3TW6T',
      productName: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12GB, 256GB)',
      price: 134999,
      originalPrice: 144999,
      inStock: true,
      capturedAt: new Date('2026-03-15T10:00:00Z'),
    },
    {
      platform: 'amazon',
      platformProductId: 'B0CHX3TW6T',
      productName: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 12GB, 256GB)',
      price: 129999,
      originalPrice: 144999,
      inStock: true,
      capturedAt: new Date('2026-03-20T10:00:00Z'),
    },
    {
      platform: 'flipkart',
      platformProductId: 'itm1234567',
      productName: 'Apple iPhone 15 (Blue, 128 GB)',
      price: 72999,
      originalPrice: 79900,
      inStock: true,
      capturedAt: new Date('2026-03-18T12:00:00Z'),
    },
    {
      platform: 'flipkart',
      platformProductId: 'itm1234567',
      productName: 'Apple iPhone 15 (Blue, 128 GB)',
      price: 69999,
      originalPrice: 79900,
      inStock: true,
      capturedAt: new Date('2026-03-22T12:00:00Z'),
    },
    {
      platform: 'myntra',
      platformProductId: '28734561',
      productName: 'Levis Men Pure Cotton Solid Round Neck T-Shirt',
      price: 1199,
      originalPrice: 1999,
      inStock: true,
      capturedAt: new Date('2026-03-17T09:00:00Z'),
    },
    {
      platform: 'myntra',
      platformProductId: '28734561',
      productName: 'Levis Men Pure Cotton Solid Round Neck T-Shirt',
      price: 879,
      originalPrice: 1999,
      inStock: true,
      capturedAt: new Date('2026-03-21T09:00:00Z'),
    },
    {
      platform: 'croma',
      platformProductId: '271839',
      productName: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      price: 29990,
      originalPrice: 34990,
      inStock: true,
      capturedAt: new Date('2026-03-16T14:00:00Z'),
    },
    {
      platform: 'croma',
      platformProductId: '271839',
      productName: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      price: 26990,
      originalPrice: 34990,
      inStock: true,
      capturedAt: new Date('2026-03-21T14:00:00Z'),
    },
    {
      platform: 'amazon',
      platformProductId: 'B0BSHF7WHW',
      productName: 'boAt Airdopes 141 Bluetooth TWS Earbuds',
      price: 1499,
      originalPrice: 4490,
      inStock: true,
      capturedAt: new Date('2026-03-19T10:00:00Z'),
    },
    {
      platform: 'amazon',
      platformProductId: 'B0BSHF7WHW',
      productName: 'boAt Airdopes 141 Bluetooth TWS Earbuds',
      price: 1299,
      originalPrice: 4490,
      inStock: true,
      capturedAt: new Date('2026-03-23T10:00:00Z'),
    },
  ];

  await prisma.priceSignal.createMany({ data: priceSignals });
  console.log(`Created ${priceSignals.length} price signals`);

  console.log('Seeding complete.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
