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
import { googleMapsPinUrl } from '@/lib/utils/geo';
import { TrackingMap } from '@/components/map/TrackingMap';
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
                    // Timeout (3) or position unavailable (2) with high accuracy -> auto-fallback to Wi-Fi/cell accuracy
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
            <div className="text-center space-y-4">
                <div className="text-5xl">⚠️</div>
                <h2 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Invalid Link</h2>
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    This sharing link is missing a device token. Please use the link from the Add Device page.
                </p>
            </div>
        );
    }

    if (checkingDevice) {
        return <div className="text-sm animate-pulse" style={{ color: 'var(--muted)' }}>Verifying device link…</div>;
    }

    if (tokenError) {
        return (
            <div className="text-center space-y-4 max-w-sm">
                <div className="text-5xl">❌</div>
                <h2 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Link Not Valid</h2>
                <p className="text-sm" style={{ color: 'var(--danger)' }}>{tokenError}</p>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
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
        <div className="space-y-5 w-full max-w-sm">
            <div className="text-center space-y-2">
                <div className="text-5xl">{status === 'tracking' ? '📡' : status === 'stopped' ? '🛑' : '📍'}</div>
                {deviceInfo && (
                    <span
                        className="inline-block text-[11px] px-2.5 py-0.5 rounded-full font-medium"
                        style={{ background: 'var(--surface-2)', color: 'var(--brand-400)', border: '1px solid var(--border)' }}
                    >
                        {deviceInfo.name} · {deviceInfo.consentGranted ? 'Consent Active' : 'Consent Pending'}
                    </span>
                )}
                <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
                    {status === 'tracking' ? 'Sharing Location' :
                     status === 'stopped' ? 'Sharing Stopped' :
                     status === 'requesting' ? 'Requesting Location…' :
                     status === 'error' ? 'Location Error' : 'Share Your Location'}
                </h1>
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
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
                        className="inline-block text-[11px] px-2.5 py-0.5 rounded-full font-medium"
                        style={
                            wakeLockActive
                                ? { background: 'var(--success-surface)', color: 'var(--success)' }
                                : { background: 'var(--surface-3)', color: 'var(--muted)' }
                        }
                    >
                        {wakeLockActive ? '☀ Screen Wake Lock Active' : 'Keep screen open for continuous GPS'}
                    </span>
                )}
            </div>

            {status === 'tracking' && (
                <div className="glass-card p-4 space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-[var(--surface-3)] rounded-xl p-3">
                            <p style={{ color: 'var(--muted)' }}>Pushes sent</p>
                            <p className="text-xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>{pushStatus.total}</p>
                        </div>
                        <div className="bg-[var(--surface-3)] rounded-xl p-3">
                            <p style={{ color: 'var(--muted)' }}>Last push</p>
                            <p className="text-xs font-semibold mt-1" style={{ color: 'var(--foreground)' }}>
                                {pushStatus.lastAt ? pushStatus.lastAt.toLocaleTimeString() : '—'}
                            </p>
                        </div>
                        {pushStatus.lastLat != null && pushStatus.lastLng != null && (
                            <div className="col-span-2 bg-[var(--surface-3)] rounded-xl p-3 space-y-1">
                                <p style={{ color: 'var(--muted)' }}>Current position</p>
                                <p className="font-mono text-xs" style={{ color: 'var(--success)' }}>
                                    {pushStatus.lastLat.toFixed(6)}, {pushStatus.lastLng.toFixed(6)}
                                </p>
                                {pushStatus.lastAddress && (
                                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                                        📍 {pushStatus.lastAddress}
                                    </p>
                                )}
                                <div className="flex items-center justify-between pt-1">
                                    <a
                                        href={googleMapsPinUrl(pushStatus.lastLat, pushStatus.lastLng)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[11px] underline"
                                        style={{ color: 'var(--brand-400)' }}
                                    >
                                        View in Google Maps ↗
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setShowMap((v) => !v)}
                                        className="text-[11px] underline"
                                        style={{ color: 'var(--foreground)' }}
                                    >
                                        {showMap ? 'Hide map' : 'Show mini-map'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {showMap && previewLocation && (
                        <div className="h-[220px] rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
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
                <div className="p-3 rounded-xl text-xs" style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}>
                    ❌ {pushStatus.error}
                </div>
            )}

            {status !== 'tracking' ? (
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={startTracking}
                        disabled={deviceInfo?.isActive === false}
                        className="w-full py-4 rounded-2xl text-base font-bold transition-all disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))', color: 'white' }}
                    >
                        {status === 'stopped'
                            ? '▶ Resume GPS Sharing'
                            : deviceInfo && !deviceInfo.consentGranted
                              ? '▶ Grant Consent & Start GPS'
                              : '▶ Start GPS Sharing'}
                    </button>

                    {status === 'error' && (
                        <button
                            type="button"
                            onClick={pushNetworkFallback}
                            className="w-full py-3 rounded-2xl text-sm font-semibold transition-all"
                            style={{ background: 'var(--surface-2)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
                        >
                            🌐 Push Approximate Network Location
                        </button>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={stopTracking}
                    className="w-full py-4 rounded-2xl text-base font-bold transition-all"
                    style={{ background: 'var(--danger-surface)', color: 'var(--danger)', border: '1px solid var(--danger)' }}
                >
                    ■ Stop Sharing
                </button>
            )}

            <p className="text-xs text-center" style={{ color: 'var(--muted)' }}>
                🔒 Your location is only sent to the account that generated this link.
                You can stop sharing at any time by closing this page or tapping Stop.
            </p>
        </div>
    );
}

export default function SharePage() {
    return (
        <div
            className="min-h-screen flex flex-col items-center justify-center p-6"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, var(--background) 70%)' }}
        >
            <div className="mb-8 text-center">
                <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-3"
                    style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))' }}
                >📡</div>
                <span className="font-bold" style={{ color: 'var(--foreground)' }}>MobileTracker</span>
            </div>

            <Suspense fallback={<div className="text-sm" style={{ color: 'var(--muted)' }}>Loading…</div>}>
                <ShareContent />
            </Suspense>
        </div>
    );
}
