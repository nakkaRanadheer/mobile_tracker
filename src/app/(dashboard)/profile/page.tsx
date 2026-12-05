'use client';
import { Header } from '@/components/layout/Header';
import { useMe } from '@/hooks/useAuth';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi, phoneApi } from '@/lib/api/services';
import { useSendOtp, useVerifyOtp } from '@/hooks/usePhoneTrack';
import { useEffect, useState } from 'react';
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
            // In development, the API returns the actual OTP code for easy testing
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
            <Header title="Profile" subtitle="Manage your account details" />
            <div className="flex-1 overflow-y-auto p-6">
                {meError ? (
                    <div className="max-w-xl mx-auto glass-card p-6">
                        <ErrorFallback
                            message={getErrorMessage(meError, 'Failed to load profile.')}
                            onRetry={() => refetchMe()}
                        />
                    </div>
                ) : (
                <div className="max-w-xl mx-auto space-y-6">

                    {/* Avatar card */}
                    <div className="glass-card p-6 flex items-center gap-5">
                        <div
                            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0"
                            style={{
                                background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                color: 'white',
                            }}
                        >
                            {initials}
                        </div>
                        <div>
                            <p className="font-semibold text-lg" style={{ color: 'var(--foreground)' }}>
                                {user?.name ?? '—'}
                            </p>
                            <p className="text-sm" style={{ color: 'var(--muted)' }}>{user?.email ?? '—'}</p>
                            <span
                                className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block capitalize"
                                style={{ background: 'var(--success-surface)', color: 'var(--success)' }}
                            >
                                {user?.role ?? 'user'}
                            </span>
                        </div>
                    </div>

                    {/* Name form */}
                    <form
                        onSubmit={handleSubmit((d) => update.mutate(d))}
                        className="glass-card p-6 space-y-4"
                    >
                        <h2 className="font-semibold" style={{ color: 'var(--foreground)' }}>Edit Name</h2>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                Full Name
                            </label>
                            <input
                                type="text"
                                {...register('name', {
                                    required: 'Name is required',
                                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                                    maxLength: { value: 80, message: 'Name must be under 80 characters' },
                                })}
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                style={{
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--foreground)',
                                }}
                                onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                            />
                            {nameErrors.name && (
                                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                    {nameErrors.name.message}
                                </p>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                type="submit"
                                disabled={update.isPending}
                                className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
                                style={{
                                    background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                    color: 'white',
                                    opacity: update.isPending ? 0.7 : 1,
                                }}
                            >
                                {update.isPending ? 'Saving…' : 'Save Name'}
                            </button>
                            {saved && (
                                <span className="text-sm" style={{ color: 'var(--success)' }}>✓ Saved!</span>
                            )}
                        </div>
                        {update.error && (
                            <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                ❌ {getErrorMessage(update.error, 'Could not update name.')}
                            </p>
                        )}
                    </form>

                    {/* Phone verification card */}
                    <div className="glass-card p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold" style={{ color: 'var(--foreground)' }}>
                                Phone Number
                            </h2>
                            {isVerified && (
                                <span
                                    className="text-xs px-2.5 py-1 rounded-full font-medium"
                                    style={{ background: 'var(--success-surface)', color: 'var(--success)' }}
                                >
                                    ✓ Verified
                                </span>
                            )}
                        </div>

                        <p className="text-xs" style={{ color: 'var(--muted)' }}>
                            Verifying your phone number makes your device discoverable via{' '}
                            <strong>Track by Phone</strong> — only when consent is also granted on your device.
                        </p>

                        {/* Phone input */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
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
                                    className="flex-1 px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                    style={{
                                        background: 'var(--surface-2)',
                                        border: '1px solid var(--border)',
                                        color: 'var(--foreground)',
                                    }}
                                    onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                    onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                                />
                                {otpStep === 'idle' || otpStep === 'done' ? (
                                    <button
                                        onClick={handleSendOtp}
                                        disabled={!phone.trim()}
                                        className="px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all"
                                        style={{
                                            background: 'var(--accent)',
                                            color: 'white',
                                            opacity: !phone.trim() ? 0.4 : 1,
                                        }}
                                    >
                                        Send OTP
                                    </button>
                                ) : otpStep === 'sending' ? (
                                    <span className="px-4 py-3 text-sm" style={{ color: 'var(--muted)' }}>
                                        Sending…
                                    </span>
                                ) : null}
                            </div>
                        </div>

                        {/* OTP code input */}
                        {otpStep === 'awaiting_code' && (
                            <div className="space-y-2 animate-fade-in">
                                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                                    📲 OTP sent to <strong>{phone}</strong>.{' '}
                                    {otpCode
                                        ? <span style={{ color: 'var(--success)' }}>✓ Auto-filled in dev mode</span>
                                        : 'Check your server console in development mode.'
                                    }
                                </p>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={otpCode}
                                        onChange={(e) => setOtpCode(e.target.value)}
                                        placeholder="6-digit code"
                                        maxLength={6}
                                        className="flex-1 px-4 py-3 rounded-xl text-sm outline-none tracking-widest font-mono transition-all"
                                        style={{
                                            background: 'var(--surface-2)',
                                            border: '1px solid var(--border)',
                                            color: 'var(--foreground)',
                                        }}
                                        onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                        onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                                    />
                                    <button
                                        onClick={handleVerifyOtp}
                                        disabled={otpCode.length !== 6}
                                        className="px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
                                        style={{
                                            background: 'var(--success)',
                                            color: 'white',
                                            opacity: otpCode.length !== 6 ? 0.4 : 1,
                                        }}
                                    >
                                        Verify
                                    </button>
                                </div>
                                <button
                                    onClick={() => { setOtpStep('idle'); setOtpCode(''); }}
                                    className="text-xs underline"
                                    style={{ color: 'var(--muted)' }}
                                >
                                    Change number / resend
                                </button>
                            </div>
                        )}

                        {otpStep === 'verifying' && (
                            <p className="text-sm animate-pulse" style={{ color: 'var(--muted)' }}>Verifying…</p>
                        )}

                        {otpStep === 'done' && (
                            <p className="text-sm animate-fade-in" style={{ color: 'var(--success)' }}>
                                ✅ Phone number verified! You are now discoverable via Track by Phone.
                            </p>
                        )}

                        {otpError && (
                            <p className="text-sm" style={{ color: 'var(--danger)' }}>❌ {otpError}</p>
                        )}

                        {/* Free-for-lifetime Telegram verification */}
                        <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                                        ✈ Free Verification via Telegram ($0 forever)
                                    </p>
                                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                                        Verify your real phone number with zero SMS fees using a Telegram bot.
                                    </p>
                                </div>
                                {tgStatus !== 'waiting' && (
                                    <button
                                        type="button"
                                        onClick={handleStartTelegram}
                                        disabled={tgStatus === 'starting'}
                                        className="px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all"
                                        style={{ background: '#229ED9', color: 'white' }}
                                    >
                                        {tgStatus === 'starting' ? 'Preparing…' : 'Verify via Telegram'}
                                    </button>
                                )}
                            </div>

                            {tgStatus === 'waiting' && tgBotUrl && (
                                <div className="p-4 rounded-xl space-y-3 animate-fade-in" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                                    <p className="text-xs" style={{ color: 'var(--foreground)' }}>
                                        1. Open the bot link below (or scan QR on your phone).<br />
                                        2. Tap <strong>Start</strong>, then tap <strong>Share My Phone Number</strong>.
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href={tgBotUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-4 py-2 rounded-xl text-xs font-semibold"
                                            style={{ background: '#229ED9', color: 'white' }}
                                        >
                                            Open Telegram Bot ↗
                                        </a>
                                        <span className="text-xs animate-pulse" style={{ color: 'var(--muted)' }}>
                                            Waiting for confirmation…
                                        </span>
                                    </div>
                                    <QrCodeBox value={tgBotUrl} size={136} caption="Scan to verify on phone" />
                                </div>
                            )}

                            {tgStatus === 'verified' && (
                                <p className="text-sm animate-fade-in" style={{ color: 'var(--success)' }}>
                                    ✅ Verified via Telegram! Your number is now active for Track by Phone.
                                </p>
                            )}

                            {tgStatus === 'unconfigured' && (
                                <div className="p-3 rounded-xl text-xs space-y-1" style={{ background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--border)' }}>
                                    <p className="font-semibold" style={{ color: 'var(--foreground)' }}>Telegram Bot not configured yet</p>
                                    <p>
                                        Create a free bot via <code>@BotFather</code> on Telegram, add <code>TELEGRAM_BOT_TOKEN</code> &amp;{' '}
                                        <code>TELEGRAM_BOT_USERNAME</code> to <code>.env.local</code>, and set its webhook to{' '}
                                        <code>/api/phone/telegram/webhook</code>.
                                    </p>
                                </div>
                            )}

                            {tgError && (
                                <p className="text-xs" style={{ color: 'var(--danger)' }}>❌ {tgError}</p>
                            )}
                        </div>
                    </div>

                    {/* Account read-only info */}
                    <div className="glass-card p-6 space-y-2">
                        <h2 className="font-semibold mb-3" style={{ color: 'var(--foreground)' }}>Account Details</h2>
                        <div
                            className="flex items-center justify-between py-2 border-b"
                            style={{ borderColor: 'var(--border)' }}
                        >
                            <span className="text-sm" style={{ color: 'var(--muted)' }}>Email</span>
                            <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                                {user?.email ?? '—'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-2">
                            <span className="text-sm" style={{ color: 'var(--muted)' }}>Phone Verified</span>
                            <span
                                className="text-xs px-2 py-0.5 rounded-full"
                                style={
                                    isVerified
                                        ? { background: 'var(--success-surface)', color: 'var(--success)' }
                                        : { background: 'var(--surface-3)', color: 'var(--muted)' }
                                }
                            >
                                {isVerified ? '✓ Verified' : 'Not verified'}
                            </span>
                        </div>
                    </div>
                </div>
                )}
            </div>
        </>
    );
}
