'use client';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import { getErrorMessage } from '@/lib/utils/errorMessage';

function AuthRedirectManager() {
    const router = useRouter();
    const pathname = usePathname();
    useEffect(() => {
        const handler = () => {
            if (
                !pathname.startsWith('/login') &&
                !pathname.startsWith('/register') &&
                !pathname.startsWith('/share')
            ) {
                router.replace('/login');
            }
        };
        window.addEventListener('auth:unauthorized', handler);
        return () => window.removeEventListener('auth:unauthorized', handler);
    }, [router, pathname]);
    return null;
}

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
    if (error instanceof AxiosError && error.response) {
        const status = error.response.status;
        // Never retry client errors (auth, validation, forbidden, not found)
        if (status >= 400 && status < 500 && status !== 429) {
            return false;
        }
    }
    return failureCount < 1;
}

// useState initializer runs once per mount — correct pattern for stable QueryClient
function makeQueryClient() {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error) => {
                if (process.env.NODE_ENV !== 'production') {
                    console.warn('[Query Error]', getErrorMessage(error));
                }
            },
        }),
        mutationCache: new MutationCache({
            onError: (error) => {
                if (process.env.NODE_ENV !== 'production') {
                    console.warn('[Mutation Error]', getErrorMessage(error));
                }
            },
        }),
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                retry: shouldRetryQuery,
            },
        },
    });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(makeQueryClient);

    return (
        <QueryClientProvider client={queryClient}>
            <AuthRedirectManager />
            {children}
        </QueryClientProvider>
    );
}
