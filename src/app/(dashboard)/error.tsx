'use client';
import { useEffect } from 'react';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

export default function DashboardError({
    error,
    retry,
}: {
    error: unknown;
    retry: () => void;
}) {
    useEffect(() => {
        console.error('[Dashboard Error]', error);
    }, [error]);

    return (
        <div className="flex-1 flex items-center justify-center p-6">
            <div className="glass-card p-8 max-w-md w-full">
                <ErrorFallback
                    message={getErrorMessage(error, 'Failed to load this dashboard section.')}
                    onRetry={() => retry()}
                />
            </div>
        </div>
    );
}
