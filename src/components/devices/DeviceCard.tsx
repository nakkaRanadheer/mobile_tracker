'use client';
import { IDevice } from '@/lib/types/device.types';
import { useSetConsent, useDeleteDevice } from '@/hooks/useDevices';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/utils/errorMessage';

const platformIcons: Record<string, string> = {
    ios: '🍎',
    android: '🤖',
    web: '🌐',
    other: '📱',
};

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
            className="glass-card p-5 flex flex-col gap-4 animate-fade-in hover:border-opacity-30 transition-all"
            style={{
                borderColor: device.consentGranted ? 'rgba(99,102,241,0.3)' : 'var(--border)',
            }}
        >
            {/* Header */}
            <div className="flex items-start gap-3">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                    style={{ background: 'var(--surface-2)' }}
                >
                    {platformIcons[device.platform] ?? '📱'}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" style={{ color: 'var(--foreground)' }}>
                        {device.name}
                    </p>
                    <p className="text-xs mt-0.5 capitalize" style={{ color: 'var(--muted)' }}>
                        {device.platform} · Last seen {lastSeen}
                    </p>
                </div>

                {/* Active badge */}
                <span
                    className="text-xs font-medium px-2.5 py-1 rounded-full shrink-0"
                    style={
                        device.isActive
                            ? { background: 'var(--success-surface)', color: 'var(--success)' }
                            : { background: 'var(--surface-3)', color: 'var(--muted)' }
                    }
                >
                    {device.isActive ? 'Active' : 'Inactive'}
                </span>
            </div>

            {/* Consent banner */}
            <div
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs"
                style={{
                    background: device.consentGranted ? 'var(--success-surface)' : 'var(--surface-3)',
                    color: device.consentGranted ? 'var(--success)' : 'var(--muted)',
                }}
            >
                <span>📍 Location sharing</span>
                <button
                    onClick={() =>
                        setConsent.mutate({ deviceId: device._id, granted: !device.consentGranted })
                    }
                    disabled={setConsent.isPending}
                    className="font-semibold transition-opacity hover:opacity-70"
                >
                    {device.consentGranted ? 'Disable' : 'Enable'}
                </button>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
                <Link
                    href={`/tracking?deviceId=${device._id}`}
                    className="flex-1 text-center py-2 rounded-xl text-xs font-medium transition-all"
                    style={{
                        background: 'var(--surface-2)',
                        color: 'var(--foreground)',
                        border: '1px solid var(--border)',
                    }}
                >
                    🗺 Track
                </Link>
                <Link
                    href={`/history?deviceId=${device._id}`}
                    className="flex-1 text-center py-2 rounded-xl text-xs font-medium transition-all"
                    style={{
                        background: 'var(--surface-2)',
                        color: 'var(--foreground)',
                        border: '1px solid var(--border)',
                    }}
                >
                    📋 History
                </Link>
                <button
                    onClick={() => {
                        if (confirm('Remove this device?')) deleteDevice.mutate(device._id);
                    }}
                    disabled={deleteDevice.isPending}
                    className="px-3 py-2 rounded-xl text-xs font-medium transition-all"
                    style={{
                        background: 'var(--danger-surface)',
                        color: 'var(--danger)',
                    }}
                >
                    🗑
                </button>
            </div>

            {(setConsent.error || deleteDevice.error) && (
                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                    ❌ {getErrorMessage(setConsent.error ?? deleteDevice.error, 'Device action failed.')}
                </p>
            )}
        </div>
    );
}
