'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginInput } from '@/lib/validations/auth.schema';
import { useLogin } from '@/hooks/useAuth';
import Link from 'next/link';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { BrandMark } from '@/components/shared/BrandMark';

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
            className="min-h-screen flex items-center justify-center px-4 py-10"
            style={{
                background:
                    'radial-gradient(circle at 15% 15%, rgba(37, 99, 235, 0.12) 0%, transparent 45%), radial-gradient(circle at 85% 20%, rgba(249, 115, 22, 0.12) 0%, transparent 45%), var(--background)',
            }}
        >
            <div className="w-full max-w-md animate-fade-in">
                {/* Logo */}
                <div className="text-center mb-7">
                    <div className="flex justify-center mb-4">
                        <BrandMark size="lg" showLabel={false} />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Welcome back
                    </h1>
                    <p className="text-sm mt-1 text-slate-500">
                        Sign in to your{' '}
                        <span className="font-semibold text-blue-600">Mobile</span>
                        <span className="font-semibold text-orange-500">Tracker</span> account
                    </p>
                </div>

                {/* Card */}
                <div className="app-card p-8 space-y-5 relative overflow-hidden">
                    <div
                        className="absolute top-0 inset-x-0 h-1"
                        style={{
                            background: 'linear-gradient(90deg, var(--blue-600), var(--orange-500))',
                        }}
                    />

                    {serverError && (
                        <div
                            className="px-4 py-3 rounded-xl text-sm border border-red-200"
                            style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                        >
                            {serverError}
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 block">
                                Email address
                            </label>
                            <div className="relative">
                                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    id="login-email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    {...register('email')}
                                    className="input-field pl-10 pr-4 py-3 text-sm"
                                />
                            </div>
                            {errors.email && (
                                <p className="text-xs text-red-600">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 block">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    id="login-password"
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    {...register('password')}
                                    className="input-field pl-10 pr-4 py-3 text-sm"
                                />
                            </div>
                            {errors.password && (
                                <p className="text-xs text-red-600">{errors.password.message}</p>
                            )}
                        </div>

                        <button
                            id="login-submit"
                            type="submit"
                            disabled={login.isPending}
                            className="w-full py-3 text-sm btn-primary mt-2"
                        >
                            {login.isPending ? 'Signing in…' : 'Sign In'}
                        </button>
                    </form>

                    <div className="flex items-center justify-center gap-2 pt-2 text-xs text-slate-500">
                        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Privacy-first, consent-protected tracking</span>
                    </div>

                    <p className="text-sm text-center text-slate-500 pt-1 border-t border-slate-100">
                        Don&apos;t have an account?{' '}
                        <Link href="/register" className="font-semibold text-blue-600 hover:text-blue-700">
                            Create one
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
