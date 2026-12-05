import api from './client';
import { IDevice, ILocationEvent } from '@/lib/types/device.types';
import { ApiSuccessResponse } from '@/lib/types/api.types';

// Auth
export const authApi = {
    register: (data: { name: string; email: string; password: string }) =>
        api.post<ApiSuccessResponse>('/auth/register', data),

    login: (data: { email: string; password: string }) =>
        api.post<ApiSuccessResponse>('/auth/login', data),

    logout: () => api.post('/auth/logout'),

    me: () => api.get<ApiSuccessResponse>('/auth/me'),
};

// Devices
export const deviceApi = {
    list: () =>
        api.get<ApiSuccessResponse<IDevice[]>>('/devices'),

    get: (deviceId: string) =>
        api.get<ApiSuccessResponse<IDevice>>(`/devices/${deviceId}`),

    create: (data: { name: string; platform: string }) =>
        api.post<ApiSuccessResponse<IDevice>>('/devices', data),

    update: (deviceId: string, data: { name?: string; isActive?: boolean }) =>
        api.patch<ApiSuccessResponse<IDevice>>(`/devices/${deviceId}`, data),

    remove: (deviceId: string) => api.delete(`/devices/${deviceId}`),

    setConsent: (deviceId: string, granted: boolean) =>
        api.post<ApiSuccessResponse<IDevice>>(`/devices/${deviceId}/consent`, { granted }),

    getLastLocation: (deviceId: string) =>
        api.get<ApiSuccessResponse<ILocationEvent | null>>(`/devices/${deviceId}/location`),
};

// Location
export const locationApi = {
    history: (deviceId: string, params?: { from?: string; to?: string; limit?: number }) =>
        api.get<ApiSuccessResponse<ILocationEvent[]>>('/location/history', {
            params: { deviceId, ...params },
        }),
};

// Phone-number tracking
export interface PhoneTrackResult {
    ownerName: string;
    deviceName: string;
    platform: string;
    lastSeen: string | null;
    location: ILocationEvent | null;
    history?: ILocationEvent[];
}

export const trackApi = {
    /** Look up the latest location for the account with the given phone number. */
    byPhone: (phone: string) =>
        api.get<ApiSuccessResponse<PhoneTrackResult>>('/track', { params: { phone } }),
};

// Phone verification
export const phoneApi = {
    sendOtp: (phone: string) =>
        api.post<ApiSuccessResponse<{ phone: string }>>('/phone/send-otp', { phone }),

    verifyOtp: (phone: string, code: string) =>
        api.post<ApiSuccessResponse<{ verified: boolean }>>('/phone/verify-otp', { phone, code }),

    startTelegram: (phone?: string) =>
        api.post<
            ApiSuccessResponse<{
                configured: boolean;
                token: string;
                botUsername: string;
                botUrl: string;
                expiresAt: string;
            }>
        >('/phone/telegram/start', { phone }),

    telegramStatus: (token: string) =>
        api.get<
            ApiSuccessResponse<{
                status: 'pending' | 'awaiting_contact' | 'verified' | 'expired';
                phone: string | null;
            }>
        >('/phone/telegram/status', { params: { token } }),
};

// Users
export const userApi = {
    profile: () => api.get<ApiSuccessResponse>('/users/profile'),
    updateProfile: (data: { name?: string; phone?: string }) =>
        api.patch<ApiSuccessResponse>('/users/profile', data),
};
