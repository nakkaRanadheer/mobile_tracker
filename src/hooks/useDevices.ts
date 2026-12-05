'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deviceApi } from '@/lib/api/services';

export function useDevices() {
    return useQuery({
        queryKey: ['devices'],
        queryFn: () => deviceApi.list().then((r) => r.data.data),
    });
}

export function useDevice(deviceId: string) {
    return useQuery({
        queryKey: ['devices', deviceId],
        queryFn: () => deviceApi.get(deviceId).then((r) => r.data.data),
        enabled: !!deviceId,
    });
}

export function useCreateDevice() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data: { name: string; platform: string }) => deviceApi.create(data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
    });
}

export function useUpdateDevice() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ deviceId, data }: { deviceId: string; data: { name?: string; isActive?: boolean } }) =>
            deviceApi.update(deviceId, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
    });
}

export function useDeleteDevice() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (deviceId: string) => deviceApi.remove(deviceId),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
    });
}

export function useSetConsent() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ deviceId, granted }: { deviceId: string; granted: boolean }) =>
            deviceApi.setConsent(deviceId, granted),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['devices'] }),
    });
}

export function useLastLocation(deviceId: string) {
    return useQuery({
        queryKey: ['location', deviceId, 'last'],
        queryFn: () => deviceApi.getLastLocation(deviceId).then((r) => r.data.data),
        enabled: !!deviceId,
        refetchInterval: 10_000, // poll every 10s
    });
}
