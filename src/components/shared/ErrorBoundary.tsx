'use client';
import React from 'react';
import { ErrorFallback } from './ErrorFallback';
import { getErrorMessage } from '@/lib/utils/errorMessage';

interface ErrorBoundaryProps {
    children: React.ReactNode;
    fallbackMessage?: string;
    onReset?: () => void;
}

interface ErrorBoundaryState {
    error: unknown;
}

/** Reusable React error boundary for isolating widget/section render failures. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
        return { error };
    }

    componentDidCatch(error: unknown, info: React.ErrorInfo) {
        console.error('[Component ErrorBoundary]', error, info.componentStack);
    }

    private handleRetry = () => {
        this.setState({ error: null });
        this.props.onReset?.();
    };

    render() {
        if (this.state.error) {
            return (
                <ErrorFallback
                    message={getErrorMessage(
                        this.state.error,
                        this.props.fallbackMessage ?? 'This section encountered an unexpected error.'
                    )}
                    onRetry={this.handleRetry}
                />
            );
        }
        return this.props.children;
    }
}
