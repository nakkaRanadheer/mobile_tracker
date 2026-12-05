'use client';
import Link from 'next/link';
import { useLogout, useMe } from '@/hooks/useAuth';

interface HeaderProps {
    title: string;
    subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
    const { data: user } = useMe();
    const logout = useLogout();

    const initials = user?.name
        ? user.name
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()
        : '?';

    return (
        <header
            className="flex items-center justify-between px-6 py-4 shrink-0"
            style={{ borderBottom: '1px solid var(--border)' }}
        >
            <div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>
                        {subtitle}
                    </p>
                )}
            </div>

            <div className="flex items-center gap-3">
                {/* Status dot */}
                <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                >
                    <span
                        className="w-1.5 h-1.5 rounded-full animate-pulse"
                        style={{ background: 'var(--success)' }}
                    />
                    <span style={{ color: 'var(--muted)' }}>Live</span>
                </div>

                {/* Avatar */}
                <Link
                    href="/profile"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{
                        background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                        color: 'white',
                    }}
                    title={user?.name ? `${user.name} — Profile` : 'Profile'}
                >
                    {initials}
                </Link>

                {/* Mobile sign-out */}
                <button
                    type="button"
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    className="md:hidden px-2.5 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--border)' }}
                    title="Sign Out"
                >
                    {logout.isPending ? '…' : 'Sign Out'}
                </button>
            </div>
        </header>
    );
}
