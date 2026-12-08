'use client';
import Link from 'next/link';
import {
    CheckCircle2,
    MapPin,
    PhoneCall,
    Plus,
    Radio,
    ShieldCheck,
    Smartphone,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { useMe } from '@/hooks/useAuth';
import { useDevices } from '@/hooks/useDevices';
import { DeviceCard } from '@/components/devices/DeviceCard';
import { DeviceCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

function StatCard({
    label,
    value,
    icon,
    tintBg,
    tintText,
    borderTint,
}: {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    tintBg: string;
    tintText: string;
    borderTint: string;
}) {
    return (
        <div
            className="app-card p-5 flex items-center gap-4 transition-shadow hover:shadow-md"
            style={{ borderColor: borderTint }}
        >
            <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: tintBg, color: tintText }}
            >
                {icon}
            </div>
            <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-0.5">
                    {label}
                </p>
                <p className="text-2xl font-bold text-slate-900">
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
                title={`Welcome back, ${firstName}`}
                subtitle="Monitor your registered devices and live telemetry"
            />
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Quick action banner */}
                <div
                    className="rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-md"
                    style={{
                        background:
                            'linear-gradient(125deg, var(--blue-700) 0%, var(--blue-600) 58%, var(--orange-500) 100%)',
                    }}
                >
                    <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15">
                            <Radio className="w-3 h-3" />
                            Live Telemetry Hub
                        </span>
                        <h2 className="text-lg sm:text-xl font-bold">
                            Real-time device &amp; mobile number tracking
                        </h2>
                        <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
                            View consented GPS coordinates on Google Maps or OpenStreetMap, inspect movement trails, or look up verified Indian mobile numbers.
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                        <Link
                            href="/tracking"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white text-blue-700 hover:bg-blue-50 transition-colors shadow-sm"
                        >
                            <MapPin className="w-4 h-4 text-orange-500" />
                            Live Map
                        </Link>
                        <Link
                            href="/phone-track"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 transition-colors shadow-sm"
                        >
                            <PhoneCall className="w-4 h-4" />
                            Phone Lookup
                        </Link>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        label="Total Devices"
                        value={total}
                        icon={<Smartphone className="w-5 h-5" />}
                        tintBg="var(--blue-50)"
                        tintText="var(--blue-600)"
                        borderTint="var(--blue-100)"
                    />
                    <StatCard
                        label="Active Devices"
                        value={active}
                        icon={<CheckCircle2 className="w-5 h-5" />}
                        tintBg="var(--success-surface)"
                        tintText="var(--success)"
                        borderTint="#bbf7d0"
                    />
                    <StatCard
                        label="Live Tracking"
                        value={tracking}
                        icon={<MapPin className="w-5 h-5" />}
                        tintBg="var(--orange-50)"
                        tintText="var(--orange-500)"
                        borderTint="var(--orange-200)"
                    />
                </div>

                {/* Devices */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900">
                            Your Devices
                        </h2>
                        <Link
                            href="/devices/add"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm btn-primary"
                        >
                            <Plus className="w-4 h-4" />
                            Add Device
                        </Link>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {[...Array(3)].map((_, i) => (
                                <DeviceCardSkeleton key={i} />
                            ))}
                        </div>
                    ) : error ? (
                        <div className="app-card">
                            <ErrorFallback
                                message={getErrorMessage(error, 'Failed to load your devices.')}
                                onRetry={() => refetch()}
                            />
                        </div>
                    ) : !devices || devices.length === 0 ? (
                        <EmptyState
                            icon={<Smartphone className="w-7 h-7" />}
                            title="No devices yet"
                            description="Register your first device to start tracking its location on the map."
                            action={
                                <Link
                                    href="/devices/add"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm btn-primary"
                                >
                                    <Plus className="w-4 h-4" />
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
                <div className="flex items-start gap-3.5 p-4 rounded-2xl text-sm bg-blue-50 border border-blue-200">
                    <div className="w-9 h-9 rounded-xl bg-white border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-semibold text-blue-900 mb-0.5">
                            Privacy-first tracking
                        </p>
                        <p className="text-slate-600 text-xs sm:text-sm">
                            Location is only shared when a device explicitly grants consent. You can revoke
                            consent at any time directly from any device card or in Privacy Settings.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
