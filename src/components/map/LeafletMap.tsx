'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Circle,
    CircleMarker,
    MapContainer,
    Marker,
    Polyline,
    Popup,
    TileLayer,
    useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ILocationEvent } from '@/lib/types/device.types';
import { formatDistanceToNow } from 'date-fns';
import { MapViewProps } from './types';
import { MapOverlays } from './MapOverlays';

// Fix Leaflet default icon path broken by webpack
delete (L.Icon.Default.prototype as L.Icon.Default & { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const liveIcon = L.divIcon({
    html: `
    <div style="position:relative;width:24px;height:24px;">
      <div style="
        position:absolute;inset:0;
        border-radius:50%;
        background:rgba(99,102,241,0.35);
        animation:pulse-ring 1.5s ease-out infinite;
      "></div>
      <div style="
        position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
        width:12px;height:12px;
        border-radius:50%;
        background:#6366f1;
        border:2px solid white;
        box-shadow:0 0 8px rgba(99,102,241,0.85);
      "></div>
    </div>`,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

type LeafletLayer = 'dark' | 'street' | 'satellite';

const TILE_LAYERS: Record<LeafletLayer, { label: string; url: string; attribution: string }> = {
    dark: {
        label: 'Dark',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
    street: {
        label: 'Street',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
    satellite: {
        label: 'Satellite',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri',
    },
};

function MapCameraController({
    location,
    history,
    selectedIndex,
    recenterNonce,
}: {
    location: ILocationEvent | null;
    history: ILocationEvent[];
    selectedIndex?: number | null;
    recenterNonce: number;
}) {
    const map = useMap();
    const lastCameraKeyRef = useRef<string>('');

    useEffect(() => {
        const key =
            selectedIndex != null && history[selectedIndex]
                ? `sel:${selectedIndex}:${history[selectedIndex].latitude}:${history[selectedIndex].longitude}:${recenterNonce}`
                : history.length > 1
                  ? `hist:${history.length}:${history[0]._id}:${history[history.length - 1]._id}:${recenterNonce}`
                  : location
                    ? `loc:${location.latitude.toFixed(5)}:${location.longitude.toFixed(5)}:${location.accuracy ?? 0}:${recenterNonce}`
                    : `empty:${recenterNonce}`;

        if (key === lastCameraKeyRef.current) return;
        lastCameraKeyRef.current = key;

        if (selectedIndex != null && history[selectedIndex]) {
            const pt = history[selectedIndex];
            map.flyTo([pt.latitude, pt.longitude], 16, { duration: 0.9 });
            return;
        }

        if (history.length > 1) {
            const bounds = L.latLngBounds(history.map((e) => [e.latitude, e.longitude] as [number, number]));
            if (location) bounds.extend([location.latitude, location.longitude]);
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
            return;
        }

        if (location) {
            const targetZoom =
                location.accuracy && location.accuracy > 15000
                    ? 7
                    : location.accuracy && location.accuracy > 2000
                      ? 11
                      : 15;
            map.flyTo([location.latitude, location.longitude], targetZoom, { duration: 1.1 });
        }
    }, [map, location, history, selectedIndex, recenterNonce]);

    return null;
}

export default function LeafletMap({
    location,
    history = [],
    deviceName = 'Device',
    address,
    accuracyLabel,
    selectedIndex,
    onSelectPoint,
    minHeight = '400px',
}: MapViewProps) {
    const [layer, setLayer] = useState<LeafletLayer>('dark');
    const [recenterNonce, setRecenterNonce] = useState(0);

    const defaultCenter: [number, number] = location
        ? [location.latitude, location.longitude]
        : [20.5937, 78.9629];

    // Chronological order (oldest -> newest) for polyline direction
    const historyPositions: [number, number][] = [...history]
        .reverse()
        .map((e) => [e.latitude, e.longitude]);

    const handleRecenter = useCallback(() => {
        setRecenterNonce((n) => n + 1);
    }, []);

    const activeLayer = TILE_LAYERS[layer];

    return (
        <div className="relative w-full h-full rounded-xl overflow-hidden" style={{ minHeight }}>
            <MapContainer
                center={defaultCenter}
                zoom={location ? 15 : 5}
                className="w-full h-full"
                style={{ minHeight, borderRadius: '12px' }}
                zoomControl={true}
            >
                <TileLayer key={layer} url={activeLayer.url} attribution={activeLayer.attribution} />

                <MapCameraController
                    location={location}
                    history={history}
                    selectedIndex={selectedIndex}
                    recenterNonce={recenterNonce}
                />

                {historyPositions.length > 1 && (
                    <Polyline
                        positions={historyPositions}
                        pathOptions={{ color: '#818cf8', weight: 3, opacity: 0.8, dashArray: '6 6' }}
                    />
                )}

                {history.length > 1 &&
                    history.map((evt, idx) => {
                        if (idx === 0) return null;
                        const isOldest = idx === history.length - 1;
                        const isSelected = selectedIndex === idx;
                        return (
                            <CircleMarker
                                key={evt._id || `${idx}-${evt.timestamp}`}
                                center={[evt.latitude, evt.longitude]}
                                radius={isSelected ? 8 : isOldest ? 7 : 4.5}
                                pathOptions={{
                                    color: '#ffffff',
                                    weight: isSelected ? 2.5 : 1.5,
                                    fillColor: isSelected ? '#f59e0b' : isOldest ? '#22d3a0' : '#6366f1',
                                    fillOpacity: 0.95,
                                }}
                                eventHandlers={{
                                    click: () => onSelectPoint?.(evt, idx),
                                }}
                            >
                                <Popup>
                                    <div style={{ minWidth: 160 }}>
                                        <p style={{ fontWeight: 600, marginBottom: 4 }}>
                                            {isOldest ? `${deviceName} (Start)` : `${deviceName} (#${idx + 1})`}
                                        </p>
                                        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>
                                            {evt.latitude.toFixed(6)}, {evt.longitude.toFixed(6)}
                                        </p>
                                        <p style={{ fontSize: 11, color: 'var(--muted)' }}>
                                            {formatDistanceToNow(new Date(evt.timestamp), { addSuffix: true })}
                                        </p>
                                    </div>
                                </Popup>
                            </CircleMarker>
                        );
                    })}

                {location && (
                    <>
                        {location.accuracy != null && location.accuracy > 0 && (
                            <Circle
                                center={[location.latitude, location.longitude]}
                                radius={location.accuracy}
                                pathOptions={{
                                    color: '#6366f1',
                                    weight: 1.5,
                                    opacity: 0.45,
                                    fillColor: '#6366f1',
                                    fillOpacity: 0.12,
                                }}
                            />
                        )}

                        <Marker position={[location.latitude, location.longitude]} icon={liveIcon}>
                            <Popup>
                                <div style={{ minWidth: 180, maxWidth: 250 }}>
                                    <p style={{ fontWeight: 600, marginBottom: 4 }}>{deviceName}</p>
                                    {address && (
                                        <p style={{ fontSize: 12, marginBottom: 4 }}>📍 {address}</p>
                                    )}
                                    <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>
                                        {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                                    </p>
                                    {location.accuracy != null && (
                                        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>
                                            ±{location.accuracy >= 1000
                                                ? `${(location.accuracy / 1000).toFixed(1)} km`
                                                : `${Math.round(location.accuracy)} m`}{' '}
                                            accuracy
                                        </p>
                                    )}
                                    {location.speed != null && (
                                        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>
                                            Speed: {(location.speed * 3.6).toFixed(1)} km/h
                                        </p>
                                    )}
                                    <p style={{ fontSize: 11, color: 'var(--muted)' }}>
                                        {formatDistanceToNow(new Date(location.timestamp), { addSuffix: true })}
                                    </p>
                                </div>
                            </Popup>
                        </Marker>
                    </>
                )}
            </MapContainer>

            {/* Layer Switcher (top-right) */}
            <div
                className="absolute top-3 right-3 z-[400] flex items-center gap-1 p-1 rounded-xl shadow-lg backdrop-blur-md"
                style={{ background: 'rgba(15, 15, 26, 0.85)', border: '1px solid var(--border-strong)' }}
            >
                {(Object.keys(TILE_LAYERS) as LeafletLayer[]).map((key) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => setLayer(key)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                        style={
                            layer === key
                                ? { background: 'var(--brand-500)', color: 'white' }
                                : { color: 'var(--muted)' }
                        }
                    >
                        {TILE_LAYERS[key].label}
                    </button>
                ))}
            </div>

            <MapOverlays
                lat={location?.latitude}
                lng={location?.longitude}
                accuracy={location?.accuracy}
                accuracyLabel={accuracyLabel}
                onRecenter={handleRecenter}
                showRecenter={Boolean(location || history.length > 0)}
            />
        </div>
    );
}
