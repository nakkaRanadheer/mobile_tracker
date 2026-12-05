'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api/services';
import { useRouter } from 'next/navigation';
import { PublicUser } from '@/lib/types/auth.types';

export function useMe() {
    return useQuery<PublicUser>({
        queryKey: ['me'],
        queryFn: () => authApi.me().then((r) => r.data.data as PublicUser),
        retry: false,
    });
}

export function useLogin() {
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: (data: { email: string; password: string }) => authApi.login(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['me'] });
            router.push('/dashboard');
        },
    });
}

export function useRegister() {
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: (data: { name: string; email: string; password: string }) =>
            authApi.register(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['me'] });
            router.push('/dashboard');
        },
    });
}

export function useLogout() {
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: () => authApi.logout(),
        onSuccess: () => {
            queryClient.clear();
            router.push('/login');
        },
    });
}
