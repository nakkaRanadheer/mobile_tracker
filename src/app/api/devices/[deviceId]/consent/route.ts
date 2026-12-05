import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { setDeviceConsent } from '@/lib/services/device.service';
import { consentSchema } from '@/lib/validations/device.schema';
import { successResponse, handleApiError } from '@/lib/utils/response';

type RouteParams = { params: Promise<{ deviceId: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
    try {
        const session = requireAuth(request);
        const { deviceId } = await params;
        const body = await request.json();
        const { granted } = consentSchema.parse(body);
        const device = await setDeviceConsent(session.userId, deviceId, granted);
        return successResponse(
            device,
            granted ? 'Location sharing enabled' : 'Location sharing disabled'
        );
    } catch (error) {
        return handleApiError(error);
    }
}
