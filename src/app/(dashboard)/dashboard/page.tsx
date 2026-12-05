'use client';
import { Header } from '@/components/layout/Header';
import { useMe } from '@/hooks/useAuth';
import { useDevices } from '@/hooks/useDevices';
import { DeviceCard } from '@/components/devices/DeviceCard';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import Link from 'next/link';

function StatCard({
    label,
    value,
    icon,
    color,
}: {
    label: string;
    value: string | number;
    icon: string;
    color: string;
}) {
    return (
        <div className="glass-card p-5 flex items-center gap-4" style={{ borderColor: `${color}33` }}>
            <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0"
                style={{ background: `${color}18` }}
            >
                {icon}
            </div>
            <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--muted)' }}>
                    {label}
                </p>
                <p className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
                    {value}
                </p>
            </div>
        </div>
    );
}

export default function DashboardPage() {
    const { data: user } = useMe();
    const { data: devices, isLoading, error, refetch } = useDevices();

    const firstName = user?.name?.split(' ')[0] ?? 'there';
    const total = devices?.length ?? 0;
    const active = devices?.filter((d) => d.isActive).length ?? 0;
    const tracking = devices?.filter((d) => d.consentGranted && d.isActive).length ?? 0;

    return (
        <>
            <Header
                title={`Welcome back, ${firstName} 👋`}
                subtitle="Here's an overview of your devices"
            />
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard label="Total Devices" value={total} icon="📱" color="#6366f1" />
                    <StatCard label="Active Devices" value={active} icon="✅" color="#22d3a0" />
                    <StatCard label="Live Tracking" value={tracking} icon="📍" color="#f59e0b" />
                </div>

                {/* Devices */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)' }}>
                            Your Devices
                        </h2>
                        <Link
                            href="/devices/add"
                            className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
                            style={{
                                background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                color: 'white',
                            }}
                        >
                            + Add Device
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {[...Array(3)].map((_, i) => (
                                <DeviceCardSkeleton key={i} />
                            ))}
                        </div>
                    ) : error ? (
                        <ErrorFallback
                            message={getErrorMessage(error, 'Failed to load your devices.')}
                            onRetry={() => refetch()}
                        />
                    ) : !devices || devices.length === 0 ? (
                        <EmptyState
                            icon={<span className="text-2xl">📱</span>}
                            title="No devices yet"
                            description="Register your first device to start tracking its location on the map."
                            action={
                                <Link
                                    href="/devices/add"
                                    className="px-5 py-2.5 rounded-xl text-sm font-semibold"
                                    style={{
                                        background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                        color: 'white',
                                    }}
                                >
                                    Add your first device
                                </Link>
                            }
                        />
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {devices.map((device) => (
                                <DeviceCard key={device._id} device={device} />
                            ))}
                        </div>
                    )}
                </div>

                {/* Privacy notice */}
                <div
                    className="flex items-start gap-3 p-4 rounded-xl text-sm"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                >
                    <span className="text-xl">🔒</span>
                    <div>
                        <p className="font-medium mb-0.5" style={{ color: 'var(--foreground)' }}>
                            Privacy-first tracking
                        </p>
                        <p style={{ color: 'var(--muted)' }}>
                            Location is only shared when a device explicitly grants consent. You can revoke
                            consent at any time from the device card.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
