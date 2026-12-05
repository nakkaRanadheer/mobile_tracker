'use client';
import { Header } from '@/components/layout/Header';
import { useDevices, useSetConsent } from '@/hooks/useDevices';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { IDevice } from '@/lib/types/device.types';

function ConsentRow({ device }: { device: IDevice }) {
    const setConsent = useSetConsent();

    return (
        <div
            className="flex items-center justify-between py-4 border-b"
            style={{ borderColor: 'var(--border)' }}
        >
            <div className="flex items-center gap-3">
                <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                    style={{ background: 'var(--surface-3)' }}
                >
                    {device.platform === 'ios' ? '🍎' : device.platform === 'android' ? '🤖' : '📱'}
                </div>
                <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                        {device.name}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                        {device.consentGranted
                            ? `Consent granted${device.consentAt ? ` · ${new Date(device.consentAt).toLocaleDateString()}` : ''}`
                            : 'No consent'}
                    </p>
                </div>
            </div>

            {/* Toggle */}
            <div className="flex flex-col items-end gap-1 shrink-0">
                <button
                    onClick={() => setConsent.mutate({ deviceId: device._id, granted: !device.consentGranted })}
                    disabled={setConsent.isPending}
                    className="relative w-12 h-6 rounded-full transition-all duration-200 shrink-0"
                    style={{ background: device.consentGranted ? 'var(--brand-500)' : 'var(--surface-3)' }}
                    title={device.consentGranted ? 'Disable location sharing' : 'Enable location sharing'}
                >
                    <span
                        className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-200"
                        style={{ left: device.consentGranted ? '26px' : '2px' }}
                    />
                </button>
                {setConsent.error && (
                    <span className="text-[11px]" style={{ color: 'var(--danger)' }}>
                        {getErrorMessage(setConsent.error, 'Update failed')}
                    </span>
                )}
            </div>
        </div>
    );
}

export default function PrivacyPage() {
    const { data: devices, isLoading, error, refetch } = useDevices();

    return (
        <>
            <Header title="Privacy Settings" subtitle="Control location sharing for each device" />
            <div className="flex-1 overflow-y-auto p-6">
                <div className="max-w-xl mx-auto space-y-6">
                    {/* Notice */}
                    <div
                        className="flex items-start gap-3 p-4 rounded-xl text-sm"
                        style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}
                    >
                        <span className="text-xl mt-0.5">🔒</span>
                        <div>
                            <p className="font-medium mb-1" style={{ color: 'var(--brand-400)' }}>Consent-based tracking</p>
                            <p style={{ color: 'var(--muted)' }}>
                                Location data is only collected when a device explicitly enables sharing below.
                                Disabling consent immediately stops new location events from being stored.
                            </p>
                        </div>
                    </div>

                    {/* Device list */}
                    <div className="glass-card p-6">
                        <h2 className="font-semibold mb-4" style={{ color: 'var(--foreground)' }}>
                            Device Location Sharing
                        </h2>

                        {isLoading ? (
                            <div className="space-y-4">
                                {[...Array(2)].map((_, i) => <DeviceCardSkeleton key={i} />)}
                            </div>
                        ) : error ? (
                            <ErrorFallback
                                message={getErrorMessage(error, 'Failed to load device privacy settings.')}
                                onRetry={() => refetch()}
                            />
                        ) : !devices || devices.length === 0 ? (
                            <EmptyState
                                icon={<span className="text-2xl">📱</span>}
                                title="No devices"
                                description="Register a device first to manage its privacy settings."
                            />
                        ) : (
                            <div>
                                {devices.map((device) => (
                                    <ConsentRow key={device._id} device={device} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Data retention */}
                    <div className="glass-card p-6 space-y-3">
                        <h2 className="font-semibold" style={{ color: 'var(--foreground)' }}>Data Retention</h2>
                        <p className="text-sm" style={{ color: 'var(--muted)' }}>
                            Location events are automatically deleted after <strong style={{ color: 'var(--foreground)' }}>90 days</strong>.
                            You can view and export your history from the History page.
                        </p>
                        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--muted)' }}>
                            <span>🗓</span> TTL enforced via MongoDB index on all location events
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
