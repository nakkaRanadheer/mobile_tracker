'use client';
import { Header } from '@/components/layout/Header';
import { useCreateDevice, useSetConsent } from '@/hooks/useDevices';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createDeviceSchema, CreateDeviceInput } from '@/lib/validations/device.schema';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
    AlertTriangle,
    Check,
    CheckCircle2,
    Copy,
    MapPin,
    Share2,
    Smartphone,
} from 'lucide-react';
import { IDevice } from '@/lib/types/device.types';
import { QrCodeBox } from '@/components/shared/QrCodeBox';
import { PlatformIcon } from '@/components/shared/PlatformBadge';
import { useOrigin } from '@/hooks/useOrigin';
import { copyTextSafely, getErrorMessage } from '@/lib/utils/errorMessage';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

const PLATFORMS: { value: CreateDeviceInput['platform']; label: string; desc: string }[] = [
    { value: 'ios', label: 'iOS / iPhone', desc: 'Apple devices' },
    { value: 'android', label: 'Android', desc: 'Google Android devices' },
    { value: 'web', label: 'Web Browser', desc: 'Any browser-based client' },
    { value: 'other', label: 'Other', desc: 'Custom or unknown platform' },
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
                <Header title="Device Added" subtitle="Copy your device token or share link before leaving" />
                <div className="flex-1 overflow-y-auto flex items-center justify-center p-6">
                    <div className="app-card p-8 max-w-md w-full space-y-5 animate-fade-in">
                        <div className="text-center space-y-2">
                            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-emerald-50 border border-emerald-200 text-emerald-600">
                                <CheckCircle2 className="w-7 h-7" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">
                                Device registered!
                            </h2>
                            <p className="text-sm text-slate-500">
                                Copy your device token now. It will not be shown again.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-600 block">
                                Device Token (Bearer token for location push)
                            </label>
                            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                <code className="flex-1 text-xs break-all font-mono text-emerald-700">
                                    {createdDevice.token}
                                </code>
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold btn-outline"
                                >
                                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>

                        <div className="p-3 rounded-xl text-xs bg-blue-50 border border-blue-100 text-blue-800">
                            Use this token as a <strong>Bearer token</strong> in the{' '}
                            <code className="font-mono">Authorization</code> header when calling{' '}
                            <code className="font-mono">POST /api/location/push</code> from your device.
                        </div>

                        {/* Consent toggle */}
                        <div
                            className="flex items-center justify-between gap-3 p-3.5 rounded-xl text-xs border"
                            style={{
                                background: createdDevice.consentGranted ? 'var(--success-surface)' : 'var(--orange-50)',
                                borderColor: createdDevice.consentGranted ? '#a7f3d0' : 'var(--orange-200)',
                                color: createdDevice.consentGranted ? 'var(--success)' : 'var(--orange-700)',
                            }}
                        >
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                                {createdDevice.consentGranted ? (
                                    <>
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        Location sharing consent enabled
                                    </>
                                ) : (
                                    <>
                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                        Consent is OFF — enable to accept GPS pushes
                                    </>
                                )}
                            </span>
                            <button
                                type="button"
                                onClick={handleEnableConsent}
                                disabled={setConsent.isPending}
                                className="px-3 py-1.5 rounded-lg font-semibold shrink-0 cursor-pointer"
                                style={{
                                    background: createdDevice.consentGranted ? 'white' : 'var(--orange-500)',
                                    color: createdDevice.consentGranted ? 'var(--slate-700, #334155)' : 'white',
                                    border: createdDevice.consentGranted ? '1px solid var(--border-strong)' : 'none',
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
                            <p className="text-xs text-red-600">
                                {getErrorMessage(setConsent.error, 'Failed to update consent.')}
                            </p>
                        )}

                        {/* Share GPS link */}
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                                <Share2 className="w-3.5 h-3.5 text-blue-600" />
                                Share GPS Link (send to target device)
                            </label>
                            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                <code className="flex-1 text-xs break-all font-mono text-blue-700">
                                    {shareUrl}
                                </code>
                                <button
                                    type="button"
                                    onClick={handleCopyShare}
                                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold btn-outline"
                                >
                                    {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copiedShare ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                            <p className="text-xs text-slate-500">
                                Open or scan this link on the target device. The browser will request GPS permission and start pushing live location automatically.
                            </p>
                            <div className="pt-2">
                                <QrCodeBox value={shareUrl} size={150} caption="Scan to share live GPS" />
                            </div>
                        </div>

                        {copyError && (
                            <p className="text-xs text-amber-700">{copyError}</p>
                        )}

                        <div className="flex gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => router.push('/devices')}
                                className="flex-1 py-3 text-sm btn-outline"
                            >
                                View All Devices
                            </button>
                            <button
                                type="button"
                                onClick={() => router.push('/tracking')}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 text-sm btn-primary"
                            >
                                <MapPin className="w-4 h-4" />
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
            <div className="flex-1 overflow-y-auto flex items-center justify-center p-6">
                <div className="app-card p-8 max-w-md w-full space-y-6 animate-fade-in">
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                            <Smartphone className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">Device Details</h2>
                            <p className="text-xs text-slate-500">Create a unique token &amp; live GPS link</p>
                        </div>
                    </div>

                    {serverError && (
                        <div
                            className="px-4 py-3 rounded-xl text-sm border border-red-200"
                            style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                        >
                            {serverError}
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 block">
                                Device Name
                            </label>
                            <input
                                id="device-name"
                                type="text"
                                placeholder="My iPhone 15"
                                {...register('name')}
                                className="input-field px-4 py-3 text-sm"
                            />
                            {errors.name && (
                                <p className="text-xs text-red-600">{errors.name.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 block">
                                Platform
                            </label>
                            <div className="grid grid-cols-2 gap-2.5">
                                {PLATFORMS.map((p) => {
                                    const isSelected = selectedPlatform === p.value;
                                    return (
                                        <label
                                            key={p.value}
                                            className="flex flex-col gap-1.5 p-3.5 rounded-xl cursor-pointer transition-all border"
                                            style={{
                                                background: isSelected ? 'var(--blue-50)' : 'var(--surface)',
                                                borderColor: isSelected ? 'var(--blue-600)' : 'var(--border)',
                                                boxShadow: isSelected ? '0 0 0 2px rgba(37, 99, 235, 0.12)' : 'none',
                                            }}
                                        >
                                            <input
                                                type="radio"
                                                value={p.value}
                                                {...register('platform')}
                                                className="sr-only"
                                            />
                                            <div className="flex items-center gap-2">
                                                <span style={{ color: isSelected ? 'var(--blue-600)' : 'var(--muted)' }}>
                                                    <PlatformIcon platform={p.value} className="w-4 h-4" />
                                                </span>
                                                <span className="text-sm font-semibold text-slate-900">
                                                    {p.label}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500">
                                                {p.desc}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <button
                            id="create-device-submit"
                            type="submit"
                            disabled={createDevice.isPending}
                            className="w-full py-3 text-sm btn-primary"
                        >
                            {createDevice.isPending ? 'Registering…' : 'Register Device'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
