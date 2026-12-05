'use client';
import { googleMapsDirectionsUrl, googleMapsPinUrl } from '@/lib/utils/geo';

interface MapOverlaysProps {
    lat?: number;
    lng?: number;
    accuracy?: number | null;
    accuracyLabel?: string;
    onRecenter?: () => void;
    showRecenter?: boolean;
}

export function MapOverlays({
    lat,
    lng,
    accuracy,
    accuracyLabel,
    onRecenter,
    showRecenter = false,
}: MapOverlaysProps) {
    const hasCoords = typeof lat === 'number' && typeof lng === 'number';

    return (
        <>
            {/* Bottom-left coordinate & accuracy pill */}
            {hasCoords && (
                <div
                    className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs shadow-lg backdrop-blur-md"
                    style={{
                        background: 'rgba(15, 15, 26, 0.85)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--foreground)',
                    }}
                >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="font-mono">
                        {lat.toFixed(5)}, {lng.toFixed(5)}
                    </span>
                    {accuracy != null && (
                        <span style={{ color: 'var(--muted)' }}>
                            · ±{accuracy >= 1000 ? `${(accuracy / 1000).toFixed(1)} km` : `${Math.round(accuracy)} m`}
                        </span>
                    )}
                    {accuracyLabel && (
                        <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                            style={{ background: 'rgba(99,102,241,0.2)', color: 'var(--brand-400)' }}
                        >
                            {accuracyLabel}
                        </span>
                    )}
                </div>
            )}

            {/* Bottom-right quick actions */}
            <div className="absolute bottom-3 right-3 z-[400] flex items-center gap-2">
                {showRecenter && onRecenter && (
                    <button
                        type="button"
                        onClick={onRecenter}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium shadow-lg backdrop-blur-md transition-opacity hover:opacity-90"
                        style={{
                            background: 'rgba(15, 15, 26, 0.85)',
                            border: '1px solid var(--border-strong)',
                            color: 'var(--foreground)',
                        }}
                        title="Recenter map"
                    >
                        🎯 Recenter
                    </button>
                )}

                {hasCoords && (
                    <>
                        <a
                            href={googleMapsPinUrl(lat, lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl text-xs font-medium shadow-lg backdrop-blur-md transition-opacity hover:opacity-90"
                            style={{
                                background: 'rgba(15, 15, 26, 0.85)',
                                border: '1px solid var(--border-strong)',
                                color: 'var(--foreground)',
                            }}
                        >
                            🗺 Google Maps
                        </a>
                        <a
                            href={googleMapsDirectionsUrl(lat, lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl text-xs font-medium shadow-lg backdrop-blur-md transition-opacity hover:opacity-90"
                            style={{
                                background: 'rgba(99, 102, 241, 0.9)',
                                color: 'white',
                            }}
                        >
                            🧭 Directions
                        </a>
                    </>
                )}
            </div>
        </>
    );
}
