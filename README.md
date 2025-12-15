# Analyz Analytics SDK

A lightweight, developer-friendly analytics SDK for tracking page views, user sessions, and custom events in your web applications.

![npm version](https://img.shields.io/npm/v/@analyz-product-analytics/analytics-sdk)
![license](https://img.shields.io/npm/l/@analyz-product-analytics/analytics-sdk)

## Features

* 🚀 **Lightweight:** Minimal footprint (< 5KB gzipped).
* 🔄 **Automatic Session Management:** Handles session persistence across reloads.
* 🕵️ **Anonymous Tracking:** auto-generates IDs for unidentified users.
* ⚛️ **Framework Agnostic:** Works with Vanilla JS, React, Next.js, Vue, etc.
* ⚡ **SPA Support:** Automatically tracks route changes in Single Page Applications.
* 🛡️ **Type-Safe:** Built with TypeScript for full autocomplete support.

## Installation

```bash
npm install @analyz-product-analytics/analytics-sdk
# or
yarn add @analyz-product-analytics/analytics-sdk
# or
pnpm add @analyz-product-analytics/analytics-sdk
```

## Quick Start
1. Initialize the SDK
Initialize the SDK as early as possible in your application (e.g., in your root layout or entry file).

```JavaScript

import { init } from '@analyz-product-analytics/analytics-sdk';

init('YOUR_PROJECT_API_KEY', {
  debug: false, // Set to true to see logs in console
});
``` 
2. Automatic Page View Tracking
For Single Page Applications (Next.js, React Router), start page tracking once. It will automatically listen to History API changes.


```JavaScript

import { startPageTracking } from '@analyz-product-analytics/analytics-sdk';

// Starts tracking initial page load + all future navigation
startPageTracking();
Usage Guide
Identifying Users
When a user logs in, identify them to link their anonymous session to their actual user ID.
```

```JavaScript

import { identify } from '@analyz-product-analytics/analytics-sdk';

// Call this after successful login
identify('user_12345');
Tracking Custom Events
Track specific user interactions like button clicks, form submissions, or errors.
``` 

```JavaScript

import { track } from '@analyz-product-analytics/analytics-sdk';

// Track a simple event
track('add_to_cart');

// Track with properties
track('purchase_completed', {
  item_id: 'prod_999',
  value: 49.99,
  currency: 'USD',
  plan: 'premium'
});
Integration Examples
Next.js (App Router)
Create a client component to handle initialization (e.g., components/AnalyticsProvider.tsx).
```

```TypeScript

'use client';

import { useEffect } from 'react';
import { init, startPageTracking } from '@analyz-product-analytics/analytics-sdk';

export function AnalyticsProvider() {
  useEffect(() => {
    // 1. Initialize
    init('YOUR_API_KEY');
    
    // 2. Start automatic page tracking
    startPageTracking();
  }, []);

  return null;
}
Then add it to your app/layout.tsx:
```

```TypeScript

import { AnalyticsProvider } from './components/AnalyticsProvider';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AnalyticsProvider />
        {children}
      </body>
    </html>
  );
}
API Reference
init(apiKey: string, options?: InitOptions)
Initializes the SDK.
```
* **apiKey**: Your project's unique identifier.

* **options**:


* identify(userId: string)
Links the current session to a specific user ID.

* track(eventName: string, properties?: object)
Sends a custom event.

* eventName: Name of the event (e.g., "signup").

* properties: Key-value pairs of metadata.

* startPageTracking(options?: PageTrackingOptions)
Enables automatic tracking of page views on route changes.

* **options**:

* trackReferrer (default: true): Capture where the user came from.

* trackTitle (default: true): Capture the document title.
