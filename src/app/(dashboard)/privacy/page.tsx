'use client';
import { CalendarClock, ShieldCheck, Smartphone } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { useDevices, useSetConsent } from '@/hooks/useDevices';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { PlatformIcon } from '@/components/shared/PlatformBadge';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { IDevice } from '@/lib/types/device.types';

function ConsentRow({ device }: { device: IDevice }) {
    const setConsent = useSetConsent();

    return (
        <div className="flex items-center justify-between py-4 border-b border-slate-100 last:border-b-0">
            <div className="flex items-center gap-3">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border"
                    style={{
                        background: device.consentGranted ? 'var(--blue-50)' : 'var(--surface-2)',
                        borderColor: device.consentGranted ? 'var(--blue-100)' : 'var(--border)',
                        color: device.consentGranted ? 'var(--blue-600)' : 'var(--muted)',
                    }}
                >
                    <PlatformIcon platform={device.platform} />
                </div>
                <div>
                    <p className="text-sm font-semibold text-slate-900">
                        {device.name}
                    </p>
                    <p className="text-xs text-slate-500">
                        {device.consentGranted
                            ? `Consent granted${device.consentAt ? ` · ${new Date(device.consentAt).toLocaleDateString()}` : ''}`
                            : 'Consent paused'}
                    </p>
                </div>
            </div>

            {/* Toggle */}
            <div className="flex flex-col items-end gap-1 shrink-0">
                <button
                    type="button"
                    onClick={() => setConsent.mutate({ deviceId: device._id, granted: !device.consentGranted })}
                    disabled={setConsent.isPending}
                    className="relative w-12 h-6 rounded-full transition-all duration-200 shrink-0 cursor-pointer"
                    style={{ background: device.consentGranted ? 'var(--orange-500)' : 'var(--surface-3)' }}
                    title={device.consentGranted ? 'Disable location sharing' : 'Enable location sharing'}
                >
                    <span
                        className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200"
                        style={{ left: device.consentGranted ? '26px' : '2px' }}
                    />
                </button>
                {setConsent.error && (
                    <span className="text-[11px] text-red-600">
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
                    <div className="flex items-start gap-3.5 p-4 rounded-2xl text-sm bg-blue-50 border border-blue-200">
                        <div className="w-9 h-9 rounded-xl bg-white border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="font-semibold mb-1 text-blue-900">Consent-based tracking</p>
                            <p className="text-slate-600 text-xs sm:text-sm">
                                Location data is only collected when a device explicitly enables sharing below.
                                Disabling consent immediately stops new location events from being stored.
                            </p>
                        </div>
                    </div>

                    {/* Device list */}
                    <div className="app-card p-6">
                        <h2 className="font-bold text-slate-900 mb-3">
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
                                icon={<Smartphone className="w-7 h-7" />}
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
                    <div className="app-card p-6 space-y-3">
                        <h2 className="font-bold text-slate-900">Data Retention</h2>
                        <p className="text-sm text-slate-600">
                            Location events are automatically deleted after <strong className="text-slate-900">90 days</strong>.
                            You can view and inspect your history from the History page.
                        </p>
                        <div className="flex items-center gap-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-100 px-3 py-2 rounded-xl w-fit">
                            <CalendarClock className="w-4 h-4 text-orange-500" />
                            TTL enforced via MongoDB index on all location events
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
