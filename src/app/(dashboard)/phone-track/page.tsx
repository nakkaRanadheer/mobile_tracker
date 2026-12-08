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
import {
    AlertTriangle,
    Check,
    Copy,
    ExternalLink,
    Globe,
    Link2,
    MapPin,
    QrCode,
    Radio,
    Search,
    ShieldCheck,
    Signal,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { TrackingMap } from '@/components/map/TrackingMap';
import { ILocationEvent } from '@/lib/types/device.types';
import { lookupIndianNumber, IndianPhoneInfo } from '@/lib/utils/indianTelecom';
import { normalisePhone } from '@/lib/utils/phone';
import { useReverseGeocode } from '@/hooks/useGeocode';
import { useDevices } from '@/hooks/useDevices';
import { useOrigin } from '@/hooks/useOrigin';
import { googleMapsPinUrl } from '@/lib/utils/geo';
import { QrCodeBox } from '@/components/shared/QrCodeBox';
import { PlatformIcon } from '@/components/shared/PlatformBadge';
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
    jio: '#1d4ed8',
    airtel: '#dc2626',
    vi: '#db2777',
    bsnl: '#059669',
    mtnl: '#1e40af',
    unknown: '#2563eb',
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

    const opColor = info ? (OP_COLORS[info.operatorCode] ?? OP_COLORS.unknown) : 'var(--blue-600)';
    const ready = digits.length === 10;

    return (
        <form onSubmit={handleSubmit} className="space-y-3 w-full max-w-xl">
            <div
                className="flex items-stretch rounded-2xl overflow-hidden bg-white shadow-sm transition-all"
                style={{
                    border: `2px solid ${ready ? 'var(--orange-500)' : 'var(--border-strong)'}`,
                }}
            >
                <div className="flex items-center px-4 gap-2 shrink-0 text-sm font-bold bg-blue-50 border-r border-slate-200 text-blue-800">
                    <span>IN</span>
                    <span>+91</span>
                </div>
                <input
                    type="tel"
                    value={digits}
                    onChange={(e) => handleChange(e.target.value)}
                    placeholder="98765 43210"
                    maxLength={10}
                    className="flex-1 px-4 py-3.5 text-base font-medium outline-none bg-white text-slate-900 placeholder:text-slate-400 tracking-wider"
                    autoFocus
                />
                <button
                    type="submit"
                    disabled={!ready}
                    className="px-6 font-bold text-sm transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    style={{
                        background: ready
                            ? 'linear-gradient(135deg, var(--orange-500), var(--orange-600))'
                            : 'var(--surface-2)',
                        color: ready ? 'white' : 'var(--muted)',
                    }}
                >
                    <Search className="w-4 h-4" />
                    Track
                </button>
            </div>

            {info && digits.length >= 4 && (
                <div className="app-card flex items-center gap-3 px-4 py-3 animate-fade-in text-xs">
                    <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: 'var(--blue-50)', color: opColor }}
                    >
                        <Signal className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                        <p className="font-bold text-sm" style={{ color: opColor }}>{info.operator}</p>
                        <p className="text-slate-500">{info.circle} · Mobile Circle</p>
                    </div>
                    {info.valid && ready && (
                        <span
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
                            style={{ background: 'var(--success-surface)', color: 'var(--success)' }}
                        >
                            <Check className="w-3.5 h-3.5" />
                            Valid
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
        <div className="app-card p-5 w-full max-w-xl animate-fade-in space-y-3.5 border-blue-200">
            <div className="flex items-center gap-3">
                <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-white shrink-0 text-lg shadow-sm"
                    style={{ background: 'linear-gradient(135deg, var(--blue-600), var(--orange-500))' }}
                >
                    {result.ownerName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-900">{result.ownerName}</p>
                    <p className="text-xs text-slate-500 inline-flex items-center gap-1.5 mt-0.5">
                        <PlatformIcon platform={result.platform} className="w-3.5 h-3.5 text-blue-600" />
                        {result.deviceName}
                    </p>
                </div>
                <div className="text-right text-xs text-slate-500">
                    <p>Last seen</p>
                    <p className="font-semibold text-slate-700">
                        {result.lastSeen ? new Date(result.lastSeen).toLocaleTimeString('en-IN') : 'Never'}
                    </p>
                </div>
            </div>

            {loc ? (
                <>
                    {address && (
                        <div className="flex items-center justify-between gap-2 text-xs px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-100 text-slate-800">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                {address}
                            </span>
                            {geocodeProvider && (
                                <span className="text-[10px] font-semibold shrink-0 text-blue-700">
                                    via {geocodeProvider === 'google' ? 'Google' : 'OSM'}
                                </span>
                            )}
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                        {([
                            ['Latitude', loc.latitude.toFixed(6)],
                            ['Longitude', loc.longitude.toFixed(6)],
                            ['Accuracy', loc.accuracy ? `±${Math.round(loc.accuracy)}m` : '—'],
                            ['Updated', new Date(loc.timestamp).toLocaleTimeString('en-IN')],
                        ] as [string, string][]).map(([label, val]) => (
                            <div key={label} className="rounded-xl p-3 bg-slate-50 border border-slate-100">
                                <p className="text-slate-500">{label}</p>
                                <p className="font-mono font-bold mt-0.5 text-slate-900">{val}</p>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end">
                        <a
                            href={googleMapsPinUrl(loc.latitude, loc.longitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            Open in Google Maps
                            <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </>
            ) : (
                <div className="flex items-start gap-2 text-xs p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" />
                    <span>
                        This device has not pushed any GPS coordinates yet. Ask the owner to open their Share link on their phone.
                    </span>
                </div>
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
        <div className="app-card p-5 w-full max-w-xl animate-fade-in space-y-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-500 shrink-0">
                        <Link2 className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-slate-900">Quick GPS Share Link</p>
                        <p className="text-xs text-slate-500">Open or scan on target device to push live GPS coordinates.</p>
                    </div>
                </div>
                {devices.length > 1 && (
                    <select
                        value={activeId}
                        onChange={(e) => setSelectedId(e.target.value)}
                        className="input-field px-2.5 py-1.5 text-xs w-auto font-medium"
                    >
                        {devices.map((d) => (
                            <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                    </select>
                )}
            </div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <code className="flex-1 text-xs break-all font-mono text-blue-700">{shareUrl}</code>
                <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold btn-outline"
                >
                    <QrCode className="w-3.5 h-3.5" />
                    {showQr ? 'Hide QR' : 'QR'}
                </button>
                <button
                    type="button"
                    onClick={copy}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold btn-secondary"
                >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                </button>
            </div>
            {copyError && (
                <p className="text-xs text-amber-700">{copyError}</p>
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
        <>
            <Header
                title="Track Indian Mobile Number"
                subtitle="Carrier & telecom circle intelligence plus consented live GPS"
            />
            <div className="flex flex-col flex-1 gap-5 animate-fade-in overflow-y-auto p-6">
                <IndianPhoneInput onSearch={(e164) => runLookup(e164, false)} />

                {loading && (
                    <p className="text-sm font-medium text-blue-600 animate-pulse inline-flex items-center gap-2">
                        <Radio className="w-4 h-4" />
                        Looking up {searchPhone}…
                    </p>
                )}

                {error && !loading && (
                    <div
                        className="p-4 rounded-2xl max-w-xl text-sm border border-red-200"
                        style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
                    >
                        <p className="font-bold mb-1">{error}</p>
                        {error.toLowerCase().includes('not found') || error.toLowerCase().includes('verified') ? (
                            <p className="text-xs text-red-700/90">
                                No verified MobileTracker account is linked to this number yet. Showing its registered TRAI telecom circle on the map below.
                            </p>
                        ) : error.toLowerCase().includes('consent') ? (
                            <p className="text-xs text-red-700/90">
                                The owner hasn&apos;t granted location sharing consent on any active device yet. Ask them to enable consent in <strong>Privacy Settings</strong>.
                            </p>
                        ) : null}

                        {phoneInfo?.valid && (
                            <div className="mt-3 pt-3 border-t border-red-200 flex items-center justify-between gap-3">
                                <div>
                                    <p className="font-semibold text-xs">{phoneInfo.operator}</p>
                                    <p className="text-xs opacity-80">{phoneInfo.circle} Telecom Circle · Approximate region mapped</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {result && !loading && (
                    <ResultCard result={result} address={address} geocodeProvider={geocode?.provider} />
                )}

                {!searchPhone && !loading && ipLocation && (
                    <div className="app-card p-4 max-w-xl animate-fade-in text-xs space-y-1">
                        <p className="font-bold text-sm text-slate-900 inline-flex items-center gap-2">
                            <Globe className="w-4 h-4 text-blue-600" />
                            Your Approximate Location ({ipLocation.provider === 'google-geolocation' ? 'Google Geolocation' : 'IP-based'})
                        </p>
                        {(ipLocation.city || ipLocation.region) && (
                            <p className="text-slate-600">
                                {[ipLocation.city, ipLocation.region, ipLocation.country].filter(Boolean).join(', ')}
                            </p>
                        )}
                        {ipLocation.isp && <p className="text-slate-500">ISP: {ipLocation.isp}</p>}
                        <p className="font-mono text-slate-500">
                            {ipLocation.lat.toFixed(4)}, {ipLocation.lng.toFixed(4)}
                        </p>
                    </div>
                )}

                {mapLocation && (
                    <div className="min-h-[420px] rounded-2xl overflow-hidden flex-1 border border-slate-200 shadow-sm bg-white">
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
                    <div className="app-card p-5 max-w-xl space-y-3.5 text-xs">
                        <p className="font-bold text-sm text-slate-900">How Mobile Number Tracking Works</p>
                        <div className="space-y-2.5 text-slate-600">
                            {[
                                ['1', 'Enter any 10-digit Indian number to see TRAI carrier + telecom circle and map its home region.'],
                                ['2', 'If the owner registered, verified via OTP, and enabled consent, live GPS & movement trail appear automatically.'],
                                ['3', 'Or copy a Quick GPS Share Link above — when opened on the target phone, live GPS streams every 5 seconds.'],
                                ['4', 'Coordinates are reverse-geocoded via Google Geocoding API (or OSM fallback) and plotted on Google Maps / OSM.'],
                            ].map(([num, text]) => (
                                <div key={num} className="flex items-start gap-2.5">
                                    <span
                                        className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                                        style={{ background: Number(num) % 2 === 1 ? 'var(--blue-600)' : 'var(--orange-500)' }}
                                    >
                                        {num}
                                    </span>
                                    <p className="leading-relaxed">{text}</p>
                                </div>
                            ))}
                        </div>
                        <div className="p-3 rounded-xl text-xs bg-blue-50 border border-blue-100 text-blue-800 flex items-center gap-2 font-medium">
                            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                            Privacy protected — live GPS requires account OTP verification + explicit device consent.
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
