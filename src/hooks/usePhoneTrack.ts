'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { trackApi, phoneApi, PhoneTrackResult } from '@/lib/api/services';

/** Lazy query — only runs when phone is non-empty. */
export function useTrackByPhone(phone: string) {
    return useQuery<PhoneTrackResult>({
        queryKey: ['track', 'phone', phone],
        queryFn: async () => {
            const res = await trackApi.byPhone(phone);
            return res.data.data as PhoneTrackResult;
        },
        enabled: phone.trim().length >= 7,
        staleTime: 15_000,
        refetchInterval: 15_000,
        retry: false,
    });
}

/** Request OTP for a phone number.
 *  In dev mode, the response includes `devCode` — the actual OTP —
 *  so the UI can auto-fill it without the user opening the terminal. */
export function useSendOtp() {
    return useMutation({
        mutationFn: (phone: string) =>
            phoneApi.sendOtp(phone).then((r) => r.data.data as { phone: string; devCode?: string }),
    });
}

/** Confirm OTP and mark phone as verified. */
export function useVerifyOtp() {
    return useMutation({
        mutationFn: ({ phone, code }: { phone: string; code: string }) =>
            phoneApi.verifyOtp(phone, code),
    });
}
