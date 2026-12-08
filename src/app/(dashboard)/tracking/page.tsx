'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import {
    AlertTriangle,
    Compass,
    Gauge,
    Map as MapIcon,
    MapPin,
    Navigation,
    Route,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { TrackingMap } from '@/components/map/TrackingMap';
import { useDevices, useLastLocation } from '@/hooks/useDevices';
import { useLocationHistory } from '@/hooks/useLocation';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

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
            <Header title="Live Tracking" subtitle="Real-time device location & map telemetry" />
            <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
                {/* Device selector & controls */}
                <div className="flex items-center gap-3 flex-wrap">
                    <select
                        value={deviceId}
                        onChange={(e) => handleDeviceChange(e.target.value)}
                        disabled={devicesLoading}
                        className="input-field px-4 py-2.5 text-sm font-medium w-auto"
                        style={{ minWidth: 220 }}
                    >
                        <option value="">Select device…</option>
                        {devices?.map((d) => (
                            <option key={d._id} value={d._id}>
                                {d.name} ({d.consentGranted ? 'Consent On' : 'Consent Off'})
                            </option>
                        ))}
                    </select>

                    {device && (
                        <button
                            type="button"
                            onClick={() => setShowTrail((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer"
                            style={
                                showTrail
                                    ? {
                                        background: 'var(--blue-50)',
                                        borderColor: 'var(--blue-200)',
                                        color: 'var(--blue-700)',
                                    }
                                    : {
                                        background: 'var(--surface)',
                                        borderColor: 'var(--border)',
                                        color: 'var(--muted)',
                                    }
                            }
                        >
                            <Route className="w-3.5 h-3.5" />
                            {showTrail ? 'Trail On' : 'Trail Off'}
                        </button>
                    )}

                    {device && !device.consentGranted && (
                        <span
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-orange-200"
                            style={{ background: 'var(--orange-50)', color: 'var(--orange-700)' }}
                        >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Consent not granted
                        </span>
                    )}

                    {location && (
                        <span className="text-xs ml-auto font-medium text-slate-500">
                            Last update: {formatDistanceToNow(new Date(location.timestamp), { addSuffix: true })}
                        </span>
                    )}
                </div>

                {/* Live reverse-geocoded address bar */}
                {shortAddress && (
                    <div className="app-card flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                            <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                            {shortAddress}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full shrink-0 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                            {geocode?.provider === 'google' ? 'Google Geocoding' : 'OSM Nominatim'}
                        </span>
                    </div>
                )}

                {/* Map */}
                {devicesError ? (
                    <div className="app-card">
                        <ErrorFallback
                            message={getErrorMessage(devicesError, 'Failed to load devices.')}
                            onRetry={() => refetchDevices()}
                        />
                    </div>
                ) : !deviceId ? (
                    <EmptyState
                        icon={<MapIcon className="w-7 h-7" />}
                        title="Select a device"
                        description="Choose a device above to see its location on the map."
                    />
                ) : locationError ? (
                    <div className="app-card">
                        <ErrorFallback
                            message={getErrorMessage(locationError, 'Failed to load device location.')}
                            onRetry={() => refetchLocation()}
                        />
                    </div>
                ) : locationLoading ? (
                    <div className="flex-1 skeleton rounded-2xl" />
                ) : (
                    <div className="relative flex-1 min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white">
                        <TrackingMap
                            location={location ?? null}
                            history={showTrail ? (history ?? []) : []}
                            deviceName={device?.name ?? 'Device'}
                            address={shortAddress}
                            accuracyLabel="Live GPS"
                        />
                        {!location && (
                            <div className="absolute inset-0 z-[450] flex items-center justify-center pointer-events-none p-4">
                                <div className="px-5 py-3 rounded-xl text-sm font-medium backdrop-blur-md bg-white/95 text-slate-600 border border-slate-200 shadow-lg text-center">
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
                            { label: 'Latitude', value: location.latitude.toFixed(6), icon: Compass, accent: 'text-blue-600' },
                            { label: 'Longitude', value: location.longitude.toFixed(6), icon: Navigation, accent: 'text-blue-600' },
                            { label: 'Accuracy', value: location.accuracy ? `±${Math.round(location.accuracy)}m` : '—', icon: MapPin, accent: 'text-orange-500' },
                            { label: 'Speed', value: location.speed != null ? `${(location.speed * 3.6).toFixed(1)} km/h` : '—', icon: Gauge, accent: 'text-orange-500' },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <div key={item.label} className="app-card px-4 py-3">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-medium text-slate-500">{item.label}</p>
                                        <Icon className={`w-3.5 h-3.5 ${item.accent}`} />
                                    </div>
                                    <p className="text-sm font-bold font-mono mt-1 text-slate-900">
                                        {item.value}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

export default function TrackingPage() {
    return (
        <Suspense fallback={<div className="flex-1 p-6"><div className="skeleton h-full rounded-2xl" /></div>}>
            <TrackingContent />
        </Suspense>
    );
}
