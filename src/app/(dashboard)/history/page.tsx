'use client';
import { Header } from '@/components/layout/Header';
import { TrackingMap } from '@/components/map/TrackingMap';
import { useDevices } from '@/hooks/useDevices';
import { useLocationHistory } from '@/hooks/useLocation';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { formatDistance, totalPathDistanceMeters } from '@/lib/utils/geo';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { ILocationEvent } from '@/lib/types/device.types';

function HistoryContent() {
    const searchParams = useSearchParams();
    const { data: devices, error: devicesError, refetch: refetchDevices } = useDevices();
    const [selectedDeviceId, setSelectedDeviceId] = useState(searchParams.get('deviceId') ?? '');
    const [limit, setLimit] = useState(50);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    const deviceId = selectedDeviceId || devices?.[0]?._id || '';
    const { data: history, isLoading, error: historyError, refetch: refetchHistory } = useLocationHistory(deviceId, { limit });

    const activeIndex = selectedIndex != null && history?.[selectedIndex] ? selectedIndex : 0;
    const activeEvent = history?.[activeIndex] ?? null;

    const { data: geocode } = useReverseGeocode(activeEvent?.latitude, activeEvent?.longitude);
    const shortAddress = geocode?.display ? geocode.display.split(',').slice(0, 4).join(',') : '';

    const totalDistance = useMemo(() => {
        if (!history || history.length < 2) return 0;
        return totalPathDistanceMeters([...history].reverse());
    }, [history]);

    const handleDeviceChange = (id: string) => {
        setSelectedDeviceId(id);
        setSelectedIndex(null);
    };

    return (
        <>
            <Header title="Location History" subtitle="Past location trail and distance analytics" />
            <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                    <select
                        value={deviceId}
                        onChange={(e) => handleDeviceChange(e.target.value)}
                        className="px-4 py-2.5 rounded-xl text-sm outline-none"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--foreground)', minWidth: 200 }}
                    >
                        <option value="">Select device…</option>
                        {devices?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>

                    <select
                        value={limit}
                        onChange={(e) => {
                            setLimit(Number(e.target.value));
                            setSelectedIndex(null);
                        }}
                        className="px-3 py-2.5 rounded-xl text-sm outline-none"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                    >
                        <option value={25}>Last 25</option>
                        <option value={50}>Last 50</option>
                        <option value={100}>Last 100</option>
                        <option value={500}>Last 500</option>
                    </select>

                    {history && history.length > 0 && (
                        <div className="flex items-center gap-3 ml-auto text-xs" style={{ color: 'var(--muted)' }}>
                            <span>{history.length} events</span>
                            {history.length > 1 && (
                                <span
                                    className="px-2.5 py-1 rounded-full font-medium"
                                    style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--brand-400)' }}
                                >
                                    🛣 {formatDistance(totalDistance)} total
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {shortAddress && (
                    <div
                        className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl text-xs shrink-0"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
                    >
                        <span style={{ color: 'var(--foreground)' }}>
                            📍 Point #{activeIndex + 1}: {shortAddress}
                        </span>
                        <span style={{ color: 'var(--muted)' }}>
                            {geocode?.provider === 'google' ? 'Google Geocoding' : 'OSM Nominatim'}
                        </span>
                    </div>
                )}

                {devicesError ? (
                    <ErrorFallback
                        message={getErrorMessage(devicesError, 'Failed to load devices.')}
                        onRetry={() => refetchDevices()}
                    />
                ) : !deviceId ? (
                    <EmptyState icon={<span className="text-2xl">🕐</span>} title="Select a device" description="Choose a device to view its location history." />
                ) : historyError ? (
                    <ErrorFallback
                        message={getErrorMessage(historyError, 'Failed to load location history.')}
                        onRetry={() => refetchHistory()}
                    />
                ) : isLoading ? (
                    <div className="flex-1 skeleton rounded-xl" />
                ) : !history || history.length === 0 ? (
                    <EmptyState icon={<span className="text-2xl">📭</span>} title="No history" description="No location events found for this device in the selected range." />
                ) : (
                    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
                        {/* Map with path */}
                        <div
                            className="min-h-[380px] lg:min-h-0 rounded-xl overflow-hidden"
                            style={{ border: '1px solid var(--border)' }}
                        >
                            <TrackingMap
                                location={history[0]}
                                history={history}
                                deviceName={devices?.find((d) => d._id === deviceId)?.name ?? 'Device'}
                                address={shortAddress}
                                selectedIndex={selectedIndex}
                                onSelectPoint={(_, idx) => setSelectedIndex(idx)}
                            />
                        </div>

                        {/* Event list */}
                        <div className="overflow-y-auto space-y-2 pr-1">
                            {history.map((event: ILocationEvent, i: number) => {
                                const isSelected = selectedIndex === i || (selectedIndex == null && i === 0);
                                return (
                                    <button
                                        type="button"
                                        key={event._id}
                                        onClick={() => setSelectedIndex(i)}
                                        className="w-full text-left glass-card px-4 py-3 flex items-center gap-3 animate-fade-in transition-all"
                                        style={{
                                            animationDelay: `${Math.min(i * 20, 300)}ms`,
                                            borderColor: isSelected ? 'var(--brand-500)' : 'var(--border)',
                                            background: isSelected ? 'rgba(99,102,241,0.12)' : undefined,
                                        }}
                                    >
                                        <div
                                            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                            style={{
                                                background: i === 0 ? 'rgba(99,102,241,0.25)' : i === history.length - 1 ? 'rgba(34,211,160,0.2)' : 'var(--surface-3)',
                                                color: i === 0 ? 'var(--brand-400)' : i === history.length - 1 ? 'var(--success)' : 'var(--muted)',
                                            }}
                                        >
                                            {i === 0 ? '📍' : i === history.length - 1 ? '🚩' : i + 1}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium font-mono" style={{ color: 'var(--foreground)' }}>
                                                {event.latitude.toFixed(5)}, {event.longitude.toFixed(5)}
                                            </p>
                                            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                                                {format(new Date(event.timestamp), 'PPpp')}
                                                {event.accuracy ? ` · ±${Math.round(event.accuracy)}m` : ''}
                                            </p>
                                        </div>
                                        {i === 0 && (
                                            <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(99,102,241,0.2)', color: 'var(--brand-400)' }}>
                                                Latest
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default function HistoryPage() {
    return (
        <Suspense fallback={<div className="flex-1 p-6"><div className="skeleton h-full rounded-xl" /></div>}>
            <HistoryContent />
        </Suspense>
    );
}
