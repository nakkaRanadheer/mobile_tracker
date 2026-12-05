'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginInput } from '@/lib/validations/auth.schema';
import { useLogin } from '@/hooks/useAuth';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/utils/errorMessage';

export default function LoginPage() {
    const login = useLogin();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

    const onSubmit = (data: LoginInput) => login.mutate(data);

    const serverError = login.error
        ? getErrorMessage(login.error, 'Sign in failed. Please check your credentials.')
        : null;

    return (
        <div
            className="min-h-screen flex items-center justify-center px-4"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, var(--background) 70%)' }}
        >
            <div className="w-full max-w-md animate-fade-in">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4"
                        style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))' }}
                    >
                        📡
                    </div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
                        Welcome back
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                        Sign in to your MobileTracker account
                    </p>
                </div>

                {/* Card */}
                <div className="glass-card p-8 space-y-5">
                    {serverError && (
                        <div
                            className="px-4 py-3 rounded-xl text-sm"
                            style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                        >
                            {serverError}
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                Email address
                            </label>
                            <input
                                id="login-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                {...register('email')}
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                style={{
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--foreground)',
                                }}
                                onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                            />
                            {errors.email && (
                                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                Password
                            </label>
                            <input
                                id="login-password"
                                type="password"
                                autoComplete="current-password"
                                placeholder="••••••••"
                                {...register('password')}
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                style={{
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--foreground)',
                                }}
                                onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                            />
                            {errors.password && (
                                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        <button
                            id="login-submit"
                            type="submit"
                            disabled={login.isPending}
                            className="w-full py-3 rounded-xl text-sm font-semibold transition-all mt-2"
                            style={{
                                background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                color: 'white',
                                opacity: login.isPending ? 0.7 : 1,
                            }}
                        >
                            {login.isPending ? 'Signing in…' : 'Sign In'}
                        </button>
                    </form>

                    <p className="text-sm text-center" style={{ color: 'var(--muted)' }}>
                        Don&apos;t have an account?{' '}
                        <Link href="/register" className="font-medium" style={{ color: 'var(--brand-400)' }}>
                            Create one
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
