'use client';
import { useEffect } from 'react';
import { getErrorMessage } from '@/lib/utils/errorMessage';

export default function GlobalError({
    error,
    retry,
}: {
    error: unknown;
    retry: () => void;
}) {
    useEffect(() => {
        console.error('[Global Error]', error);
    }, [error]);

    const message = getErrorMessage(error, 'A critical error occurred.');

    return (
        <html lang="en">
            <body
                style={{
                    background: '#0f0f1a',
                    color: '#e8e8f0',
                    fontFamily: 'system-ui, sans-serif',
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px',
                }}
            >
                <div
                    style={{
                        background: '#16162a',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '16px',
                        padding: '32px',
                        maxWidth: '420px',
                        width: '100%',
                        textAlign: 'center',
                    }}
                >
                    <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠</div>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                        Something went wrong
                    </h2>
                    <p style={{ fontSize: '14px', color: '#7878a0', marginBottom: '20px' }}>{message}</p>
                    <button
                        type="button"
                        onClick={() => retry()}
                        style={{
                            background: '#6366f1',
                            color: 'white',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '10px 20px',
                            fontSize: '14px',
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        Try again
                    </button>
                </div>
            </body>
        </html>
    );
}
