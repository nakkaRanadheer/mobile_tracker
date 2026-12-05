'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils/cn';
import { useLogout } from '@/hooks/useAuth';
import { getErrorMessage } from '@/lib/utils/errorMessage';

const navigationItems = [
    { href: '/dashboard', label: 'Dashboard', icon: '⊞' },
    { href: '/devices', label: 'Devices', icon: '📱' },
    { href: '/tracking', label: 'Live Map', icon: '📍' },
    { href: '/phone-track', label: 'Track by Phone', icon: '📞' },
    { href: '/history', label: 'History', icon: '🕐' },
    { href: '/profile', label: 'Profile', icon: '👤' },
    { href: '/privacy', label: 'Privacy', icon: '🔒' },
];

export function Sidebar() {
    const pathname = usePathname();
    const logout = useLogout();

    return (
        <>
            <aside
                className="hidden md:flex flex-col w-64 min-h-screen py-6 px-4 shrink-0"
                style={{
                    background: 'var(--surface)',
                    borderRight: '1px solid var(--border)',
                }}
            >
                {/* Logo */}
                <div className="flex items-center gap-3 px-2 mb-8">
                    <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold"
                        style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))' }}
                    >
                        📡
                    </div>
                    <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--foreground)' }}>
                        MobileTracker
                    </span>
                </div>

                {/* Nav */}
                <nav className="flex-1 space-y-1">
                    {navigationItems.map((item) => {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                                    isActive
                                        ? 'text-white'
                                        : 'hover:text-white'
                                )}
                                style={
                                    isActive
                                        ? {
                                            background:
                                                'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(79,70,229,0.15))',
                                            color: 'var(--brand-400)',
                                            border: '1px solid rgba(99,102,241,0.3)',
                                        }
                                        : { color: 'var(--muted)' }
                                }
                            >
                                <span className="text-base">{item.icon}</span>
                                {item.label}
                                {isActive && (
                                    <span
                                        className="ml-auto w-1.5 h-1.5 rounded-full"
                                        style={{ background: 'var(--brand-400)' }}
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Logout */}
                {logout.error && (
                    <p className="text-xs px-3 mb-2" style={{ color: 'var(--danger)' }}>
                        {getErrorMessage(logout.error, 'Sign out failed.')}
                    </p>
                )}
                <button
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all w-full mt-4"
                    style={{ color: 'var(--muted)' }}
                    onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.color = '#ef4444';
                        (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)';
                    }}
                    onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.color = 'var(--muted)';
                        (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                    }}
                >
                    <span>🚪</span>
                    {logout.isPending ? 'Signing out…' : 'Sign Out'}
                </button>
            </aside>

            {/* Mobile bottom navigation bar */}
            <nav
                className="md:hidden fixed bottom-0 inset-x-0 z-[500] flex items-center justify-around px-1 py-1.5 backdrop-blur-md"
                style={{
                    background: 'rgba(22, 22, 42, 0.95)',
                    borderTop: '1px solid var(--border-strong)',
                }}
            >
                {navigationItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors"
                            style={{ color: isActive ? 'var(--brand-400)' : 'var(--muted)' }}
                        >
                            <span className="text-base leading-none">{item.icon}</span>
                            <span className="truncate max-w-[54px]">{item.label.split(' ')[0]}</span>
                        </Link>
                    );
                })}
            </nav>
        </>
    );
}
