'use client';
import Link from 'next/link';
import { Plus, RefreshCw, Smartphone } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { useDevices } from '@/hooks/useDevices';
import { DeviceCard } from '@/components/devices/DeviceCard';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { getErrorMessage } from '@/lib/utils/errorMessage';

export default function DevicesPage() {
    const { data: devices, isLoading, error, refetch } = useDevices();

    return (
        <>
            <Header title="Devices" subtitle="Manage your registered devices" />
            <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-6">
                    <p className="text-sm font-medium text-slate-600">
                        <span className="font-bold text-slate-900">{devices?.length ?? 0}</span> device
                        {devices?.length !== 1 ? 's' : ''} registered
                    </p>
                    <Link
                        href="/devices/add"
                        id="add-device-btn"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm btn-primary"
                    >
                        <Plus className="w-4 h-4" />
                        Add Device
                    </Link>
                </div>

                {error && (
                    <div
                        className="px-4 py-3 rounded-xl text-sm mb-4 flex items-center justify-between border border-red-200"
                        style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                    >
                        <span>{getErrorMessage(error, 'Failed to load devices.')}</span>
                        <button
                            type="button"
                            onClick={() => refetch()}
                            className="inline-flex items-center gap-1 underline text-xs font-semibold shrink-0 ml-3 cursor-pointer"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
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
                        icon={<Smartphone className="w-7 h-7" />}
                        title="No devices registered"
                        description="Add a device to start sharing location data with your dashboard."
                        action={
                            <Link
                                href="/devices/add"
                                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm btn-primary"
                            >
                                <Plus className="w-4 h-4" />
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
