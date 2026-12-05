import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { getDeviceForUser, editDevice, removeDevice } from '@/lib/services/device.service';
import { updateDeviceSchema } from '@/lib/validations/device.schema';
import { successResponse, handleApiError } from '@/lib/utils/response';

type RouteParams = { params: Promise<{ deviceId: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const session = requireAuth(request);
        const { deviceId } = await params;
        const device = await getDeviceForUser(session.userId, deviceId);
        return successResponse(device);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
    try {
        const session = requireAuth(request);
        const { deviceId } = await params;
        const body = await request.json();
        const input = updateDeviceSchema.parse(body);
        const device = await editDevice(session.userId, deviceId, input);
        return successResponse(device);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const session = requireAuth(request);
        const { deviceId } = await params;
        await removeDevice(session.userId, deviceId);
        return successResponse(null, 'Device removed');
    } catch (error) {
        return handleApiError(error);
    }
}
