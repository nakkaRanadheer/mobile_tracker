'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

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

// useState initializer runs once per mount — correct pattern for stable QueryClient
function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: { staleTime: 30_000, retry: 1 },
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
