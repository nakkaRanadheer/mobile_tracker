'use client';
import { IDevice } from '@/lib/types/device.types';
import { useSetConsent, useDeleteDevice } from '@/hooks/useDevices';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { AlertCircle, History, MapPin, Navigation, Trash2 } from 'lucide-react';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { getPlatformLabel, PlatformIcon } from '@/components/shared/PlatformBadge';

interface DeviceCardProps {
    device: IDevice;
}

export function DeviceCard({ device }: DeviceCardProps) {
    const setConsent = useSetConsent();
    const deleteDevice = useDeleteDevice();

    const lastSeen = device.lastSeen
        ? formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true })
        : 'Never';

    return (
        <div
            className="app-card p-5 flex flex-col gap-4 animate-fade-in transition-all hover:shadow-md"
            style={{
                borderColor: device.consentGranted ? 'var(--blue-200)' : 'var(--border)',
            }}
        >
            {/* Header */}
            <div className="flex items-start gap-3">
                <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                        background: device.consentGranted ? 'var(--blue-50)' : 'var(--surface-2)',
                        borderColor: device.consentGranted ? 'var(--blue-100)' : 'var(--border)',
                        color: device.consentGranted ? 'var(--blue-600)' : 'var(--muted)',
                    }}
                >
                    <PlatformIcon platform={device.platform} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                        {device.name}
                    </p>
                    <p className="text-xs mt-0.5 text-slate-500">
                        {getPlatformLabel(device.platform)} · Last seen {lastSeen}
                    </p>
                </div>

                {/* Active badge */}
                <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0"
                    style={
                        device.isActive
                            ? { background: 'var(--success-surface)', color: 'var(--success)' }
                            : { background: 'var(--surface-2)', color: 'var(--muted)' }
                    }
                >
                    {device.isActive ? 'Active' : 'Inactive'}
                </span>
            </div>

            {/* Consent banner */}
            <div
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs border"
                style={{
                    background: device.consentGranted ? 'var(--blue-50)' : 'var(--orange-50)',
                    borderColor: device.consentGranted ? 'var(--blue-100)' : 'var(--orange-200)',
                    color: device.consentGranted ? 'var(--blue-700)' : 'var(--orange-700)',
                }}
            >
                <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {device.consentGranted ? 'Location sharing enabled' : 'Location consent paused'}
                </span>
                <button
                    type="button"
                    onClick={() =>
                        setConsent.mutate({ deviceId: device._id, granted: !device.consentGranted })
                    }
                    disabled={setConsent.isPending}
                    className="font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    style={{
                        background: device.consentGranted ? 'white' : 'var(--orange-500)',
                        color: device.consentGranted ? 'var(--blue-700)' : 'white',
                    }}
                >
                    {device.consentGranted ? 'Disable' : 'Enable'}
                </button>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
                <Link
                    href={`/tracking?deviceId=${device._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold btn-secondary"
                >
                    <Navigation className="w-3.5 h-3.5" />
                    Track
                </Link>
                <Link
                    href={`/history?deviceId=${device._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold btn-outline"
                >
                    <History className="w-3.5 h-3.5" />
                    History
                </Link>
                <button
                    type="button"
                    onClick={() => {
                        if (confirm('Remove this device?')) deleteDevice.mutate(device._id);
                    }}
                    disabled={deleteDevice.isPending}
                    title="Remove device"
                    className="px-3 py-2 rounded-xl text-xs font-medium transition-colors hover:bg-red-100 cursor-pointer"
                    style={{
                        background: 'var(--danger-surface)',
                        color: 'var(--danger)',
                    }}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>

            {(setConsent.error || deleteDevice.error) && (
                <p className="text-xs flex items-center gap-1.5 text-red-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {getErrorMessage(setConsent.error ?? deleteDevice.error, 'Device action failed.')}
                </p>
            )}
        </div>
    );
}
