# ShopLens - Chrome Web Store Review Notes

## Extension Purpose

ShopLens is a **single-purpose extension** for tracking product prices across Indian e-commerce platforms. It helps users monitor prices, set price drop alerts, and make informed purchase decisions.

## Key Review Points

### 1. Data Collection is Fully Opt-In
- On first install, all platform tracking toggles are **OFF by default**
- The user must explicitly enable tracking for each e-commerce platform individually
- No data is collected until the user enables at least one platform
- Users can revoke consent per-platform at any time

### 2. Content Script Scope
- Content scripts are **only injected on supported e-commerce domains**:
  - amazon.in, flipkart.com, myntra.com, croma.com, ajio.com, meesho.com
- No content scripts run on any other website
- Scripts only read product information (name, price, availability, image URL)
- Scripts do **not** modify page content, inject ads, or alter the shopping experience

### 3. No Remote Code Execution
- All JavaScript is bundled at build time via WXT (Webpack-based extension toolkit)
- No `eval()`, `new Function()`, or dynamic script loading
- No CDN-hosted scripts or externally loaded code

### 4. API Communication
- All API calls go to `https://api.shoplens.in` over HTTPS only
- No third-party analytics, tracking, or advertising SDKs
- No data sent to any domain other than api.shoplens.in

### 5. Permissions are Minimal
- `storage` -- local preferences and cache only
- `activeTab` -- read product info from the current tab only
- `alarms` -- batch API calls efficiently
- `notifications` -- price drop alerts the user explicitly configured
- `sidePanel` -- in-browser dashboard
- Host permissions are restricted to the 6 supported e-commerce domains plus our own API

### 6. No Sensitive Data Access
- Extension never accesses: passwords, payment info, cookies, session tokens, form inputs
- Extension only reads: product names, prices, URLs, images, availability status
- No keylogging, no clipboard access, no webcam/microphone access

## How to Test

1. **Install the extension** (load unpacked from the provided build)
2. **Open the onboarding page** (auto-opens on install) and enable Amazon India tracking
3. **Navigate to any Amazon India product page**, e.g.:
   - https://www.amazon.in/dp/B0CHX3TW6T
4. **Observe the price badge** overlay on the product page showing the captured price
5. **Click the extension icon** to open the side panel and see the captured product
6. **Set a price alert** from the side panel for the product
7. **Disable Amazon tracking** from the popup and verify no further data is captured
8. **Test on Flipkart**: Enable Flipkart tracking and visit https://www.flipkart.com/any-product

## Technical Details

- **Manifest Version**: V3 (Manifest V3 compliant)
- **Build Tool**: WXT (https://wxt.dev)
- **Framework**: React 19 for popup/side panel UI, vanilla TypeScript for content scripts
- **Backend**: Hono API server (Node.js) with PostgreSQL database
- **Authentication**: Magic link email + Google OAuth (JWT tokens)

## Contact

- **Developer**: ShopLens Team
- **Email**: support@shoplens.in
- **Website**: https://shoplens.in
