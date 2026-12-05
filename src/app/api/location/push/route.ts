import { NextRequest } from 'next/server';
import { consentSchema, pushLocationSchema } from '@/lib/validations/device.schema';
import {
    getDeviceStatusByToken,
    pushLocation,
    setDeviceConsentByToken,
} from '@/lib/services/location.service';
import { successResponse, handleApiError, errorResponse } from '@/lib/utils/response';
import { locationPushRateLimit } from '@/lib/middleware/rateLimit.middleware';

function extractBearerToken(request: NextRequest): string | null {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.slice('Bearer '.length).trim();
    return token || null;
}

export async function GET(request: NextRequest) {
    try {
        const deviceToken = extractBearerToken(request);
        if (!deviceToken) {
            return errorResponse('Device token required', 'UNAUTHORIZED', 401);
        }
        const status = await getDeviceStatusByToken(deviceToken);
        return successResponse(status, 'Device status retrieved');
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const deviceToken = extractBearerToken(request);
        if (!deviceToken) {
            return errorResponse('Device token required', 'UNAUTHORIZED', 401);
        }
        const body = await request.json();
        const { granted } = consentSchema.parse(body);
        const status = await setDeviceConsentByToken(deviceToken, granted);
        return successResponse(
            status,
            granted ? 'Location sharing enabled' : 'Location sharing disabled'
        );
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        const deviceToken = extractBearerToken(request);
        if (!deviceToken) {
            return errorResponse('Device token required', 'UNAUTHORIZED', 401);
        }

        locationPushRateLimit(deviceToken);

        const body = await request.json();
        const input = pushLocationSchema.parse(body);
        const event = await pushLocation(deviceToken, input);

        return successResponse(event, 'Location recorded', 201);
    } catch (error) {
        return handleApiError(error);
    }
}
