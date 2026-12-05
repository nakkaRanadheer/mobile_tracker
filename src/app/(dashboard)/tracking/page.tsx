'use client';
import { Header } from '@/components/layout/Header';
import { TrackingMap } from '@/components/map/TrackingMap';
import { useDevices, useLastLocation } from '@/hooks/useDevices';
import { useLocationHistory } from '@/hooks/useLocation';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { useSearchParams, useRouter } from 'next/navigation';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { Suspense, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';

function TrackingContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { data: devices, isLoading: devicesLoading, error: devicesError, refetch: refetchDevices } = useDevices();
    const [selectedDeviceId, setSelectedDeviceId] = useState(searchParams.get('deviceId') ?? '');
    const [showTrail, setShowTrail] = useState(true);

    const deviceId = selectedDeviceId || devices?.[0]?._id || '';
    const device = devices?.find((d) => d._id === deviceId);

    const { data: location, isLoading: locationLoading, error: locationError, refetch: refetchLocation } = useLastLocation(deviceId);
    const { data: history } = useLocationHistory(
        showTrail ? deviceId : '',
        { limit: 25 },
        { refetchInterval: 10_000 }
    );
    const { data: geocode } = useReverseGeocode(location?.latitude, location?.longitude);

    const handleDeviceChange = (id: string) => {
        setSelectedDeviceId(id);
        router.push(`/tracking?deviceId=${id}`, { scroll: false });
    };

    const shortAddress = geocode?.display ? geocode.display.split(',').slice(0, 4).join(',') : '';

    return (
        <>
            <Header title="Live Tracking" subtitle="Real-time device location & Google Maps view" />
            <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
                {/* Device selector & controls */}
                <div className="flex items-center gap-3 flex-wrap">
                    <select
                        value={deviceId}
                        onChange={(e) => handleDeviceChange(e.target.value)}
                        disabled={devicesLoading}
                        className="px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                        style={{
                            background: 'var(--surface)',
                            border: '1px solid var(--border)',
                            color: 'var(--foreground)',
                            minWidth: 220,
                        }}
                    >
                        <option value="">Select device…</option>
                        {devices?.map((d) => (
                            <option key={d._id} value={d._id}>
                                {d.name} {d.consentGranted ? '📍' : '🔇'}
                            </option>
                        ))}
                    </select>

                    {device && (
                        <button
                            type="button"
                            onClick={() => setShowTrail((v) => !v)}
                            className="px-3.5 py-2 rounded-xl text-xs font-medium transition-all"
                            style={{
                                background: showTrail ? 'rgba(99,102,241,0.18)' : 'var(--surface)',
                                border: `1px solid ${showTrail ? 'rgba(99,102,241,0.4)' : 'var(--border)'}`,
                                color: showTrail ? 'var(--brand-400)' : 'var(--muted)',
                            }}
                        >
                            {showTrail ? '〰 Trail On' : '〰 Trail Off'}
                        </button>
                    )}

                    {device && !device.consentGranted && (
                        <span
                            className="px-3 py-1.5 rounded-full text-xs font-medium"
                            style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                        >
                            ⚠ Consent not granted
                        </span>
                    )}

                    {location && (
                        <span className="text-xs ml-auto" style={{ color: 'var(--muted)' }}>
                            Last update: {formatDistanceToNow(new Date(location.timestamp), { addSuffix: true })}
                        </span>
                    )}
                </div>

                {/* Live reverse-geocoded address bar */}
                {shortAddress && (
                    <div
                        className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
                    >
                        <span style={{ color: 'var(--foreground)' }}>📍 {shortAddress}</span>
                        <span
                            className="px-2 py-0.5 rounded-full shrink-0 text-[11px]"
                            style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}
                        >
                            {geocode?.provider === 'google' ? 'Google Geocoding' : 'OSM Nominatim'}
                        </span>
                    </div>
                )}

                {/* Map */}
                {devicesError ? (
                    <ErrorFallback
                        message={getErrorMessage(devicesError, 'Failed to load devices.')}
                        onRetry={() => refetchDevices()}
                    />
                ) : !deviceId ? (
                    <EmptyState
                        icon={<span className="text-2xl">🗺</span>}
                        title="Select a device"
                        description="Choose a device above to see its location on the map."
                    />
                ) : locationError ? (
                    <ErrorFallback
                        message={getErrorMessage(locationError, 'Failed to load device location.')}
                        onRetry={() => refetchLocation()}
                    />
                ) : locationLoading ? (
                    <div className="flex-1 skeleton rounded-xl" />
                ) : (
                    <div
                        className="relative flex-1 min-h-[400px] rounded-xl overflow-hidden"
                        style={{ border: '1px solid var(--border)' }}
                    >
                        <TrackingMap
                            location={location ?? null}
                            history={showTrail ? (history ?? []) : []}
                            deviceName={device?.name ?? 'Device'}
                            address={shortAddress}
                            accuracyLabel="Live GPS"
                        />
                        {!location && (
                            <div className="absolute inset-0 z-[450] flex items-center justify-center pointer-events-none">
                                <div
                                    className="px-4 py-2.5 rounded-xl text-sm backdrop-blur-md"
                                    style={{
                                        background: 'rgba(22, 22, 42, 0.9)',
                                        color: 'var(--muted)',
                                        border: '1px solid var(--border-strong)',
                                    }}
                                >
                                    No location data yet — enable consent on the device, then push a location.
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Coordinates panel */}
                {location && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                        {[
                            { label: 'Latitude', value: location.latitude.toFixed(6) },
                            { label: 'Longitude', value: location.longitude.toFixed(6) },
                            { label: 'Accuracy', value: location.accuracy ? `±${Math.round(location.accuracy)}m` : '—' },
                            { label: 'Speed', value: location.speed != null ? `${(location.speed * 3.6).toFixed(1)} km/h` : '—' },
                        ].map((item) => (
                            <div key={item.label} className="glass-card px-4 py-3">
                                <p className="text-xs" style={{ color: 'var(--muted)' }}>{item.label}</p>
                                <p className="text-sm font-semibold font-mono mt-0.5" style={{ color: 'var(--foreground)' }}>
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

export default function TrackingPage() {
    return (
        <Suspense fallback={<div className="flex-1 p-6"><div className="skeleton h-full rounded-xl" /></div>}>
            <TrackingContent />
        </Suspense>
    );
}
