import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { getUserDevices, addDevice } from '@/lib/services/device.service';
import { createDeviceSchema } from '@/lib/validations/device.schema';
import { successResponse, handleApiError } from '@/lib/utils/response';

export async function GET(request: NextRequest) {
    try {
        const session = requireAuth(request);
        const devices = await getUserDevices(session.userId);
        return successResponse(devices);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = requireAuth(request);
        const body = await request.json();
        const input = createDeviceSchema.parse(body);
        const device = await addDevice(session.userId, input);
        // Return token only on creation — it won't be shown again
        return successResponse(device, 'Device registered successfully', 201);
    } catch (error) {
        return handleApiError(error);
    }
}
