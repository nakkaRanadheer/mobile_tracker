'use client';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Clock, Flag, Inbox, MapPin, Route } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { TrackingMap } from '@/components/map/TrackingMap';
import { useDevices } from '@/hooks/useDevices';
import { useLocationHistory } from '@/hooks/useLocation';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { formatDistance, totalPathDistanceMeters } from '@/lib/utils/geo';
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
                        className="input-field px-4 py-2.5 text-sm font-medium w-auto"
                        style={{ minWidth: 200 }}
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
                        className="input-field px-3.5 py-2.5 text-sm font-medium w-auto"
                    >
                        <option value={25}>Last 25</option>
                        <option value={50}>Last 50</option>
                        <option value={100}>Last 100</option>
                        <option value={500}>Last 500</option>
                    </select>

                    {history && history.length > 0 && (
                        <div className="flex items-center gap-3 ml-auto text-xs font-medium text-slate-500">
                            <span>{history.length} events</span>
                            {history.length > 1 && (
                                <span
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border border-orange-200"
                                    style={{ background: 'var(--orange-50)', color: 'var(--orange-700)' }}
                                >
                                    <Route className="w-3.5 h-3.5 text-orange-500" />
                                    {formatDistance(totalDistance)} total
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {shortAddress && (
                    <div className="app-card flex items-center justify-between gap-3 px-4 py-2.5 text-xs shrink-0">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                            <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                            Point #{activeIndex + 1}: {shortAddress}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                            {geocode?.provider === 'google' ? 'Google Geocoding' : 'OSM Nominatim'}
                        </span>
                    </div>
                )}

                {devicesError ? (
                    <div className="app-card">
                        <ErrorFallback
                            message={getErrorMessage(devicesError, 'Failed to load devices.')}
                            onRetry={() => refetchDevices()}
                        />
                    </div>
                ) : !deviceId ? (
                    <EmptyState icon={<Clock className="w-7 h-7" />} title="Select a device" description="Choose a device to view its location history." />
                ) : historyError ? (
                    <div className="app-card">
                        <ErrorFallback
                            message={getErrorMessage(historyError, 'Failed to load location history.')}
                            onRetry={() => refetchHistory()}
                        />
                    </div>
                ) : isLoading ? (
                    <div className="flex-1 skeleton rounded-2xl" />
                ) : !history || history.length === 0 ? (
                    <EmptyState icon={<Inbox className="w-7 h-7" />} title="No history" description="No location events found for this device in the selected range." />
                ) : (
                    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
                        {/* Map with path */}
                        <div className="min-h-[380px] lg:min-h-0 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white">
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
                        <div className="overflow-y-auto space-y-2.5 pr-1">
                            {history.map((event: ILocationEvent, i: number) => {
                                const isSelected = selectedIndex === i || (selectedIndex == null && i === 0);
                                const isLatest = i === 0;
                                const isOldest = i === history.length - 1;
                                return (
                                    <button
                                        type="button"
                                        key={event._id}
                                        onClick={() => setSelectedIndex(i)}
                                        className="w-full text-left app-card px-4 py-3 flex items-center gap-3 animate-fade-in transition-all cursor-pointer hover:border-blue-200"
                                        style={{
                                            animationDelay: `${Math.min(i * 20, 300)}ms`,
                                            borderColor: isSelected ? 'var(--blue-600)' : 'var(--border)',
                                            background: isSelected ? 'var(--blue-50)' : 'var(--surface)',
                                        }}
                                    >
                                        <div
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                            style={{
                                                background: isLatest
                                                    ? 'var(--orange-500)'
                                                    : isOldest
                                                      ? 'var(--success-surface)'
                                                      : 'var(--surface-2)',
                                                color: isLatest
                                                    ? 'white'
                                                    : isOldest
                                                      ? 'var(--success)'
                                                      : 'var(--muted)',
                                            }}
                                        >
                                            {isLatest ? (
                                                <MapPin className="w-4 h-4" />
                                            ) : isOldest ? (
                                                <Flag className="w-3.5 h-3.5" />
                                            ) : (
                                                i + 1
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold font-mono text-slate-900">
                                                {event.latitude.toFixed(5)}, {event.longitude.toFixed(5)}
                                            </p>
                                            <p className="text-xs mt-0.5 text-slate-500">
                                                {format(new Date(event.timestamp), 'PPpp')}
                                                {event.accuracy ? ` · ±${Math.round(event.accuracy)}m` : ''}
                                            </p>
                                        </div>
                                        {isLatest && (
                                            <span
                                                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                                                style={{ background: 'var(--orange-100)', color: 'var(--orange-700)' }}
                                            >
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
        <Suspense fallback={<div className="flex-1 p-6"><div className="skeleton h-full rounded-2xl" /></div>}>
            <HistoryContent />
        </Suspense>
    );
}
