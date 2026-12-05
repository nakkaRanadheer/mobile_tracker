import { z } from 'zod';

export const createDeviceSchema = z.object({
    name: z.string().min(1, 'Device name is required').max(100),
    platform: z.enum(['ios', 'android', 'web', 'other']),
});

export const updateDeviceSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    isActive: z.boolean().optional(),
});

export const consentSchema = z.object({
    granted: z.boolean(),
});

export const pushLocationSchema = z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().positive().nullable().optional(),
    altitude: z.number().nullable().optional(),
    speed: z.number().nonnegative().nullable().optional(),
    heading: z.number().min(0).max(360).nullable().optional(),
    timestamp: z.string().datetime(),
});

export type CreateDeviceInput = z.infer<typeof createDeviceSchema>;
export type UpdateDeviceInput = z.infer<typeof updateDeviceSchema>;
export type ConsentInput = z.infer<typeof consentSchema>;
export type PushLocationInput = z.infer<typeof pushLocationSchema>;
