# ShopLens - Chrome Web Store Permission Justifications

## API Permissions

### `storage`
**Justification**: ShopLens stores user preferences (per-platform tracking toggles, notification settings), consent state, and a local cache of recently viewed product prices. This data is stored entirely in the browser using `chrome.storage.local` and `chrome.storage.sync` to persist settings across sessions and devices. No sensitive personal data is stored -- only configuration and product price data.

### `activeTab`
**Justification**: When the user navigates to a supported e-commerce product page, ShopLens reads the DOM to extract product information (name, price, availability, image URL). The `activeTab` permission ensures the extension can only access the page content of the tab the user is actively viewing, and only on supported e-commerce domains. The extension never reads content from tabs the user is not actively on.

### `alarms`
**Justification**: ShopLens uses `chrome.alarms` to batch price data submissions to the backend API at regular intervals rather than sending requests on every page navigation. This reduces network overhead and improves battery life. Alarms are also used to periodically check for price alert triggers and refresh cached data.

### `notifications`
**Justification**: ShopLens displays desktop notifications to alert users when a tracked product's price drops to or below their configured target price. Notifications are only sent for products the user has explicitly set a price alert on. Users can disable notifications at any time via the extension settings.

### `sidePanel`
**Justification**: ShopLens provides an in-browser analytics dashboard via the Chrome Side Panel. This allows users to view their shopping history, price trends, active alerts, and budget status without navigating away from their current page. The side panel is only opened when the user explicitly clicks the ShopLens toolbar icon.

## Host Permissions

### `https://www.amazon.in/*`
**Justification**: Amazon India is one of the primary e-commerce platforms supported by ShopLens. Host permission is required to inject content scripts that extract product names, prices, availability, and image URLs from Amazon India product pages. Content scripts only activate on product detail pages and only when the user has enabled Amazon tracking.

### `https://www.flipkart.com/*`
**Justification**: Flipkart is India's largest homegrown e-commerce platform. Host permission is required to inject content scripts that extract product information from Flipkart product pages. Content scripts use JSON-LD structured data and CSS selectors to read product names, prices, and availability. Only active when the user has enabled Flipkart tracking.

### `https://www.myntra.com/*`
**Justification**: Myntra is a major fashion e-commerce platform in India. Host permission is required to extract product names, prices, sizes, and availability from Myntra product pages. Only active when the user has enabled Myntra tracking.

### `https://www.croma.com/*`
**Justification**: Croma is a leading electronics retail platform in India. Host permission is required to extract product names, prices, specifications, and availability from Croma product pages. Only active when the user has enabled Croma tracking.

### `https://www.ajio.com/*`
**Justification**: AJIO is a popular fashion and lifestyle e-commerce platform. Host permission is required to extract product names, prices, and availability from AJIO product pages. Only active when the user has enabled AJIO tracking.

### `https://meesho.com/*`
**Justification**: Meesho is a rapidly growing value e-commerce platform in India. Host permission is required to extract product names, prices, and availability from Meesho product pages. Only active when the user has enabled Meesho tracking.

### `https://api.shoplens.in/*`
**Justification**: This is ShopLens's own backend API endpoint. Host permission is required to send captured price data, retrieve price history, sync alerts, and authenticate users. All communication is over HTTPS. This is the only non-e-commerce domain the extension communicates with.

## Web Accessible Resources

### `onboarding/index.html`
**Justification**: The onboarding page is displayed as a new tab when the user first installs ShopLens. It guides users through the consent flow and per-platform tracking setup. It is marked as web-accessible so the extension can open it from the service worker on install.
