'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { MapProvider, MapViewProps } from './types';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

const LeafletMap = dynamic(() => import('./LeafletMap'), { ssr: false });
const GoogleMap = dynamic(() => import('./GoogleMap'), { ssr: false });

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? '';

export function TrackingMap(props: MapViewProps) {
    const [googleFailed, setGoogleFailed] = useState(false);
    const hasGoogleKey = Boolean(GOOGLE_MAPS_KEY) && !googleFailed;
    const [provider, setProvider] = useState<MapProvider>(hasGoogleKey ? 'google' : 'leaflet');

    const activeProvider: MapProvider = hasGoogleKey ? provider : 'leaflet';

    return (
        <div className="relative w-full h-full" style={{ minHeight: props.minHeight ?? '400px' }}>
            {/* Top-left Map Provider Switcher / Status */}
            <div
                className="absolute top-3 left-14 z-[400] flex items-center gap-1 p-1 rounded-xl shadow-lg backdrop-blur-md"
                style={{ background: 'rgba(15, 15, 26, 0.85)', border: '1px solid var(--border-strong)' }}
            >
                {hasGoogleKey ? (
                    <>
                        <button
                            type="button"
                            onClick={() => setProvider('google')}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                            style={
                                activeProvider === 'google'
                                    ? { background: 'var(--brand-500)', color: 'white' }
                                    : { color: 'var(--muted)' }
                            }
                        >
                            Google Maps
                        </button>
                        <button
                            type="button"
                            onClick={() => setProvider('leaflet')}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                            style={
                                activeProvider === 'leaflet'
                                    ? { background: 'var(--brand-500)', color: 'white' }
                                    : { color: 'var(--muted)' }
                            }
                        >
                            OSM
                        </button>
                    </>
                ) : (
                    <span
                        className="px-2.5 py-1 text-[11px] font-medium"
                        style={{ color: 'var(--muted)' }}
                        title="Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local to enable embedded Google Maps"
                    >
                        {googleFailed ? 'OSM Fallback (Google key error)' : 'OSM Map'}
                    </span>
                )}
            </div>

            <ErrorBoundary
                fallbackMessage="Map failed to render. Click Try again to reload."
                onReset={() => setGoogleFailed(false)}
            >
                {activeProvider === 'google' ? (
                    <GoogleMap
                        {...props}
                        apiKey={GOOGLE_MAPS_KEY}
                        onAuthFailure={() => setGoogleFailed(true)}
                    />
                ) : (
                    <LeafletMap {...props} />
                )}
            </ErrorBoundary>
        </div>
    );
}
