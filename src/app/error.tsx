'use client';
import { useEffect } from 'react';
import { ErrorFallback } from '@/components/shared/ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

export default function RootError({
    error,
    retry,
}: {
    error: unknown;
    retry: () => void;
}) {
    useEffect(() => {
        console.error('[App Error]', error);
    }, [error]);

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <div className="glass-card p-8 max-w-md w-full">
                <ErrorFallback
                    message={getErrorMessage(error, 'An unexpected application error occurred.')}
                    onRetry={() => retry()}
                />
            </div>
        </div>
    );
}
