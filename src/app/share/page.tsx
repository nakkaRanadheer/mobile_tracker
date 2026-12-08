'use client';
/**
 * /share?token=<device-bearer-token>
 *
 * The device owner opens this URL on their phone.
 * Checks device token & consent status, requests GPS permission + Screen Wake Lock,
 * falls back from high-accuracy GPS to standard Wi-Fi/cell geolocation if needed,
 * and pushes live coordinates to POST /api/location/push every 5 seconds.
 */

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
    AlertTriangle,
    ExternalLink,
    Globe,
    MapPin,
    Play,
    Radio,
    ShieldCheck,
    Square,
    Sun,
    XCircle,
} from 'lucide-react';
import { googleMapsPinUrl } from '@/lib/utils/geo';
import { TrackingMap } from '@/components/map/TrackingMap';
import { BrandMark } from '@/components/shared/BrandMark';
import { ILocationEvent } from '@/lib/types/device.types';
import { getErrorMessage, parseJsonSafely } from '@/lib/utils/errorMessage';

interface DeviceShareInfo {
    name: string;
    platform: string;
    isActive: boolean;
    consentGranted: boolean;
    lastSeen: string | null;
}

interface PushStatus {
    total: number;
    lastAt: Date | null;
    lastLat: number | null;
    lastLng: number | null;
    lastAccuracy: number | null;
    lastAddress: string;
    error: string;
}

interface WakeLockSentinelLike {
    released: boolean;
    release: () => Promise<void>;
}

interface SanitizedCoords {
    latitude: number;
    longitude: number;
    accuracy?: number;
    altitude?: number;
    speed?: number;
    heading?: number;
    timestamp: number;
}

function sanitizePosition(pos: GeolocationPosition): SanitizedCoords {
    const { latitude, longitude, accuracy, altitude, speed, heading } = pos.coords;
    return {
        latitude,
        longitude,
        accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : undefined,
        altitude: typeof altitude === 'number' && Number.isFinite(altitude) ? altitude : undefined,
        speed: typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : undefined,
        heading:
            typeof heading === 'number' && Number.isFinite(heading) && heading >= 0 && heading <= 360
                ? heading
                : undefined,
        timestamp: typeof pos.timestamp === 'number' && pos.timestamp > 0 ? pos.timestamp : Date.now(),
    };
}

