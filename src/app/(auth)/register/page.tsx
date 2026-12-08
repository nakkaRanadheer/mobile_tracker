'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, RegisterInput } from '@/lib/validations/auth.schema';
import { useRegister } from '@/hooks/useAuth';
import Link from 'next/link';
import { Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { getErrorMessage } from '@/lib/utils/errorMessage';
import { BrandMark } from '@/components/shared/BrandMark';

export default function RegisterPage() {
    const reg = useRegister();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

    const onSubmit = (data: RegisterInput) => reg.mutate(data);

    const serverError = reg.error
        ? getErrorMessage(reg.error, 'Registration failed. Please try again.')
        : null;

    const fields: Array<{
        id: string;
        label: string;
        key: keyof RegisterInput;
        type: string;
        placeholder: string;
        autocomplete: string;
        icon: typeof User;
    }> = [
        { id: 'reg-name', label: 'Full name', key: 'name', type: 'text', placeholder: 'Jane Smith', autocomplete: 'name', icon: User },
        { id: 'reg-email', label: 'Email address', key: 'email', type: 'email', placeholder: 'jane@example.com', autocomplete: 'email', icon: Mail },
        { id: 'reg-password', label: 'Password', key: 'password', type: 'password', placeholder: '••••••••', autocomplete: 'new-password', icon: Lock },
    ];

    return (
        <div
            className="min-h-screen flex items-center justify-center px-4 py-10"
            style={{
                background:
                    'radial-gradient(circle at 15% 15%, rgba(37, 99, 235, 0.12) 0%, transparent 45%), radial-gradient(circle at 85% 20%, rgba(249, 115, 22, 0.12) 0%, transparent 45%), var(--background)',
            }}
        >
            <div className="w-full max-w-md animate-fade-in">
                <div className="text-center mb-7">
                    <div className="flex justify-center mb-4">
                        <BrandMark size="lg" showLabel={false} />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Create your account
                    </h1>
                    <p className="text-sm mt-1 text-slate-500">
                        Start tracking your devices with explicit consent
                    </p>
                </div>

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
                        {fields.map((field) => {
                            const Icon = field.icon;
                            return (
                                <div key={field.key} className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700 block">
                                        {field.label}
                                    </label>
                                    <div className="relative">
                                        <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            id={field.id}
                                            type={field.type}
                                            autoComplete={field.autocomplete}
                                            placeholder={field.placeholder}
                                            {...register(field.key)}
                                            className="input-field pl-10 pr-4 py-3 text-sm"
                                        />
                                    </div>
                                    {errors[field.key] && (
                                        <p className="text-xs text-red-600">
                                            {errors[field.key]?.message}
                                        </p>
                                    )}
                                </div>
                            );
                        })}

                        <button
                            id="register-submit"
                            type="submit"
                            disabled={reg.isPending}
                            className="w-full py-3 text-sm btn-primary mt-2"
                        >
                            {reg.isPending ? 'Creating account…' : 'Create Account'}
                        </button>
                    </form>

                    <div className="flex items-center justify-center gap-2 pt-2 text-xs text-slate-500">
                        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Consent required before any location is stored</span>
                    </div>

                    <p className="text-sm text-center text-slate-500 pt-1 border-t border-slate-100">
                        Already have an account?{' '}
                        <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-700">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
