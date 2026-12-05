'use client';
import { useQuery } from '@tanstack/react-query';
import { locationApi } from '@/lib/api/services';

export function useLocationHistory(
    deviceId: string,
    params?: { from?: string; to?: string; limit?: number },
    options?: { refetchInterval?: number | false }
) {
    return useQuery({
        queryKey: ['location', deviceId, 'history', params],
        queryFn: () => locationApi.history(deviceId, params).then((r) => r.data.data),
        enabled: !!deviceId,
        refetchInterval: options?.refetchInterval,
    });
}
