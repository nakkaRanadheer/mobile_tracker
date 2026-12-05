/**
 * Shared geospatial helpers for mapping, distance trails, and external Google Maps links.
 */

export interface GeoPoint {
    latitude: number;
    longitude: number;
}

const EARTH_RADIUS_M = 6_371_000;

/** Calculate great-circle distance between two coordinates in meters. */
export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b.latitude - a.latitude);
    const dLng = toRad(b.longitude - a.longitude);
    const lat1 = toRad(a.latitude);
    const lat2 = toRad(b.latitude);

    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

    return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Calculate total trail distance across an ordered array of coordinates (meters). */
export function totalPathDistanceMeters(points: GeoPoint[]): number {
    if (points.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < points.length; i++) {
        total += haversineMeters(points[i - 1], points[i]);
    }
    return total;
}

/** Format distance cleanly in meters or kilometers. */
export function formatDistance(meters: number): string {
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(2)} km`;
}

/** Build a direct Google Maps pin URL. */
export function googleMapsPinUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Build a Google Maps turn-by-turn directions URL. */
export function googleMapsDirectionsUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** Escape HTML entities for safe rendering inside InfoWindow / Popup strings. */
export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
