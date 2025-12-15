"use strict";
// src/core.ts
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = init;
exports.identify = identify;
exports.track = track;
exports.startPageTracking = startPageTracking;
exports.processQueuedPageTracking = processQueuedPageTracking;
// -------------------- STATE --------------------
let apiKey = null;
let endpoint = "/api/events";
let userId = null;
let isInitialized = false;
// -------------------- UTILS --------------------
/**
 * Fallback UUID generator for older browsers or non-secure contexts (HTTP)
 */
function generateUUID() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}
// -------------------- SESSION LOGIC --------------------
const SESSION_KEY = "__analytics_session_id";
const SESSION_TIMESTAMP_KEY = "__analytics_session_timestamp";
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
function getSessionId() {
    if (typeof window === "undefined")
        return null;
    const now = Date.now();
    let currentSessionId = sessionStorage.getItem(SESSION_KEY);
    let lastActivity = parseInt(sessionStorage.getItem(SESSION_TIMESTAMP_KEY) || "0", 10);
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
function getAnonymousId() {
    if (typeof window === "undefined")
        return "";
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
const queuedPageTracking = [];
// -------------------- INIT / IDENTIFY --------------------
function init(key, options) {
    if (typeof window === "undefined")
        return;
    apiKey = key;
    if (options === null || options === void 0 ? void 0 : options.endpoint) {
        endpoint = options.endpoint;
    }
    isInitialized = true;
    window.__analytics_sdk_initialized = true;
    // ✅ Fix: Automatically process any page tracking calls made before init
    processQueuedPageTracking();
}
function identify(id) {
    userId = id;
}
// -------------------- TRACK --------------------
function track(eventName, properties) {
    return __awaiter(this, void 0, void 0, function* () {
        if (typeof window === "undefined")
            return;
        if (!apiKey || !isInitialized) {
            console.warn("[Analytics] Track called before init or missing API key");
            return;
        }
        const payload = {
            api_key: apiKey,
            user_id: userId !== null && userId !== void 0 ? userId : getAnonymousId(),
            event_name: eventName,
            properties: properties !== null && properties !== void 0 ? properties : {},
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
            }
        };
        try {
            yield fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                keepalive: true, // Ensures request completes even if user navigates away
            });
        }
        catch (err) {
            // Silent fail (analytics should never break the app)
        }
    });
}
// -------------------- PAGE TRACKING --------------------
let pageTrackingStarted = false;
let lastTrackedPath = null;
function trackPageView(options) {
    const currentPath = window.location.pathname + window.location.search;
    // Prevent duplicate tracking if the path hasn't changed
    if (currentPath === lastTrackedPath)
        return;
    lastTrackedPath = currentPath;
    const props = {
        title: document.title,
    };
    if ((options === null || options === void 0 ? void 0 : options.trackReferrer) !== false) {
        props.referrer = document.referrer || null;
    }
    track("page_view", props);
}
function _startPageTracking(options) {
    if (pageTrackingStarted || typeof window === "undefined")
        return;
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
function startPageTracking(options) {
    if (typeof window === "undefined")
        return;
    if (window.__analytics_sdk_initialized) {
        _startPageTracking(options);
    }
    else {
        queuedPageTracking.push({ options });
    }
}
function processQueuedPageTracking() {
    queuedPageTracking.forEach(({ options }) => {
        _startPageTracking(options);
    });
    queuedPageTracking.length = 0;
}
