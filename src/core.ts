// src/core.ts

// -------------------- CONSTANTS --------------------
// 👇 REPLACE THIS with your actual Vercel/Production URL
const DEFAULT_ENDPOINT =
  "https://analyz-product-analytics.vercel.app/api/events";

// -------------------- TYPES --------------------
type InitOptions = {
  endpoint?: string;
  debug?: boolean;
};

type TrackProperties = Record<string, unknown>;

type PageTrackingOptions = {
  trackTitle?: boolean;
  trackReferrer?: boolean;
};

// -------------------- STATE --------------------
let apiKey: string | null = null;
let endpoint = DEFAULT_ENDPOINT; // Defaults to production URL
let debugMode = false; // Track debug state
let userId: string | null = null;
let isInitialized = false;

// -------------------- UTILS --------------------

/**
 * Fallback UUID generator for older browsers or non-secure contexts (HTTP)
 */
function generateUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    var r = (Math.random() * 16) | 0,
      v = c == "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// -------------------- SESSION LOGIC --------------------
const SESSION_KEY = "__analytics_session_id";
const SESSION_TIMESTAMP_KEY = "__analytics_session_timestamp";
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

function getSessionId(): string | null {
  if (typeof window === "undefined") return null;

  const now = Date.now();
  let currentSessionId = sessionStorage.getItem(SESSION_KEY);
  let lastActivity = parseInt(
    sessionStorage.getItem(SESSION_TIMESTAMP_KEY) || "0",
    10
  );

  // If no session exists, or the session has expired
  if (!currentSessionId || now - lastActivity > SESSION_TIMEOUT) {
    currentSessionId = generateUUID();
    sessionStorage.setItem(SESSION_KEY, currentSessionId);
  }

  // Always update the last activity timestamp to keep session alive
  sessionStorage.setItem(SESSION_TIMESTAMP_KEY, now.toString());

  return currentSessionId;
}

// -------------------- ANONYMOUS USER --------------------
function getAnonymousId(): string {
  if (typeof window === "undefined") return "";

  const key = "__analytics_anon_id";
  let id = localStorage.getItem(key);

  if (!id) {
    id = generateUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

// -------------------- QUEUE HANDLING --------------------
// We use 'any' here to simplify storing the options object
const queuedPageTracking: { options?: PageTrackingOptions }[] = [];

// -------------------- INIT / IDENTIFY --------------------

export function init(key: string, options?: InitOptions): void {
  if (typeof window === "undefined") return;

  apiKey = key;

  // If user provides an endpoint (e.g. localhost), use it. Otherwise use default production.
  if (options?.endpoint) {
    endpoint = options.endpoint;
  }

  if (options?.debug) {
    debugMode = true;
    console.log(`[Analyz SDK] Initialized. Endpoint: ${endpoint}`);
  }

  isInitialized = true;
  (window as any).__analytics_sdk_initialized = true;

  // ✅ Fix: Automatically process any page tracking calls made before init
  processQueuedPageTracking();
}

export function identify(id: string): void {
  userId = id;
  if (debugMode) console.log(`[Analyz SDK] Identified user: ${id}`);
}

// -------------------- TRACK --------------------

export async function track(
  eventName: string,
  properties?: TrackProperties
): Promise<void> {
  if (typeof window === "undefined") return;
  if (!apiKey || !isInitialized) {
    if (debugMode)
      console.warn("[Analyz SDK] Track called before init or missing API key");
    return;
  }

  const payload = {
    api_key: apiKey,
    user_id: userId ?? getAnonymousId(),
    event_name: eventName,
    properties: properties ?? {},
    session_id: getSessionId(), // ✅ Fix: Persisted Session ID
    timestamp: new Date().toISOString(),
    metadata: {
      url: window.location.href,
      path: window.location.pathname,
      referrer: document.referrer || null,
      user_agent: navigator.userAgent,
      screen_width: window.screen.width,
      screen_height: window.screen.height,
      language: navigator.language,
    },
  };

  if (debugMode) {
    console.log(`[Analyz SDK] Tracking event: ${eventName}`, payload);
  }

  try {
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true, // Ensures request completes even if user navigates away
    });
  } catch (err) {
    if (debugMode) console.error("[Analyz SDK] Failed to send event", err);
  }
}

// -------------------- PAGE TRACKING --------------------

let pageTrackingStarted = false;
let lastTrackedPath: string | null = null;

function trackPageView(options?: PageTrackingOptions) {
  const currentPath = window.location.pathname + window.location.search;

  // Prevent duplicate tracking if the path hasn't changed
  if (currentPath === lastTrackedPath) return;
  lastTrackedPath = currentPath;

  const props: Record<string, unknown> = {
    title: document.title,
  };

  if (options?.trackReferrer !== false) {
    props.referrer = document.referrer || null;
  }

  track("page_view", props);
}

function _startPageTracking(options?: PageTrackingOptions) {
  if (pageTrackingStarted || typeof window === "undefined") return;

  pageTrackingStarted = true;

  // 1. Track initial page load
  // Small timeout ensures document.title is ready in some frameworks
  setTimeout(() => trackPageView(options), 100);

  // 2. Monkey patch History API for SPA navigation (Next.js, React Router)
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    setTimeout(() => trackPageView(options), 50);
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args);
    setTimeout(() => trackPageView(options), 50);
  };

  // 3. Listen for browser back/forward buttons
  window.addEventListener("popstate", () => {
    setTimeout(() => trackPageView(options), 50);
  });
}

export function startPageTracking(options?: PageTrackingOptions): void {
  if (typeof window === "undefined") return;

  if ((window as any).__analytics_sdk_initialized) {
    _startPageTracking(options);
  } else {
    queuedPageTracking.push({ options });
  }
}

export function processQueuedPageTracking(): void {
  queuedPageTracking.forEach(({ options }) => {
    _startPageTracking(options);
  });
  queuedPageTracking.length = 0;
}
