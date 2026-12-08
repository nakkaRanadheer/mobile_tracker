'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    ExternalLink,
    Send,
    Smartphone,
    User as UserIcon,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { useMe } from '@/hooks/useAuth';
import { userApi, phoneApi } from '@/lib/api/services';
import { useSendOtp, useVerifyOtp } from '@/hooks/usePhoneTrack';
import { QrCodeBox } from '@/components/shared/QrCodeBox';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

interface ProfileFormValues {
    name: string;
}

type OtpStep = 'idle' | 'sending' | 'awaiting_code' | 'verifying' | 'done';

export default function ProfilePage() {
    const { data: user, error: meError, refetch: refetchMe } = useMe();
    const qc = useQueryClient();
    const [saved, setSaved] = useState(false);

    // Name form
    const {
        register,
        handleSubmit,
        formState: { errors: nameErrors },
    } = useForm<ProfileFormValues>({
        values: { name: user?.name ?? '' },
    });

    const update = useMutation({
        mutationFn: (data: { name: string }) => userApi.updateProfile(data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['me'] });
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        },
    });

    // Phone OTP flow
    const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
    const phone = phoneDraft ?? user?.phone ?? '';
    const [otpCode, setOtpCode] = useState('');
    const [otpStep, setOtpStep] = useState<OtpStep>('idle');
    const [otpError, setOtpError] = useState('');

    // Free Telegram verification flow
    const [tgToken, setTgToken] = useState('');
    const [tgBotUrl, setTgBotUrl] = useState('');
    const [tgStatus, setTgStatus] = useState<'idle' | 'starting' | 'waiting' | 'verified' | 'unconfigured'>('idle');
    const [tgError, setTgError] = useState('');

    const sendOtp = useSendOtp();
    const verifyOtp = useVerifyOtp();

    const handleStartTelegram = async () => {
        setTgError('');
        setTgStatus('starting');
        try {
            const res = await phoneApi.startTelegram(phone.trim() || undefined);
            const data = res.data.data;
            if (!data.configured) {
                setTgStatus('unconfigured');
                return;
            }
            setTgToken(data.token);
            setTgBotUrl(data.botUrl);
            setTgStatus('waiting');
        } catch (e: unknown) {
            setTgError(getErrorMessage(e, 'Could not start Telegram verification'));
            setTgStatus('idle');
        }
    };

    useEffect(() => {
        if (tgStatus !== 'waiting' || !tgToken) return;
        let consecutiveErrors = 0;
        const id = setInterval(async () => {
            try {
                const res = await phoneApi.telegramStatus(tgToken);
                consecutiveErrors = 0;
                const status = res.data.data;
                if (status.status === 'verified') {
                    setTgStatus('verified');
                    if (status.phone) setPhoneDraft(status.phone);
                    await qc.invalidateQueries({ queryKey: ['me'] });
                    clearInterval(id);
                } else if (status.status === 'expired') {
                    setTgError('Telegram verification link expired. Please try again.');
                    setTgStatus('idle');
                    clearInterval(id);
                }
            } catch (e: unknown) {
                consecutiveErrors += 1;
                if (consecutiveErrors >= 5) {
                    setTgError(getErrorMessage(e, 'Lost connection while checking Telegram status. Please try again.'));
                    setTgStatus('idle');
                    clearInterval(id);
                }
            }
        }, 2500);
        return () => clearInterval(id);
    }, [tgStatus, tgToken, qc]);

    const handleSendOtp = async () => {
        if (!phone.trim()) return;
        setOtpError('');
        setOtpStep('sending');
        try {
            const result = await sendOtp.mutateAsync(phone.trim());
            if (result?.devCode) {
                setOtpCode(result.devCode);
            }
            setOtpStep('awaiting_code');
        } catch (e: unknown) {
            setOtpError(getErrorMessage(e, 'Failed to send OTP'));
            setOtpStep('idle');
        }
    };

    const handleVerifyOtp = async () => {
        if (!otpCode.trim()) return;
        setOtpError('');
        setOtpStep('verifying');
        try {
            await verifyOtp.mutateAsync({ phone: phone.trim(), code: otpCode.trim() });
            await qc.invalidateQueries({ queryKey: ['me'] });
            setOtpStep('done');
        } catch (e: unknown) {
            setOtpError(getErrorMessage(e, 'Verification failed'));
            setOtpStep('awaiting_code');
        }
    };

    const initials = user?.name
        ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
        : '?';

    const isVerified = user?.phoneVerified;

    return (
        <>
            <Header title="Profile" subtitle="Manage your account details & phone verification" />
            <div className="flex-1 overflow-y-auto p-6">
                {meError ? (
                    <div className="max-w-xl mx-auto app-card p-6">
                        <ErrorFallback
                            message={getErrorMessage(meError, 'Failed to load profile.')}
                            onRetry={() => refetchMe()}
                        />
                    </div>
                ) : (
                    <div className="max-w-xl mx-auto space-y-6">
                        {/* Avatar card */}
                        <div className="app-card p-6 flex items-center gap-5">
                            <div
                                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0 text-white shadow-md"
                                style={{
                                    background: 'linear-gradient(135deg, var(--blue-600), var(--orange-500))',
                                }}
                            >
                                {initials}
                            </div>
                            <div>
                                <p className="font-bold text-lg text-slate-900">
                                    {user?.name ?? '—'}
                                </p>
                                <p className="text-sm text-slate-500">{user?.email ?? '—'}</p>
                                <span
                                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full mt-1.5 inline-block capitalize bg-blue-50 text-blue-700 border border-blue-100"
                                >
                                    {user?.role ?? 'user'}
                                </span>
                            </div>
                        </div>

                        {/* Name form */}
                        <form
                            onSubmit={handleSubmit((d) => update.mutate(d))}
                            className="app-card p-6 space-y-4"
                        >
                            <div className="flex items-center gap-2">
                                <UserIcon className="w-4 h-4 text-blue-600" />
                                <h2 className="font-bold text-slate-900">Edit Name</h2>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700 block">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    {...register('name', {
                                        required: 'Name is required',
                                        minLength: { value: 2, message: 'Name must be at least 2 characters' },
                                        maxLength: { value: 80, message: 'Name must be under 80 characters' },
                                    })}
                                    className="input-field px-4 py-3 text-sm"
                                />
                                {nameErrors.name && (
                                    <p className="text-xs text-red-600">{nameErrors.name.message}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    type="submit"
                                    disabled={update.isPending}
                                    className="px-5 py-2.5 text-sm btn-primary"
                                >
                                    {update.isPending ? 'Saving…' : 'Save Name'}
                                </button>
                                {saved && (
                                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
                                        <Check className="w-4 h-4" />
                                        Saved!
                                    </span>
                                )}
                            </div>
                            {update.error && (
                                <p className="text-xs flex items-center gap-1.5 text-red-600">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {getErrorMessage(update.error, 'Could not update name.')}
                                </p>
                            )}
                        </form>

                        {/* Phone verification card */}
                        <div className="app-card p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Smartphone className="w-4 h-4 text-orange-500" />
                                    <h2 className="font-bold text-slate-900">Phone Number</h2>
                                </div>
                                {isVerified && (
                                    <span
                                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold"
                                        style={{ background: 'var(--success-surface)', color: 'var(--success)' }}
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Verified
                                    </span>
                                )}
                            </div>

                            <p className="text-xs text-slate-500 leading-relaxed">
                                Verifying your phone number makes your device discoverable via{' '}
                                <strong className="text-slate-700">Track by Phone</strong> — only when consent is also granted on your device.
                            </p>

                            {/* Phone input */}
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700 block">
                                    Mobile Number (E.164)
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => {
                                            setPhoneDraft(e.target.value);
                                            setOtpStep('idle');
                                            setOtpError('');
                                        }}
                                        placeholder="+919876543210"
                                        disabled={otpStep === 'awaiting_code' || otpStep === 'verifying'}
                                        className="input-field flex-1 px-4 py-3 text-sm"
                                    />
                                    {otpStep === 'idle' || otpStep === 'done' ? (
                                        <button
                                            type="button"
                                            onClick={handleSendOtp}
                                            disabled={!phone.trim()}
                                            className="px-4 py-2.5 text-sm whitespace-nowrap btn-secondary"
                                        >
                                            Send OTP
                                        </button>
                                    ) : otpStep === 'sending' ? (
                                        <span className="px-4 py-3 text-sm text-slate-500">
                                            Sending…
                                        </span>
                                    ) : null}
                                </div>
                            </div>

                            {/* OTP code input */}
                            {otpStep === 'awaiting_code' && (
                                <div className="space-y-2.5 animate-fade-in p-4 rounded-xl bg-blue-50 border border-blue-100">
                                    <p className="text-xs text-slate-700">
                                        OTP sent to <strong>{phone}</strong>.{' '}
                                        {otpCode
                                            ? <span className="font-semibold text-emerald-700">Auto-filled in dev mode</span>
                                            : 'Check your server console in development mode.'}
                                    </p>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={otpCode}
                                            onChange={(e) => setOtpCode(e.target.value)}
                                            placeholder="6-digit code"
                                            maxLength={6}
                                            className="input-field flex-1 px-4 py-2.5 text-sm tracking-widest font-mono"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleVerifyOtp}
                                            disabled={otpCode.length !== 6}
                                            className="px-4 py-2.5 text-sm btn-primary"
                                        >
                                            Verify
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setOtpStep('idle'); setOtpCode(''); }}
                                        className="text-xs underline text-blue-700 cursor-pointer"
                                    >
                                        Change number / resend
                                    </button>
                                </div>
                            )}

                            {otpStep === 'verifying' && (
                                <p className="text-sm animate-pulse text-slate-500">Verifying…</p>
                            )}

                            {otpStep === 'done' && (
                                <p className="text-sm animate-fade-in font-medium text-emerald-600 flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4" />
                                    Phone number verified! You are now discoverable via Track by Phone.
                                </p>
                            )}

                            {otpError && (
                                <p className="text-sm text-red-600 flex items-center gap-1.5">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    {otpError}
                                </p>
                            )}

                            {/* Free-for-lifetime Telegram verification */}
                            <div className="pt-4 border-t border-slate-100 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                                            <Send className="w-3.5 h-3.5 text-blue-600" />
                                            Free Verification via Telegram ($0 forever)
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Verify your real phone number with zero SMS fees using a Telegram bot.
                                        </p>
                                    </div>
                                    {tgStatus !== 'waiting' && (
                                        <button
                                            type="button"
                                            onClick={handleStartTelegram}
                                            disabled={tgStatus === 'starting'}
                                            className="px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 btn-secondary"
                                        >
                                            {tgStatus === 'starting' ? 'Preparing…' : 'Verify via Telegram'}
                                        </button>
                                    )}
                                </div>

                                {tgStatus === 'waiting' && tgBotUrl && (
                                    <div className="p-4 rounded-xl space-y-3 animate-fade-in bg-slate-50 border border-slate-200">
                                        <p className="text-xs text-slate-700 leading-relaxed">
                                            1. Open the bot link below (or scan QR on your phone).<br />
                                            2. Tap <strong>Start</strong>, then tap <strong>Share My Phone Number</strong>.
                                        </p>
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <a
                                                href={tgBotUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold btn-secondary"
                                            >
                                                Open Telegram Bot
                                                <ExternalLink className="w-3.5 h-3.5" />
                                            </a>
                                            <span className="text-xs animate-pulse text-slate-500">
                                                Waiting for confirmation…
                                            </span>
                                        </div>
                                        <QrCodeBox value={tgBotUrl} size={136} caption="Scan to verify on phone" />
                                    </div>
                                )}

                                {tgStatus === 'verified' && (
                                    <p className="text-sm animate-fade-in font-medium text-emerald-600 flex items-center gap-1.5">
                                        <CheckCircle2 className="w-4 h-4" />
                                        Verified via Telegram! Your number is now active for Track by Phone.
                                    </p>
                                )}

                                {tgStatus === 'unconfigured' && (
                                    <div className="p-3.5 rounded-xl text-xs space-y-1 bg-slate-50 text-slate-600 border border-slate-200">
                                        <p className="font-semibold text-slate-900">Telegram Bot not configured yet</p>
                                        <p>
                                            Create a free bot via <code className="font-mono">@BotFather</code> on Telegram, add <code className="font-mono">TELEGRAM_BOT_TOKEN</code> &amp;{' '}
                                            <code className="font-mono">TELEGRAM_BOT_USERNAME</code> to <code className="font-mono">.env.local</code>, and set its webhook to{' '}
                                            <code className="font-mono">/api/phone/telegram/webhook</code>.
                                        </p>
                                    </div>
                                )}

                                {tgError && (
                                    <p className="text-xs text-red-600 flex items-center gap-1.5">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                        {tgError}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Account read-only info */}
                        <div className="app-card p-6 space-y-2">
                            <h2 className="font-bold text-slate-900 mb-3">Account Details</h2>
                            <div className="flex items-center justify-between py-2.5 border-b border-slate-100">
                                <span className="text-sm text-slate-500">Email</span>
                                <span className="text-sm font-semibold text-slate-900">
                                    {user?.email ?? '—'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between py-2.5">
                                <span className="text-sm text-slate-500">Phone Verified</span>
                                <span
                                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                                    style={
                                        isVerified
                                            ? { background: 'var(--success-surface)', color: 'var(--success)' }
                                            : { background: 'var(--surface-2)', color: 'var(--muted)' }
                                    }
                                >
                                    {isVerified ? 'Verified' : 'Not verified'}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
