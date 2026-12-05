import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { getLastLocation } from '@/lib/services/location.service';
import { successResponse, handleApiError } from '@/lib/utils/response';

type RouteParams = { params: Promise<{ deviceId: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const session = requireAuth(request);
        const { deviceId } = await params;
        const location = await getLastLocation(session.userId, deviceId);
        return successResponse(location);
    } catch (error) {
        return handleApiError(error);
    }
}
