'use client';
import { Header } from '@/components/layout/Header';
import { useDevices } from '@/hooks/useDevices';
import { DeviceCard } from '@/components/devices/DeviceCard';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import Link from 'next/link';

export default function DevicesPage() {
    const { data: devices, isLoading, error, refetch } = useDevices();

    return (
        <>
            <Header title="Devices" subtitle="Manage your registered devices" />
            <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-6">
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>
                        {devices?.length ?? 0} device{devices?.length !== 1 ? 's' : ''} registered
                    </p>
                    <Link
                        href="/devices/add"
                        id="add-device-btn"
                        className="px-4 py-2 rounded-xl text-sm font-semibold"
                        style={{
                            background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                            color: 'white',
                        }}
                    >
                        + Add Device
                    </Link>
                </div>

                {error && (
                    <div
                        className="px-4 py-3 rounded-xl text-sm mb-4 flex items-center justify-between"
                        style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                    >
                        <span>{getErrorMessage(error, 'Failed to load devices.')}</span>
                        <button onClick={() => refetch()} className="underline text-xs shrink-0 ml-3">
                            Retry
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {[...Array(3)].map((_, i) => <DeviceCardSkeleton key={i} />)}
                    </div>
                ) : !devices || devices.length === 0 ? (
                    <EmptyState
                        icon={<span className="text-2xl">📱</span>}
                        title="No devices registered"
                        description="Add a device to start sharing location data with your dashboard."
                        action={
                            <Link
                                href="/devices/add"
                                className="px-5 py-2.5 rounded-xl text-sm font-semibold"
                                style={{
                                    background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                    color: 'white',
                                }}
                            >
                                Add first device
                            </Link>
                        }
                    />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {devices.map((d) => <DeviceCard key={d._id} device={d} />)}
                    </div>
                )}
            </div>
        </>
    );
}
