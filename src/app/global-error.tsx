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
                    background: '#f8fafc',
                    color: '#0f172a',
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
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '32px',
                        maxWidth: '420px',
                        width: '100%',
                        textAlign: 'center',
                        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
                    }}
                >
                    <div
                        style={{
                            width: '52px',
                            height: '52px',
                            margin: '0 auto 16px',
                            borderRadius: '14px',
                            background: '#fef2f2',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '24px',
                            fontWeight: 700,
                        }}
                    >
                        !
                    </div>
                    <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', color: '#0f172a' }}>
                        Something went wrong
                    </h2>
                    <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>{message}</p>
                    <button
                        type="button"
                        onClick={() => retry()}
                        style={{
                            background: 'linear-gradient(135deg, #f97316, #ea580c)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '12px',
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
