/**
 * GET /api/track?phone=+919876543210
 *
 * Returns the latest location of the consented device belonging to the
 * account registered with that phone number.
 *
 * Requires: authenticated session (HttpOnly cookie).
 * Privacy:  only phoneVerified=true accounts and consentGranted devices are exposed.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { trackByPhone } from '@/lib/services/phoneTrack.service';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest): Promise<NextResponse> {
    try {
        requireAuth(req);

        const phone = req.nextUrl.searchParams.get('phone')?.trim();
        if (!phone) {
            return errorResponse('phone query parameter is required', 'VALIDATION_ERROR', 400);
        }

        const result = await trackByPhone(phone);
        return successResponse(result, 'Location retrieved');
    } catch (err) {
        return handleApiError(err);
    }
}