function ShareContent() {
    const params = useSearchParams();
    const token = params.get('token')?.trim() ?? '';

    const [deviceInfo, setDeviceInfo] = useState<DeviceShareInfo | null>(null);
    const [checkingDevice, setCheckingDevice] = useState(Boolean(token));
    const [tokenError, setTokenError] = useState('');
    const [status, setStatus] = useState<'idle' | 'requesting' | 'tracking' | 'error' | 'stopped'>('idle');
    const [wakeLockActive, setWakeLockActive] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [geoMode, setGeoMode] = useState<'high' | 'standard' | 'network'>('high');
    const [pushStatus, setPushStatus] = useState<PushStatus>({
        total: 0,
        lastAt: null,
        lastLat: null,
        lastLng: null,
        lastAccuracy: null,
        lastAddress: '',
        error: '',
    });

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const watchRef = useRef<number | null>(null);
    const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
    const latestCoords = useRef<SanitizedCoords | null>(null);
    const isTrackingRef = useRef(false);

    const clearTimers = useCallback(() => {
        if (watchRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
            navigator.geolocation.clearWatch(watchRef.current);
            watchRef.current = null;
        }
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    // Verify device token & consent status on mount
    useEffect(() => {
        if (!token) {
            setCheckingDevice(false);
            return;
        }

        let cancelled = false;
        setCheckingDevice(true);
        fetch('/api/location/push', {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (res) => {
                const body = (await res.json().catch(() => ({}))) as {
                    success?: boolean;
                    data?: DeviceShareInfo;
                    message?: string;
                };
                if (cancelled) return;
                if (!res.ok || !body.success || !body.data) {
                    setTokenError(body.message ?? `Invalid sharing token (HTTP ${res.status})`);
                } else {
                    setDeviceInfo(body.data);
                    setTokenError('');
                }
            })
            .catch(() => {
                if (!cancelled) setTokenError('Could not reach server to verify device link.');
            })
            .finally(() => {
                if (!cancelled) setCheckingDevice(false);
            });

        return () => {
            cancelled = true;
        };
    }, [token]);

    const requestWakeLock = useCallback(async () => {
        try {
            const nav = navigator as Navigator & {
                wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
            };
            if (!nav.wakeLock) return;
            wakeLockRef.current = await nav.wakeLock.request('screen');
            setWakeLockActive(true);
        } catch {
            setWakeLockActive(false);
        }
    }, []);

    const releaseWakeLock = useCallback(async () => {
        try {
            if (wakeLockRef.current && !wakeLockRef.current.released) {
                await wakeLockRef.current.release();
            }
        } catch { /* ignore */ }
        wakeLockRef.current = null;
        setWakeLockActive(false);
    }, []);

    useEffect(() => {
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible' && status === 'tracking') {
                requestWakeLock();
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [status, requestWakeLock]);

    const pushCoords = useCallback(async (coords: SanitizedCoords) => {
        if (!token) return;
        try {
            const res = await fetch('/api/location/push', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                    accuracy: coords.accuracy,
                    altitude: coords.altitude,
                    speed: coords.speed,
                    heading: coords.heading,
                    timestamp: new Date(coords.timestamp).toISOString(),
                }),
            });

            if (!res.ok) {
                const body = (await res.json().catch(() => ({}))) as { message?: string };
                const msg = body.message ?? `HTTP ${res.status}`;
                if (res.status === 401 || res.status === 403) {
                    clearTimers();
                    releaseWakeLock();
                    isTrackingRef.current = false;
                    setStatus('error');
                    if (res.status === 403) {
                        setDeviceInfo((d) => (d ? { ...d, consentGranted: false } : d));
                    }
                }
                setPushStatus((p) => ({ ...p, error: msg }));
                return;
            }

            let address = '';
            try {
                const geo = await fetch(`/api/location/geocode?lat=${coords.latitude}&lng=${coords.longitude}`);
                if (geo.ok) {
                    const geoBody = await parseJsonSafely<{ data?: { display: string } }>(geo, {});
                    address = geoBody.data?.display?.split(',').slice(0, 3).join(',') ?? '';
                }
            } catch {
                /* reverse geocode is non-critical */
            }

            setPushStatus((p) => ({
                total: p.total + 1,
                lastAt: new Date(),
                lastLat: coords.latitude,
                lastLng: coords.longitude,
                lastAccuracy: coords.accuracy ?? null,
                lastAddress: address,
                error: '',
            }));
        } catch (err) {
            setPushStatus((p) => ({ ...p, error: getErrorMessage(err, 'Push failed') }));
        }
    }, [token, clearTimers, releaseWakeLock]);

    const ensureConsent = useCallback(async (): Promise<boolean> => {
        if (!token) return false;
        if (deviceInfo?.consentGranted) return true;

        try {
            const res = await fetch('/api/location/push', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ granted: true }),
            });
            const body = (await res.json().catch(() => ({}))) as {
                success?: boolean;
                data?: DeviceShareInfo;
                message?: string;
            };
            if (!res.ok || !body.success) {
                setPushStatus((p) => ({ ...p, error: body.message ?? 'Could not enable consent for this device.' }));
                setStatus('error');
                return false;
            }
            if (body.data) setDeviceInfo(body.data);
            return true;
        } catch {
            setPushStatus((p) => ({ ...p, error: 'Network error enabling consent.' }));
            setStatus('error');
            return false;
        }
    }, [token, deviceInfo?.consentGranted]);

    const startGeoWatch = useCallback(
        (highAccuracy: boolean) => {
            clearTimers();
            setGeoMode(highAccuracy ? 'high' : 'standard');

            watchRef.current = navigator.geolocation.watchPosition(
                (pos) => {
                    const next = sanitizePosition(pos);
                    const shouldPushImmediately = !isTrackingRef.current;
                    latestCoords.current = next;
                    isTrackingRef.current = true;
                    setStatus('tracking');
                    if (shouldPushImmediately) pushCoords(next);
                },
                (err) => {
                    if (highAccuracy && (err.code === 2 || err.code === 3)) {
                        startGeoWatch(false);
                        return;
                    }
                    clearTimers();
                    releaseWakeLock();
                    isTrackingRef.current = false;
                    setStatus('error');
                    const hint =
                        err.code === 1
                            ? 'Location permission was denied. Enable Location in your browser site settings, or use the Network fallback below.'
                            : `GPS error (${err.message}). Try moving near a window or use the Network fallback below.`;
                    setPushStatus((p) => ({ ...p, error: hint }));
                },
                {
                    enableHighAccuracy: highAccuracy,
                    timeout: highAccuracy ? 15000 : 20000,
                    maximumAge: highAccuracy ? 5000 : 15000,
                }
            );

            intervalRef.current = setInterval(() => {
                if (latestCoords.current) pushCoords(latestCoords.current);
            }, 5000);
        },
        [clearTimers, pushCoords, releaseWakeLock]
    );

    const startTracking = useCallback(async () => {
        if (!navigator.geolocation) {
            setStatus('error');
            setPushStatus((p) => ({
                ...p,
                error: 'Geolocation is not supported by this browser. Try the Network Location fallback below.',
            }));
            return;
        }

        if (typeof window !== 'undefined' && !window.isSecureContext) {
            setStatus('error');
            setPushStatus((p) => ({
                ...p,
                error: 'Browser GPS requires HTTPS (or localhost). Open this page via an https:// URL (ngrok / Cloudflare Tunnel).',
            }));
            return;
        }

        setStatus('requesting');
        setPushStatus((p) => ({ ...p, error: '' }));

        const ok = await ensureConsent();
        if (!ok) return;

        requestWakeLock();
        startGeoWatch(true);
    }, [ensureConsent, requestWakeLock, startGeoWatch]);

    const pushNetworkFallback = useCallback(async () => {
        setStatus('requesting');
        setPushStatus((p) => ({ ...p, error: '' }));
        setGeoMode('network');

        const ok = await ensureConsent();
        if (!ok) return;

        try {
            const res = await fetch('/api/location/geolocate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ considerIp: true }),
            });
            const body = await parseJsonSafely<{
                success?: boolean;
                data?: { lat: number; lng: number; accuracy: number };
                message?: string;
            }>(res, {});
            if (!res.ok || !body.success || !body.data) {
                throw new Error(body.message ?? 'Network geolocation unavailable');
            }
            const next: SanitizedCoords = {
                latitude: body.data.lat,
                longitude: body.data.lng,
                accuracy: body.data.accuracy,
                timestamp: Date.now(),
            };
            latestCoords.current = next;
            isTrackingRef.current = true;
            setStatus('tracking');
            requestWakeLock();
            await pushCoords(next);
        } catch (err) {
            setStatus('error');
            setPushStatus((p) => ({
                ...p,
                error: getErrorMessage(err, 'Fallback geolocation failed'),
            }));
        }
    }, [ensureConsent, pushCoords, requestWakeLock]);

    const stopTracking = useCallback(() => {
        clearTimers();
        releaseWakeLock();
        isTrackingRef.current = false;
        setStatus('stopped');
    }, [clearTimers, releaseWakeLock]);

    useEffect(() => () => {
        clearTimers();
        releaseWakeLock();
    }, [clearTimers, releaseWakeLock]);

    if (!token) {
        return (
            <div className="app-card p-8 text-center space-y-4 max-w-sm w-full">
                <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-orange-50 border border-orange-200 text-orange-500">
                    <AlertTriangle className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Invalid Link</h2>
                <p className="text-sm text-slate-500">
                    This sharing link is missing a device token. Please use the link from the Add Device page.
                </p>
            </div>
        );
    }

    if (checkingDevice) {
        return <div className="text-sm font-medium text-blue-600 animate-pulse">Verifying device link…</div>;
    }

    if (tokenError) {
        return (
            <div className="app-card p-8 text-center space-y-4 max-w-sm w-full">
                <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-red-50 border border-red-200 text-red-600">
                    <XCircle className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Link Not Valid</h2>
                <p className="text-sm text-red-600">{tokenError}</p>
                <p className="text-xs text-slate-500">
                    Generate a fresh sharing link from the Devices or Add Device page.
                </p>
            </div>
        );
    }

    const previewLocation: ILocationEvent | null =
        pushStatus.lastLat != null && pushStatus.lastLng != null
            ? {
                  _id: 'self',
                  deviceId: '',
                  userId: '',
                  latitude: pushStatus.lastLat,
                  longitude: pushStatus.lastLng,
                  accuracy: pushStatus.lastAccuracy,
                  altitude: null,
                  speed: null,
                  heading: null,
                  timestamp: pushStatus.lastAt ?? new Date(),
                  createdAt: pushStatus.lastAt ?? new Date(),
              }
            : null;

    return (
        <div className="app-card p-7 space-y-5 w-full max-w-sm animate-fade-in">
            <div className="text-center space-y-2.5">
                <div
                    className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border"
                    style={{
                        background: status === 'tracking' ? 'var(--orange-50)' : 'var(--blue-50)',
                        borderColor: status === 'tracking' ? 'var(--orange-200)' : 'var(--blue-100)',
                        color: status === 'tracking' ? 'var(--orange-500)' : 'var(--blue-600)',
                    }}
                >
                    {status === 'tracking' ? (
                        <Radio className="w-8 h-8 animate-pulse" />
                    ) : status === 'stopped' ? (
                        <Square className="w-7 h-7" />
                    ) : (
                        <MapPin className="w-8 h-8" />
                    )}
                </div>
                {deviceInfo && (
                    <span className="inline-block text-[11px] px-3 py-1 rounded-full font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                        {deviceInfo.name} · {deviceInfo.consentGranted ? 'Consent Active' : 'Consent Pending'}
                    </span>
                )}
                <h1 className="text-2xl font-bold text-slate-900">
                    {status === 'tracking' ? 'Sharing Location' :
                     status === 'stopped' ? 'Sharing Stopped' :
                     status === 'requesting' ? 'Requesting Location…' :
                     status === 'error' ? 'Location Error' : 'Share Your Location'}
                </h1>
                <p className="text-sm text-slate-500">
                    {status === 'idle' && 'Tap below to enable consent and start sharing your live GPS location.'}
                    {status === 'requesting' && 'Please allow location access when prompted…'}
                    {status === 'tracking' &&
                        (geoMode === 'network'
                            ? 'Approximate network position sent.'
                            : geoMode === 'standard'
                              ? 'Pushing Wi-Fi / cell location every 5 seconds.'
                              : 'Pushing high-accuracy GPS every 5 seconds.')}
                    {status === 'stopped' && 'You have stopped sharing. Tap to resume.'}
                    {status === 'error' && 'Could not push location. Review the message below.'}
                </p>
                {status === 'tracking' && (
                    <span
                        className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1 rounded-full font-semibold"
                        style={
                            wakeLockActive
                                ? { background: 'var(--success-surface)', color: 'var(--success)' }
                                : { background: 'var(--surface-2)', color: 'var(--muted)' }
                        }
                    >
                        <Sun className="w-3.5 h-3.5" />
                        {wakeLockActive ? 'Screen Wake Lock Active' : 'Keep screen open for continuous GPS'}
                    </span>
                )}
            </div>

            {status === 'tracking' && (
                <div className="space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                            <p className="text-slate-500">Pushes sent</p>
                            <p className="text-xl font-bold mt-1 text-slate-900">{pushStatus.total}</p>
                        </div>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                            <p className="text-slate-500">Last push</p>
                            <p className="text-xs font-bold mt-1 text-slate-900">
                                {pushStatus.lastAt ? pushStatus.lastAt.toLocaleTimeString() : '—'}
                            </p>
                        </div>
                        {pushStatus.lastLat != null && pushStatus.lastLng != null && (
                            <div className="col-span-2 bg-blue-50 border border-blue-100 rounded-xl p-3 space-y-1.5">
                                <p className="text-blue-700 font-semibold">Current position</p>
                                <p className="font-mono text-xs font-bold text-slate-900">
                                    {pushStatus.lastLat.toFixed(6)}, {pushStatus.lastLng.toFixed(6)}
                                </p>
                                {pushStatus.lastAddress && (
                                    <p className="text-xs text-slate-600 flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                        {pushStatus.lastAddress}
                                    </p>
                                )}
                                <div className="flex items-center justify-between pt-1">
                                    <a
                                        href={googleMapsPinUrl(pushStatus.lastLat, pushStatus.lastLng)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 underline"
                                    >
                                        View in Google Maps
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setShowMap((v) => !v)}
                                        className="text-[11px] font-semibold text-slate-700 underline cursor-pointer"
                                    >
                                        {showMap ? 'Hide map' : 'Show mini-map'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {showMap && previewLocation && (
                        <div className="h-[220px] rounded-xl overflow-hidden border border-slate-200">
                            <TrackingMap
                                location={previewLocation}
                                deviceName={deviceInfo?.name ?? 'Your Phone'}
                                address={pushStatus.lastAddress}
                                minHeight="220px"
                            />
                        </div>
                    )}
                </div>
            )}

            {pushStatus.error && (
                <div
                    className="p-3.5 rounded-xl text-xs border border-red-200"
                    style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                >
                    {pushStatus.error}
                </div>
            )}

            {status !== 'tracking' ? (
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={startTracking}
                        disabled={deviceInfo?.isActive === false}
                        className="w-full py-4 rounded-2xl text-base inline-flex items-center justify-center gap-2 btn-primary"
                    >
                        <Play className="w-4 h-4 fill-current" />
                        {status === 'stopped'
                            ? 'Resume GPS Sharing'
                            : deviceInfo && !deviceInfo.consentGranted
                              ? 'Grant Consent & Start GPS'
                              : 'Start GPS Sharing'}
                    </button>

                    {status === 'error' && (
                        <button
                            type="button"
                            onClick={pushNetworkFallback}
                            className="w-full py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-2 btn-outline"
                        >
                            <Globe className="w-4 h-4 text-blue-600" />
                            Push Approximate Network Location
                        </button>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={stopTracking}
                    className="w-full py-4 rounded-2xl text-base font-bold inline-flex items-center justify-center gap-2 border border-red-300 cursor-pointer"
                    style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Sharing
                </button>
            )}

            <p className="text-xs text-center text-slate-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                    Location is only sent to the account that generated this link. Tap Stop anytime.
                </span>
            </p>
        </div>
    );
}

export default function SharePage() {
    return (
        <div
            className="min-h-screen flex flex-col items-center justify-center p-6"
            style={{
                background:
                    'radial-gradient(circle at 20% 15%, rgba(37, 99, 235, 0.12) 0%, transparent 45%), radial-gradient(circle at 80% 20%, rgba(249, 115, 22, 0.12) 0%, transparent 45%), var(--background)',
            }}
        >
            <div className="mb-6">
                <BrandMark size="md" />
            </div>

            <Suspense fallback={<div className="text-sm text-slate-500">Loading…</div>}>
                <ShareContent />
            </Suspense>
        </div>
    );
}
