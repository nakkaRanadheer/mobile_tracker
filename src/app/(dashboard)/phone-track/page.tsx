'use client';
/**
 * /phone-track
 *
 * Track an Indian mobile number.
 * Shows:
 *  1. Phone intelligence (carrier, circle, circle region coordinates) — offline, instant
 *  2. Live GPS location + trail if the number is registered + verified + consent granted
 *  3. Google Geocoding API (with Nominatim fallback) reverse-geocoded address
 *  4. Google Geolocation / IP fallback for initial map view
 *  5. Share GPS link builder for your own devices
 */

import { useState, useEffect, useCallback } from 'react';
import { TrackingMap } from '@/components/map/TrackingMap';
import { ILocationEvent } from '@/lib/types/device.types';
import { lookupIndianNumber, IndianPhoneInfo } from '@/lib/utils/indianTelecom';
import { normalisePhone } from '@/lib/utils/phone';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { useDevices } from '@/hooks/useDevices';
import { useOrigin } from '@/hooks/useOrigin';
import { googleMapsPinUrl } from '@/lib/utils/geo';
import { QrCodeBox } from '@/components/shared/QrCodeBox';
import { copyTextSafely, getErrorMessage, parseJsonSafely } from '@/lib/utils/errorMessage';

interface TrackResult {
    ownerName: string;
    deviceName: string;
    platform: string;
    lastSeen: string | null;
    location: ILocationEvent | null;
    history?: ILocationEvent[];
}

interface IpLocation {
    city?: string;
    region?: string;
    country?: string;
    lat: number;
    lng: number;
    isp?: string;
    accuracy?: number;
    provider?: string;
}

const OP_COLORS: Record<string, string> = {
    jio: '#0066cc',
    airtel: '#e0001a',
    vi: '#e3007a',
    bsnl: '#009933',
    mtnl: '#003399',
    unknown: '#6366f1',
};

function IndianPhoneInput({ onSearch }: { onSearch: (e164: string) => void }) {
    const [digits, setDigits] = useState('');
    const [info, setInfo] = useState<IndianPhoneInfo | null>(null);

    const handleChange = (val: string) => {
        const d = val.replace(/\D/g, '').slice(0, 10);
        setDigits(d);
        if (d.length >= 4) setInfo(lookupIndianNumber(d));
        else setInfo(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (digits.length === 10) onSearch(normalisePhone(digits));
    };

    const opColor = info ? (OP_COLORS[info.operatorCode] ?? OP_COLORS.unknown) : '#6366f1';

    return (
        <form onSubmit={handleSubmit} className="space-y-3 w-full max-w-lg">
            <div
                className="flex items-stretch gap-0 rounded-xl overflow-hidden"
                style={{ border: `2px solid ${digits.length === 10 ? opColor : 'var(--border)'}`, transition: 'border-color 0.2s' }}
            >
                <div
                    className="flex items-center px-4 gap-2 shrink-0 text-sm font-semibold"
                    style={{ background: 'var(--surface-2)', borderRight: '1px solid var(--border)', color: 'var(--muted)' }}
                >
                    🇮🇳 +91
                </div>
                <input
                    type="tel"
                    value={digits}
                    onChange={(e) => handleChange(e.target.value)}
                    placeholder="98765 43210"
                    maxLength={10}
                    className="flex-1 px-4 py-3.5 text-base outline-none bg-transparent tracking-wider"
                    style={{ color: 'var(--foreground)', background: 'var(--surface-2)' }}
                    autoFocus
                />
                <button
                    type="submit"
                    disabled={digits.length !== 10}
                    className="px-5 font-bold text-sm transition-all shrink-0"
                    style={{ background: digits.length === 10 ? opColor : 'var(--surface-3)', color: 'white', opacity: digits.length !== 10 ? 0.5 : 1 }}
                >
                    Track
                </button>
            </div>

            {info && digits.length >= 4 && (
                <div
                    className="flex items-center gap-3 px-4 py-2.5 rounded-xl animate-fade-in text-xs"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                >
                    <span className="text-lg">
                        {info.operatorCode === 'jio' ? '📶' : info.operatorCode === 'airtel' ? '📡' : info.operatorCode === 'vi' ? '📲' : info.operatorCode === 'bsnl' ? '📞' : '📱'}
                    </span>
                    <div className="flex-1">
                        <p className="font-semibold" style={{ color: opColor }}>{info.operator}</p>
                        <p style={{ color: 'var(--muted)' }}>{info.circle} · Mobile Circle</p>
                    </div>
                    {info.valid && digits.length === 10 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: 'var(--success-surface)', color: 'var(--success)' }}>
                            ✓ Valid
                        </span>
                    )}
                </div>
            )}
        </form>
    );
}

