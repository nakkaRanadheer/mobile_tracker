'use client';
import Link from 'next/link';
import { LogOut, Plus } from 'lucide-react';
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
        <header className="flex items-center justify-between gap-4 px-6 py-4 shrink-0 bg-white border-b border-slate-200">
            <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 truncate">
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-sm mt-0.5 text-slate-500 truncate">
                        {subtitle}
                    </p>
                )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
                {/* Live status badge */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 border border-blue-100 text-blue-700">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    <span>Live</span>
                </div>

                {/* Quick Add Device CTA */}
                <Link
                    href="/devices/add"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold btn-primary"
                >
                    <Plus className="w-3.5 h-3.5" />
                    Add Device
                </Link>

                {/* Avatar */}
                <Link
                    href="/profile"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm transition-transform hover:scale-105"
                    style={{
                        background: 'linear-gradient(135deg, var(--blue-600), var(--orange-500))',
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
                    className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 hover:text-red-600 hover:bg-red-50"
                    title="Sign Out"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    {logout.isPending ? '…' : 'Out'}
                </button>
            </div>
        </header>
    );
}
