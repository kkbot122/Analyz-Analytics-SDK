type InitOptions = {
    endpoint?: string;
    debug?: boolean;
};
type TrackProperties = Record<string, unknown>;
type PageTrackingOptions = {
    trackTitle?: boolean;
    trackReferrer?: boolean;
};
export declare function init(key: string, options?: InitOptions): void;
export declare function identify(id: string): void;
export declare function track(eventName: string, properties?: TrackProperties): Promise<void>;
export declare function startPageTracking(options?: PageTrackingOptions): void;
export declare function processQueuedPageTracking(): void;
export {};
