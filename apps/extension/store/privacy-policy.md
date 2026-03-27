# ShopLens Privacy Policy

**Last Updated: March 27, 2026**

ShopLens ("we", "our", "us") is committed to protecting the privacy of our users. This Privacy Policy explains how the ShopLens browser extension collects, uses, stores, and shares your data.

## 1. What Data We Collect

ShopLens collects the following data **only from supported e-commerce websites** and **only when you explicitly enable tracking** for each platform:

### Data We Collect:
- **Product names** displayed on e-commerce product pages
- **Product prices** (current price and original/MRP price)
- **Product URLs** (normalized to remove tracking parameters)
- **Product images** (thumbnail URLs for display purposes)
- **Product availability** (in-stock/out-of-stock status)
- **Category information** when available on the product page
- **Delivery pincode and city** if displayed on the page
- **Timestamps** of when data was captured
- **Shopping cart contents** from enabled platforms

### Data We Do NOT Collect:
- Passwords or login credentials
- Payment information (credit cards, UPI, bank details)
- Personal identity documents
- Browsing history on non-e-commerce sites
- Keystrokes or form inputs
- Cookies or session tokens from any website
- Data from any website not in our supported platforms list

### Account Data:
- **Email address** (used for authentication and price alerts)
- **Display name** (optional, for personalization)

## 2. How We Collect Data

- ShopLens uses **content scripts** that run only on supported e-commerce domains (amazon.in, flipkart.com, myntra.com, croma.com, ajio.com, meesho.com)
- Data extraction uses **JSON-LD structured data** first, with CSS selectors as a fallback
- Content scripts are **never injected** on non-e-commerce websites
- All tracking is **opt-in per platform** with toggles defaulting to OFF
- No data is collected until you explicitly enable tracking for a platform

## 3. How We Use Your Data

Your data is used for the following purposes:

- **Price tracking**: Displaying price history and trends for products you have viewed
- **Price alerts**: Notifying you when a tracked product's price drops to your target
- **Shopping analytics**: Providing spending insights and budget tracking in your personal dashboard
- **Cross-platform comparison**: Showing the same product's price across different stores
- **Cart monitoring**: Aggregating your shopping carts from multiple platforms

## 4. Data Sharing

### Anonymized Price Signals
We share **anonymized, aggregated price data** with DealDekho (dealdekho.com) to power community price tracking. This data:
- Contains no user identifiers, email addresses, or account information
- Includes only: platform name, product identifier, product name, price, and timestamp
- Cannot be traced back to any individual user
- Is used solely to maintain accurate price databases for consumer benefit

### We Do NOT:
- Sell your personal data to any third party
- Share your browsing patterns with advertisers
- Provide your data to data brokers
- Use your data for targeted advertising

## 5. Data Storage

- **Local storage**: User preferences, consent settings, and cached price data are stored locally in your browser using the Chrome Storage API
- **Server storage**: Event data, alerts, carts, and budgets are stored on our servers in encrypted PostgreSQL databases
- **All API communication** uses HTTPS encryption in transit
- **Database backups** are encrypted at rest

## 6. Data Retention

- **Active account data**: Retained for as long as your account is active
- **Event history**: Retained for 24 months, then automatically purged
- **Price signals**: Retained indefinitely in anonymized form (no user association)
- **Deleted account data**: Permanently removed within 30 days of account deletion request

## 7. Your Rights

You have the following rights regarding your data:

### Export
- Export all your data in JSON format via the dashboard at any time

### Delete
- Delete individual items (events, alerts, carts) from the dashboard
- Request full account deletion, which removes all associated data

### Revoke Consent
- Disable tracking for any platform at any time via the extension popup
- Disabling a platform immediately stops all data collection for that platform
- Previously collected data is retained until you explicitly delete it

### Access
- View all collected data through the ShopLens dashboard
- View what data is stored locally via the extension settings

## 8. Children's Privacy

ShopLens is not intended for use by children under 13 years of age. We do not knowingly collect personal data from children under 13.

## 9. GDPR Compliance (European Users)

For users in the European Economic Area:
- **Legal basis**: Data processing is based on explicit consent (opt-in toggles)
- **Data portability**: You can export all your data at any time
- **Right to erasure**: You can delete your account and all associated data
- **Right to restrict processing**: You can disable tracking per-platform
- **Data Protection Officer**: Contact dpo@shoplens.in

## 10. India IT Act Compliance

ShopLens complies with the Information Technology Act, 2000 and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011:
- We implement reasonable security practices for data protection
- We collect only data necessary for the stated purposes
- We provide clear disclosure of data collection practices
- Users can withdraw consent at any time

## 11. Chrome Web Store Required Disclosures

### Single Purpose
ShopLens's single purpose is **price tracking across Indian e-commerce platforms**.

### Permission Usage
- **storage**: Store user preferences and cached price data locally
- **activeTab**: Read product information from the current e-commerce page
- **alarms**: Periodic batching of price data for efficient API communication
- **notifications**: Alert users when tracked product prices drop
- **sidePanel**: Provide an in-browser shopping analytics dashboard
- **Host permissions**: Access specific e-commerce domains to extract product data

### Remote Code
ShopLens does not load or execute any remote code. All extension logic is bundled at build time.

## 12. Changes to This Policy

We may update this Privacy Policy from time to time. Changes will be posted at https://shoplens.in/privacy and noted with an updated "Last Updated" date. Continued use of ShopLens after changes constitutes acceptance of the updated policy.

## 13. Contact Information

For privacy-related inquiries:

- **Email**: privacy@shoplens.in
- **Support**: support@shoplens.in
- **Website**: https://shoplens.in/privacy
- **Address**: ShopLens, India

For data deletion requests, email privacy@shoplens.in with the subject line "Data Deletion Request".