function ResultCard({
    result,
    address,
    geocodeProvider,
}: {
    result: TrackResult;
    address: string;
    geocodeProvider?: string;
}) {
    const loc = result.location;

    return (
        <div className="glass-card p-5 w-full max-w-lg animate-fade-in space-y-3">
            <div className="flex items-center gap-3">
                <div
                    className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white shrink-0 text-lg"
                    style={{ background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))' }}
                >
                    {result.ownerName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{result.ownerName}</p>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                        {result.platform === 'android' ? '🤖' : result.platform === 'ios' ? '🍎' : '📱'} {result.deviceName}
                    </p>
                </div>
                <div className="text-right text-xs" style={{ color: 'var(--muted)' }}>
                    <p>Last seen</p>
                    <p>{result.lastSeen ? new Date(result.lastSeen).toLocaleTimeString('en-IN') : 'Never'}</p>
                </div>
            </div>

            {loc ? (
                <>
                    {address && (
                        <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--surface-3)', color: 'var(--foreground)' }}>
                            <span>📍 {address}</span>
                            {geocodeProvider && (
                                <span className="text-[10px] shrink-0" style={{ color: 'var(--muted)' }}>
                                    via {geocodeProvider === 'google' ? 'Google' : 'OSM'}
                                </span>
                            )}
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        {([
                            ['Latitude', loc.latitude.toFixed(6)],
                            ['Longitude', loc.longitude.toFixed(6)],
                            ['Accuracy', loc.accuracy ? `±${Math.round(loc.accuracy)}m` : '—'],
                            ['Updated', new Date(loc.timestamp).toLocaleTimeString('en-IN')],
                        ] as [string, string][]).map(([label, val]) => (
                            <div key={label} className="rounded-lg p-2.5" style={{ background: 'var(--surface-3)' }}>
                                <p style={{ color: 'var(--muted)' }}>{label}</p>
                                <p className="font-mono font-bold mt-0.5" style={{ color: 'var(--foreground)' }}>{val}</p>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end">
                        <a
                            href={googleMapsPinUrl(loc.latitude, loc.longitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium underline"
                            style={{ color: 'var(--brand-400)' }}
                        >
                            Open in Google Maps ↗
                        </a>
                    </div>
                </>
            ) : (
                <p className="text-xs p-3 rounded-lg" style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>
                    ⚠️ This device has not pushed any GPS coordinates yet. Ask the owner to open their Share link on their phone.
                </p>
            )}
        </div>
    );
}

function ShareLinkHelper() {
    const { data: devices } = useDevices();
    const [selectedId, setSelectedId] = useState('');
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState('');
    const [showQr, setShowQr] = useState(false);
    const origin = useOrigin();

    if (!devices || devices.length === 0 || !origin) return null;

    const activeId = selectedId || devices[0]._id;
    const device = devices.find((d) => d._id === activeId) ?? devices[0];
    const shareUrl = `${origin}/share?token=${encodeURIComponent(device.token)}`;

    const copy = async () => {
        setCopyError('');
        if (await copyTextSafely(shareUrl)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } else {
            setCopyError('Clipboard access blocked. Please copy the link manually.');
        }
    };

    return (
        <div className="glass-card p-5 w-full max-w-lg animate-fade-in space-y-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="text-lg">🔗</span>
                    <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Quick GPS Share Link</p>
                        <p className="text-xs" style={{ color: 'var(--muted)' }}>Open or scan on target device to push live GPS coordinates.</p>
                    </div>
                </div>
                {devices.length > 1 && (
                    <select
                        value={activeId}
                        onChange={(e) => setSelectedId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg text-xs outline-none"
                        style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                    >
                        {devices.map((d) => (
                            <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                    </select>
                )}
            </div>
            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <code className="flex-1 text-xs break-all" style={{ color: 'var(--success)' }}>{shareUrl}</code>
                <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--surface-3)', color: 'var(--foreground)' }}
                >
                    {showQr ? 'Hide QR' : 'QR'}
                </button>
                <button
                    type="button"
                    onClick={copy}
                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--surface-3)', color: 'var(--foreground)' }}
                >
                    {copied ? '✓ Copied' : 'Copy'}
                </button>
            </div>
            {copyError && (
                <p className="text-xs" style={{ color: 'var(--warning)' }}>
                    ⚠ {copyError}
                </p>
            )}
            {showQr && (
                <div className="pt-1">
                    <QrCodeBox value={shareUrl} size={156} caption={`Scan to share GPS for ${device.name}`} />
                </div>
            )}
        </div>
    );
}

export default function PhoneTrackPage() {
    const [searchPhone, setSearchPhone] = useState('');
    const [result, setResult] = useState<TrackResult | null>(null);
    const [phoneInfo, setPhoneInfo] = useState<IndianPhoneInfo | null>(null);
    const [ipLocation, setIpLocation] = useState<IpLocation | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Load approximate location (Google Geolocation API -> IP fallback) on mount
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/location/geolocate', { signal: controller.signal })
            .then(async (r) => {
                if (!r.ok) return;
                const d = await parseJsonSafely<{ success?: boolean; data?: IpLocation }>(r, {});
                if (d.success && d.data) setIpLocation(d.data);
            })
            .catch(() => {
                /* approximate IP preview is optional */
            });
        return () => controller.abort();
    }, []);

    const { data: geocode } = useReverseGeocode(
        result?.location?.latitude,
        result?.location?.longitude
    );
    const address = geocode?.display ? geocode.display.split(',').slice(0, 4).join(',') : '';

    const runLookup = useCallback(async (e164: string, silent = false) => {
        if (!silent) {
            setSearchPhone(e164);
            setError('');
            setResult(null);
            setPhoneInfo(lookupIndianNumber(e164));
            setLoading(true);
        }

        try {
            const res = await fetch(`/api/track?phone=${encodeURIComponent(e164)}`, { credentials: 'include' });
            const body = await parseJsonSafely<{ success?: boolean; data?: TrackResult; message?: string }>(
                res,
                {}
            );

            if (res.status === 401 && typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('auth:unauthorized'));
                return;
            }

            if (!res.ok || !body.success) {
                if (!silent || res.status === 403 || res.status === 404) {
                    setError(body.message ?? `Request failed (HTTP ${res.status})`);
                    if (silent) setResult(null);
                }
            } else if (body.data) {
                setResult(body.data);
                setError('');
            }
        } catch (err) {
            if (!silent) setError(getErrorMessage(err, 'Network error while looking up number'));
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    // Silent auto-refresh every 15s while tracking a consented device
    useEffect(() => {
        if (!searchPhone || !result) return;
        const id = setInterval(() => runLookup(searchPhone, true), 15000);
        return () => clearInterval(id);
    }, [searchPhone, result, runLookup]);

    // Priority for map display:
    // 1. Live GPS of tracked phone number
    // 2. Telecom circle approximate center if a number was searched without live GPS
    // 3. Caller's own Google Geolocation / IP location before searching
    const mapLocation: ILocationEvent | null = result?.location
        ? {
              ...result.location,
              timestamp: new Date(result.location.timestamp),
              createdAt: new Date(result.location.createdAt),
          }
        : searchPhone && phoneInfo?.valid
          ? {
                _id: 'circle',
                deviceId: '',
                userId: '',
                latitude: phoneInfo.circleLat,
                longitude: phoneInfo.circleLng,
                accuracy: 35000,
                altitude: null,
                speed: null,
                heading: null,
                timestamp: new Date(),
                createdAt: new Date(),
            }
          : ipLocation
            ? {
                  _id: 'ip',
                  deviceId: '',
                  userId: '',
                  latitude: ipLocation.lat,
                  longitude: ipLocation.lng,
                  accuracy: ipLocation.accuracy ?? 5000,
                  altitude: null,
                  speed: null,
                  heading: null,
                  timestamp: new Date(),
                  createdAt: new Date(),
              }
            : null;

    const mapTitle = result?.location
        ? `${result.ownerName} — ${result.deviceName}`
        : searchPhone && phoneInfo?.valid
          ? `${phoneInfo.operator} · ${phoneInfo.circle} Circle (Approx)`
          : ipLocation
            ? `Your Location (${ipLocation.city ?? ipLocation.provider ?? 'Approx'})`
            : 'Map';

    const accuracyLabel = result?.location
        ? 'Live GPS'
        : searchPhone && phoneInfo?.valid
          ? 'Telecom Circle'
          : ipLocation?.provider === 'google-geolocation'
            ? 'Google Geolocation'
            : 'IP Approx';

    return (
        <div className="flex flex-col h-full gap-5 animate-fade-in overflow-y-auto p-6">
            <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>🇮🇳 Track Indian Mobile Number</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                    Enter a 10-digit Indian number for carrier &amp; telecom circle intelligence plus consented live GPS on Google Maps.
                </p>
            </div>

            <IndianPhoneInput onSearch={(e164) => runLookup(e164, false)} />

            {loading && <p className="text-sm animate-pulse" style={{ color: 'var(--muted)' }}>🔍 Looking up {searchPhone}…</p>}

            {error && !loading && (
                <div className="p-4 rounded-xl max-w-lg text-sm" style={{ background: 'var(--danger-surface)', color: 'var(--danger)', border: '1px solid var(--danger)' }}>
                    <p className="font-semibold mb-1">❌ {error}</p>
                    {error.toLowerCase().includes('not found') || error.toLowerCase().includes('verified') ? (
                        <p className="text-xs opacity-85">
                            No verified MobileTracker account is linked to this number yet. Showing its registered TRAI telecom circle on the map below.
                        </p>
                    ) : error.toLowerCase().includes('consent') ? (
                        <p className="text-xs opacity-85">
                            The owner hasn&apos;t granted location sharing consent on any active device yet. Ask them to enable consent in <strong>Privacy Settings</strong>.
                        </p>
                    ) : null}

                    {phoneInfo?.valid && (
                        <div className="mt-3 pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                            <div>
                                <p className="font-semibold text-xs">{phoneInfo.operator}</p>
                                <p className="text-xs opacity-75">{phoneInfo.circle} Telecom Circle · Approximate region mapped</p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {result && !loading && (
                <ResultCard result={result} address={address} geocodeProvider={geocode?.provider} />
            )}

            {!searchPhone && !loading && ipLocation && (
                <div className="glass-card p-4 max-w-lg animate-fade-in text-xs space-y-1">
                    <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
                        🌐 Your Approximate Location ({ipLocation.provider === 'google-geolocation' ? 'Google Geolocation' : 'IP-based'})
                    </p>
                    {(ipLocation.city || ipLocation.region) && (
                        <p style={{ color: 'var(--muted)' }}>
                            {[ipLocation.city, ipLocation.region, ipLocation.country].filter(Boolean).join(', ')}
                        </p>
                    )}
                    {ipLocation.isp && <p style={{ color: 'var(--muted)' }}>ISP: {ipLocation.isp}</p>}
                    <p className="font-mono" style={{ color: 'var(--muted)' }}>
                        {ipLocation.lat.toFixed(4)}, {ipLocation.lng.toFixed(4)}
                    </p>
                </div>
            )}

            {mapLocation && (
                <div className="min-h-[420px] rounded-2xl overflow-hidden flex-1" style={{ border: '1px solid var(--border)' }}>
                    <TrackingMap
                        location={mapLocation}
                        history={result?.history ?? []}
                        deviceName={mapTitle}
                        address={address}
                        accuracyLabel={accuracyLabel}
                    />
                </div>
            )}

            <ShareLinkHelper />

            {!searchPhone && (
                <div className="glass-card p-5 max-w-lg space-y-3 text-xs">
                    <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>How Mobile Number Tracking Works</p>
                    <div className="space-y-2" style={{ color: 'var(--muted)' }}>
                        {[
                            ['1️⃣', 'Enter any 10-digit Indian number to see TRAI carrier + telecom circle and map its home region.'],
                            ['2️⃣', 'If the owner registered, verified via OTP, and enabled consent, live GPS & movement trail appear automatically.'],
                            ['3️⃣', 'Or copy a Quick GPS Share Link above — when opened on the target phone, live GPS streams every 5 seconds.'],
                            ['4️⃣', 'Coordinates are reverse-geocoded via Google Geocoding API (or OSM fallback) and plotted on Google Maps / OSM.'],
                        ].map(([icon, text]) => (
                            <div key={icon} className="flex gap-2">
                                <span>{icon}</span>
                                <p>{text}</p>
                            </div>
                        ))}
                    </div>
                    <div className="pt-2 p-3 rounded-xl text-xs" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--brand-400)' }}>
                        🔒 Privacy protected — live GPS requires account OTP verification + explicit device consent.
                    </div>
                </div>
            )}
        </div>
    );
}
