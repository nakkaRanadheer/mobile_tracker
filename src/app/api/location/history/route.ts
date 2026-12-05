import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { getDeviceForUser } from '@/lib/services/device.service';
import { getHistory } from '@/lib/services/location.service';
import { successResponse, handleApiError, errorResponse } from '@/lib/utils/response';

export async function GET(request: NextRequest) {
    try {
        const session = requireAuth(request);
        const url = new URL(request.url);
        const deviceId = url.searchParams.get('deviceId')?.trim();
        if (!deviceId) {
            return errorResponse('deviceId query param required', 'VALIDATION_ERROR', 400);
        }
        if (!mongoose.Types.ObjectId.isValid(deviceId)) {
            return errorResponse('Invalid deviceId format', 'VALIDATION_ERROR', 400);
        }

        // Enforce device ownership before querying location events
        await getDeviceForUser(session.userId, deviceId);

        const fromParam = url.searchParams.get('from');
        const toParam = url.searchParams.get('to');
        const from = fromParam ? new Date(fromParam) : undefined;
        const to = toParam ? new Date(toParam) : undefined;

        if (from && Number.isNaN(from.getTime())) {
            return errorResponse('Invalid "from" date parameter', 'VALIDATION_ERROR', 400);
        }
        if (to && Number.isNaN(to.getTime())) {
            return errorResponse('Invalid "to" date parameter', 'VALIDATION_ERROR', 400);
        }

        const rawLimit = url.searchParams.get('limit');
        const parsedLimit = rawLimit ? Number(rawLimit) : 100;
        const limit = Number.isFinite(parsedLimit)
            ? Math.max(1, Math.min(Math.floor(parsedLimit), 500))
            : 100;

        const events = await getHistory({ userId: session.userId, deviceId, from, to, limit });
        return successResponse(events, 'Location history', 200, { total: events.length });
    } catch (error) {
        return handleApiError(error);
    }
}
