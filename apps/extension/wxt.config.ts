import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  outDir: '.output',
  modules: ['@wxt-dev/module-react'],
  browser: ['chrome', 'edge'],
  manifest: {
    name: 'ShopLens',
    description: 'Cross-platform shopping tracker for Indian e-commerce',
    permissions: ['storage', 'activeTab', 'alarms', 'notifications', 'sidePanel'],
    host_permissions: [
      'https://www.amazon.in/*',
      'https://www.flipkart.com/*',
      'https://www.myntra.com/*',
      'https://www.croma.com/*',
      'https://www.ajio.com/*',
      'https://www.meesho.com/*',
      'https://api.shoplens.in/*',
    ],
    web_accessible_resources: [
      {
        resources: ['onboarding/index.html'],
        matches: ['<all_urls>'],
      },
    ],
    browser_specific_settings: {
      edge: {
        browser_action_next_to_addressbar: true,
      },
    },
  },
});
