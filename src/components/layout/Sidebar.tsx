'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Clock,
    LayoutDashboard,
    LogOut,
    MapPin,
    PhoneCall,
    ShieldCheck,
    Smartphone,
    User,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useLogout } from '@/hooks/useAuth';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { BrandMark } from '@/components/shared/BrandMark';

const navigationItems = [
    { href: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
    { href: '/devices', label: 'Devices', shortLabel: 'Devices', icon: Smartphone },
    { href: '/tracking', label: 'Live Map', shortLabel: 'Map', icon: MapPin },
    { href: '/phone-track', label: 'Track by Phone', shortLabel: 'Phone', icon: PhoneCall },
    { href: '/history', label: 'History', shortLabel: 'History', icon: Clock },
    { href: '/profile', label: 'Profile', shortLabel: 'Profile', icon: User },
    { href: '/privacy', label: 'Privacy', shortLabel: 'Privacy', icon: ShieldCheck },
];

export function Sidebar() {
    const pathname = usePathname();
    const logout = useLogout();

    return (
        <>
            <aside className="hidden md:flex flex-col w-64 min-h-screen py-6 px-4 shrink-0 bg-white border-r border-slate-200">
                {/* Logo */}
                <Link href="/dashboard" className="px-2 mb-8 block">
                    <BrandMark size="sm" />
                </Link>

                {/* Nav */}
                <nav className="flex-1 space-y-1">
                    {navigationItems.map((item) => {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border',
                                    isActive
                                        ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs'
                                        : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900'
                                )}
                            >
                                <Icon
                                    className={cn(
                                        'w-4 h-4 shrink-0',
                                        isActive ? 'text-blue-600' : 'text-slate-400'
                                    )}
                                />
                                <span>{item.label}</span>
                                {isActive && (
                                    <span
                                        className="ml-auto w-2 h-2 rounded-full"
                                        style={{ background: 'var(--orange-500)' }}
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Subtle Blue/Orange status banner */}
                <div
                    className="mt-4 p-3.5 rounded-xl border text-xs space-y-1"
                    style={{
                        background: 'linear-gradient(135deg, var(--blue-50), var(--orange-50))',
                        borderColor: 'var(--blue-100)',
                    }}
                >
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" />
                        Consent-First GPS
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                        Every device shares location only with explicit owner consent.
                    </p>
                </div>

                {/* Logout */}
                {logout.error && (
                    <p className="text-xs px-3 mt-3 text-red-600">
                        {getErrorMessage(logout.error, 'Sign out failed.')}
                    </p>
                )}
                <button
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-all w-full mt-3 cursor-pointer"
                >
                    <LogOut className="w-4 h-4 shrink-0" />
                    {logout.isPending ? 'Signing out…' : 'Sign Out'}
                </button>
            </aside>

            {/* Mobile bottom navigation bar */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-[500] flex items-center justify-around px-1 py-1.5 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
                {navigationItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition-colors',
                                isActive ? 'text-blue-700 bg-blue-50' : 'text-slate-500 hover:text-slate-800'
                            )}
                        >
                            <Icon
                                className={cn('w-4 h-4', isActive ? 'text-orange-500' : 'text-slate-400')}
                            />
                            <span className="truncate max-w-[54px]">{item.shortLabel}</span>
                        </Link>
                    );
                })}
            </nav>
        </>
    );
}
