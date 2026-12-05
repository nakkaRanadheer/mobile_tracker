'use client';
import { Header } from '@/components/layout/Header';
import { useCreateDevice, useSetConsent } from '@/hooks/useDevices';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createDeviceSchema, CreateDeviceInput } from '@/lib/validations/device.schema';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IDevice } from '@/lib/types/device.types';
import { QrCodeBox } from '@/components/shared/QrCodeBox';
import { useOrigin } from '@/hooks/useOrigin';
import { copyTextSafely, getErrorMessage } from '@/lib/utils/errorMessage';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';


const PLATFORMS: { value: CreateDeviceInput['platform']; label: string; desc: string }[] = [
    { value: 'ios', label: '🍎 iOS / iPhone', desc: 'Apple devices' },
    { value: 'android', label: '🤖 Android', desc: 'Google Android devices' },
    { value: 'web', label: '🌐 Web Browser', desc: 'Any browser-based client' },
    { value: 'other', label: '📱 Other', desc: 'Custom or unknown platform' },
];

export default function AddDevicePage() {
    const router = useRouter();
    const createDevice = useCreateDevice();
    const setConsent = useSetConsent();
    const [createdDevice, setCreatedDevice] = useState<IDevice | null>(null);
    const [copied, setCopied] = useState(false);
    const [copiedShare, setCopiedShare] = useState(false);
    const [copyError, setCopyError] = useState('');
    const origin = useOrigin(APP_URL);
    const liveOrigin =
        origin && (!origin.includes('localhost') || APP_URL.includes('localhost'))
            ? origin
            : APP_URL;

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<CreateDeviceInput>({
        resolver: zodResolver(createDeviceSchema),
        defaultValues: { platform: 'other' },
    });

    const selectedPlatform = useWatch({ control, name: 'platform' });

    const onSubmit = async (data: CreateDeviceInput) => {
        try {
            const res = await createDevice.mutateAsync(data);
            setCreatedDevice(res.data.data as IDevice);
        } catch {
            /* handled via createDevice.error */
        }
    };

    const serverError = createDevice.error
        ? getErrorMessage(createDevice.error, 'Could not register device.')
        : null;

    const handleCopy = async () => {
        if (!createdDevice?.token) return;
        setCopyError('');
        if (await copyTextSafely(createdDevice.token)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } else {
            setCopyError('Clipboard access blocked. Please select and copy the text manually.');
        }
    };

    const shareUrl = createdDevice?.token
        ? `${liveOrigin}/share?token=${createdDevice.token}`
        : '';

    const handleEnableConsent = async () => {
        if (!createdDevice) return;
        try {
            const res = await setConsent.mutateAsync({
                deviceId: createdDevice._id,
                granted: !createdDevice.consentGranted,
            });
            if (res.data.data) {
                setCreatedDevice(res.data.data as IDevice);
            }
        } catch {
            /* handled via setConsent.error */
        }
    };

    const handleCopyShare = async () => {
        if (!shareUrl) return;
        setCopyError('');
        if (await copyTextSafely(shareUrl)) {
            setCopiedShare(true);
            setTimeout(() => setCopiedShare(false), 2000);
        } else {
            setCopyError('Clipboard access blocked. Please select and copy the link manually.');
        }
    };

    if (createdDevice) {
        return (
            <>
                <Header title="Device Added" subtitle="Copy your device token before leaving" />
                <div className="flex-1 flex items-center justify-center p-6">
                    <div className="glass-card p-8 max-w-md w-full space-y-6 animate-fade-in">
                        <div className="text-center">
                            <div className="text-4xl mb-3">🎉</div>
                            <h2 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
                                Device registered!
                            </h2>
                            <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                                Copy your device token now. It will not be shown again.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                                Device Token (Bearer token for location push)
                            </label>
                            <div
                                className="flex items-center gap-2 p-3 rounded-xl"
                                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                            >
                                <code
                                    className="flex-1 text-xs break-all"
                                    style={{ color: 'var(--success)' }}
                                >
                                    {createdDevice.token}
                                </code>
                                <button
                                    onClick={handleCopy}
                                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium"
                                    style={{ background: 'var(--surface-3)', color: 'var(--foreground)' }}
                                >
                                    {copied ? '✓ Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>

                        <div
                            className="p-3 rounded-xl text-xs"
                            style={{ background: 'var(--success-surface)', color: 'var(--success)' }}
                        >
                            Use this token as a <strong>Bearer token</strong> in the{' '}
                            <code>Authorization</code> header when calling{' '}
                            <code>POST /api/location/push</code> from your device.
                        </div>

                        {/* Consent toggle */}
                        <div
                            className="flex items-center justify-between gap-3 p-3 rounded-xl text-xs"
                            style={{
                                background: createdDevice.consentGranted ? 'var(--success-surface)' : 'rgba(245, 158, 11, 0.12)',
                                border: `1px solid ${createdDevice.consentGranted ? 'rgba(34, 211, 160, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
                                color: createdDevice.consentGranted ? 'var(--success)' : 'var(--warning)',
                            }}
                        >
                            <span>
                                {createdDevice.consentGranted
                                    ? '✅ Location sharing consent enabled'
                                    : '⚠ Consent is OFF — enable to accept GPS pushes'}
                            </span>
                            <button
                                type="button"
                                onClick={handleEnableConsent}
                                disabled={setConsent.isPending}
                                className="px-3 py-1.5 rounded-lg font-semibold shrink-0"
                                style={{
                                    background: createdDevice.consentGranted ? 'var(--surface-3)' : 'var(--brand-500)',
                                    color: 'white',
                                }}
                            >
                                {setConsent.isPending
                                    ? 'Saving…'
                                    : createdDevice.consentGranted
                                      ? 'Disable'
                                      : 'Enable Now'}
                            </button>
                        </div>
                        {setConsent.error && (
                            <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                ❌ {getErrorMessage(setConsent.error, 'Failed to update consent.')}
                            </p>
                        )}

                        {/* Share GPS link */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                                📤 Share GPS Link (send to target device)
                            </label>
                            <div
                                className="flex items-center gap-2 p-3 rounded-xl"
                                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                            >
                                <code className="flex-1 text-xs break-all" style={{ color: 'var(--accent)' }}>
                                    {shareUrl}
                                </code>
                                <button
                                    onClick={handleCopyShare}
                                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium"
                                    style={{ background: 'var(--surface-3)', color: 'var(--foreground)' }}
                                >
                                    {copiedShare ? '✓ Copied' : 'Copy'}
                                </button>
                            </div>
                            <p className="text-xs" style={{ color: 'var(--muted)' }}>
                                Open or scan this link on the target device. The browser will request GPS permission and start pushing live location automatically.
                            </p>
                            <div className="pt-2">
                                <QrCodeBox value={shareUrl} size={150} caption="Scan to share live GPS" />
                            </div>
                        </div>

                        {copyError && (
                            <p className="text-xs" style={{ color: 'var(--warning)' }}>
                                ⚠ {copyError}
                            </p>
                        )}
                        <div className="flex gap-3">
                            <button
                                onClick={() => router.push('/devices')}
                                className="flex-1 py-3 rounded-xl text-sm font-semibold"
                                style={{
                                    background: 'var(--surface-2)',
                                    color: 'var(--foreground)',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                View All Devices
                            </button>
                            <button
                                onClick={() => router.push('/tracking')}
                                className="flex-1 py-3 rounded-xl text-sm font-semibold"
                                style={{
                                    background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                    color: 'white',
                                }}
                            >
                                Open Map
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Header title="Add Device" subtitle="Register a new device to track" />
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="glass-card p-8 max-w-md w-full space-y-6 animate-fade-in">
                    {serverError && (
                        <div
                            className="px-4 py-3 rounded-xl text-sm"
                            style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                        >
                            {serverError}
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                Device Name
                            </label>
                            <input
                                id="device-name"
                                type="text"
                                placeholder="My iPhone 15"
                                {...register('name')}
                                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                                style={{
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    color: 'var(--foreground)',
                                }}
                                onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                            />
                            {errors.name && (
                                <p className="text-xs" style={{ color: 'var(--danger)' }}>
                                    {errors.name.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                                Platform
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {PLATFORMS.map((p) => (
                                    <label
                                        key={p.value}
                                        className="flex flex-col gap-1 p-3 rounded-xl cursor-pointer transition-all"
                                        style={{
                                            background:
                                                selectedPlatform === p.value
                                                    ? 'rgba(99,102,241,0.15)'
                                                    : 'var(--surface-2)',
                                            border: `1px solid ${selectedPlatform === p.value
                                                    ? 'rgba(99,102,241,0.5)'
                                                    : 'var(--border)'
                                                }`,
                                        }}
                                    >
                                        <input
                                            type="radio"
                                            value={p.value}
                                            {...register('platform')}
                                            className="sr-only"
                                        />
                                        <span className="text-base">{p.label}</span>
                                        <span className="text-xs" style={{ color: 'var(--muted)' }}>
                                            {p.desc}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <button
                            id="create-device-submit"
                            type="submit"
                            disabled={createDevice.isPending}
                            className="w-full py-3 rounded-xl text-sm font-semibold transition-all"
                            style={{
                                background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                                color: 'white',
                                opacity: createDevice.isPending ? 0.7 : 1,
                            }}
                        >
                            {createDevice.isPending ? 'Registering…' : 'Register Device'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
