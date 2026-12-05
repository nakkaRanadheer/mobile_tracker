'use client';

interface ErrorBoundaryFallbackProps {
    message?: string;
    onRetry?: () => void;
}

export function ErrorFallback({ message = 'Something went wrong', onRetry }: ErrorBoundaryFallbackProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}>
                ⚠
            </div>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{message}</p>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    style={{ background: 'var(--surface-2)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
                >
                    Try again
                </button>
            )}
        </div>
    );
}
