'use client';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryFallbackProps {
    message?: string;
    onRetry?: () => void;
}

export function ErrorFallback({ message = 'Something went wrong', onRetry }: ErrorBoundaryFallbackProps) {
    return (
        <div className="flex flex-col items-center justify-center py-14 px-6 text-center gap-4">
            <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center border border-red-200"
                style={{ background: 'var(--danger-surface)', color: 'var(--danger)' }}
            >
                <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-sm text-slate-600 max-w-sm">{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold btn-outline"
                >
                    <RefreshCw className="w-4 h-4" />
                    Try again
                </button>
            )}
        </div>
    );
}
