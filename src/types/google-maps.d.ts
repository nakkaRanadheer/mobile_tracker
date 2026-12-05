/* Minimal typed surface for Google Maps JavaScript API v3 */
export {};

declare global {
    interface Window {
        google?: {
            maps: GoogleMapsNamespace;
        };
        gm_authFailure?: () => void;
    }
}

export interface GoogleLatLngLiteral {
    lat: number;
    lng: number;
}

export interface GoogleLatLng {
    lat(): number;
    lng(): number;
}

export interface GoogleLatLngBounds {
    extend(point: GoogleLatLngLiteral | GoogleLatLng): void;
}

export interface GoogleMapInstance {
    setCenter(latLng: GoogleLatLngLiteral): void;
    panTo(latLng: GoogleLatLngLiteral): void;
    setZoom(zoom: number): void;
    setMapTypeId(mapTypeId: string): void;
    fitBounds(bounds: GoogleLatLngBounds, padding?: number | { top: number; right: number; bottom: number; left: number }): void;
}

export interface GoogleMarkerInstance {
    setMap(map: GoogleMapInstance | null): void;
    setPosition(latLng: GoogleLatLngLiteral): void;
    addListener(eventName: string, handler: () => void): { remove(): void };
}

export interface GoogleCircleInstance {
    setMap(map: GoogleMapInstance | null): void;
}

export interface GooglePolylineInstance {
    setMap(map: GoogleMapInstance | null): void;
}

export interface GoogleInfoWindowInstance {
    setContent(content: string): void;
    open(options: { map: GoogleMapInstance; anchor?: GoogleMarkerInstance }): void;
    close(): void;
}

export interface GoogleMapsNamespace {
    Map: new (
        el: HTMLElement,
        opts: {
            center: GoogleLatLngLiteral;
            zoom: number;
            mapTypeId?: string;
            styles?: Array<Record<string, unknown>>;
            disableDefaultUI?: boolean;
            zoomControl?: boolean;
            streetViewControl?: boolean;
            fullscreenControl?: boolean;
            mapTypeControl?: boolean;
        }
    ) => GoogleMapInstance;
    Marker: new (opts: {
        position: GoogleLatLngLiteral;
        map?: GoogleMapInstance | null;
        title?: string;
        icon?: unknown;
        zIndex?: number;
    }) => GoogleMarkerInstance;
    Circle: new (opts: {
        map?: GoogleMapInstance | null;
        center: GoogleLatLngLiteral;
        radius: number;
        strokeColor?: string;
        strokeOpacity?: number;
        strokeWeight?: number;
        fillColor?: string;
        fillOpacity?: number;
        clickable?: boolean;
    }) => GoogleCircleInstance;
    Polyline: new (opts: {
        map?: GoogleMapInstance | null;
        path: GoogleLatLngLiteral[];
        geodesic?: boolean;
        strokeColor?: string;
        strokeOpacity?: number;
        strokeWeight?: number;
        icons?: Array<{ icon: unknown; offset?: string; repeat?: string }>;
    }) => GooglePolylineInstance;
    InfoWindow: new (opts?: { content?: string }) => GoogleInfoWindowInstance;
    LatLngBounds: new () => GoogleLatLngBounds;
    SymbolPath: {
        CIRCLE: number;
        FORWARD_CLOSED_ARROW: number;
    };
    Point: new (x: number, y: number) => unknown;
    Size: new (width: number, height: number) => unknown;
}
