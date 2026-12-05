'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, RegisterInput } from '@/lib/validations/auth.schema';
import { useRegister } from '@/hooks/useAuth';
import Link from 'next/link';
import { AxiosError } from 'axios';

export default function RegisterPage() {
    const reg = useRegister();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

    const onSubmit = (data: RegisterInput) => reg.mutate(data);

    const serverError =
        reg.error instanceof AxiosError
            ? (reg.error.response?.data as { message?: string })?.message
            : null;

    return (
        <div
            className="min-h-screen flex items-center justify-center px-4"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, var(--background) 70%)' }}
        >
            <div className="w-full max-w-md animate-fade-in">
                <div className="text-center mb-8">
                    <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4"
                        style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))' }}
                    >
                        📡
                    </div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
                        Create your account
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                        Start tracking your devices with consent
                    </p>
                </div>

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
                        {[
                            { id: 'reg-name', label: 'Full name', key: 'name', type: 'text', placeholder: 'Jane Smith', autocomplete: 'name' },
                            { id: 'reg-email', label: 'Email address', key: 'email', type: 'email', placeholder: 'jane@example.com', autocomplete: 'email' },
                            { id: 'reg-password', label: 'Password', key: 'password', type: 'password', placeholder: '••••••••', autocomplete: 'new-password' },
                        ].map((field) => (
                            <div key={field.key} className="space-y-1.5">
                                <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                    {field.label}
                                </label>
                                <input
                                    id={field.id}
                                    type={field.type}
                                    autoComplete={field.autocomplete}
                                    placeholder={field.placeholder}
                                    {...register(field.key as keyof RegisterInput)}
                                    className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                    style={{
                                        background: 'var(--surface-2)',
                                        border: '1px solid var(--border)',
                                        color: 'var(--foreground)',
                                    }}
                                    onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                    onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                                />
                                {errors[field.key as keyof RegisterInput] && (
                                    <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                        {errors[field.key as keyof RegisterInput]?.message}
                                    </p>
                                )}
                            </div>
                        ))}

                        <button
                            id="register-submit"
                            type="submit"
                            disabled={reg.isPending}
                            className="w-full py-3 rounded-xl text-sm font-semibold transition-all mt-2"
                            style={{
                                background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                color: 'white',
                                opacity: reg.isPending ? 0.7 : 1,
                            }}
                        >
                            {reg.isPending ? 'Creating account…' : 'Create Account'}
                        </button>
                    </form>

                    <p className="text-sm text-center" style={{ color: 'var(--muted)' }}>
                        Already have an account?{' '}
                        <Link href="/login" className="font-medium" style={{ color: 'var(--brand-400)' }}>
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
