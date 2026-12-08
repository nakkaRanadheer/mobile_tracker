'use client';
import { Crosshair, ExternalLink, Navigation } from 'lucide-react';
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
                <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs shadow-lg backdrop-blur-md bg-white/95 border border-slate-200 text-slate-800">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shrink-0" />
                    <span className="font-mono font-medium">
                        {lat.toFixed(5)}, {lng.toFixed(5)}
                    </span>
                    {accuracy != null && (
                        <span className="text-slate-500">
                            · ±{accuracy >= 1000 ? `${(accuracy / 1000).toFixed(1)} km` : `${Math.round(accuracy)} m`}
                        </span>
                    )}
                    {accuracyLabel && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-md bg-white/95 border border-slate-200 text-slate-800 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
                        title="Recenter map"
                    >
                        <Crosshair className="w-3.5 h-3.5 text-blue-600" />
                        Recenter
                    </button>
                )}

                {hasCoords && (
                    <>
                        <a
                            href={googleMapsPinUrl(lat, lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-md bg-white/95 border border-slate-200 text-slate-800 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                        >
                            <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                            Google Maps
                        </a>
                        <a
                            href={googleMapsDirectionsUrl(lat, lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg btn-primary"
                        >
                            <Navigation className="w-3.5 h-3.5" />
                            Directions
                        </a>
                    </>
                )}
            </div>
        </>
    );
}
