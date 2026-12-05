'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { loadGoogleMaps, onGoogleMapsAuthFailure } from '@/lib/maps/googleMapsLoader';
import { escapeHtml } from '@/lib/utils/geo';
import { ILocationEvent } from '@/lib/types/device.types';
import type {
    GoogleCircleInstance,
    GoogleInfoWindowInstance,
    GoogleMapInstance,
    GoogleMapsNamespace,
    GoogleMarkerInstance,
    GooglePolylineInstance,
} from '@/types/google-maps';
import { MapViewProps } from './types';
import { MapOverlays } from './MapOverlays';

const DARK_MAP_STYLE: Array<Record<string, unknown>> = [
    { elementType: 'geometry', stylers: [{ color: '#141423' }] },
    { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#8f93b8' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#141423' }] },
    { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2d2d4a' }] },
    { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1b1b30' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#17232c' }] },
    { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#24243e' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1a2e' }] },
    { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#33335a' }] },
    { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1d1d35' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0b1020' }] },
];

type GoogleMapType = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

interface GoogleMapProps extends MapViewProps {
    apiKey: string;
    onAuthFailure?: () => void;
}

export default function GoogleMap({
    apiKey,
    location,
    history = [],
    deviceName = 'Device',
    address,
    accuracyLabel,
    selectedIndex,
    onSelectPoint,
    minHeight = '400px',
    onAuthFailure,
}: GoogleMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<GoogleMapInstance | null>(null);
    const gmapsRef = useRef<GoogleMapsNamespace | null>(null);
    const overlaysRef = useRef<{
        markers: GoogleMarkerInstance[];
        circle: GoogleCircleInstance | null;
        polyline: GooglePolylineInstance | null;
        infoWindow: GoogleInfoWindowInstance | null;
    }>({ markers: [], circle: null, polyline: null, infoWindow: null });

    const lastCameraKeyRef = useRef<string>('');
    const [mapType, setMapType] = useState<GoogleMapType>('roadmap');
    const [loadError, setLoadError] = useState<string>('');
    const [ready, setReady] = useState(false);

    // Clear all map overlays helper
    const clearOverlays = useCallback(() => {
        overlaysRef.current.markers.forEach((m) => m.setMap(null));
        overlaysRef.current.markers = [];
        overlaysRef.current.circle?.setMap(null);
        overlaysRef.current.circle = null;
        overlaysRef.current.polyline?.setMap(null);
        overlaysRef.current.polyline = null;
        overlaysRef.current.infoWindow?.close();
    }, []);

    // Initialize Google Map once
    useEffect(() => {
        let cancelled = false;
        const unsubAuth = onGoogleMapsAuthFailure(() => {
            if (!cancelled) {
                setLoadError('Google Maps API key authentication failed.');
                onAuthFailure?.();
            }
        });

        loadGoogleMaps(apiKey)
            .then((gmaps) => {
                if (cancelled || !containerRef.current) return;
                gmapsRef.current = gmaps;

                if (!mapRef.current) {
                    const center = location
                        ? { lat: location.latitude, lng: location.longitude }
                        : { lat: 20.5937, lng: 78.9629 };

                    mapRef.current = new gmaps.Map(containerRef.current, {
                        center,
                        zoom: location ? (location.accuracy && location.accuracy > 10000 ? 7 : 15) : 5,
                        mapTypeId: mapType,
                        styles: mapType === 'roadmap' ? DARK_MAP_STYLE : undefined,
                        disableDefaultUI: true,
                        zoomControl: true,
                        fullscreenControl: true,
                        streetViewControl: true,
                    });

                    overlaysRef.current.infoWindow = new gmaps.InfoWindow();
                }

                setReady(true);
            })
            .catch((err) => {
                if (!cancelled) {
                    setLoadError(err instanceof Error ? err.message : 'Failed to load Google Maps');
                    onAuthFailure?.();
                }
            });

        return () => {
            cancelled = true;
            unsubAuth();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [apiKey]);

    // Sync mapType changes
    useEffect(() => {
        if (!mapRef.current) return;
        mapRef.current.setMapTypeId(mapType);
    }, [mapType]);

    // Recenter helper
    const recenter = useCallback(() => {
        const map = mapRef.current;
        const gmaps = gmapsRef.current;
        if (!map || !gmaps) return;

        if (history.length > 1) {
            const bounds = new gmaps.LatLngBounds();
            history.forEach((p) => bounds.extend({ lat: p.latitude, lng: p.longitude }));
            if (location) bounds.extend({ lat: location.latitude, lng: location.longitude });
            map.fitBounds(bounds, 60);
            return;
        }

        if (location) {
            map.panTo({ lat: location.latitude, lng: location.longitude });
            const targetZoom = location.accuracy && location.accuracy > 15000 ? 7 : location.accuracy && location.accuracy > 2000 ? 11 : 15;
            map.setZoom(targetZoom);
        }
    }, [history, location]);

    // Render markers, accuracy circle, and history polyline
    useEffect(() => {
        const map = mapRef.current;
        const gmaps = gmapsRef.current;
        if (!ready || !map || !gmaps) return;

        clearOverlays();
        const infoWindow = overlaysRef.current.infoWindow ?? new gmaps.InfoWindow();
        overlaysRef.current.infoWindow = infoWindow;

        const openInfo = (marker: GoogleMarkerInstance, title: string, evt: ILocationEvent, addr?: string) => {
            const relTime = formatDistanceToNow(new Date(evt.timestamp), { addSuffix: true });
            const acc =
                evt.accuracy != null
                    ? evt.accuracy >= 1000
                        ? `±${(evt.accuracy / 1000).toFixed(1)} km`
                        : `±${Math.round(evt.accuracy)} m`
                    : null;
            const speedText = evt.speed != null ? `${(evt.speed * 3.6).toFixed(1)} km/h` : null;

            infoWindow.setContent(`
                <div style="color:#111827;font-family:system-ui,sans-serif;min-width:190px;max-width:260px;padding:2px 4px;">
                    <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${escapeHtml(title)}</div>
                    ${addr ? `<div style="font-size:12px;color:#374151;margin-bottom:4px;">📍 ${escapeHtml(addr)}</div>` : ''}
                    <div style="font-size:11px;font-family:monospace;color:#4b5563;">${evt.latitude.toFixed(6)}, ${evt.longitude.toFixed(6)}</div>
                    ${acc ? `<div style="font-size:11px;color:#4b5563;margin-top:2px;">Accuracy: ${acc}</div>` : ''}
                    ${speedText ? `<div style="font-size:11px;color:#4b5563;">Speed: ${speedText}</div>` : ''}
                    <div style="font-size:11px;color:#6b7280;margin-top:4px;">${escapeHtml(relTime)}</div>
                </div>
            `);
            infoWindow.open({ map, anchor: marker });
        };

        // Draw history trail (oldest -> newest)
        if (history.length > 1) {
            const chronological = [...history].reverse();
            const path = chronological.map((e) => ({ lat: e.latitude, lng: e.longitude }));

            overlaysRef.current.polyline = new gmaps.Polyline({
                map,
                path,
                geodesic: true,
                strokeColor: '#818cf8',
                strokeOpacity: 0.85,
                strokeWeight: 3,
                icons: [
                    {
                        icon: {
                            path: gmaps.SymbolPath.FORWARD_CLOSED_ARROW,
                            scale: 2.5,
                            strokeColor: '#c7d2fe',
                        },
                        offset: '24px',
                        repeat: '90px',
                    },
                ],
            });

            // Start & waypoint markers (excluding latest which gets primary marker)
            history.forEach((evt, idx) => {
                if (idx === 0) return; // newest is drawn as primary live marker below
                const isOldest = idx === history.length - 1;
                const isSelected = selectedIndex === idx;

                const wpMarker = new gmaps.Marker({
                    map,
                    position: { lat: evt.latitude, lng: evt.longitude },
                    title: isOldest ? 'Trail Start' : `Point #${idx + 1}`,
                    zIndex: isSelected ? 50 : 10,
                    icon: {
                        path: gmaps.SymbolPath.CIRCLE,
                        scale: isSelected ? 8 : isOldest ? 7 : 4.5,
                        fillColor: isSelected ? '#f59e0b' : isOldest ? '#22d3a0' : '#6366f1',
                        fillOpacity: 0.95,
                        strokeColor: '#ffffff',
                        strokeWeight: isSelected ? 2.5 : 1.5,
                    },
                });

                wpMarker.addListener('click', () => {
                    openInfo(
                        wpMarker,
                        isOldest ? `${deviceName} (Start)` : `${deviceName} (#${idx + 1})`,
                        evt
                    );
                    onSelectPoint?.(evt, idx);
                });

                overlaysRef.current.markers.push(wpMarker);
            });
        }

        // Draw primary live/active location marker + accuracy circle
        if (location) {
            const pos = { lat: location.latitude, lng: location.longitude };

            if (location.accuracy && location.accuracy > 0) {
                overlaysRef.current.circle = new gmaps.Circle({
                    map,
                    center: pos,
                    radius: location.accuracy,
                    strokeColor: '#6366f1',
                    strokeOpacity: 0.45,
                    strokeWeight: 1.5,
                    fillColor: '#6366f1',
                    fillOpacity: 0.12,
                    clickable: false,
                });
            }

            const mainMarker = new gmaps.Marker({
                map,
                position: pos,
                title: deviceName,
                zIndex: 100,
                icon: {
                    path: gmaps.SymbolPath.CIRCLE,
                    scale: 9,
                    fillColor: '#6366f1',
                    fillOpacity: 1,
                    strokeColor: '#ffffff',
                    strokeWeight: 3,
                },
            });

            mainMarker.addListener('click', () => {
                openInfo(mainMarker, deviceName, location, address);
                onSelectPoint?.(location, 0);
            });

            overlaysRef.current.markers.push(mainMarker);
        }

        // Update camera only when target point/history changes (not on identical polling refreshes)
        const cameraKey =
            selectedIndex != null && history[selectedIndex]
                ? `sel:${selectedIndex}:${history[selectedIndex].latitude}:${history[selectedIndex].longitude}`
                : history.length > 1
                  ? `hist:${history.length}:${history[0]._id}:${history[history.length - 1]._id}`
                  : location
                    ? `loc:${location.latitude.toFixed(5)}:${location.longitude.toFixed(5)}:${location.accuracy ?? 0}`
                    : 'empty';

        if (cameraKey !== lastCameraKeyRef.current) {
            lastCameraKeyRef.current = cameraKey;
            if (selectedIndex != null && history[selectedIndex]) {
                const target = history[selectedIndex];
                map.panTo({ lat: target.latitude, lng: target.longitude });
                map.setZoom(16);
            } else {
                recenter();
            }
        }
    }, [ready, location, history, deviceName, address, selectedIndex, onSelectPoint, clearOverlays, recenter]);

    // Cleanup on unmount
    useEffect(() => () => clearOverlays(), [clearOverlays]);

    if (loadError) {
        return (
            <div
                className="w-full h-full flex items-center justify-center rounded-xl p-6 text-center text-sm"
                style={{ minHeight, background: 'var(--surface)', color: 'var(--muted)' }}
            >
                {loadError}
            </div>
        );
    }

    return (
        <div className="relative w-full h-full rounded-xl overflow-hidden" style={{ minHeight }}>
            <div ref={containerRef} className="w-full h-full" style={{ minHeight }} />

            {/* Map Type Selector (top-right) */}
            <div
                className="absolute top-3 right-3 z-[400] flex items-center gap-1 p-1 rounded-xl shadow-lg backdrop-blur-md"
                style={{ background: 'rgba(15, 15, 26, 0.85)', border: '1px solid var(--border-strong)' }}
            >
                {(
                    [
                        ['roadmap', 'Road'],
                        ['satellite', 'Satellite'],
                        ['hybrid', 'Hybrid'],
                        ['terrain', 'Terrain'],
                    ] as [GoogleMapType, string][]
                ).map(([type, label]) => (
                    <button
                        key={type}
                        type="button"
                        onClick={() => setMapType(type)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                        style={
                            mapType === type
                                ? { background: 'var(--brand-500)', color: 'white' }
                                : { color: 'var(--muted)' }
                        }
                    >
                        {label}
                    </button>
                ))}
            </div>

            <MapOverlays
                lat={location?.latitude}
                lng={location?.longitude}
                accuracy={location?.accuracy}
                accuracyLabel={accuracyLabel}
                onRecenter={recenter}
                showRecenter={Boolean(location || history.length > 0)}
            />
        </div>
    );
}
