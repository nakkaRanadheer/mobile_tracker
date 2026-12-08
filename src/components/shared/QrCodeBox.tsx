'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
    value: string;
    size?: number;
    caption?: string;
}

export function QrCodeBox({ value, size = 168, caption }: QrCodeBoxProps) {
    const [dataUrl, setDataUrl] = useState<string>('');
    const [qrError, setQrError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        if (!value) return;

        QRCode.toDataURL(value, {
            width: size,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
        })
            .then((url) => {
                if (!cancelled) {
                    setDataUrl(url);
                    setQrError(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setDataUrl('');
                    setQrError(true);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [value, size]);

    if (qrError) {
        return (
            <p className="text-xs text-center text-slate-500">
                QR preview unavailable — use Copy link instead.
            </p>
        );
    }

    if (!dataUrl) return null;

    return (
        <div className="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-white border border-blue-100 w-fit mx-auto shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl} alt="QR Code" width={size} height={size} className="rounded-lg" />
            {caption && <span className="text-[11px] font-semibold text-blue-700">{caption}</span>}
        </div>
    );
}
